// Rain: GPU-animated streaks. Each drop falls at the terminal velocity for its diameter
// (Gunn & Kinzer: ~5.5 m/s at 1.5 mm to ~8.8 m/s at 4 mm) plus a horizontal wind drift.
// Streak length is the distance travelled during a 1/30 s exposure. Drops are lit by the
// street lamps they pass under. Splashes are short-lived crowns on the street surfaces.
import * as THREE from 'three';
import { shared } from '../shaders/wet.js';
import { LAMPS } from '../config.js';

const TOP = 52;
const WIND = new THREE.Vector2(1.1, 0.25);

function floorAt(x, z) {
  if (z > -6) return z > 2 && z < 16 ? 0 : 0.15;
  if (x > -22.5 && x < -11.5 && z > -22 && z < -9.5) return 44;
  if (x < -26) return 19.6;
  if (x < -8) return 31.4;
  if (x < 4) return 15.8;
  if (x < 22) return 30.4;
  return 23;
}

function lampUniform() {
  return LAMPS.map((l) => new THREE.Vector3(l.x, 7.8, l.z + (l.side === 'front' ? -2.15 : 2.15)));
}

export function makeRain(count = 16000) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 2 * 3), seed = new Float32Array(count * 2 * 4), end = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    // bias drops towards the street, where they're seen against lights
    const street = Math.random() < 0.72;
    const x = -40 + Math.random() * 80;
    const z = street ? -6 + Math.random() * 28 : -26 + Math.random() * 20;
    const f = floorAt(x, z);
    const d = 1.5 + Math.pow(Math.random(), 1.6) * 2.5;           // drop diameter, mm
    const vt = 5.5 + (d - 1.5) * (3.3 / 2.5);                       // terminal velocity, m/s
    const phase = Math.random(), shade = Math.random();             // shared by both ends of the streak
    for (let k = 0; k < 2; k++) {
      const j = i * 2 + k;
      pos[j * 3] = x; pos[j * 3 + 1] = f; pos[j * 3 + 2] = z;
      seed[j * 4] = phase; seed[j * 4 + 1] = vt; seed[j * 4 + 2] = d; seed[j * 4 + 3] = shade;
      end[j] = k;
    }
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: shared.uTime, uRain: shared.uRain, uWind: { value: WIND }, uLamps: { value: lampUniform() } },
    vertexShader: /* glsl */`
      attribute vec4 aSeed; attribute float aEnd;
      uniform float uTime, uRain; uniform vec2 uWind; uniform vec3 uLamps[${LAMPS.length}];
      varying float vA; varying vec3 vC;
      void main(){
        float floorY = position.y, H = ${TOP.toFixed(1)} - floorY;
        float vt = aSeed.y;
        float fall = mod(aSeed.x * H + uTime * vt, H);
        float y = ${TOP.toFixed(1)} - fall;
        float tFall = fall / vt;
        vec2 xz = position.xz + uWind * tFall;
        xz.x = mod(xz.x + 40.0, 80.0) - 40.0;
        float len = vt / 20.0;   // streak length = fall speed x ~1/20 s persistence of vision
        vec3 vel = normalize(vec3(uWind.x, -vt, uWind.y));
        vec3 p = vec3(xz.x, y, xz.y) - vel * len * aEnd;
        vec3 light = vec3(0.03, 0.034, 0.042);
        for (int i = 0; i < ${LAMPS.length}; i++) {
          vec3 d = p - uLamps[i];
          float r2 = dot(d.xz, d.xz);
          float cone = (1.0 - smoothstep(-1.0, 0.0, d.y)) * exp(-r2 / (1.2 + 0.25 * max(-d.y, 0.0)));
          light += vec3(1.0, 0.78, 0.52) * (cone * 3.6 + 0.5 * exp(-dot(d, d) * 0.3));
        }
        vC = light;
        // fade out with height so the rain volume has no visible top against the sky
        vA = (0.3 + 0.14 * aSeed.w) * mix(1.0, 0.2, aEnd) * step(0.5, uRain) * (1.0 - smoothstep(18.0, 46.0, p.y));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */`varying float vA; varying vec3 vC; void main(){ gl_FragColor = vec4(vC * vA, vA); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const lines = new THREE.LineSegments(g, mat);
  lines.frustumCulled = false;
  lines.renderOrder = 6;
  return lines;
}

export function makeSplashes(count = 3500) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), seed = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const z = -6 + Math.random() * 28;
    pos[i * 3] = -40 + Math.random() * 80; pos[i * 3 + 1] = z > 2 && z < 16 ? 0.02 : 0.17; pos[i * 3 + 2] = z;
    seed[i * 2] = Math.random(); seed[i * 2 + 1] = 0.7 + Math.random() * 0.8;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 2));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: shared.uTime, uRain: shared.uRain, uScale: { value: 600 }, uLamps: { value: lampUniform() } },
    vertexShader: /* glsl */`
      attribute vec2 aSeed; uniform float uTime, uRain, uScale; uniform vec3 uLamps[${LAMPS.length}];
      varying float vA; varying vec3 vC;
      void main(){
        float cyc = uTime * aSeed.y + aSeed.x * 17.0;
        float k = floor(cyc), life = fract(cyc);
        // re-scatter the splash every cycle
        vec3 p = position + vec3(fract(sin(k * 12.9898 + aSeed.x * 78.2) * 43758.5) - 0.5, 0.0, fract(sin(k * 39.346 + aSeed.x * 11.1) * 23421.6) - 0.5) * 2.0;
        p.x = clamp(p.x, -39.9, 39.9); p.z = clamp(p.z, -5.9, 21.9);
        p.y += 0.05 * life;
        vec3 light = vec3(0.03, 0.035, 0.045);
        for (int i = 0; i < ${LAMPS.length}; i++) { vec3 d = p - uLamps[i]; light += vec3(1.0, 0.78, 0.52) * 1.8 * exp(-dot(d.xz, d.xz) / 7.0); }
        vC = light;
        float on = step(life, 0.16);
        vA = on * (1.0 - life / 0.16) * step(0.5, uRain) * 0.8;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_PointSize = on * (0.05 + 0.12 * life / 0.16) * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`varying float vA; varying vec3 vC;
      void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; float ring = smoothstep(0.55, 0.85, r) * (1.0 - smoothstep(0.85, 1.0, r));
        float a = ring * vA; if (a < 0.003) discard; gl_FragColor = vec4(vC * a, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 6;
  return pts;
}
