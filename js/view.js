// Drawing: the furnished room, the objects, arrows, outlines and paths.
import * as T from 'three';
import { OrbitControls } from '../vendor/three/controls/OrbitControls.js';
import { GLTFLoader } from '../vendor/three/loaders/GLTFLoader.js';
import { RoomEnvironment } from '../vendor/three/environments/RoomEnvironment.js';
import { ITEMS } from './catalog.js';
import { ROOM, ext, quat, shape, actionPoint, dirVec } from './scene.js';
const V = (x, y, z) => new T.Vector3(x, y, z), BLUE = 0x2457d6, WARN = 0xd9541e;
export class View {
  constructor(cv) {
    const R = this.R = new T.WebGLRenderer({ canvas: cv, antialias: true }); this.cv = cv;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.setClearColor(0xdfe6ee);
    const s = this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(38, 1, .05, 60);
    s.environment = new T.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .42;
    s.add(new T.HemisphereLight(0xffffff, 0xb9a88e, .55));
    const sun = new T.DirectionalLight(0xfff1dc, 2.7); sun.position.set(-3.4, 5.2, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: .5, far: 14 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5; s.add(sun);
    this.ctl = new OrbitControls(this.cam, cv); Object.assign(this.ctl, { enableDamping: true, maxPolarAngle: 1.5, minDistance: 1, maxDistance: 13 }); this.ctl.addEventListener('change', () => { this.dirty = true; });
    this.gl = new GLTFLoader(); this.tl = new T.TextureLoader(); this.cache = {}; this.mesh = new Map(); this.objs = new T.Group(); this.decor = new T.Group(); this.marks = new T.Group(); this.paths = new T.Group(); s.add(this.objs, this.decor, this.marks, this.paths);
    this.mats = {}; this.shell(); this.mode = 'edit'; this.dirty = true;
  }
  tex(n, rx = 1, ry = 1, color = true) { const t = this.tl.load('assets/tex/' + n, () => { this.dirty = true; }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (color) t.colorSpace = T.SRGBColorSpace; return t; }
  shell() {
    const { w, d, h } = ROOM, s = this.s, add = (g, m, x, y, z, ry = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; s.add(o); return o; };
    this.floors = { wood: new T.MeshStandardMaterial({ map: this.tex('wood_floor_diff.jpg', 3.2, 2.5), normalMap: this.tex('wood_floor_nor_gl.jpg', 3.2, 2.5, false), roughnessMap: this.tex('wood_floor_rough.jpg', 3.2, 2.5, false), color: 0xffffff }),
      carpet: new T.MeshStandardMaterial({ map: this.pattern('carpet'), roughness: 1 }), tile: new T.MeshStandardMaterial({ map: this.pattern('tile'), roughness: .35 }), ice: new T.MeshStandardMaterial({ map: this.pattern('ice'), roughness: .08 }) };
    this.floor = add(new T.PlaneGeometry(w, d), this.floors.wood, 0, 0, 0); this.floor.rotation.x = -Math.PI / 2;
    const wall = new T.MeshStandardMaterial({ color: 0xece7de, roughness: .95 }), trim = new T.MeshStandardMaterial({ color: 0xfaf9f6, roughness: .6 }), side = new T.MeshStandardMaterial({ color: 0xc9d3d6, roughness: .95 });
    add(new T.PlaneGeometry(w, h), wall, 0, h / 2, -d / 2); add(new T.PlaneGeometry(d, h), side, w / 2, h / 2, 0, -Math.PI / 2); add(new T.PlaneGeometry(w, h), wall, 0, h / 2, d / 2, Math.PI);
    const ww = 1.7, wh = 1.35, wy = 1.55, wz = -.2, seg = (z0, z1, y0, y1) => add(new T.PlaneGeometry(z1 - z0, y1 - y0), side, -w / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.PI / 2); // left wall with a window
    seg(-d / 2, wz - ww / 2, 0, h); seg(wz + ww / 2, d / 2, 0, h); seg(wz - ww / 2, wz + ww / 2, 0, wy - wh / 2); seg(wz - ww / 2, wz + ww / 2, wy + wh / 2, h);
    const sky = new T.Mesh(new T.PlaneGeometry(ww + .6, wh + .6), new T.MeshBasicMaterial({ map: this.pattern('sky'), toneMapped: false })); sky.position.set(-w / 2 - .25, wy, wz); sky.rotation.y = Math.PI / 2; s.add(sky);
    const bar = (sy, sz, y, z) => add(new T.BoxGeometry(.07, sy, sz), trim, -w / 2 + .01, y, z); bar(.07, ww + .14, wy - wh / 2, wz); bar(.07, ww + .14, wy + wh / 2, wz); bar(wh, .07, wy, wz - ww / 2); bar(wh, .07, wy, wz + ww / 2); bar(wh, .045, wy, wz);
    add(new T.BoxGeometry(w, .1, .02), trim, 0, .05, -d / 2 + .01); add(new T.BoxGeometry(.02, .1, d), trim, -w / 2 + .01, .05, 0); add(new T.BoxGeometry(.02, .1, d), trim, w / 2 - .01, .05, 0);
    const door = add(new T.BoxGeometry(.05, 2.05, .9), new T.MeshStandardMaterial({ map: this.tex('oak_veneer_01_diff.jpg', 1, 1), roughness: .6 }), w / 2 - .02, 1.025, .9); bar; add(new T.BoxGeometry(.06, 2.12, .07), trim, w / 2 - .02, 1.06, .42); add(new T.BoxGeometry(.06, 2.12, .07), trim, w / 2 - .02, 1.06, 1.38); add(new T.BoxGeometry(.06, .07, 1.03), trim, w / 2 - .02, 2.09, .9);
    add(new T.SphereGeometry(.03, 16, 12), new T.MeshStandardMaterial({ color: 0x8a8d91, metalness: 1, roughness: .3 }), w / 2 - .08, 1.02, .56); void door;
  }
  pattern(kind) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let rep = 1, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    if (kind === 'sky') { const a = g.createLinearGradient(0, 0, 0, 512); a.addColorStop(0, '#9cc7ee'); a.addColorStop(.62, '#e4f0f8'); a.addColorStop(.63, '#8fae7c'); a.addColorStop(1, '#6f9360'); g.fillStyle = a; g.fillRect(0, 0, 512, 512); }
    else if (kind === 'carpet') { g.fillStyle = '#9b9387'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 26000; i++) { g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.1)'; g.fillRect(rnd() * 512, rnd() * 512, 2, 2); } rep = 4; }
    else if (kind === 'tile') { g.fillStyle = '#b9b5ac'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) { g.fillStyle = ['#e9e6de', '#e3dfd6', '#ece9e2', '#e6e2d9'][i]; g.fillRect((i % 2) * 256 + 3, (i >> 1) * 256 + 3, 250, 250); } rep = 5; }
    else if (kind === 'ice') { g.fillStyle = '#d5e8f2'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 46; i++) { g.lineWidth = rnd() * 2; g.beginPath(); g.moveTo(rnd() * 512, rnd() * 512); g.lineTo(rnd() * 512, rnd() * 512); g.stroke(); } rep = 2; }
    else if (kind === 'football') { g.fillStyle = '#fafafa'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#1c1e22'; for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { g.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; g.lineTo((k + (r % 2) / 2 + .25) * 85.3 + 23 * Math.cos(a), 80 + r * 117 + 30 * Math.sin(a)); } g.fill(); } }
    else if (kind === 'basketball') { g.fillStyle = '#c9672b'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#2a1a12'; g.lineWidth = 7; for (const x of [0, 128, 256, 384, 512]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } g.beginPath(); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke(); }
    else if (kind === 'tennis') { g.fillStyle = '#cfdc45'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#f7f9e6'; g.lineWidth = 16; g.beginPath(); for (let x = 0; x <= 512; x += 8) g.lineTo(x, 256 + 120 * Math.sin(x / 512 * Math.PI * 4)); g.stroke(); }
    else if (kind === 'card') { g.fillStyle = '#b98d5d'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5000; i++) { g.fillStyle = 'rgba(80,50,20,.07)'; g.fillRect(rnd() * 512, rnd() * 512, 14, 1); } g.fillStyle = '#d8bd93'; g.fillRect(0, 226, 512, 60); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; return t;
  }
  look(k) { return this.mats[k] ??= k === 'wood' ? new T.MeshStandardMaterial({ map: this.tex('oak_veneer_01_diff.jpg'), roughness: .6 }) : k === 'bowling' ? new T.MeshPhysicalMaterial({ color: 0x1d2b4a, roughness: .12, clearcoat: 1 }) : k === 'tin' ? new T.MeshStandardMaterial({ color: 0xb8bcc2, metalness: .85, roughness: .35 }) : new T.MeshStandardMaterial({ map: this.pattern(k), roughness: k === 'card' ? .9 : .65 }); }
  load(id) { return this.cache[id] ??= this.gl.loadAsync(`assets/obj/${id}.glb`).then(g => { g.scene.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (m.material.map) m.material.map.anisotropy = 4; } }); return g.scene; }); }
  build(id) {
    const it = ITEMS[id], g = new T.Group(), put = (geo) => { const m = new T.Mesh(geo, this.look(it.look)); m.castShadow = m.receiveShadow = true; g.add(m); };
    if (it.shape === 'sphere') put(new T.SphereGeometry(it.r, 40, 24)); else if (it.shape === 'box') put(new T.BoxGeometry(...it.half.map(x => 2 * x)));
    else if (id === 'can') { put(new T.CylinderGeometry(.075, .075, .17, 32)); const b = new T.Mesh(new T.CylinderGeometry(.0755, .0755, .1, 32, 1, true), new T.MeshStandardMaterial({ color: 0x2f6f7a, roughness: .5 })); g.add(b); }
    else if (id === 'ramp') { const s = new T.Shape([new T.Vector2(-.5, 0), new T.Vector2(.5, 0), new T.Vector2(-.5, .42)]), e = new T.ExtrudeGeometry(s, { depth: .4, bevelEnabled: false }); e.translate(0, 0, -.2); put(e); }
    else this.load(id).then(o => { g.add(o.clone()); this.dirty = true; });
    return g;
  }
  ready(objs) { return Promise.all(objs.filter(o => !ITEMS[o.id].shape).map(o => this.load(o.id))); }
  sync(doc) {
    const keep = new Set(doc.objs.map(o => o.uid)); for (const [u, m] of this.mesh) if (!keep.has(u)) { this.objs.remove(m); this.mesh.delete(u); }
    for (const o of doc.objs) { let m = this.mesh.get(o.uid); if (m && m.userData.id !== o.id) { this.objs.remove(m); m = null; } if (!m) { m = this.build(o.id); m.userData.id = o.id; this.mesh.set(o.uid, m); this.objs.add(m); } m.scale.setScalar(o.size || 1); }
    this.floor.material = this.floors[doc.floor]; this.start(doc); this.dirty = true;
  }
  start(doc) { for (const o of doc.objs) { const m = this.mesh.get(o.uid), q = quat(o); m.position.set(o.p[0], o.p[1] + (o.act?.kind === 'drop' ? o.act.h : 0), o.p[2]); m.quaternion.set(...q); } }
  pose(doc, r, t) { const f = Math.min(r.frames - 1, t * r.fps), a = Math.floor(f), b = Math.min(r.frames - 1, a + 1), u = f - a, p = r.poses, q = new T.Quaternion(); doc.objs.forEach((o, i) => { const m = this.mesh.get(o.uid), k = (a * r.n + i) * 7, l = (b * r.n + i) * 7; m.position.set(p[k] + (p[l] - p[k]) * u, p[k + 1] + (p[l + 1] - p[k + 1]) * u, p[k + 2] + (p[l + 2] - p[k + 2]) * u); m.quaternion.set(p[k + 3], p[k + 4], p[k + 5], p[k + 6]).slerp(q.set(p[l + 3], p[l + 4], p[l + 5], p[l + 6]), u); }); }
  async setDecor(list) { this.decor.clear(); for (const [id, x, y, turn = 0] of list) { const o = (await this.load(id)).clone(), flat = !id.startsWith('picture'); o.traverse(m => { if (m.isMesh) m.castShadow = !flat; }); o.position.set(x, flat ? .012 : y, flat ? y : -ROOM.d / 2 + .025); o.rotation.y = turn * Math.PI / 180; this.decor.add(o); } this.dirty = true; }
  mark({ doc, sel, bad, arrows }) { // outline of the chosen object, red outlines for overlaps, arrows for the actions
    this.marks.traverse(o => { o.geometry?.dispose?.(); }); this.marks.clear(); this.handle = null;
    const outline = (o, c) => { const s = shape(o.id), z = o.size || 1, b = new T.Box3(); if (s.sphere) b.set(V(-1, -1, -1).multiplyScalar(s.sphere * z), V(1, 1, 1).multiplyScalar(s.sphere * z)); else for (const v of s.parts) for (let i = 0; i < v.length; i += 3) b.expandByPoint(V(v[i] * z, v[i + 1] * z, v[i + 2] * z));
      b.expandByScalar(.012); const l = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(...b.getSize(V()).toArray())), new T.LineBasicMaterial({ color: c })); const m = this.mesh.get(o.uid), g = new T.Group(); l.position.copy(b.getCenter(V())); g.add(l); g.position.copy(m.position); g.quaternion.copy(m.quaternion); this.marks.add(g); };
    for (const o of doc.objs) { if (bad?.has(o.uid)) outline(o, WARN); else if (o.uid === sel) outline(o, BLUE); if (arrows && o.act && o.act.kind !== 'drop') this.arrow(o, o.act, o.uid === sel); } this.dirty = true;
  }
  arrow(o, a, on) {
    const c = on ? BLUE : 0x6d7685, e = ext(o), p = actionPoint(o, a.kind === 'push' ? a.at : 1), d = V(...dirVec(a.dir, a.kind === 'throw' ? a.up : 0)), hx = Math.abs(d.x) * (e.hi[0] - e.lo[0]) / 2 + Math.abs(d.z) * (e.hi[2] - e.lo[2]) / 2;
    const from = V(o.p[0] + p[0], o.p[1] + p[1], o.p[2] + p[2]).addScaledVector(d, Math.min(hx, 1) + .03), len = .22 + .75 * this.frac(o, a), mat = new T.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d);
    const put = (g, at) => { const m = new T.Mesh(g, mat); m.quaternion.copy(q); m.position.copy(from).addScaledVector(d, at); m.renderOrder = 9; this.marks.add(m); return m; };
    put(new T.CylinderGeometry(.014, .014, len, 10), len / 2); put(new T.ConeGeometry(.045, .11, 20), len + .05); if (on) { const h = put(new T.SphereGeometry(.05, 20, 14), len + .16); this.handle = { mesh: h, from, hx, y: h.position.y, base: V(o.p[0] + p[0], 0, o.p[2] + p[2]) }; }
  }
  frac(o, a) { return a.kind === 'throw' ? a.v / 10 : Math.sqrt(a.F / this.maxF(o)); }
  maxF(o) { return Math.max(4, ITEMS[o.id].m * 24); }
  drawPaths(doc, r, moved) { this.paths.traverse(o => o.geometry?.dispose?.()); this.paths.clear(); doc.objs.forEach((o, i) => { if (!moved[i]) return; const pts = []; for (let f = 0; f < r.frames; f += 3) { const k = (f * r.n + i) * 7; pts.push(V(r.poses[k], r.poses[k + 1], r.poses[k + 2])); } this.paths.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x2457d6, transparent: true, opacity: .55 }))); }); }
  rects(w, h) { if (this.mode !== 'both') return [[0, 0, w, h]]; return w > h * 1.05 ? [[0, 0, w / 2, h], [w / 2, 0, w / 2, h]] : [[0, 0, w, h / 2], [0, h / 2, w, h / 2]]; }
  pull() { const r = this.rects(this.cv.clientWidth || 800, this.cv.clientHeight || 500)[0]; return Math.max(1, 1.35 * r[3] / r[2]) ** .7; } // step back for narrow panes
  refit() { const k = this.pull(); if (!this.k || Math.abs(k / this.k - 1) < .01) return; const t = this.ctl.target; this.cam.position.sub(t).multiplyScalar(k / this.k).add(t); this.k = k; this.ctl.update(); }
  frame(c) { const k = this.k = this.pull(), t = V(c[3], c[4], c[5]); this.ctl.target.copy(t); this.cam.position.copy(V(c[0], c[1], c[2]).sub(t).multiplyScalar(k)).add(t); this.ctl.update(); this.dirty = true; }
  ray(x, y) { const w = this.cv.clientWidth, h = this.cv.clientHeight, rs = this.rects(w, h), r = rs.find(q => x >= q[0] && x <= q[0] + q[2] && y >= q[1] && y <= q[1] + q[3]) || rs[0]; this.cam.aspect = r[2] / r[3]; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); const c = new T.Raycaster(); c.setFromCamera(new T.Vector2((x - r[0]) / r[2] * 2 - 1, 1 - (y - r[1]) / r[3] * 2), this.cam); return c; }
  render(poses) { // poses: one function per pane that puts the objects in place
    const w = this.cv.clientWidth, h = this.cv.clientHeight, k = this.R.getPixelRatio(); if (!w || !h) return; if (this.cv.width !== Math.floor(w * k) || this.cv.height !== Math.floor(h * k)) this.R.setSize(w, h, false);
    this.R.setScissorTest(true); this.rects(w, h).forEach((r, i, all) => { poses[all.length > 1 ? i : poses.length - 1](); this.paths.visible = this.mode !== 'edit' && (all.length === 1 || i === 1); this.marks.visible = this.mode === 'edit'; const y = h - r[1] - r[3]; this.R.setViewport(r[0], y, r[2], r[3]); this.R.setScissor(r[0], y, r[2], r[3]); this.cam.aspect = r[2] / r[3]; this.cam.updateProjectionMatrix(); this.R.render(this.s, this.cam); });
  }
}
