// The slab: soil strata, road and sidewalk build-up, kerbs, markings, buried utilities.
import * as THREE from 'three';
import { Batcher, box, rectMinusHoles, cylinderBetween } from '../util/geo.js';
import { BLOCK, ROAD, SWF, SWB, ST, STAIRS, MANHOLES } from '../config.js';
import { manholeTex } from '../util/signs.js';

export function buildGround(ctx) {
  const { M } = ctx;
  const X0 = BLOCK.x0, X1 = BLOCK.x1;
  const under = new Batcher(), surf = new Batcher();
  const soilV = (y) => (y - BLOCK.yBot) / (0 - BLOCK.yBot);
  const soil = (x0, x1, y0, y1, z0, z1) => under.add('soil', box(x0, x1, y0, y1, z0, z1), { uv: 1 / 16, uvV: 1, vMode: soilV });

  const F = STAIRS.front, Bk = STAIRS.back;
  // stairwell voids through the upper soil (include the rim walls)
  const holesSoil = [
    { x0: F.xTop, x1: F.openEnd + 0.2, z0: F.z0 - 0.2, z1: BLOCK.z1 },
    { x0: Bk.openEnd - 0.2, x1: Bk.xTop, z0: Bk.z0 - 0.2, z1: Bk.z1 + 0.2 },
  ];
  const holesTop = [
    { x0: F.xTop, x1: F.openEnd, z0: F.z0, z1: BLOCK.z1 },
    { x0: Bk.openEnd, x1: Bk.xTop, z0: Bk.z0, z1: Bk.z1 },
  ];

  // --- deep soil
  soil(X0, X1, BLOCK.yBot, ST.floorBot, BLOCK.z0, BLOCK.z1);
  soil(X0, X1, ST.floorBot, 0, BLOCK.z0, SWB.z0);                 // under the buildings
  soil(X0, X1, ST.floorBot, -0.5, SWB.z0, ST.zBackOut);           // behind the station wall
  // above the station roof, three bands with different tops
  const bands = [
    [ST.zBackOut, SWB.z1 - 0.2, -0.5],
    [ROAD.z0, ROAD.z1, -0.7],
    [ROAD.z1, BLOCK.z1, -0.5],
  ];
  for (const [z0, z1, top] of bands) {
    for (const [a, b, c, d] of rectMinusHoles(X0, X1, z0, z1, holesSoil)) soil(a, b, ST.roofTop, top, c, d);
  }
  // under the back kerb strip (between band 0 and road)
  for (const [a, b, c, d] of rectMinusHoles(X0, X1, SWB.z1 - 0.2, ROAD.z0, holesSoil)) soil(a, b, ST.roofTop, -0.5, c, d);

  // stairwell rim walls between roof and sidewalk base
  const rim = (x0, x1, z0, z1) => under.add('concrete', box(x0, x1, ST.roofTop, -0.5, z0, z1), { uv: 0.25 });
  rim(F.xTop, F.openEnd + 0.2, F.z0 - 0.2, F.z0);
  rim(F.openEnd, F.openEnd + 0.2, F.z0, BLOCK.z1);
  rim(Bk.openEnd - 0.2, Bk.xTop, Bk.z1, Bk.z1 + 0.2);
  rim(Bk.openEnd - 0.2, Bk.xTop, Bk.z0 - 0.2, Bk.z0);
  rim(Bk.openEnd - 0.2, Bk.openEnd, Bk.z0, Bk.z1);

  // --- road build-up
  surf.addBox({ top: 'road', side: 'asphaltSec', topOpts: { uv: 1 / 6 } }, X0, X1, -0.12, 0, ROAD.z0, ROAD.z1, { uv: 1 });
  under.add('gravel', box(X0, X1, -0.7, -0.12, ROAD.z0, ROAD.z1), { uv: 1 });

  // --- sidewalks (slab + base), kerbs
  const walk = (z0, z1) => {
    for (const [a, b, c, d] of rectMinusHoles(X0, X1, z0, z1, holesTop)) {
      surf.addBox({ top: 'sidewalk', side: 'concrete', topOpts: { uv: 1 / 4.5 } }, a, b, -0.15, SWF.y, c, d, { uv: 0.25 });
      under.add('gravel', box(a, b, -0.5, -0.15, c, d), { uv: 1 });
    }
  };
  walk(ROAD.z1 + 0.2, BLOCK.z1);
  walk(SWB.z0, SWB.z1 - 0.2);
  surf.add('curb', box(X0, X1, -0.5, SWF.y, ROAD.z1, ROAD.z1 + 0.2), { uv: 1 });
  surf.add('curb', box(X0, X1, -0.5, SWB.y, SWB.z1 - 0.2, SWB.z1), { uv: 1 });

  // --- markings (thin paint strips)
  const paint = (k, x0, x1, z0, z1) => surf.add(k, box(x0, x1, 0.0, 0.004, z0, z1), { uv: 0.5 });
  paint('markingY', X0, X1, 8.84, 8.96); paint('markingY', X0, X1, 9.04, 9.16);
  for (const zl of [5.5, 12.5]) for (let x = X0 + 1; x < X1 - 1; x += 12) {
    const a = x, b = Math.min(x + 3, X1);
    if (b > 1 && a < 7.6) continue;
    paint('marking', a, b, zl - 0.06, zl + 0.06);
  }
  paint('marking', 0.45, 0.95, 9.2, ROAD.z1 - 0.1);
  paint('marking', 7.05, 7.55, ROAD.z0 + 0.1, 8.8);
  for (let k = 0; k < 12; k++) { const z0 = 2.35 + k * 1.2; paint('marking', 2.0, 6.0, z0, z0 + 0.6); }

  const um = under.build(M, ctx.under, { soil: { cast: true, receive: true } });
  const sm = surf.build(M, ctx.ground);
  if (sm.road) sm.road.castShadow = false;
  for (const k of ['marking', 'markingY']) if (sm[k]) sm[k].castShadow = false;

  // --- manholes
  const mhMat = new THREE.MeshStandardMaterial({ map: manholeTex(), color: 0xffffff, metalness: 0.6, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  for (const m of MANHOLES) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), mhMat);
    disc.rotation.x = -Math.PI / 2; disc.position.set(m.x, 0.006, m.z);
    disc.receiveShadow = true;
    ctx.ground.add(disc);
  }

  buildUtilities(ctx);
  return { under: um, surf: sm };
}

function buildUtilities(ctx) {
  const { M } = ctx;
  const b = new Batcher();
  const E = 40.02;
  const pipes = [
    // [z, y, r, material, along]
    { z: 17.0, y: -1.15, r: 0.21, m: 'pipeIron' },
    { z: 18.45, y: -0.95, r: 0.12, m: 'pipeGas' },
    { z: 1.15, y: -1.1, r: 0.2, m: 'pipeSteam' },
    { z: -0.9, y: -1.05, r: 0.1, m: 'pipeIron', skipBack: true },
  ];
  M.pipeGas = M.pipeGas || new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.55, metalness: 0.1 });
  M.pipeSteam = M.pipeSteam || new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.4, metalness: 0.8 });
  M.conduit = M.conduit || new THREE.MeshStandardMaterial({ color: 0xd8742a, roughness: 0.6 });
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const runX = (z, y, r, m, x0 = -E, x1 = E) => {
    b.add(m, cylinderBetween(v(x0, y, z), v(x1, y, z), r, r, 20, false));
    for (const x of [x0, x1]) if (Math.abs(Math.abs(x) - E) < 0.01) {
      const d = new THREE.CircleGeometry(r * 0.82, 20);
      d.rotateY(x > 0 ? Math.PI / 2 : -Math.PI / 2); d.translate(x + Math.sign(x) * 0.002, y, z);
      b.add('pipeVoid', d);
    }
  };
  for (const p of pipes) {
    if (p.skipBack) { runX(p.z, p.y, p.r, p.m, -E, 13.9); continue; }
    runX(p.z, p.y, p.r, p.m);
  }
  // duct bank under the front sidewalk: concrete envelope + conduits showing at both ends
  b.add('concrete', box(-E + 0.006, E - 0.006, -1.48, -0.86, 18.95, 19.85), { uv: 0.25 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) runX(19.12 + i * 0.28, -1.32 + j * 0.3, 0.075, 'conduit');
  // telecom bundle under the road
  for (let i = 0; i < 4; i++) runX(5.0 + (i % 2) * 0.16, -1.25 + Math.floor(i / 2) * 0.16, 0.06, 'conduit');
  // brick sewer behind the station
  runX(-4.2, -3.4, 0.65, 'pipeIron');
  // service laterals cut by the front face
  for (const x of [-31, 4, 27]) {
    b.add('pipeIron', cylinderBetween(v(x, -1.0, 17.1), v(x, -1.0, 22.02), 0.07, 0.07, 14, false));
    const d = new THREE.CircleGeometry(0.055, 14); d.translate(x, -1.0, 22.024); b.add('pipeVoid', d);
  }
  b.build(M, ctx.under, { default: { cast: false, receive: true } });
}
