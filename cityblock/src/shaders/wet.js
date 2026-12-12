// Wet-surface injection for MeshStandardMaterial: darkening, glossy puddles with rain ripples,
// and a planar reflection (rendered by fx/reflection.js) mixed in with Schlick Fresnel.
import * as THREE from 'three';

export const shared = {
  tRefl: { value: null },
  uReflMatrix: { value: new THREE.Matrix4() },
  uReflOn: { value: 1 },
  uTime: { value: 0 },
  uRain: { value: 1 },
};

const PARS = /* glsl */`
varying vec3 vWPos;
varying vec4 vReflCoord;
uniform sampler2D tRefl;
uniform float uReflOn, uTime, uRain, uReflStrength, uWet;
#ifdef USE_PUDDLES
uniform sampler2D uPuddle;
uniform vec2 uRoadO, uRoadS;
#endif
float wh12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 rainRipples(vec2 p, float t) {
  vec2 g = vec2(0.0);
  for (int L = 0; L < 2; L++) {
    vec2 q = p * (L == 0 ? 2.2 : 3.4) + float(L) * 13.7;
    vec2 cell = floor(q);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 c = cell + vec2(float(i), float(j));
      float h = wh12(c + float(L) * 7.1);
      vec2 ctr = c + 0.5 + 0.7 * (vec2(wh12(c + 3.7), wh12(c + 9.1)) - 0.5);
      float ph = fract(t * (0.8 + 0.5 * h) + h);
      vec2 d = q - ctr; float dist = length(d);
      float x = dist - ph * 1.1;
      float env = (1.0 - ph) * (1.0 - ph) * exp(-x * x * 80.0);
      g += (d / max(dist, 1e-3)) * cos(x * 40.0) * env;
    }
  }
  return g;
}
`;

export function makeWet(mat, { puddleTex = null, origin = [0, 0], size = [1, 1], strength = 1, wet = 1, ripples = false } = {}) {
  const puddles = !!puddleTex;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      tRefl: shared.tRefl, uReflMatrix: shared.uReflMatrix, uReflOn: shared.uReflOn, uTime: shared.uTime, uRain: shared.uRain,
      uReflStrength: { value: strength }, uWet: { value: wet },
      uPuddle: { value: puddleTex }, uRoadO: { value: new THREE.Vector2(...origin) }, uRoadS: { value: new THREE.Vector2(...size) },
    });
    const defs = (puddles ? '#define USE_PUDDLES\n' : '') + (ripples ? '#define USE_RIPPLES\n' : '');
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec4 vReflCoord;\nuniform mat4 uReflMatrix;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 wp_ = modelMatrix * vec4(transformed, 1.0); vWPos = wp_.xyz; vReflCoord = uReflMatrix * wp_; }');
    sh.fragmentShader = defs + sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float puddle = 0.0;
        #ifdef USE_PUDDLES
          vec4 pm = texture2D(uPuddle, (vWPos.xz - uRoadO) / uRoadS);
          puddle = smoothstep(0.56, 0.66, pm.r) * uWet;
          diffuseColor.rgb *= mix(1.0, 0.8, pm.g);
        #endif
        diffuseColor.rgb *= mix(1.0, 0.6, uWet) * mix(1.0, 0.7, puddle);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.55, uWet);
        roughnessFactor = mix(roughnessFactor, 0.05, puddle);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #ifdef USE_PUDDLES
        if (puddle > 0.001) {
          vec3 flatN = nonPerturbedNormal;
          #ifdef USE_RIPPLES
          if (uRain > 0.01) {
            vec2 rg = rainRipples(vWPos.xz, uTime) * 0.09 * uRain;
            vec3 wn = normalize(vec3(-rg.x, 1.0, -rg.y));
            flatN = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
          }
          #endif
          normal = normalize(mix(normal, flatN, puddle));
        }
        #endif`)
      .replace('#include <opaque_fragment>', `
        if (uReflOn > 0.5) {
          vec3 nW = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          vec2 ruv = vReflCoord.xy / vReflCoord.w + nW.xz * 0.045;
          float lod = mix(4.5, 0.0, puddle);
          vec3 refl = textureLod(tRefl, ruv, lod).rgb;
          float NdV = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
          float F = 0.02 + 0.98 * pow(1.0 - NdV, 5.0);
          outgoingLight += refl * F * mix(0.45 * uWet, 1.0, puddle) * uReflStrength;
        }
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'wet' + (puddles ? 'P' : '') + (ripples ? 'R' : '');
  return mat;
}
