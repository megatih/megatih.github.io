// Planar reflection of the street (y = 0) rendered at reduced resolution into a mip-mapped
// HDR target. The wet-surface shader samples it with a roughness-dependent LOD, so damp
// asphalt gets a blurred sheen while puddles get a sharp mirror. Oblique near-plane
// clipping (Lengyel) removes everything below the street from the mirrored view.
import * as THREE from 'three';
import { shared } from '../shaders/wet.js';

export class StreetReflection {
  constructor(renderer, scene, hide) {
    this.renderer = renderer; this.scene = scene; this.hide = hide;
    this.scale = 0.5;
    this.rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: 0 });
    this.cam = new THREE.PerspectiveCamera();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.tm = new THREE.Matrix4();
    shared.tRefl.value = this.rt.texture;
    this._v = { n: new THREE.Vector3(0, 1, 0), p: new THREE.Vector3(), cp: new THREE.Vector3(), rot: new THREE.Matrix4(), look: new THREE.Vector3(), target: new THREE.Vector3(), view: new THREE.Vector3(), clip: new THREE.Vector4(), q: new THREE.Vector4(), plane: new THREE.Plane() };
    this.enabled = true;
    this.sky = new THREE.Color(0x06080c); // the mirrored view sees night sky, not the page backdrop
  }
  setSize(w, h) { this.rt.setSize(Math.max(16, Math.round(w * this.scale)), Math.max(16, Math.round(h * this.scale))); }
  render(camera) {
    shared.uReflOn.value = this.enabled ? 1 : 0;
    if (!this.enabled) return;
    const V = this._v, cam = this.cam;
    V.p.set(0, 0, 0); // point on plane
    V.cp.setFromMatrixPosition(camera.matrixWorld);
    V.view.subVectors(V.p, V.cp);
    if (V.view.dot(V.n) > 0) return; // camera below street: nothing to mirror
    V.view.reflect(V.n).negate().add(V.p);
    V.rot.extractRotation(camera.matrixWorld);
    V.look.set(0, 0, -1).applyMatrix4(V.rot).add(V.cp);
    V.target.subVectors(V.p, V.look).reflect(V.n).negate().add(V.p);
    cam.position.copy(V.view);
    cam.up.set(0, 1, 0).applyMatrix4(V.rot).reflect(V.n);
    cam.lookAt(V.target);
    cam.far = camera.far;
    cam.updateMatrixWorld();
    cam.projectionMatrix.copy(camera.projectionMatrix);
    this.tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this.tm.multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    shared.uReflMatrix.value.copy(this.tm);
    // oblique clip plane
    V.plane.setFromNormalAndCoplanarPoint(V.n, V.p).applyMatrix4(cam.matrixWorldInverse);
    V.clip.set(V.plane.normal.x, V.plane.normal.y, V.plane.normal.z, V.plane.constant);
    const pm = cam.projectionMatrix, e = pm.elements;
    V.q.x = (Math.sign(V.clip.x) + e[8]) / e[0];
    V.q.y = (Math.sign(V.clip.y) + e[9]) / e[5];
    V.q.z = -1.0;
    V.q.w = (1.0 + e[10]) / e[14];
    V.clip.multiplyScalar(2.0 / V.clip.dot(V.q));
    e[2] = V.clip.x; e[6] = V.clip.y; e[10] = V.clip.z + 1.0 - 0.003; e[14] = V.clip.w;

    const r = this.renderer;
    const vis = this.hide.map((o) => o.visible);
    this.hide.forEach((o) => (o.visible = false));
    const prevRT = r.getRenderTarget();
    const prevShadow = r.shadowMap.needsUpdate;
    r.shadowMap.needsUpdate = false;
    shared.uReflOn.value = 0;
    const bg = this.scene.background;
    this.scene.background = this.sky;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(this.scene, cam);
    this.scene.background = bg;
    r.setRenderTarget(prevRT);
    shared.uReflOn.value = 1;
    r.shadowMap.needsUpdate = prevShadow;
    this.hide.forEach((o, i) => (o.visible = vis[i]));
  }
}
