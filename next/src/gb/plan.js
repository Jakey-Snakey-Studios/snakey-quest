/* Small helpers for writing the plan of an area: rows of fence and palisade, broken walls, camps with tents. Everything solid stays square to the map, because the game's blocks are */
import { H90, box as plain } from "./land.js";
/* fixed: the scatter of trees and stones may never throw it out */
const box = (...a) => ({ ...plain(...a), fixed: true });
/* a = the plan being filled in: { props, things, ruin } */
export const kit = a => {
  const add = (n, x, z, q = 0, s = 1, y = 0) => a.things.push([n, x, y, z, 0, q, 0, s]);
  return {
    add,
    /* one thing with a solid block round it */
    solid(n, x, z, w, d, h, q = 0, s = 1, y = 0) { add(n, x, z, q, s, y); a.props.push(box(x, z, w, d, h)); },
    /* a run of 3 m pieces along x or z, starting at one end */
    row(n, x, z, dir, many, h, thick = .4, s = 1) { const L = 3 * s; for (let i = 0; i < many; i++) /* the fence was made along z, the palisade along x */ add(n, dir === 'x' ? x + L * (i + .5) : x, dir === 'x' ? z : z + L * (i + .5), ((dir === 'x') === (n !== 'fence') ? 0 : H90) + (n === 'palisade' && i % 2 ? Math.PI : 0), s); const l = L * many; a.props.push(dir === 'x' ? box(x + l / 2, z, l, thick, h) : box(x, z + l / 2, thick, l, h)); },
    /* broken stone wall: x, z = its lowest corner; len up to 7.4 m, tall up to 8.3 m */
    wall(x, z, dir, len, tall, thin = .55) { const s = [thin, tall / 8.3, len / 7.41], w = 2.55 * thin; a.ruin.push(dir === 'z' ? ['wall_thin_straight_04', x, z, 0, s, [x + w / 2, z + len / 2, w, len, tall]] : ['wall_thin_straight_04', x, z + w, H90, s, [x + len / 2, z + w / 2, len, w, tall]]); },
    /* a cart, a stall and a heap of goods */
    stall(x, z, q = 0) { const f = Math.abs(Math.sin(q)) > .5; add('stall', x, z, q); a.props.push(box(x, z, f ? 1.3 : 2.75, f ? 2.75 : 1.3, 1.15)); },
    goods(x, z, s = 1) { add('mbox', x, z, .1, .95); add('sack', x + .85 * s, z + .1, 1, .9); add('mcrate', x - .8 * s, z + .05, .2, 1.1); add('pot', x + .1, z - .7, 0, .75); a.props.push(box(x, z - .1, 2.3, 1.5, .8)); },
    tomb(k, x, z, q = 0, s = 1) { add('tomb' + String(k).padStart(2, '0'), x, z, q, s); a.props.push(box(x, z, .8 * s, .5 * s, .95 * s)); },
    tent(x, z, q = 0) { add('tent', x, z, q); a.props.push(box(x, z, 2.7, 2.7, 2.7)); },
    brazier(x, z) { add('brazier', x, z, x, .85); a.props.push(box(x, z, .85, .85, 1)); a.fires.push([x, .86, z, .7, .8]); },
  };
};
export const blank = o => ({ props: [], things: [], ruin: [], fires: [], ...o });
