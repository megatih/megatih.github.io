// Canvas-drawn signage, posters, icons and light-pool sprites.
import * as THREE from 'three';
import { canvas, toTex } from './tex.js';
import { rng } from './rand.js';

const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';

function tex(cv, srgb = true) { const t = toTex(cv, srgb, false); return t; }

export function radialGlow(size = 128, inner = 0.0, falloff = 2.2) {
  const cv = canvas(size, size), ctx = cv.getContext('2d');
  const im = ctx.createImageData(size, size), d = im.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (x + 0.5) / size * 2 - 1, dy = (y + 0.5) / size * 2 - 1;
    const r = Math.sqrt(dx * dx + dy * dy);
    const a = r >= 1 ? 0 : Math.pow(Math.max(0, (1 - r) / (1 - inner)), falloff);
    const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.min(1, a) * 255;
  }
  ctx.putImageData(im, 0, 0);
  return tex(cv, false);
}

// headlight footprint on the road: long ellipse brightest near the car
export function beamPool(w = 256, h = 128) {
  const cv = canvas(w, h), ctx = cv.getContext('2d');
  const im = ctx.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = (y + 0.5) / h * 2 - 1;
    const spread = 0.25 + 0.75 * u;
    const lat = Math.abs(v) / spread;
    const along = Math.pow(u, 0.35) * Math.pow(1 - u, 1.4) * 2.6;
    const a = Math.max(0, 1 - lat * lat) * along;
    const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.min(1, a) * 255;
  }
  ctx.putImageData(im, 0, 0);
  return tex(cv, false);
}

export function stationTablet(name = 'Linden Av') {
  const W = 1024, H = 300, cv = canvas(W, H), ctx = cv.getContext('2d');
  const r = rng(7);
  // tesserae background
  const ts = 10;
  for (let y = 0; y < H; y += ts) for (let x = 0; x < W; x += ts) {
    const border = x < 40 || x > W - 50 || y < 40 || y > H - 50;
    const inner = x < 60 || x > W - 70 || y < 60 || y > H - 70;
    const v = 0.85 + r() * 0.25;
    let c = border ? [118, 40, 34] : inner ? [196, 150, 70] : [24, 72, 70];
    ctx.fillStyle = `rgb(${c[0] * v | 0},${c[1] * v | 0},${c[2] * v | 0})`;
    ctx.fillRect(x + 1, y + 1, ts - 1, ts - 1);
  }
  ctx.fillStyle = '#eee8d8';
  ctx.font = `600 150px ${SANS}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(name, W / 2, H / 2 + 8);
  return tex(cv);
}

// black backlit sign with white type (used for hanging signs and column plates)
export function blackSign(lines, w = 1024, h = 192, arrow = null) {
  const cv = canvas(w, h), ctx = cv.getContext('2d');
  ctx.fillStyle = '#0b0b0c'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.fillStyle = '#f4f4f2';
  ctx.textBaseline = 'middle';
  const n = lines.length;
  lines.forEach((t, k) => {
    ctx.font = `${k === 0 ? 600 : 400} ${k === 0 ? h * 0.42 / n * 1.5 : h * 0.3 / n * 1.5}px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(t, arrow ? h * 0.95 : h * 0.3, h * (k + 0.5) / n + 2);
  });
  if (arrow) {
    ctx.save(); ctx.translate(h * 0.48, h / 2); if (arrow === 'left') ctx.rotate(Math.PI);
    ctx.beginPath(); ctx.moveTo(-h * 0.28, -h * 0.07); ctx.lineTo(h * 0.04, -h * 0.07); ctx.lineTo(h * 0.04, -h * 0.2); ctx.lineTo(h * 0.3, 0);
    ctx.lineTo(h * 0.04, h * 0.2); ctx.lineTo(h * 0.04, h * 0.07); ctx.lineTo(-h * 0.28, h * 0.07); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  return tex(cv);
}

// neon / lightbox shop sign; returns texture used for both map and emissiveMap
export function shopSign(name, { fg = '#ffd27a', bg = '#140d08', neon = true, font = 600, w = 1024, h = 160, frame = null } = {}) {
  const cv = canvas(w, h), ctx = cv.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  if (frame) { ctx.strokeStyle = frame; ctx.lineWidth = 5; ctx.strokeRect(10, 10, w - 20, h - 20); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let size = h * 0.62;
  ctx.font = `${font} ${size}px ${SANS}`;
  while (ctx.measureText(name).width > w * 0.86 && size > 20) { size -= 4; ctx.font = `${font} ${size}px ${SANS}`; }
  if (neon) {
    ctx.shadowColor = fg; ctx.shadowBlur = h * 0.22;
    ctx.fillStyle = fg; ctx.fillText(name, w / 2, h / 2 + 4);
    ctx.shadowBlur = h * 0.06; ctx.fillStyle = '#fff8ee'; ctx.globalAlpha = 0.65; ctx.fillText(name, w / 2, h / 2 + 4); ctx.globalAlpha = 1;
  } else { ctx.fillStyle = fg; ctx.fillText(name, w / 2, h / 2 + 4); }
  return tex(cv);
}

// illuminated advertising posters for the platform and kiosk (invented, brand-free)
export function poster(i) {
  const W = 512, H = 768, cv = canvas(W, H), ctx = cv.getContext('2d');
  const r = rng(300 + i * 17);
  const pals = [
    ['#0f3b5f', '#f2b33d', '#f5efe0'], ['#5b1d2a', '#f08a5d', '#fbe8d3'], ['#173d2f', '#9ad19a', '#eef5e7'],
    ['#1d1b3a', '#7a8cff', '#f0f0ff'], ['#3a2a10', '#ffcf5a', '#fff6e0'], ['#0d2c2c', '#43c6ac', '#e9fffa'],
  ];
  const [a, b, c] = pals[i % pals.length];
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, '#050608');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.9;
  for (let k = 0; k < 5; k++) { ctx.fillStyle = k % 2 ? b : c; ctx.globalAlpha = 0.18 + r() * 0.5; ctx.beginPath(); ctx.arc(r() * W, H * 0.15 + r() * H * 0.45, 40 + r() * 160, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
  const titles = ['Midwinter Lights', 'Harbor Ferry', 'Night Museum', 'Read on the ride', 'Linden Market', 'Winter Concerts'];
  const subs = ['Dec 18 – 22 · Riverside Park', 'Every 20 minutes, all night', 'Open late every Friday', 'Free e-books at every station', 'Saturdays from 8 am', 'Hall 4 · tickets from $12'];
  ctx.fillStyle = c; ctx.textAlign = 'left';
  ctx.font = `700 64px ${SANS}`; wrap(ctx, titles[i % 6], 36, H * 0.72, W - 72, 66);
  ctx.font = `400 28px ${SANS}`; ctx.fillStyle = b; ctx.fillText(subs[i % 6], 36, H - 46);
  return tex(cv);
}
function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
  ctx.fillText(line, x, yy);
}

// amber LED destination sign
export function destSign(text, w = 512, h = 64, color = '#ffad2e') {
  const cv = canvas(w, h), ctx = cv.getContext('2d');
  ctx.fillStyle = '#060606'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = color; ctx.font = `700 ${h * 0.62}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 2);
  // LED dot screen
  const im = ctx.getImageData(0, 0, w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x % 3 === 0 || y % 3 === 0) { const i = (y * w + x) * 4; d[i] *= 0.25; d[i + 1] *= 0.25; d[i + 2] *= 0.25; }
  ctx.putImageData(im, 0, 0);
  return tex(cv);
}

// pedestrian signal glyphs (upraised hand / walking person)
export function pedGlyph(kind) {
  const S = 128, cv = canvas(S, S), ctx = cv.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S);
  const im = () => { const d = ctx.getImageData(0, 0, S, S); const dd = d.data; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (x % 4 === 0 || y % 4 === 0) { const i = (y * S + x) * 4; dd[i] *= 0.35; dd[i + 1] *= 0.35; dd[i + 2] *= 0.35; } ctx.putImageData(d, 0, 0); };
  if (kind === 'hand') {
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath(); ctx.roundRect(36, 56, 54, 50, 14); ctx.fill();
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.roundRect(38 + k * 13, 20 + (k === 0 || k === 3 ? 10 : 0), 10, 50, 5); ctx.fill(); }
    ctx.beginPath(); ctx.roundRect(84, 60, 26, 10, 5); ctx.fill();
  } else {
    ctx.fillStyle = '#f2f6ff'; ctx.strokeStyle = '#f2f6ff'; ctx.lineCap = 'round'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(66, 22, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(64, 40); ctx.lineTo(58, 76); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(58, 76); ctx.lineTo(44, 112); ctx.moveTo(58, 76); ctx.lineTo(80, 110); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(64, 44); ctx.lineTo(42, 66); ctx.moveTo(64, 44); ctx.lineTo(86, 64); ctx.stroke();
  }
  im();
  return tex(cv);
}

// dynamic canvas texture with an update(draw) helper
export function dynamicCanvas(w, h) {
  const cv = canvas(w, h), ctx = cv.getContext('2d');
  const t = tex(cv);
  return { cv, ctx, tex: t, update() { t.needsUpdate = true; } };
}

export function manholeTex() {
  const S = 256, cv = canvas(S, S), ctx = cv.getContext('2d');
  ctx.fillStyle = '#26231f'; ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = '#4a4540'; ctx.lineWidth = 5;
  for (let r = 20; r < 125; r += 22) { ctx.beginPath(); ctx.arc(S / 2, S / 2, r, 0, Math.PI * 2); ctx.stroke(); }
  for (let a = 0; a < 16; a++) { ctx.beginPath(); ctx.moveTo(S / 2, S / 2); ctx.lineTo(S / 2 + Math.cos(a / 16 * 6.283) * 124, S / 2 + Math.sin(a / 16 * 6.283) * 124); ctx.stroke(); }
  ctx.fillStyle = '#5a554e'; ctx.font = `700 22px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText('SEWER', S / 2, S / 2 + 8);
  return tex(cv);
}

// alpha mask of bars (tree grates, fire-escape decks)
export function barsAlpha(n = 12, bar = 0.35, cross = 3) {
  const S = 256, cv = canvas(S, S), ctx = cv.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S); ctx.fillStyle = '#fff';
  const p = S / n;
  for (let k = 0; k < n; k++) ctx.fillRect(k * p, 0, p * bar, S);
  for (let k = 0; k < cross; k++) ctx.fillRect(0, (k + 0.5) * S / cross - 3, S, 6);
  ctx.fillRect(0, 0, S, 6); ctx.fillRect(0, S - 6, S, 6); ctx.fillRect(0, 0, 6, S); ctx.fillRect(S - 6, 0, 6, S);
  return tex(cv, false);
}

// stainless door leaf with lit window
export function doorLeaf() {
  const W = 128, H = 384, cv = canvas(W, H), ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#b9bec4'); g.addColorStop(0.5, '#cfd3d8'); g.addColorStop(1, '#aeb3b9');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#20262c'; ctx.beginPath(); ctx.roundRect(18, 40, W - 36, 150, 10); ctx.fill();
  ctx.strokeStyle = '#8d939a'; ctx.lineWidth = 3; ctx.strokeRect(2, 2, W - 4, H - 4);
  const em = canvas(W, H), e = em.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  const eg = e.createLinearGradient(0, 40, 0, 190); eg.addColorStop(0, '#e8eef5'); eg.addColorStop(1, '#a9b6c4');
  e.fillStyle = eg; e.beginPath(); e.roundRect(18, 40, W - 36, 150, 10); e.fill();
  return { map: tex(cv), emissiveMap: tex(em) };
}

export function entranceSign() {
  const W = 512, H = 128, cv = canvas(W, H), ctx = cv.getContext('2d');
  ctx.fillStyle = '#0d0e10'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f3f3f0'; ctx.font = `600 54px ${SANS}`; ctx.textBaseline = 'middle';
  ctx.fillText('Subway', 30, H / 2 + 2);
  ctx.font = `400 34px ${SANS}`; ctx.fillStyle = '#c9cbce'; ctx.fillText('Linden Av · Eastbound', 210, H / 2 + 2);
  return tex(cv);
}

export function busSide() {
  const W = 1024, H = 256, cv = canvas(W, H), ctx = cv.getContext('2d');
  ctx.fillStyle = '#d9dcdf'; ctx.fillRect(0, 0, W, H);
  // roof (v ~ 1 maps to the top rows): grimy grey with HVAC housings
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.06); g.addColorStop(0, '#3e4246'); g.addColorStop(1, '#d9dcdf');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.06);
  ctx.fillStyle = '#1f4f8f'; ctx.fillRect(0, H * 0.72, W, H * 0.1);
  ctx.fillStyle = '#f2b33d'; ctx.fillRect(0, H * 0.82, W, H * 0.03);
  return tex(cv);
}
