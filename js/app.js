import { ITEMS, CATS, FLOORS, GRAVITY, DECOR } from './catalog.js';
import { TEMPLATES } from './templates.js';
import * as S from './scene.js';
import { generate, liven, STYLES } from './layouts.js';
import { View } from './view.js';
const $ = s => document.querySelector(s), D2 = 180 / Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* light or dark */
const theme = t => { const r = document.documentElement; if (t) { r.dataset.theme = t; try { localStorage.setItem('theme', t); } catch { /* private window */ } } const b = $('#theme'), to = r.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'; b.title = to; b.setAttribute('aria-label', to); }; theme(); $('#theme').onclick = () => theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
/* physics worker */
const W = new Worker('js/worker.js', { type: 'module' }), jobs = new Map(); let jid = 0;
W.onmessage = e => { const j = jobs.get(e.data.id); jobs.delete(e.data.id); e.data.err ? j[1](new Error(e.data.err)) : j[0](e.data.res); };
const phys = (kind, arg) => new Promise((a, b) => { jobs.set(++jid, [a, b]); W.postMessage({ id: jid, kind, arg }); });
/* state */
const st = { room: 'living', doc: null, sel: null, tab: 'predict', shelf: 'scenes', cat: 'furniture', mode: 'edit', layout: 'both', run: null, sum: null, t: 0, play: false, bad: new Set(), busy: false, ex: { what: 'slide', dir: 0, dist: 1, ask: 'action' }, q: null };
let view, hist = [], hi = -1;
const obj = u => st.doc.objs.find(o => o.uid === u), name = o => ITEMS[o.id].name, lower = o => name(o).toLowerCase(), sel = () => obj(st.sel);
const kg = m => m < 1 ? Math.round(m * 1000) + ' g' : (m < 10 ? m.toFixed(1) : Math.round(m)) + ' kg', newton = f => (f < 10 ? f.toFixed(1) : Math.round(f)) + ' N';
let toastT; const toast = (m, ms = 3200) => { const e = $('#toast'); e.textContent = m; e.hidden = !m; clearTimeout(toastT); if (m && ms) toastT = setTimeout(() => { e.hidden = true; }, ms); };
/* history */
const snap = () => JSON.stringify(st.doc);
function commit() { const s = snap(); if (s === hist[hi]) return; hist = hist.slice(0, hi + 1); hist.push(s); if (hist.length > 80) hist.shift(); hi = hist.length - 1; buttons(); check(); try { localStorage.setItem('room', JSON.stringify({ room: st.room, doc: st.doc })); } catch { /* private window */ } }
function travel(d) { if (!hist[hi + d]) return; hi += d; st.doc = JSON.parse(hist[hi]); if (!sel()) st.sel = null; edit(); refresh(); check(); }
function buttons() { $('#shuffle').hidden = !TEMPLATES[st.room].kind || st.mode !== 'edit'; $('#shuffle').disabled = st.busy; $('#undo').disabled = hi <= 0 || st.mode !== 'edit'; $('#redo').disabled = hi >= hist.length - 1 || st.mode !== 'edit'; }
let checkT; function check() { clearTimeout(checkT); checkT = setTimeout(async () => { const doc = st.doc, p = await phys('overlaps', S.toSpec(doc)); if (doc !== st.doc) return; st.bad = new Set(p.flat().map(i => doc.objs[i]?.uid)); st.pair = p[0]?.map(i => doc.objs[i]); marks(); status(); }, 120); }
/* drawing helpers */
const marks = () => view.mark({ doc: st.doc, sel: st.sel, bad: st.bad, arrows: st.tab === 'predict' });
function refresh() { view.sync(st.doc); view.setDecor(st.doc.shell); marks(); panel(); shelf(); tools(); buttons(); status(); }
function tools() { const o = sel(); $('#tools').hidden = !o || st.mode !== 'edit'; $('#layBtn').hidden = !o || !ITEMS[o.id].lay; $('#layBtn').textContent = o?.lay ? 'Stand up' : 'Lay flat'; }
function settle(o, r = S.riders(o, st.doc.objs)) { const y = o.p[1]; o.p[1] = S.restHeight(o, st.doc.objs.filter(b => !r.includes(b))); for (const b of r) b.p[1] += o.p[1] - y; }
function resettle() { const a = [...st.doc.objs].sort((x, y) => x.p[1] + S.ext(x).lo[1] - y.p[1] - S.ext(y).lo[1]), done = []; for (const o of a) { o.p[1] = S.restHeight(o, done); done.push(o); } }
/* left shelf */
function shelf() {
  document.querySelectorAll('[data-shelf]').forEach(b => b.setAttribute('aria-pressed', b.dataset.shelf === st.shelf)); const c = $('#cards'), rooms = st.shelf === 'scenes', key = st.shelf + st.cat; $('#cats').hidden = rooms; c.classList.toggle('rooms', rooms);
  if (c.dataset.k !== key) { c.dataset.k = key; c.innerHTML = rooms ? Object.entries(TEMPLATES).map(([k, t]) => `<button type="button" class="card" data-room="${k}"><img src="assets/thumb/room_${k}.webp" alt=""><b>${t.name}</b><span>${t.note}</span></button>`).join('') : Object.entries(ITEMS).filter(([, i]) => i.cat === st.cat).map(([k, i]) => `<button type="button" class="card" data-add="${k}"><img src="assets/thumb/${k}.webp" alt="" draggable="false">${i.name}</button>`).join('');
    $('#cats').innerHTML = Object.entries(CATS).map(([k, n]) => `<button type="button" class="chip" data-cat="${k}" aria-pressed="${k === st.cat}">${n}</button>`).join(''); }
  c.querySelectorAll('[data-room]').forEach(b => b.setAttribute('aria-pressed', b.dataset.room === st.room));
}
function docFor(k) { const t = TEMPLATES[k]; if (!t.seed) return S.fromTemplate(t); const d = generate(t.kind, t.seed); if (t.act) Object.assign(d.objs.find(o => o.act).act, t.act); return d; }
const camFor = ({ w, d, style }) => { const s = Math.max(w / 6.4, d / 5); return style === 'outdoor' ? [2.3 * s, 1.75 * s, 5 * s, 0, .75, -.5 * s] : [2.9 * s, 2.9 * s, 4.7 * s, .05, .4, -.45 * s]; };
const moved = async (doc, T = 4) => S.summary(await phys('run', { ...S.toSpec(doc, T), hz: 240 }), doc).filter(x => x.move > .04).length;
async function newLayout() { // random rooms until PhysX confirms one: nothing overlaps, nothing moves by itself, and the action sets things moving
  const k = TEMPLATES[st.room].kind; if (!k || st.busy) return; st.busy = true; buttons(); $('#shuffle').textContent = 'Arranging'; let best = null, top = -1;
  try { for (let i = 0; i < 12 && top < 5; i++) { const seed = Math.floor(Math.random() * 1e9), d = generate(k, seed); if (!d || (await phys('overlaps', S.toSpec(d))).length) continue; const still = { ...d, objs: d.objs.map(o => ({ ...o, act: null })) }; if (await moved(still, 1.5)) continue; const m = await liven(d, seed, moved); if (m > top) { top = m; best = d; } } } catch (e) { toast('PhysX could not check the new layout: ' + e.message, 6000); }
  st.busy = false; $('#shuffle').textContent = 'New layout'; buttons(); if (best) openRoom(st.room, best, true, true); else toast('No good layout found this time. Please try again.'); }
function openRoom(k, doc, frame = true, fresh = false) { st.room = k; st.doc = doc || docFor(k); st.doc.shell ??= { ...S.SHELL, decor: TEMPLATES[k].decor || [] }; for (const o of st.doc.objs) S.bump(o.uid); st.sel = doc && !fresh ? null : st.doc.objs.find(o => o.act)?.uid ?? null; st.q = null; view.sync(st.doc); edit(); refresh(); if (frame) view.frame(!doc && TEMPLATES[k].cam || camFor(st.doc.shell)); commit(); }
function add(id, x, z) {
  if (st.doc.objs.length >= 40) return toast('A room holds up to 40 objects.'); edit(); const o = S.make(id, x ?? 0, z ?? .4), e = S.ext(o), n = [(e.hi[0] - e.lo[0]) / 2, (e.hi[2] - e.lo[2]) / 2];
  if (x === undefined) { const free = (a, b) => st.doc.objs.every(u => { const f = S.ext(u); return a + n[0] < u.p[0] + f.lo[0] || a - n[0] > u.p[0] + f.hi[0] || b + n[1] < u.p[2] + f.lo[2] || b - n[1] > u.p[2] + f.hi[2]; });
    search: for (let r = 0; r < 3; r += .15) for (let a = 0; a < 6.28; a += .5) { const u = r * Math.cos(a), v = .5 + r * Math.sin(a); if (Math.abs(u) + n[0] < st.doc.shell.w / 2 - .05 && Math.abs(v) + n[1] < st.doc.shell.d / 2 - .05 && free(u, v)) { o.p[0] = u; o.p[2] = v; break search; } } }
  o.p[1] = S.restHeight(o, st.doc.objs); st.doc.objs.push(o); st.sel = o.uid; return o;
}
function inside() { const { w, d } = st.doc.shell; for (const o of st.doc.objs) { const e = S.ext(o), x = Math.max(-w / 2 + .01 - e.lo[0], Math.min(w / 2 - .01 - e.hi[0], o.p[0])), z = Math.max(-d / 2 + .01 - e.lo[2], Math.min(d / 2 - .01 - e.hi[2], o.p[2])); o.p[0] = x; o.p[2] = z; } resettle(); }
/* right panel */
const slider = (k, label, v, lo, hi, txt, log) => `<div class="sl"><div><label for="r-${k}">${label}</label><output id="o-${k}">${txt}</output></div><input type="range" id="r-${k}" data-r="${k}" min="0" max="1000" value="${Math.round(1000 * (log ? Math.log(v / lo) / Math.log(hi / lo) : (v - lo) / (hi - lo)))}"></div>`;
const opts = (k, list, cur) => `<div class="opts">${list.map(([v, n, s]) => `<button type="button" data-o="${k}" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${n}${s ? `<span>${s}</span>` : ''}</button>`).join('')}</div>`, seg = (k, list, cur) => `<div class="seg wide">${list.map(([v, n]) => `<button type="button" data-o="${k}" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${n}</button>`).join('')}</div>`;
const R = { // sliders: [lowest, highest, logarithmic, text, setter]
  m: o => [ITEMS[o.id].m / 5, ITEMS[o.id].m * 5, 1, kg], f: () => [.05, 1.2, 0, v => v.toFixed(2)], b: () => [0, .95, 0, v => v.toFixed(2)], size: () => [.6, 1.6, 0, v => Math.round(v * 100) + '%'],
  F: o => [view.maxF(o) / 60, view.maxF(o), 1, newton], v: () => [.3, 10, 0, v => v.toFixed(1) + ' m/s'], up: () => [0, 75, 0, v => Math.round(v) + '°'], h: () => [.1, 1.6, 0, v => v.toFixed(2) + ' m'], dist: () => [.3, 2.5, 0, v => v.toFixed(1) + ' m'], w: () => [3.4, 9, 0, v => v.toFixed(1) + ' m'], d: () => [3.4, 8, 0, v => v.toFixed(1) + ' m'] };
const sl = (k, label, v, o) => { const [a, b, g, t] = R[k](o); return slider(k, label, clamp(v, a, b), a, b, t(v), g); };
const describe = (o, a = o.act) => a.kind === 'push' ? `Push, ${newton(a.F)}` : a.kind === 'throw' ? `Throw, ${a.v.toFixed(1)} m/s` : `Drop from ${a.h.toFixed(2)} m`;
const roomPanel = () => `<h3>Room size</h3>${sl('w', 'Width', st.doc.shell.w)}${sl('d', 'Depth', st.doc.shell.d)}<h3>Floor</h3>${opts('floor', Object.entries(FLOORS).map(([k, f]) => [k, f.name]), st.doc.floor).replace('opts', 'opts two')}<h3>Gravity</h3>${seg('gravity', Object.entries(GRAVITY).map(([k, g]) => [k, g.name]), st.doc.gravity)}`;
function panel() {
  const P = $('#panel'), o = sel(); if (st.tab === 'explain') return P.innerHTML = explainPanel(o);
  if (!o) { const a = st.doc.objs.filter(x => x.act); return P.innerHTML = `<h2>${TEMPLATES[st.room].name}</h2><p class="sub">Click an object to change it, or drag it somewhere else.</p><h3>Actions</h3>${a.length ? `<ul class="list">${a.map(x => `<li><button type="button" data-pick="${x.uid}">${name(x)}<span>${describe(x)}</span></button></li>`).join('')}</ul>` : '<p class="sub">Nothing is pushed or thrown yet. Click an object to choose what happens to it.</p>'}${roomPanel()}`; }
  const it = ITEMS[o.id], a = o.act;
  P.innerHTML = `<h2>${it.name}</h2><p class="sub">Drag it to move it. Things standing on it come along.</p>${sl('m', 'Weight', o.m, o)}${sl('f', 'Grip', o.f, o)}${sl('b', 'Bounce', o.b, o)}${it.shape ? sl('size', 'Size', o.size, o) : ''}<label class="check"><input type="checkbox" id="fixed" ${o.fixed ? 'checked' : ''}>Fixed in place</label>
   <h3>What happens to it</h3>${seg('kind', [['none', 'Nothing'], ['push', 'Push'], ['throw', 'Throw'], ['drop', 'Drop']], a?.kind || 'none')}${!a ? '' : a.kind === 'push' ? sl('F', 'Force, for 0.4 s', a.F, o) + '<h3>Where</h3>' + seg('at', [[0, 'Low'], [1, 'Middle'], [2, 'Top']], a.at) : a.kind === 'throw' ? sl('v', 'Speed', a.v, o) + sl('up', 'Upwards', a.up, o) : sl('h', 'Height', a.h, o)}${a && a.kind !== 'drop' ? '<p class="sub" style="margin-top:12px">Drag the blue dot in the room to aim.</p>' : ''}`;
}
const WHAT = { slide: ['Slides', 'along the floor or table'], tip: ['Tips over', 'onto its side'], fly: ['Flies', 'in an arc'], fall: ['Falls off', 'what it stands on'] };
const onTop = o => o.p[1] + S.ext(o).lo[1] > .05;
function explainPanel(o) {
  const x = st.ex, q = st.q; if (!o || o.fixed) return `<h2>What caused it?</h2><p class="sub">Click any object in the room. You choose how it moves, and NeuWorld has to work out what made it move that way.</p>`;
  const w = Object.entries(WHAT).filter(([k]) => k !== 'fall' || onTop(o)), ball = !!S.shape(o.id).sphere, list = w.filter(([k]) => k !== 'tip' || !ball).map(([k, [n, s]]) => [k, ball && k === 'slide' ? 'Rolls' : n, s]);
  return `<h2>${name(o)}</h2><p class="sub">Choose how it should move.</p><h3>Motion</h3>${opts('what', list, x.what)}<h3>Direction</h3>${seg('exdir', [[180, 'Left'], [90, 'Back'], [270, 'Front'], [0, 'Right']], x.dir)}${x.what === 'slide' || x.what === 'fly' ? sl('dist', 'How far', x.dist, o) : ''}
   <h3>Question for NeuWorld</h3>${opts('ask', [['action', 'Which action caused this?', 'It sees the motion, not the push'], ['mass', 'How heavy is it?', 'It sees the push and the motion, not the weight']], x.ask)}<button type="button" class="run wide-btn" id="make" ${st.busy ? 'disabled' : ''}>${st.busy ? 'Working' : 'Make this motion'}</button>
   ${q ? `<div class="answer"><b>NeuWorld's answer</b><span class="sub">Not connected yet. It will appear here.</span></div><div class="answer"><b>${q.ask === 'mass' ? 'Real weight' : 'Real cause'}</b>${q.open ? `<span>${q.truth}</span>` : '<button type="button" class="ghost" id="reveal">Show it</button>'}</div>${q.note ? `<p class="sub" style="margin-top:10px">${q.note}</p>` : ''}` : ''}`;
}
/* NeuWorld: saved predictions for the starting rooms; any change to the room needs a new prediction */
const keyOf = d => JSON.stringify([d.floor, d.gravity, d.shell.w, d.shell.d, d.objs.map(o => [o.id, o.p.map(x => +x.toFixed(3)), o.turn, o.lay, o.size, +o.m.toFixed(4), +o.f.toFixed(3), +o.b.toFixed(3), o.fixed, o.act])]);
const bases = {}, preds = {}; let predInfo = null;
const PREVIEW = new URLSearchParams(location.search).has('neuworld'); // ?neuworld shows the early predictions
async function predict(k, doc) {
  if (!PREVIEW) return null;
  predInfo ??= await fetch('assets/pred/index.json').then(r => r.ok ? r.json() : {}).catch(() => ({})); const i = predInfo.rooms?.[k]; bases[k] ??= keyOf(docFor(k)); if (!i || keyOf(doc) !== bases[k]) return null;
  return preds[k] ??= await fetch(`assets/pred/${k}.bin`).then(r => r.arrayBuffer()).then(b => { const q = new Int16Array(b), p = new Float32Array(q.length); for (let j = 0; j < q.length; j++) p[j] = j % 7 < 3 ? q[j] / 2000 : q[j] / 32767; return { poses: p, frames: i.frames, n: i.n, fps: i.fps, ms: i.ms }; }).catch(() => null);
}
function gap(a, b) { // average distance between the two answers, over the objects that move in either one
  const T = Math.min((a.frames - 1) / a.fps, (b.frames - 1) / b.fps), at = (r, i, t) => { const k = (Math.round(t * r.fps) * r.n + i) * 7; return [r.poses[k], r.poses[k + 1], r.poses[k + 2]]; }, d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); let s = 0, c = 0;
  for (let i = 0; i < st.doc.objs.length; i++) { let m = 0, e = 0, n = 0; for (let t = 0; t <= T + 1e-6; t += .1) { const p = at(a, i, t), q = at(b, i, t); m = Math.max(m, d(p, at(a, i, 0)), d(q, at(b, i, 0))); e += d(p, q); n++; } if (m > .03) { s += e / n; c++; } } return c ? s / c : 0; }
const counts = (r, doc) => { const s = S.summary(r, doc); return [s.filter(x => x.move > .03).length, s.filter((x, i) => x.tilt > 50 && !S.shape(doc.objs[i].id).sphere).length, s.filter(x => x.fall > .15).length]; };
/* modes */
function edit() { if (st.mode === 'edit') return; st.mode = 'edit'; st.run = st.nw = null; st.play = false; st.q = null; modeUI(); }
const toTab = k => { st.tab = k; document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === k)); if (k === 'predict' && st.mode === 'edit') modeUI(); }; // Run is always there on "What happens?"
function modeUI() { const w = st.mode === 'watch', ex = st.tab === 'explain', lay = ex ? 'one' : st.layout; view.mode = w ? lay : 'edit'; $('#view').className = 'view ' + (w ? (ex ? '' : lay === 'one' ? 'one' : view.cv.clientWidth > view.cv.clientHeight * 1.05 ? 'h' : 'v') : ''); $('#time').hidden = $('#edit').hidden = !w; $('#layout').hidden = !w || ex; $('#run').hidden = ex; $('#undo').hidden = $('#redo').hidden = w; $('#run').textContent = w ? 'Run again' : 'Run'; if (!w && st.doc) view.start(st.doc); tools(); buttons(); view.refit(); view.dirty = true; }
function status() { const l = $('#line'); if (st.mode === 'edit') { l.innerHTML = st.pair && st.bad.size ? `<b style="color:var(--warn)">${name(st.pair[0])} and ${lower(st.pair[1])} overlap.</b> Move one of them, or they will push each other apart.` : `${st.doc.objs.length} objects. Drag things to move them, drag the floor to look around, scroll to zoom.`; return; }
  if (st.nw && st.tab === 'predict') { const [a, b, c] = counts(st.nw, st.doc), [x, y, z] = counts(st.run, st.doc), w = (p, q) => `<b class="nw">${p}</b> / <b>${q}</b>`; l.innerHTML = `<b class="nw">NeuWorld</b> / <b>PhysX</b>: moved ${w(a, x)}, tipped over ${w(b, y)}, fell ${w(c, z)}. Average gap between them: <b>${Math.round(gap(st.nw, st.run) * 100)} cm</b>.`; return; }
  const s = st.sum, m = s.filter(x => x.move > .03).length, t = s.filter((x, i) => x.tilt > 50 && !S.shape(st.doc.objs[i].id).sphere).length, f = s.filter(x => x.fall > .15).length; l.innerHTML = `In PhysX, <b>${m} of ${s.length}</b> objects moved, <b>${t}</b> tipped over and <b>${f}</b> fell. Simulated in <b>${(st.run.ms / 1000).toFixed(2)} s</b> in your browser.`; }
function watch(r, doc = st.doc) { st.run = r; $('#nwCard').hidden = !!st.nw; st.sum = S.summary(r, doc); st.mode = 'watch'; st.t = 0; st.play = true; $('#scrub').max = (r.frames - 1) / r.fps; view.drawPaths(doc, r, st.sum.map(x => x.move > .03)); modeUI(); status(); icon(); }
async function run() { if (st.busy) return; if (!st.doc.objs.length) return toast('Add some objects first.'); st.busy = true; $('#run').disabled = true; try { const doc = st.doc, [r, nw] = await Promise.all([phys('run', S.toSpec(doc)), st.tab === 'predict' ? predict(st.room, doc) : null]); if (doc === st.doc) { st.q = null; st.nw = nw; watch(r); if (st.tab === 'explain') panel(); } } catch (e) { toast('PhysX could not run this room: ' + e.message, 6000); } st.busy = false; $('#run').disabled = false; }
async function makeMotion() {
  const o = sel(), x = { ...st.ex }, i = st.doc.objs.indexOf(o); if (!o || st.busy) return; st.busy = true; st.q = null; panel();
  const real = x.ask === 'mass' ? o.m * Math.exp((Math.random() * 2 - 1) * 1.1) : o.m, doc = JSON.parse(snap()); doc.objs.forEach(b => { b.act = null; }); doc.objs[i].m = real;
  const a = x.what === 'fly' ? { kind: 'throw', dir: x.dir, v: 1, up: 45 } : { kind: 'push', dir: x.dir, F: 1, at: x.what === 'tip' ? 2 : x.what === 'slide' ? 0 : 1 }, k = Math.min(330, o.m * 24);
  try {
    const r = await phys('search', { spec: { ...S.toSpec(doc, 4), hz: 480 }, act: S.action(doc.objs[i], i, a), lo: a.kind === 'throw' ? .5 : k / 60, hi: a.kind === 'throw' ? 9 : k, goal: x.what === 'tip' ? 55 : x.what === 'fall' ? .15 : x.dist, body: i, what: x.what, dir: S.dirVec(x.dir) });
    const got = x.what === 'tip' ? r.m >= 55 : x.what === 'fall' ? r.m >= .15 : Math.abs(r.m - x.dist) < .15, way = { 0: 'right', 90: 'back', 180: 'left', 270: 'front' }[x.dir];
    const act = a.kind === 'throw' ? `thrown at ${r.s.toFixed(1)} m/s, 45° up` : `pushed with ${newton(r.s)} for 0.4 s ${['low down', 'in the middle', 'at the top'][a.at]}`;
    watch(r); st.q = { ask: x.ask, open: false, truth: x.ask === 'mass' ? `${kg(real)}. It was ${act}, towards the ${way}.` : `${name(o)} ${act}, towards the ${way}.`, note: got ? '' : x.what === 'tip' || x.what === 'fall' ? `No single push in our range makes the ${lower(o)} do that here, so this is the closest motion.` : `Something is in the way, or the push range is too small. This is the closest motion: ${Math.max(0, r.m).toFixed(1)} m.` };
  } catch (e) { toast('PhysX could not make this motion: ' + e.message, 6000); } st.busy = false; panel();
}
const ICON = { play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>' }, icon = () => { $('#play').innerHTML = st.play ? ICON.pause : ICON.play; $('#play').setAttribute('aria-label', st.play ? 'Pause' : 'Play'); };
/* sharing */
const pack = () => btoa(unescape(encodeURIComponent(JSON.stringify([st.room, st.doc.floor, st.doc.gravity, st.doc.objs.map(o => [o.id, +o.p[0].toFixed(4), +o.p[1].toFixed(4), +o.p[2].toFixed(4), o.turn, o.lay, +o.size.toFixed(2), +o.m.toFixed(4), +o.f.toFixed(2), +o.b.toFixed(2), o.fixed, o.act]), st.doc.shell])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const num = (x, a, b, d) => Number.isFinite(x) ? clamp(x, a, b) : d;
function unpack(s) { const [room, floor, gravity, l, sh] = JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))), own = (t, k) => Object.prototype.hasOwnProperty.call(t, k); if (!own(TEMPLATES, room) || !own(FLOORS, floor) || !own(GRAVITY, gravity)) throw 0;
  let objsPushed = 0; const objs = l.slice(0, 40).filter(a => own(ITEMS, a[0])).map(([id, x, y, z, turn, lay, size, m, f, b, fixed, a]) => { const it = ITEMS[id], o = S.make(id, num(x, -4.5, 4.5, 0), num(z, -4, 4, 0), num(turn, -720, 720, 0), { lay: lay && it.lay, size: it.shape ? num(size, .6, 1.6, 1) : 1, m: num(m, it.m / 5, it.m * 5, it.m), f: num(f, .05, 1.2, it.f), b: num(b, 0, .95, it.b), fixed }); o.p[1] = num(y, 0, 2.6, 0);
    if (a && ['push', 'throw', 'drop'].includes(a.kind) && !(a.kind === 'push' && objsPushed++)) o.act = { kind: a.kind, dir: num(a.dir, -720, 720, 0), F: num(a.F, 0, it.m * 24, it.m * 6), at: [0, 1, 2].includes(a.at) ? a.at : 1, v: num(a.v, .3, 10, 4), up: num(a.up, 0, 75, 20), h: num(a.h, .1, 1.6, .6) }; return o; }); const t = { ...S.SHELL, ...TEMPLATES[room].shell, decor: TEMPLATES[room].decor || [] }, side = x => ['left', 'right', 'back', 'front'].includes(x);
  const shell = !sh ? t : { w: num(sh.w, 3.4, 9, t.w), d: num(sh.d, 3.4, 8, t.d), style: own(STYLES, sh.style) ? sh.style : t.style, door: side(sh.door) ? sh.door : null, win: (sh.win || []).slice(0, 3).filter(q => side(q.side)).map(q => ({ side: q.side, u: num(q.u, -4, 4, 0), w: num(q.w, .6, 2.4, 1.5), h: num(q.h, .6, 1.6, 1.2) })), decor: (sh.decor || []).slice(0, 12).filter(q => DECOR.includes(q[0])).map(q => [q[0], num(q[1], -4.5, 4.5, 0), num(q[2], -4, 4, 0), num(q[3], -720, 720, 0)]) };
  return [room, { floor, gravity, objs, shell }]; }
/* events */
function bind() {
  const cv = view.cv; let drag = null, cardDrag = null;
  const at = e => { const b = cv.getBoundingClientRect(); return view.ray(e.clientX - b.left, e.clientY - b.top).ray; }, onPlane = (r, y) => { const t = (y - r.origin.y) / r.direction.y; return t > 0 && t < 40 ? [r.origin.x + r.direction.x * t, r.origin.z + r.direction.z * t] : null; };
  const pick = r => { let b = null, d = 1e9; for (const o of st.doc.objs) { const h = S.rayHit(o, r.origin.toArray(), r.direction.toArray()); if (h && h[0] > 0 && h[0] < d) { d = h[0]; b = o; } } return b && { o: b, y: r.origin.y + r.direction.y * d }; };
  const moveTo = (o, r, x, z) => { const e = S.ext(o), w = st.doc.shell.w / 2 - .01, d = st.doc.shell.d / 2 - .01; x = clamp(x, -w - e.lo[0], w - e.hi[0]); z = clamp(z, -d - e.lo[2], d - e.hi[2]); const dx = x - o.p[0], dz = z - o.p[2]; o.p[0] = x; o.p[2] = z; for (const b of r) { b.p[0] += dx; b.p[2] += dz; } settle(o, r); view.start(st.doc); marks(); };
  const grab = (o, y, r) => { const p = onPlane(r, y); drag = p && { o, y, off: [o.p[0] - p[0], o.p[2] - p[1]], riders: S.riders(o, st.doc.objs), moved: false }; };
  cv.addEventListener('pointerdown', e => { if (e.button || !st.doc) return; down = [e.clientX, e.clientY]; if (st.mode !== 'edit') return; const r = at(e);
    if (view.handle && st.tab === 'predict') { const h = view.handle, c = h.mesh.position, v = c.clone().sub(r.origin), t = v.dot(r.direction); if (v.addScaledVector(r.direction, -t).length() < (e.pointerType === 'touch' ? .16 : .09)) { drag = { aim: h }; } }
    if (!drag) { const h = pick(r); if (!h) return; if (st.sel !== h.o.uid) { st.sel = h.o.uid; st.q = null; panel(); tools(); marks(); } grab(h.o, h.y, r); }
    if (drag) { view.ctl.enabled = false; cv.setPointerCapture(e.pointerId); } }, true);
  let down = null;
  addEventListener('pointermove', e => {
    if (cardDrag && !cardDrag.o && Math.hypot(e.clientX - cardDrag.x, e.clientY - cardDrag.y) > 8) { const b = cv.getBoundingClientRect(); if (e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom) { const r = at(e), p = onPlane(r, 0); if (p) { const o = add(cardDrag.id, p[0], p[1]); if (o) { cardDrag.o = o; view.sync(st.doc); drag = { o, y: 0, off: [0, 0], riders: [], moved: true }; view.ctl.enabled = false; } else cardDrag = null; } } }
    if (!drag) { if (e.target === cv && st.mode === 'edit' && !e.buttons && st.doc) cv.style.cursor = pick(at(e)) ? 'move' : 'grab'; return; }
    const r = at(e);
    if (drag.aim) { const o = sel(), a = o.act, p = onPlane(r, drag.aim.y); if (!p) return; const dx = p[0] - drag.aim.base.x, dz = p[1] - drag.aim.base.z; a.dir = Math.round(Math.atan2(-dz, dx) * D2); const u = clamp((Math.hypot(dx, dz) / Math.max(.3, Math.cos((a.kind === 'throw' ? a.up : 0) / D2)) - drag.aim.hx - .41) / .75, 0, 1); if (a.kind === 'throw') a.v = clamp(u * 10, .3, 10); else a.F = clamp(u * u, 1 / 60, 1) * view.maxF(o); const y = drag.aim.y; marks(); drag.aim = { ...view.handle, y }; panel(); return; }
    const p = onPlane(r, drag.y); if (p && (drag.moved || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4)) { drag.moved = true; moveTo(drag.o, drag.riders, p[0] + drag.off[0], p[1] + drag.off[1]); } });
  const up = e => { const c = cardDrag; cardDrag = null; if (drag) { const m = drag.moved || drag.aim; drag = null; view.ctl.enabled = true; if (m) { refresh(); commit(); } } else if (e.target === cv && down && st.mode === 'edit' && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 4 && !pick(at(e))) { st.sel = null; panel(); tools(); marks(); } if (c?.o) skip = true; down = null; }; let skip = false;
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  $('#shelf').addEventListener('pointerdown', e => { const c = e.target.closest('[data-add]'); skip = false; if (c && e.pointerType === 'mouse' && !e.button) { e.preventDefault(); cardDrag = { id: c.dataset.add, x: e.clientX, y: e.clientY }; } });
  $('#shelf').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.shelf) { st.shelf = d.shelf; shelf(); } else if (d.cat) { st.cat = d.cat; shelf(); } else if (d.room) { toTab('predict'); openRoom(d.room); } else if (d.add && !skip) { if (add(d.add)) { refresh(); commit(); } } });
  $('#panel').addEventListener('input', e => { const k = e.target.dataset.r, o = sel(), room = k === 'w' || k === 'd'; if (!k || !o && !room) return; const [a, b, g, t] = R[k](o), u = e.target.value / 1000, v = g ? a * (b / a) ** u : a + (b - a) * u; $('#o-' + k).textContent = t(v); if (k === 'dist') { st.ex.dist = v; return; } if (st.mode !== 'edit') { edit(); } if (room) { st.doc.shell = { ...st.doc.shell, [k]: +v.toFixed(2) }; inside(); view.sync(st.doc); view.setDecor(st.doc.shell); return marks(); } if (k in o) { o[k] = v; if (k === 'size') { view.sync(st.doc); settle(o); } } else o.act[k] = v; view.start(st.doc); marks(); });
  $('#panel').addEventListener('change', e => { const o = sel(); if (e.target.id === 'fixed') { edit(); o.fixed = e.target.checked ? 1 : 0; } if (e.target.dataset.r !== 'dist') { view.start(st.doc); marks(); status(); commit(); } });
  $('#panel').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const o = sel(), d = b.dataset; if (b.id === 'make') return makeMotion(); if (b.id === 'reveal') { st.q.open = true; return panel(); } if (d.pick) { edit(); st.sel = +d.pick; return refresh(); } if (!d.o) return;
    if (d.o === 'what' || d.o === 'ask') st.ex[d.o] = d.v; else if (d.o === 'exdir') st.ex.dir = +d.v;
    else { edit(); if (d.o === 'floor' || d.o === 'gravity') st.doc[d.o] = d.v; else if (d.o === 'at') o.act.at = +d.v; else if (d.o === 'kind') { const dir = o.act?.dir ?? 0; if (d.v !== 'none' && !o.act && st.doc.objs.filter(x => x.act).length >= 3) return toast('Up to 3 objects can have an action.'); o.act = d.v === 'none' ? null : d.v === 'push' ? { kind: 'push', dir, F: view.maxF(o) * .4, at: 1 } : d.v === 'throw' ? { kind: 'throw', dir, v: 4, up: 20 } : { kind: 'drop', h: .6 }; if (o.act) o.fixed = 0; if (d.v === 'push') { const p = st.doc.objs.find(x => x !== o && x.act?.kind === 'push'); if (p) { p.act = null; toast(`A room has one pusher. It moved from the ${lower(p)} to the ${lower(o)}.`); } } } commit(); } refresh(); });
  const tool = t => { const o = sel(); if (!o || st.mode !== 'edit') return; const r = S.riders(o, st.doc.objs);
    if (t === 'del') { st.doc.objs = st.doc.objs.filter(x => x !== o); st.sel = null; resettle(); } else if (t === 'copy') { const c = add(o.id); if (!c) return; Object.assign(c, { turn: o.turn, lay: o.lay, size: o.size, m: o.m, f: o.f, b: o.b }); c.p[1] = S.restHeight(c, st.doc.objs.filter(x => x !== c)); }
    else { if (t === 'lay') o.lay = o.lay ? 0 : 1; else { const a = t === 'left' ? 15 : -15, c = Math.cos(a / D2), s = Math.sin(a / D2); o.turn = (o.turn + a + 360) % 360; for (const b of r) { const x = b.p[0] - o.p[0], z = b.p[2] - o.p[2]; b.p[0] = o.p[0] + c * x + s * z; b.p[2] = o.p[2] - s * x + c * z; b.turn = (b.turn + a + 360) % 360; } } settle(o, r); } refresh(); commit(); };
  $('#tools').addEventListener('click', e => { const t = e.target.closest('[data-t]'); if (t) tool(t.dataset.t); });
  addEventListener('keydown', e => { if (e.target.matches('input,select') || $('#dlg').open) return; const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey; if (c && k === 'z') { e.preventDefault(); return travel(e.shiftKey ? 1 : -1); } if (c) return; const t = { q: 'left', e: 'right', d: 'copy', delete: 'del', backspace: 'del' }[k]; if (t) tool(t); else if (k === 'escape') { edit(); st.sel = null; refresh(); } });
  $('#tabs').addEventListener('click', e => { const t = e.target.closest('[data-tab]'); if (!t) return; toTab(t.dataset.tab); edit(); if (st.tab === 'explain' && !ITEMS[sel()?.id]) st.sel = st.doc.objs.find(o => !o.fixed)?.uid; refresh(); });
  $('#run').onclick = run; $('#edit').onclick = () => { edit(); refresh(); }; $('#undo').onclick = () => travel(-1); $('#shuffle').onclick = newLayout; $('#redo').onclick = () => travel(1); $('#how').onclick = () => $('#dlg').showModal();
  $('#play').onclick = () => { if (!st.play && st.t >= +$('#scrub').max - .01) st.t = 0; st.play = !st.play; icon(); }; $('#scrub').oninput = e => { st.t = +e.target.value; st.play = false; icon(); view.dirty = true; };
  $('#layout').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; st.layout = b.dataset.l; $('#layout').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); modeUI(); };
  $('#share').onclick = async () => { const u = location.origin + location.pathname + '#r=' + pack(); try { await navigator.clipboard.writeText(u); toast('Link copied. It opens this exact room.'); } catch { history.replaceState(null, '', u); toast('The link to this room is now in the address bar.'); } };
  new ResizeObserver(() => modeUI()).observe(cv);
}
let last = 0; function loop(now) { const dt = Math.min(.1, (now - last) / 1000); last = now; view.ctl.update();
  if (st.mode === 'watch') { const T = (st.run.frames - 1) / st.run.fps; if (st.play) { st.t += dt; if (st.t >= T) { st.t = T; st.play = false; icon(); } view.dirty = true; } $('#scrub').value = st.t; $('#tlab').textContent = st.t.toFixed(1) + ' s'; }
  view.beat = (view.beat || 0) + 1; if (view.dirty) { view.dirty = false; view.render(st.mode === 'watch' ? [() => st.nw ? view.pose(st.doc, st.nw, st.t) : view.pose(st.doc, st.run, 0), () => view.pose(st.doc, st.run, st.t)] : [() => {}]); } requestAnimationFrame(loop); }
async function main() {
  S.setColliders(await (await fetch('assets/colliders.json')).json()); view = new View($('#cv')); bind(); let k = 'living', doc = null;
  try { if (location.hash.startsWith('#r=')) [k, doc] = unpack(location.hash.slice(3)); else if (TEMPLATES[location.hash.slice(1)]) k = location.hash.slice(1); else { const s = JSON.parse(localStorage.getItem('room')); if (s && TEMPLATES[s.room] && s.doc.objs.every(o => ITEMS[o.id])) { k = s.room; doc = s.doc; } } } catch { toast('That link could not be read, so here is the living room.'); }
  openRoom(k, doc); await view.ready(st.doc.objs); view.shade.choose(() => view.render([() => {}])); view.dirty = true; $('#load').remove(); requestAnimationFrame(loop); document.body.dataset.ready = 1; phys('ping').catch(e => toast('PhysX could not start in this browser: ' + e.message, 0));
}
main().catch(e => { const l = $('#load'); if (l) l.textContent = 'The 3D view could not start. Please try a recent version of Chrome, Edge, Firefox or Safari.'; console.error(e); });
window.portal = { st, get view() { return view; }, openRoom, run, refresh, newLayout, rooms: Object.keys(TEMPLATES) };
