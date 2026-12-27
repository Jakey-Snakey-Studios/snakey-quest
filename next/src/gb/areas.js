/* Every place the story can go. The forest is always ready; the others are made the first time he walks into them */
import * as FO from './forest.js';
import { village } from './village.js';
import { pass } from './pass.js';
import * as CR from './crypt.js';
/* open: the quest flag that opens the road there. base: how strong its foes are at the start, step: more for each camp down. late: the foes only met from here on */
export const PLACES = {
  forest: { name: 'The Forest', open: 'siege', make: () => ({ key: 'f', name: 'The Forest', CAMPS: FO.CAMPS, CHESTS: FO.CHESTS, SHRINES: FO.SHRINES, PATROLS: FO.PATROLS, HOME: FO.HOME, GATE: FO.GATE, readAt: FO.readAt, AREA: FO.AREA, R: 74, build: FO.forest }), base: 1, step: 1.3, words: 'The camps are waiting' },
  village: { name: 'The Ruined Village', open: 'forest', make: village, base: 6.5, step: 1, late: ['fallen', 'spider', 'gravelord'], words: 'Nobody answers the bell' },
  pass: { name: 'The Mountain Pass', open: 'village', make: pass, base: 10.5, step: 1, late: ['fallen', 'spider', 'golem'], words: 'Cold wind, and something breathing' },
  crypt: { name: 'The Crypt', open: 'pass', make: CR.crypt, base: 14.5, step: 1, late: ['fallen', 'spider', 'queen', 'demon'], words: 'Down here, nothing is asleep' },
};
export const ORDER = Object.keys(PLACES), data = n => { const p = PLACES[n]; return p && (p.data ||= p.make()); };
