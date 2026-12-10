import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { audio, play, release, startTake, finishTake } from './sound'
import Horn from './Horn'
import GuitarStrummer from './GuitarStrummer'
import { instruments, noteName } from './instruments'
import './style.css'

const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
const frets = Array.from({ length: 25 }, (_, i) => i)

function App() {
  const [instrument, setInstrument] = useState('Trumpet')
  const { keys, notes, labels, layout, panel, tag } = instruments[instrument]
  const [fret, setFret] = useState(0)
  const keyboardFret = useRef(0)
  function chooseFret(n) {
    keyboardFret.current = Math.max(0, Math.min(frets.length - 1, n))
    setFret(keyboardFret.current)
  }
  const pitch = i => notes[i % notes.length] + Math.floor(i / notes.length)
  const label = i => labels?.[i] ?? noteName(pitch(i))
  const held = useRef(new Map()), started = useRef(0), serial = useRef(0)
  const [active, setActive] = useState([]), [takes, setTakes] = useState([])
  const [mode, setMode] = useState('idle'), [elapsed, setElapsed] = useState(0), [error, setError] = useState('')
  const refresh = () => setActive([...held.current.values()])
  function down(id, i) {
    if (held.current.has(id)) return
    try {
      audio().resume().catch(e => setError(`Audio unavailable: ${e.message}`))
      play(id, pitch(i), instrument)
      held.current.set(id, i)
      refresh()
    } catch (e) { setError(`Audio unavailable: ${e.message}`) }
  }
  function up(id) {
    if (!held.current.delete(id)) return
    release(id)
    refresh()
  }
  useEffect(() => {
    const keydown = e => {
      if (e.target.tagName === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return
      if (layout === 'strings' && ['BracketLeft', 'BracketRight'].includes(e.code)) {
        e.preventDefault()
        chooseFret(keyboardFret.current + (e.code === 'BracketRight' ? 1 : -1))
        return
      }
      if (e.repeat || !e.code.startsWith('Key')) return
      const i = keys.indexOf(e.code.slice(3).toLowerCase())
      if (i !== -1) { e.preventDefault(); down(e.code, i + (layout === 'strings' ? keyboardFret.current * notes.length : 0)) }
    }
    const keyup = e => up(e.code)
    const clear = () => [...held.current.keys()].forEach(up)
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', clear)
      clear()
    }
  }, [instrument])
  useEffect(() => {
    if (mode !== 'recording') return
    const timer = setInterval(() => setElapsed((performance.now() - started.current) / 1000), 150)
    return () => clearInterval(timer)
  }, [mode])
  async function toggleRecording() {
    setMode('busy')
    setError('')
    try {
      if (mode === 'recording') {
        const blob = await finishTake()
        const take = { id: ++serial.current, url: URL.createObjectURL(blob), ext: 'wav' }
        setTakes(old => [take, ...old])
        setMode('idle')
        return
      }
      await audio().resume()
      startTake()
      started.current = performance.now()
      setElapsed(0)
      setMode('recording')
    } catch (e) { setError(`Could not record: ${e.message}`); setMode('idle') }
  }
  const isRec = mode === 'recording'
  function key(i) {
    const string = layout === 'strings', column = Math.floor(i / notes.length)
    const letter = keys[i % notes.length].toUpperCase()
    const sharp = layout === 'keyboard' && label(i).includes('♯')
    return <button key={i} aria-label={string ? `${label(i)}, ${noteName(notes[i % notes.length])} string, fret ${column}` : `${label(i)}, key ${letter}`} aria-pressed={active.includes(i)}
      data-selected={string && column === fret}
      className={string ? 'fret-note' : `piano-key ${layout !== 'keyboard' ? 'trigger' : sharp ? 'black' : 'white'}`} style={sharp ? { left: `${notes.slice(0, i).filter(n => !noteName(n).includes('♯')).length * 12.5}%` } : undefined}
      onPointerDown={e => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); down(`p${e.pointerId}`, i) }}
      onPointerUp={e => up(`p${e.pointerId}`)} onLostPointerCapture={e => up(`p${e.pointerId}`)}
      onKeyDown={e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); down(`focus${i}`, i) } }}
      onKeyUp={() => up(`focus${i}`)} onBlur={() => up(`focus${i}`)}>
      {!string && <kbd>{letter}</kbd>}<small>{label(i)}</small>
    </button>
  }
  return <main data-instrument={instrument}>
    <header><b className="brand"><span className="logo" aria-hidden="true">≋</span> Sound Room</b><label className="picker">Instrument <select value={instrument} onChange={e => { setInstrument(e.target.value); e.target.blur() }}>{Object.keys(instruments).map(n => <option key={n}>{n}</option>)}</select></label></header>
    <div className="intro"><div className="eyebrow">01 / INSTRUMENT STUDIO</div><h1>{instrument} Studio<span>.</span></h1><p>Play the keys, find your melody, and record a take.</p></div>
    <section className="console" aria-label={`${instrument} instrument`}>
      <div className="instrument"><div><div className="eyebrow">SOUND ROOM / LIVE</div><h2>Studio {instrument}</h2><span className="tag">{tag}</span></div>{instrument === 'Trumpet' ? <Horn/> : <div aria-hidden="true" className={`motif motif-${layout}`}>{notes.map((n,i) => <i key={n} style={{'--i':i}}/>)}</div>}</div>
      <div className="deck">{instrument === 'Guitar' && <GuitarStrummer/>}<div className="row"><h3>{panel}</h3><span className="readout"><i/> {active.length ? label(active.at(-1)) : 'READY'}</span></div>
        {layout === 'strings' ? <>
          <label className="picker fret-picker">Keyboard fret <select value={fret} onChange={e => { chooseFret(Number(e.target.value)); e.target.blur() }}>{frets.map(n => <option key={n} value={n}>{n || '0 (open)'}</option>)}</select></label>
          <div className="neck"><table><thead><tr><th>String</th>{frets.map(n => <th key={n} scope="col">{n || 'Open'}</th>)}</tr></thead><tbody>
            {notes.map((midi, s) => <tr key={midi}><th scope="row"><kbd>{keys[s].toUpperCase()}</kbd> {noteName(midi)}</th>{frets.map(n => <td key={n}>{key(n * notes.length + s)}</td>)}</tr>)}
          </tbody></table></div>
          <p className="hint">Scroll across the neck and press any note. On the keyboard, use [ and ] to change fret, then hold a string's letter to play.</p>
        </> : <><div className={layout}>{notes.map((_, i) => key(i))}</div>
        <p className="hint">Hold a letter key or press a note to play.</p></>}
      </div>
    </section>
    <section className="record"><div className="row"><div><div className="eyebrow">02 / CAPTURE</div><h2>Session recorder</h2></div>
      <button className="record-btn" disabled={mode === 'busy'} onClick={toggleRecording}><span className={isRec ? 'stop' : 'dot'}/>{isRec ? `Stop ${clock(elapsed)}` : 'Record take'}</button></div>
      {error && <p role="alert">{error}</p>}
      {!takes.length ? <div className="empty"><span className="bars" aria-hidden="true">{[8,15,23,12,19,9].map((h,i) => <i key={i} style={{height:h}}/>)}</span>{isRec ? 'Recording your performance…' : 'Your recorded takes will appear here.'}</div> :
      <><p className="hint">Download your takes before leaving this page.</p>{takes.map(t => <div className="take" key={t.id}><b>Take {String(t.id).padStart(2, '0')}</b><audio aria-label={`Play take ${t.id}`} controls src={t.url}/><a href={t.url} download={`brass-room-take-${t.id}.${t.ext}`}>Download ↓</a></div>)}</>}
    </section>
    <footer>SOUND ROOM <span>WEB AUDIO INSTRUMENT</span></footer>
  </main>
}

createRoot(document.getElementById('root')).render(<App/>)
