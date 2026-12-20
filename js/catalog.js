// Everything a visitor can place. m: mass in kg, f: friction, b: bounce (both multiply with the floor's), floor: stands on the floor only.
const G = (name, cat, m, f, b, o = {}) => ({ name, cat, m, f, b, ...o });
export const CATS = { furniture: 'Furniture', kitchen: 'Kitchen', home: 'Around the house', shapes: 'Balls and blocks' };
export const ITEMS = {
  sofa: G('Sofa', 'furniture', 45, .7, .1, { floor: 1 }), chair_01: G('Armchair', 'furniture', 14, .7, .1, { floor: 1 }),
  chair_04: G('Chair', 'furniture', 5, .6, .2, { floor: 1 }), chair_05: G('Bar stool', 'furniture', 6, .6, .2, { floor: 1 }),
  stool_02: G('Small table', 'furniture', 5, .6, .2), table_04: G('Side table', 'furniture', 4, .6, .2, { floor: 1 }),
  table_03: G('Coffee table', 'furniture', 14, .65, .15, { floor: 1 }), table_01: G('Dining table', 'furniture', 28, .65, .15, { floor: 1 }),
  table_02: G('Desk', 'furniture', 30, .65, .15, { floor: 1 }), cabinet: G('Sideboard', 'furniture', 38, .65, .1, { floor: 1 }),
  tvstand: G('TV bench', 'furniture', 30, .65, .1, { floor: 1 }), wall_cabinet_01: G('Tall shelf', 'furniture', 22, .6, .1, { floor: 1 }),
  rack_01: G('Low shelf', 'furniture', 7, .6, .15, { floor: 1 }), refrigerator: G('Fridge', 'furniture', 75, .6, .1, { floor: 1 }),
  bike_01: G('Bicycle', 'furniture', 12, .7, .2, { floor: 1 }),
  cup_01: G('Mug', 'kitchen', .35, .5, .25), cup_02: G('Painted mug', 'kitchen', .38, .5, .25), cup_03: G('Teacup', 'kitchen', .25, .5, .25),
  bowl_01: G('White bowl', 'kitchen', .5, .5, .25), bowl_02: G('Red bowl', 'kitchen', .5, .5, .25), bowl_03: G('Steel bowl', 'kitchen', .3, .4, .4), bowl_07: G('Fruit bowl', 'kitchen', .9, .5, .2),
  plate_01: G('Plate', 'kitchen', .5, .45, .2), plate_02: G('Dinner plate', 'kitchen', .9, .5, .2), pan_01: G('Saucepan', 'kitchen', 1.1, .45, .3),
  knifeblock: G('Knife block', 'kitchen', 1.9, .6, .2), small_appliance_01: G('Mixer', 'kitchen', 4.5, .7, .1), small_appliance_02: G('Coffee maker', 'kitchen', 3, .7, .1),
  book_06: G('Big book', 'home', 1.6, .5, .15, { lay: 1 }), book_02: G('Blue book', 'home', .8, .5, .15, { lay: 1 }), book_01: G('Black book', 'home', .5, .5, .15, { lay: 1 }),
  book_03: G('Notebook', 'home', .25, .5, .15, { lay: 1 }), book_05: G('Thin book', 'home', .3, .5, .15, { lay: 1 }),
  vase_01: G('White vase', 'home', .7, .45, .25), vase_02: G('Grey vase', 'home', .8, .45, .25), clock: G('Clock', 'home', .9, .5, .2),
  lamp_01: G('Table lamp', 'home', 2.4, .6, .15), lamp_02: G('Small lamp', 'home', 1.1, .6, .15), box: G('Wooden box', 'home', 1.5, .5, .2), shoebox_01: G('Hat box', 'home', .5, .5, .2),
  basket: G('Basket', 'home', .6, .5, .2), bin_01: G('Round bin', 'home', 1.5, .5, .25), bin_02: G('Pedal bin', 'home', 3, .5, .2),
  cushion_01: G('Cushion', 'home', .5, .8, .05), handbag: G('Handbag', 'home', 1.2, .7, .05), shoe_04: G('Trainers', 'home', .7, .9, .1), shoe_02: G('Leather shoes', 'home', .9, .8, .1),
  indoor_plant_01: G('Potted tree', 'home', 13, .6, .1, { floor: 1 }), indoor_plant_02: G('Potted fir', 'home', 16, .6, .1, { floor: 1 }), tv_screen: G('TV', 'home', 15, .5, .1),
  football: G('Football', 'shapes', .43, .7, .85, { shape: 'sphere', r: .11, look: 'football' }), basketball: G('Basketball', 'shapes', .62, .9, .9, { shape: 'sphere', r: .12, look: 'basketball' }),
  bowling: G('Bowling ball', 'shapes', 6, .3, .3, { shape: 'sphere', r: .108, look: 'bowling' }), tennis: G('Tennis ball', 'shapes', .058, .8, .88, { shape: 'sphere', r: .033, look: 'tennis' }),
  domino: G('Big domino', 'shapes', .75, .6, .25, { shape: 'box', half: [.02, .14, .07], look: 'wood' }), block: G('Wooden block', 'shapes', 1.9, .6, .25, { shape: 'box', half: [.075, .075, .075], look: 'wood' }),
  crate: G('Cardboard box', 'shapes', 3, .5, .15, { shape: 'box', half: [.2, .15, .15], look: 'card' }), plank: G('Plank', 'shapes', 3.4, .6, .2, { shape: 'box', half: [.5, .0125, .11], look: 'wood' }),
  ramp: G('Ramp', 'shapes', 14, .75, .15, { shape: 'hull', look: 'wood', floor: 1, parts: [[-.5, 0, -.2, .5, 0, -.2, -.5, .42, -.2, -.5, 0, .2, .5, 0, .2, -.5, .42, .2]] }),
  can: G('Paint tin', 'shapes', 1.3, .45, .25, { shape: 'hull', look: 'tin', parts: [Array.from({ length: 48 }, (_, i) => { const a = (i >> 1) * Math.PI / 12; return [.075 * Math.cos(a), (i & 1 ? 1 : -1) * .085, .075 * Math.sin(a)]; }).flat()] })
};
export const DECOR = ['rug_01', 'rug_02', 'mat', 'picture_01', 'picture_02', 'picture_03', 'picture_04'];
export const FLOORS = { wood: { name: 'Wood', f: .75, b: .75 }, carpet: { name: 'Carpet', f: 1.1, b: .45 }, tile: { name: 'Tile', f: .6, b: .85 }, concrete: { name: 'Concrete', f: .9, b: .8 }, grass: { name: 'Grass', f: .95, b: .35 }, ice: { name: 'Ice', f: .08, b: .7 } };
export const GRAVITY = { earth: { name: 'Earth', g: 9.81 }, mars: { name: 'Mars', g: 3.71 }, moon: { name: 'Moon', g: 1.62 } };
