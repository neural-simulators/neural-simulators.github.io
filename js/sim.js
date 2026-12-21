// PhysX 5 (WebAssembly) wrapper: builds a scene from plain data, runs it, returns every body's pose per frame.
// Used by js/worker.js in the browser and by the tests in Node.
export function createEngine(P) {
  const T = P.PxTopLevelFunctions.prototype, E = P.PxShapeFlagEnum;
  const tol = new P.PxTolerancesScale(), fnd = T.CreateFoundation(T.PHYSICS_VERSION, new P.PxDefaultAllocator(), new P.PxDefaultErrorCallback());
  const phys = T.CreatePhysics(T.PHYSICS_VERSION, fnd, tol);
  const cpu = T.DefaultCpuDispatcherCreate(0), cook = new P.PxCookingParams(tol);
  const flags = new P.PxShapeFlags(E.eSIMULATION_SHAPE | E.eSCENE_QUERY_SHAPE), filt = new P.PxFilterData(1, 1, 0, 0), both = new P.PxFilterData(3, 3, 0, 0), only = new P.PxFilterData(2, 2, 0, 0);
  const V = (x, y, z) => new P.PxVec3(x, y, z), free = (...o) => o.forEach(x => P.destroy(x));
  const meshes = new Map();
  function hull(key, pts) {
    if (meshes.has(key)) return meshes.get(key);
    const arr = new P.PxArray_PxVec3(), tmp = V(0, 0, 0);
    for (let i = 0; i < pts.length; i += 3) { tmp.set_x(pts[i]); tmp.set_y(pts[i + 1]); tmp.set_z(pts[i + 2]); arr.pushBack(tmp); }
    const d = new P.PxConvexMeshDesc(), f = new P.PxConvexFlags(P.PxConvexFlagEnum.eCOMPUTE_CONVEX), pd = d.get_points();
    pd.set_count(pts.length / 3); pd.set_stride(12); pd.set_data(arr.begin()); d.set_flags(f);
    const m = T.CreateConvexMesh(cook, d); free(tmp, arr, f, d);
    if (!m || !P.getPointer(m)) throw new Error('could not build a collision shape for ' + key);
    meshes.set(key, m); return m;
  }
  const pose = (p, q) => { const a = V(p[0], p[1], p[2]), b = new P.PxQuat(q[0], q[1], q[2], q[3]), t = new P.PxTransform(a, b); free(a, b); return t; };
  // surface pairs multiply their friction and bounce, as in the training data
  const material = (fr, bo) => { const m = phys.createMaterial(fr, fr, bo), c = P.PxCombineModeEnum.eMULTIPLY; m.setFrictionCombineMode(c); m.setRestitutionCombineMode(c); return m; };
  function addShapes(actor, b, mat, fd = filt) {
    const geoms = b.shape === 'sphere' ? [new P.PxSphereGeometry(b.r)] : b.shape === 'box' ? [new P.PxBoxGeometry(b.half[0], b.half[1], b.half[2])]
      : b.parts.map((pts, i) => new P.PxConvexMeshGeometry(hull(b.key + '#' + i, pts)));
    for (const g of geoms) {
      const s = phys.createShape(g, mat, true, flags); s.setSimulationFilterData(fd);
      s.setContactOffset(.004); s.setRestOffset(0); actor.attachShape(s); s.release(); P.destroy(g);
    }
  }
  const rot = (q, v) => { // rotate v by q
    const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
  };
  // spec: {gravity, floor:{friction,bounce}, statics:[{p,half}], bodies:[...], actions:[...], T, fps, hz}
  function run(spec) {
    const t0 = performance.now(), fps = spec.fps || 60, hz = spec.hz || 480, sub = Math.round(hz / fps), F = Math.round(spec.T * fps) + 1, n = spec.bodies.length + (spec.tool ? 1 : 0);
    const g = V(0, -spec.gravity, 0), sd = new P.PxSceneDesc(tol);
    sd.set_gravity(g); sd.set_cpuDispatcher(cpu); sd.set_filterShader(T.DefaultFilterShader()); sd.set_solverType(P.PxSolverTypeEnum.eTGS); sd.set_bounceThresholdVelocity(.2);
    const scene = phys.createScene(sd); free(g, sd);
    const mats = [], actors = [], keep = [];
    const addStatic = (p, half, fr, bo) => { const t = pose(p, [0, 0, 0, 1]), a = phys.createRigidStatic(t), m = material(fr, bo); mats.push(m); addShapes(a, { shape: 'box', half }, m); scene.addActor(a); keep.push(a); P.destroy(t); };
    addStatic([0, -.5, 0], [30, .5, 30], spec.floor.friction, spec.floor.bounce);
    for (const s of spec.statics || []) addStatic(s.p, s.half, .5, .15);
    const acts = spec.actions || [];
    for (const b of spec.bodies) {
      const t = pose(b.p, b.q), m = material(b.friction, b.bounce); mats.push(m);
      const a = b.fixed ? phys.createRigidStatic(t) : phys.createRigidDynamic(t); P.destroy(t); addShapes(a, b, m, spec.tool && spec.tool.body === actors.length ? both : filt);
      if (!b.fixed) {
        P.PxRigidBodyExt.prototype.setMassAndUpdateInertia(a, b.mass);
        a.setMaxDepenetrationVelocity(1); a.setSolverIterationCounts(8, 2); a.setAngularDamping(b.roll ?? .05); a.setLinearDamping(0);
        a.setSleepThreshold(5e-5); a.setMaxAngularVelocity(200);
      }
      scene.addActor(a); actors.push(a);
    }
    if (spec.settle) { // objects are placed a few mm above what carries them: let them come to rest first. Whatever really falls or rolls away starts where it was put, so that this is seen
      const at = () => actors.map(a => { const s = a.getGlobalPose(), p = s.get_p(), q = s.get_q(); return [[p.get_x(), p.get_y(), p.get_z()], [q.get_x(), q.get_y(), q.get_z(), q.get_w()]]; }), was = at(), held = spec.bodies.map((b, i) => b.held && !b.fixed ? actors[i] : null).filter(Boolean), zero = V(0, 0, 0);
      held.forEach(a => a.setActorFlag(P.PxActorFlagEnum.eDISABLE_GRAVITY, true)); for (let k = 0; k < spec.settle * hz; k++) { scene.simulate(1 / hz); scene.fetchResults(true); } held.forEach(a => a.setActorFlag(P.PxActorFlagEnum.eDISABLE_GRAVITY, false));
      const fell = at().map(([p, q], i) => Math.hypot(...p.map((x, j) => x - was[i][0][j])) > .03 || Math.abs(q.reduce((s, x, j) => s + x * was[i][1][j], 0)) < .9986);
      spec.bodies.forEach((b, i) => { if (b.fixed) return; const a = actors[i]; if (fell[i]) { const t = pose(...was[i]); a.setGlobalPose(t); P.destroy(t); } a.setLinearVelocity(zero); a.setAngularVelocity(zero); }); free(zero); }
    // the pusher of the training data: a 10 x 10 x 12 cm block of 80 g on a straight rail of 0.5 m, driven by a constant force for 0.4 s; it touches only its target
    let joint = null, push = null; const tl = spec.tool;
    if (tl) { const t = pose(tl.p, tl.q), a = phys.createRigidDynamic(t), m = material(.35, .05), id = pose([0, 0, 0], [0, 0, 0, 1]), sp = new P.PxSpring(0, 0), lim = new P.PxJointLinearLimitPair(0, .5, sp); mats.push(m); addShapes(a, { shape: 'box', half: [.05, .05, .06] }, m, only);
      P.PxRigidBodyExt.prototype.setMassAndUpdateInertia(a, .08); a.setSolverIterationCounts(8, 2); a.setSleepThreshold(0); scene.addActor(a); joint = T.PrismaticJointCreate(phys, null, t, a, id); joint.setLimit(lim); joint.setPrismaticJointFlag(P.PxPrismaticJointFlagEnum.eLIMIT_ENABLED, true); actors.push(a); push = V(tl.dir[0] * tl.F, tl.dir[1] * tl.F, tl.dir[2] * tl.F); free(t, id, sp, lim); }
    // a throw is a start velocity and spin at t = 0
    const starts = acts.filter(c => !spec.bodies[c.body].fixed).map(c => { const a = actors[c.body], v = c.v, w = c.w || [0, 0, 0];
      const t = V(v[0], v[1], v[2]); a.setLinearVelocity(t); t.set_x(w[0]); t.set_y(w[1]); t.set_z(w[2]); a.setAngularVelocity(t); free(t); return { body: c.body, v, w }; });
    const out = new Float32Array(F * n * 7);
    const save = f => { for (let i = 0; i < n; i++) { const s = actors[i].getGlobalPose(), p = s.get_p(), q = s.get_q(), k = (f * n + i) * 7;
      out[k] = p.get_x(); out[k + 1] = p.get_y(); out[k + 2] = p.get_z(); out[k + 3] = q.get_x(); out[k + 4] = q.get_y(); out[k + 5] = q.get_z(); out[k + 6] = q.get_w(); } };
    save(0);
    for (let f = 1; f < F; f++) {
      for (let k = 0; k < sub; k++) {
        if (push) { const t = ((f - 1) * sub + k) / hz; if (t >= tl.t0 && t < tl.t1) actors[n - 1].addForce(push, P.PxForceModeEnum.eFORCE, true); }
        scene.simulate(1 / hz); scene.fetchResults(true);
      }
      save(f);
    }
    if (joint) joint.release(); if (push) free(push);
    for (const a of [...actors, ...keep]) { scene.removeActor(a); a.release(); } scene.release(); mats.forEach(m => m.release());
    return { poses: out, frames: F, n, fps, starts, tool: tl ? n - 1 : -1, ms: performance.now() - t0 };
  }
  // pairs of objects whose shapes cut into each other at the start
  function overlaps(spec) {
    const Q = P.PxGeometryQuery.prototype, bb = new P.PxBounds3(), list = spec.bodies.map(b => {
      const t = pose(b.p, b.q), gs = b.shape === 'sphere' ? [new P.PxSphereGeometry(b.r)] : b.shape === 'box' ? [new P.PxBoxGeometry(...b.half)] : b.parts.map((v, i) => new P.PxConvexMeshGeometry(hull(b.key + '#' + i, v)));
      return { t, gs: gs.map(g => { Q.computeGeomBounds(bb, g, t, 0, 1); const a = bb.get_minimum(), c = bb.get_maximum(); return { g, a: [a.get_x(), a.get_y(), a.get_z()], c: [c.get_x(), c.get_y(), c.get_z()] }; }) }; });
    const hit = (u, v) => u.gs.some(x => v.gs.some(y => [0, 1, 2].every(k => x.a[k] < y.c[k] && x.c[k] > y.a[k]) && Q.overlap(x.g, u.t, y.g, v.t))), out = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (hit(list[i], list[j])) out.push([i, j]);
    list.forEach(u => { u.gs.forEach(x => P.destroy(x.g)); P.destroy(u.t); }); P.destroy(bb); return out;
  }
  // strength in [lo, hi] for which `measure(run)` gets closest to the goal (strength scales the one action)
  function search({ spec, act, lo, hi, goal, body, what, dir }) {
    const at = s => { const r = run(act.v ? { ...spec, actions: [{ ...act, v: act.v.map(x => x * s) }] } : { ...spec, actions: [], tool: { ...act, F: act.F * s } }), p = r.poses, e = ((r.frames - 1) * r.n + body) * 7, o = body * 7; let m;
      if (what === 'tip') { const up = rot([p[e + 3], p[e + 4], p[e + 5], p[e + 6]], rot([-p[o + 3], -p[o + 4], -p[o + 5], p[o + 6]], [0, 1, 0]))[1]; m = Math.acos(Math.max(-1, Math.min(1, up))) * 180 / Math.PI; }
      else if (what === 'fall') m = p[o + 1] - p[e + 1]; else m = (p[e] - p[o]) * dir[0] + (p[e + 2] - p[o + 2]) * dir[2];
      return { s, m, r }; };
    let best = null; const take = x => { if (!best || Math.abs(x.m - goal) < Math.abs(best.m - goal)) best = x; return x; }, first = what === 'tip' || what === 'fall';
    if (first) { for (let i = 0; i <= 10; i++) { const x = at(lo * (hi / lo) ** (i / 10)); if (x.m >= goal) { best = x; break; } if (!best || x.m > best.m) best = x; } }
    else { let a = lo, b = hi; for (let i = 0; i < 9; i++) { const c = Math.sqrt(a * b), x = take(at(c)); if (x.m < goal) a = c; else b = c; } }
    return { ...best.r, s: best.s, m: best.m };
  }
  return { run, overlaps, search };
}
