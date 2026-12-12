// The subway station: cut-and-cover box with side platforms, two tracks, column rows,
// street stairs, fare control with working turnstiles, fluorescent lighting and signage.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Batcher, box, rectMinusHoles, spanMinus, cylinderBetween } from '../util/geo.js';
import { BLOCK, ST, STAIRS, RISER, TREAD, N1, N2, L1, LAND, Y_LAND, STAIR_LEN } from '../config.js';
import { stationTablet, blackSign, poster, dynamicCanvas } from '../util/signs.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildStation(ctx) {
  const { M } = ctx;
  const b = new Batcher();
  const X0 = BLOCK.x0, X1 = BLOCK.x1, Z1 = BLOCK.z1;
  const F = STAIRS.front, Bk = STAIRS.back;
  M.stairTread = M.stairTread || M.platform;

  // --- shell
  b.addBox({ top: 'trackbed', side: 'concrete', topOpts: { uv: 1 / 3 } }, X0, X1, ST.floorBot, ST.bed, ST.zBackOut, Z1, { uv: 0.25 });
  b.add('concrete', box(X0, X1, ST.bed, ST.roofTop, ST.zBackOut, ST.zBackIn), { uv: 0.25 });
  b.add('tile', box(X0, X1, ST.plat, ST.ceil, ST.zBackIn, ST.zBackIn + 0.03), { uv: 1 / 1.2 });
  b.add('band', box(X0, X1, ST.plat + 2.64, ST.plat + 3.0, ST.zBackIn + 0.03, ST.zBackIn + 0.045), { uv: 1 / 1.2, uvV: 1 / 0.36 });
  const roofHoles = [{ x0: F.xTop, x1: F.openEnd, z0: F.z0, z1: Z1 }, { x0: Bk.openEnd, x1: Bk.xTop, z0: Bk.z0, z1: Bk.z1 }];
  for (const [a, c, d, e] of rectMinusHoles(X0, X1, ST.zBackOut, Z1, roofHoles)) b.addBox({ bottom: 'ceiling', side: 'concrete' }, a, c, ST.ceil, ST.roofTop, d, e, { uv: 0.25 });

  // --- steel: transverse girders, longitudinal girders, columns
  const stairZ = (x) => {
    const holes = [];
    if (x > F.xTop - 0.3 && x < F.xTop + STAIR_LEN + 2.4) holes.push([F.z0 - 0.2, Z1]);
    if (x < Bk.xTop + 0.3 && x > Bk.xTop - STAIR_LEN - 2.4) holes.push([Bk.z0, Bk.z1 + 0.2]);
    return holes;
  };
  for (let x = X0 + 2.5; x < X1; x += 5) {
    for (const [z0, z1] of spanMinus(ST.zBackIn + 0.03, Z1, stairZ(x))) b.add('colPaint', box(x - 0.13, x + 0.13, ST.ceil - 0.38, ST.ceil, z0, z1), { uv: 0.5 });
  }
  for (const zc of [ST.colZ, ST.colPF, ST.colPB]) b.add('colPaint', box(X0, X1, ST.ceil - 0.46, ST.ceil - 0.38, zc - 0.18, zc + 0.18), { uv: 0.5 });
  const hCol = (x, zc, y0) => {
    b.add('colPaint', box(x - 0.17, x + 0.17, y0, ST.ceil - 0.46, zc - 0.17, zc - 0.13), { uv: 0.5 });
    b.add('colPaint', box(x - 0.17, x + 0.17, y0, ST.ceil - 0.46, zc + 0.13, zc + 0.17), { uv: 0.5 });
    b.add('colPaint', box(x - 0.02, x + 0.02, y0, ST.ceil - 0.46, zc - 0.13, zc + 0.13), { uv: 0.5 });
  };
  for (let x = X0 + 2.5; x < X1; x += 5) { hCol(x, ST.colZ, ST.bed); b.add('concrete', box(x - 0.3, x + 0.3, ST.bed, ST.bed + 0.22, ST.colZ - 0.3, ST.colZ + 0.3), { uv: 0.25 }); }
  const platCols = [];
  for (let x = -36; x <= 36; x += 9) { hCol(x, ST.colPF, ST.plat); hCol(x, ST.colPB, ST.plat); platCols.push(x); }
  ctx.platformColumns = platCols;

  // --- platforms with coping and tactile strip
  b.addBox({ top: 'platform', side: 'concreteDark', topOpts: { uv: 0.25 } }, X0, X1, ST.bed, ST.plat, ST.edgeF, Z1, { uv: 0.25 });
  b.addBox({ top: 'platform', side: 'concreteDark', topOpts: { uv: 0.25 } }, X0, X1, ST.bed, ST.plat, ST.zBackIn, ST.edgeB, { uv: 0.25 });
  b.add('coping', box(X0, X1, ST.plat, ST.plat + 0.004, ST.edgeF, ST.edgeF + 0.3), { uv: 0.25 });
  b.add('tactile', box(X0, X1, ST.plat, ST.plat + 0.006, ST.edgeF + 0.3, ST.edgeF + 0.9), { uv: 1 / 0.6 });
  b.add('coping', box(X0, X1, ST.plat, ST.plat + 0.004, ST.edgeB - 0.3, ST.edgeB), { uv: 0.25 });
  b.add('tactile', box(X0, X1, ST.plat, ST.plat + 0.006, ST.edgeB - 0.9, ST.edgeB - 0.3), { uv: 1 / 0.6 });

  // --- track: ties, running rails (polished heads), third rail with cover board
  for (const [zc, side] of [[ST.trackW, 1], [ST.trackE, -1]]) {
    for (let x = X0 + 0.3; x < X1; x += 0.65) b.add('tie', box(x - 0.12, x + 0.12, ST.bed, ST.bed + 0.16, zc - 1.25, zc + 1.25), { uv: 1 });
    for (const s of [-1, 1]) {
      const rc = zc + s * 0.7525;
      b.add('rail', box(X0, X1, ST.bed + 0.16, ST.bed + 0.18, rc - 0.07, rc + 0.07));
      b.add('rail', box(X0, X1, ST.bed + 0.18, ST.tor - 0.045, rc - 0.009, rc + 0.009));
      b.add('railHead', box(X0, X1, ST.tor - 0.045, ST.tor, rc - 0.036, rc + 0.036));
    }
    const tz = zc + side * 1.45;
    for (let x = X0 + 1; x < X1; x += 3) b.add('steel', box(x - 0.08, x + 0.08, ST.bed, ST.bed + 0.32, tz - 0.08, tz + 0.08));
    b.add('rail', box(X0, X1, ST.bed + 0.32, ST.bed + 0.4, tz - 0.04, tz + 0.04));
    b.add('tie', box(X0, X1, ST.bed + 0.48, ST.bed + 0.51, tz - 0.12 + side * 0.04, tz + 0.18 + side * 0.04), { uv: 1 });
  }

  // --- stairs
  const stair = (S) => {
    const d = S.dir, xAt = (dx) => S.xTop + d * dx;
    const mass = (dx0, dx1, top) => { const a = xAt(dx0), c = xAt(dx1); b.addBox({ top: 'stairTread', side: 'concrete', topOpts: { uv: 0.25 } }, Math.min(a, c), Math.max(a, c), ST.plat, top, S.z0, S.z1, { uv: 0.25 }); };
    const nose = (dx, top) => { const a = xAt(dx - 0.05), c = xAt(dx); b.add('nosing', box(Math.min(a, c), Math.max(a, c), top, top + 0.006, S.z0 + 0.04, S.z1 - 0.04)); };
    for (let k = 0; k < N1; k++) { const top = 0.15 - (k + 1) * RISER; mass(k * TREAD, (k + 1) * TREAD, top); nose((k + 1) * TREAD, top); }
    mass(L1, L1 + LAND, Y_LAND);
    for (let k = 0; k < N2; k++) { const dx = L1 + LAND + k * TREAD, top = Y_LAND - (k + 1) * RISER; mass(dx, dx + TREAD, top); if (k < N2 - 1) nose(dx + TREAD, top); }
    // handrails
    for (const z of [S.z0 + 0.06, S.z1 - 0.06]) {
      const pts = [V(xAt(0), 0.15 + 0.92, z), V(xAt(L1), Y_LAND + 0.92, z), V(xAt(L1 + LAND), Y_LAND + 0.92, z), V(xAt(STAIR_LEN), ST.plat + 0.92, z)];
      for (let i = 0; i < 3; i++) b.add('steelRail', cylinderBetween(pts[i], pts[i + 1], 0.025, 0.025, 8));
      for (let dx = 0.3; dx < STAIR_LEN; dx += 1.6) {
        const y = dx < L1 ? 0.15 - (dx / TREAD) * RISER : dx < L1 + LAND ? Y_LAND : Y_LAND - ((dx - L1 - LAND) / TREAD) * RISER;
        b.add('steelRail', cylinderBetween(V(xAt(dx), y - 0.1, z), V(xAt(dx), y + 0.92, z), 0.02, 0.02, 6));
      }
    }
    // tiled enclosure between stair and platform (paid side)
    const wz0 = d > 0 ? S.z0 - 0.2 : S.z1, wz1 = d > 0 ? S.z0 : S.z1 + 0.2;
    b.add('tile', box(Math.min(S.xTop, S.gateX), Math.max(S.xTop, S.gateX), ST.plat, ST.ceil, wz0, wz1), { uv: 1 / 1.2 });
  };
  M.steelRail = M.steelRail || new THREE.MeshStandardMaterial({ color: 0xb7bcc2, metalness: 1, roughness: 0.3, envMap: ctx.env.station });
  stair(F); stair(Bk);

  // --- fluorescent fixtures
  const fixRows = [15.3, 19.1, 1.4, 5.8];
  for (const z of fixRows) for (let x = X0 + 1.2; x < X1 - 0.6; x += 2.4) {
    if (z === 19.1 && x > F.xTop - 0.6 && x < F.gateX) continue;
    b.add('fixtureHousing', box(x - 0.62, x + 0.62, ST.ceil - 0.58, ST.ceil - 0.5, z - 0.13, z + 0.13));
    b.add('fixture', box(x - 0.58, x + 0.58, ST.ceil - 0.6, ST.ceil - 0.58, z - 0.08, z + 0.08));
  }
  for (let x = X0 + 2.5; x < X1; x += 10) b.add('fixture', box(x - 0.4, x + 0.4, ST.ceil - 0.52, ST.ceil - 0.48, ST.colZ - 0.05, ST.colZ + 0.05));
  // ceiling conduits
  for (let i = 0; i < 3; i++) b.add('steel', cylinderBetween(V(X0, ST.ceil - 0.15 - i * 0.12, -1.25), V(X1, ST.ceil - 0.15 - i * 0.12, -1.25), 0.04, 0.04, 8));

  // --- benches
  const bench = (x, z, facing) => {
    b.add('woodBench', box(x - 1.0, x + 1.0, ST.plat + 0.42, ST.plat + 0.47, z - 0.22, z + 0.22), { uv: 1 });
    b.add('woodBench', box(x - 1.0, x + 1.0, ST.plat + 0.55, ST.plat + 0.9, z - facing * 0.22 - 0.03, z - facing * 0.22 + 0.03), { uv: 1 });
    for (const dx of [-0.8, 0.8]) b.add('steel', box(x + dx - 0.04, x + dx + 0.04, ST.plat, ST.plat + 0.42, z - 0.2, z + 0.2));
  };
  for (const x of [5, 23, 31]) bench(x, 18.9, -1);
  for (const x of [-29, -7, 1]) bench(x, 2.0, 1);
  // trash cans
  for (const [x, z] of [[13, 18.6], [-15, 2.3], [-33, 18.6]]) b.add('steel', cylinderBetween(V(x, ST.plat, z), V(x, ST.plat + 0.8, z), 0.24, 0.27, 14));

  // --- fare control housings
  const housings = (S, zs) => { for (const [z0, z1] of zs) { b.add('stainlessT', box(S.gateX - 0.45, S.gateX + 0.45, ST.plat, ST.plat + 0.98, z0, z1)); b.add('steel', box(S.gateX - 0.47, S.gateX + 0.47, ST.plat + 0.98, ST.plat + 1.02, z0 - 0.01, z1 + 0.01)); } };
  M.stainlessT = M.stainlessT || M.stainless;
  housings(F, [[20.2, 20.275], [21.025, 21.175], [21.925, 22.0]]);
  housings(Bk, [[-1.5, -1.425], [-0.675, -0.525], [0.225, 0.3]]);

  const meshes = b.build(M, ctx.under, { default: { cast: true, receive: true }, fixture: { cast: false }, tile: { cast: true, receive: true } });

  ctx.turnstiles = {
    front: { in: makeTurnstile(ctx, F.gateX, F.laneDown, 1), out: makeTurnstile(ctx, F.gateX, F.laneUp, -1) },
    back: { in: makeTurnstile(ctx, Bk.gateX, Bk.laneDown, -1), out: makeTurnstile(ctx, Bk.gateX, Bk.laneUp, 1) },
  };

  addSigns(ctx);
  addLights(ctx);
  ctx.signals = { E: makeSignal(ctx, 38.6, ST.colZ + 0.3, -1), W: makeSignal(ctx, -38.6, ST.colZ - 0.3, 1) };
  return meshes;
}

// tripod turnstile: rotor axis inclined 45 degrees in the direction of travel; one arm bars the lane.
function makeTurnstile(ctx, x, laneZ, dir) {
  const pivot = new THREE.Group();
  pivot.position.set(x, ST.plat + 0.9, laneZ - 0.37);
  const axis = new THREE.Vector3(dir, 1, 0).normalize();
  pivot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
  const rotor = new THREE.Group();
  pivot.add(rotor);
  const armMat = ctx.M.steelRail;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 14), armMat);
  rotor.add(hub);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), armMat);
    arm.geometry.translate(0, 0.25, 0); arm.geometry.rotateZ(-Math.PI / 2);
    arm.rotation.y = a; rotor.add(arm);
  }
  // find rest angle so arm 0 points across the lane (+z)
  const local = new THREE.Vector3(0, 0, 1).applyQuaternion(pivot.quaternion.clone().invert());
  const rest = Math.atan2(-local.z, local.x);
  rotor.rotation.y = rest;
  ctx.under.add(pivot);
  const st = { angle: rest, target: rest };
  return {
    push() { st.target += (Math.PI * 2) / 3; },
    update(dt) { st.angle += (st.target - st.angle) * Math.min(1, dt * 6); rotor.rotation.y = st.angle; },
  };
}

function addSigns(ctx) {
  const { under } = ctx;
  const tablet = stationTablet('Linden Av');
  const tabMat = new THREE.MeshStandardMaterial({ map: tablet, roughness: 0.3, envMap: ctx.env.station, envMapIntensity: 0.8 });
  const zW = ST.zBackIn + 0.05;
  for (const x of [-33, -18, -3, 31]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.85), tabMat);
    m.position.set(x, ST.plat + 2.82, zW); under.add(m);
  }
  // lightbox posters on the back wall and the front stair enclosure
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2a2d31, metalness: 0.7, roughness: 0.4, envMap: ctx.env.station });
  const posters = [[-25.5, zW, 0], [-10.5, zW, 1], [4.5, zW, 2], [36, zW, 3], [-21, 19.99, 4], [-15.2, 19.99, 5]];
  for (const [x, z, i] of posters) {
    const t = poster(i);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.8), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 1.4, roughness: 0.15, envMap: ctx.env.station }));
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.92, 0.06), frameMat);
    const back = z > 10;
    m.position.set(x, ST.plat + 1.65, back ? z - 0.035 : z + 0.035); fr.position.set(x, ST.plat + 1.65, z);
    if (back) m.rotation.y = Math.PI;
    under.add(m, fr);
  }
  // hanging direction signs (double sided, backlit)
  const signE = blackSign(['Eastbound', 'to Harbor Terminal'], 1024, 192, 'right');
  const signW = blackSign(['Westbound', 'to Northgate'], 1024, 192, 'left');
  const hang = (tex, x, z, ry) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 1.1, roughness: 0.5 });
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.49), mat); p1.position.z = 0.03;
    const p2 = p1.clone(); p2.rotation.y = Math.PI; p2.position.z = -0.03;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.53, 0.05), frameMat);
    for (const dx of [-1.0, 1.0]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 6), frameMat); rod.position.set(dx, 0.46, 0); g.add(rod); }
    g.add(body, p1, p2); g.position.set(x, ST.ceil - 0.9, z); g.rotation.y = ry; under.add(g);
  };
  hang(signE, 10, 17.4, Math.PI / 2); hang(signE, -28, 17.4, Math.PI / 2);
  hang(signW, -14, 3.0, Math.PI / 2); hang(signW, 22, 3.0, Math.PI / 2);
  // column plates facing the tracks
  const plate = blackSign(['Linden Av'], 512, 128);
  const plMat = new THREE.MeshStandardMaterial({ map: plate, roughness: 0.4 });
  for (const x of ctx.platformColumns) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.225), plMat);
    p.position.set(x, ST.plat + 2.0, ST.colPB + 0.18); under.add(p);
    const q = p.clone(); q.position.set(x, ST.plat + 2.0, ST.colPF - 0.18); q.rotation.y = Math.PI; under.add(q);
  }
  // station clock (real hands, sim time)
  const clock = dynamicCanvas(256, 256);
  const cm = new THREE.MeshStandardMaterial({ map: clock.tex, emissiveMap: clock.tex, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.3 });
  const cg = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.32, 40), cm); face.position.z = 0.051;
  const face2 = face.clone(); face2.rotation.y = Math.PI; face2.position.z = -0.051;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 40), frameMat); rim.rotation.x = Math.PI / 2;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), frameMat); rod.position.y = 0.6;
  cg.add(rim, face, face2, rod); cg.position.set(-1.5, ST.ceil - 0.9, 16.0); under.add(cg);
  let lastMin = -1;
  ctx.updateClock = (h, m) => {
    if (m === lastMin) return; lastMin = m;
    const c = clock.ctx, S = 256;
    c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, S, S);
    c.save(); c.translate(S / 2, S / 2);
    c.fillStyle = '#111';
    for (let k = 0; k < 60; k++) { c.save(); c.rotate(k / 60 * Math.PI * 2); c.fillRect(-1.5, -118, 3, k % 5 ? 8 : 20); c.restore(); }
    const hand = (a, len, w) => { c.save(); c.rotate(a); c.fillRect(-w / 2, -len, w, len + 14); c.restore(); };
    hand(((h % 12) + m / 60) / 12 * Math.PI * 2, 62, 9);
    hand(m / 60 * Math.PI * 2, 98, 6);
    c.beginPath(); c.arc(0, 0, 7, 0, Math.PI * 2); c.fill();
    c.restore();
    clock.update();
  };
}

function addLights(ctx) {
  RectAreaLightUniformsLib.init();
  const lights = [];
  const mk = (w, h, x, y, z, intensity, color = 0xeef3ff) => {
    const l = new THREE.RectAreaLight(color, intensity, w, h);
    l.position.set(x, y, z); l.rotation.x = -Math.PI / 2;
    ctx.scene.add(l); lights.push(l);
  };
  mk(80, 4.4, 0, ST.ceil - 0.62, 17.6, 3.0);
  mk(80, 5.6, 0, ST.ceil - 0.62, 3.4, 3.0);
  mk(80, 2.4, 0, ST.ceil - 0.62, 10.6, 1.4);
  ctx.stationLights = lights;
}

// trackside starter signal: two-aspect lamp head on a short post
function makeSignal(ctx, x, z, facing) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.6, 0.22), ctx.M.steel);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 8), ctx.M.steel); post.position.y = -1.25;
  const red = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff2a1a, emissiveIntensity: 20 });
  const green = new THREE.MeshStandardMaterial({ color: 0x003318, emissive: 0x19ff7a, emissiveIntensity: 0 });
  const lr = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), red); lr.position.set(0, 0.13, 0.112);
  const lg = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), green); lg.position.set(0, -0.13, 0.112);
  g.add(body, post, lr, lg);
  g.position.set(x, ST.tor + 1.7, z); g.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
  ctx.under.add(g);
  return { set(clear) { red.emissiveIntensity = clear ? 0 : 20; green.emissiveIntensity = clear ? 20 : 0; } };
}
