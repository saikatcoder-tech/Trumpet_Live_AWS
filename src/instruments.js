const chromatic = Array.from({ length: 13 }, (_, i) => 60 + i)
const keyboard = { keys: 'awsedftgyhujk', notes: chromatic, layout: 'keyboard' }

export const instruments = {
  Guitar: { keys: 'asdfgh', notes: [40, 45, 50, 55, 59, 64], layout: 'strings', panel: 'Six-string guitar', tag: 'ACOUSTIC PLUCK' },
  Bass: { keys: 'asdf', notes: [28, 33, 38, 43], layout: 'strings', panel: 'Four-string bass', tag: 'ELECTRIC LOW END' },
  Trumpet: { ...keyboard, panel: 'Performance keyboard', tag: 'BRASS SYNTH' },
  Piano: { ...keyboard, panel: 'Piano keyboard', tag: 'HAMMERED STRINGS' },
  Drums: { keys: 'asdf', notes: [36, 38, 42, 45], labels: ['Kick', 'Snare', 'Hi-hat', 'Tom'], layout: 'pads', panel: 'Drum pads', tag: 'ELECTRONIC KIT' },
}

export function noteName(midi) {
  return ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][midi % 12] + (Math.floor(midi / 12) - 1)
}
