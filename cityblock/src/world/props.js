// Street furniture: lamp posts (real spot lights + rain-lit beams), traffic and pedestrian
// signals, street trees with holiday lights, subway entrances, hydrant, mailbox, kiosk.
import * as THREE from 'three';
import { Batcher, box, cylinderBetween } from '../util/geo.js';
import { LAMPS, TREES, STAIRS, XWALK } from '../config.js';
import { pedGlyph, dynamicCanvas, entranceSign, poster, barsAlpha } from '../util/signs.js';
import { rng } from '../util/rand.js';
import { shared } from '../shaders/wet.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildProps(ctx) {
  const { M, above } = ctx;
  const b = new Batcher();
  M.pole = M.pole || new THREE.MeshStandardMaterial({ color: 0x2a2e31, metalness: 0.65, roughness: 0.42 });
  M.bark = M.bark || new THREE.MeshStandardMaterial({ color: 0x2b231d, roughness: 0.95, map: ctx.T.grime.map });
  M.lampLens = M.lampLens || new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd2a0, emissiveIntensity: 60 });
  M.globe = M.globe || new THREE.MeshStandardMaterial({ color: 0x1b6b3c, emissive: 0x2fe07a, emissiveIntensity: 7, roughness: 0.2 });
  M.signalBox = M.signalBox || new THREE.MeshStandardMaterial({ color: 0x18191a, roughness: 0.6, metalness: 0.3 });
  M.hydrant = M.hydrant || new THREE.MeshStandardMaterial({ color: 0x9e2318, roughness: 0.5, metalness: 0.2 });
  M.mailbox = M.mailbox || new THREE.MeshStandardMaterial({ color: 0x1c3f7a, roughness: 0.45, metalness: 0.3 });
  M.treeGrate = M.treeGrate || new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.7, roughness: 0.5, alphaMap: barsAlpha(16, 0.45, 3), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  M.pitSoil = M.pitSoil || new THREE.MeshStandardMaterial({ color: 0x17110c, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });

  const lamps = [];
  const beamMat = beamMaterial();
  for (const L of LAMPS) {
    const s = L.side === 'front' ? -1 : 1, x = L.x, z = L.z;
    b.add('pole', cylinderBetween(V(x, 0.15, z), V(x, 1.0, z), 0.17, 0.14, 14));
    b.add('pole', cylinderBetween(V(x, 0.15, z), V(x, 7.5, z), 0.11, 0.075, 12));
    const p0 = V(x, 7.35, z), p1 = V(x, 7.85, z + s * 0.5), p2 = V(x, 8.0, z + s * 1.9);
    b.add('pole', cylinderBetween(p0, p1, 0.065, 0.06, 8));
    b.add('pole', cylinderBetween(p1, p2, 0.06, 0.05, 8));
    b.add('pole', box(x - 0.17, x + 0.17, 7.86, 8.04, z + s * 1.75, z + s * 2.55));
    b.add('lampLens', box(x - 0.13, x + 0.13, 7.84, 7.86, z + s * 1.82, z + s * 2.48));
    const sp = new THREE.SpotLight(0xffc98f, 2000, 12, 0.98, 0.75, 2);
    sp.position.set(x, 7.8, z + s * 2.15);
    sp.target.position.set(x, 0, z + s * 3.3);
    sp.shadow.mapSize.set(1024, 1024); sp.shadow.camera.near = 0.5; sp.shadow.camera.far = 14; sp.shadow.bias = -0.0004; sp.shadow.normalBias = 0.02;
    ctx.scene.add(sp, sp.target);
    lamps.push(sp);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4.0, 7.6, 40, 1, true), beamMat);
    cone.position.set(x, 7.8 - 3.8, z + s * 2.15);
    cone.renderOrder = 5;
    ctx.fx.add(cone);
  }
  ctx.lamps = lamps;

  // --- trees with holiday lights
  const lightPts = [];
  TREES.forEach((t, i) => {
    tree(b, t.x, t.z, 900 + i * 13, lightPts);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), M.treeGrate); g.rotation.x = -Math.PI / 2; g.position.set(t.x, 0.156, t.z); above.add(g);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25), M.pitSoil); s.rotation.x = -Math.PI / 2; s.position.set(t.x, 0.153, t.z); above.add(s);
  });
  ctx.fairy = fairyLights(lightPts);
  above.add(ctx.fairy);

  // --- subway entrances
  entrance(b, ctx, STAIRS.front);
  entrance(b, ctx, STAIRS.back);

  // --- signals
  ctx.signalVis = signals(b, ctx);

  // --- small furniture
  const hx = -3.2, hz = 16.6;
  b.add('hydrant', cylinderBetween(V(hx, 0.15, hz), V(hx, 0.75, hz), 0.12, 0.11, 14));
  b.add('hydrant', new THREE.SphereGeometry(0.12, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(hx, 0.75, hz));
  b.add('hydrant', cylinderBetween(V(hx - 0.2, 0.55, hz), V(hx + 0.2, 0.55, hz), 0.05, 0.05, 8));
  b.add('mailbox', box(12.2, 12.75, 0.45, 1.25, 16.45, 16.95));
  b.add('mailbox', cylinderBetween(V(12.2, 1.25, 16.7), V(12.75, 1.25, 16.7), 0.25, 0.25, 16));
  for (const [x, z] of [[12.25, 16.5], [12.7, 16.5], [12.25, 16.9], [12.7, 16.9]]) b.add('pole', box(x - 0.025, x + 0.025, 0.15, 0.45, z - 0.025, z + 0.025));
  for (const [x, z] of [[1.0, 16.65], [7.4, 1.35], [-21.5, 1.35]]) b.add('metalGreen', cylinderBetween(V(x, 0.15, z), V(x, 0.95, z), 0.26, 0.3, 14, true));
  // benches
  for (const [x, z] of [[22.5, 17.1], [-26.5, 0.9]]) {
    b.add('woodBench', box(x - 0.9, x + 0.9, 0.58, 0.62, z - 0.2, z + 0.2), { uv: 1 });
    b.add('woodBench', box(x - 0.9, x + 0.9, 0.7, 1.0, z - 0.22, z - 0.18), { uv: 1 });
    for (const dx of [-0.75, 0.75]) b.add('pole', box(x + dx - 0.03, x + dx + 0.03, 0.15, 0.6, z - 0.2, z + 0.2));
  }
  // info kiosk with lit screens
  const kx = 27.5, kz = 16.85;
  b.add('pole', box(kx - 0.6, kx + 0.6, 0.15, 2.9, kz - 0.14, kz + 0.14));
  const scr = poster(1);
  const sm = new THREE.MeshStandardMaterial({ map: scr, emissiveMap: scr, emissive: 0xffffff, emissiveIntensity: 1.8, roughness: 0.15 });
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.5), sm); p.position.set(kx, 1.75, kz + s * 0.145); if (s < 0) p.rotation.y = Math.PI; above.add(p); }

  b.build(M, above, { default: { cast: true, receive: true }, lampLens: { cast: false } });
}

function beamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(1.0, 0.78, 0.55) }, uInt: { value: 0.05 }, uRain: shared.uRain },
    vertexShader: `varying float vH; varying vec3 vN; varying vec3 vV;
      void main(){ vH = clamp((position.y + 3.8) / 7.6, 0.0, 1.0); vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uInt, uRain; varying float vH; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(abs(dot(vN, vV)), 2.2); float a = f * pow(vH, 1.4) * uInt * (0.35 + 0.65 * uRain);
        gl_FragColor = vec4(uColor, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}

function tree(b, x, z, seed, lights) {
  const r = rng(seed);
  const grow = (p, dir, len, rad, depth) => {
    const end = p.clone().addScaledVector(dir, len);
    b.add('bark', cylinderBetween(p, end, rad, rad * 0.7, depth < 2 ? 8 : 5));
    if (depth >= 2) for (let k = 0; k < len * 9; k++) lights.push(p.clone().lerp(end, r()).add(V((r() - 0.5) * 0.12, (r() - 0.5) * 0.12, (r() - 0.5) * 0.12)));
    if (depth >= 5) return;
    const n = depth === 0 ? 3 : 2 + (r() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const axis = V(r() - 0.5, 0, r() - 0.5).normalize();
      const nd = dir.clone().applyAxisAngle(axis, 0.35 + r() * 0.5);
      nd.y = Math.max(nd.y, 0.15); nd.normalize();
      nd.applyAxisAngle(V(0, 1, 0), (i / n) * Math.PI * 2 + r());
      grow(end, nd.normalize(), len * (0.68 + r() * 0.12), rad * 0.66, depth + 1);
    }
  };
  grow(V(x, 0.15, z), V(0.02, 1, 0.01).normalize(), 2.7, 0.15, 0);
}

function fairyLights(pts) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(pts.length * 3), ph = new Float32Array(pts.length);
  pts.forEach((p, i) => { pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; ph[i] = Math.random() * 100; });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: shared.uTime, uScale: { value: 600 } },
    vertexShader: `attribute float aPh; uniform float uTime, uScale; varying float vB;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vB = 0.65 + 0.35 * sin(uTime * (0.8 + fract(aPh) * 1.5) + aPh);
        gl_PointSize = max(1.2, 0.05 * uScale / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vB; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard;
        float a = 1.0 - smoothstep(0.0, 0.5, r); gl_FragColor = vec4(vec3(1.0, 0.72, 0.38) * 2.6 * vB * a, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  return p;
}

function entrance(b, ctx, S) {
  const d = S.dir, x0 = Math.min(S.xTop, S.openEnd), x1 = Math.max(S.xTop, S.openEnd);
  const y0 = 0.15;
  const rail = (a, c) => {
    const len = a.distanceTo(c), n = Math.max(1, Math.round(len / 1.2));
    for (let k = 0; k <= n; k++) { const p = a.clone().lerp(c, k / n); b.add('metalGreen', box(p.x - 0.03, p.x + 0.03, y0, y0 + 1.05, p.z - 0.03, p.z + 0.03)); }
    b.add('metalGreen', cylinderBetween(V(a.x, y0 + 1.05, a.z), V(c.x, y0 + 1.05, c.z), 0.035, 0.035, 8));
    b.add('metalGreen', cylinderBetween(V(a.x, y0 + 0.55, a.z), V(c.x, y0 + 0.55, c.z), 0.02, 0.02, 6));
  };
  const zs = d > 0 ? [S.z0] : [S.z0, S.z1];
  if (d > 0) zs.push(S.z1 - 0.03);
  for (const z of zs) rail(V(x0, 0, z), V(x1, 0, z));
  const xe = d > 0 ? S.openEnd : S.openEnd;
  rail(V(xe, 0, S.z0), V(xe, 0, S.z1 - (d > 0 ? 0.03 : 0)));
  // globe lamps at the entrance end
  for (const z of [S.z0, S.z1 - 0.03]) {
    b.add('metalGreen', cylinderBetween(V(S.xTop, y0, z), V(S.xTop, 2.35, z), 0.05, 0.04, 10));
    b.add('globe', new THREE.SphereGeometry(0.17, 20, 14).translate(S.xTop, 2.5, z));
    b.add('metalGreen', new THREE.CylinderGeometry(0.06, 0.09, 0.12, 12).translate(S.xTop, 2.7, z));
  }
  const t = entranceSign();
  const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.5 });
  const zc = (S.z0 + S.z1) / 2;
  for (const s of [1, -1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), m);
    p.position.set(S.xTop + s * 0.01, 2.2, zc); p.rotation.y = s * Math.PI / 2;
    ctx.above.add(p);
  }
  b.add('metalGreen', box(S.xTop - 0.008, S.xTop + 0.008, 1.97, 2.43, zc - 0.88, zc + 0.88));
  b.add('metalGreen', box(S.xTop - 0.02, S.xTop + 0.02, 2.43, 2.47, S.z0, S.z1 - 0.03));
}

function signals(b, ctx) {
  const { M } = ctx;
  const mk = (c, i) => new THREE.MeshStandardMaterial({ color: 0x0a0a0a, emissive: c, emissiveIntensity: i, roughness: 0.3 });
  const lamp = { R: mk(0xff2614, 0), Y: mk(0xffa000, 0), G: mk(0x19ffb0, 0) };
  const hand = pedGlyph('hand'), walk = pedGlyph('walk');
  const handM = new THREE.MeshStandardMaterial({ map: hand, emissiveMap: hand, emissive: 0xffffff, emissiveIntensity: 0, color: 0x222222 });
  const walkM = new THREE.MeshStandardMaterial({ map: walk, emissiveMap: walk, emissive: 0xffffff, emissiveIntensity: 0, color: 0x222222 });
  const cd = dynamicCanvas(128, 128);
  const cdM = new THREE.MeshStandardMaterial({ map: cd.tex, emissiveMap: cd.tex, emissive: 0xffffff, emissiveIntensity: 3, color: 0x111111 });

  // vehicle head: box with three lenses facing +x (rotated by caller)
  const head = (x, y, z, ry) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.95, 0.34), M.signalBox);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.2, 0.56), M.signalBox); plate.position.x = -0.16;
    g.add(body, plate);
    [['R', 0.3], ['Y', 0], ['G', -0.3]].forEach(([k, dy]) => {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), lamp[k]); l.rotation.y = Math.PI / 2; l.position.set(0.152, dy, 0);
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 16, 1, true, -Math.PI / 2, Math.PI), M.signalBox);
      visor.rotation.z = Math.PI / 2; visor.position.set(0.23, dy + 0.02, 0);
      g.add(l, visor);
    });
    g.position.set(x, y, z); g.rotation.y = ry; ctx.above.add(g);
  };
  const pedHead = (x, y, z, ry) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.22), M.signalBox));
    const a = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), handM); a.position.set(-0.15, 0, 0.112);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), walkM); w.position.set(-0.15, 0, 0.113); w.visible = false;
    const c = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), cdM); c.position.set(0.16, 0, 0.112);
    g.add(a, w, c); g.position.set(x, y, z); g.rotation.y = ry; ctx.above.add(g);
    return { a, w };
  };
  // eastbound approach: pole on the front sidewalk, mast arm over the lanes, heads face -x
  const ex = XWALK.stopE - 0.4, ez = 16.6;
  b.add('pole', cylinderBetween(V(ex, 0.15, ez), V(ex, 6.4, ez), 0.14, 0.1, 12));
  b.add('pole', cylinderBetween(V(ex, 6.0, ez), V(ex, 6.15, 10.2), 0.09, 0.05, 10));
  head(ex - 0.05, 5.45, 12.4, Math.PI); head(ex - 0.05, 5.45, 14.6, Math.PI); head(ex - 0.18, 3.4, ez, Math.PI);
  // westbound approach: pole on the back sidewalk, heads face +x
  const wx = XWALK.stopW + 0.4, wz = 1.4;
  b.add('pole', cylinderBetween(V(wx, 0.15, wz), V(wx, 6.4, wz), 0.14, 0.1, 12));
  b.add('pole', cylinderBetween(V(wx, 6.0, wz), V(wx, 6.15, 7.8), 0.09, 0.05, 10));
  head(wx + 0.05, 5.45, 5.6, 0); head(wx + 0.05, 5.45, 3.4, 0); head(wx + 0.18, 3.4, wz, 0);
  // pedestrian heads across the crosswalk
  const peds = [pedHead(XWALK.x0 - 0.6, 2.9, 16.5, Math.PI), pedHead(XWALK.x1 + 0.6, 2.9, 1.5, 0)];
  b.add('pole', cylinderBetween(V(XWALK.x0 - 0.6, 0.15, 16.62), V(XWALK.x0 - 0.6, 3.1, 16.62), 0.06, 0.05, 8));
  b.add('pole', cylinderBetween(V(XWALK.x1 + 0.6, 0.15, 1.38), V(XWALK.x1 + 0.6, 3.1, 1.38), 0.06, 0.05, 8));

  let lastCD = -1, flashOn = true;
  return {
    update(sig, time) {
      lamp.R.emissiveIntensity = sig.car === 'R' ? 28 : 0;
      lamp.Y.emissiveIntensity = sig.car === 'Y' ? 28 : 0;
      lamp.G.emissiveIntensity = sig.car === 'G' ? 26 : 0;
      const walking = sig.ped === 'WALK';
      flashOn = sig.ped !== 'FLASH' || (time % 1.0) < 0.55;
      handM.emissiveIntensity = !walking && flashOn ? 5 : 0;
      walkM.emissiveIntensity = walking ? 6 : 0;
      for (const p of peds) { p.a.visible = !walking; p.w.visible = walking; }
      const n = sig.ped === 'FLASH' ? Math.ceil(sig.pedLeft) : 0;
      if (n !== lastCD) {
        lastCD = n;
        const c = cd.ctx; c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128);
        if (n > 0) { c.fillStyle = '#ff8a2a'; c.font = '700 92px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), 64, 68); }
        cd.update();
      }
    },
  };
}
