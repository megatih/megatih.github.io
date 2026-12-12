// Subway trains: 5-car stainless sets on a fixed headway. Motion is integrated from a
// jerk-limited service-brake curve and a traction curve (constant force up to base speed,
// then constant power) minus Davis running resistance. Doors, wheels, lights follow the state.
import * as THREE from 'three';
import { TRAIN, ST } from '../config.js';
import { Batcher, box, spanMinus } from '../util/geo.js';
import { doorLeaf, destSign, beamPool } from '../util/signs.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const L = TRAIN.carLen, W = TRAIN.w, R = TRAIN.wheelR;
const Z_AXIS = new THREE.Vector3(0, 0, 1);

// ---------------------------------------------------------------- motion profiles
// service brake: jerk-limited ramp to -b, hold, jerk-limited release so a = 0 exactly at v = 0
export function brakeProfile(v0, b = 1.2, j = 0.7, dt = 1 / 400) {
  const out = { t: [0], s: [0], v: [v0], a: [0] };
  let t = 0, s = 0, v = v0, a = 0;
  let phase = 0; // 0 jerk-in, 1 constant deceleration, 2 jerk-out
  while (t < 60) {
    // release when the speed still to lose equals what a linear jerk-out sheds: a^2 / 2j
    if (phase < 2 && a < 0 && v <= (a * a) / (2 * j)) phase = 2;
    const jerk = phase === 0 ? -j : phase === 1 ? 0 : j;
    let aN = Math.max(-b, Math.min(0, a + jerk * dt));
    if (phase === 0 && aN <= -b) { aN = -b; phase = 1; }
    const vN = v + 0.5 * (a + aN) * dt;
    s += v * dt + (2 * a + aN) / 6 * dt * dt;
    a = aN; v = Math.max(0, vN); t += dt;
    out.t.push(t); out.s.push(s); out.v.push(v); out.a.push(a);
    if (v <= 1e-4 || (phase === 2 && a >= 0)) break;
  }
  out.v[out.v.length - 1] = 0; out.a[out.a.length - 1] = 0;
  out.T = t; out.D = s;
  return out;
}

// departure: traction force limited by adhesion/current (a_max) up to base speed, then
// constant power; Davis resistance per unit mass; jerk limited on take-off.
export function accelProfile(distance, { aMax = 1.1, vBase = 10, vMax = 22, j = 0.7, dt = 1 / 400 } = {}) {
  const out = { t: [0], s: [0], v: [0], a: [0] };
  let t = 0, s = 0, v = 0, a = 0;
  const res = (v) => 0.012 + 0.00035 * v + 0.00006 * v * v;
  while (s < distance && t < 80) {
    const traction = v < vBase ? aMax : (aMax * vBase) / v;
    let target = (v >= vMax ? res(v) : traction) - res(v);
    if (v < 0.05) target = aMax;
    const aN = a + Math.max(-j * dt, Math.min(j * dt, target - a));
    const vN = v + 0.5 * (a + aN) * dt;
    s += v * dt + (2 * a + aN) / 6 * dt * dt;
    a = aN; v = vN; t += dt;
    out.t.push(t); out.s.push(s); out.v.push(v); out.a.push(a);
  }
  out.T = t; out.D = s;
  return out;
}

function sample(p, t) {
  const dt = p.t[1] - p.t[0];
  const f = Math.max(0, Math.min(p.t.length - 1.0001, t / dt));
  const i = Math.floor(f), u = f - i;
  return { s: p.s[i] + (p.s[i + 1] - p.s[i]) * u, v: p.v[i] + (p.v[i + 1] - p.v[i]) * u, a: p.a[i] + (p.a[i + 1] - p.a[i]) * u };
}

// ---------------------------------------------------------------- car model (shared)
let SHARED = null;
function buildShared(ctx) {
  if (SHARED) return SHARED;
  const S = ctx.env.station;
  const T = ctx.T;
  const mats = {
    shell: new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughnessMap: T.stainless.roughnessMap, normalMap: T.stainless.normalMap, normalScale: new THREE.Vector2(0.25, 0.25), metalness: 1, roughness: 0.55, envMap: S, envMapIntensity: 1.5, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ color: 0x1b262c, transparent: true, opacity: 0.32, roughness: 0.04, metalness: 0, envMap: S, envMapIntensity: 1.6, depthWrite: false }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1c1e21, roughness: 0.7, metalness: 0.4, envMap: S }),
    interior: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05, envMap: S, emissive: 0x202020 }),
    strip: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf0f6ff, emissiveIntensity: 7 }),
    cab: new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.05, metalness: 0.2, envMap: S, envMapIntensity: 1.4 }),
  };
  const b = new Batcher();
  const doorX = TRAIN.doors;
  const doorHoles = doorX.map((d) => [d - 0.635, d + 0.635]);
  const windows = [[-8.35, 1.0], [-4.6, 2.2], [0, 2.2], [4.6, 2.2], [8.35, 1.0]];
  const winHoles = windows.map(([c, w]) => [c - w / 2, c + w / 2]);
  const x0 = -L / 2, x1 = L / 2;
  for (const s of [-1, 1]) {
    const zo = s * (W / 2), zi = s * (W / 2 - 0.05);
    const zA = Math.min(zo, zi), zB = Math.max(zo, zi);
    b.add('shell', box(x0, x1, 0.95, 1.13, zA, zB), { uv: 0.5 });
    for (const [a, c] of spanMinus(x0, x1, doorHoles)) {
      b.add('shell', box(a, c, 1.13, 1.95, zA, zB), { uv: 0.5 });
      b.add('shell', box(a, c, 2.85, 3.0, zA, zB), { uv: 0.5 });
      for (const [p, q] of spanMinus(a, c, winHoles)) b.add('shell', box(p, q, 1.95, 2.85, zA, zB), { uv: 0.5 });
    }
    // route stripe below the windows
    b.add('stripe', box(x0, x1, 1.82, 1.9, s > 0 ? zB : zA - 0.004, s > 0 ? zB + 0.004 : zA), { uv: 1 });
    for (const [c, w] of windows) {
      const g = new THREE.PlaneGeometry(w, 0.9); if (s < 0) g.rotateY(Math.PI); g.translate(c, 2.4, s * (W / 2 - 0.025));
      b.add('glass', g);
    }
  }
  // roof (elliptical arch shell)
  const roofShape = new THREE.Shape();
  const N = 18;
  for (let i = 0; i <= N; i++) { const f = Math.PI - (i / N) * Math.PI; const z = 1.525 * Math.cos(f), y = 3.0 + 0.66 * Math.sin(f); i ? roofShape.lineTo(z, y) : roofShape.moveTo(z, y); }
  for (let i = N; i >= 0; i--) { const f = Math.PI - (i / N) * Math.PI; roofShape.lineTo(1.475 * Math.cos(f), 2.97 + 0.61 * Math.sin(f)); }
  const roof = new THREE.ExtrudeGeometry(roofShape, { depth: L, bevelEnabled: false, curveSegments: 1 });
  roof.rotateY(Math.PI / 2); roof.translate(-L / 2, 0, 0);
  b.add('shell', roof, { uv: 0.5 });
  // end caps (profile slab), with gangway door window
  const prof = new THREE.Shape();
  prof.moveTo(-1.5, 0.95); prof.lineTo(-1.525, 1.15);
  for (let i = 0; i <= N; i++) { const f = Math.PI - (i / N) * Math.PI; prof.lineTo(1.525 * Math.cos(f), 3.0 + 0.66 * Math.sin(f)); }
  prof.lineTo(1.525, 1.15); prof.lineTo(1.5, 0.95); prof.closePath();
  for (const e of [-1, 1]) {
    const cap = new THREE.ExtrudeGeometry(prof, { depth: 0.05, bevelEnabled: false, curveSegments: 1 });
    cap.rotateY(Math.PI / 2); cap.translate(e > 0 ? L / 2 - 0.05 : -L / 2, 0, 0);
    b.add('shell', cap, { uv: 0.5 });
    const gw = new THREE.PlaneGeometry(0.62, 0.95); gw.rotateY(e * Math.PI / 2); gw.translate(e * (L / 2 + 0.002), 2.35, 0);
    b.add('cab', gw);
  }
  // underframe, trucks
  b.add('dark', box(-L / 2 + 4.2, L / 2 - 4.2, 0.5, 0.95, -1.2, 1.2), { uv: 1 });
  for (const tx of [-(L / 2 - 2.6), L / 2 - 2.6]) {
    for (const s of [-1, 1]) b.add('dark', box(tx - 1.45, tx + 1.45, 0.32, 0.62, s * 1.0 - 0.07, s * 1.0 + 0.07));
    b.add('dark', box(tx - 0.35, tx + 0.35, 0.55, 0.85, -1.05, 1.05));
    for (const ax of [-1.05, 1.05]) b.add('dark', box(tx + ax - 0.06, tx + ax + 0.06, R - 0.06, R + 0.06, -0.85, 0.85));
  }
  // interior: floor, benches, ceiling, stanchions, grab rails
  const seatC = 0x2f5ea3;
  b.add('interior', box(-L / 2 + 0.06, L / 2 - 0.06, 1.06, 1.13, -1.46, 1.46), { color: 0x4b4f55 });
  b.add('interior', box(-L / 2 + 0.06, L / 2 - 0.06, 2.92, 2.97, -1.3, 1.3), { color: 0xd8dadc });
  for (const s of [-1, 1]) {
    b.add('interior', box(-L / 2 + 0.06, L / 2 - 0.06, 1.13, 1.95, s * 1.47 - 0.01, s * 1.47 + 0.01), { color: 0xc4c7cb });
    for (const [a, c] of spanMinus(-L / 2 + 0.3, L / 2 - 0.3, doorHoles.map(([p, q]) => [p - 0.25, q + 0.25]))) {
      b.add('interior', box(a, c, 1.52, 1.58, s * 1.0, s * 1.46), { color: seatC });
      b.add('interior', box(a, c, 1.58, 2.02, s * 1.4, s * 1.46), { color: seatC });
      b.add('interior', box(a, c, 1.13, 1.52, s * 1.05, s * 1.1), { color: 0x6d7177 });
    }
    b.add('interior', box(-L / 2 + 0.5, L / 2 - 0.5, 2.5, 2.54, s * 0.95, s * 0.95 + 0.04), { color: 0xd9b23c });
  }
  for (const d of doorX) for (const s of [-1, 1]) {
    const p = new THREE.CylinderGeometry(0.02, 0.02, 1.8, 8); p.translate(d, 2.03, s * 0.45);
    b.add('interior', p, { color: 0xd9b23c });
  }
  for (const s of [-1, 1]) b.add('strip', box(-L / 2 + 0.5, L / 2 - 0.5, 2.88, 2.92, s * 0.55 - 0.08, s * 0.55 + 0.08));
  // bellows behind each car
  b.add('dark', box(-L / 2 - TRAIN.gap, -L / 2, 1.0, 3.25, -1.15, 1.15), { uv: 1 });
  mats.stripe = new THREE.MeshStandardMaterial({ color: 0x2f6fd0, roughness: 0.4, metalness: 0.3, envMap: S });
  const template = new THREE.Group();
  const meshes = b.build(mats, template, { default: { cast: false, receive: false } });
  if (meshes.glass) meshes.glass.renderOrder = 2;

  const dl = doorLeaf();
  mats.door = new THREE.MeshStandardMaterial({ map: dl.map, emissiveMap: dl.emissiveMap, emissive: 0xffffff, emissiveIntensity: 0.9, metalness: 0.85, roughness: 0.35, envMap: S });
  mats.wheel = new THREE.MeshStandardMaterial({ color: 0x55585c, metalness: 1, roughness: 0.38, envMap: S });
  const wheel = new THREE.CylinderGeometry(R, R, 0.13, 24);
  const flange = new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.025, 24); flange.translate(0, -0.06, 0);
  const hub = new THREE.CylinderGeometry(0.12, 0.12, 0.2, 10);
  const spoke = new THREE.BoxGeometry(0.05, 0.14, R * 1.6);
  const wheelG = mergeAll([wheel, flange, hub, spoke]);
  wheelG.rotateX(Math.PI / 2);
  // all five cars merged into one geometry per material (cars ride rigidly together)
  const merged = template.children.map((src) => {
    const list = [];
    for (let k = 0; k < TRAIN.nCars; k++) list.push(src.geometry.clone().translate(-(k * (L + TRAIN.gap) + L / 2), 0, 0));
    const g = mergeGeometries(list, false); g.computeBoundingSphere();
    return { geometry: g, material: src.material, renderOrder: src.renderOrder };
  });
  SHARED = { mats, merged, wheelG, doorG: new THREE.BoxGeometry(0.64, 1.87, 0.04), pool: beamPool() };
  return SHARED;
}

function mergeAll(list) {
  const gs = list.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; });
  const pos = [], nrm = [], uv = [];
  for (const g of gs) { pos.push(...g.attributes.position.array); nrm.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

// ---------------------------------------------------------------- train
export class Train {
  constructor(ctx, track, offset) {
    const sh = buildShared(ctx);
    this.ctx = ctx;
    this.track = track;
    this.dir = track === 'E' ? 1 : -1;
    this.z = track === 'E' ? ST.trackE : ST.trackW;
    this.side = this.dir;                         // platform side in world z
    this.name = track === 'E' ? 'Eastbound' : 'Westbound';
    this.group = new THREE.Group();
    this.group.rotation.y = this.dir > 0 ? 0 : Math.PI;
    this.group.position.set(0, ST.tor, this.z);
    ctx.under.add(this.group);

    for (const m of sh.merged) {
      const mesh = new THREE.Mesh(m.geometry, m.material);
      mesh.renderOrder = m.renderOrder; mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    // per-car nodes: riders and cab fittings attach here
    this.cars = [];
    for (let k = 0; k < TRAIN.nCars; k++) {
      const c = new THREE.Group();
      c.position.x = this.carX(k);
      this.group.add(c);
      this.cars.push(c);
    }
    // cab front on car 0 and tail markers on the last car
    const lead = this.cars[0], tail = this.cars[TRAIN.nCars - 1];
    const fx = L / 2 + 0.003;
    const addPlane = (car, w, h, y, z, mat, ex = 1) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.set(ex * (fx + 0.001), y, z); p.rotation.y = ex * Math.PI / 2; car.add(p); return p; };
    addPlane(lead, 0.85, 0.85, 2.38, -0.85, sh.mats.cab);
    addPlane(lead, 0.85, 0.85, 2.38, 0.85, sh.mats.cab);
    const dest = destSign(track === 'E' ? 'Harbor Terminal' : 'Northgate');
    addPlane(lead, 1.5, 0.19, 3.05, 0, new THREE.MeshStandardMaterial({ map: dest, emissiveMap: dest, emissive: 0xffffff, emissiveIntensity: 3 }));
    const head = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 40 });
    const red = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff1a10, emissiveIntensity: 18 });
    const amber = new THREE.MeshStandardMaterial({ color: 0x331a00, emissive: 0xffa21a, emissiveIntensity: 10 });
    for (const s of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), head); h.position.set(fx + 0.002, 1.42, s * 0.95); h.rotation.y = Math.PI / 2; lead.add(h);
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), amber); m.position.set(fx + 0.002, 3.25, s * 0.5); m.rotation.y = Math.PI / 2; lead.add(m);
      const t = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), red); t.position.set(-fx - 0.002, 1.42, s * 0.95); t.rotation.y = -Math.PI / 2; tail.add(t);
    }

    // doors (both sides, instanced) and wheels (instanced)
    this.doorMesh = new THREE.InstancedMesh(sh.doorG, sh.mats.door, TRAIN.nCars * 16);
    this.doorMesh.frustumCulled = false;
    this.group.add(this.doorMesh);
    this.wheelMesh = new THREE.InstancedMesh(sh.wheelG, sh.mats.wheel, TRAIN.nCars * 8);
    this.wheelMesh.frustumCulled = false;
    this.group.add(this.wheelMesh);

    // headlight pool on the trackbed ahead, and light spilling from the cars onto the platform
    const hp = new THREE.Mesh(new THREE.PlaneGeometry(22, 3.2).rotateX(-Math.PI / 2).translate(L / 2 + 11.5, 0.32, 0),
      new THREE.MeshBasicMaterial({ map: sh.pool, color: new THREE.Color(1, 0.95, 0.85).multiplyScalar(0.55), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    hp.renderOrder = 4;
    lead.add(hp);

    // profiles
    this.vIn = 13.4;
    this.sStop = TRAIN.len / 2;
    this.brake = brakeProfile(this.vIn, 1.2, 0.7);
    this.sStart = -62;
    this.sB = this.sStop - this.brake.D;
    this.acc = accelProfile(TRAIN.len + 45 - this.sStop + 8);
    this.dwell = 24;
    this.t1 = (this.sB - this.sStart) / this.vIn;
    this.t2 = this.t1 + this.brake.T;
    this.t3 = this.t2 + this.dwell;
    this.t4 = this.t3 + this.acc.T;
    this.period = 84;
    this.tc = offset;
    this.s = this.sStart; this.v = 0; this.a = 0; this.theta = 0;
    this.doorOpen = 0; this.phase = 'gone';
    this.events = [];
    this.riders = [];
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._sc = new THREE.Vector3(1, 1, 1);
    this.update(0, true);
  }
  carX(k) { return -(k * (L + TRAIN.gap) + L / 2); }
  // world x of a door centre on car k
  doorWorldX(k, d) { return this.group.position.x + this.dir * (this.carX(k) + TRAIN.doors[d]); }
  get frontX() { return this.dir * this.s; }
  emit(e) { this.events.push(e); }

  update(dt, init = false) {
    this.tc += dt;
    if (this.tc >= this.period) { this.tc -= this.period; this.emit('cycle'); }
    const t = this.tc;
    const prevPhase = this.phase;
    let s, v, a, phase;
    if (t < this.t1) { s = this.sStart + this.vIn * t; v = this.vIn; a = 0; phase = 'arriving'; }
    else if (t < this.t2) { const k = sample(this.brake, t - this.t1); s = this.sB + k.s; v = k.v; a = k.a; phase = 'braking'; }
    else if (t < this.t3) { s = this.sStop; v = 0; a = 0; phase = 'dwell'; }
    else if (t < this.t4) { const k = sample(this.acc, t - this.t3); s = this.sStop + k.s; v = k.v; a = k.a; phase = 'departing'; }
    else { s = this.sStart; v = 0; a = 0; phase = 'gone'; }
    if (!init && phase !== prevPhase) this.emit(phase);
    const ds = phase === 'gone' || prevPhase === 'gone' ? 0 : s - this.s;
    this.s = s; this.v = v; this.a = a; this.phase = phase;
    this.theta -= ds / R;

    // door timeline inside the dwell
    let open = 0;
    this.chime = false;
    if (phase === 'dwell') {
      const td = t - this.t2;
      const ease = (x) => x * x * (3 - 2 * x);
      if (td > 1.2 && td < 3.4) open = ease((td - 1.2) / 2.2);
      else if (td >= 3.4 && td < this.dwell - 6) open = 1;
      else if (td >= this.dwell - 6 && td < this.dwell - 3.2) open = 1 - ease((td - (this.dwell - 6)) / 2.8);
      if (!init && td - dt < this.dwell - 7.2 && td >= this.dwell - 7.2) this.emit('chime');
      if (!init && td - dt < 3.4 && td >= 3.4) this.emit('doorsOpen');
      if (!init && td - dt < this.dwell - 6 && td >= this.dwell - 6) this.emit('doorsClosing');
      this.timeToClose = this.dwell - 6 - td;
    } else this.timeToClose = 0;
    this.doorOpen = open;
    const sig = this.ctx.signals?.[this.track];
    if (sig) sig.set((phase === 'dwell' && t - this.t2 > this.dwell - 2.5) || (phase === 'departing' && this.frontX * this.dir < 46));

    const visible = phase !== 'gone';
    this.group.visible = visible;
    this.group.position.x = this.dir * s;

    // wheels
    let wi = 0;
    for (let k = 0; k < TRAIN.nCars; k++) {
      const cx = this.carX(k);
      for (const tx of [-(L / 2 - 2.6), L / 2 - 2.6]) for (const ax of [-1.05, 1.05]) for (const zs of [-0.75, 0.75]) {
        this._q.setFromAxisAngle(Z_AXIS, this.theta);
        this._p.set(cx + tx + ax, R, zs);
        this._m.compose(this._p, this._q, this._sc);
        this.wheelMesh.setMatrixAt(wi++, this._m);
      }
    }
    this.wheelMesh.instanceMatrix.needsUpdate = true;
    // doors: platform side is local +z
    let di = 0;
    const q0 = this._q.identity();
    for (let k = 0; k < TRAIN.nCars; k++) {
      const cx = this.carX(k);
      for (const dc of TRAIN.doors) for (const s2 of [-1, 1]) {
        const o = s2 > 0 ? open : 0;
        for (const lr of [-1, 1]) {
          this._p.set(cx + dc + lr * (0.32 + o * 0.6), TRAIN.floor + 0.935, s2 * (W / 2 - 0.075));
          this._m.compose(this._p, q0, this._sc);
          this.doorMesh.setMatrixAt(di++, this._m);
        }
      }
    }
    this.doorMesh.instanceMatrix.needsUpdate = true;

    // lights
    const fx = this.frontX;
  }
  takeEvents() { const e = this.events; this.events = []; return e; }
  get kmh() { return this.v * 3.6; }
}
