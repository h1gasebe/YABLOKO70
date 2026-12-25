/* hero-masterpiece · REDESIGN 4.0 — art direction & cinematic scroll.
   Architecture preserved from 3.0: the WebGL canvas lives inside the physical
   .gl-box container; ResizeObserver (+ fallbacks) sizes the renderer to the
   container; diagnostics report the exact init stage on failure.
   Choreography: one continuous scroll progress p ∈ [0,1] drives camera pose,
   focus point, FOV, model yaw, key light, exposure/environment, the reveal of
   procedural advertising panels, backdrop glow and the four text scenes.
   Everything is a pure function of p — fully reversible in both directions.
   Scenes: 1 meet the apple · 2 macro surface · 3 reveal the media space ·
   4 finale / contacts. Reduced motion: camera stays at scene 1, only the
   text blocks crossfade (opacity only, no transforms). */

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
const cueEl = document.querySelector('.scroll-cue');
const zoneEl = document.querySelector('.visual-zone');
const textBlocks = Array.from(document.querySelectorAll('.scene-text'));

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---- diagnostics (unchanged contract from 3.0) ---- */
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
const fillLight = new THREE.DirectionalLight(0xdfe9ff, 0.25);
fillLight.position.set(-0.5, 0.15, 0.3);
scene.add(fillLight);

/* ---- renderer sizing: container box only (ResizeObserver + fallbacks) ---- */
let boxW = 0, boxH = 0;
let framing = null;
let fitDist = 0.35;

function resolveDist(k) { return k.dist.abs !== undefined ? k.dist.abs : k.dist.k * fitDist; }

function computeFit() {
  if (!framing || boxW < 10 || boxH < 10) return fitDist;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const tanH = tanV * Math.max(0.2, camera.aspect);
  const distH = framing.halfH / (0.9 * tanV);
  const distW = framing.halfW / (0.88 * tanH);
  const distCap = (framing.halfH * boxH) / (0.62 * window.innerHeight * tanV);
  return THREE.MathUtils.clamp(Math.max(distH, distW, distCap), 0.1, 2.5);
}

function applySize() {
  const w = boxEl.clientWidth;
  const h = boxEl.clientHeight;
  if (w < 10 || h < 10) return;
  boxW = w; boxH = h;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  fitDist = computeFit();
}

setStage('sizing');
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(applySize).observe(boxEl);
}
window.addEventListener('resize', applySize);
if (window.visualViewport) window.visualViewport.addEventListener('resize', applySize);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(applySize);
applySize();

/* ---- procedural advertising panels (scene 3): media surfaces, not decoration ---- */
const GROUND_Y = -0.078;
function makeAdPanel({ w, h, face, faceGlow, stand, x, y, z, rotY }) {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x2b2e24, roughness: 0.45, metalness: 0.35, transparent: true, opacity: 0,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    color: 0x14160f, roughness: 0.55, metalness: 0.05,
    emissive: new THREE.Color(face), emissiveIntensity: 0, transparent: true, opacity: 0,
  });
  group.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.014), frameMat));
  const faceMesh = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.93, h * 0.9), faceMat);
  faceMesh.position.z = 0.008;
  group.add(faceMesh);
  if (stand) {
    const bottomLocal = GROUND_Y - y;
    const topLocal = -h / 2;
    const poleH = Math.max(0.01, topLocal - bottomLocal);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, poleH, 12), frameMat);
    pole.position.y = (topLocal + bottomLocal) / 2;
    group.add(pole);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.008, 0.055), frameMat);
    base.position.y = bottomLocal + 0.004;
    group.add(base);
  }
  group.position.set(x, y, z);
  group.rotation.y = rotY;
  return { group, frameMat, faceMat, faceGlow, baseY: y };
}

const adGroup = new THREE.Group();
adGroup.visible = false;
scene.add(adGroup);
const panels = [
  makeAdPanel({ w: 0.34, h: 0.20, face: 0xe9e3c2, faceGlow: 0.55, stand: true, x: -0.215, y: 0.055, z: -0.35, rotY: 0.38 }),
  makeAdPanel({ w: 0.24, h: 0.32, face: 0xdde7d4, faceGlow: 0.45, stand: true, x: 0.235, y: 0.10, z: -0.41, rotY: -0.42 }),
  makeAdPanel({ w: 0.15, h: 0.26, face: 0xd3ddc6, faceGlow: 0.5, stand: false, x: 0.01, y: 0.17, z: -0.48, rotY: 0.04 }),
];
panels.forEach((p) => adGroup.add(p.group));

/* ---- choreography keyframes ---- */
const KEYS = [
  { p: 0.00, dist: { k: 1.00 }, fov: 38, az: 0.00, pol: 0.00, focus: 0, yaw: 0.00, li: 0.85, laz: 0.00, exp: 1.08, env: 1.00, reveal: 0, shadow: 0.55, glow: [255, 250, 233] },
  { p: 0.24, dist: { k: 0.96 }, fov: 37, az: 0.10, pol: -0.03, focus: 0, yaw: 0.15, li: 0.88, laz: 0.15, exp: 1.08, env: 1.02, reveal: 0, shadow: 0.55, glow: [255, 250, 233] },
  { p: 0.36, dist: { abs: 0.115 }, fov: 31, az: 0.38, pol: -0.14, focus: 1, yaw: 0.45, li: 1.25, laz: 0.50, exp: 1.13, env: 1.18, reveal: 0, shadow: 0.28, glow: [255, 243, 208] },
  { p: 0.50, dist: { abs: 0.100 }, fov: 30, az: 0.58, pol: -0.10, focus: 1, yaw: 0.70, li: 1.20, laz: 0.75, exp: 1.12, env: 1.15, reveal: 0, shadow: 0.28, glow: [255, 240, 200] },
  { p: 0.66, dist: { k: 1.32 }, fov: 44, az: 0.92, pol: 0.14, focus: 0, yaw: 1.15, li: 0.80, laz: 1.10, exp: 1.03, env: 0.88, reveal: 1, shadow: 0.50, glow: [233, 241, 222] },
  { p: 0.82, dist: { k: 1.28 }, fov: 43, az: 1.18, pol: 0.10, focus: 0, yaw: 1.45, li: 0.82, laz: 1.35, exp: 1.04, env: 0.90, reveal: 1, shadow: 0.50, glow: [236, 242, 226] },
  { p: 1.00, dist: { k: 1.16 }, fov: 40, az: 1.38, pol: 0.04, focus: 0, yaw: 1.65, li: 0.95, laz: 1.55, exp: 1.07, env: 1.00, reveal: 1, shadow: 0.55, glow: [252, 247, 232] },
];

function samplePose(p) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t0 = clamp01((p - a.p) / Math.max(1e-5, b.p - a.p));
  const t = t0 * t0 * (3 - 2 * t0);
  const L = (ka, kb) => ka + (kb - ka) * t;
  return {
    dist: L(resolveDist(a), resolveDist(b)),
    fov: L(a.fov, b.fov), az: L(a.az, b.az), pol: L(a.pol, b.pol),
    focus: L(a.focus, b.focus), yaw: L(a.yaw, b.yaw),
    li: L(a.li, b.li), laz: L(a.laz, b.laz), exp: L(a.exp, b.exp),
    env: L(a.env, b.env), reveal: L(a.reveal, b.reveal), shadow: L(a.shadow, b.shadow),
    glow: [L(a.glow[0], b.glow[0]), L(a.glow[1], b.glow[1]), L(a.glow[2], b.glow[2])],
  };
}

/* Text scene windows over the same progress (crossfades, never a void). */
const TEXT_WINDOWS = [
  { inA: -1, inB: 0, outA: 0.24, outB: 0.32 },
  { inA: 0.28, inB: 0.36, outA: 0.52, outB: 0.60 },
  { inA: 0.56, inB: 0.64, outA: 0.82, outB: 0.90 },
  { inA: 0.86, inB: 0.94, outA: 2, outB: 3 },
];

function updateText(tp) {
  const reduced = reducedMotion.matches;
  textBlocks.forEach((el, i) => {
    const w = TEXT_WINDOWS[i];
    if (!w) return;
    const inC = sstep(w.inA, w.inB, tp);
    const outC = sstep(w.outA, w.outB, tp);
    const op = inC * (1 - outC);
    const ty = reduced ? 0 : (1 - inC) * 16 - outC * 12;
    const key = op.toFixed(3) + '|' + ty.toFixed(1);
    if (el._tk === key) return;
    el._tk = key;
    el.style.opacity = op.toFixed(3);
    el.style.transform = ty ? `translateY(${ty.toFixed(1)}px)` : '';
    el.style.visibility = op > 0.002 ? 'visible' : 'hidden';
    el.style.pointerEvents = op > 0.5 ? 'auto' : 'none';
  });
}

/* ---- build the original model ---- */
let ready = false;
let appleWrap = null;
let shadowMat = null;
const surfLocal = new THREE.Vector3();

(async () => {
  try {
    setStage('model');
    const built = await buildAppleModel(guessInitialLevel(), renderer, { camera });
    framing = built.framing;

    appleWrap = new THREE.Group();
    const inner = built.group;
    inner.position.copy(framing.target).multiplyScalar(-1);
    appleWrap.add(inner);
    scene.add(appleWrap);

    // Macro focus: a point on the fruit surface (wrap space), front-right-top.
    const appleCentreWrap = built.appleBox.getCenter(new THREE.Vector3()).sub(framing.target);
    const surfAz = framing.azimuth + 0.55, surfPol = 1.12;
    const surfDir = new THREE.Vector3(
      Math.sin(surfPol) * Math.sin(surfAz),
      Math.cos(surfPol),
      Math.sin(surfPol) * Math.cos(surfAz)
    );
    surfLocal.copy(appleCentreWrap).addScaledVector(surfDir, framing.appleRadius * 0.98);

    // Tight, soft contact shadow under the fruit (smaller than 3.0, calmer).
    const shadowSize = framing.appleRadius * 3.4;
    shadowMat = new THREE.MeshBasicMaterial({
      map: makeContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(shadowSize, shadowSize), shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, (built.bottomY - framing.target.y) - 0.0015, 0);
    scene.add(shadowMesh);

    fitDist = computeFit();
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

/* Pointer parallax (fine pointers only, tiny amplitude, additive to scroll pose). */
let ptrTX = 0, ptrTY = 0, ptrX = 0, ptrY = 0;
window.addEventListener('pointermove', (e) => {
  if (reducedMotion.matches || !finePointer.matches) return;
  ptrTX = THREE.MathUtils.clamp((e.clientX / boxEl.clientWidth) * 2 - 1, -1, 1);
  ptrTY = THREE.MathUtils.clamp((e.clientY / boxEl.clientHeight) * 2 - 1, -1, 1);
}, { passive: true });

const clock = new THREE.Clock();
const anchor = new THREE.Vector3();
const surfWorld = new THREE.Vector3();
let progress = 0;
let lastGlowKey = '';

function trackProgress() {
  const travel = trackEl.offsetHeight - window.innerHeight;
  if (travel <= 0) return 0;
  return clamp01(window.scrollY / travel);
}

function frame() {
  requestAnimationFrame(frame);
  if (boxEl.clientWidth !== boxW || boxEl.clientHeight !== boxH) applySize();

  const reduced = reducedMotion.matches;
  const rawP = trackProgress();
  progress = reduced ? 0 : lerp(progress, rawP, 0.08);
  if (Math.abs(rawP - progress) < 0.0005) progress = rawP;
  const textP = reduced ? rawP : progress;

  // Text choreography runs even if WebGL failed: content is never held hostage.
  updateText(textP);
  if (cueEl) cueEl.style.opacity = String(1 - clamp01(textP / 0.05));
  if (!ready) return;

  const t = clock.getElapsedTime();
  const pose = samplePose(reduced ? 0 : progress);

  ptrX = lerp(ptrX, reduced ? 0 : ptrTX, 0.05);
  ptrY = lerp(ptrY, reduced ? 0 : ptrTY, 0.05);

  appleWrap.rotation.y = pose.yaw + ptrX * 0.03;
  appleWrap.rotation.z = reduced ? 0 : Math.sin(t * 0.45) * 0.008;
  appleWrap.updateMatrixWorld(true);

  // Focus anchor: plant centre ↔ fruit surface point (macro), pure function of p.
  surfWorld.copy(surfLocal).applyEuler(appleWrap.rotation);
  anchor.copy(surfWorld).multiplyScalar(pose.focus);

  const az = framing.azimuth + pose.az + ptrX * 0.04;
  const pol = THREE.MathUtils.clamp(framing.polar + pose.pol - ptrY * 0.02, 0.8, 1.5);
  const sp = Math.sin(pol);
  camera.position.set(
    anchor.x + pose.dist * sp * Math.sin(az),
    anchor.y + pose.dist * Math.cos(pol),
    anchor.z + pose.dist * sp * Math.cos(az)
  );
  camera.lookAt(anchor);

  if (Math.abs(camera.fov - pose.fov) > 0.01) {
    camera.fov = pose.fov;
    camera.updateProjectionMatrix();
  }

  // Light choreography: key light orbits and breathes with the scenes.
  const laz = 0.75 + pose.laz, lpol = 1.0;
  keyLight.position.set(
    1.4 * Math.sin(lpol) * Math.sin(laz),
    1.4 * Math.cos(lpol),
    1.4 * Math.sin(lpol) * Math.cos(laz)
  );
  keyLight.intensity = pose.li;
  renderer.toneMappingExposure = pose.exp;
  if ('environmentIntensity' in scene) scene.environmentIntensity = pose.env;
  if (shadowMat) shadowMat.opacity = pose.shadow;

  // Media panels: staggered rise + fade, backdrop counter-rotates with parallax lag.
  adGroup.visible = pose.reveal > 0.005 && !reduced;
  if (adGroup.visible) {
    adGroup.rotation.y = -pose.az * 0.85;
    panels.forEach((p, i) => {
      const ri = clamp01(pose.reveal * 1.5 - i * 0.25);
      p.frameMat.opacity = ri;
      p.faceMat.opacity = ri;
      p.faceMat.emissiveIntensity = p.faceGlow * ri;
      const bob = reduced ? 0 : Math.sin(t * 0.5 + i * 1.7) * 0.0035 * ri;
      p.group.position.y = p.baseY - (1 - ri) * 0.07 + bob;
    });
  }

  // Backdrop glow colour follows the scene (continuous, guarded writes).
  if (zoneEl) {
    const gk = pose.glow.map((v) => Math.round(v)).join(',');
    if (gk !== lastGlowKey) {
      lastGlowKey = gk;
      zoneEl.style.setProperty('--glow', `rgba(${gk.replace(/,/g, ', ')}, 0.55)`);
    }
  }

  if (window.scrollY > trackEl.offsetHeight + window.innerHeight * 0.5) return;
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
