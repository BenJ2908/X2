import { build } from './w8/place.js';

export default {
  title: 'Eight Bells',
  start: 'start',
  ambient: [0.02, 0.019, 0.019],
  sky: [0.6, 0.38, 0.3],
  fog: { color: [0.06, 0.05, 0.045], density: 0.008 },
  build(b, L) {
    L.W = build(b, L);
  },
  setup() {},
  beats: [{ id: 'pedal', at: 'start', async run(S) { S.end({ next: null }); } }], // prettier-ignore
};
