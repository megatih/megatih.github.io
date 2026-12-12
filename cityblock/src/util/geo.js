// Geometry helpers: world-space UVs, box splitting, static batching.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function box(x0, x1, y0, y1, z0, z1) {
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

// planar projection by dominant normal axis; u follows the viewer's right on every face
export function worldUV(g, su = 1, sv = su, vMode = null) {
  const pos = g.attributes.position, nrm = g.attributes.normal;
  let uv = g.attributes.uv;
  if (!uv) { uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2); g.setAttribute('uv', uv); }
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = nrm.getX(i), ny = nrm.getY(i), nz = nrm.getZ(i);
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    let u, v;
    if (ay >= ax && ay >= az) { u = x; v = ny > 0 ? -z : z; }
    else if (ax >= az) { u = nx > 0 ? -z : z; v = y; }
    else { u = nz > 0 ? x : -x; v = y; }
    if (vMode && !(ay >= ax && ay >= az)) v = vMode(y);
    uv.setXY(i, u * su, v * sv);
  }
  uv.needsUpdate = true;
  return g;
}

// split a BoxGeometry's faces into buckets. order: px nx py ny pz nz
export function splitBox(g) {
  const ng = g.index ? g.toNonIndexed() : g;
  const out = {};
  const names = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];
  for (let f = 0; f < 6; f++) {
    const sub = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) {
      const a = ng.attributes[name];
      sub.setAttribute(name, new THREE.BufferAttribute(a.array.slice(f * 6 * a.itemSize, (f + 1) * 6 * a.itemSize), a.itemSize));
    }
    out[names[f]] = sub;
  }
  return out;
}

// rectangles covering [x0,x1]x[z0,z1] minus holes [{x0,x1,z0,z1}]
export function rectMinusHoles(x0, x1, z0, z1, holes) {
  const xs = new Set([x0, x1]);
  for (const h of holes) { if (h.x0 > x0 && h.x0 < x1) xs.add(h.x0); if (h.x1 > x0 && h.x1 < x1) xs.add(h.x1); }
  const xa = [...xs].sort((a, b) => a - b);
  const out = [];
  for (let k = 0; k < xa.length - 1; k++) {
    const a = xa[k], b = xa[k + 1];
    const hz = holes.filter((h) => h.x0 < b - 1e-6 && h.x1 > a + 1e-6).map((h) => [Math.max(z0, h.z0), Math.min(z1, h.z1)]).filter(([p, q]) => q > p).sort((p, q) => p[0] - q[0]);
    let cur = z0;
    for (const [p, q] of hz) { if (p > cur + 1e-6) out.push([a, b, cur, p]); cur = Math.max(cur, q); }
    if (z1 > cur + 1e-6) out.push([a, b, cur, z1]);
  }
  return out;
}

// 1D interval subtraction
export function spanMinus(a, b, holes) {
  const hs = holes.map(([p, q]) => [Math.max(a, p), Math.min(b, q)]).filter(([p, q]) => q > p).sort((p, q) => p[0] - q[0]);
  const out = []; let cur = a;
  for (const [p, q] of hs) { if (p > cur) out.push([cur, p]); cur = Math.max(cur, q); }
  if (b > cur) out.push([cur, b]);
  return out;
}

export function cylinderBetween(a, b, r0, r1 = r0, seg = 10, open = false) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, open);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  g.applyQuaternion(q);
  g.translate(a.x, a.y, a.z);
  return g;
}

export function colorize(g, color) {
  const c = new THREE.Color(color);
  const n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

// Collects world-space geometry per material key, merges into one mesh each.
export class Batcher {
  constructor() { this.lists = new Map(); }
  add(key, geom, opts = {}) {
    let g = geom.index ? geom.toNonIndexed() : geom;
    if (opts.uv) worldUV(g, opts.uv, opts.uvV ?? opts.uv, opts.vMode);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (opts.color !== undefined) colorize(g, opts.color);
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name);
    g.morphAttributes = {};
    g.clearGroups();
    if (!this.lists.has(key)) this.lists.set(key, []);
    this.lists.get(key).push(g);
    return this;
  }
  // add a box; faces map: { top, bottom, side, all } -> material keys
  addBox(keys, x0, x1, y0, y1, z0, z1, opts = {}) {
    if (typeof keys === 'string') return this.add(keys, box(x0, x1, y0, y1, z0, z1), opts);
    const parts = splitBox(box(x0, x1, y0, y1, z0, z1));
    for (const [f, g] of Object.entries(parts)) {
      const k = f === 'py' ? (keys.top ?? keys.side) : f === 'ny' ? (keys.bottom ?? keys.side) : keys.side;
      if (k) this.add(k, g, (f === 'py' ? keys.topOpts : null) || opts);
    }
    return this;
  }
  build(materials, parent, flags = {}) {
    const meshes = {};
    for (const [key, list] of this.lists) {
      const hasColor = list.some((g) => g.attributes.color);
      if (hasColor) for (const g of list) if (!g.attributes.color) colorize(g, 0xffffff);
      const merged = mergeGeometries(list, false);
      if (!merged) { console.warn('merge failed', key); continue; }
      merged.computeBoundingSphere();
      const mat = materials[key];
      if (!mat) { console.warn('no material', key); continue; }
      const m = new THREE.Mesh(merged, mat);
      const f = flags[key] || flags.default || {};
      m.castShadow = f.cast ?? true;
      m.receiveShadow = f.receive ?? true;
      m.name = key;
      parent.add(m);
      meshes[key] = m;
    }
    this.lists.clear();
    return meshes;
  }
}
