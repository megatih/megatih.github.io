import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeTextures, makeMaterials, clipPlanes } from './mats.js';
import { buildEnvironments, backgroundTexture, addSkyLights } from './world/env.js';
import { buildGround } from './world/ground.js';
import { buildStation } from './world/station.js';
import { buildBuildings } from './world/buildings.js';
import { buildProps } from './world/props.js';
import { SignalCycle } from './sim/signal.js';
import { Train } from './sim/train.js';
import { Traffic } from './sim/traffic.js';
import { Peds } from './sim/peds.js';
import { makeRain, makeSplashes } from './fx/rain.js';
import { Steam } from './fx/steam.js';
import { StreetReflection } from './fx/reflection.js';
import { Post } from './fx/post.js';
import { shared } from './shaders/wet.js';
import { CityAudio } from './audio.js';

const $ = (s) => document.querySelector(s);
const ldStep = $('#ld-step'), ldFill = $('#ld-fill');
const progress = (f, msg) => { ldFill.style.width = `${Math.round(f * 100)}%`; if (msg) ldStep.textContent = msg; };
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));

const QUALITY = {
  high: { maxPR: 1.75, minPR: 0.75, samples: 4, ao: true, lampShadows: 3, rain: 16000, refl: 0.5, moonMap: 4096, shadowEvery: 1 },
  balanced: { maxPR: 1.25, minPR: 0.6, samples: 2, ao: false, lampShadows: 0, rain: 10000, refl: 0.4, moonMap: 2048, shadowEvery: 2 },
  low: { maxPR: 0.9, minPR: 0.5, samples: 0, ao: false, lampShadows: 0, rain: 5000, refl: 0.3, moonMap: 2048, shadowEvery: 3 },
};
// pick a starting preset from the GPU: integrated / mobile parts start lower
function detectQuality(renderer) {
  const gl = renderer.getContext();
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
  if (matchMedia('(max-width: 760px), (pointer: coarse)').matches || /mali|adreno|powervr|swiftshader|llvmpipe|software/.test(name)) return 'low';
  // known-strong GPUs start on High; everything else starts Balanced and adapts
  if (/apple m\d|rtx|radeon rx [5-9]\d{3}|radeon pro w?[5-9]\d{3}|arc a\d/.test(name)) return 'high';
  return 'balanced';
}

// camera on a sphere around a target: azimuth from +z towards +x, elevation, distance (degrees, m)
function sph(t, az, el, d) {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  return { target: t, pos: [t[0] + d * Math.sin(a) * Math.cos(e), t[1] + d * Math.sin(e), t[2] + d * Math.cos(a) * Math.cos(e)] };
}
const VIEWS = {
  overview: sph([8, 7, 3], 58, 15, 150),
  street: { target: [3, 2.2, 9], pos: [-19, 5.2, 31] },
  platform: { target: [-8, -4.4, 12.5], pos: [30, -3.75, 19.4] },
  section: { target: [36, -3.6, 6], pos: [80, 4, 36] },
};

async function main() {
  const canvas = $('#scene');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  } catch (e) {
    ldStep.textContent = 'WebGL 2 is not available in this browser.';
    throw e;
  }
  let qName = new URLSearchParams(location.search).get('q') || detectQuality(renderer);
  if (!QUALITY[qName]) qName = 'balanced';
  let Q = QUALITY[qName];
  let pr = Math.min(window.devicePixelRatio, Q.maxPR);
  renderer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false; // updated once per frame in the loop
  scene.background = backgroundTexture();
  const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.3, 900);

  progress(0.02, 'Painting materials…');
  const T = await makeTextures((f, m) => progress(0.02 + f * 0.5, m));
  performance.mark('textures');
  progress(0.54, 'Lighting the sky…'); await frame();
  const env = buildEnvironments(renderer);
  scene.environment = env.city;
  scene.environmentIntensity = 0.45;
  renderer.clippingPlanes = clipPlanes;
  const M = makeMaterials(T, env);

  const ctx = {
    scene, renderer, camera, T, M, env,
    under: new THREE.Group(), ground: new THREE.Group(), above: new THREE.Group(), dyn: new THREE.Group(), fx: new THREE.Group(),
  };
  ctx.under.name = 'under'; ctx.ground.name = 'ground'; ctx.above.name = 'above'; ctx.dyn.name = 'dyn'; ctx.fx.name = 'fx';
  scene.add(ctx.under, ctx.ground, ctx.above, ctx.dyn, ctx.fx);
  const sky = addSkyLights(scene);

  progress(0.58, 'Digging the station…'); await frame();
  buildGround(ctx);
  buildStation(ctx);
  progress(0.66, 'Raising the buildings…'); await frame();
  buildBuildings(ctx);
  buildProps(ctx);
  progress(0.72, 'Starting the trains…'); await frame();

  const signal = new SignalCycle();
  const trains = [new Train(ctx, 'E', 8), new Train(ctx, 'W', 50)];
  const traffic = new Traffic(ctx, signal);
  progress(0.76, 'Sending people out…'); await frame();
  const peds = new Peds(ctx, signal, trains);
  const steam = new Steam(ctx, traffic);
  let rain = makeRain(Q.rain);
  const splashes = makeSplashes();
  ctx.fx.add(rain, splashes);
  ctx.fairy.material.uniforms.uScale.value = innerHeight * pr * 0.5;

  // shadows: the moon and (by quality) the nearest street lamps
  const applyShadowQuality = () => {
    sky.moon.shadow.mapSize.set(Q.moonMap, Q.moonMap);
    if (sky.moon.shadow.map) { sky.moon.shadow.map.dispose(); sky.moon.shadow.map = null; }
    ctx.lamps.forEach((l, i) => {
      const want = i < Q.lampShadows;
      if (l.castShadow !== want) { l.castShadow = want; if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } }
    });
  };
  applyShadowQuality();

  // only the street, kerbs and the cut faces of the slab need to cast moon shadows below ground
  ctx.under.traverse((o) => { if (o.isMesh && !/roof|slab|ceiling/i.test(o.name)) o.castShadow = false; });
  const refl = new StreetReflection(renderer, scene, [ctx.under, ctx.ground, ctx.fx]);
  refl.scale = Q.refl;
  const post = new Post(renderer, scene, camera, { samples: Q.samples, ao: Q.ao });

  // camera + controls
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.zoomToCursor = true;
  controls.minDistance = 4;
  controls.maxDistance = 230;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.autoRotateSpeed = 0.35;
  const setView = (v, instant) => {
    const V = VIEWS[v];
    const to = { pos: new THREE.Vector3(...V.pos), target: new THREE.Vector3(...V.target) };
    if (instant) { camera.position.copy(to.pos); controls.target.copy(to.target); controls.update(); return; }
    flight = { from: { pos: camera.position.clone(), target: controls.target.clone() }, to, t: 0, d: 2.2 };
  };
  let flight = null;
  setView('overview', true);
  // open slightly further out and glide in
  camera.position.sub(controls.target).multiplyScalar(1.35).add(controls.target);
  flight = { from: { pos: camera.position.clone(), target: controls.target.clone() }, to: { pos: new THREE.Vector3(...VIEWS.overview.pos), target: new THREE.Vector3(...VIEWS.overview.target) }, t: 0, d: 3.2 };
  controls.addEventListener('start', () => { flight = null; });

  const resize = () => {
    const w = innerWidth, h = innerHeight;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    post.setSize(w, h, pr);
    refl.setSize(w * pr, h * pr);
    ctx.fairy.material.uniforms.uScale.value = h * pr * 0.5;
    splashes.material.uniforms.uScale.value = h * pr * 0.5;
  };
  addEventListener('resize', resize);
  resize();

  performance.mark('built');
  progress(0.82, 'Compiling shaders…'); await frame();
  scene.updateMatrixWorld();
  peds.writeInstances(); traffic.writeInstances();
  try { await renderer.compileAsync(scene, camera); } catch (e) { console.warn(e); }
  progress(0.96, 'Opening the block…'); await frame();

  // ---------------------------------------------------------------- UI
  const audio = new CityAudio();
  let timeScale = 1, rainOn = true;
  const toggle = (btn, on) => { btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', String(on)); };
  document.querySelectorAll('#views button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('#views button').forEach((x) => x.classList.toggle('on', x === b));
    setView(b.dataset.view);
  }));
  $('#t-rain').addEventListener('click', (e) => {
    rainOn = !rainOn; toggle(e.currentTarget, rainOn);
    rain.visible = splashes.visible = rainOn; shared.uRain.value = rainOn ? 1 : 0; peds.rain = rainOn;
  });
  $('#t-orbit').addEventListener('click', (e) => { controls.autoRotate = !controls.autoRotate; toggle(e.currentTarget, controls.autoRotate); });
  $('#t-slow').addEventListener('click', (e) => { timeScale = timeScale === 1 ? 0.25 : 1; toggle(e.currentTarget, timeScale !== 1); });
  $('#t-sound').addEventListener('click', (e) => { if (audio.on) audio.stop(); else audio.start(); toggle(e.currentTarget, audio.on); });
  const setQuality = (name) => {
    qName = name; Q = QUALITY[name];
    document.querySelectorAll('#quality button').forEach((x) => x.classList.toggle('on', x.dataset.q === name));
    pr = Math.min(window.devicePixelRatio, Q.maxPR);
    post.gtao.enabled = Q.ao;
    post.setSamples(Q.samples);
    refl.scale = Q.refl;
    applyShadowQuality();
    ctx.fx.remove(rain); rain.geometry.dispose(); rain = makeRain(Q.rain); rain.visible = rainOn; ctx.fx.add(rain);
    resize();
  };
  document.querySelectorAll('#quality button').forEach((b) => b.addEventListener('click', () => setQuality(b.dataset.q)));
  if (qName !== 'high') document.querySelectorAll('#quality button').forEach((x) => x.classList.toggle('on', x.dataset.q === qName));
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea')) return;
    const k = e.key.toLowerCase();
    if (k === '1') $('[data-view="overview"]').click();
    if (k === '2') $('[data-view="street"]').click();
    if (k === '3') $('[data-view="platform"]').click();
    if (k === '4') $('[data-view="section"]').click();
    if (k === 'r') $('#t-rain').click();
    if (k === 'o') $('#t-orbit').click();
    if (k === 's') $('#t-slow').click();
  });

  // ---------------------------------------------------------------- HUD
  const hud = { E: $('#hud-e .v'), W: $('#hud-w .v'), X: $('#hud-x .v'), N: $('#hud-n .v') };
  const dot = (c) => `<i class="dot ${c}"></i>`;
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const trainText = (tr) => {
    const kmh = Math.round(tr.kmh);
    switch (tr.phase) {
      case 'arriving': return `${dot('warn')}Arriving · ${kmh} km/h`;
      case 'braking': return `${dot('warn')}Braking · ${kmh} km/h · ${Math.abs(tr.a).toFixed(1)} m/s²`;
      case 'dwell': return tr.doorOpen > 0.98 ? `${dot('go')}Doors open · ${Math.max(0, Math.ceil(tr.timeToClose))} s` : tr.doorOpen > 0.01 ? `${dot('warn')}Doors moving` : `${dot('stop')}Stopped`;
      case 'departing': return `${dot('go')}Departing · ${kmh} km/h · ${tr.a.toFixed(2)} m/s²`;
      default: return `${dot('stop')}Next in ${mmss(tr.period - tr.tc)}`;
    }
  };
  let hudT = 0;
  const updateHUD = () => {
    hud.E.innerHTML = trainText(trains[0]);
    hud.W.innerHTML = trainText(trains[1]);
    const carTxt = { G: 'green', Y: 'yellow', R: 'red' }[signal.car];
    hud.X.innerHTML = signal.ped === 'WALK' ? `${dot('go')}Walk · ${Math.ceil(signal.pedLeft)} s` : signal.ped === 'FLASH' ? `${dot('warn')}Don't walk · ${Math.ceil(signal.pedLeft)}` : `${dot('stop')}Don't walk · cars ${carTxt}`;
    const people = peds.active.length, cars = traffic.vehicles.filter((v) => Math.abs(v.lane.dir * (v.s - v.len / 2)) < 40).length;
    hud.N.innerHTML = `${people} people · ${cars} vehicles`;
  };

  // ---------------------------------------------------------------- loop
  let simClock = (23 * 60 + 41) * 60 + 12;
  const clockEl = $('#clock');
  let lastMin = -1;
  const clock = new THREE.Clock();
  let time = 0, frames = 0, ftAcc = 0, prTimer = 0, lastTick = 0, shadowFrame = 0;
  const camPos = new THREE.Vector3();

  const step = (dtReal) => {
    const dt = Math.min(dtReal, 0.1) * timeScale;
    time += dt;
    shared.uTime.value = time;
    simClock += dt;
    const mins = Math.floor(simClock / 60) % (24 * 60);
    if (mins !== lastMin) {
      lastMin = mins;
      const h = Math.floor(mins / 60), m = mins % 60;
      clockEl.textContent = `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
      ctx.updateClock?.(h, m);
    }
    signal.update(dt);
    ctx.signalVis.update(signal, time);
    for (const tr of trains) {
      tr.update(dt);
      for (const e of tr.takeEvents()) { peds.onTrainEvent(tr, e); if (e === 'chime') audio.chime(); }
    }
    traffic.update(dt);
    peds.update(dt, time);
    camera.getWorldPosition(camPos);
    steam.update(dt, false, camPos);
    for (const t of Object.values(ctx.turnstiles)) { t.in.update(dt); t.out.update(dt); }
    if (ctx.beacons) for (const b of ctx.beacons) b.emissiveIntensity = (time % 1.6) < 0.45 ? 30 : 0.2;
    // locator tone at the crosswalk
    if (time - lastTick > (signal.ped === 'WALK' ? 0.25 : 1.0)) { lastTick = time; audio.tick(signal.ped === 'WALK'); }
    if (audio.on) {
      const near = trains.reduce((m, t) => (t.phase !== 'gone' ? Math.max(m, t.v) : m), 0);
      audio.update({ rain: rainOn, carsMoving: traffic.vehicles.filter((v) => v.v > 1).length, trainSpeed: near, trainBrake: trains.some((t) => t.phase === 'braking') });
    }
  };

  const loop = () => {
    const dtReal = clock.getDelta();
    step(dtReal);
    if (flight) {
      flight.t += dtReal / flight.d;
      const u = Math.min(1, flight.t), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      camera.position.lerpVectors(flight.from.pos, flight.to.pos, e);
      controls.target.lerpVectors(flight.from.target, flight.to.target, e);
      // arc outward a little in the middle of the flight so the camera does not clip the block
      const lift = Math.sin(u * Math.PI) * flight.from.pos.distanceTo(flight.to.pos) * 0.12;
      camera.position.y += lift;
      if (u >= 1) flight = null;
    }
    controls.update(dtReal);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    peds.writeInstances();
    traffic.writeInstances();
    refl.render(camera);
    if (++shadowFrame >= Q.shadowEvery) { shadowFrame = 0; renderer.shadowMap.needsUpdate = true; }
    post.draw(time);

    // HUD at 6 Hz
    hudT += dtReal;
    if (hudT > 0.16) { hudT = 0; updateHUD(); }
    // dynamic resolution: keep frame time near 60 fps on capable machines, >= 30 fps elsewhere
    frames++; ftAcc += dtReal; prTimer += dtReal;
    if (prTimer > 2.0 && window.__dynRes !== false) {
      const avg = ftAcc / frames;
      const maxPR = Math.min(window.devicePixelRatio, Q.maxPR);
      let next = pr;
      if (avg > 1 / 30 && pr > Q.minPR) next = Math.max(Q.minPR, pr * 0.87);
      else if (avg < 1 / 50 && pr < maxPR) next = Math.min(maxPR, pr * 1.08);
      if (Math.abs(next - pr) > 0.02) { pr = next; resize(); }
      frames = 0; ftAcc = 0; prTimer = 0;
    }
    requestAnimationFrame(loop);
  };

  progress(1, 'Ready');
  performance.mark('ready');
  $('#loader').classList.add('done');
  document.body.classList.add('ready');
  window.__city = { scene, camera, renderer, controls, ctx, trains, traffic, peds, signal, post, refl, setQuality };
  clock.getDelta();
  loop();
}

main().catch((e) => {
  console.error(e);
  const el = document.getElementById('ld-step');
  if (el) el.textContent = 'Something went wrong: ' + (e?.message || e);
});
