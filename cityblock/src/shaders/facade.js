// Building facade material: textured wall plus procedurally placed windows whose glass shows
// "interior-mapped" rooms (ray traced room boxes with furniture, curtains, lamps, TV flicker).
// Styles: 0 residential, 1 office curtain wall, 2 shopfront.
import * as THREE from 'three';
import { shared } from './wet.js';

const PARS = /* glsl */`
varying vec3 vWPos;
varying vec3 vWNorm;
uniform sampler2D uWallMap, uWallNrm, uWallRgh;
uniform float uWallScale, uDepth, uSeed, uLit, uTime, uInt, uRecess;
uniform vec4 uBounds, uFaces, uWin;
uniform vec2 uCell, uYR;
uniform vec3 uFrameC, uSillC, uShopC;
float fh(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

float mullion(vec2 q, vec2 wmin, vec2 wmax) {
#if FACADE_STYLE == 0
  float mid = (wmin.y + wmax.y) * 0.5 + 0.08;
  float m = step(abs(q.y - mid), 0.03);
  if (wmax.x - wmin.x > 1.3) m = max(m, step(abs(q.x - (wmin.x + wmax.x) * 0.5), 0.03));
  return m;
#elif FACADE_STYLE == 1
  float m = step(abs(q.y - (wmin.y + 0.95)), 0.035);
  return m;
#else
  float w = wmax.x - wmin.x; float n = max(1.0, floor(w / 1.7 + 0.5));
  float fx = fract((q.x - wmin.x) / w * n);
  float m = step(min(fx, 1.0 - fx) * w / n, 0.035);
  m = max(m, step(abs(q.y - (wmax.y - 0.55)), 0.035));
  return m;
#endif
}

vec3 room(vec3 p, vec3 rd, vec2 cid, vec2 wmin, vec2 wmax) {
  float W = uCell.x, H = uCell.y, D = uDepth;
  float h1 = fh(cid + uSeed), h2 = fh(cid * 1.37 + uSeed + 3.1), h3 = fh(cid * 2.11 + uSeed + 7.7), h4 = fh(cid * 0.71 + uSeed + 11.3);
#if FACADE_STYLE == 1
  float hz = fh(vec2(floor(cid.x / 5.0), cid.y) + uSeed * 1.3);
  bool lit = hz < uLit;
#elif FACADE_STYLE == 2
  bool lit = true;
#else
  bool lit = h1 < uLit;
#endif
  vec3 inv = 1.0 / rd;
  float tx = rd.x > 0.0 ? (W - p.x) * inv.x : -p.x * inv.x;
  float ty = rd.y > 0.0 ? (H - p.y) * inv.y : -p.y * inv.y;
  float tz = (D - p.z) * inv.z;
  float t = min(tx, min(ty, tz));
  int face = t == tz ? 0 : (t == tx ? 1 : (rd.y > 0.0 ? 3 : 2));
  vec3 q = p + rd * t;
  vec3 nrm = face == 0 ? vec3(0.0, 0.0, -1.0) : face == 1 ? vec3(-sign(rd.x), 0.0, 0.0) : face == 2 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, -1.0, 0.0);

  vec3 wallC = mix(vec3(0.6, 0.53, 0.43), vec3(0.76, 0.73, 0.67), h3);
  if (h4 > 0.72) wallC = vec3(0.42, 0.5, 0.53);
  if (h4 < 0.14) wallC = vec3(0.62, 0.42, 0.31);
  vec3 floorC = mix(vec3(0.24, 0.14, 0.08), vec3(0.34, 0.3, 0.26), h2);
  vec3 ceilC = vec3(0.82, 0.8, 0.76);
  vec3 lampC = mix(vec3(1.0, 0.64, 0.36), vec3(1.0, 0.8, 0.6), h2);
  if (h3 > 0.86) lampC = vec3(0.78, 0.88, 1.0);
  float glow = 0.0;

#if FACADE_STYLE == 1
  wallC = vec3(0.7, 0.71, 0.72); floorC = vec3(0.2, 0.22, 0.25); lampC = vec3(0.86, 0.93, 1.0);
#elif FACADE_STYLE == 2
  wallC = vec3(0.62, 0.6, 0.57); floorC = mix(vec3(0.3), vec3(0.17), step(0.5, fract(floor(q.x * 1.6) * 0.5 + floor(q.z * 1.6) * 0.5)));
  lampC = uShopC;
#endif

  vec3 col = face == 0 ? wallC : face == 1 ? wallC * 0.88 : face == 2 ? floorC : ceilC;

#if FACADE_STYLE == 0
  // furniture silhouette (sofa / dresser) parallel to the back wall
  float zf = D * (0.45 + 0.3 * h2);
  float tf = (zf - p.z) * inv.z;
  if (tf > 0.0 && tf < t) {
    vec3 pf = p + rd * tf;
    float fx0 = W * (0.05 + 0.35 * h3), fx1 = fx0 + W * (0.35 + 0.25 * h1), fhgt = 0.45 + 0.55 * h4;
    if (pf.x > fx0 && pf.x < fx1 && pf.y < fhgt) { col = mix(vec3(0.18, 0.14, 0.12), vec3(0.3, 0.2, 0.32), h1); q = pf; nrm = vec3(0.0, 0.0, -1.0); face = 4; }
  }
  if (face == 0 && abs(q.x - W * (0.25 + 0.5 * h2)) < 0.28 && abs(q.y - H * 0.62) < 0.2) col = mix(vec3(0.15, 0.22, 0.3), vec3(0.6, 0.38, 0.2), h1);
#elif FACADE_STYLE == 1
  // desks and low partitions
  if (rd.y < 0.0) {
    float td = (0.75 - p.y) * inv.y;
    if (td > 0.0 && td < t) { vec3 pd = p + rd * td; if (pd.z > 1.0 && pd.z < D - 0.8 && fract(pd.z / 2.6) < 0.45) { col = vec3(0.5, 0.48, 0.45); q = pd; nrm = vec3(0.0, 1.0, 0.0); face = 4; t = td; } }
  }
  float zp = 2.6 * (floor(p.z / 2.6) + 1.0) + 1.17;
  float tp = (zp - p.z) * inv.z;
  if (tp > 0.0 && tp < t) { vec3 pp = p + rd * tp; if (pp.y < 1.25) { col = vec3(0.3, 0.33, 0.38); q = pp; nrm = vec3(0.0, 0.0, -1.0); face = 4; } }
  if (face == 3) { vec2 g = fract(q.xz / vec2(1.2, 1.8)); if (g.x > 0.2 && g.x < 0.8 && g.y > 0.35 && g.y < 0.65) glow = 1.0; }
#else
  // shop: shelves of products on side and back walls, counter, bright ceiling strips
  if (face <= 1) {
    float along = face == 0 ? q.x : q.z;
    float row = floor((q.y - 0.25) / 0.42);
    if (q.y > 0.25 && q.y < 2.35) {
      float fy = fract((q.y - 0.25) / 0.42);
      float item = fh(vec2(floor(along * 5.0), row) + uSeed);
      vec3 prod = 0.18 + 0.45 * vec3(fh(vec2(item, 1.0)), fh(vec2(item, 2.0)), fh(vec2(item, 3.0)));
      prod = mix(vec3(dot(prod, vec3(0.33))), prod, 0.6);
      col = fy < 0.12 ? vec3(0.55) : (fy < 0.8 && item > 0.15 ? prod : wallC * 0.6);
    }
  }
  float zc = D * 0.42;
  float tc = (zc - p.z) * inv.z;
  if (tc > 0.0 && tc < t) { vec3 pc = p + rd * tc; if (pc.x > W * 0.55 && pc.x < W * 0.92 && pc.y < 1.05) { col = vec3(0.35, 0.22, 0.14); q = pc; nrm = vec3(0.0, 0.0, -1.0); face = 4; } }
  if (face == 3 && abs(fract(q.z / 1.5) - 0.5) < 0.08) glow = 2.0;
#endif

  vec3 Lp = vec3(W * (0.35 + 0.3 * h4), H - 0.25, D * (0.3 + 0.3 * h1));
  vec3 dl = Lp - q; float d2 = dot(dl, dl);
  float ndl = max(dot(nrm, dl * inversesqrt(d2)), 0.0);
  vec3 light;
  if (lit) {
#if FACADE_STYLE == 0
    light = lampC * (ndl * 2.4 / (0.6 + d2 * 0.42) + 0.07);
    if (face == 3) light += lampC * 1.4 * exp(-length(q.xz - Lp.xz) * 1.5);
#elif FACADE_STYLE == 1
    light = lampC * (0.45 + 0.3 * ndl) * (0.55 + 0.45 * h3) + lampC * glow * 1.6;
#else
    light = lampC * (0.75 + 0.45 * ndl) + lampC * glow * 2.4;
#endif
  } else {
    light = vec3(0.005, 0.006, 0.01);
#if FACADE_STYLE == 0
    if (h2 > 0.86) {
      float fl = 0.55 + 0.45 * sin(uTime * 7.0 + h1 * 30.0) * sin(uTime * 2.3 + h3 * 12.0);
      light += vec3(0.22, 0.34, 0.72) * fl * (0.12 + 0.35 * smoothstep(0.0, D, q.z));
    }
#endif
  }
  vec3 c = col * light;

#if FACADE_STYLE == 0
  float cu = fh(cid * 3.7 + uSeed + 1.9);
  vec2 wp = (p.xy - wmin) / (wmax - wmin);
  if (cu < 0.3) {
    float cw = 0.16 + 0.24 * h3;
    if (wp.x < cw || wp.x > 1.0 - cw) { vec3 cc = mix(vec3(0.72, 0.58, 0.42), vec3(0.55, 0.2, 0.17), h4); c = cc * (0.8 + 0.2 * sin(wp.x * 90.0)) * (lit ? lampC * 0.5 : vec3(0.006)); }
  } else if (cu < 0.48) {
    float drop = 0.2 + 0.7 * h1;
    if (wp.y > 1.0 - drop) { float sl = 0.72 + 0.28 * step(0.5, fract(wp.y * 24.0)); c = vec3(0.86, 0.83, 0.77) * sl * (lit ? lampC * 0.42 : vec3(0.006)); }
  }
#endif
  return c;
}
`;

const MAIN = /* glsl */`
  vec3 fN = normalize(vWNorm);
  vec3 aN = abs(fN);
  bool isTop = aN.y > 0.5;
  vec3 N = aN.x > aN.z ? vec3(sign(fN.x), 0.0, 0.0) : vec3(0.0, 0.0, sign(fN.z));
  vec3 T = vec3(N.z, 0.0, -N.x);
  float fu = dot(vWPos, T);
  vec2 wuv = isTop ? vWPos.xz / uWallScale : vec2(fu, vWPos.y) / uWallScale;
  float fGlass = 0.0, fFrame = 0.0, fSill = 0.0, fReveal = 0.0;
  vec3 fInterior = vec3(0.0);
  float faceOn = isTop ? 0.0 : (N.x > 0.5 ? uFaces.x : N.x < -0.5 ? uFaces.y : N.z > 0.5 ? uFaces.z : uFaces.w);
  if (faceOn > 0.5) {
    float u1 = dot(vec3(uBounds.x, 0.0, uBounds.z), T), u2 = dot(vec3(uBounds.y, 0.0, uBounds.w), T);
    float uMin = min(u1, u2), uMax = max(u1, u2);
    float nCols = floor((uMax - uMin) / uCell.x);
    float marg = (uMax - uMin - nCols * uCell.x) * 0.5;
    float cu = (fu - uMin - marg) / uCell.x;
    float nRows = floor((uYR.y - uYR.x) / uCell.y + 0.001);
    float cvv = (vWPos.y - uYR.x) / uCell.y;
    vec2 cid = floor(vec2(cu, cvv));
    vec2 cf = vec2(cu, cvv) - cid;
    if (cid.x >= 0.0 && cid.x < nCols && cid.y >= 0.0 && cid.y < nRows) {
      vec2 wmin = vec2(uWin.x, uWin.z) * uCell, wmax = vec2(uWin.y, uWin.w) * uCell;
      vec2 p = cf * uCell;
#if FACADE_STYLE == 0
      if (p.x > wmin.x - 0.07 && p.x < wmax.x + 0.07) {
        if (p.y < wmin.y && p.y > wmin.y - 0.11) fSill = 1.0;
        if (p.y > wmax.y && p.y < wmax.y + 0.17) fSill = 1.0;
      }
#endif
      if (p.x > wmin.x && p.x < wmax.x && p.y > wmin.y && p.y < wmax.y) {
        vec3 R = normalize(vWPos - cameraPosition);
        vec3 rd = vec3(dot(R, T), R.y, -dot(R, N));
        rd.z = max(rd.z, 1e-3);
        vec3 pg = vec3(p, 0.0) + rd * (uRecess / rd.z);
        if (pg.x < wmin.x || pg.x > wmax.x || pg.y < wmin.y || pg.y > wmax.y) {
          fReveal = 1.0;
        } else {
          vec2 dm = min(pg.xy - wmin, wmax - pg.xy);
          float edge = min(dm.x, dm.y);
          if (edge < 0.05 || mullion(pg.xy, wmin, wmax) > 0.5) fFrame = 1.0;
          else {
            fGlass = 1.0;
            float NdV = clamp(dot(N, -R), 0.0, 1.0);
            float F = 0.04 + 0.96 * pow(1.0 - NdV, 5.0);
            fInterior = room(pg, rd, cid, wmin, wmax) * (1.0 - F) * uInt;
          }
        }
      }
    }
  }
  vec3 wallAlb = texture2D(uWallMap, wuv).rgb;
  vec3 alb = wallAlb;
  if (fSill > 0.5) alb = uSillC * (0.8 + 0.35 * wallAlb.g);
  if (fReveal > 0.5) alb = wallAlb * 0.55;
  if (fFrame > 0.5) alb = uFrameC;
  if (fGlass > 0.5) alb = vec3(0.012);
  diffuseColor.rgb *= alb;
`;

export function makeFacade(o) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  const u = {
    uWallMap: { value: o.wall.map }, uWallNrm: { value: o.wall.normalMap }, uWallRgh: { value: o.wall.roughnessMap },
    uWallScale: { value: o.wallScale ?? 2 },
    uBounds: { value: new THREE.Vector4(...o.bounds) },
    uFaces: { value: new THREE.Vector4(...(o.faces ?? [0, 0, 1, 0])) },
    uCell: { value: new THREE.Vector2(...o.cell) },
    uWin: { value: new THREE.Vector4(...o.win) },
    uYR: { value: new THREE.Vector2(...o.yRange) },
    uDepth: { value: o.depth ?? 4.5 },
    uSeed: { value: o.seed ?? 1 },
    uLit: { value: o.lit ?? 0.5 },
    uInt: { value: (o.intensity ?? 1) * [1.0, 0.5, 0.5][o.style ?? 0] },
    uRecess: { value: o.recess ?? 0.14 },
    uFrameC: { value: new THREE.Color(o.frame ?? 0x1c1c1e) },
    uSillC: { value: new THREE.Color(o.sill ?? 0xb9b1a0) },
    uShopC: { value: new THREE.Color(o.shopColor ?? 0xfff0d8) },
    uTime: shared.uTime,
  };
  const style = o.style ?? 0;
  const nscale = (o.normalScale ?? 1).toFixed(2);
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNorm;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNorm = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = `#define FACADE_STYLE ${style}\n` + sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <map_fragment>', MAIN)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness * texture2D(uWallRgh, wuv).g;
        if (fGlass > 0.5) roughnessFactor = 0.04;
        if (fFrame > 0.5) roughnessFactor = 0.4;
        if (fSill > 0.5) roughnessFactor = 0.72;`)
      .replace('#include <normal_fragment_maps>', `if (fGlass < 0.5 && fFrame < 0.5) {
          vec3 nm = texture2D(uWallNrm, wuv).xyz * 2.0 - 1.0;
          nm.xy *= ${nscale} * (fSill > 0.5 ? 0.2 : 1.0);
          vec3 Tv = isTop ? vec3(1.0, 0.0, 0.0) : T;
          vec3 Bv = isTop ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
          vec3 Nw = isTop ? vec3(0.0, 1.0, 0.0) : N;
          vec3 wn = normalize(Tv * nm.x + Bv * nm.y + Nw * nm.z);
          normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
        }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = fInterior;');
  };
  mat.customProgramCacheKey = () => 'facade' + style + nscale;
  mat.userData.u = u;
  return mat;
}
