/* hero-masterpiece · REDESIGN 3.0 — first-screen prototype scene.
   Original procedural Granny Smith from js/apple-model.js (unmodified),
   studio environment from the same module, soft contact shadow.
   The apple is placed every frame on the camera ray through the centre of
   .visual-zone, so it can never intersect the text column at any width. */

import * as THREE from 'three';
import {
  buildAppleModel,
  buildStudioEnvironment,
  makeContactShadowTexture,
  guessInitialLevel,
} from '../../js/apple-model.js';

const host = document.getElementById('gl');
const fallbackEl = document.querySelector('.gl-fallback');
const zoneEl = document.querySelector('.visual-zone');
const trackEl = document.getElementById('heroTrack');
const copyEl = document.getElementById('hero-copy');
const cueEl = document.querySelector('.scroll-cue');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;

function showFallback() {
  window.__heroSceneReady = true; // stop the inline slow-network timer
  if (fallbackEl) fallbackEl.hidden = false;
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (err) {
  showFallback();
  throw err;
}

renderer.setClearColor(0x000000, 0); // transparent over the paper ground
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
host.appendChild(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  showFallback();
});

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 20);

buildStudioEnvironment(renderer, scene); // PMREM softboxes: key / fill / rim / kicker / floor bounce

const keyLight = new THREE.DirectionalLight(0xfff3df, 0.85);
keyLight.position.set(0.35, 0.55, 0.45);
scene.add(keyLight);

let appleWrap = null;
let shadowMesh = null;
let framing = null;
let shadowDY = 0; // shadow plane offset below the wrap origin (plant centre)

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
resize();

let ready = false;
(async () => {
  try {
    const built = await buildAppleModel(guessInitialLevel(), renderer, { camera });
    framing = built.framing;

    // Wrap so the plant centre (framing.target) becomes the wrap origin.
    appleWrap = new THREE.Group();
    const inner = built.group;
    inner.position.copy(framing.target).multiplyScalar(-1);
    appleWrap.add(inner);
    scene.add(appleWrap);

    // Soft studio contact shadow under the fruit.
    const shadowSize = framing.appleRadius * 4.6;
    shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(shadowSize, shadowSize),
      new THREE.MeshBasicMaterial({
        map: makeContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.9,
      })
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowDY = (built.bottomY - framing.target.y) - 0.0015;
    scene.add(shadowMesh);

    ready = true;
    window.__heroSceneReady = true;
    if (window.__heroTimer) clearTimeout(window.__heroTimer);
    if (fallbackEl) fallbackEl.hidden = true;
  } catch (err) {
    console.error('hero-masterpiece: 3D scene unavailable', err);
    showFallback();
  }
})();

/* Pointer parallax (fine pointers only, tiny amplitude). */
let ptrTX = 0, ptrTY = 0, ptrX = 0, ptrY = 0;
window.addEventListener('pointermove', (e) => {
  if (reducedMotion.matches || !finePointer.matches) return;
  ptrTX = (e.clientX / window.innerWidth) * 2 - 1;
  ptrTY = (e.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

const rayDir = new THREE.Vector3();
const rayPoint = new THREE.Vector3();
let progress = 0;
let fitDist = 0.35;
let lastCopyP = -1;

function trackProgress() {
  const travel = trackEl.offsetHeight - window.innerHeight;
  if (travel <= 0) return 0;
  return clamp01(window.scrollY / travel);
}

/* Distance at which the whole plant (fruit + stem + leaf) fits the visual
   zone with a margin — in both axes, so nothing is cropped or overlapping. */
function targetDistance(zone) {
  const vw = window.innerWidth, vh = window.innerHeight;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const tanH = tanV * Math.max(0.2, camera.aspect);
  const fracH = (zone.height * 0.9) / vh;
  const fracW = (zone.width * 0.9) / vw;
  const distH = framing.halfH / Math.max(0.05, fracH * tanV);
  const distW = framing.halfW / Math.max(0.05, fracW * tanH);
  return THREE.MathUtils.clamp(Math.max(distH, distW), 0.12, 1.4);
}

const clock = new THREE.Clock();

function frame() {
  requestAnimationFrame(frame);
  if (!ready) return;

  const t = clock.getElapsedTime();
  const rawP = trackProgress();
  const still = reducedMotion.matches;

  progress = still ? 0 : lerp(progress, rawP, 0.07);
  if (Math.abs(rawP - progress) < 0.0005) progress = rawP;
  const p = still ? 0 : progress;

  ptrX = lerp(ptrX, still ? 0 : ptrTX, 0.05);
  ptrY = lerp(ptrY, still ? 0 : ptrTY, 0.05);

  const zone = zoneEl.getBoundingClientRect();
  const vw = window.innerWidth, vh = window.innerHeight;

  fitDist = lerp(fitDist, targetDistance(zone), 0.12);
  const dist = fitDist * (1 - 0.08 * p); // gentle push-in over the pin

  // Camera: slow orbital drift across the pin (cinematic, reversible).
  const az = framing.azimuth + p * 0.45 + ptrX * 0.05;
  const pol = THREE.MathUtils.clamp(framing.polar - p * 0.09 - ptrY * 0.03, 0.85, 1.5);
  camera.position.set(
    dist * Math.sin(pol) * Math.sin(az),
    dist * Math.cos(pol),
    dist * Math.sin(pol) * Math.cos(az)
  );
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);

  // Apple centre: ray through the visual-zone centre → overlap impossible.
  const zx = zone.width > 0 ? (zone.left + zone.width / 2) / vw : 0.5;
  const zy = zone.height > 0 ? (zone.top + zone.height / 2) / vh : 0.5;
  rayPoint.set(zx * 2 - 1, 1 - zy * 2, 0.5).unproject(camera);
  rayDir.copy(rayPoint).sub(camera.position).normalize();
  appleWrap.position.copy(camera.position).addScaledVector(rayDir, dist);

  // Restrained life: barely-there sway + a slow turn tied to scroll.
  if (!still) {
    appleWrap.rotation.z = Math.sin(t * 0.45) * 0.008;
    appleWrap.rotation.y = -p * 0.3 + ptrX * 0.05;
  } else {
    appleWrap.rotation.set(0, 0, 0);
  }

  shadowMesh.position.set(appleWrap.position.x, appleWrap.position.y + shadowDY, appleWrap.position.z);

  // Text gently recedes as the camera pushes in; cue fades immediately.
  if (copyEl && Math.abs(p - lastCopyP) > 0.0005) {
    lastCopyP = p;
    const fade = clamp01((p - 0.45) / 0.55);
    copyEl.style.transform = still ? '' : `translateY(${-p * 44}px)`;
    copyEl.style.opacity = String(1 - fade * 0.85);
  }
  if (cueEl) cueEl.style.opacity = String(still ? 1 : 1 - clamp01(p / 0.05));

  // Pause GPU work once the hero is fully out of view.
  if (window.scrollY > trackEl.offsetHeight + vh * 0.5) return;
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
