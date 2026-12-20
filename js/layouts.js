// Random but sensible room layouts. A kind of room is a list of furniture groups; each group is placed against a wall or in the open
// without touching the others. The same kind and seed always give the same room.
import * as S from './scene.js';
export function rng(seed) { let a = seed >>> 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return { f, u: (a, b) => a + (b - a) * f(), i: (a, b) => Math.floor(a + (b - a + 1) * f()), pick: l => l[Math.floor(f() * l.length)], some: (l, n) => { const c = [...l], o = []; while (o.length < n && c.length) o.push(c.splice(Math.floor(f() * c.length), 1)[0]); return o; } }; }
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)), TAU = 360;
const CUPS = ['cup_01', 'cup_02', 'cup_03'], BOWLS = ['bowl_01', 'bowl_02', 'bowl_03', 'bowl_07'], VASES = ['vase_01', 'vase_02'], BOOKS = ['book_01', 'book_02', 'book_06'], SMALL = [...CUPS, 'bowl_02', 'bowl_03', ...VASES, 'clock', 'lamp_02'];
// items spread over a table top, one per cell
const spread = (r, x, z, w, d, ids) => { const nx = Math.max(1, Math.floor(w / .27)), nz = Math.max(1, Math.floor(d / .3)), cells = r.some(times(nx * nz, i => i), ids.length); return ids.slice(0, cells.length).map((id, i) => [id, x - w / 2 + w * ((cells[i] % nx) + .5) / nx + r.u(-.02, .02), z - d / 2 + d * (Math.floor(cells[i] / nx) + .5) / nz + r.u(-.02, .02), r.i(0, TAU), BOOKS.includes(id) ? { lay: 1 } : {}]); };
/* groups: items in group space, wall at z = 0, front towards +z */
const g = {
  sofa: r => [['sofa', 0, .46, 180], ['cushion_01', -.5, .92, 180], ...(r.f() > .4 ? [['cushion_01', .4, .92, 180]] : []), ['table_03', r.u(-.15, .15), 1.95, 0], ...spread(r, 0, 1.95, .9, .5, [...r.some(SMALL, r.i(2, 4)), 'book_02'])],
  tv: () => [['tvstand', 0, .33, 0], ['tv_screen', 0, .3, 180, { fixed: 1 }]],
  reading: r => [['chair_01', 0, .5, 180], ['table_04', .75, .36, 0], [r.pick(['lamp_01', 'lamp_02']), .75, .36, 0]],
  dining: (r, n = 6) => [['table_01', 0, 0, 0], ...[[-.4, .86, 180], [.4, .86, 180], [-.4, -.86, 0], [.4, -.86, 0], [1.12, 0, 270], [-1.12, 0, 90]].slice(0, n).map(c => ['chair_04', ...c]), ...[[-.42, .26], [.42, .26], [-.42, -.26], [.42, -.26]].slice(0, n).map(p => ['plate_01', ...p, 0]), ...r.some([['bowl_02', 0, 0, 0], ['vase_01', -.14, -.24, 0], ['cup_03', -.13, .26, 40], ['cup_03', .14, -.27, 200], ['pan_01', .13, .22, 90]], 4)],
  cafe: r => [['table_04', 0, 0, 0], ['chair_04', 0, .62, 180], ['chair_04', 0, -.62, 0], [r.pick(CUPS), -.09, .08, r.i(0, TAU)], [r.pick(CUPS), .1, -.08, r.i(0, TAU)]],
  desk: r => [['table_02', 0, .48, 180], ['chair_04', r.u(-.2, .2), 1.35, 180], ...times(r.i(4, 6), i => [BOOKS[i % 3], -.42 + i * .12, .55, 90]), ['lamp_02', .42, .3, 0], [r.pick(CUPS), .42, .62, r.i(0, TAU)]],
  side: r => [['cabinet', 0, .3, 0], ...[-.55, -.18, .18, .55].slice(0, r.i(2, 4)).map(x => [r.pick(['vase_01', 'vase_02', 'clock', 'lamp_02', 'bowl_07', 'box', 'shoebox_01']), x, .3, 0])],
  counter: r => [['refrigerator', -1.3, .42, 0], ['cabinet', 0, .3, 0], ['small_appliance_01', -.55, .32, 0], ['small_appliance_02', -.2, .32, 0], ['knifeblock', .1, .3, 0], [r.pick(BOWLS), .42, .3, 0]],
  island: r => [['table_02', 0, 0, 0], ['chair_05', -.35, .85, 0], ['chair_05', .35, .85, 0], ...spread(r, 0, 0, 1, .6, ['plate_01', 'plate_01', r.pick(BOWLS), ...r.some(CUPS, 2)])],
  shelf: (r, n = r.i(1, 3)) => times(n, i => ['wall_cabinet_01', (i - (n - 1) / 2) * .53, .22, 0]),
  rows: (r, n = 4) => times(n, k => [0, 1, 2].slice(0, 2 + (n < 5)).map(i => ['wall_cabinet_01', k * .95, (i - 1) * .54, 90])).flat(),
  rack: r => [['rack_01', 0, .2, 0], ...r.some(['shoe_02', 'shoe_04', 'basket', 'shoebox_01'], 2).map((id, i) => [id, i * .42 - .21, .2, 0])],
  shoes: r => r.some(['shoe_02', 'shoe_04'], 2).map((id, i) => [id, i * .42, .25, r.i(-15, 15)]),
  bike: () => [['bike_01', 0, .36, 90, { fixed: 1 }]],
  plant: r => [[r.pick(['indoor_plant_01', 'indoor_plant_02']), 0, .42, r.i(0, TAU)]], bin: r => [[r.pick(['bin_01', 'bin_02']), 0, .34, 0]],
  stack: (r, n = r.i(2, 5)) => [...times(n, () => ['crate', r.u(-.02, .02), .3 + r.u(-.02, .02), r.i(-9, 9)]), ...(r.f() > .4 ? [[r.pick(['vase_01', 'lamp_02', 'can', 'basket']), 0, .3, 0]] : [])],
  tins: (r, n = 3) => times(n, k => times(n - k, i => ['can', (i - (n - k - 1) / 2) * .172, 0, 0, { m: .25 }])).flat(),
  dominoes: (r, n = r.i(9, 15)) => { const c = r.pick([-1, 0, 1]) * r.u(.07, .12); let x = 0, z = 0, a = 0; return times(n, () => { const o = ['domino', x, z, a * 180 / Math.PI]; x += .17 * Math.cos(a); z -= .17 * Math.sin(a); a += c; return o; }).concat([['football', x + .02 * Math.cos(a), z - .02 * Math.sin(a), 0]]); },
  lane: r => [['bowling', -1.9, 0, 0], ...times(4, k => times(k + 1, i => ['domino', .6 + k * .24, (i - k / 2) * .27, 90, { size: 1 }])).flat()],
  plinths: r => times(r.i(3, 5), i => [['stool_02', i * .62, 0, 0], [r.pick([...VASES, 'clock', 'bowl_07', 'lamp_02']), i * .62, 0, r.i(0, TAU)]]).flat(),
  bowl: () => [['bowling', 0, 0, 0]],
  ball: r => [[r.pick(['football', 'basketball']), 0, 0, 0]]
};
// size: width and depth ranges; must / may: [group, wall or mid, argument]; act: which object acts, aimed at which object
export const KINDS = {
  living: { size: [[5.4, 7.6], [4.6, 6.2]], floors: ['wood', 'wood', 'carpet'], must: [['sofa', 'wall'], ['ball', 'mid']], may: [['tv', 'wall'], ['reading', 'wall'], ['plant', 'wall'], ['side', 'wall'], ['shelf', 'wall'], ['rack', 'wall']], rugs: 1, act: ['table_03', null, 'push'] },
  dining: { size: [[4.6, 7], [4.4, 6]], floors: ['wood', 'tile'], must: [['dining', 'mid', [4, 6]]], may: [['side', 'wall'], ['plant', 'wall'], ['shelf', 'wall'], ['reading', 'wall']], act: ['table_01', null, 'push'] },
  study: { size: [[4, 5.8], [3.8, 5]], floors: ['wood', 'carpet'], must: [['desk', 'wall']], may: [['shelf', 'wall'], ['reading', 'wall'], ['plant', 'wall'], ['bin', 'wall'], ['side', 'wall']], rugs: 1, act: ['book', null, 'tip'] },
  play: { size: [[5.4, 7.4], [4.6, 6.4]], floors: ['wood', 'carpet'], must: [['dominoes', 'mid']], may: [['sofa', 'wall'], ['plant', 'wall'], ['rack', 'wall'], ['side', 'wall'], ['tins', 'mid'], ['ball', 'mid']], act: ['domino', null, 'tip'] },
  moving: { size: [[5, 7], [4.4, 6]], floors: ['wood', 'concrete'], must: [['stack', 'mid', [3, 5]], ['stack', 'mid', [2, 4]], ['bowl', 'mid']], may: [['stack', 'mid', [2, 3]], ['sofa', 'wall'], ['shelf', 'wall'], ['side', 'wall'], ['plant', 'wall'], ['bike', 'wall']], act: ['bowling', ['crate'], 'throw', 7] },
  kitchen: { size: [[4.6, 6.2], [4, 5.2]], floors: ['tile'], must: [['counter', 'wall'], ['island', 'mid']], may: [['cafe', 'mid'], ['bin', 'wall'], ['shelf', 'wall', [1, 2]], ['plant', 'wall']], act: ['table_02', null, 'push'] },
  cafe: { size: [[6.4, 8.6], [5.4, 7]], floors: ['concrete', 'wood'], must: [['cafe', 'mid'], ['cafe', 'mid'], ['cafe', 'mid'], ['cafe', 'mid']], may: [['cafe', 'mid'], ['side', 'wall'], ['plant', 'wall'], ['plant', 'wall']], act: ['table_04', ['table_04'], 'push'] },
  office: { size: [[6.6, 8.8], [5.2, 6.8]], floors: ['carpet'], must: [['desk', 'wall'], ['desk', 'wall'], ['desk', 'wall']], may: [['shelf', 'wall'], ['plant', 'wall'], ['bin', 'wall'], ['cafe', 'mid'], ['stack', 'wall', [2, 3]]], act: ['book', null, 'tip'] },
  library: { size: [[6.4, 8.4], [5, 6.4]], floors: ['wood', 'carpet'], must: [['rows', 'mid', [4, 5]]], may: [['reading', 'wall'], ['plant', 'wall'], ['side', 'wall']], act: ['wall_cabinet_01', null, 'topple'] },
  hall: { size: [[3.6, 4.4], [5.4, 7]], floors: ['tile', 'wood'], must: [['rack', 'wall'], ['tins', 'mid', [3, 4]], ['bowl', 'mid']], may: [['bike', 'wall'], ['shoes', 'wall'], ['plant', 'wall'], ['stack', 'wall', [2, 3]], ['side', 'wall']], act: ['bowling', ['can'], 'roll', 5] },
  storage: { size: [[5, 6.8], [5, 6.6]], floors: ['concrete'], must: [['rows', 'mid', [2, 2]], ['stack', 'mid', [3, 5]], ['tins', 'mid', [3, 4]]], may: [['stack', 'wall', [3, 5]], ['stack', 'wall', [2, 4]], ['bike', 'wall'], ['rack', 'wall'], ['bin', 'wall']], act: ['wall_cabinet_01', null, 'topple'] },
  games: { size: [[6.4, 8.6], [4.6, 6]], floors: ['wood'], must: [['lane', 'mid']], may: [['tins', 'mid', [4, 4]], ['sofa', 'wall'], ['side', 'wall'], ['plant', 'wall'], ['ball', 'mid']], act: ['bowling', ['domino'], 'roll', 5] },
  gallery: { size: [[6.6, 9], [5, 6.6]], floors: ['concrete', 'wood'], must: [['plinths', 'mid'], ['plinths', 'mid'], ['bowl', 'mid']], may: [['plinths', 'mid'], ['plant', 'wall'], ['plant', 'wall']], act: ['bowling', ['stool_02'], 'throw', 7] },
  terrace: { size: [[5.6, 8], [4.8, 6.4]], floors: ['concrete', 'grass'], outdoor: 1, must: [['dining', 'mid', [4, 6]], ['ball', 'mid']], may: [['cafe', 'mid'], ['plant', 'wall'], ['plant', 'wall'], ['tins', 'mid', [3, 4]]], act: ['table_01', null, 'push'] }
};
export const STYLES = { linen: 1, sage: 1, clay: 1, white: 1, brick: 1, evening: 1, ocean: 1, outdoor: 1 };
const turnIn = (x, z, a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return [x * c + z * s, -x * s + z * c]; };
export function generate(kind, seed) {
  const K = KINDS[kind], r = rng(seed * 7919 + 13); r.f(); const w = +r.u(...K.size[0]).toFixed(2), d = +r.u(...K.size[1]).toFixed(2), style = K.outdoor ? 'outdoor' : r.pick(['linen', 'sage', 'clay', 'white', 'brick', 'evening', 'ocean']);
  const objs = [], boxes = [], groups = [...K.must.map(x => [...x, 1]), ...r.some(K.may, r.i(2, K.may.length)).map(x => [x[0], x[1], x[2], 0])].map(x => x.length === 4 ? x : [x[0], x[1], null, 1]);
  const put = (name, where, arg, need) => {
    const items = g[name](r, arg ? r.i(...arg) : undefined); if (objs.length + items.length > 40) return !need;
    for (let t = 0; t < 90; t++) {
      let a, x, z; if (where === 'wall') { const s = r.pick(['back', 'back', 'left', 'right']); a = s === 'back' ? 0 : s === 'left' ? 90 : 270; const L = s === 'back' ? w : d, u = r.u(-L / 2 + .2, L / 2 - .2); x = s === 'back' ? u : (s === 'left' ? -1 : 1) * (w / 2 - .03); z = s === 'back' ? -d / 2 + .03 : u * (s === 'right' ? .7 : 1) - (s === 'right' ? .3 : 0); }
      else { a = name === 'rows' || name === 'lane' || name === 'dominoes' ? r.pick([0, 0, 180, name === 'rows' ? 0 : 90]) : r.i(0, 23) * 15; x = r.u(-w / 2, w / 2); z = r.u(-d / 2, d / 2); }
      const list = items.map(([id, px, pz, turn, opt]) => { const [qx, qz] = turnIn(px, pz, a); return S.make(id, x + qx, z + qz, (turn + a + 720) % 360, opt || {}); });
      const bb = list.map(o => { const e = S.ext(o); return [o.p[0] + e.lo[0], o.p[0] + e.hi[0], o.p[2] + e.lo[2], o.p[2] + e.hi[2]]; }), gap = where === 'wall' ? .05 : .12;
      if (bb.some(b => b[0] < -w / 2 + .02 || b[1] > w / 2 - .02 || b[2] < -d / 2 + .02 || b[3] > d / 2 - .02)) continue; if (bb.some(b => boxes.some(c => b[0] < c[1] + gap && b[1] > c[0] - gap && b[2] < c[3] + gap && b[3] > c[2] - gap))) continue;
      for (const o of list) { o.p[1] = S.restHeight(o, objs); objs.push(o); } boxes.push(...bb); return true; }
    return !need; };
  for (const [n, where, arg, need] of groups) if (!put(n, where, arg, need)) return null;
  /* the action */
  const [who, aim, how, speed = 6.5] = K.act, me = objs.filter(o => who === 'ball' ? ['football', 'basketball'].includes(o.id) : o.id.startsWith(who)), o = me[0]; if (!o) return null;
  const to = aim && objs.filter(t => t !== o && aim.includes(t.id)).sort((p, q) => Math.hypot(p.p[0] - o.p[0], p.p[2] - o.p[2]) - Math.hypot(q.p[0] - o.p[0], q.p[2] - o.p[2]))[0], dir = to ? Math.round(Math.atan2(-(to.p[2] - o.p[2]), to.p[0] - o.p[0]) * 180 / Math.PI) : Math.round(o.turn), top = S.ITEMS[o.id].m * 24, dist = to ? Math.hypot(to.p[0] - o.p[0], to.p[2] - o.p[2]) : 0; if (aim && !to) return null;
  if (how === 'throw') { if (dist < .9) return null; const v = speed * r.u(.85, 1.1), y = to.p[1] + S.ext(to).hi[1] * .75; let up = 5; for (let k = 2; k < 60; k++) { const q = k * Math.PI / 180, t = Math.max(.01, dist - .3) / (v * Math.cos(q)); if (o.p[1] + v * Math.sin(q) * t - 4.905 * t * t >= y) { up = k; break; } } o.act = { kind: 'throw', dir, v: +v.toFixed(1), up }; }
  else if (how === 'roll') o.act = { kind: 'throw', dir, v: speed, up: 0 };
  else if (how === 'push') o.act = { kind: 'push', dir: to ? dir : r.pick([0, 90, 180, 270]) + r.i(-15, 15), F: top * r.u(.5, .75), at: 2 };
  else if (how === 'tip') { const n = me[1]; if (!n) return null; o.act = { kind: 'push', dir: Math.round(Math.atan2(-(n.p[2] - o.p[2]), n.p[0] - o.p[0]) * 180 / Math.PI), F: top * (o.id === 'domino' ? .4 : .55), at: 2 }; }
  else { const row = me.filter(q => Math.abs(q.p[0] - o.p[0]) < .1 || Math.abs(q.p[2] - o.p[2]) < .1), n = me.find(q => Math.hypot(q.p[0] - o.p[0], q.p[2] - o.p[2]) > .9 && Math.hypot(q.p[0] - o.p[0], q.p[2] - o.p[2]) < 1) || me.at(-1), dr = Math.round(Math.atan2(-(n.p[2] - o.p[2]), n.p[0] - o.p[0]) * 180 / Math.PI); me.slice(0, 3).filter(q => row.includes(q)).forEach(q => { q.act = { kind: 'push', dir: dr, F: top * .42, at: 2 }; }); }
  /* windows, door, rug, pictures */
  const wide = (s, u, h = 1.1) => !objs.some(b => { const e = S.ext(b); if (b.p[1] + e.hi[1] < h) return false; return s === 'back' ? b.p[2] + e.lo[2] < -d / 2 + .5 && Math.abs(b.p[0] - u) < 1 : b.p[0] * (s === 'left' ? -1 : 1) > w / 2 - .6 && Math.abs(b.p[2] - u) < 1; });
  const win = K.outdoor ? [] : r.some(['left', 'back', 'left', 'right'], r.i(1, 2)).map(side => ({ side, u: +r.u(-.22, .22).toFixed(2) * (side === 'back' ? w : d), w: +r.u(1, 2.2).toFixed(2), h: +r.u(1, 1.5).toFixed(2) })).filter((q, i, l) => l.findIndex(z => z.side === q.side) === i && wide(q.side, q.u)), decor = [];
  if (K.rugs && r.f() > .25) { const c = objs.find(b => b.id === 'table_03') || objs[0]; decor.push([r.pick(['rug_01', 'rug_02']), +c.p[0].toFixed(2), +c.p[2].toFixed(2), Math.round(c.turn)]); }
  if (!K.outdoor) for (let k = 0, n = kind === 'gallery' ? 7 : r.i(1, 4); k < n; k++) { const x = kind === 'gallery' ? -w / 2 + w * (k + 1) / (n + 1) : r.u(-w / 2 + .5, w / 2 - .5), b = win.find(q => q.side === 'back'); if ((!b || Math.abs(x - b.u) > b.w / 2 + .4) && wide('back', x, 1.3) && !decor.some(q => q[0].startsWith('pic') && Math.abs(q[1] - x) < .5)) decor.push([r.pick(['picture_01', 'picture_02', 'picture_03', 'picture_04']), +x.toFixed(2), 1.6]); }
  return { floor: r.pick(K.floors), gravity: 'earth', objs, shell: { w, d, style, win, door: K.outdoor ? null : r.pick(['right', 'left'].filter(s => !win.some(q => q.side === s)).concat('none')), decor } };
}
// Try a few versions of the room's action in PhysX and keep the one that sets the most objects moving.
export async function liven(doc, seed, moved) {
  const acting = doc.objs.filter(o => o.act); if (acting.length !== 1) return moved(doc); const o = acting[0], a0 = { ...o.act }, r = rng(seed + 99), lo = v => Math.max(0, v); let best = a0, m = -1;
  for (let k = 0; k < 8 && m < 9; k++) { o.act = k ? a0.kind === 'throw' ? { ...a0, dir: Math.round(a0.dir + r.u(-9, 9)), v: +Math.min(10, a0.v * r.u(.85, 1.3)).toFixed(1), up: Math.round(lo(a0.up + (a0.up ? r.u(-8, 12) : 0))) } : { ...a0, dir: Math.round(a0.dir + r.u(-12, 12)), F: a0.F * r.u(.8, 1.25) } : a0; const n = await moved(doc); if (n > m) { m = n; best = o.act; } }
  o.act = best; return m;
}
