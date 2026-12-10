let ctx, output, wave, take
const voices = new Map()

function setup(c) {
  const out = c.createDynamicsCompressor()
  out.connect(c.destination)
  const harmonics = [0, 1, .78, .68, .47, .37, .25, .16, .12, .07, .04]
  return [out, c.createPeriodicWave(new Float32Array(harmonics.length), Float32Array.from(harmonics))]
}

export function audio() {
  if (!ctx) {
    ctx = new AudioContext()
    ;[output, wave] = setup(ctx)
  }
  return ctx
}

export function play(id, midi, instrument) {
  if (voices.has(id)) return
  const c = audio()
  voices.set(id, voice(c, output, wave, midi, c.currentTime, instrument))
  if (take) addNote(id, midi, instrument)
}

function voice(c, output, wave, midi, now, instrument) {
  if (instrument === 'Drums') {
    const noise = midi === 38 || midi === 42
    const duration = ({36:.36, 38:.18, 42:.09, 45:.32})[midi]
    const frames = Math.ceil(c.sampleRate * duration)
    const buffer = c.createBuffer(1, frames, c.sampleRate)
    const data = buffer.getChannelData(0)
    let phase = 0, seed = 121, previous = 0
    for (let i = 0; i < frames; i++) {
      const t = i / c.sampleRate
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const white = seed / 2147483648 - 1
      phase += 2 * Math.PI * ((midi === 36 ? 48 : 128) + 100 * Math.exp(-32*t)) / c.sampleRate
      const hit = noise ? (midi === 42 ? (white - previous) * .5 : .7 * white + .3 * Math.sin(phase)) : Math.sin(phase)
      data[i] = hit * .65 * Math.exp(-6 * t / duration)
      previous = white
    }
    const hit = c.createBufferSource()
    hit.buffer = buffer
    hit.connect(output)
    hit.onended = () => hit.disconnect()
    hit.start(now)
    return { instrument, midi }
  }
  const osc = c.createOscillator(), gain = c.createGain(), filter = c.createBiquadFilter()
  if (instrument === 'Trumpet') {
  osc.setPeriodicWave(wave)
  osc.frequency.value = 440 * 2 ** ((midi - 69) / 12)
  osc.detune.setValueAtTime(-16, now)
  osc.detune.linearRampToValueAtTime(0, now + .045)
  filter.frequency.setValueAtTime(850, now)
  filter.frequency.exponentialRampToValueAtTime(3800, now + .075)
  gain.gain.setValueAtTime(.0001, now)
  gain.gain.linearRampToValueAtTime(.3, now + .045)
  gain.gain.setTargetAtTime(.22, now + .055, .05)
  } else {
    const bass = instrument === 'Bass', guitar = instrument === 'Guitar'
    osc.type = guitar ? 'sawtooth' : 'triangle'
    osc.frequency.value = 440 * 2 ** ((midi - 69) / 12)
    filter.frequency.setValueAtTime(bass ? 720 : guitar ? 2300 : 5500, now)
    filter.frequency.setTargetAtTime(bass ? 220 : guitar ? 500 : 1700, now + .015, .18)
    gain.gain.setValueAtTime(.0001, now)
    gain.gain.linearRampToValueAtTime(bass ? .55 : .4, now + .005)
    gain.gain.setTargetAtTime(.0001, now + .01, guitar ? .4 : bass ? .7 : 1.2)
  }
  osc.connect(filter).connect(gain).connect(output)
  osc.onended = () => { osc.disconnect(); filter.disconnect(); gain.disconnect() }
  osc.start(now)
  return { osc, gain, midi, instrument }
}

export function release(id) {
  const voice = voices.get(id)
  if (!voice) return
  end(voice, ctx.currentTime)
  voices.delete(id)
  if (take?.held.has(id)) {
    take.held.get(id).end = (performance.now() - take.start) / 1000
    take.held.delete(id)
  }
}

function end(v, time) {
  if (v.instrument === 'Drums') return
  v.gain.gain.cancelAndHoldAtTime(time)
  v.gain.gain.setTargetAtTime(.0001, time, .02)
  v.osc.stop(time + .15)
}

function addNote(id, midi, instrument) {
  const note = { midi, instrument, start: (performance.now() - take.start) / 1000 }
  take.notes.push(note)
  take.held.set(id, note)
}

export function startTake() {
  take = { start: performance.now(), held: new Map(), notes: [] }
  for (const [id, v] of voices) if (v.instrument !== 'Drums') addNote(id, v.midi, v.instrument)
}

export async function finishTake() {
  const duration = (performance.now() - take.start) / 1000
  const { notes } = take
  take = null
  const rate = 44100
  const c = new OfflineAudioContext(1, Math.ceil((duration + .36) * rate), rate)
  const [out, w] = setup(c)
  for (const n of notes) end(voice(c, out, w, n.midi, n.start, n.instrument), n.end ?? duration)
  const samples = (await c.startRendering()).getChannelData(0)
  const data = new ArrayBuffer(44 + samples.length * 2), view = new DataView(data)
  function text(at, value) { [...value].forEach((ch, i) => view.setUint8(at + i, ch.charCodeAt(0))) }
  text(0, 'RIFF'); view.setUint32(4, data.byteLength - 8, true); text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  samples.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true))
  return new Blob([data], { type: 'audio/wav' })
}
