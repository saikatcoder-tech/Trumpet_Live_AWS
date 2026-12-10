import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { chordKeys } from './chords'
import { audio, play, release } from './sound'

const patterns = {
  'Steady downstrokes': 'D-D-D-D-',
  'Folk down-up': 'D-DU-UDU',
  'Driving eighths': 'DUDUDUDU',
  'Offbeat upstrokes': '-U-U-U-U',
  'Waltz (3/4)': 'D-DUDU',
}

export default function GuitarStrummer() {
  const [key, setKey] = useState(0), [degree, setDegree] = useState(0)
  const [pattern, setPattern] = useState('Folk down-up'), [tempo, setTempo] = useState(96)
  const [running, setRunning] = useState(false), [step, setStep] = useState(-1), [error, setError] = useState('')
  const live = useRef(null)
  const chords = chordKeys[key].chords, strokes = patterns[pattern]
  useLayoutEffect(() => { live.current = { chord: chords[degree], strokes, tempo } }, [chords, degree, strokes, tempo])
  useEffect(() => {
    function shortcut(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input,select,textarea')) return
      if (/^Digit[1-7]$/.test(e.code)) setDegree(Number(e.code.slice(-1)) - 1)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  useEffect(() => {
    if (!running) return
    let cancelled = false, beatTimer, next = 0, deadline = 0
    const pending = new Set(), voices = new Set()
    function tick() {
      const { chord, strokes, tempo } = live.current
      const index = next % strokes.length, stroke = strokes[index]
      setStep(index)
      if (stroke !== '-') {
        voices.forEach(release)
        voices.clear()
        const notes = stroke === 'D' ? chord.notes : [...chord.notes].reverse()
        notes.forEach((midi, i) => {
          const timer = setTimeout(() => {
            pending.delete(timer)
            const id = `strum-${i}`
            play(id, midi, 'Guitar')
            voices.add(id)
          }, i * 13)
          pending.add(timer)
        })
      }
      next = (index + 1) % strokes.length
      deadline = Math.max(deadline, performance.now() - 10) + 30000 / tempo
      beatTimer = setTimeout(tick, Math.max(0, deadline - performance.now()))
    }
    async function start() {
      try {
        await audio().resume()
        if (!cancelled) { deadline = performance.now(); tick() }
      } catch (e) { if (!cancelled) { setError(e.message); setRunning(false) } }
    }
    start()
    return () => {
      cancelled = true
      clearTimeout(beatTimer)
      pending.forEach(clearTimeout)
      voices.forEach(release)
    }
  }, [running])
  return <section className="strummer" aria-label="Guitar chord strummer">
    <div className="eyebrow">RHYTHM GUITAR</div><h2>Chord strummer</h2>
    <div className="strum-settings">
      <label className="picker">Musical key <select value={key} onChange={e => { setKey(Number(e.target.value)); setDegree(0); e.target.blur() }}>
        {chordKeys.map((k, i) => <option key={k.name} value={i}>{k.name}</option>)}</select></label>
      <label className="picker">Pattern <select value={pattern} onChange={e => { setPattern(e.target.value); e.target.blur() }}>
        {Object.keys(patterns).map(p => <option key={p}>{p}</option>)}</select></label>
      <label className="picker">Tempo <select value={tempo} onChange={e => { setTempo(Number(e.target.value)); e.target.blur() }}>
        {[60, 72, 84, 96, 108, 120, 144, 168].map(n => <option key={n} value={n}>{n} BPM</option>)}</select></label>
    </div>
    <div className="chord-bank">{chords.map((c,i) => <button key={i} aria-pressed={i === degree} onClick={() => setDegree(i)}>
      <small>{i+1} / {c.degree}</small><strong>{c.name}</strong></button>)}</div>
    <div className="strum-transport"><button className="record-btn" onClick={() => { setStep(-1); setError(''); setRunning(!running) }}>{running ? 'Stop strumming' : 'Start strumming'}</button>
      <div className="strokes" aria-label={`Pattern: ${[...strokes].map(s => s === 'D' ? 'down' : s === 'U' ? 'up' : 'rest').join(', ')}`}>{[...strokes].map((s,i) => <b key={i} data-current={running && i === step}>{s === 'D' ? '↓' : s === 'U' ? '↑' : '·'}</b>)}</div></div>
    <p className="hint">Choose a chord or press 1–7. Changes land on the next stroke without restarting the rhythm.</p>
    {error && <p role="alert">Could not start strumming: {error}</p>}
  </section>
}
