/* A connection that drops for a moment must not end the loading: every file is asked for again, up to three times, a little later each time. A file the site says it does not have is not asked for twice */
import * as THREE from 'three';
const WAIT = [500, 1500, 3500], rest = ms => new Promise(r => setTimeout(r, ms));
export const tries = async ask => { for (let n = 0; ; n++) try { return await ask(); } catch (e) { const s = e?.response?.status || 0; if (n >= WAIT.length || (s >= 400 && s < 500)) throw e; await rest(WAIT[n]); } };
/* how: 'json' or 'arrayBuffer' */
export const get = (url, how) => tries(async () => { const r = await fetch(url); if (!r.ok) throw Object.assign(new Error(url + ' ' + r.status), { response: r }); return r[how](); });
const P = THREE.Loader.prototype, once = P.loadAsync; if (!P.again) { P.again = true; P.loadAsync = function (url, step) { return tries(() => once.call(this, url, step)); }; }
