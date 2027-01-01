# Neural Simulators

Source of https://neural-simulators.github.io/, the NeuWorld portal. Visitors open a furnished room or build their own, change
objects (weight, grip, bounce), push, throw or drop them, and watch what happens.

- **PhysX** runs live in the visitor's browser (WebAssembly, `js/sim.js`, `js/worker.js`), so any room can be simulated.
- **NeuWorld** is our neural network. It is not online yet, and its pane says so. No placeholder numbers are shown.
- **What caused it?** The visitor picks an object and a motion. PhysX searches for a push or throw that produces it, so every motion is
  physically possible and the real cause is known.

| File | What it holds |
| --- | --- |
| `js/catalog.js` | Objects with their default mass, friction and bounce; floors; gravity |
| `js/templates.js`, `js/layouts.js` | The starting rooms, and the generator behind "New layout" (14 kinds of rooms, each layout checked in PhysX) |
| `js/scene.js` | Scene logic: resting heights, picking, the plain-data scene PhysX runs |
| `js/view.js`, `js/look.js` | Drawing: the room, materials, window light, soft shading (simpler drawing on slow machines; `?ao=0` switches it off) |
| `js/app.js` | The interface, light and dark mode |

The site is static. To run it locally: `python3 -m http.server`, then open http://localhost:8000.

## Licences of what is included

- `assets/obj`, `assets/colliders.json`, `assets/thumb`: from ReplicaCAD v1.6 (Meta), https://aihabitat.org/datasets/replica_cad/, under
  CC BY-NC 4.0 as shipped with the pinned download (https://creativecommons.org/licenses/by-nc/4.0/). Changes: textures reduced in size,
  collision pieces stored as rounded vertex and face lists, thumbnails rendered from the meshes. Non-commercial use only.
- `assets/tex`: Poly Haven, CC0 (surfaces, views outside the windows, photos in the frames; resized, some recoloured). The three drawings in `art.jpg` were made
  for this site.
- `vendor/three`: three.js r170, MIT. `vendor/physx`: physx-js-webidl 2.7.3, MIT, with NVIDIA PhysX, BSD 3-clause (`NOTICE.md`).
