// Manhole steam. Each puff is a parcel of warm, moist air: buoyancy g'(t) = g0 e^(-t/tau)
// decays as it mixes with cold air, linear drag relaxes its velocity to the wind, it grows
// by entrainment (radius ~ sqrt(t)) and fades as it dilutes. Cars passing within a car
// length drag nearby parcels along in their wake and shove them aside.
import * as THREE from 'three';
import { LAMPS, MANHOLES } from '../config.js';
import { clipPlanes } from '../mats.js';

const MAX = 260;
const WIND = new THREE.Vector3(0.9, 0, 0.2);

function puffTexture() {
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(S, S), d = img.data;
  const n = (x, y) => Math.sin(x * 12.1 + Math.sin(y * 7.3)) * Math.sin(y * 9.7 + Math.sin(x * 5.1)) * 0.5 + 0.5;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S - 0.5, v = y / S - 0.5, r = Math.hypot(u, v) * 2;
    const a = Math.max(0, 1 - r) ** 1.8 * (0.65 + 0.35 * n(u * 3, v * 3));
    const i = (y * S + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = a * 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  return t;
}

export class Steam {
  constructor(ctx, traffic) {
    this.traffic = traffic;
    this.sources = MANHOLES.filter((m) => m.steam).map((m) => ({ x: m.x, z: m.z, acc: 0 }));
    // a classic orange-and-white steam chimney on the back lane vents too
    this.sources.push({ x: -36.5, z: 8.95, acc: 0, y: 2.2, rate: 7, chimney: true });
    this.p = [];
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.aPos = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aLight = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aRot = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aRot', this.aRot);
    g.setAttribute('aPos', this.aPos);
    g.setAttribute('aLight', this.aLight);
    g.instanceCount = 0;
    this.geo = g;
    const mat = new THREE.ShaderMaterial({
      uniforms: { tPuff: { value: puffTexture() } },
      vertexShader: /* glsl */`
        attribute vec4 aPos; attribute vec4 aLight; attribute float aRot; varying vec2 vUv; varying vec4 vL;
        #include <clipping_planes_pars_vertex>
        void main(){
          vUv = uv; vL = aLight;
          float c = cos(aRot * 6.283), s = sin(aRot * 6.283);
          vec2 q = mat2(c, -s, s, c) * position.xy * aPos.w;
          vec4 mvPosition = viewMatrix * vec4(aPos.xyz, 1.0);
          mvPosition.xy += q;
          gl_Position = projectionMatrix * mvPosition;
          #include <clipping_planes_vertex>
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D tPuff; varying vec2 vUv; varying vec4 vL;
        #include <clipping_planes_pars_fragment>
        void main(){
          #include <clipping_planes_fragment>
          float a = texture2D(tPuff, vUv).a * vL.a;
          if (a < 0.002) discard;
          gl_FragColor = vec4(vL.rgb * a, a);
        }`,
      transparent: true, depthWrite: false, clipping: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    mat.clippingPlanes = clipPlanes;
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
    ctx.fx.add(this.mesh);
    // striped chimney over the vent on the centre line
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
    const c2 = cv.getContext('2d');
    for (let k = 0; k < 8; k++) { c2.fillStyle = k % 2 ? '#e8e4dc' : '#e2581b'; c2.fillRect(0, k * 32, 64, 32); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.4, 2.2, 24, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, side: THREE.DoubleSide }));
    ch.position.set(-36.5, 1.1, 8.95); ch.castShadow = true; ch.receiveShadow = true;
    ctx.above.add(ch);
    this.lamps = LAMPS.map((l) => new THREE.Vector3(l.x, 7.8, l.z + (l.side === 'front' ? -2.15 : 2.15)));
    // pre-warm so the plumes exist on load
    for (let i = 0; i < 240; i++) this.update(1 / 30, true);
  }
  emit(s) {
    if (this.p.length >= MAX) return;
    const a = Math.random() * Math.PI * 2, r = Math.random() * 0.25;
    this.p.push({
      x: s.x + Math.cos(a) * r, y: (s.y ?? 0.05), z: s.z + Math.sin(a) * r,
      vx: (Math.random() - 0.5) * 0.3, vy: s.chimney ? 1.6 : 0.6 + Math.random() * 0.5, vz: (Math.random() - 0.5) * 0.3,
      t: 0, life: 5 + Math.random() * 3.5, g0: 1.4 + Math.random() * 0.6, r0: s.chimney ? 0.35 : 0.3, rot: Math.random(), spin: (Math.random() - 0.5) * 0.15,
      seed: Math.random() * 100,
    });
  }
  update(dt, warm = false, camPos = null) {
    for (const s of this.sources) {
      s.acc += dt * (s.rate ?? 9);
      while (s.acc > 1) { s.acc -= 1; this.emit(s); }
    }
    const tauB = 2.2, tauD = 1.4;
    const traffic = this.traffic;
    for (let i = this.p.length - 1; i >= 0; i--) {
      const q = this.p[i];
      q.t += dt;
      if (q.t > q.life) { this.p.splice(i, 1); continue; }
      const b = q.g0 * Math.exp(-q.t / tauB);
      // turbulent eddies: smooth pseudo-random velocity field
      const tx = Math.sin(q.seed + q.t * 1.3 + q.y * 0.9) * 0.35, tz = Math.cos(q.seed * 1.7 + q.t * 1.1 + q.x * 0.7) * 0.35;
      q.vx += ((WIND.x + tx - q.vx) / tauD) * dt;
      q.vz += ((WIND.z + tz - q.vz) / tauD) * dt;
      q.vy += (b - q.vy / tauD) * dt;
      if (!warm && traffic && q.y < 3.2) {
        traffic.forEachNear(q.x, q.z, 1.6, (v, cx) => {
          const vx = v.lane.dir * v.v;
          const dz = q.z - v.lane.z, side = Math.sign(dz) || 1;
          const along = Math.max(0, 1 - Math.abs(q.x - cx) / (v.len / 2 + 2));
          const k = along * Math.max(0, 1 - Math.abs(dz) / 2.4);
          q.vx += (vx * 0.75 - q.vx) * Math.min(1, 3 * k * dt);
          q.vz += side * Math.abs(v.v) * 0.25 * k * dt;
          q.vy += Math.abs(v.v) * 0.05 * k * dt;
        });
      }
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      q.rot += q.spin * dt;
      if (q.x > 40.5 || q.x < -40.5) { this.p.splice(i, 1); continue; }
    }
    if (warm) return;
    // back-to-front for premultiplied "over" blending
    if (camPos) this.sort(camPos);
    const n = this.p.length;
    const P = this.aPos.array, Lt = this.aLight.array;
    for (let i = 0; i < n; i++) {
      const q = this.p[i];
      const u = q.t / q.life;
      const r = q.r0 + 0.75 * Math.sqrt(q.t);
      // lit by nearby lamps (inverse-square, soft) plus ambient city glow
      let lr = 0.03, lg = 0.034, lb = 0.042;
      for (const L of this.lamps) {
        const dx = q.x - L.x, dy = q.y - L.y, dz = q.z - L.z;
        const e = 7.0 / (1 + (dx * dx + dy * dy + dz * dz) * 0.35);
        lr += e * 0.16; lg += e * 0.125; lb += e * 0.085;
      }
      const a = 0.4 * Math.min(1, q.t * 2.5) * (1 - u) * (1 - u) * (0.3 / r + 0.3);
      P[i * 4] = q.x; P[i * 4 + 1] = q.y; P[i * 4 + 2] = q.z; P[i * 4 + 3] = r * 2;
      Lt[i * 4] = lr; Lt[i * 4 + 1] = lg; Lt[i * 4 + 2] = lb; Lt[i * 4 + 3] = a;
      this.aRot.array[i] = q.rot;
    }
    this.geo.instanceCount = n;
    this.aPos.needsUpdate = true; this.aLight.needsUpdate = true; this.aRot.needsUpdate = true;
  }
  sort(camPos) {
    this.p.sort((a, b) => ((b.x - camPos.x) ** 2 + (b.y - camPos.y) ** 2 + (b.z - camPos.z) ** 2) - ((a.x - camPos.x) ** 2 + (a.y - camPos.y) ** 2 + (a.z - camPos.z) ** 2));
  }
}
