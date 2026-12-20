// Starting scenes. o: [item, x, z, turn in degrees, options]. Heights come from whatever is underneath, in list order.
// options: lay (put flat), m / f / b (own mass, friction, bounce), lift (metres above the support), act: {kind, dir, ...}
const row = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const TEMPLATES = {
  living: { name: 'Living room', note: 'A basketball hits the coffee table', floor: 'wood', cam: [2.9, 2.9, 4.7, .05, .4, -.45],
    decor: [['rug_02', .1, -.35, 0], ['picture_01', -.9, 1.55], ['picture_02', -.35, 1.6], ['picture_03', .15, 1.55]],
    o: [['sofa', -.1, -1.85, 180], ['table_03', .1, -.45, 0], ['tvstand', -2.75, -.4, 90], ['tv_screen', -2.74, -.4, 270, { fixed: 1 }], ['table_04', 1.4, -1.9, 0], ['lamp_01', 1.4, -1.9, 0], ['indoor_plant_01', 2.6, -1.9, 0], ['chair_01', 2.1, -.5, -70], ['stool_02', -1.5, 1.1, 20], ['basket', -2.6, 1.2, 0],
      ['cushion_01', -.6, -1.39, 180], ['cushion_01', .3, -1.39, 180],
      ['book_06', -.3, -.55, 10, { lay: 1 }], ['book_02', -.3, -.55, -8, { lay: 1 }], ['cup_01', .42, -.2, 40], ['cup_02', .27, -.3, 200], ['vase_02', .16, -.45, 0], ['vase_01', .03, -.6, 0], ['bowl_07', -.12, -.28, 0],
      ['basketball', 1.35, 1.35, 0, { act: { kind: 'throw', dir: 125, v: 6, up: 28 } }]] },
  dining: { name: 'Dining room', note: 'Someone shoves the laid table', floor: 'tile', cam: [2.6, 2.6, 4.2, 0, .5, -.4],
    decor: [['picture_04', -.6, 1.6], ['picture_01', 0, 1.6], ['picture_03', .6, 1.6]],
    o: [['table_01', 0, -.3, 0, { act: { kind: 'push', dir: 0, F: 420, at: 2 } }], ['chair_04', -.4, .55, 180], ['chair_04', .4, .55, 180], ['chair_04', -.4, -1.15, 0], ['chair_04', .4, -1.15, 0], ['cabinet', -1.9, -2.1, 0], ['refrigerator', 2.6, -1.95, 0], ['indoor_plant_02', -2.7, .3, 0],
      ['plate_01', -.4, -.05, 0], ['plate_01', .4, -.05, 0], ['plate_01', -.4, -.55, 0], ['plate_01', .4, -.55, 0], ['cup_03', -.15, .02, 30], ['cup_03', .62, -.5, 210], ['bowl_02', 0, -.3, 0], ['vase_01', -.15, -.45, 0], ['pan_01', .34, -.3, 90],
      ['small_appliance_01', -2.3, -2.05, 0], ['small_appliance_02', -1.85, -2.05, 0], ['bowl_03', -1.45, -2.05, 0]] },
  study: { name: 'Study', note: 'A row of books tips like dominoes', floor: 'wood', cam: [1.9, 2.2, 3.2, -.1, .75, -.9],
    decor: [['rug_01', 0, .1, 90], ['picture_02', 1.5, 1.55], ['picture_04', 1.95, 1.5]],
    o: [['table_02', 0, -1.5, 0], ['wall_cabinet_01', -1.9, -2.2, 0], ['wall_cabinet_01', -2.45, -2.2, 0], ['rack_01', 2.2, -2.2, 0], ['chair_01', -.2, -.35, 180], ['indoor_plant_01', -2.7, -.6, 0], ['bin_01', 1, -1.35, 0],
      ['book_06', -.45, -1.5, 90, { act: { kind: 'push', dir: 0, F: 22, at: 2 } }], ['book_02', -.32, -1.5, 90], ['book_01', -.2, -1.5, 90], ['book_02', -.08, -1.5, 90], ['book_01', .04, -1.5, 90], ['book_06', .18, -1.5, 90], ['cup_02', .36, -1.5, 0], ['tennis', .5, -1.5, 0],
      ['lamp_02', -.5, -1.72, 0], ['clock', .3, -1.75, 0], ['shoebox_01', 2, -2.2, 0], ['basket', 2.4, -2.2, 0]] },
  play: { name: 'Playroom', note: 'Ramp, dominoes, football, tins', floor: 'wood', cam: [2.4, 2.6, 4.4, 0, .3, -.2],
    decor: [['mat', 1.9, 1.2, 10], ['picture_03', .4, 1.5]],
    o: [['ramp', -2.1, .3, 0], ['bowling', -2.45, .3, 0, { act: { kind: 'throw', dir: 0, v: .8, up: 0 } }], ...row(12, i => { const a = i * .15; return ['domino', -1.1 + 1.15 * Math.sin(a), .3 - 1.15 * (1 - Math.cos(a)), a * 180 / Math.PI]; }),
      ['sofa', 1.7, -1.95, 180], ['tvstand', -1.2, -2.2, 0], ['chair_01', 2.3, .1, -70], ['indoor_plant_02', -2.7, -1.9, 0], ['basket', -2.7, -1, 0],
      ['football', .04, -1.2, 0], ['can', -.06, -1.85, 0, { m: .25 }], ['can', .14, -1.85, 0, { m: .25 }], ['can', .04, -1.85, 0, { m: .25 }], ['basketball', 2.2, 1.2, 0], ['lamp_02', -1.6, -2.2, 0], ['box', -.9, -2.2, 0]] },
  moving: { name: 'Moving day', note: 'A tall shelf topples onto the boxes', floor: 'wood', cam: [2.6, 2.8, 4.6, .1, .6, -.5],
    decor: [],
    o: [['wall_cabinet_01', -1.3, -.4, 90, { act: { kind: 'push', dir: 0, F: 170, at: 2 } }], ['crate', -.1, -.4, 0], ['crate', -.1, -.4, 8], ['crate', .42, -.35, 90], ['crate', .42, -.35, 80], ['crate', .42, -.35, 95], ['vase_01', .42, -.35, 0], ['lamp_01', -.1, -.4, 0],
      ['sofa', .2, -2, 180], ['refrigerator', 2.6, -2, 0], ['chair_04', 1.4, .3, -30], ['chair_05', 2.1, .5, 200], ['table_01', -2.2, -1.95, 0], ['indoor_plant_01', -2.6, .7, 0], ['rack_01', 1.76, -1.95, 0],
      ['box', -2.45, -1.95, 0], ['basket', -2, -1.95, 0], ['clock', -1.7, -1.95, 0], ['bin_02', 2.7, -.7, 0], ['can', 1.1, -.5, 0], ['can', 1.3, -.4, 0], ['can', 1.2, -.45, 0]] },
  empty: { name: 'Empty room', note: 'Start from nothing', floor: 'wood', cam: [2.4, 2.4, 4.2, 0, .4, -.3], decor: [['rug_02', 0, 0, 0]], o: [] }
};
