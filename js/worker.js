import PhysX from '../vendor/physx/physx-js-webidl.mjs';
import { createEngine } from './sim.js';
const ready = PhysX().then(createEngine);
onmessage = async e => {
  const { id, kind, arg } = e.data;
  try {
    const eng = await ready, res = kind === 'ping' ? 1 : eng[kind](arg);
    postMessage({ id, res }, res.poses ? [res.poses.buffer] : []);
  } catch (err) { postMessage({ id, err: String(err && err.message || err) }); }
};
