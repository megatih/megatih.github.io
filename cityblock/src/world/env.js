// Night environment: image-based lighting for the street (city glow, moon) and the station
// (fluorescent strips), the dark studio background, and sky lights.
import * as THREE from 'three';
import { canvas } from '../util/tex.js';
import { rng } from '../util/rand.js';

export const MOON_DIR = new THREE.Vector3(-0.42, 0.66, 0.62).normalize();

export function buildEnvironments(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);

  // --- city night sky
  const s = new THREE.Scene();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(100, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vP; void main(){
        float h = vP.y;
        vec3 zen = vec3(0.004, 0.006, 0.016), hor = vec3(0.06, 0.04, 0.035);
        vec3 col = mix(hor, zen, smoothstep(-0.02, 0.55, h));
        if (h < 0.0) col = mix(vec3(0.03, 0.025, 0.02), vec3(0.008), (1.0 - smoothstep(-0.4, 0.0, h)));
        gl_FragColor = vec4(col, 1.0); }`,
    }),
  );
  s.add(sky);
  const r = rng(3);
  const win = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), 900);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  for (let k = 0; k < 900; k++) {
    const a = r() * Math.PI * 2, y = 1 + r() * r() * 30, rad = 70 + r() * 20;
    p.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a - Math.PI / 2);
    sc.set(0.8 + r() * 2.2, 0.9 + r() * 1.2, 1);
    m4.compose(p, q, sc);
    win.setMatrixAt(k, m4);
    const warm = r() < 0.72;
    c.setRGB(warm ? 1.0 : 0.7, warm ? 0.72 : 0.82, warm ? 0.45 : 1.0).multiplyScalar(0.5 + r() * 1.3);
    win.setColorAt(k, c);
  }
  s.add(win);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.85, 0.9, 1.0).multiplyScalar(12) }));
  moon.position.copy(MOON_DIR).multiplyScalar(90);
  s.add(moon);
  const city = pmrem.fromScene(s, 0.015, 0.1, 300).texture;

  // --- station: tiled box with rows of fluorescent strips
  const s2 = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(26, 6, 80), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.055, 0.055), side: THREE.BackSide }));
  room.position.y = 1;
  s2.add(room);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 80), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.02, 0.02, 0.02) }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.9; s2.add(floor);
  const strip = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.05, 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1.02, 1.06).multiplyScalar(9) }), 4 * 33);
  let n = 0;
  for (const x of [-7, -2.5, 2.5, 7]) for (let k = 0; k < 33; k++) { m4.makeTranslation(x, 3.8, -38 + k * 2.4); strip.setMatrixAt(n++, m4); }
  s2.add(strip);
  for (let k = 0; k < 8; k++) {
    const ad = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.95, 0.7).multiplyScalar(0.8) }));
    ad.position.set(k % 2 ? 12.9 : -12.9, 0.5, -30 + k * 8); ad.rotation.y = k % 2 ? -Math.PI / 2 : Math.PI / 2; s2.add(ad);
  }
  const station = pmrem.fromScene(s2, 0.0, 0.1, 100).texture;

  pmrem.dispose();
  return { city, station };
}

export function backgroundTexture() {
  const S = 1024, cv = canvas(S, S), ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(S * 0.5, S * 0.42, 0, S * 0.5, S * 0.5, S * 0.75);
  g.addColorStop(0, '#151d2b');
  g.addColorStop(0.45, '#0a0e16');
  g.addColorStop(1, '#020304');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  // fine noise to avoid banding
  const im = ctx.getImageData(0, 0, S, S), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 3; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function addSkyLights(scene) {
  const moon = new THREE.DirectionalLight(0xa6b8ff, 0.55);
  moon.position.copy(MOON_DIR).multiplyScalar(120);
  moon.target.position.set(0, 0, 0);
  moon.castShadow = true;
  moon.shadow.mapSize.set(4096, 4096);
  const sc = moon.shadow.camera;
  sc.left = -66; sc.right = 66; sc.top = 66; sc.bottom = -66; sc.near = 40; sc.far = 240;
  moon.shadow.bias = -0.0003;
  moon.shadow.normalBias = 0.035;
  scene.add(moon, moon.target);

  const hemi = new THREE.HemisphereLight(0x2a3650, 0x0b0907, 0.12);
  scene.add(hemi);

  // faint presentation fill so the cut faces read on the dark background
  const fill = new THREE.DirectionalLight(0x8a96b0, 0.3);
  fill.position.set(70, 18, 60);
  scene.add(fill);
  return { moon, hemi, fill };
}
