/* hero-masterpiece · REDESIGN 3.0 — first-screen prototype scene.
   Architecture: the WebGL canvas lives inside the physical .gl-box container
   in the grid flow. A ResizeObserver sizes the renderer and camera to the
   container (never to the viewport), and the whole plant (fruit + stem + leaf)
   is fitted inside the container frustum — the model cannot leave its box or
   touch the text column at any width.
   Model: original procedural Granny Smith from js/apple-model.js (unmodified),
   studio environment from the same module, soft contact shadow.
   Diagnostics: each init stage is recorded in window.__heroStage; any failure
   reports the exact stage + error into the fallback inside the 3D box. */

import * as THREE from 'three';
import {
  buildAppleModel,
  buildStudioEnvironment,
  makeContactShadowTexture,
  guessInitialLevel,
} from '../../js/apple-model.js';

const boxEl = document.getElementById('glBox');
const fallbackEl = document.querySelector('.gl-fallback');
const trackEl = document.getElementById('heroTrack');
const copyEl = document.getElementById('hero-copy');
const cueEl = document.querySelector('.scroll-cue');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;

const detailEl = document.getElementById('glFallbackDetail');
function setStage(stage) { window.__heroStage = stage; }
function reportError(stage, err) {
  setStage(stage);
  window.__heroSceneReady = true; // stop the inline slow-network timer
  const label = err ? `${err.name || 'Error'}: ${err.message || String(err)}` : 'no details';
  if (detailEl) detailEl.textContent = `stage: ${stage} · ${label}`;
  if (fallbackEl) fallbackEl.hidden = false;
  console.error(`hero-masterpiece [${stage}]`, err || '');
}

setStage('dom');
if (!boxEl || !trackEl) {
  reportError('dom', new Error('required container missing (#glBox / #heroTrack)'));
  throw new Error('hero-masterpiece: required DOM containers missing');
}

let renderer;
try {
  setStage('webgl-renderer');
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (err) {
  reportError('webgl-renderer', err);
  throw err;
}

renderer.setClearColor(0x000000, 0); // transparent over the paper ground
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
boxEl.appendChild(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  reportError('webgl-context-lost', new Error('WebGL context was lost'));
});

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 20);

setStage('env');
try {
  buildStudioEnvironment(renderer, scene); // PMREM softboxes: key / fill / rim / kicker / floor bounce
} catch (err) {
  console.warn('hero-masterpiece: studio environment failed, continuing with lights only', err);
}

const keyLight = new THREE.DirectionalLight(0xfff3df, 0.85);
keyLight.position.set(0.35, 0.55, 0.45);
scene.add(keyLight);

/* Renderer + camera follow the container box, observed by ResizeObserver. */
let boxW = 0, boxH = 0;
let framing = null;
let fitDist = 0.35;
let curDist = 0.35;

function computeFit() {
  if (!framing || boxW < 10 || boxH < 10) return fitDist;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const tanH = tanV * Math.max(0.2, camera.aspect);
  // Whole plant inside the box: ≤90% of box height, ≤88% of box width.
  const distH = framing.halfH / (0.9 * tanV);
  const distW = framing.halfW / (0.88 * tanH);
  // Desktop cap: the plant never exceeds ~62% of viewport height (breathing room).
  const distCap = (framing.halfH * boxH) / (0.62 * window.innerHeight * tanV);
  return THREE.MathUtils.clamp(Math.max(distH, distW, distCap), 0.1, 2.5);
}

function applySize() {
  const w = boxEl.clientWidth;
  const h = boxEl.clientHeight;
  if (w < 10 || h < 10) return;
  boxW = w; boxH = h;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false); // CSS owns display size (100% of the box)
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  fitDist = computeFit();
}

setStage('sizing');
// Primary: ResizeObserver on the container. Fallbacks: window/visualViewport
// resize + a per-frame size poll in frame(). A missing ResizeObserver must
// never kill the scene (v3 regression suspect: unguarded RO constructor).
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(applySize).observe(boxEl);
}
window.addEventListener('resize', applySize);
if (window.visualViewport) window.visualViewport.addEventListener('resize', applySize);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(applySize);
applySize();

let ready = false;
let appleWrap = null;
(async () => {
  try {
    setStage('model');
    const built = await buildAppleModel(guessInitialLevel(), renderer, { camera });
    framing = built.framing;

    // Wrap so the plant centre (framing.target) sits at the world origin,
    // i.e. the exact centre of the container frustum.
    appleWrap = new THREE.Group();
    const inner = built.group;
    inner.position.copy(framing.target).multiplyScalar(-1);
    appleWrap.add(inner);
    scene.add(appleWrap);

    // Soft studio contact shadow under the fruit (static: the wrap stays at origin).
    const shadowSize = framing.appleRadius * 4.6;
    const shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(shadowSize, shadowSize),
      new THREE.MeshBasicMaterial({
        map: makeContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.9,
      })
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, (built.bottomY - framing.target.y) - 0.0015, 0);
    scene.add(shadowMesh);

    fitDist = computeFit();
    curDist = fitDist; // snap first framing, then ease on resize/scroll
    setStage('ready');
    ready = true;
    window.__heroSceneReady = true;
    if (window.__heroTimer) clearTimeout(window.__heroTimer);
    if (fallbackEl) fallbackEl.hidden = true;
    if (detailEl) detailEl.textContent = '';
  } catch (err) {
    reportError('model', err);
  }
})();

/* Pointer parallax (fine pointers only, tiny amplitude). */
let ptrTX = 0, ptrTY = 0, ptrX = 0, ptrY = 0;
window.addEventListener('pointermove', (e) => {
  if (reducedMotion.matches || !finePointer.matches) return;
  ptrTX = THREE.MathUtils.clamp((e.clientX / boxEl.clientWidth) * 2 - 1, -1, 1);
  ptrTY = THREE.MathUtils.clamp((e.clientY / boxEl.clientHeight) * 2 - 1, -1, 1);
}, { passive: true });

const clock = new THREE.Clock();
let progress = 0;
let lastCopyP = -1;

function trackProgress() {
  const travel = trackEl.offsetHeight - window.innerHeight;
  if (travel <= 0) return 0;
  return clamp01(window.scrollY / travel);
}

function frame() {
  requestAnimationFrame(frame);
  // Size poll: correctness net under ResizeObserver (late fonts, URL bar, embeds).
  if (boxEl.clientWidth !== boxW || boxEl.clientHeight !== boxH) applySize();
  if (!ready) return;

  const t = clock.getElapsedTime();
  const still = reducedMotion.matches;
  const rawP = trackProgress();

  progress = still ? 0 : lerp(progress, rawP, 0.07);
  if (Math.abs(rawP - progress) < 0.0005) progress = rawP;
  const p = still ? 0 : progress;

  ptrX = lerp(ptrX, still ? 0 : ptrTX, 0.05);
  ptrY = lerp(ptrY, still ? 0 : ptrTY, 0.05);

  // Gentle push-in over the pin; distance eases toward the fit on any resize.
  curDist = lerp(curDist, fitDist * (1 - 0.08 * p), 0.12);

  // Camera: slow orbital drift across the pin (cinematic, fully reversible).
  const az = framing.azimuth + p * 0.45 + ptrX * 0.05;
  const pol = THREE.MathUtils.clamp(framing.polar - p * 0.09 - ptrY * 0.03, 0.85, 1.5);
  camera.position.set(
    curDist * Math.sin(pol) * Math.sin(az),
    curDist * Math.cos(pol),
    curDist * Math.sin(pol) * Math.cos(az)
  );
  camera.lookAt(0, 0, 0); // plant centre = container centre, always

  if (!still) {
    appleWrap.rotation.z = Math.sin(t * 0.45) * 0.008;
    appleWrap.rotation.y = -p * 0.3 + ptrX * 0.05;
  } else {
    appleWrap.rotation.set(0, 0, 0);
  }

  // Text gently recedes as the camera pushes in; cue fades immediately.
  if (copyEl && Math.abs(p - lastCopyP) > 0.0005) {
    lastCopyP = p;
    const fade = clamp01((p - 0.45) / 0.55);
    copyEl.style.transform = still ? '' : `translateY(${-p * 44}px)`;
    copyEl.style.opacity = String(1 - fade * 0.85);
  }
  if (cueEl) cueEl.style.opacity = String(still ? 1 : 1 - clamp01(p / 0.05));

  // Pause GPU work once the hero is fully out of view.
  if (window.scrollY > trackEl.offsetHeight + window.innerHeight * 0.5) return;
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
