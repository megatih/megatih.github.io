// World layout in metres. x runs along the avenue, +z towards the viewer (front cut), y up.
// Street level: road surface y = 0, sidewalks y = 0.15.

export const BLOCK = { x0: -40, x1: 40, z0: -26, z1: 22, yBot: -11.5 };
export const ROAD = { z0: 2, z1: 16 };
export const SWF = { z0: 16, z1: 22, y: 0.15 };   // front sidewalk (cut edge at z1)
export const SWB = { z0: -6, z1: 2, y: 0.15 };    // back sidewalk
export const BLD = { z0: -26, z1: -6 };           // building row footprint

// Subway station box (cut-and-cover, side platforms)
export const ST = {
  zBackIn: -1.5, zBackOut: -2.1,
  roofTop: -1.52, ceil: -2.25,
  plat: -5.6,          // platform walking surface
  tor: -6.7,           // top of rail (platform is 1.1 m above)
  bed: -7.0,           // track bed / floor slab top
  floorBot: -7.7,
  trackW: 8.5,         // westbound (back) track centre
  trackE: 12.7,        // eastbound (front) track centre
  edgeB: 6.9, edgeF: 14.3,
  colZ: 10.6, colPF: 17.4, colPB: 3.0,
};

// Stairs: 39 risers from sidewalk (0.15) to platform (-5.6), 0.28 m treads, mid landing.
export const RISER = (0.15 - ST.plat) / 39;
export const TREAD = 0.28;
export const N1 = 19, N2 = 20;
export const L1 = N1 * TREAD, LAND = 1.5, L2 = N2 * TREAD;
export const STAIR_LEN = L1 + LAND + L2;
export const Y_LAND = 0.15 - N1 * RISER;

export const STAIRS = {
  front: { key: 'front', xTop: -24, dir: 1, z0: 20.2, z1: 22, laneDown: 21.55, laneUp: 20.65, gateX: -9.5, openEnd: -14.5, track: 'E', platZ: [14.3, 22] },
  back:  { key: 'back',  xTop: 24, dir: -1, z0: -1.5, z1: 0.3, laneDown: -1.05, laneUp: -0.15, gateX: 9.5, openEnd: 14.5, track: 'W', platZ: [-1.5, 6.9] },
};

export const XWALK = { x0: 2, x1: 6, stopE: 0.45, stopW: 7.55 };

export const LANES = [
  { id: 0, dir: 1, z: 10.75, curb: false },
  { id: 1, dir: 1, z: 14.25, curb: true },
  { id: 2, dir: -1, z: 7.25, curb: false },
  { id: 3, dir: -1, z: 3.75, curb: true },
];

export const TRAIN = { carLen: 18.35, gap: 0.6, w: 3.05, h: 3.66, floor: 1.13, nCars: 5, wheelR: 0.43 };
TRAIN.len = TRAIN.nCars * TRAIN.carLen + (TRAIN.nCars - 1) * TRAIN.gap;
// door centres along a car (local x), opening width 1.27 m
TRAIN.doors = [-6.9, -2.3, 2.3, 6.9];

export const LAMPS = [
  { x: -30, z: 16.55, side: 'front' }, { x: -6, z: 16.55, side: 'front' }, { x: 18, z: 16.55, side: 'front' },
  { x: -20, z: 1.45, side: 'back' }, { x: -2, z: 1.45, side: 'back' }, { x: 26, z: 1.45, side: 'back' },
];
export const TREES = [
  { x: -36, z: 16.8 }, { x: -12, z: 16.8 }, { x: 10, z: 16.8 }, { x: 31, z: 16.8 },
  { x: -32, z: 1.2 }, { x: -11, z: 1.2 }, { x: 13, z: 1.2 }, { x: 35, z: 1.2 },
];
export const MANHOLES = [
  { x: -13, z: 7.25, steam: true }, { x: 21, z: 10.75, steam: true }, { x: -27, z: 14.0, steam: false }, { x: 30, z: 4.2, steam: false },
];

export const CLIP_X = 40.05;
