/* Concept C — Cinematic Digital Experience.
   One continuous take: dark macro → light wide (apple + screen) →
   dark works (apple exits) → light low-angle macro → dark wide finale.
   Scroll pose is a reversible function of position; no wheel capture. */
import * as THREE from 'three';
import {
  buildAppleModel, buildStudioEnvironment, makeContactShadowTexture,
  guessInitialLevel, CONFIG,
} from '../../js/apple-model.js';

const mount = document.getElementById('gl');
const fallback = document.querySelector('.gl-fallback');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const D = THREE.MathUtils.degToRad;

function makeScreenTexture() {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 360;
  const x = c.getContext('2d');
  x.fillStyle = '#0d100b'; x.fillRect(0, 0, 640, 360);
  x.fillStyle = '#a8d95e'; x.fillRect(0, 0, 640, 14);
  x.fillStyle = '#f2f3e8';
  x.font = '700 92px Manrope, Arial, sans-serif';
  x.fillText('22 экрана', 44, 158);
  x.font = '600 44px Manrope, Arial, sans-serif';
  x.fillStyle = '#c9ceb8';
  x.fillText('16 филиалов МФЦ', 44, 232);
  x.font = '600 30px Manrope, Arial, sans-serif';
  x.fillStyle = '#a8d95e';
  x.fillText('Томск · Северск · область', 44, 300);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

async function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (err) {
    mount.innerHTML = '';
    if (fallback) fallback.hidden = false;
    return;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  mount.appendChild(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (fallback) fallback.hidden = false;
  });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0e09);
  buildStudioEnvironment(renderer, scene);
  scene.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, 0.01, 8);

  const key = new THREE.DirectionalLight(0xffd9a8, 0.9);
  key.position.set(-0.22, 0.72, 0.22);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.05; key.shadow.camera.far = 1.6;
  const SB = 0.17;
  key.shadow.camera.left = -SB; key.shadow.camera.right = SB;
  key.shadow.camera.top = SB; key.shadow.camera.bottom = -SB;
  key.shadow.bias = -0.00035; key.shadow.normalBias = 0.0016;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xdfe8d8, 0.35);
  fill.position.set(0.5, 0.16, 0.36);
  const rim = new THREE.DirectionalLight(0xffffff, 3.4);
  rim.position.set(0.12, 0.34, -0.55);
  scene.add(fill, rim);

  const built = await buildAppleModel(guessInitialLevel(), renderer, { camera });
  const framing = built.framing;

  const pivot = new THREE.Group();
  pivot.position.copy(framing.target);
  built.group.position.set(-framing.target.x, -framing.target.y, -framing.target.z);
  pivot.add(built.group);
  scene.add(pivot);

  const floorY = built.bottomY;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 9),
    new THREE.ShadowMaterial({ opacity: 0.22 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = floorY;
  ground.receiveShadow = true;
  scene.add(ground);

  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(0.13, 0.13),
    new THREE.MeshBasicMaterial({ map: makeContactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.55, toneMapped: false })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = floorY + 0.0006;
  contact.renderOrder = 1;
  scene.add(contact);

  /* Advertising screen, far side of the wide services shot. */
  const screenGroup = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x171a12, roughness: 0.35, metalness: 0.15, transparent: true });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.152, 0.092, 0.006), frameMat);
  frame.castShadow = true;
  const faceMat = new THREE.MeshBasicMaterial({ map: makeScreenTexture(), toneMapped: false, transparent: true });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.142, 0.082), faceMat);
  face.position.z = 0.0034;
  const standMat = new THREE.MeshStandardMaterial({ color: 0x232619, roughness: 0.5, metalness: 0.3, transparent: true });
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.05, 0.004), standMat);
  stand.position.set(0, -0.068, -0.002);
  screenGroup.add(frame, face, stand);
  screenGroup.scale.setScalar(0.85);
  scene.add(screenGroup);
  const screenPlaced = new THREE.Vector3(framing.target.x + 0.19, floorY + 0.105, framing.target.z - 0.03);
  screenGroup.position.set(screenPlaced.x, floorY - 0.16, screenPlaced.z);
  screenGroup.rotation.y = -0.35;

  const POSES = [
    { dist: 0.52, az: D(-14),   pol: D(-20), offX:  0.045, offY:  0.018, rotY: 0.15, bg: 0x0b0e09, key: 0.9, keyCol: 0xffd9a8, rim: 3.4, env: 0.35, shadow: 0.25, screen: 0 },
    { dist: 1.62, az: D(8),     pol: D(-4),  offX: -0.115, offY:  0.002, rotY: 0.90, bg: 0xedf0e6, key: 2.0, keyCol: 0xeaf2ff, rim: 0.8, env: 0.95, shadow: 0.55, screen: 1 },
    { dist: 1.30, az: D(4),     pol: D(2),   offX:  0.16,  offY: -0.20,  rotY: 1.70, bg: 0x0d100b, key: 1.2, keyCol: 0xffe4bd, rim: 1.4, env: 0.40, shadow: 0.00, screen: 0 },
    { dist: 0.72, az: D(16),    pol: D(9),   offX:  0.100, offY: -0.004, rotY: 2.20, bg: 0xedf0e6, key: 2.1, keyCol: 0xfff2df, rim: 0.9, env: 0.95, shadow: 0.60, screen: 0 },
    { dist: 1.30, az: D(4),     pol: D(-3),  offX:  0.105, offY:  0.020, rotY: 2.90, bg: 0x0b0e09, key: 1.1, keyCol: 0xffd9a8, rim: 3.2, env: 0.40, shadow: 0.35, screen: 0 },
  ].map((p) => ({ ...p, bgC: new THREE.Color(p.bg), keyC: new THREE.Color(p.keyCol) }));

  const sections = [...document.querySelectorAll('[data-chapter]')];
  const tmpC = new THREE.Color(), tmpK = new THREE.Color();
  const cur = { ...POSES[0], bgC: POSES[0].bgC.clone(), keyC: POSES[0].keyC.clone() };
  const mobile = () => window.matchMedia('(max-width: 1080px)').matches;

  function poseAt(scrollCenterY) {
    const centres = sections.map((s) => s.offsetTop + s.offsetHeight / 2);
    if (scrollCenterY <= centres[0]) return POSES[0];
    for (let i = 0; i < centres.length - 1; i++) {
      if (scrollCenterY <= centres[i + 1]) {
        const t = THREE.MathUtils.clamp((scrollCenterY - centres[i]) / (centres[i + 1] - centres[i]), 0, 1);
        const e = t * t * (3 - 2 * t);
        const a = POSES[i], b = POSES[i + 1], o = {};
        for (const k of ['dist', 'az', 'pol', 'offX', 'offY', 'rotY', 'key', 'rim', 'env', 'shadow', 'screen']) {
          o[k] = a[k] + (b[k] - a[k]) * e;
        }
        o.bgC = tmpC.copy(a.bgC).lerp(b.bgC, e);
        o.keyC = tmpK.copy(a.keyC).lerp(b.keyC, e);
        return o;
      }
    }
    return POSES[POSES.length - 1];
  }

  function nearestPose(scrollCenterY) {
    let best = POSES[0], bd = Infinity;
    sections.forEach((s, i) => {
      const d = Math.abs(s.offsetTop + s.offsetHeight / 2 - scrollCenterY);
      if (d < bd) { bd = d; best = POSES[i]; }
    });
    return best;
  }

  function applyPose(p, dt) {
    const mob = mobile();
    const k = reduced ? 1 : 1 - Math.exp(-dt * 5);
    for (const key2 of ['dist', 'az', 'pol', 'offX', 'offY', 'rotY', 'key', 'rim', 'env', 'shadow', 'screen']) {
      cur[key2] += (p[key2] - cur[key2]) * k;
    }
    cur.bgC.lerp(p.bgC, k);
    cur.keyC.lerp(p.keyC, k);

    const cOffX = cur.offX * (mob ? 0.2 : 1);
    const cOffY = cur.offY + (mob ? 0.04 : 0);
    const cDist = framing.distance * cur.dist * (mob ? 1.5 : 1);
    const cAz = framing.azimuth + cur.az;
    const cPol = framing.polar + cur.pol - (mob ? 0.05 : 0);

    pivot.position.set(framing.target.x + cOffX, framing.target.y + cOffY, framing.target.z);
    pivot.rotation.y = cur.rotY;

    camera.position.set(
      framing.target.x + cDist * Math.sin(cPol) * Math.sin(cAz),
      framing.target.y + cDist * Math.cos(cPol),
      framing.target.z + cDist * Math.sin(cPol) * Math.cos(cAz)
    );
    camera.lookAt(framing.target.x, framing.target.y + (mob ? -0.016 : 0), framing.target.z);

    key.intensity = cur.key;
    key.color.copy(cur.keyC);
    rim.intensity = cur.rim;
    scene.environmentIntensity = cur.env;
    scene.background.copy(cur.bgC);
    contact.position.x = pivot.position.x;
    contact.position.z = pivot.position.z;
    contact.material.opacity = cur.shadow;
    ground.material.opacity = 0.22 * Math.min(1, cur.shadow * 2);

    const s = cur.screen;
    screenGroup.position.y = (floorY - 0.16) + (screenPlaced.y - (floorY - 0.16)) * s;
    screenGroup.position.x = screenPlaced.x + (mob ? -0.04 * (1 - s) : 0);
    frameMat.opacity = s;
    faceMat.opacity = s;
    standMat.opacity = s;
    screenGroup.visible = s > 0.02;
  }

  function resize() {
    const w = mount.clientWidth, h = mount.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  let last = performance.now();
  let running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; last = performance.now(); });

  function tick(now) {
    requestAnimationFrame(tick);
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const cy = window.scrollY + window.innerHeight / 2;
    applyPose(reduced ? nearestPose(cy) : poseAt(cy), reduced ? 1 : dt);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
}

init().catch(() => {
  mount.innerHTML = '';
  if (fallback) fallback.hidden = false;
});
