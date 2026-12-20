// Surfaces, window views, wall art, sunlight through a window, and soft shading in corners and under furniture.
import * as T from 'three';
import { EffectComposer } from '../vendor/three/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/postprocessing/RenderPass.js';
import { GTAOPass } from '../vendor/three/postprocessing/GTAOPass.js';
import { OutputPass } from '../vendor/three/postprocessing/OutputPass.js';
const day = { view: 'garden', env: .46, hemi: .8, top: 1.35, sun: 5, tint: 0xffefd8, curtain: 0xf1ece2 };
// wall = back and front, side = left and right, view = photo outside the windows, top = light from above, sun = light through the window
export const LOOKS = {
  linen: { ...day, wall: 0xece6db, side: 0xd3d9da }, sage: { ...day, view: 'alps', wall: 0xe4e6dc, side: 0xb3c0ab, curtain: 0xe9ece2 }, clay: { ...day, view: 'street', wall: 0xeedccb, side: 0xd2a488, curtain: 0xf6e9dc },
  white: { ...day, wall: 0xf4f3f0, side: 0xe9ebec, floor: 0xe2d2b9, curtain: 0 }, brick: { ...day, view: 'street', brick: 1, wall: 0xffffff, side: 0xe9e3d9, floor: 0xc9b69e, curtain: 0 }, ocean: { ...day, view: 'lake', wall: 0xdfe8eb, side: 0x6b8d9c, curtain: 0xf2f6f7 },
  evening: { view: 'dusk', env: .34, hemi: .55, top: 1.1, sun: 4.6, tint: 0xffb984, low: 1, wall: 0xe3d3c3, side: 0xa58f98, floor: 0xd2b698, curtain: 0xe9d6c4 }, outdoor: { ...day, view: 'meadow', turn: .3, hemi: .75, env: .5, top: 3.3 } };
const SURF = { wood: ['wood_floor_diff.jpg', 'wood_floor_nor_gl.jpg', 2, 1, .62], brick: ['brick.jpg', 'brick_nor.jpg', 1.6, 1.2, .95], carpet: ['carpet.jpg', 'carpet_nor.jpg', .55, 1.2, 1], tile: ['tile.jpg', 'tile_nor.jpg', 1.9, .6, .34], concrete: ['concrete.jpg', 'concrete_nor.jpg', 2.6, .5, .8], grass: ['grass.jpg', 'grass_nor.jpg', 1.7, 1, 1] };
export class Looks {
  constructor(view) { this.v = view; this.m = {}; this.views = {}; }
  mat(k, f) { return this.m[k] ??= f(); }
  tex(n, rx = 1, ry = rx, color = true) { return this.v.tex(n, rx, ry, color); }
  wall(c, brick) { // UVs are in metres
    if (brick) return this.mat('brick', () => { const s = 1 / SURF.brick[2]; return new T.MeshStandardMaterial({ map: this.tex('brick.jpg', s), normalMap: this.tex('brick_nor.jpg', s, s, false), roughness: .95 }); });
    return this.mat('wall' + c, () => new T.MeshStandardMaterial({ color: c, normalMap: this.tex('plaster_nor.jpg', .55, .55, false), normalScale: new T.Vector2(.22, .22), roughness: .93 })); }
  floor(k, w, d, tint) {
    if (k === 'ice') { const m = this.mat('ice', () => new T.MeshStandardMaterial({ map: this.v.pattern('ice'), roughness: .07 })); m.map.repeat.set(w / 3, d / 3); return m; }
    const [c, n, s, bump, rough] = SURF[k], m = this.mat('f' + k + (k === 'wood' ? tint || '' : ''), () => new T.MeshStandardMaterial({ map: this.tex(c), normalMap: this.tex(n, 1, 1, false), normalScale: new T.Vector2(bump, bump), roughness: rough, color: k === 'wood' && tint || 0xffffff, ...(k === 'wood' ? { roughnessMap: this.tex('wood_floor_rough.jpg', 1, 1, false) } : {}) }));
    for (const t of [m.map, m.normalMap, m.roughnessMap]) t?.repeat.set(w / s, d / s); return m; }
  outside(name, turn, glass) { // a photo seen at infinity, so the view through a window shifts as you move; windows use a 140 x 70 degree piece, outdoors the whole panorama
    return this.mat('view' + name + turn + glass, () => { const t = this.v.tl.load(`assets/tex/view_${name}.jpg`, () => { this.v.dirty = true; }); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = glass ? T.MirroredRepeatWrapping : T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter;
      return new T.ShaderMaterial({ side: glass ? T.FrontSide : T.BackSide, depthWrite: glass, uniforms: { map: { value: t }, turn: { value: turn || 0 }, glass: { value: glass ? 1 : 0 }, gain: { value: glass ? 1.45 : 1.2 } }, vertexShader: 'varying vec3 w, n; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; n=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*p; }',
        fragmentShader: 'uniform sampler2D map; uniform float turn, glass, gain; varying vec3 w, n; void main(){ vec3 d=normalize(w-cameraPosition), o=-normalize(n); vec2 q=glass>.5?vec2(.5+atan(dot(d,vec3(-o.z,0.,o.x)),dot(d,o))/2.443,.5+asin(clamp(d.y*.6+.1,-1.,1.))/1.2217):vec2(atan(d.z,d.x)/6.2831853+turn,asin(clamp(d.y,-1.,1.))/3.1415927+.5); gl_FragColor=vec4(texture2D(map,q).rgb*gain+glass*.04,1.); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); }); }
  curtain(x, top, len, c) { const g = new T.PlaneGeometry(.34, len, 40, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .018 * Math.sin(p.getX(i) * 92) + .006 * Math.sin(p.getX(i) * 37)); g.computeVertexNormals(); const o = new T.Mesh(g, this.mat('cur' + c, () => new T.MeshStandardMaterial({ color: c, roughness: 1, side: T.DoubleSide, normalMap: this.tex('carpet_nor.jpg', 1, 4, false) }))); o.position.set(x, top - len / 2, .085); o.castShadow = o.receiveShadow = true; return o; }
  art(i) { return this.mat('art' + i, () => { const t = this.tex('art.jpg'); t.repeat.set(1 / 8, 1); t.offset.set((i % 8) / 8, 0); t.wrapS = T.ClampToEdgeWrapping; t.colorSpace = T.SRGBColorSpace; return new T.MeshStandardMaterial({ map: t, roughness: .55 }); }); }
  // sunlight that only passes the window panes: a spot light from outside whose picture is the window itself, seen from the light
  sunbeam(light, corners, out, low) { // corners: panes as 4 points each in room coordinates; out: direction pointing outside
    const c = new T.Vector3(), all = corners.flat(); all.forEach(p => c.add(p)); c.divideScalar(all.length); light.position.copy(c).addScaledVector(out, 5).add(new T.Vector3(out.z * 1.6, low ? 2 : 3.6, out.x ? 1.6 : 0)); light.target.position.copy(c); light.updateMatrixWorld(); light.target.updateMatrixWorld();
    const d = c.clone().sub(light.position).normalize(); light.angle = Math.min(.9, Math.max(...all.map(p => p.clone().sub(light.position).normalize().angleTo(d))) + .06); light.penumbra = 0; light.shadow.updateMatrices(light); const cam = light.shadow.camera, cv = light.map.image, g = cv.getContext('2d'), n = cv.width; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.fillStyle = '#fff';
    for (const q of corners) { g.beginPath(); q.forEach(p => { const a = p.clone().project(cam); g.lineTo((a.x + 1) / 2 * n, (1 - a.y) / 2 * n); }); g.fill(); } light.map.needsUpdate = true; }
}
export class Shade { // the same picture with soft shading where surfaces meet; switched off on slow machines
  constructor(R, scene, cam, hide) {
    this.R = R; this.level = /[?&]ao=0/.test(location.search) ? 0 : 2; this.force = /[?&]ao=/.test(location.search); this.slow = 0; /* 2: shading and fine edges, 1: shading, 0: plain */ const t = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); this.c = new EffectComposer(R, t); this.c.setPixelRatio(1); const a = this.ao = new GTAOPass(scene, cam, 4, 4); a.output = GTAOPass.OUTPUT.Default; a.blendIntensity = .95;
    a.updateGtaoMaterial({ radius: .34, distanceExponent: 1.5, thickness: .35, scale: 1.1, samples: 14, distanceFallOff: 1, screenSpaceRadius: false }); a.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1.4, rings: 2, samples: 12 });
    const o = a.overrideVisibility.bind(a), r = a.restoreVisibility.bind(a); a.overrideVisibility = () => { o(); this.was = hide.map(g => g.visible); hide.forEach(g => { g.visible = false; }); }; a.restoreVisibility = () => { r(); hide.forEach((g, i) => { g.visible = this.was[i]; }); }; this.c.addPass(new RenderPass(scene, cam)); this.c.addPass(a); this.c.addPass(new OutputPass()); }
  get on() { return this.level > 0; }
  ratio(w, h) { const own = Math.min(devicePixelRatio || 1, 2); return this.level === 2 ? Math.max(1, Math.min(2, Math.sqrt(6e6 / (w * h)))) : this.level === 1 ? Math.min(own, 1.25) : own; }
  render(w, h) { if (this.w !== w || this.h !== h) { this.c.setSize(this.w = w, this.h = h); } this.c.render(0); }
  choose(draw) { // at the start: draw a few pictures, simplest first, and keep the best level this machine draws quickly
    if (this.force) return; const gl = this.R.getContext(), px = new Uint8Array(4), time = l => { this.level = l; let t = 0; for (let i = 0; i < 2; i++) { t = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return performance.now() - t; }; // the first picture also prepares the shaders
    if (time(0) > 30) return; if (time(1) > 30) { this.level = 0; return; } if (time(2) > 36) this.level = 1; }
  tick(ms) { if (this.force || !this.on) return; this.slow = ms > 42 ? this.slow + (ms > 200 ? 6 : 1) : Math.max(0, this.slow - 1); if (this.slow > 12) { this.level--; this.slow = 0; } } // several slow pictures in a row: simpler drawing
}
