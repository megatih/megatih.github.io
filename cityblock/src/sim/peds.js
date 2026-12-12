// Pedestrians: procedural people with a speed-matched gait (cadence = v / step length,
// so feet do not slide), keep-right lanes, queueing, crosswalk compliance, stairs at tread
// pitch, turnstiles, platform waiting, boarding and alighting, riding inside the cars.
// Rendering: every body part is one InstancedMesh shared by all people, driven by a
// per-person bone hierarchy, so the whole crowd costs ~30 draw calls in each pass.
import * as THREE from 'three';
import { clipped } from '../mats.js';
import { STAIRS, ST, RISER, TREAD, L1, LAND, STAIR_LEN, Y_LAND, XWALK, TRAIN } from '../config.js';
import { rand, pick, chance, gauss } from '../util/rand.js';

const SKIN = [0x8d5524, 0xc68642, 0xe0ac69, 0xf1c27d, 0xffdbac, 0x5c3a1e, 0x3b2414, 0xa86b3c, 0xd4a27a];
const HAIR = [0x1b1410, 0x2c1f16, 0x3b2a1a, 0x6b4a2b, 0x8c8c8c, 0x0f0f0f, 0x5a3825, 0xb28a5a];
const COATS = [0x1d1f24, 0x2a2d33, 0x3b3f46, 0x23304a, 0x4a3426, 0x6e5a40, 0x3a4a3a, 0x5a2328, 0x161616, 0x7a6a55, 0x2d3a52, 0x8a2f2f, 0x4d5560, 0x9a8f7a];
const PANTS = [0x1a1c22, 0x23262d, 0x2e3a52, 0x3a3a3a, 0x2b2b30, 0x4a4036, 0x1d2a40];
const SHOES = [0x111111, 0x2a1d14, 0x3a3a3a, 0xcfcfcf];
const ACCENT = [0xb33a3a, 0xd9a441, 0x3f6fb5, 0x2f8f6f, 0x8f3fb5, 0xe0e0e0, 0xc8642a, 0x6b6b6b];
const UMB = [0x111214, 0x111214, 0x111214, 0x1c2a4a, 0x5a1c22, 0x2f4a3a, 0xc9a227, 0x7a2a6a, 0x2a5f8f];
const POOL = 84;

const BONE_DEFS = [
  ['root', -1, [0, 0, 0]], ['hips', 0, [0, 0.98, 0]], ['spine', 1, [0, 0.12, 0]], ['chest', 2, [0, 0.22, 0]], ['neck', 3, [0, 0.2, 0]], ['head', 4, [0, 0.08, 0]],
  ['uaL', 3, [0.19, 0.15, 0]], ['faL', 6, [0, -0.29, 0]], ['handL', 7, [0, -0.26, 0]],
  ['uaR', 3, [-0.19, 0.15, 0]], ['faR', 9, [0, -0.29, 0]], ['handR', 10, [0, -0.26, 0]],
  ['thL', 1, [0.095, -0.03, 0]], ['shL', 12, [0, -0.44, 0]], ['ftL', 13, [0, -0.43, 0]],
  ['thR', 1, [-0.095, -0.03, 0]], ['shR', 15, [0, -0.44, 0]], ['ftR', 16, [0, -0.43, 0]],
];
// rest-pose positions of each bone in body space
const REST = {};
BONE_DEFS.forEach(([n, parent, p]) => {
  const v = new THREE.Vector3(...p);
  if (parent >= 0) v.add(REST[BONE_DEFS[parent][0]]);
  REST[n] = v;
});

// body parts: [name, bone, geometry (built in body space, rest pose), colour slot, optional flag]
const SH = 0.185;
const S = (r, w = 12, h = 8, ...a) => new THREE.SphereGeometry(r, w, h, ...a);
const PARTS = [
  ['hips', 'hips', () => S(1, 12, 8).scale(0.17, 0.12, 0.12).translate(0, 0.95, 0), 'pants'],
  ['belly', 'spine', () => new THREE.CylinderGeometry(0.15, 0.155, 0.28, 12).scale(1, 1, 0.74).translate(0, 1.12, 0), 'top'],
  ['chest', 'chest', () => new THREE.CylinderGeometry(SH + 0.005, 0.15, 0.34, 14).scale(1, 1, 0.66).translate(0, 1.36, 0), 'top'],
  ['shoulders', 'chest', () => { const a = S(0.07, 10, 6).translate(SH + 0.005, 1.465, 0), b = S(0.07, 10, 6).translate(-SH - 0.005, 1.465, 0); return merge([a, b]); }, 'top'],
  ['neck', 'neck', () => new THREE.CylinderGeometry(0.048, 0.052, 0.12, 8).translate(0, 1.56, 0), 'neck'],
  ['scarf', 'chest', () => new THREE.TorusGeometry(0.07, 0.035, 6, 14).rotateX(Math.PI / 2).translate(0, 1.53, 0.01), 'accent', 'scarf'],
  ['head', 'head', () => S(0.1, 16, 12).scale(0.9, 1.12, 1.0).translate(0, 1.68, 0.005), 'skin'],
  ['nose', 'head', () => new THREE.BoxGeometry(0.026, 0.045, 0.035).translate(0, 1.665, 0.1), 'skin'],
  ['ears', 'head', () => merge([S(0.022, 6, 5).scale(0.5, 1, 0.8).translate(0.088, 1.675, 0), S(0.022, 6, 5).scale(0.5, 1, 0.8).translate(-0.088, 1.675, 0)]), 'skin'],
  ['hair', 'head', () => S(0.107, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.93, 1.1, 1.04).rotateX(-0.25).translate(0, 1.69, -0.012), 'hair', 'noHat'],
  ['hat', 'head', () => merge([S(0.112, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.48).scale(0.94, 1.05, 1.0).translate(0, 1.7, -0.005), new THREE.TorusGeometry(0.1, 0.012, 5, 16).rotateX(Math.PI / 2).translate(0, 1.71, -0.005)]), 'accent', 'hat'],
  ['uaL', 'uaL', () => new THREE.CapsuleGeometry(0.052, 0.2, 3, 8).translate(SH + 0.01, 1.32, 0), 'top'],
  ['faL', 'faL', () => new THREE.CapsuleGeometry(0.044, 0.18, 3, 8).translate(SH + 0.01, 1.05, 0), 'top'],
  ['handL', 'handL', () => S(0.046, 8, 6).scale(0.75, 1.2, 0.6).translate(SH + 0.01, 0.875, 0), 'hand'],
  ['uaR', 'uaR', () => new THREE.CapsuleGeometry(0.052, 0.2, 3, 8).translate(-SH - 0.01, 1.32, 0), 'top'],
  ['faR', 'faR', () => new THREE.CapsuleGeometry(0.044, 0.18, 3, 8).translate(-SH - 0.01, 1.05, 0), 'top'],
  ['handR', 'handR', () => S(0.046, 8, 6).scale(0.75, 1.2, 0.6).translate(-SH - 0.01, 0.875, 0), 'hand'],
  ['thL', 'thL', () => new THREE.CapsuleGeometry(0.074, 0.3, 3, 10).translate(0.095, 0.73, 0), 'pants'],
  ['shL', 'shL', () => new THREE.CapsuleGeometry(0.057, 0.32, 3, 8).translate(0.095, 0.3, 0), 'pants'],
  ['ftL', 'ftL', () => shoe().translate(0.095, 0, 0.05), 'shoes'],
  ['thR', 'thR', () => new THREE.CapsuleGeometry(0.074, 0.3, 3, 10).translate(-0.095, 0.73, 0), 'pants'],
  ['shR', 'shR', () => new THREE.CapsuleGeometry(0.057, 0.32, 3, 8).translate(-0.095, 0.3, 0), 'pants'],
  ['ftR', 'ftR', () => shoe().translate(-0.095, 0, 0.05), 'shoes'],
  ['coat', 'hips', () => new THREE.CylinderGeometry(0.19, 0.23, 0.44, 14, 1, true).scale(1, 1, 0.8).translate(0, 0.79, 0), 'top', 'longCoat'],
  ['backpack', 'chest', () => new THREE.BoxGeometry(0.28, 0.36, 0.14).translate(0, 1.3, -0.17), 'accent', 'backpack'],
  ['bag', 'hips', () => new THREE.BoxGeometry(0.07, 0.26, 0.32).translate(-0.25, 0.92, 0.02), 'bag', 'bag'],
];
function shoe() { const g = S(1, 10, 6).scale(0.05, 0.045, 0.13); g.translate(0, 0.045, 0); return g; }
function merge(list) {
  const out = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const pos = [], nrm = [];
  for (const g of out) { pos.push(...g.attributes.position.array); nrm.push(...g.attributes.normal.array); }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return m;
}
const TORSO = new Set(['hips', 'belly', 'chest', 'shoulders', 'coat', 'backpack']);

// ---------------------------------------------------------------- routes
function stairY(S, x) {
  const dx = (x - S.xTop) * S.dir;
  const line = (d) => -RISER * (d / TREAD + 0.5);
  if (dx <= 0) return 0.15;
  if (dx < L1) return Math.max(Y_LAND, Math.min(0.15, 0.15 + line(dx)));
  if (dx < L1 + LAND) return Y_LAND;
  if (dx < STAIR_LEN) return Math.max(ST.plat, Math.min(Y_LAND, Y_LAND + line(dx - L1 - LAND)));
  return ST.plat;
}
const wp = (x, y, z, o = {}) => ({ x, y, z, ...o });

const FRONT_LANES = { e: [18.6, 19.8], w: [17.2, 18.4] };
const BACK_LANES = { e: [-3.5, -2.4], w: [-5.3, -4.0] };
const EDGE = 43;

// ---------------------------------------------------------------- manager
export class Peds {
  constructor(ctx, signal, trains) {
    this.ctx = ctx; this.signal = signal; this.trains = trains;
    // one InstancedMesh per body part, shared by every person
    const cloth = clipped(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0 }));
    const skin = clipped(new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0 }));
    const umb = clipped(new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0, side: THREE.DoubleSide }));
    this.group = new THREE.Group();
    this.group.name = 'people';
    ctx.dyn.add(this.group);
    const mk = (geo, mat) => {
      const m = new THREE.InstancedMesh(geo, mat, POOL);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.setColorAt(0, new THREE.Color(1, 1, 1));
      m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
      this.group.add(m);
      return m;
    };
    this.parts = PARTS.map(([name, bone, build, slot, flag]) => {
      const g = build();
      g.translate(-REST[bone].x, -REST[bone].y, -REST[bone].z);
      g.computeBoundingSphere();
      const isSkin = slot === 'skin' || slot === 'neck' || slot === 'hand';
      return { name, bone, slot, flag, torso: TORSO.has(name), mesh: mk(g, isSkin ? skin : cloth) };
    });
    // umbrella: canopy with ribs + shaft, carried on its own node under the chest
    const can = new THREE.SphereGeometry(0.52, 16, 5, 0, Math.PI * 2, 0, Math.PI * 0.33); can.scale(1, 0.6, 1);
    can.translate(0, -0.52 * 0.6 * Math.cos(Math.PI * 0.33) + 0.02, 0);
    const shaft = new THREE.CylinderGeometry(0.009, 0.009, 0.95, 6).translate(0, -0.42, 0);
    const tip = new THREE.CylinderGeometry(0.004, 0.01, 0.1, 6).translate(0, 0.12, 0);
    this.umbCanopy = mk(can, umb);
    this.umbShaft = mk(merge([shaft, tip]), cloth);
    this.pool = []; this.active = [];
    for (let i = 0; i < POOL; i++) this.pool.push(this.makePed(i));
    this.t = 0;
    this.spawnT = { front: 0.5, back: 1.5 };
    this.platSpots = { E: [], W: [] };
    this.rain = true;
    this._m = new THREE.Matrix4(); this._s = new THREE.Matrix4(); this._z = new THREE.Matrix4().makeScale(0, 0, 0); this._c = new THREE.Color();
    // initial population
    for (let i = 0; i < 9; i++) this.spawnStreet(chance(0.5) ? 'front' : 'back', true);
    for (let i = 0; i < 4; i++) { this.spawnWaiting('E'); this.spawnWaiting('W'); }
  }

  makePed(i) {
    const female = chance(0.5);
    const look = {
      skin: pick(SKIN), hair: pick(HAIR), top: pick(COATS), pants: pick(PANTS), shoes: pick(SHOES), accent: pick(ACCENT), bag: pick([0x2a201a, 0x161412, 0x4a3020, 0x6a1d22]),
      longCoat: chance(female ? 0.5 : 0.35), hat: chance(0.25), backpack: chance(0.22), bag_: chance(0.2), scarf: chance(0.35), gloves: chance(0.2),
    };
    const flags = { scarf: look.scarf, hat: look.hat, noHat: !look.hat, longCoat: look.longCoat, backpack: look.backpack, bag: look.bag_ };
    const slots = {
      skin: new THREE.Color(look.skin), neck: new THREE.Color(look.scarf ? look.accent : look.skin), hand: new THREE.Color(look.gloves ? 0x151515 : look.skin),
      hair: new THREE.Color(look.hair), top: new THREE.Color(look.top), pants: new THREE.Color(look.pants), shoes: new THREE.Color(look.shoes),
      accent: new THREE.Color(look.accent), bag: new THREE.Color(look.bag),
    };
    // the skeleton: plain nodes (nothing is skinned), root = the person's placement
    const nodes = BONE_DEFS.map(([n, , p]) => { const b = new THREE.Object3D(); b.name = n; b.position.set(...p); return b; });
    BONE_DEFS.forEach(([, parent], k) => { if (parent >= 0) nodes[parent].add(nodes[k]); });
    const mesh = nodes[0];
    const B = Object.fromEntries(nodes.map((b) => [b.name, b]));
    let umbrella = null;
    if (chance(0.62)) {
      umbrella = new THREE.Object3D();
      umbrella.position.set(-0.1, 0.66, 0.14); umbrella.rotation.x = 0.08;
      B.chest.add(umbrella);
      umbrella.color = new THREE.Color(pick(UMB));
    }
    const height = female ? gauss(1.64, 0.065) : gauss(1.77, 0.07);
    mesh.scale.setScalar(height / 1.75);
    return {
      id: i, mesh, B, umbrella, height, female, flags, slots, girth: female ? 0.94 : 1.04,
      speedPref: Math.max(1.0, Math.min(1.75, gauss(1.36, 0.17))),
      pos: new THREE.Vector3(), heading: 0, v: 0, phase: Math.random() * 6.28, path: null, seg: 0,
      state: 'off', mode: 'walk', delay: 0, seed: Math.random() * 100, lean: 0, leanV: 0,
    };
  }

  take() {
    const p = this.pool.pop();
    if (!p) return null;
    p.state = 'walk'; p.mode = 'walk'; p.v = 0; p.delay = 0; p.seg = 0; p.train = null; p.waitTrack = null; p.alight = false; p.onStair = false;
    p.mesh.rotation.order = 'XYZ'; p.mesh.rotation.set(0, 0, 0); p.lean = 0; p.leanV = 0;
    this.ctx.dyn.add(p.mesh);
    this.active.push(p);
    return p;
  }
  release(p) {
    p.state = 'off';
    if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
    if (p.spot) { p.spot.used = false; p.spot = null; }
    this.active.splice(this.active.indexOf(p), 1);
    this.pool.push(p);
  }

  // after the scene graph's world matrices are current: write every part of every person
  writeInstances() {
    const n = this.active.length;
    const m = this._m, Z = this._z;
    for (const part of this.parts) {
      const im = part.mesh;
      for (let i = 0; i < n; i++) {
        const p = this.active[i];
        if (part.flag && !p.flags[part.flag]) { im.setMatrixAt(i, Z); continue; }
        const bw = p.B[part.bone].matrixWorld;
        if (part.torso) { this._s.makeScale(p.girth, 1, p.girth); m.multiplyMatrices(bw, this._s); im.setMatrixAt(i, m); }
        else im.setMatrixAt(i, bw);
        im.setColorAt(i, p.slots[part.slot]);
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    }
    for (const im of [this.umbCanopy, this.umbShaft]) {
      for (let i = 0; i < n; i++) {
        const p = this.active[i];
        const show = p.umbrella && p.umbrellaOn;
        im.setMatrixAt(i, show ? p.umbrella.matrixWorld : Z);
        im.setColorAt(i, im === this.umbCanopy && p.umbrella ? p.umbrella.color : this._c.setRGB(0.05, 0.05, 0.05));
      }
      im.count = n; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- route helpers
  laneZ(side, dirX) { const L = side === 'front' ? FRONT_LANES : BACK_LANES; const r = dirX > 0 ? L.e : L.w; return rand(r[0], r[1]); }
  stairDown(S) {
    const z = S.laneDown, d = S.dir, y = ST.plat;
    return [
      wp(S.xTop - d * 0.7, 0.15, z),
      wp(S.xTop + d * L1, Y_LAND, z, { stair: S }), wp(S.xTop + d * (L1 + LAND), Y_LAND, z, { stair: S }), wp(S.xTop + d * STAIR_LEN, y, z, { stair: S }),
      wp(S.gateX - d * 0.7, y, z), wp(S.gateX, y, z, { gate: this.ctx.turnstiles[S.key].in }), wp(S.gateX + d * 0.9, y, z),
    ];
  }
  stairUp(S) {
    const z = S.laneUp, d = S.dir, y = ST.plat;
    return [
      wp(S.gateX + d * 0.9, y, z), wp(S.gateX, y, z, { gate: this.ctx.turnstiles[S.key].out }), wp(S.gateX - d * 0.7, y, z),
      wp(S.xTop + d * STAIR_LEN, y, z), wp(S.xTop + d * (L1 + LAND), Y_LAND, z, { stair: S }), wp(S.xTop + d * L1, Y_LAND, z, { stair: S }), wp(S.xTop - d * 0.7, 0.15, z, { stair: S }),
    ];
  }
  // from the top of a stair out to a block edge along a sidewalk lane
  streetOut(side, S) {
    const dirX = chance(0.5) ? 1 : -1, z = this.laneZ(side, dirX);
    const outX = S.xTop - S.dir * 1.6;
    return [wp(outX, 0.15, side === 'front' ? 19.3 : -2.3), wp(outX - S.dir * 0.8 + dirX * 0.5, 0.15, z), wp(dirX * EDGE, 0.15, z, { exit: true })];
  }
  platformSpot(track) {
    const front = track === 'E';
    const cols = this.ctx.platformColumns || [];
    const benches = front ? [5, 23, 31] : [-29, -7, 1, -15];
    for (let tries = 0; tries < 40; tries++) {
      const x = front ? rand(-6.5, 37) : rand(-37, 6.5);
      const z = front ? rand(15.3, 19.4) : rand(0.6, 5.9);
      const colZ = front ? ST.colPF : ST.colPB;
      if (cols.some((c) => Math.abs(c - x) < 0.6) && Math.abs(z - colZ) < 0.6) continue;
      if (benches.some((b) => Math.abs(b - x) < 1.4)) continue;
      if (this.platSpots[track].some((s) => s.used && Math.hypot(s.x - x, s.z - z) < 0.85)) continue;
      const s = { x, z, used: true }; this.platSpots[track].push(s);
      if (this.platSpots[track].length > 60) this.platSpots[track] = this.platSpots[track].filter((q) => q.used);
      return s;
    }
    return null;
  }
  toSpot(p, track, from) {
    const spot = this.platformSpot(track);
    if (!spot) return null;
    p.spot = spot;
    const front = track === 'E';
    const corridor = front ? 20.6 : -0.6;
    const path = [from, wp(spot.x, ST.plat, corridor), wp(spot.x, ST.plat, spot.z, { wait: 'train', track, face: front ? Math.PI : 0 })];
    return path;
  }

  // ---------------------------------------------------------------- spawners
  spawnStreet(side, mid = false) {
    const p = this.take(); if (!p) return;
    const dirX = chance(0.5) ? 1 : -1;
    const startX = mid ? rand(-36, 36) : -dirX * EDGE;
    const z = this.laneZ(side, dirX);
    const y = 0.15;
    const r = Math.random();
    let path;
    const S = side === 'front' ? STAIRS.front : STAIRS.back;
    if (!mid && r < 0.26) {
      // heading for the subway
      const ap = S.xTop - S.dir * 1.3;
      path = [wp(startX, y, z), wp(ap, y, side === 'front' ? 19.4 : -2.2), ...this.stairDown(S)];
      const last = path[path.length - 1];
      const tail = this.toSpot(p, S.track, last);
      if (!tail) { this.release(p); return; }
      path = [...path.slice(0, -1), ...tail];
    } else if (!mid && r < 0.46) {
      // crossing at the signal
      const xc = rand(XWALK.x0 + 0.4, XWALK.x1 - 0.4);
      const front = side === 'front';
      const z0 = front ? 16.6 + rand(0, 0.35) : 1.45 - rand(0, 0.35);
      const other = front ? 'back' : 'front';
      const d2 = chance(0.5) ? 1 : -1, z2 = this.laneZ(other, d2);
      path = [wp(startX, y, z), wp(xc, y, z0, { wait: 'walk', face: front ? Math.PI : 0 }),
        wp(xc, y, front ? 16.25 : 1.75), wp(xc, 0, front ? 15.9 : 2.1), wp(xc, 0, front ? 2.1 : 15.9), wp(xc, y, front ? 1.75 : 16.25),
        wp(xc + d2 * 1.2, y, z2), wp(d2 * EDGE, y, z2, { exit: true })];
    } else {
      path = [wp(startX, y, z), wp(dirX * EDGE, y, z, { exit: true })];
    }
    this.start(p, path);
  }
  spawnWaiting(track) {
    const p = this.take(); if (!p) return;
    const spot = this.platformSpot(track);
    if (!spot) { this.release(p); return; }
    p.spot = spot;
    this.start(p, [wp(spot.x, ST.plat, spot.z), wp(spot.x, ST.plat, spot.z + 0.01, { wait: 'train', track, face: track === 'E' ? Math.PI : 0 })]);
  }
  start(p, path) {
    p.path = path; p.seg = 0; p.state = 'walk';
    p.pos.set(path[0].x, path[0].y, path[0].z);
    if (path.length > 1) p.heading = Math.atan2(path[1].x - path[0].x, path[1].z - path[0].z);
    p.mesh.position.copy(p.pos);
  }

  // ---------------------------------------------------------------- trains
  onTrainEvent(train, ev) {
    if (ev === 'arriving') this.spawnRiders(train);
    if (ev === 'doorsOpen') this.openDoors(train);
    if (ev === 'gone' || ev === 'cycle') for (const p of [...this.active]) if (p.state === 'ride' && p.train === train) this.release(p);
  }
  spawnRiders(train) {
    const n = Math.floor(rand(7, 13));
    for (let i = 0; i < n; i++) {
      const p = this.take(); if (!p) return;
      const k = Math.floor(rand(0, TRAIN.nCars));
      const car = train.cars[k];
      car.add(p.mesh);
      p.state = 'ride'; p.train = train; p.car = k;
      p.alight = chance(0.55);
      const seated = chance(0.6);
      p.mesh.rotation.order = 'ZYX';
      if (seated) {
        const segs = [[-8.9, -7.9], [-5.9, -3.3], [-1.3, 1.3], [3.3, 5.9], [7.9, 8.9]];
        const sg = pick(segs), s = chance(0.5) ? 1 : -1;
        p.mesh.position.set(rand(sg[0], sg[1]), TRAIN.floor, s * 1.2);
        p.mesh.rotation.set(0, s > 0 ? Math.PI : 0, 0);
        p.mode = 'sit';
      } else {
        const dc = pick(TRAIN.doors);
        p.mesh.position.set(dc + rand(-0.6, 0.6), TRAIN.floor, rand(-0.7, 0.7));
        p.mesh.rotation.set(0, rand(0, 6.28), 0);
        p.mode = chance(0.5) ? 'pole' : 'stand';
      }
      p.localDoor = TRAIN.doors.reduce((best, d) => (Math.abs(d - p.mesh.position.x) < Math.abs(best - p.mesh.position.x) ? d : best), TRAIN.doors[0]);
    }
  }
  openDoors(train) {
    const side = train.side;
    const doorZ = train.z + side * 1.15, sillZ = train.z + side * 1.58, outZ = train.z + side * 2.4;
    const S = train.track === 'E' ? STAIRS.front : STAIRS.back;
    // alighting riders
    for (const p of [...this.active]) {
      if (p.state !== 'ride' || p.train !== train || !p.alight) continue;
      const di = TRAIN.doors.indexOf(p.localDoor);
      const dx = train.doorWorldX(p.car, di);
      if (Math.abs(dx) > 38) continue;
      this.ctx.dyn.attach(p.mesh);
      p.mesh.rotation.order = 'XYZ';
      const wpS = new THREE.Vector3(); p.mesh.getWorldPosition(wpS);
      p.pos.set(wpS.x, ST.plat, wpS.z);
      p.heading = Math.atan2(dx - wpS.x, doorZ - wpS.z);
      p.mesh.rotation.set(0, p.heading, 0);
      p.state = 'walk'; p.mode = 'walk'; p.train = null;
      p.delay = rand(0.1, 2.4);
      const corridor = train.track === 'E' ? S.laneUp : S.laneUp;
      const colZ = train.track === 'E' ? ST.colPF : ST.colPB;
      const cols = this.ctx.platformColumns || [];
      let cx = dx; for (const c of cols) if (Math.abs(c - cx) < 0.6) cx = c + (cx < c ? -0.7 : 0.7);
      const up = this.stairUp(S);
      const path = [wp(p.pos.x, ST.plat, p.pos.z), wp(dx, ST.plat, doorZ), wp(dx, ST.plat, sillZ), wp(cx, ST.plat, outZ), wp(cx, ST.plat, colZ + side * 1.2), wp(S.gateX + S.dir * 2.2, ST.plat, corridor), ...up, ...this.streetOut(S.key === 'front' ? 'front' : 'back', S)];
      void colZ;
      p.path = path; p.seg = 0;
    }
    // boarding
    for (const p of [...this.active]) {
      if (p.state !== 'wait' || p.waitTrack !== train.track) continue;
      let best = null, bd = 1e9;
      for (let k = 0; k < TRAIN.nCars; k++) for (let d = 0; d < TRAIN.doors.length; d++) {
        const x = train.doorWorldX(k, d);
        if (Math.abs(x) > 38) continue;
        const dd = Math.abs(x - p.pos.x) + rand(0, 3);
        if (dd < bd) { bd = dd; best = { k, d, x }; }
      }
      if (!best) continue;
      if (p.spot) { p.spot.used = false; p.spot = null; }
      p.state = 'walk'; p.delay = rand(1.6, 4.2);
      p.path = [wp(p.pos.x, ST.plat, p.pos.z), wp(best.x + rand(-0.35, 0.35), ST.plat, outZ + side * 0.3), wp(best.x, ST.plat, sillZ), wp(best.x + rand(-0.4, 0.4), ST.plat, doorZ - side * 0.5, { board: { train, k: best.k } })];
      p.seg = 0;
    }
  }

  // ---------------------------------------------------------------- per frame
  update(dt, time) {
    this.t += dt;
    // spawning street walkers
    for (const side of ['front', 'back']) {
      this.spawnT[side] -= dt;
      if (this.spawnT[side] <= 0) { this.spawnStreet(side); this.spawnT[side] = 2.2 + Math.random() * 3.2; }
    }
    // keep a few people waiting on each platform
    for (const track of ['E', 'W']) {
      const waiting = this.active.filter((p) => p.waitTrack === track || (p.path && p.path[p.path.length - 1]?.track === track && p.state !== 'ride')).length;
      if (waiting < 3 && Math.random() < dt * 0.05) this.spawnWaiting(track);
    }
    const walkers = this.active.filter((p) => p.state === 'walk');
    for (const p of [...this.active]) {
      if (p.state === 'ride') { this.animRide(p, dt, time); continue; }
      if (p.state === 'wait') { this.waitStep(p, dt); }
      if (p.state === 'walk') this.walkStep(p, dt, walkers);
      if (p.state === 'off' || p.state === 'ride') continue; // just released or just boarded
      this.pose(p, dt, time);
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.y = p.heading;
      p.umbrellaOn = this.rain && p.pos.y > 0.05 && !p.onStair;
    }
  }

  waitStep(p, dt) {
    const w = p.path[p.seg];
    if (w.face !== undefined) p.heading = turn(p.heading, w.face, dt * 3);
    p.v = Math.max(0, p.v - dt * 3);
    if (w.wait === 'walk') {
      if (this.signal.ped === 'WALK' && p.delay <= 0) { p.state = 'walk'; p.seg++; }
      else if (this.signal.ped === 'WALK') p.delay -= dt;
      else p.delay = rand(0.3, 1.4);
    }
  }

  walkStep(p, dt, walkers) {
    if (p.delay > 0) { p.delay -= dt; p.v = Math.max(0, p.v - dt * 3); return; }
    const a = p.path[p.seg], b = p.path[p.seg + 1];
    if (!b) return this.arrive(p, a);
    const dx = b.x - p.pos.x, dz = b.z - p.pos.z;
    const dist = Math.hypot(dx, dz);
    p.onStair = !!b.stair;
    let vd = p.speedPref * (b.stair ? 0.48 : 1);
    if (a.wait === 'walk' || b.y === 0) vd = Math.max(vd, 1.45);
    // keep a personal gap from whoever is ahead going the same way
    const hx = Math.sin(p.heading), hz = Math.cos(p.heading);
    for (const o of walkers) {
      if (o === p || o.state !== 'walk') continue;
      const ox = o.pos.x - p.pos.x, oz = o.pos.z - p.pos.z;
      if (Math.abs(o.pos.y - p.pos.y) > 0.6) continue;
      const ahead = ox * hx + oz * hz;
      if (ahead <= 0 || ahead > 1.6) continue;
      const lat = Math.abs(ox * hz - oz * hx);
      if (lat > 0.45) continue;
      const same = Math.sin(o.heading) * hx + Math.cos(o.heading) * hz;
      if (same < 0.3) continue;
      vd = Math.min(vd, Math.max(0, (ahead - 0.65) * 1.6), o.delay > 0 ? 0 : 99);
    }
    p.v += Math.max(-2.5 * dt, Math.min(1.2 * dt, vd - p.v));
    const step = p.v * dt;
    if (step >= dist || dist < 1e-4) {
      p.pos.set(b.x, b.stair ? stairY(b.stair, b.x) : b.y, b.z);
      p.seg++;
      if (b.gate) b.gate.push();
      if (b.wait) { p.state = 'wait'; if (b.wait === 'train') { p.waitTrack = b.track; } p.delay = rand(0.2, 1.2); }
      if (b.board) return this.board(p, b.board);
      if (b.exit || p.seg >= p.path.length - 1 && !b.wait) { if (b.exit) return this.release(p); }
    } else {
      p.pos.x += (dx / dist) * step; p.pos.z += (dz / dist) * step;
      if (b.stair) p.pos.y = stairY(b.stair, p.pos.x);
      else { const segLen = Math.hypot(b.x - a.x, b.z - a.z) || 1; const u = 1 - dist / segLen; p.pos.y = a.y + (b.y - a.y) * Math.max(0, Math.min(1, u)); }
      if (dist > 0.05) p.heading = turn(p.heading, Math.atan2(dx, dz), dt * 6);
    }
  }
  arrive(p, a) {
    if (a.exit) return this.release(p);
    if (a.wait) { p.state = 'wait'; if (a.wait === 'train') p.waitTrack = a.track; return; }
    this.release(p);
  }
  board(p, { train, k }) {
    if (train.phase !== 'dwell' || train.doorOpen < 0.5) {
      // missed it: find a new place to wait
      const path = this.toSpot(p, train.track, wp(p.pos.x, ST.plat, p.pos.z));
      if (path) { p.path = path; p.seg = 0; p.state = 'walk'; } else this.release(p);
      return;
    }
    const car = train.cars[k];
    car.attach(p.mesh);
    p.state = 'ride'; p.train = train; p.car = k; p.alight = false; p.waitTrack = null;
    p.mesh.rotation.order = 'ZYX';
    const lp = p.mesh.position;
    p.mesh.position.set(lp.x, TRAIN.floor, Math.max(-0.8, Math.min(0.8, lp.z)));
    p.mesh.rotation.set(0, rand(0, 6.28), 0);
    p.mode = chance(0.5) ? 'pole' : 'stand';
    p.umbrellaOn = false;
  }

  // ---------------------------------------------------------------- animation
  animRide(p, dt, time) {
    p.umbrellaOn = false;
    const tr = p.train;
    if (p.mode !== 'sit' && tr) {
      // standing passengers lean into the train's acceleration (spring-damped body sway)
      const target = Math.atan2(-tr.a, 9.81) * 0.8;
      p.leanV += (60 * (target - p.lean) - 9 * p.leanV) * dt;
      p.lean += p.leanV * dt;
      p.mesh.rotation.z = -p.lean;
    }
    p.v = 0;
    this.pose(p, dt, time);
  }

  pose(p, dt, time) {
    const B = p.B;
    const stepLen = p.onStair ? 0.28 : 0.415 * p.height * Math.sqrt(Math.max(0.3, p.v / 1.34));
    p.phase += (p.v / (2 * stepLen)) * Math.PI * 2 * dt;
    const w = Math.min(1, p.v / 0.9);
    const s = Math.sin(p.phase), c = Math.cos(p.phase);
    if (p.mode === 'sit') {
      B.hips.position.y = 0.53; B.hips.rotation.set(0, 0, 0);
      B.thL.rotation.set(-1.5, 0, 0.05); B.thR.rotation.set(-1.5, 0, -0.05);
      B.shL.rotation.set(1.45, 0, 0); B.shR.rotation.set(1.45, 0, 0);
      B.ftL.rotation.set(0.05, 0, 0); B.ftR.rotation.set(0.05, 0, 0);
      B.uaL.rotation.set(-0.35, 0, 0.12); B.uaR.rotation.set(-0.35, 0, -0.12);
      B.faL.rotation.set(-1.0, 0, 0); B.faR.rotation.set(-1.0, 0, 0);
      B.spine.rotation.set(-0.05, 0, 0); B.chest.rotation.set(0, 0, 0);
      B.head.rotation.set(0.15 + 0.1 * Math.sin(time * 0.3 + p.seed), 0.4 * Math.sin(time * 0.17 + p.seed), 0);
      return;
    }
    const A = (p.onStair ? 0.5 : 0.42) * w;
    const kneeAmp = p.onStair ? 1.15 : 0.95;
    B.hips.position.y = 0.98 + w * (0.018 * Math.cos(2 * p.phase) - 0.012);
    B.hips.rotation.set(0, 0.09 * w * s, 0.035 * w * c);
    B.spine.rotation.set(0.05 * w + (p.onStair ? 0.08 : 0), -0.05 * w * s, 0);
    B.chest.rotation.set(0, -0.06 * w * s, -0.02 * w * c);
    B.thL.rotation.set(-A * s, 0, 0.02);
    B.thR.rotation.set(A * s, 0, -0.02);
    const kL = w * (0.08 + kneeAmp * Math.pow(Math.max(0, c), 2));
    const kR = w * (0.08 + kneeAmp * Math.pow(Math.max(0, -c), 2));
    B.shL.rotation.set(kL + (1 - w) * 0.04, 0, 0);
    B.shR.rotation.set(kR + (1 - w) * 0.04, 0, 0);
    B.ftL.rotation.set(-0.35 * kL + 0.25 * A * s, 0, 0);
    B.ftR.rotation.set(-0.35 * kR - 0.25 * A * s, 0, 0);
    const umb = p.umbrella && p.umbrellaOn;
    B.uaL.rotation.set(0.62 * A * s, 0, 0.08);
    B.faL.rotation.set(-(0.18 + 0.4 * w * Math.max(0, -s)), 0, 0);
    if (umb) { B.uaR.rotation.set(-0.72, 0, -0.18); B.faR.rotation.set(-1.45, 0.2, 0); }
    else if (p.mode === 'pole') { B.uaR.rotation.set(-2.75, 0, -0.1); B.faR.rotation.set(-0.25, 0, 0); }
    else { B.uaR.rotation.set(-0.62 * A * s, 0, -0.08); B.faR.rotation.set(-(0.18 + 0.4 * w * Math.max(0, s)), 0, 0); }
    // idle: weight shift and looking around
    const idle = 1 - w;
    if (idle > 0.01) {
      B.hips.rotation.z += idle * 0.025 * Math.sin(time * 0.6 + p.seed);
      B.head.rotation.set(idle * 0.08 * Math.sin(time * 0.4 + p.seed * 2), idle * 0.55 * Math.sin(time * 0.23 + p.seed), 0);
    } else B.head.rotation.set(-0.03, 0, 0);
  }
}

function turn(h, target, maxStep) {
  let d = target - h;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return h + Math.max(-maxStep, Math.min(maxStep, d));
}
