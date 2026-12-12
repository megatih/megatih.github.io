// The row of buildings behind the back sidewalk: walk-ups, an art-deco tower, a brownstone,
// a glass office block and a pre-war apartment house. Windows are shader-driven interiors.
import * as THREE from 'three';
import { makeFacade } from '../shaders/facade.js';
import { Batcher, box, cylinderBetween } from '../util/geo.js';
import { shopSign, barsAlpha , radialGlow } from '../util/signs.js';
import { BLD } from '../config.js';
import { rng } from '../util/rand.js';

const ZF = BLD.z1, ZB = BLD.z0; // front face z = -6, back z = -26
const GF = 4.5;                  // ground floor height

const DEFS = [
  { x0: -40, x1: -26, h: 19.2, wall: 'brickRed', cell: [2.3, 3.1], win: [0.25, 0.75, 0.2, 0.82], lit: 0.52, frame: 0xe9e5dc, sill: 0xbdb4a2, faces: [0, 1, 1, 1], fire: true, tank: true, cornice: 0x2b2a28,
    shop: [{ name: 'Laundromat', light: 0xdcecff, fg: '#9fe0ff', light2: true }, { name: 'Tailor', light: 0xffe2b8, fg: '#ffd27a' }] },
  { x0: -26, x1: -8, h: 31, wall: 'stone', cell: [2.25, 3.4], win: [0.24, 0.76, 0.16, 0.8], lit: 0.45, frame: 0x26231f, sill: 0xd8d0be, faces: [0, 0, 1, 1], cornice: 0xc9c0ad,
    tower: { x0: -22.5, x1: -11.5, z0: -22, z1: -9.5, h: 44 }, spire: true,
    shop: [{ name: 'Deli & Grocery', light: 0xfff1d6, fg: '#ffcf6a', light2: true, w: 2 }] },
  { x0: -8, x1: 4, h: 15.4, wall: 'brickBrown', cell: [2.35, 3.2], win: [0.27, 0.73, 0.18, 0.82], lit: 0.6, frame: 0x1d1b19, sill: 0xa79d8c, faces: [0, 0, 1, 1], fire: true, cornice: 0x3a2f27,
    shop: [{ name: 'Noodle Bar', light: 0xffb87a, fg: '#ff6a4d', awning: 0x7a1d17 }] },
  { x0: 4, x1: 22, h: 30, wall: 'stone', tint: 0x3b4148, style: 1, cell: [1.5, 3.7], win: [0.0, 1.0, 0.14, 0.97], lit: 0.24, frame: 0x16191c, faces: [0, 0, 1, 1], depth: 9, cornice: 0x1b1e22,
    shop: [{ name: '1180 Linden', light: 0xe8f1ff, fg: '#dfe8ff', lobby: true }] },
  { x0: 22, x1: 40, h: 22.6, wall: 'brickBuff', cell: [2.25, 3.1], win: [0.25, 0.75, 0.2, 0.82], lit: 0.5, frame: 0x2a2825, sill: 0xcdc3ad, faces: [1, 0, 1, 1], tank: true, cornice: 0x3c3934,
    shop: [{ name: 'Pizza', light: 0xffd9a8, fg: '#ffa24d', awning: 0x1f4d2e, light2: true }, { name: 'Flowers', light: 0xfff0f4, fg: '#ff9ccf' }] },
];

export function buildBuildings(ctx) {
  const { T, M, above } = ctx;
  const b = new Batcher();
  const r = rng(77);
  const shopLights = [];
  M.trimDark = M.trimDark || new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.6, metalness: 0.3 });

  DEFS.forEach((d, idx) => {
    const wall = T[d.wall];
    const style = d.style ?? 0;
    const roofY = d.h - 1.0;
    const common = { wall, wallScale: d.wall === 'stone' ? 3 : 2, frame: d.frame, sill: d.sill, seed: idx * 7.31 + 1, normalScale: d.wall === 'stone' ? 0.6 : 1 };
    // upper floors
    const upper = makeFacade({ ...common, bounds: [d.x0, d.x1, ZB, ZF], faces: d.faces, cell: d.cell, win: d.win, yRange: [GF, roofY - 0.2], depth: d.depth ?? 4.5, lit: d.lit, style, recess: style === 1 ? 0.06 : 0.14 });
    if (d.tint) upper.color.set(d.tint);
    const roofMat = M.roof;
    const ub = new THREE.Mesh(box(d.x0, d.x1, GF, roofY, ZB, ZF), [upper, upper, roofMat, upper, upper, upper]);
    ub.castShadow = ub.receiveShadow = true;
    above.add(ub);
    // parapet (same facade material, above the window rows)
    const pt = 0.3;
    const par = [[d.x0, d.x1, ZF - pt, ZF], [d.x0, d.x1, ZB, ZB + pt], [d.x0, d.x0 + pt, ZB, ZF], [d.x1 - pt, d.x1, ZB, ZF]];
    for (const [a, c, e, f] of par) { const m = new THREE.Mesh(box(a, c, roofY, d.h, e, f), upper); m.castShadow = m.receiveShadow = true; above.add(m); }
    // ground floor shopfronts
    const shops = d.shop;
    const totalW = d.x1 - d.x0, shopW = totalW / shops.reduce((s, sh) => s + (sh.w || 1), 0);
    let sx = d.x0;
    for (const sh of shops) {
      const w = shopW * (sh.w || 1);
      const gm = makeFacade({ ...common, bounds: [sx, sx + w, ZB, ZF], faces: [0, 0, 1, 0], cell: [w, GF], win: sh.lobby ? [0.04, 0.96, 0.02, 0.86] : [0.05, 0.95, 0.03, 0.74], yRange: [0, GF], depth: sh.lobby ? 9 : 6.5, lit: 1, style: 2, shopColor: new THREE.Color(sh.light).multiplyScalar(sh.lobby ? 1.0 : 1.25), frame: 0x1a1a1a, recess: 0.2, intensity: 1 });
      if (d.tint) gm.color.set(d.tint);
      const gb = new THREE.Mesh(box(sx, sx + w, 0, GF, ZB, ZF), gm);
      gb.castShadow = gb.receiveShadow = true;
      above.add(gb);
      // sign
      const tex = shopSign(sh.name, { fg: sh.fg, bg: '#0d0b0a', neon: !sh.lobby, font: sh.lobby ? 500 : 700 });
      const sm = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: sh.lobby ? 1.2 : 3.2, roughness: 0.4 });
      const sw = Math.min(w * 0.8, 7.5);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.62, 0.12), [M.trimDark, M.trimDark, M.trimDark, M.trimDark, sm, M.trimDark]);
      sign.position.set(sx + w / 2, 3.95, ZF + 0.08);
      above.add(sign);
      if (sh.awning) {
        const am = new THREE.MeshStandardMaterial({ color: sh.awning, roughness: 0.85, side: THREE.DoubleSide });
        const aw = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.04, 1.35), am);
        aw.position.set(sx + w / 2, 3.32, ZF + 0.62); aw.rotation.x = 0.32; aw.castShadow = true;
        const valance = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.28, 0.03), am);
        valance.position.set(sx + w / 2, 2.98, ZF + 1.27);
        above.add(aw, valance);
      }
      if (sh.light2) shopLights.push({ x: sx + w / 2, w: Math.min(w * 0.85, 8), color: sh.light });
      sx += w;
    }
    // belt course and cornice
    b.add(d.cornice === 0xc9c0ad ? 'stoneTrim' : 'trimDark', box(d.x0, d.x1, GF - 0.05, GF + 0.3, ZF, ZF + 0.18), { uv: 0.33 });
    const cz = 0.5;
    b.add(d.cornice === 0xc9c0ad ? 'stoneTrim' : 'trimDark', box(d.x0 + 0.01, d.x1 - 0.01, d.h - 0.7, d.h - 0.35, ZF, ZF + cz), { uv: 0.33 });
    b.add(d.cornice === 0xc9c0ad ? 'stoneTrim' : 'trimDark', box(d.x0 + 0.01, d.x1 - 0.01, d.h - 0.35, d.h - 0.2, ZF, ZF + cz + 0.12), { uv: 0.33 });

    // window AC units and fire escapes on walk-ups
    if (style === 0) {
      const [cw, ch] = d.cell;
      const nCols = Math.floor(totalW / cw), marg = (totalW - nCols * cw) / 2;
      const nRows = Math.floor((roofY - 0.2 - GF) / ch + 0.001);
      for (let j = 0; j < nRows; j++) for (let i = 0; i < nCols; i++) {
        if (r() > 0.14) continue;
        if (d.fire && i < 2) continue;
        const x = d.x0 + marg + (i + 0.5) * cw, y = GF + j * ch + d.win[2] * ch + 0.22;
        b.add('acUnit', box(x - 0.33, x + 0.33, y, y + 0.42, ZF - 0.05, ZF + 0.45), { uv: 1 });
      }
      if (d.fire) fireEscape(b, d.x0 + marg, cw, nRows, ch, d.win);
    }
    if (d.tower) {
      const t = d.tower;
      const tm = makeFacade({ ...common, bounds: [t.x0, t.x1, t.z0, t.z1], faces: [1, 1, 1, 1], cell: d.cell, win: d.win, yRange: [roofY + 0.4, t.h - 1.2], depth: 4.5, lit: d.lit * 0.9, style });
      const tb = new THREE.Mesh(box(t.x0, t.x1, roofY, t.h, t.z0, t.z1), [tm, tm, M.roof, tm, tm, tm]);
      tb.castShadow = tb.receiveShadow = true; above.add(tb);
      b.add('stoneTrim', box(t.x0 - 0.3, t.x1 + 0.3, t.h - 0.5, t.h, t.z0 - 0.3, t.z1 + 0.3), { uv: 0.33 });
      // stepped crown and spire with aircraft warning light
      b.add('stoneTrim', box(t.x0 + 2, t.x1 - 2, t.h, t.h + 2.6, t.z0 + 2, t.z1 - 2), { uv: 0.33 });
      b.add('stoneTrim', box(t.x0 + 3.5, t.x1 - 3.5, t.h + 2.6, t.h + 4.4, t.z0 + 3.5, t.z1 - 3.5), { uv: 0.33 });
      const cx = (t.x0 + t.x1) / 2, czz = (t.z0 + t.z1) / 2;
      b.add('metalDarkB', cylinderBetween(new THREE.Vector3(cx, t.h + 4.4, czz), new THREE.Vector3(cx, t.h + 11, czz), 0.12, 0.03, 8));
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff2010, emissiveIntensity: 30 }));
      beacon.position.set(cx, t.h + 11.1, czz); above.add(beacon);
      ctx.beacons = ctx.beacons || []; ctx.beacons.push(beacon.material);
    }
    if (d.tank) waterTank(b, d.x0 + (d.x1 - d.x0) * 0.62, roofY, ZF - 8.5);
    // roof clutter: bulkhead and HVAC
    b.add(d.wall === 'stone' ? 'stoneTrim' : 'bulkhead', box(d.x0 + 1.5, d.x0 + 4.5, roofY, roofY + 2.6, ZB + 4, ZB + 7.5), { uv: 0.5 });
    for (let k = 0; k < 2; k++) {
      const hx = d.x0 + 2 + r() * (d.x1 - d.x0 - 6), hz = ZB + 9 + r() * 6;
      b.add('metalDarkB', box(hx, hx + 1.8, roofY, roofY + 1.1, hz, hz + 1.2), { uv: 1 });
    }
  });

  M.acUnit = M.acUnit || new THREE.MeshStandardMaterial({ color: 0xc9c6bd, roughness: 0.55, metalness: 0.3 });
  M.bulkhead = M.bulkhead || new THREE.MeshStandardMaterial({ map: T.brickRed.map, normalMap: T.brickRed.normalMap, roughness: 0.9 });
  M.metalDarkB = M.metalDarkB || new THREE.MeshStandardMaterial({ color: 0x2c2f33, metalness: 0.6, roughness: 0.5 });
  M.tankWood = M.tankWood || (() => { const m = T.woodTank.map.clone(); m.rotation = Math.PI / 2; m.repeat.set(1, 6); m.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: m, roughness: 0.9 }); })();
  M.fireGrate = M.fireGrate || new THREE.MeshStandardMaterial({ color: 0x151617, metalness: 0.6, roughness: 0.6, alphaMap: barsAlpha(14, 0.4, 2), alphaTest: 0.5, side: THREE.DoubleSide });
  b.build(M, above, { default: { cast: true, receive: true } });

  // shop light spilling onto the sidewalk
  // (an additive glow decal on the paving instead of a real area light per shop)
  const glowTex = radialGlow(256, 0.0, 1.6);
  for (const s of shopLights) {
    const m = new THREE.MeshBasicMaterial({ map: glowTex, color: new THREE.Color(s.color).multiplyScalar(0.22), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const g = new THREE.Mesh(new THREE.PlaneGeometry(s.w * 1.25, 7.0), m);
    g.rotation.x = -Math.PI / 2; g.position.set(s.x, 0.158, ZF + 0.1); g.renderOrder = 4;
    above.add(g);
  }
}

function waterTank(b, x, y, z) {
  const legH = 2.6, r = 1.7, h = 3.4;
  for (const [dx, dz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) b.add('metalDarkB', box(x + dx - 0.1, x + dx + 0.1, y, y + legH, z + dz - 0.1, z + dz + 0.1));
  b.add('metalDarkB', box(x - 1.5, x + 1.5, y + legH - 0.15, y + legH, z - 1.5, z + 1.5));
  const tank = new THREE.CylinderGeometry(r, r * 1.04, h, 28, 1, false);
  tank.translate(x, y + legH + h / 2, z);
  b.add('tankWood', tank);
  const roof = new THREE.ConeGeometry(r * 1.06, 1.1, 28);
  roof.translate(x, y + legH + h + 0.55, z);
  b.add('metalDarkB', roof);
  for (let k = 0; k < 5; k++) {
    const ring = new THREE.TorusGeometry(r * 1.02 + k * 0.004, 0.025, 6, 32);
    ring.rotateX(Math.PI / 2); ring.translate(x, y + legH + 0.35 + k * 0.7, z);
    b.add('metalDarkB', ring);
  }
}

function fireEscape(b, x0, cw, nRows, ch, win) {
  const w = cw * 2 - 0.15, xa = x0 + 0.08, xb = xa + w, depth = 1.15;
  for (let j = 0; j < nRows; j++) {
    const y = GF + j * ch + win[2] * ch - 0.05;
    b.add('fireGrate', box(xa, xb, y, y + 0.03, ZF, ZF + depth), { uv: 1 });
    b.add('metalDarkB', box(xa, xb, y + 0.98, y + 1.02, ZF + depth - 0.03, ZF + depth));
    b.add('metalDarkB', box(xa, xb, y - 0.08, y, ZF + depth - 0.04, ZF + depth));
    for (const xx of [xa, xb - 0.03]) b.add('metalDarkB', box(xx, xx + 0.03, y + 0.98, y + 1.02, ZF, ZF + depth));
    for (let k = 0; k <= 8; k++) { const xx = xa + (w - 0.02) * k / 8; b.add('metalDarkB', box(xx, xx + 0.02, y, y + 1.0, ZF + depth - 0.03, ZF + depth - 0.01)); }
    for (const xx of [xa, xb - 0.03]) b.add('metalDarkB', box(xx, xx + 0.03, y, y + 1.0, ZF + 0.02, ZF + depth));
    // stair to the next landing
    if (j < nRows - 1) {
      const up = j % 2 === 0;
      const s0 = up ? xa + 0.3 : xb - 0.3, s1 = up ? xb - 0.9 : xa + 0.9;
      const g = new THREE.BoxGeometry(Math.hypot(s1 - s0, ch), 0.03, 0.55);
      g.rotateZ(Math.atan2(ch, s1 - s0));
      g.translate((s0 + s1) / 2, y + ch / 2, ZF + depth - 0.4);
      b.add('fireGrate', g, { uv: 1 });
    } else {
      // drop ladder on the lowest? (top landing gets a gooseneck to the roof)
    }
  }
  // drop ladder from the lowest landing
  const yl = GF + win[2] * ch - 0.05;
  for (const xx of [xb - 0.75, xb - 0.35]) b.add('metalDarkB', box(xx, xx + 0.03, yl - 2.3, yl, ZF + depth - 0.25, ZF + depth - 0.22));
  for (let k = 0; k < 7; k++) b.add('metalDarkB', box(xb - 0.75, xb - 0.32, yl - 2.2 + k * 0.32, yl - 2.18 + k * 0.32, ZF + depth - 0.25, ZF + depth - 0.22));
}
