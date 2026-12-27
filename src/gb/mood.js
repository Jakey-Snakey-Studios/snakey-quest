/* WHICH MOMENT IT IS: a place, somebody near, a fight, a captain, a raid, a boss. It once chose the songs; now the sounds of a place and his steps listen to it */
const M = { area: '', on: false, off: 0, many: 0, mob: 0, low: 0 };
export function mood(dt, P, H, G, Q, scene) {
  let near = 0, close = 0, here = 0, hot = false, cap = false, lord = false; if (M.area !== G.area) { M.area = G.area; M.on = false; M.off = M.many = M.mob = 0; }
  for (const e of H.list) {
    if (e.state === 'dead' || e.state === 'gone') continue; if (e.K.boss) lord = true; if (e.post || e.state === 'post') continue; const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d > 30) continue; near++; if (e.boss) cap = true; if (d < 10) here++;
    if (d < 14) { close++; if (e.state === 'tell' || e.state === 'lunge' || e.state === 'leap' || e.state === 'stun' || e.state === 'down') hot = true; }
  }
  const come = !!G.fight?.q.length, his = scene || !!P.sw || P.chargeT > 0 || P.gather > 0 || G.hitT > 0 || G.hurtT > 0;
  if (close && (hot || his)) { M.on = true; M.off = 0; } else if (M.on) { M.off = close ? 0 : M.off + dt; if ((!near && !come) || M.off > (come ? 12 : 6)) M.on = false; }
  /* six within 10 m, for three seconds: then it is a crowd, and it stays one until there are fewer than four */
  M.many = here > 5 ? M.many + dt : 0; if (M.many > 3) M.mob = 1; else if (here < 4) M.mob = 0; M.low = near && P.hp < P.max * .3 ? 1 : 0;
  if (lord) return 'boss'; if ((Q?.watch && !(Q.watch.duel && Q.watch.e?.state === 'dead' && !H.alive)) || (G.area === 'town' && !G.safe)) return 'raid';
  return M.on ? cap ? 'strong' : 'fight' : Q?.trial ? 'fight' : near || come ? 'tension' : G.area;
}
