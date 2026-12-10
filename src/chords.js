import { instruments } from './instruments.js'

const majorKeys = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']
const letters = 'CDEFGAB'
const major = [0, 2, 4, 5, 7, 9, 11]
const suffixes = ['', 'm', 'm', '', '', 'm', 'dim']
const degrees = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']
const minorDegrees = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII']

function voicing(root, quality) {
  const fret = (root - 9 + 12) % 12
  const third = quality === '' ? 2 : 1
  const shape = quality === 'dim' ? [0, 1, 2, 1] : [0, 2, 2, third, 0]
  return shape.map((offset, i) => instruments.Guitar.notes[i + 1] + fret + offset)
}

export const chordKeys = majorKeys.flatMap((tonic, root) => {
  const chords = major.map((step, i) => {
    const pitch = (root + step) % 12
    const letter = (letters.indexOf(tonic[0]) + i) % 7
    const accidental = (pitch - major[letter] + 13) % 12 - 1
    const name = letters[letter] + (accidental === 1 ? '♯' : accidental === -1 ? '♭' : '')
    return { name: name + suffixes[i], root: name, degree: degrees[i], notes: voicing(pitch, suffixes[i]) }
  })
  return [
    { name: `${tonic} major`, chords },
    { name: `${chords[5].root} minor`, chords: minorDegrees.map((degree, i) => ({ ...chords[(i + 5) % 7], degree })) },
  ]
})
