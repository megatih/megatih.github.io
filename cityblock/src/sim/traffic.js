// Street traffic. Car following uses the Intelligent Driver Model (Treiber et al.):
//   a = a0 [1 - (v/v0)^4 - (s*/s)^2],  s* = s0 + vT + v dv / (2 sqrt(a0 b))
// Vehicles treat a red (or a yellow they can comfortably stop for, <= 3.4 m/s^2) as a
// stationary leader at the stop line. Integration is ballistic with fixed sub-steps.
// Wheels spin at v/r; body pitch is a damped second-order response to longitudinal accel.
// Rendering: one InstancedMesh per vehicle type and part (paint colour per instance).
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { LANES, XWALK } from '../config.js';
import { clipped } from '../mats.js';
import { rand, pick, chance } from '../util/rand.js';
import { beamPool, destSign, busSide } from '../util/signs.js';

const SPAWN_S = -60, DESPAWN_S = 62;
const CAP = 16, BUS_CAP = 4;

const TYPES = {
  sedan: { len: 4.8, w: 1.84, wr: 0.33, axles: [-1.42, 1.42], yb: 0.17,
    top: [[2.38, 0.42], [2.42, 0.6], [2.3, 0.74], [1.9, 0.82], [1.2, 0.9], [-1.4, 0.95], [-2.05, 0.93], [-2.36, 0.84], [-2.42, 0.62], [-2.4, 0.42]],
    cab: [[1.22, 0.88], [0.35, 1.4], [-0.95, 1.42], [-1.75, 0.93]] },
  hatch: { len: 4.25, w: 1.8, wr: 0.32, axles: [-1.3, 1.3], yb: 0.17,
    top: [[2.1, 0.42], [2.14, 0.62], [2.0, 0.78], [1.05, 0.93], [-1.85, 0.98], [-2.08, 0.9], [-2.13, 0.6], [-2.12, 0.42]],
    cab: [[1.08, 0.91], [0.28, 1.45], [-1.55, 1.46], [-2.02, 0.99]] },
  suv: { len: 4.85, w: 1.96, wr: 0.37, axles: [-1.45, 1.45], yb: 0.24,
    top: [[2.4, 0.5], [2.44, 0.82], [2.32, 0.98], [1.4, 1.1], [-2.25, 1.14], [-2.42, 1.02], [-2.45, 0.52]],
    cab: [[1.38, 1.08], [0.62, 1.72], [-2.05, 1.76], [-2.32, 1.15]] },
  van: { len: 5.3, w: 2.0, wr: 0.36, axles: [-1.75, 1.75], yb: 0.23,
    top: [[2.63, 0.46], [2.67, 0.86], [2.56, 1.05], [1.95, 1.16], [1.35, 1.98], [1.1, 2.1], [-2.6, 2.12], [-2.66, 2.0], [-2.66, 0.48]],
    cab: [[1.92, 1.13], [1.36, 1.9], [0.9, 1.9], [0.9, 1.13]] },
  bus: { len: 12.2, w: 2.55, wr: 0.5, axles: [-2.7, 3.6], yb: 0.3, bus: true },
};
const PAINT = [0xe8e8e6, 0xe8e8e6, 0x101114, 0x101114, 0x15171a, 0x6a6e73, 0x6a6e73, 0xb5b8bc, 0x1d2f52, 0x7e1212, 0x1f3b30, 0x5a4a3a, 0x3c4a5a];

// ---------------------------------------------------------------- geometry
function profile(t) {
  const s = new THREE.Shape();
  const rA = t.wr + 0.06;
  s.moveTo(-t.len / 2 + 0.08, t.yb);
  for (const ax of [...t.axles].sort((a, b) => a - b)) {
    s.lineTo(ax - rA, t.yb);
    s.absarc(ax, t.wr, rA, Math.PI, 0, true);
    s.lineTo(ax + rA, t.yb);
  }
  s.lineTo(t.len / 2 - 0.08, t.yb);
  for (const [x, y] of t.top) s.lineTo(x, y);
  s.closePath();
  return s;
}
function extrude(shape, width, bevel, curve = 8) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.01, width - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: curve, steps: 1 });
  g.translate(0, 0, -(width - 2 * bevel) / 2);
  return g;
}
// plan-view corner rounding and cabin tumblehome, then crease-aware smooth normals
function sculpt(g, t, belt, roof) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ux = Math.abs(x) / (t.len / 2);
    let k = 1 - 0.09 * Math.pow(ux, 5);
    if (y > belt) k *= 1 - 0.13 * Math.min(1, (y - belt) / Math.max(0.1, roof - belt));
    p.setZ(i, z * k);
  }
  g.deleteAttribute('uv');
  return toCreasedNormals(g, 0.55);
}
function plain(list) {
  const pos = [], nrm = [];
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.push(...g.attributes.position.array); nrm.push(...g.attributes.normal.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.computeBoundingSphere();
  return out;
}
const bx = (sx, sy, sz, x, y, z) => new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);

function carGeometry(kind) {
  const t = TYPES[kind];
  const W = t.w;
  const belt = t.top[2][1] + 0.02, roof = t.cab[1][1];
  const body = [sculpt(extrude(profile(t), W, 0.07), t, belt, roof)];
  const cab = new THREE.Shape(); t.cab.forEach(([x, y], i) => (i ? cab.lineTo(x, y) : cab.moveTo(x, y))); cab.closePath();
  const glass = [sculpt(extrude(cab, kind === 'van' ? W + 0.012 : W - 0.16, 0.05, 2), t, belt, roof)];
  const [c0, c1, c2] = t.cab;
  // roof skin and B-pillar over the glasshouse, door mirrors
  const roofS = new THREE.Shape();
  roofS.moveTo(c1[0] - 0.05, c1[1] - 0.05); roofS.lineTo(c1[0] - 0.03, c1[1] + 0.015); roofS.lineTo(c2[0] + 0.03, c2[1] + 0.015); roofS.lineTo(c2[0] + 0.05, c2[1] - 0.05); roofS.closePath();
  body.push(sculpt(extrude(roofS, W - 0.12, 0.03, 2), t, belt, roof));
  const bxp = (c1[0] + c2[0]) / 2 - 0.2;
  body.push(sculpt(bx(0.11, c1[1] - c0[1] + 0.04, W - 0.13, bxp, (c0[1] + c1[1]) / 2, 0).toNonIndexed(), t, belt, roof));
  for (const s of [-1, 1]) body.push(bx(0.16, 0.1, 0.16, c0[0] - 0.12, c0[1] + 0.06, s * (W / 2 + 0.03)));
  const front = t.top[0][0], rear = t.top[t.top.length - 1][0];
  const hy = t.top[1][1] - 0.04;
  const trim = [bx(t.len - 0.9, 0.1, W - 0.25, 0, t.yb + 0.02, 0), bx(0.06, 0.15, W * 0.5, front + 0.02, hy - 0.13, 0), bx(0.14, 0.16, W - 0.08, rear - 0.01, t.yb + 0.12, 0), bx(0.14, 0.12, W - 0.08, front - 0.01, t.yb + 0.1, 0), bx(0.02, 0.15, 0.34, rear - 0.07, t.yb + 0.3, 0)];
  const head = [], tail = [];
  for (const s of [-1, 1]) {
    head.push(bx(0.06, 0.09, 0.36, front, hy, s * (W / 2 - 0.3)));
    tail.push(bx(0.05, 0.1, 0.42, rear, t.top[t.top.length - 2][1] - 0.06, s * (W / 2 - 0.27)));
  }
  return { body: plain(body), glass: plain(glass), trim: plain(trim), head: plain(head), tail: plain(tail), sign: kind === 'sedan' ? plain([bx(0.78, 0.24, 0.26, (c1[0] + c2[0]) / 2, c1[1] + 0.13, 0)]) : null };
}

function busGeometry() {
  const t = TYPES.bus, L = t.len, W = t.w;
  const s = new THREE.Shape();
  const rA = t.wr + 0.08;
  s.moveTo(-L / 2 + 0.1, t.yb);
  for (const ax of [...t.axles].sort((a, b) => a - b)) { s.lineTo(ax - rA, t.yb); s.absarc(ax, t.wr, rA, Math.PI, 0, true); s.lineTo(ax + rA, t.yb); }
  s.lineTo(L / 2 - 0.1, t.yb); s.lineTo(L / 2, 0.6); s.lineTo(L / 2, 2.9); s.quadraticCurveTo(L / 2, 3.12, L / 2 - 0.25, 3.12); s.lineTo(-L / 2 + 0.2, 3.12); s.quadraticCurveTo(-L / 2, 3.12, -L / 2, 2.9); s.lineTo(-L / 2, 0.6); s.closePath();
  const body = extrude(s, W, 0.08);
  const uv = body.attributes.uv, pos = body.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + L / 2) / L, pos.getY(i) / 3.12);
  const glass = plain([bx(L - 1.0, 1.05, W + 0.012, -0.2, 1.95, 0), bx(0.04, 1.6, W - 0.2, L / 2 + 0.004, 1.95, 0)]);
  const head = [], tail = [];
  for (const s2 of [-1, 1]) { head.push(bx(0.05, 0.14, 0.3, L / 2 + 0.01, 0.75, s2 * 0.95)); tail.push(bx(0.05, 0.5, 0.16, -L / 2 - 0.01, 1.0, s2 * 1.1)); }
  const sign = new THREE.PlaneGeometry(1.8, 0.24).rotateY(Math.PI / 2).translate(L / 2 + 0.03, 2.86, 0);
  return { body, glass, head: plain(head), tail: plain(tail), sign };
}

function wheelGeometry() {
  // tyre from a lathe profile (rounded sidewalls), rim with ten spokes; radius 0.33
  const r = 0.33, w = 0.215;
  const pts = [new THREE.Vector2(r * 0.66, -w / 2)];
  for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI; pts.push(new THREE.Vector2(r - 0.05 + 0.05 * Math.cos(a), (w / 2) * Math.sin(a))); }
  pts.push(new THREE.Vector2(r * 0.66, w / 2));
  const tyre = new THREE.LatheGeometry(pts, 26).rotateX(Math.PI / 2);
  const rim = [new THREE.CylinderGeometry(r * 0.66, r * 0.66, w * 0.86, 20, 1, true).rotateX(Math.PI / 2)];
  const disc = new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.01, 20).rotateX(Math.PI / 2);
  rim.push(disc.clone().translate(0, 0, w * 0.28), disc.clone().translate(0, 0, -w * 0.28));
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) rim.push(new THREE.BoxGeometry(r * 1.22, 0.045, 0.03).translate(0, 0, s * w * 0.33).rotateZ((k * Math.PI) / 5));
  rim.push(new THREE.CylinderGeometry(0.05, 0.05, w * 0.9, 10).rotateX(Math.PI / 2));
  return { tyre: plain([tyre]), rim: plain(rim) };
}

// ---------------------------------------------------------------- simulation
class Vehicle {
  constructor(kind, lane, s, v) {
    this.kind = kind; this.lane = lane; this.s = s; this.v = v; this.a = 0;
    this.set = kind === 'taxi' ? 'sedan' : kind;
    const t = TYPES[this.set];
    this.len = t.len; this.wr = t.wr; this.t = t;
    this.color = new THREE.Color(kind === 'taxi' ? 0xf2b200 : pick(PAINT));
    this.p = kind === 'bus' ? { v0: 11, T: 1.6, a: 0.9, b: 1.5, s0: 2.5 }
      : { v0: rand(11.5, 14), T: rand(1.0, 1.6), a: rand(1.2, 2.0), b: rand(1.8, 2.6), s0: rand(1.8, 2.4) };
    this.pitch = 0; this.pitchV = 0; this.theta = 0; this.decide = null; this.braking = false;
  }
  get x() { return this.lane.dir * (this.s - this.len / 2); }
}

function idm(v, gap, dv, p) {
  const sStar = p.s0 + Math.max(0, v * p.T + (v * dv) / (2 * Math.sqrt(p.a * p.b)));
  return p.a * (1 - Math.pow(v / p.v0, 4) - Math.pow(sStar / Math.max(gap, 0.05), 2));
}

export class Traffic {
  constructor(ctx, signal) {
    this.ctx = ctx; this.signal = signal;
    this.vehicles = [];
    this.lanes = LANES.map((l) => ({ ...l, stopS: l.dir > 0 ? XWALK.stopE : -XWALK.stopW, next: rand(1, 6) }));
    this.group = new THREE.Group();
    this.group.name = 'traffic';
    ctx.dyn.add(this.group);
    this.buildMeshes();
    this.lastCar = 'G';
    this.cycleId = 0;
    // start with traffic already flowing
    for (const lane of this.lanes) {
      let s = 56;
      while (s > SPAWN_S + 10) { this.spawn(lane, s, rand(8, 12)); s -= rand(13, 30); }
    }
  }
  buildMeshes() {
    const paint = clipped(new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.45, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04 }));
    const glass = clipped(new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.02, metalness: 0, envMapIntensity: 2.5 }));
    const trim = clipped(new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.5, metalness: 0.4 }));
    const head = clipped(new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.97, 0.92).multiplyScalar(30) }));
    const tail = clipped(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const taxi = clipped(new THREE.MeshStandardMaterial({ color: 0xfff4c8, emissive: 0xffe9a8, emissiveIntensity: 4 }));
    const busPaint = clipped(new THREE.MeshPhysicalMaterial({ map: busSide(), roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 }));
    const busGlass = clipped(new THREE.MeshStandardMaterial({ color: 0x0b0e12, roughness: 0.06, metalness: 0.1, emissive: 0xd6e2ff, emissiveIntensity: 0.55 }));
    const busSign = clipped(new THREE.MeshBasicMaterial({ map: destSign('42  Linden Av', 512, 64, '#ffb43a'), color: new THREE.Color(3, 3, 3) }));
    const mk = (geo, mat, cast = true, cap = CAP) => {
      const m = new THREE.InstancedMesh(geo, mat, cap);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 0; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = true;
      this.group.add(m);
      return m;
    };
    const col = (m) => { m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); return m; };
    this.sets = {};
    for (const kind of ['sedan', 'hatch', 'suv', 'van']) {
      const g = carGeometry(kind);
      this.sets[kind] = { body: col(mk(g.body, paint)), glass: mk(g.glass, glass), trim: mk(g.trim, trim), head: mk(g.head, head, false), tail: col(mk(g.tail, tail, false)), sign: g.sign ? mk(g.sign, taxi, false) : null };
    }
    const bg = busGeometry();
    this.sets.bus = { body: mk(bg.body, busPaint, true, BUS_CAP), glass: mk(bg.glass, busGlass, false, BUS_CAP), head: mk(bg.head, head, false, BUS_CAP), tail: col(mk(bg.tail, tail, false, BUS_CAP)), sign: mk(bg.sign, busSign, false, BUS_CAP) };
    const wg = wheelGeometry();
    const NW = (CAP * 4 + BUS_CAP) * 4;
    this.tyres = mk(wg.tyre, clipped(new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.85 })), true, NW);
    this.rims = mk(wg.rim, clipped(new THREE.MeshStandardMaterial({ color: 0x9a9ea3, roughness: 0.3, metalness: 1 })), false, NW);
    // light thrown on the wet road: soft, dim pools (on wet asphalt most of a headlight's
    // light is reflected forward, so the diffuse pool is faint)
    const pool = beamPool();
    const hp = new THREE.PlaneGeometry(10, 4.2).rotateX(-Math.PI / 2).translate(5.4, 0.025, 0);
    const tp = new THREE.PlaneGeometry(3.0, 2.2).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(-1.5, 0.025, 0);
    const pm = (c) => clipped(new THREE.MeshBasicMaterial({ map: pool, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.headPools = mk(hp, pm(new THREE.Color(1.0, 0.92, 0.8).multiplyScalar(0.16)), false, CAP * 5);
    this.tailPools = col(mk(tp, pm(new THREE.Color(1, 1, 1)), false, CAP * 5));
    this.headPools.renderOrder = this.tailPools.renderOrder = 4;
    this._m = new THREE.Matrix4(); this._b = new THREE.Matrix4(); this._w = new THREE.Matrix4(); this._t = new THREE.Matrix4(); this._f = new THREE.Matrix4().makeRotationY(Math.PI);
    this._z = new THREE.Matrix4().makeScale(0, 0, 0);
    this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1); this._c = new THREE.Color();
  }
  pickKind(lane) {
    if (lane.curb && chance(0.12)) return 'bus';
    const r = Math.random();
    return r < 0.34 ? 'sedan' : r < 0.54 ? 'taxi' : r < 0.78 ? 'suv' : r < 0.91 ? 'hatch' : 'van';
  }
  spawn(lane, s, v) {
    let kind = this.pickKind(lane);
    if (kind === 'bus' && this.vehicles.filter((x) => x.kind === 'bus').length >= BUS_CAP - 1) kind = 'sedan';
    const veh = new Vehicle(kind, lane, s, v);
    this.vehicles.push(veh);
    return veh;
  }
  update(dt) {
    const sig = this.signal;
    if (sig.car === 'Y' && this.lastCar !== 'Y') this.cycleId++;
    this.lastCar = sig.car;
    const steps = Math.max(1, Math.ceil(dt / (1 / 60)));
    const h = dt / steps;
    for (let it = 0; it < steps; it++) {
      for (const lane of this.lanes) {
        const list = this.vehicles.filter((v) => v.lane === lane).sort((a, b) => b.s - a.s);
        for (let i = 0; i < list.length; i++) {
          const me = list[i], lead = list[i - 1];
          let acc = lead ? idm(me.v, lead.s - lead.len - me.s, me.v - lead.v, me.p) : idm(me.v, 1e4, 0, me.p);
          const toStop = lane.stopS - me.s;
          if (toStop > -0.5) {
            let stop = sig.car === 'R';
            if (sig.car === 'Y') {
              if (me.decide?.id !== this.cycleId) {
                const need = (me.v * me.v) / (2 * Math.max(toStop, 0.01));
                me.decide = { id: this.cycleId, stop: toStop > 0.5 && need <= 3.4 };
              }
              stop = me.decide.stop;
            }
            if (stop && toStop > -0.2) acc = Math.min(acc, idm(me.v, Math.max(toStop, 0.01), me.v, me.p));
          }
          me.a = Math.max(-9, Math.min(me.p.a, acc));
        }
      }
      for (const me of this.vehicles) {
        // ballistic update; if the car would stop inside the step, stop exactly where v = 0
        let ds;
        if (me.v + me.a * h < 0) { ds = me.a < 0 ? -(me.v * me.v) / (2 * me.a) : 0; me.v = 0; }
        else { ds = me.v * h + 0.5 * me.a * h * h; me.v += me.a * h; }
        me.s += ds;
        // suspension pitch: theta'' = wn^2 (k a - theta) - 2 zeta wn theta'   (~1.3 Hz, zeta 0.35)
        const wn = 2 * Math.PI * 1.3, zeta = 0.35, k = 0.0045;
        me.pitchV += (wn * wn * (k * me.a - me.pitch) - 2 * zeta * wn * me.pitchV) * h;
        me.pitch += me.pitchV * h;
        me.theta += ds / me.wr;
      }
      for (const lane of this.lanes) {
        lane.next -= h;
        if (lane.next <= 0) {
          const last = this.vehicles.filter((v) => v.lane === lane).reduce((m, v) => (v.s < m.s ? v : m), { s: 1e9, v: 12, len: 0 });
          if (last.s - last.len > SPAWN_S + 8) {
            this.spawn(lane, SPAWN_S, last.s < 1e8 ? Math.min(12, last.v + 1) : 12);
            lane.next = 1.5 - Math.log(1 - Math.random()) * 4.5;
          } else lane.next = 0.5;
        }
      }
    }
    for (let i = this.vehicles.length - 1; i >= 0; i--) if (this.vehicles[i].s - this.vehicles[i].len > DESPAWN_S) this.vehicles.splice(i, 1);
    for (const me of this.vehicles) me.braking = me.a < -0.4 || me.v < 0.05;
  }
  writeInstances() {
    const S = this.sets;
    const n = { sedan: 0, hatch: 0, suv: 0, van: 0, bus: 0 };
    let nw = 0, np = 0;
    const R = this._m, B = this._b, W = this._w, T = this._t, q = this._q, e = this._e, p = this._p, sc = this._s;
    for (const v of this.vehicles) {
      const x = v.x;
      if (Math.abs(x) > 40.05 + v.len) continue;
      const set = S[v.set];
      const k = n[v.set];
      if (k >= (v.set === 'bus' ? BUS_CAP : CAP)) continue;
      n[v.set]++;
      const ry = v.lane.dir > 0 ? 0 : Math.PI;
      R.makeRotationY(ry).setPosition(x, 0, v.lane.z);
      // body pitched about a pivot near the centre of mass
      e.set(0, ry, v.pitch, 'YXZ'); q.setFromEuler(e);
      B.compose(p.set(x, 0.55, v.lane.z), q, sc.set(1, 1, 1)).multiply(T.makeTranslation(0, -0.55, 0));
      set.body.setMatrixAt(k, B); if (set.body.instanceColor) set.body.setColorAt(k, v.color);
      set.glass.setMatrixAt(k, B);
      if (set.trim) set.trim.setMatrixAt(k, B);
      set.head.setMatrixAt(k, B);
      set.tail.setMatrixAt(k, B);
      set.tail.setColorAt(k, this._c.setRGB(1, 0.04, 0.02).multiplyScalar(v.braking ? 30 : 6));
      if (set.sign) set.sign.setMatrixAt(k, v.kind === 'bus' || v.kind === 'taxi' ? B : this._z);
      // wheels: root * T(axle) * Rz(-theta) * S(r / 0.33)   (mirrored on the left side)
      const t = v.t, ws = t.wr / 0.33;
      for (const ax of t.axles) for (const s of [-1, 1]) {
        W.makeRotationZ(-v.theta).scale(sc.set(ws, ws, 1)).setPosition(ax, t.wr, s * (t.w / 2 - 0.17));
        T.multiplyMatrices(R, W);
        if (s < 0) T.multiply(this._f);
        this.tyres.setMatrixAt(nw, T); this.rims.setMatrixAt(nw, T); nw++;
      }
      // light pools on the road
      T.multiplyMatrices(R, W.makeTranslation(t.len / 2, 0, 0));
      this.headPools.setMatrixAt(np, T);
      T.multiplyMatrices(R, W.makeTranslation(-t.len / 2, 0, 0));
      this.tailPools.setMatrixAt(np, T);
      this.tailPools.setColorAt(np, this._c.setRGB(1, 0.06, 0.03).multiplyScalar(v.braking ? 0.5 : 0.16));
      np++;
    }
    for (const k in S) for (const part of Object.values(S[k])) {
      if (!part) continue;
      part.count = n[k]; part.instanceMatrix.needsUpdate = true;
      if (part.instanceColor) part.instanceColor.needsUpdate = true;
    }
    for (const im of [this.tyres, this.rims]) { im.count = nw; im.instanceMatrix.needsUpdate = true; }
    for (const im of [this.headPools, this.tailPools]) { im.count = np; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  }
  // world-space positions/velocities for steam interaction
  forEachNear(x, z, r, fn) {
    for (const v of this.vehicles) {
      const cx = v.x;
      if (Math.abs(cx - x) < r + v.len / 2 && Math.abs(v.lane.z - z) < r) fn(v, cx);
    }
  }
}
