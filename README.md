# Neural Simulators

Source of https://neural-simulators.github.io/, the NeuWorld portal. Visitors pick a scene, change its objects
(asset, mass, friction, bounce) and the action, and watch NeuWorld's prediction next to the PhysX simulation of the
same settings.

Current state: design skeleton. The Dominoes and Ramp scenes work with placeholder motion; the other scenes are marked
"soon". The site is static (one `index.html`); three.js loads from cdnjs and jsDelivr. At release, the motion comes from
precomputed NeuWorld and PhysX results, loaded as small files.
