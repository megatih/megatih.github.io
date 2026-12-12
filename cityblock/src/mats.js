// Texture generation (with progress) and the shared material library.
import * as THREE from 'three';
import * as TX from './util/tex.js';
import { makeWet } from './shaders/wet.js';
import { CLIP_X, ROAD } from './config.js';

export const clipPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), CLIP_X), new THREE.Plane(new THREE.Vector3(-1, 0, 0), CLIP_X)];

// dynamic objects clip at the block edges, shadows included
export function clipped(mat) { mat.clippingPlanes = clipPlanes; mat.clipShadows = true; return mat; }

const frame = () => new Promise((r) => requestAnimationFrame(() => r()));

export async function makeTextures(progress) {
  const jobs = [
    ['asphalt', () => TX.asphalt()],
    ['puddle', () => TX.puddleMask()],
    ['sidewalk', () => TX.sidewalk()],
    ['brickRed', () => TX.brick(TX.BRICK_RED, 31)],
    ['brickBuff', () => TX.brick(TX.BRICK_BUFF, 32, [0.62, 0.59, 0.54])],
    ['brickBrown', () => TX.brick(TX.BRICK_BROWN, 33, [0.42, 0.4, 0.36])],
    ['stone', () => TX.stone()],
    ['concrete', () => TX.concrete(51, 0.55)],
    ['concreteDark', () => TX.concrete(52, 0.36)],
    ['strata', () => TX.strata()],
    ['gravel', () => TX.aggregate(71)],
    ['asphaltSec', () => TX.aggregate(72, [0.11, 0.11, 0.115])],
    ['tile', () => TX.subwayTile()],
    ['band', () => TX.mosaicBand()],
    ['platform', () => TX.platformFloor()],
    ['tactile', () => TX.tactile()],
    ['trackbed', () => TX.trackbed()],
    ['wood', () => TX.wood(131, [0.44, 0.29, 0.17])],
    ['woodTank', () => TX.wood(132, [0.33, 0.24, 0.17], 8)],
    ['stainless', () => TX.stainless()],
    ['roof', () => TX.roofTar()],
    ['granite', () => TX.granite()],
    ['grime', () => TX.grime()],
  ];
  const T = {};
  for (let i = 0; i < jobs.length; i++) {
    const [k, fn] = jobs[i];
    progress?.(i / jobs.length, 'Painting ' + label(k) + '…');
    await frame();
    const t0 = performance.now();
    T[k] = fn();
    performance.measure('tex:' + k, { start: t0, end: performance.now() });
  }
  return T;
}
function label(k) {
  return ({ asphalt: 'asphalt', puddle: 'puddles', sidewalk: 'paving', brickRed: 'brick', brickBuff: 'brick', brickBrown: 'brownstone', stone: 'limestone', concrete: 'concrete', concreteDark: 'concrete', strata: 'soil strata', gravel: 'gravel', asphaltSec: 'road base', tile: 'subway tile', band: 'mosaics', platform: 'platform', tactile: 'tactile strip', trackbed: 'track bed', wood: 'timber', woodTank: 'water tanks', stainless: 'stainless steel', roof: 'roofs', granite: 'kerbs', grime: 'grime' })[k] || k;
}

function std(o) { return new THREE.MeshStandardMaterial(o); }
function set(t, o) { return { map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, ...o }; }

export function makeMaterials(T, env) {
  const S = env.station;
  const M = {};
  M.soil = std(set(T.strata, { roughness: 1, normalScale: new THREE.Vector2(1.3, 1.3), envMapIntensity: 0.4 }));
  M.concrete = std(set(T.concrete, { roughness: 1, envMap: S, envMapIntensity: 0.5 }));
  M.concreteDark = std(set(T.concreteDark, { roughness: 1, envMap: S, envMapIntensity: 0.4 }));
  M.ceiling = std(set(T.concrete, { color: 0x9aa39c, roughness: 1, envMap: S, envMapIntensity: 0.35 }));
  M.asphaltSec = std(set(T.asphaltSec, { roughness: 1 }));
  M.gravel = std(set(T.gravel, { roughness: 1 }));
  M.curb = std(set(T.granite, { roughness: 1 }));

  M.road = makeWet(std(set(T.asphalt, { roughness: 1, normalScale: new THREE.Vector2(0.9, 0.9) })),
    { puddleTex: T.puddle, origin: [-40, ROAD.z0], size: [80, ROAD.z1 - ROAD.z0], strength: 1.6, wet: 1, ripples: true });
  M.sidewalk = makeWet(std(set(T.sidewalk, { roughness: 1, normalScale: new THREE.Vector2(0.8, 0.8) })), { strength: 1.1, wet: 0.75 });

  const wear = T.grime.map.clone(); wear.colorSpace = THREE.NoColorSpace; wear.needsUpdate = true;
  M.marking = std({ color: 0xd9d6cc, roughness: 0.42, alphaMap: wear, alphaTest: 0.42, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  M.markingY = std({ color: 0xd49a1c, roughness: 0.42, alphaMap: wear, alphaTest: 0.42, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

  M.tile = std(set(T.tile, { roughness: 1, envMap: S, envMapIntensity: 0.9 }));
  M.band = std(set(T.band, { roughness: 1, envMap: S, envMapIntensity: 0.8 }));
  M.platform = std(set(T.platform, { color: 0x8c8b88, roughness: 1, envMap: S, envMapIntensity: 0.6 }));
  M.tactile = std(set(T.tactile, { roughness: 1, envMap: S, envMapIntensity: 0.6, normalScale: new THREE.Vector2(1.5, 1.5) }));
  M.coping = std(set(T.concrete, { color: 0xd8d4c8, roughness: 0.8, envMap: S, envMapIntensity: 0.6 }));
  M.trackbed = std(set(T.trackbed, { roughness: 1, envMap: S, envMapIntensity: 0.3 }));
  M.tie = std(set(T.wood, { color: 0x6a5a4c, roughness: 1, envMap: S, envMapIntensity: 0.2 }));
  M.rail = std({ color: 0x5b4a3c, metalness: 0.55, roughness: 0.62, envMap: S });
  M.railHead = std({ color: 0xe3e5ea, metalness: 1, roughness: 0.18, envMap: S, envMapIntensity: 1.2 });
  M.colPaint = std(set(T.grime, { color: 0x2c4639, roughness: 0.75, metalness: 0.25, envMap: S, envMapIntensity: 0.7 }));
  M.steel = std({ color: 0x24272b, metalness: 0.6, roughness: 0.5, envMap: S });
  M.nosing = std({ color: 0xb8a46a, metalness: 0.8, roughness: 0.35, envMap: S });
  M.fixture = std({ color: 0xffffff, emissive: 0xeef4ff, emissiveIntensity: 5, roughness: 0.4, envMap: S });
  M.fixtureHousing = std({ color: 0x6a6e72, metalness: 0.6, roughness: 0.45, envMap: S });
  M.woodBench = std(set(T.wood, { roughness: 1, envMap: S, envMapIntensity: 0.5 }));
  M.stainless = std(set(T.stainless, { color: 0xffffff, metalness: 1, roughness: 1, envMap: S, envMapIntensity: 1.0 }));
  M.roof = std(set(T.roof, { roughness: 1 }));
  M.stoneTrim = std(set(T.stone, { roughness: 1 }));
  M.metalDark = std({ color: 0x1e2124, metalness: 0.7, roughness: 0.45 });
  M.metalGreen = std({ color: 0x1f3d2f, metalness: 0.5, roughness: 0.5 });
  M.pipeIron = std(set(T.grime, { color: 0x3a3532, metalness: 0.5, roughness: 0.8 }));
  M.pipeVoid = std({ color: 0x050505, roughness: 1 });
  M.soilDark = std({ color: 0x1a120c, roughness: 1 });

  // dynamic-object materials get block-edge clipping
  return M;
}
