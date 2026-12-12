// Procedural PBR textures painted on canvases: albedo (sRGB), roughness (G), normal (from height).
import * as THREE from 'three';
import { makeNoise, rng } from './rand.js';

const sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

class Img {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.c = new Float32Array(w * h * 3);
    this.hg = new Float32Array(w * h);
    this.ro = new Float32Array(w * h).fill(0.8);
  }
  rgb(i, r, g, b) { const k = i * 3; this.c[k] = r; this.c[k + 1] = g; this.c[k + 2] = b; }
  // blend a colour into pixel i
  blend(i, r, g, b, a) {
    const k = i * 3;
    this.c[k] += (r - this.c[k]) * a; this.c[k + 1] += (g - this.c[k + 1]) * a; this.c[k + 2] += (b - this.c[k + 2]) * a;
  }
  // stamp a soft disc (wraps around for tileable maps)
  disc(cx, cy, rad, fn) {
    const { w, h } = this;
    const r0 = Math.ceil(rad + 1);
    for (let y = -r0; y <= r0; y++) {
      for (let x = -r0; x <= r0; x++) {
        const d = Math.sqrt(x * x + y * y) / rad;
        if (d >= 1) continue;
        const px = ((Math.floor(cx) + x) % w + w) % w, py = ((Math.floor(cy) + y) % h + h) % h;
        fn(py * w + px, d);
      }
    }
  }
  colorCanvas() {
    const cv = canvas(this.w, this.h), ctx = cv.getContext('2d');
    const im = ctx.createImageData(this.w, this.h), d = im.data;
    for (let i = 0, n = this.w * this.h; i < n; i++) {
      d[i * 4] = sat(this.c[i * 3]) * 255; d[i * 4 + 1] = sat(this.c[i * 3 + 1]) * 255; d[i * 4 + 2] = sat(this.c[i * 3 + 2]) * 255; d[i * 4 + 3] = 255;
    }
    ctx.putImageData(im, 0, 0);
    return cv;
  }
  roughCanvas() {
    const cv = canvas(this.w, this.h), ctx = cv.getContext('2d');
    const im = ctx.createImageData(this.w, this.h), d = im.data;
    for (let i = 0, n = this.w * this.h; i < n; i++) { const v = sat(this.ro[i]) * 255; d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    ctx.putImageData(im, 0, 0);
    return cv;
  }
  normalCanvas(strength = 2) {
    const { w, h } = this, H = this.hg;
    const cv = canvas(w, h), ctx = cv.getContext('2d');
    const im = ctx.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) {
      const yu = ((y - 1 + h) % h) * w, yd = ((y + 1) % h) * w, yr = y * w;
      for (let x = 0; x < w; x++) {
        const xl = (x - 1 + w) % w, xr = (x + 1) % w;
        const dx = (H[yr + xr] - H[yr + xl]) * strength;
        const dy = (H[yd + x] - H[yu + x]) * strength;
        let nx = -dx, ny = dy, nz = 1;
        const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
        const i = (yr + x) * 4;
        d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = (nz / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0);
    return cv;
  }
  pack(normalStrength = 2) {
    return {
      map: toTex(this.colorCanvas(), true),
      normalMap: toTex(this.normalCanvas(normalStrength), false),
      roughnessMap: toTex(this.roughCanvas(), false),
    };
  }
}

export function toTex(cv, srgb, repeat = true) {
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- asphalt (6 m tile)
export function asphalt(S = 1024, seed = 11) {
  const I = new Img(S, S), N = makeNoise(seed), r = N.r;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = y * S + x;
    const m = N.fbm(u * 8, v * 8, 5, 8, 8);
    const g = N.noise(u * 384, v * 384, 384, 384);
    const g2 = N.noise(u * 160 + 7, v * 160 + 3, 160, 160);
    const b = 0.2 + 0.07 * (m - 0.5) + 0.05 * (g - 0.5) + 0.035 * (g2 - 0.5);
    I.rgb(i, b, b, b * 1.035);
    I.hg[i] = 0.35 * g + 0.25 * g2 + 0.25 * m;
    I.ro[i] = 0.8 + 0.1 * (g - 0.5);
  }
  for (let k = 0; k < 15000; k++) {
    const cx = r() * S, cy = r() * S, rad = 0.8 + r() * r() * 3.4;
    const t = 0.24 + r() * 0.3, warm = r() * 0.04;
    I.disc(cx, cy, rad, (i, d) => {
      const a = smooth(1, 0.6, d) * 0.85;
      I.blend(i, t + warm, t, t - warm * 0.5, a);
      I.hg[i] += a * 0.5 * (1 - d * d);
      I.ro[i] = mix(I.ro[i], 0.62, a);
    });
  }
  for (let c = 0; c < 5; c++) {
    let x = r() * S, y = r() * S, ang = r() * Math.PI * 2;
    for (let s = 0; s < 420; s++) {
      ang += (r() - 0.5) * 0.45; x += Math.cos(ang); y += Math.sin(ang);
      I.disc(x, y, 1.6 + r(), (i, d) => { const a = smooth(1, 0.3, d); I.blend(i, 0.06, 0.06, 0.065, a); I.hg[i] += a * 0.25; I.ro[i] = mix(I.ro[i], 0.45, a); });
    }
  }
  return I.pack(3.2);
}

// road-wide puddle / wetness mask, 80 m x 14 m, not tiled. R = puddle field, G = patched asphalt
export function puddleMask(seed = 5) {
  const W = 1024, H = 192, N = makeNoise(seed), r = N.r;
  const cv = canvas(W, H), ctx = cv.getContext('2d');
  const im = ctx.createImageData(W, H), d = im.data;
  const patches = [];
  for (let k = 0; k < 7; k++) patches.push([r() * 80, 2 + r() * 14, 1.5 + r() * 5, 0.8 + r() * 2.5]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x / W * 80, Z = 2 + y / H * 14;
    const n = N.fbm(X * 0.32, Z * 0.32, 5), n2 = N.fbm(X * 1.4 + 20, Z * 1.4, 3);
    const gut = Math.exp(-(((Z - 2.35) / 0.5) ** 2)) + Math.exp(-(((Z - 15.65) / 0.5) ** 2));
    let ruts = 0;
    for (const lc of [10.75, 14.25, 7.25, 3.75]) ruts += Math.exp(-(((Math.abs(Z - lc) - 0.85) / 0.25) ** 2));
    const p = n * 0.78 + n2 * 0.22 + gut * 0.3 + ruts * 0.07;
    let g = 0;
    for (const [px, pz, w, h] of patches) if (Math.abs(X - px) < w / 2 && Math.abs(Z - pz) < h / 2) g = 1;
    const i = (y * W + x) * 4;
    d[i] = sat(p) * 255; d[i + 1] = g * 255; d[i + 2] = sat(N.noise(X * 3, Z * 3)) * 255; d[i + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  const t = toTex(cv, false, false);
  t.flipY = false;
  return t;
}

// ---------------------------------------------------------------- sidewalk slabs (4.5 m tile, 3x3 slabs)
export function sidewalk(S = 1024, seed = 21) {
  const I = new Img(S, S), N = makeNoise(seed), r = N.r, slab = S / 3;
  const tones = []; for (let k = 0; k < 9; k++) tones.push(0.5 + r() * 0.08);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const sx = Math.floor(x / slab), sy = Math.floor(y / slab);
    const fx = x - sx * slab, fy = y - sy * slab;
    const dE = Math.min(fx, slab - fx, fy, slab - fy);
    const u = x / S, v = y / S, i = y * S + x;
    const st = N.fbm(u * 6, v * 6, 4, 6, 6), gr = N.noise(u * 420, v * 420, 420, 420);
    let b = tones[sy * 3 + sx] - 0.12 * (st - 0.5) * 2 * 0.6 + 0.04 * (gr - 0.5);
    const j = smooth(2.6, 1.2, dE);
    b = mix(b, 0.22, j);
    I.rgb(i, b, b * 0.99, b * 0.96);
    I.hg[i] = (1 - j) * smooth(0, 5, dE) * 0.8 + gr * 0.12 + st * 0.1;
    I.ro[i] = mix(0.82 + 0.08 * (gr - 0.5), 0.95, j);
  }
  for (let k = 0; k < 150; k++) {
    const t = 0.16 + r() * 0.12;
    I.disc(r() * S, r() * S, 1.2 + r() * 2.6, (i, d) => { const a = smooth(1, 0.5, d) * 0.9; I.blend(i, t, t, t * 1.02, a); I.ro[i] = mix(I.ro[i], 0.55, a); I.hg[i] += a * 0.08; });
  }
  for (let c = 0; c < 3; c++) {
    let x = r() * S, y = r() * S, ang = r() * 6.28;
    for (let s = 0; s < 160; s++) { ang += (r() - 0.5) * 0.7; x += Math.cos(ang); y += Math.sin(ang); I.disc(x, y, 1.0, (i) => { I.blend(i, 0.2, 0.2, 0.2, 0.7); I.hg[i] -= 0.3; }); }
  }
  return I.pack(2.6);
}

// ---------------------------------------------------------------- bricks (2 m x 2 m tile, 10 x 30)
export const BRICK_RED = [[0.47, 0.2, 0.15], [0.55, 0.24, 0.17], [0.41, 0.17, 0.13], [0.6, 0.3, 0.21], [0.36, 0.15, 0.12], [0.5, 0.26, 0.2]];
export const BRICK_BUFF = [[0.72, 0.6, 0.44], [0.65, 0.54, 0.4], [0.78, 0.67, 0.51], [0.6, 0.49, 0.37], [0.7, 0.57, 0.42]];
export const BRICK_BROWN = [[0.33, 0.22, 0.16], [0.38, 0.25, 0.18], [0.29, 0.19, 0.14], [0.43, 0.3, 0.22], [0.35, 0.24, 0.19]];
export function brick(pal, seed = 31, mortar = [0.52, 0.5, 0.47], S = 1024) {
  const I = new Img(S, S), N = makeNoise(seed), r = N.r;
  const bw = S / 10, ch = S / 30, mw = 4.2;
  const ids = new Float32Array(30 * 10 * 4);
  for (let k = 0; k < 300; k++) { const p = pal[Math.floor(r() * pal.length)]; const v = 0.9 + r() * 0.2; ids[k * 4] = p[0] * v; ids[k * 4 + 1] = p[1] * v; ids[k * 4 + 2] = p[2] * v; ids[k * 4 + 3] = r(); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const row = Math.floor(y / ch), off = (row % 2) * bw / 2;
    const xx = (x + off) % S, bx = Math.floor(xx / bw);
    const fx = xx - bx * bw, fy = y - row * ch;
    const dE = Math.min(fx, bw - fx, fy, ch - fy);
    const u = x / S, v = y / S, i = y * S + x;
    const gr = N.noise(u * 300, v * 300, 300, 300), soot = N.fbm(u * 3, v * 3, 4, 3, 3);
    if (dE < mw / 2) {
      const m = 0.9 + 0.2 * gr;
      I.rgb(i, mortar[0] * m, mortar[1] * m, mortar[2] * m);
      I.hg[i] = 0.1 + gr * 0.1; I.ro[i] = 0.95;
    } else {
      const k = (row * 10 + bx) * 4, e = smooth(mw / 2, mw / 2 + 3.5, dE);
      const burn = 0.82 + 0.18 * e, gg = 0.92 + 0.16 * gr;
      I.rgb(i, ids[k] * burn * gg, ids[k + 1] * burn * gg, ids[k + 2] * burn * gg);
      I.hg[i] = 0.25 + e * 0.6 + gr * 0.15 + ids[k + 3] * 0.05; I.ro[i] = 0.8 + gr * 0.1;
    }
    const s = 0.75 + 0.35 * soot;
    I.c[i * 3] *= s; I.c[i * 3 + 1] *= s; I.c[i * 3 + 2] *= s;
  }
  return I.pack(3.0);
}

// ---------------------------------------------------------------- ashlar limestone (3 m tile)
export function stone(seed = 41, base = [0.73, 0.69, 0.61], S = 1024) {
  const I = new Img(S, S), N = makeNoise(seed), r = N.r;
  const bw = S / 2, bh = S / 6;
  const tone = []; for (let k = 0; k < 24; k++) tone.push(0.93 + r() * 0.12);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const row = Math.floor(y / bh), off = (row % 2) * bw / 2;
    const xx = (x + off) % S, bx = Math.floor(xx / bw);
    const fx = xx - bx * bw, fy = y - row * bh;
    const dE = Math.min(fx, bw - fx, fy, bh - fy);
    const u = x / S, v = y / S, i = y * S + x;
    const m = N.fbm(u * 10, v * 10, 5, 10, 10), streak = N.fbm(u * 14, v * 1.5, 4, 14, 2), gr = N.noise(u * 500, v * 500, 500, 500);
    const t = tone[(row * 2 + bx) % 24] * (0.9 + 0.2 * m) * (1 - 0.28 * smooth(0.45, 0.8, streak)) * (0.96 + 0.08 * gr);
    const j = smooth(2.2, 0.8, dE);
    I.rgb(i, mix(base[0] * t, 0.32, j), mix(base[1] * t, 0.31, j), mix(base[2] * t, 0.29, j));
    I.hg[i] = (1 - j) * smooth(0, 6, dE) + gr * 0.1 + m * 0.15;
    I.ro[i] = 0.72 + 0.12 * m;
  }
  return I.pack(2.2);
}

// ---------------------------------------------------------------- cast concrete with formwork (4 m tile)
export function concrete(seed = 51, tone = 0.5, S = 1024) {
  const I = new Img(S, S), N = makeNoise(seed), r = N.r;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = y * S + x;
    const m = N.fbm(u * 6, v * 6, 5, 6, 6), gr = N.noise(u * 450, v * 450, 450, 450), drip = N.fbm(u * 24, v * 2, 3, 24, 2);
    const px = x % (S / 4), py = y % (S / 2);
    const line = Math.max(smooth(2.5, 0.5, Math.min(px, S / 4 - px)), smooth(2.5, 0.5, Math.min(py, S / 2 - py)));
    let b = tone * (0.86 + 0.28 * m) * (1 - 0.18 * smooth(0.5, 0.85, drip)) + 0.03 * (gr - 0.5);
    b *= 1 - 0.25 * line;
    I.rgb(i, b, b * 0.985, b * 0.955);
    I.hg[i] = m * 0.4 + gr * 0.15 - line * 0.4;
    I.ro[i] = 0.86 + 0.08 * (gr - 0.5);
  }
  // form-tie holes
  for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 8; tx++) {
    I.disc((tx + 0.5) * S / 8, (ty + 0.5) * S / 4, 3.5, (i, d) => { const a = smooth(1, 0.6, d); I.blend(i, tone * 0.4, tone * 0.4, tone * 0.4, a); I.hg[i] -= a * 0.6; });
  }
  for (let k = 0; k < 40; k++) I.disc(r() * S, r() * S, 1 + r() * 2, (i, d) => { I.blend(i, tone * 0.6, tone * 0.6, tone * 0.6, 0.6 * (1 - d)); I.hg[i] -= 0.4 * (1 - d); });
  return I.pack(2.0);
}

// ---------------------------------------------------------------- soil strata (16 m wide x 13 m deep, tiles in x only)
export function strata(seed = 61, W = 1024, H = 1024) {
  const I = new Img(W, H), N = makeNoise(seed), r = N.r;
  const depthOf = (y) => (y / H) * 13;
  const b1 = new Float32Array(W), b2 = new Float32Array(W), b3 = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    const u = x / W;
    b1[x] = 2.1 + (N.fbm(u * 4, 1.5, 3, 4, 64) - 0.5) * 0.7;
    b2[x] = 5.6 + (N.fbm(u * 3, 7.5, 4, 3, 64) - 0.5) * 1.4;
    b3[x] = 9.4 + (N.fbm(u * 5, 13.5, 4, 5, 64) - 0.5) * 2.2;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, i = y * W + x, d = depthOf(y);
    const m = N.fbm(u * 16, v * 13, 5, 16, 4096), gr = N.noise(u * 600, v * 500, 600, 4096);
    let c, h, ro;
    if (d < b1[x]) { // urban fill
      const t = 0.85 + 0.3 * m;
      c = [0.3 * t, 0.22 * t, 0.16 * t]; h = m * 0.6 + gr * 0.3; ro = 0.95;
    } else if (d < b2[x]) { // sandy clay with laminations
      const lam = Math.sin(d * 38 + N.fbm(u * 6, v * 4, 3, 6, 4096) * 6) * 0.5 + 0.5;
      const t = 0.82 + 0.18 * lam + 0.2 * (m - 0.5);
      c = [0.6 * t, 0.46 * t, 0.31 * t]; h = lam * 0.3 + m * 0.4 + gr * 0.2; ro = 0.93;
    } else if (d < b3[x]) { // glacial till
      const t = 0.8 + 0.35 * m;
      c = [0.42 * t, 0.38 * t, 0.33 * t]; h = m * 0.5 + gr * 0.3; ro = 0.9;
    } else { // schist bedrock, foliated
      const fol = Math.sin((u * 16 * 0.42 + d * 0.9) * 9 + N.fbm(u * 8, v * 6, 4, 8, 4096) * 5) * 0.5 + 0.5;
      const t = 0.7 + 0.35 * fol + 0.25 * (m - 0.5);
      c = [0.27 * t, 0.28 * t, 0.31 * t]; h = fol * 0.7 + gr * 0.2; ro = 0.68 + 0.15 * fol;
      if (gr > 0.93) { c = [0.75, 0.76, 0.78]; ro = 0.35; }
    }
    const grain = 0.92 + 0.16 * gr;
    I.rgb(i, c[0] * grain, c[1] * grain, c[2] * grain); I.hg[i] = h; I.ro[i] = ro;
  }
  // fill debris: brick chips and cinders
  for (let k = 0; k < 900; k++) {
    const x = r() * W, d = r() * 2.2, y = d / 13 * H; if (d > b1[Math.floor(x)]) continue;
    const red = r() < 0.5, rad = 1.5 + r() * 4;
    I.disc(x, y, rad, (i, dd) => { const a = smooth(1, 0.7, dd); if (red) I.blend(i, 0.48, 0.2, 0.14, a); else I.blend(i, 0.1, 0.09, 0.09, a); I.hg[i] += a * 0.5; });
  }
  // cobbles and boulders in the till
  for (let k = 0; k < 420; k++) {
    const x = r() * W, xi = Math.floor(x), d = b2[xi] + r() * (b3[xi] - b2[xi]), y = d / 13 * H;
    const rad = 2 + r() * r() * 16, tone = 0.26 + r() * 0.22, rust = r() * 0.06;
    I.disc(x, y, rad, (i, dd) => {
      const a = smooth(1, 0.85, dd);
      const sh = 0.75 + 0.35 * Math.sqrt(Math.max(0, 1 - dd * dd));
      I.blend(i, (tone + rust) * sh, tone * sh, (tone - rust * 0.5) * sh, a);
      I.hg[i] = mix(I.hg[i], 0.5 + Math.sqrt(Math.max(0, 1 - dd * dd)) * 0.9, a); I.ro[i] = mix(I.ro[i], 0.7, a);
    });
  }
  // quartz veins in bedrock
  for (let k = 0; k < 3; k++) {
    let x = r() * W, y = (b3[Math.floor(x)] / 13 + 0.05 + r() * 0.18) * H, ang = -0.4 + r() * 0.3;
    for (let s = 0; s < 360; s++) { ang += (r() - 0.5) * 0.12; x += Math.cos(ang); y += Math.sin(ang) * 0.6; if (y >= H || y < 0) break; I.disc(x, y, 0.8 + r() * 0.8, (i, dd) => { I.blend(i, 0.6, 0.6, 0.6, 0.6 * smooth(1, 0.4, dd)); I.ro[i] = 0.4; }); }
  }
  return I.pack(1.4);
}

// ---------------------------------------------------------------- crushed stone base (1 m tile)
export function aggregate(seed = 71, matrix = [0.4, 0.39, 0.37], S = 512) {
  const I = new Img(S, S), N = makeNoise(seed), r = N.r;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, m = N.fbm(x / S * 8, y / S * 8, 4, 8, 8);
    const t = 0.85 + 0.3 * m;
    I.rgb(i, matrix[0] * t, matrix[1] * t, matrix[2] * t); I.hg[i] = m * 0.3; I.ro[i] = 0.95;
  }
  for (let k = 0; k < 2600; k++) {
    const rad = 2 + r() * r() * 9, t = 0.25 + r() * 0.45;
    I.disc(r() * S, r() * S, rad, (i, d) => { const a = smooth(1, 0.8, d); const sh = 0.7 + 0.4 * Math.sqrt(1 - d * d); I.blend(i, t * sh, t * sh * 0.98, t * sh * 0.95, a); I.hg[i] = mix(I.hg[i], 0.4 + Math.sqrt(1 - d * d), a); });
  }
  return I.pack(2.0);
}

// ---------------------------------------------------------------- glazed subway tile, 3x6 in running bond (1.2 m tile)
export function subwayTile(seed = 81, S = 1024) {
  const I = new Img(S, S), N = makeNoise(seed), r = N.r;
  const tw = S / 8, th = S / 16, gw = 3.2;
  const tone = []; for (let k = 0; k < 256; k++) tone.push(0.86 + r() * 0.06);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const row = Math.floor(y / th), off = (row % 2) * tw / 2;
    const xx = (x + off) % S, col = Math.floor(xx / tw);
    const fx = xx - col * tw, fy = y - row * th;
    const dE = Math.min(fx, tw - fx, fy, th - fy);
    const i = y * S + x, gr = N.noise(x / S * 300, y / S * 300, 300, 300), m = N.fbm(x / S * 5, y / S * 5, 4, 5, 5);
    if (dE < gw / 2) {
      const g = 0.5 + 0.06 * gr - 0.1 * m;
      I.rgb(i, g, g * 0.97, g * 0.92); I.hg[i] = 0; I.ro[i] = 0.9;
    } else {
      const t = tone[(row * 8 + col) % 256] - 0.05 * m;
      const e = smooth(gw / 2, gw / 2 + 5, dE);
      I.rgb(i, t, t * 0.99, t * 0.955); I.hg[i] = 0.3 + 0.7 * Math.sqrt(e); I.ro[i] = 0.08 + 0.05 * gr;
    }
  }
  return I.pack(2.4);
}

// mosaic frieze band (1.2 m long, 0.36 m tall): tesserae in maroon, ochre and teal
export function mosaicBand(seed = 91, W = 512, H = 154) {
  const I = new Img(W, H), N = makeNoise(seed), r = N.r;
  const ts = 8;
  const cols = { m: [0.42, 0.12, 0.1], o: [0.75, 0.55, 0.22], t: [0.12, 0.38, 0.36], c: [0.86, 0.82, 0.7] };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const tx = Math.floor(x / ts), ty = Math.floor(y / ts), fx = x % ts, fy = y % ts;
    const i = y * W + x, nty = Math.floor(H / ts);
    let c;
    if (ty === 0 || ty === nty - 1) c = cols.m;
    else if (ty === 1 || ty === nty - 2) c = cols.c;
    else {
      const px = tx % 16, py = ty - 2, hh = nty - 4;
      const cx = Math.abs(px - 8), cy = Math.abs(py - hh / 2 + 0.5);
      const dm = cx + cy * 1.2;
      c = dm < 3 ? cols.t : dm < 4.2 ? cols.m : dm < 7 ? cols.o : cols.c;
    }
    const v = 0.88 + 0.22 * N.noise(tx * 3.1, ty * 2.7);
    const grout = fx < 1 || fy < 1;
    if (grout) { I.rgb(i, 0.45, 0.43, 0.4); I.hg[i] = 0; I.ro[i] = 0.9; }
    else { I.rgb(i, c[0] * v, c[1] * v, c[2] * v); I.hg[i] = 0.6 + 0.3 * r(); I.ro[i] = 0.18; }
  }
  return I.pack(1.6);
}

// ---------------------------------------------------------------- platform concrete with gum and joints (4 m tile)
export function platformFloor(seed = 101, S = 1024) {
  const I = new Img(S, S), N = makeNoise(seed), r = N.r;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = y * S + x;
    const m = N.fbm(u * 7, v * 7, 5, 7, 7), gr = N.noise(u * 520, v * 520, 520, 520), sp = N.noise(u * 900 + 3, v * 900, 900, 900);
    let b = 0.36 + 0.1 * (m - 0.5) + 0.04 * (gr - 0.5);
    if (sp > 0.8) b += 0.12; if (sp < 0.12) b -= 0.08;
    const jx = Math.min(x % (S / 2), S / 2 - (x % (S / 2))), jy = Math.min(y % (S / 2), S / 2 - (y % (S / 2)));
    const j = smooth(2.2, 0.6, Math.min(jx, jy));
    b = mix(b, 0.15, j);
    I.rgb(i, b, b * 0.98, b * 0.95); I.hg[i] = m * 0.2 + gr * 0.1 - j * 0.5; I.ro[i] = 0.42 + 0.14 * m;
  }
  for (let k = 0; k < 420; k++) { const t = 0.12 + r() * 0.1; I.disc(r() * S, r() * S, 1.2 + r() * 2.8, (i, d) => { const a = smooth(1, 0.5, d) * 0.85; I.blend(i, t, t, t, a); I.ro[i] = mix(I.ro[i], 0.6, a); }); }
  return I.pack(2.0);
}

export function tactile(seed = 111, S = 256) {
  const I = new Img(S, S), N = makeNoise(seed);
  const n = 8, cell = S / n;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, m = N.fbm(x / S * 4, y / S * 4, 4, 4, 4);
    const fx = (x % cell) - cell / 2, fy = (y % cell) - cell / 2;
    const d = Math.sqrt(fx * fx + fy * fy) / (cell * 0.36);
    const dome = d < 1 ? Math.sqrt(1 - d * d) : 0;
    const g = 0.75 + 0.35 * m;
    I.rgb(i, 0.88 * g, 0.66 * g, 0.1 * g); I.hg[i] = dome; I.ro[i] = 0.5 - dome * 0.12;
  }
  return I.pack(4.0);
}

export function trackbed(seed = 121, S = 512) {
  const I = new Img(S, S), N = makeNoise(seed), r = N.r;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = y * S + x;
    const m = N.fbm(u * 6, v * 6, 5, 6, 6), gr = N.noise(u * 300, v * 300, 300, 300);
    const oil = smooth(0.55, 0.75, N.fbm(u * 3 + 9, v * 3, 4, 3, 3));
    const b = (0.2 + 0.08 * (m - 0.5) + 0.04 * (gr - 0.5)) * (1 - 0.5 * oil);
    I.rgb(i, b * 1.02, b, b * 0.94); I.hg[i] = m * 0.4 + gr * 0.3; I.ro[i] = 0.92 - oil * 0.35;
  }
  for (let k = 0; k < 900; k++) { const t = 0.2 + r() * 0.25; I.disc(r() * S, r() * S, 1 + r() * 2.5, (i, d) => { const a = smooth(1, 0.7, d); I.blend(i, t, t, t * 0.95, a); I.hg[i] += a * 0.5; }); }
  return I.pack(2.0);
}

export function wood(seed = 131, tone = [0.42, 0.28, 0.17], planks = 4, S = 512) {
  const I = new Img(S, S), N = makeNoise(seed), r = N.r;
  const ph = S / planks, pt = []; for (let k = 0; k < planks; k++) pt.push(0.85 + r() * 0.3);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const p = Math.floor(y / ph), fy = y - p * ph, i = y * S + x;
    const grain = N.fbm(x / S * 2, y / S * 40 + p * 3, 4, 2, 40);
    const ring = Math.sin(grain * 30) * 0.5 + 0.5;
    const t = pt[p] * (0.82 + 0.25 * ring);
    const j = smooth(2, 0.5, Math.min(fy, ph - fy));
    I.rgb(i, mix(tone[0] * t, 0.05, j), mix(tone[1] * t, 0.04, j), mix(tone[2] * t, 0.03, j));
    I.hg[i] = ring * 0.3 - j; I.ro[i] = 0.72 + 0.1 * ring;
  }
  return I.pack(2.0);
}

export function stainless(seed = 141, S = 512) {
  const I = new Img(S, S), N = makeNoise(seed);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = y * S + x;
    const s1 = N.noise(u * 3, v * 260, 3, 260), s2 = N.noise(u * 10, v * 700, 10, 700), m = N.fbm(u * 4, v * 4, 3, 4, 4);
    const b = 0.74 + 0.05 * (s1 - 0.5) + 0.04 * (s2 - 0.5) + 0.04 * (m - 0.5);
    I.rgb(i, b, b * 1.005, b * 1.02); I.hg[i] = s2 * 0.2 + s1 * 0.2; I.ro[i] = 0.26 + 0.12 * s1 + 0.06 * s2 + 0.1 * m;
  }
  return I.pack(0.8);
}

export function roofTar(seed = 151, S = 512) {
  const I = new Img(S, S), N = makeNoise(seed), r = N.r;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, m = N.fbm(x / S * 5, y / S * 5, 5, 5, 5), gr = N.noise(x / S * 400, y / S * 400, 400, 400);
    const b = 0.14 + 0.06 * (m - 0.5) + (gr > 0.82 ? 0.12 : 0);
    I.rgb(i, b, b, b * 1.03); I.hg[i] = gr * 0.5 + m * 0.3; I.ro[i] = 0.88;
  }
  for (let k = 0; k < 30; k++) { const rad = 10 + r() * 40, t = 0.1 + r() * 0.08; I.disc(r() * S, r() * S, rad, (i, d) => I.blend(i, t, t, t, 0.4 * (1 - d))); }
  return I.pack(1.5);
}

export function granite(seed = 161, S = 512) {
  const I = new Img(S, S), N = makeNoise(seed);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, a = N.noise(x / S * 180, y / S * 180, 180, 180), b = N.noise(x / S * 90 + 5, y / S * 90, 90, 90);
    let t = 0.46 + 0.1 * (b - 0.5);
    if (a > 0.72) t = 0.72; else if (a < 0.25) t = 0.16;
    I.rgb(i, t, t * 0.99, t * 0.97); I.hg[i] = a * 0.3; I.ro[i] = 0.55 + 0.15 * b;
  }
  return I.pack(1.5);
}

// generic noise grime map (for vertex-coloured or plain materials)
export function grime(seed = 171, S = 512) {
  const I = new Img(S, S), N = makeNoise(seed);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, m = N.fbm(x / S * 6, y / S * 6, 5, 6, 6), g = N.noise(x / S * 200, y / S * 200, 200, 200);
    const b = 0.78 + 0.22 * m - 0.06 * g;
    I.rgb(i, b, b, b); I.hg[i] = m * 0.5 + g * 0.2; I.ro[i] = 0.6 + 0.3 * m;
  }
  return I.pack(1.0);
}
