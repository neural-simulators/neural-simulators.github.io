// Scene logic without any drawing: shapes, resting heights, picking, and the plain-data scene that PhysX runs.
import { ITEMS, FLOORS, GRAVITY } from './catalog.js';
export { ITEMS };
export const SHELL = { w: 6.4, d: 5, style: 'linen', win: [{ side: 'left', u: -.2, w: 1.7, h: 1.35 }], door: 'right', decor: [] }, HIGH = 2.6; // metres; x to the right, y up, z towards the viewer
const RAD = Math.PI / 180, shapes = {}; let COL = {};
export const setColliders = c => { COL = c; };
export const rot = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const inv = q => [-q[0], -q[1], -q[2], q[3]];
export const dirVec = (deg, up = 0) => [Math.cos(deg * RAD) * Math.cos(up * RAD), Math.sin(up * RAD), -Math.sin(deg * RAD) * Math.cos(up * RAD)];
export function quat(o) { // turn about the vertical, after laying the object flat if asked
  const a = o.turn * RAD / 2, s = Math.sin(a), c = Math.cos(a); if (!o.lay) return [0, s, 0, c];
  const h = Math.SQRT1_2; return [-h * c, s * h, h * s, c * h];
}
function planesOf(v) { // faces of a small convex point set
  const P = []; for (let i = 0; i < v.length; i += 3) P.push([v[i], v[i + 1], v[i + 2]]);
  const out = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let k = j + 1; k < P.length; k++) {
    const u = P[j].map((x, n) => x - P[i][n]), w = P[k].map((x, n) => x - P[i][n]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n); if (l < 1e-9) continue; n = n.map(x => x / l);
    let d = n[0] * P[i][0] + n[1] * P[i][1] + n[2] * P[i][2], lo = 0, hi = 0;
    for (const p of P) { const e = n[0] * p[0] + n[1] * p[1] + n[2] * p[2] - d; lo = Math.min(lo, e); hi = Math.max(hi, e); }
    if (lo < -1e-6 && hi > 1e-6) continue; if (hi > 1e-6) { n = n.map(x => -x); d = -d; }
    if (!out.some(e => e[0] * n[0] + e[1] * n[1] + e[2] * n[2] > .9999)) out.push([...n, d]);
  }
  return out.flat();
}
export function shape(id) {
  if (shapes[id]) return shapes[id];
  const it = ITEMS[id]; let s;
  if (it.shape === 'sphere') s = { sphere: it.r };
  else if (it.shape === 'box') { const [x, y, z] = it.half, v = []; for (const a of [-x, x]) for (const b of [-y, y]) for (const c of [-z, z]) v.push(a, b, c); s = { box: it.half, parts: [v], planes: [[1, 0, 0, x, -1, 0, 0, x, 0, 1, 0, y, 0, -1, 0, y, 0, 0, 1, z, 0, 0, -1, z]] }; }
  else if (it.shape === 'hull') s = { parts: it.parts, planes: it.parts.map(planesOf) };
  else s = { parts: COL[id].parts, planes: COL[id].planes };
  return shapes[id] = s;
}
const memo = new Map();
export function ext(o) { // box around the object, relative to its origin, in room axes
  const k = o.id + '|' + o.turn + '|' + (o.lay ? 1 : 0) + '|' + (o.size || 1); if (memo.has(k)) return memo.get(k);
  const s = shape(o.id), z = o.size || 1, q = quat(o); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  if (s.sphere) { lo = [-1, -1, -1].map(x => x * s.sphere * z); hi = lo.map(x => -x); }
  else for (const v of s.parts) for (let i = 0; i < v.length; i += 3) { const p = rot(q, [v[i] * z, v[i + 1] * z, v[i + 2] * z]); for (let n = 0; n < 3; n++) { lo[n] = Math.min(lo[n], p[n]); hi[n] = Math.max(hi[n], p[n]); } }
  const e = { lo, hi }; memo.set(k, e); return e;
}
export function rayHit(o, from, dir) { // [entry, exit] distances along a ray, or null
  const s = shape(o.id), z = o.size || 1, f = [0, 1, 2].map(i => from[i] - o.p[i]);
  if (s.sphere) { const r = s.sphere * z, b = f[0] * dir[0] + f[1] * dir[1] + f[2] * dir[2], c = f[0] ** 2 + f[1] ** 2 + f[2] ** 2 - r * r, D = b * b - c; return D < 0 ? null : [-b - Math.sqrt(D), -b + Math.sqrt(D)]; }
  const iq = inv(quat(o)), a = rot(iq, f), d = rot(iq, dir); let best = null;
  for (const pl of s.planes) { let t0 = -1e9, t1 = 1e9;
    for (let i = 0; i < pl.length && t0 < t1; i += 4) { const nd = pl[i] * d[0] + pl[i + 1] * d[1] + pl[i + 2] * d[2], e = pl[i + 3] * z - (pl[i] * a[0] + pl[i + 1] * a[1] + pl[i + 2] * a[2]);
      if (Math.abs(nd) < 1e-9) { if (e < 0) t1 = -1e9; } else if (nd > 0) t1 = Math.min(t1, e / nd); else t0 = Math.max(t0, e / nd); }
    if (t0 < t1) best = best ? [Math.min(best[0], t0), Math.max(best[1], t1)] : [t0, t1]; }
  return best;
}
const near = (o, e, b) => { const f = ext(b); return o.p[0] + e.lo[0] < b.p[0] + f.hi[0] && o.p[0] + e.hi[0] > b.p[0] + f.lo[0] && o.p[2] + e.lo[2] < b.p[2] + f.hi[2] && o.p[2] + e.hi[2] > b.p[2] + f.lo[2]; };
export function restHeight(o, others) { // height of the origin when the object is lowered straight down onto what is there
  const e = ext(o), it = ITEMS[o.id]; let y = -e.lo[1]; if (it.floor) return y + .001;
  const under = others.filter(b => b !== o && near(o, e, b)), K = 11, me = { ...o, p: [o.p[0], 0, o.p[2]] };
  if (under.length) for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) {
    const x = o.p[0] + e.lo[0] + (e.hi[0] - e.lo[0]) * (i + .5) / K, z = o.p[2] + e.lo[2] + (e.hi[2] - e.lo[2]) * (j + .5) / K;
    const low = rayHit(me, [x, 20, z], [0, -1, 0]); if (!low) continue;
    for (const b of under) { const h = rayHit(b, [x, 20, z], [0, -1, 0]); if (h) y = Math.max(y, 20 - h[0] - (20 - low[1])); }
  }
  return y + .004;
}
export function riders(o, all) { // everything standing on an object, directly or not
  const out = new Set(), todo = [o];
  while (todo.length) { const s = todo.pop(), top = s.p[1] + ext(s).hi[1];
    for (const b of all) { if (b === o || out.has(b) || ITEMS[b.id].floor) continue; const e = ext(b), f = ext(s), by = b.p[1] + e.lo[1];
      if (b.p[0] > s.p[0] + f.lo[0] && b.p[0] < s.p[0] + f.hi[0] && b.p[2] > s.p[2] + f.lo[2] && b.p[2] < s.p[2] + f.hi[2] && by > s.p[1] + f.lo[1] + .02 && by < top + .03) { out.add(b); todo.push(b); } } }
  return [...out];
}
let next = 1;
export function make(id, x, z, turn = 0, opt = {}) {
  const it = ITEMS[id]; return { uid: next++, id, p: [x, 0, z], turn, lay: opt.lay ? 1 : 0, size: opt.size || 1, m: opt.m ?? it.m, f: opt.f ?? it.f, b: opt.b ?? it.b, fixed: opt.fixed ? 1 : 0, act: opt.act ? { ...opt.act } : null };
}
export const bump = n => { next = Math.max(next, n + 1); };
export function fromTemplate(t) {
  const objs = []; for (const [id, x, z, turn, opt] of t.o) { const o = make(id, x, z, turn, opt); o.p[1] = restHeight(o, objs); objs.push(o); }
  return { floor: t.floor, gravity: 'earth', objs, shell: { ...SHELL, ...t.shell, decor: t.decor } };
}
export function walls({ w, d, style }) { // what PhysX sees; outdoors there is only a hedge at the back and on the left
  const back = [[0, 1.5, -d / 2 - .1], [w / 2 + .2, 2, .1]], left = [[-w / 2 - .1, 1.5, 0], [.1, 2, d / 2]];
  if (style === 'outdoor') return [[[0, .45, -d / 2 - .15], [w / 2 + .3, .45, .15]], [[-w / 2 - .15, .45, 0], [.15, .45, d / 2]]];
  return [back, [[0, 1.5, d / 2 + .1], [w / 2 + .2, 2, .1]], left, [[w / 2 + .1, 1.5, 0], [.1, 2, d / 2]], [[0, 2.9, 0], [w / 2 + .2, .1, d / 2 + .2]]]; // the last one is the ceiling
}
export const AT = [.15, .5, .92], maxF = o => Math.min(330, Math.max(4, ITEMS[o.id].m * 24)); // strongest push in N; the training data ends near 335
export function actionPoint(o, at = 1) { const e = ext(o); return [(e.lo[0] + e.hi[0]) / 2, e.lo[1] + (e.hi[1] - e.lo[1]) * AT[at], (e.lo[2] + e.hi[2]) / 2]; }
export function action(o, i, a = o.act) {
  if (!a || a.kind === 'drop') return null;
  if (a.kind === 'throw') { const d = dirVec(a.dir, a.up), r = shape(o.id).sphere, v = d.map(x => x * a.v); return { body: i, v, w: r && !a.up ? [v[2] / r, 0, -v[0] / r] : [0, 0, 0] }; }
  return pusher(o, i, a);
}
function sweep(o, from, d) { // how far the whole front face of the block (12 x 10 cm) gets along d before it meets the object: a grid of rays, plus the object's own corners
  const side = [-d[2], 0, d[0]], s = shape(o.id), z = o.size || 1; let best = 1e9;
  for (const u of [-.06, -.045, -.03, -.015, 0, .015, .03, .045, .06]) for (const h of [-.05, -.025, 0, .025, .05]) { const t = rayHit(o, [from[0] + side[0] * u, from[1] + h, from[2] + side[2] * u], d); if (t && t[0] > 0) best = Math.min(best, t[0]); }
  if (!s.sphere) { const q = quat(o); for (const v of s.parts) for (let i = 0; i < v.length; i += 3) { const p = rot(q, [v[i] * z, v[i + 1] * z, v[i + 2] * z]).map((x, k) => x + o.p[k] - from[k]); if (Math.abs(p[0] * side[0] + p[2] * side[2]) < .062 && Math.abs(p[1]) < .052) best = Math.min(best, p[0] * d[0] + p[2] * d[2]); } }
  return best < 1e9 ? best : null;
}
export function pusher(o, i, a) { // where the pushing block starts: 1 cm in front of the first surface its face meets at the chosen height
  const d = dirVec(a.dir), e = ext(o), c = actionPoint(o, a.at), h = e.hi[1] - e.lo[1], side = [-d[2], 0, d[0]]; let best = null;
  for (const dy of [0, -.06, .05, -.12, .1, -.2, .2, -.3, .3]) { const y = Math.min(e.hi[1] - Math.min(.04, h / 3), Math.max(e.lo[1] + Math.min(.05, h / 2), c[1] + dy * h)); for (const s of [0, .05, -.05]) { const p = [o.p[0] + c[0] + side[0] * s, o.p[1] + y, o.p[2] + c[2] + side[2] * s], from = p.map((x, k) => x - 5 * d[k]); from[1] = Math.max(from[1], .052); const t = rayHit(o, from, d), w = t && t[0] > 0 ? sweep(o, from, d) : null; if (w) { best = from.map((x, k) => x + (w - .06) * d[k]); break; } } if (best) break; }
  if (!best) { // nothing on the middle line at the usual heights (between table legs, above a plate): the nearest height, then the nearest place to the side, where the front face of the block does meet the object
    const all = []; for (const dy of [0, -.06, .06, -.12, .12, -.2, .2, -.3, .3, -.4, .4, .5]) for (const s of [0, .04, -.04, .08, -.08, .12, -.12, .16, -.16, .22, -.22, .3, -.3, .4, -.4]) all.push([Math.abs(dy) * h + 3 * Math.abs(s), dy, s]); all.sort((x, y) => x[0] - y[0]);
    for (const [, dy, s] of all) { const y = Math.min(e.hi[1] - Math.min(.04, h / 3), Math.max(e.lo[1] + Math.min(.05, h / 2), c[1] + dy * h)), from = [o.p[0] + c[0] + side[0] * s - 5 * d[0], Math.max(o.p[1] + y, .052), o.p[2] + c[2] + side[2] * s - 5 * d[2]], w = sweep(o, from, d); if (w) { best = from.map((x, k) => x + (w - .06) * d[k]); break; } } }
  best ??= [o.p[0] + c[0] - d[0] * .6, o.p[1] + c[1], o.p[2] + c[2] - d[2] * .6]; best[1] = Math.max(best[1], .052); const t = a.dir * RAD / 2;
  return { body: i, p: best, q: [0, Math.sin(t), 0, Math.cos(t)], dir: d, F: a.F, t0: .35, t1: .75 };
}
export function toSpec(doc, T = 6) {
  const bodies = doc.objs.map(o => { const s = shape(o.id), z = o.size || 1, y = o.p[1] + (o.act?.kind === 'drop' ? o.act.h : 0);
    const b = { key: o.id + '@' + z, p: [o.p[0], y, o.p[2]], q: quat(o), mass: o.m, friction: o.f, bounce: o.b, fixed: !!o.fixed, held: o.act?.kind === 'drop' };
    if (s.sphere) return { ...b, shape: 'sphere', r: s.sphere * z }; if (s.box) return { ...b, shape: 'box', half: s.box.map(x => x * z) };
    return { ...b, shape: 'hull', parts: z === 1 ? s.parts : s.parts.map(v => v.map(x => x * z)) }; });
  const F = FLOORS[doc.floor];
  return { gravity: GRAVITY[doc.gravity].g, floor: { friction: F.f, bounce: F.b }, statics: walls(doc.shell || SHELL).map(([p, half]) => ({ p, half })), bodies, actions: doc.objs.map((o, i) => o.act?.kind === 'throw' ? action(o, i) : null).filter(Boolean), tool: (i => i < 0 ? null : action(doc.objs[i], i))(doc.objs.findIndex(o => o.act?.kind === 'push' && !o.fixed)), T, fps: 60, hz: 480, settle: .75 };
}
export function summary(r, doc) { // per object: how far its centre ended from the start, how far it turned, highest drop
  return doc.objs.map((o, i) => { const a = i * 7, b = ((r.frames - 1) * r.n + i) * 7, p = r.poses, d = Math.abs(p[a + 3] * p[b + 3] + p[a + 4] * p[b + 4] + p[a + 5] * p[b + 5] + p[a + 6] * p[b + 6]);
    const up = rot([p[b + 3], p[b + 4], p[b + 5], p[b + 6]], rot(inv([p[a + 3], p[a + 4], p[a + 5], p[a + 6]]), [0, 1, 0]))[1];
    return { move: Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]), fall: p[a + 1] - p[b + 1], turn: 2 * Math.acos(Math.min(1, d)) / RAD, tilt: Math.acos(Math.max(-1, Math.min(1, up))) / RAD }; });
}
