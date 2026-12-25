// Everyone who speaks. `voice` names the instrument that stands in for them (see audio/voice.js).
// `pitch` is a hint for people who share an instrument: 1 is as written, higher is lighter.
export const CAST = {
  forty: { name: 'Forty', color: '#f3ead6', voice: 'clarinet' },
  dunnock: { name: 'Dunnock', color: '#e0b36a', voice: 'bassoon' },
  fipple: { name: 'Fipple', color: '#9fd8c2', voice: 'whistle' },
  pell: { name: 'Mother Pell', color: '#e89a7c', voice: 'concertina' },
  achterberg: { name: 'Achterberg', color: '#a9c4e8', voice: 'cornet' },
  stroud: { name: 'Captain Stroud', color: '#e2624a', voice: 'cello' },
  ambry: { name: 'Precentor Ambry', color: '#f5dfa8', voice: 'organ' },
  obuya: { name: 'Cantor Obuya', color: '#c9b6e6', voice: 'oboe' },
  caesura: { name: 'Caesura', color: '#d9e6e2', voice: 'glass' },
  verger: { name: 'Verger', color: '#d9785f', voice: 'trombone' },
  officer: { name: 'Verger Sergeant', color: '#cf5a42', voice: 'trombone', pitch: 0.84 },
  quiet: { name: 'The Quiet', color: '#7f8fd6', voice: 'breath' },
  tannoy: { name: 'Station', color: '#e8dcc0', voice: 'tannoy' },
  crew: { name: 'Crew', color: '#d8ccb2', voice: 'clarinet' },

  // Stringworks: two tuners who shoot badly and shout well
  mabbutt: { name: 'Mabbutt', color: '#d3bf8e', voice: 'bassoon', pitch: 1.35 },
  binns: { name: 'Binns', color: '#c9c79a', voice: 'clarinet', pitch: 1.15 },
  // Swell Deck stores
  wicks: { name: 'Quartermaster Wicks', color: '#cbb78a', voice: 'oboe', pitch: 0.8 },
  // Battery Six: deaf as posts
  threlkeld: { name: 'Gunner Threlkeld', color: '#e3c25a', voice: 'trombone', pitch: 1.25 },
  bao: { name: 'Gunner Bao', color: '#c3cc86', voice: 'bassoon', pitch: 1.2 },
  merriweather: { name: 'Gunner Merriweather', color: '#d6cf9f', voice: 'bassoon', pitch: 0.8 },
  // The bridge answers to its stations, not its names
  helm: { name: 'Helm', color: '#cfd6c4', voice: 'clarinet', pitch: 0.85 },
  signals: { name: 'Signals', color: '#d6d0a8', voice: 'cornet', pitch: 1.1 },
  wind: { name: 'Wind', color: '#bcd2cc', voice: 'oboe', pitch: 0.9 },
  // Around the Great
  hone: { name: 'Hone the Barber', color: '#b9d3c6', voice: 'oboe', pitch: 0.95 },
  averill: { name: 'Averill, Tram Stop', color: '#d2c3da', voice: 'clarinet', pitch: 1.1 },
  cobb: { name: 'Verger Cobb', color: '#dd9470', voice: 'trombone', pitch: 0.9 },
  lightowler: { name: 'Verger Lightowler', color: '#ecb094', voice: 'cornet', pitch: 1.05 },
  nine: { name: 'Nine', color: '#aeb9ea', voice: 'clarinet', pitch: 1.6 },
  pruett: { name: 'Sergeant Pruett', color: '#c96a55', voice: 'trombone', pitch: 0.75 },
  // Voices from somewhere else
  linnet: { name: 'Linnet', color: '#93a2e6', voice: 'breath', pitch: 1.1 },
  mum: { name: 'Mum, by post', color: '#ead7ae', voice: 'clarinet', pitch: 1.2 },
  post: { name: 'A letter', color: '#ddd6c6', voice: 'breath', pitch: 1.2 },
};
