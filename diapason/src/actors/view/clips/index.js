// Everything the hands do besides holding on, written out by hand. CLIPS[gun][name], or CLIPS.any[name] for every gun.
// See Clip in ../tracks.js for what the fields mean. Cues: 'snd' plays a sound, 'kick' knocks the gun, the rest are read by
// weapons.js: 'fill' (rounds go in), 'hollow' (what holds them is out), 'hit' (a swing lands), 'ring', 'pull', 'loose', 'next'.
import { ANY } from './any.js';
import { KEY } from './key.js';
import { BELL, CARBINE, CHORUS, REED, SHUTTER } from './reloads.js';

export const CLIPS = { any: ANY, key: KEY, carbine: CARBINE, shutter: SHUTTER, bell: BELL, reed: REED, chorus: CHORUS };
