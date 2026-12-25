/* Concept B — Creative Advertising Studio.
   One WebGL scene; scroll pose is a reversible function of position.
   Chapters: paper hero → dark services (apple + advertising screen) →
   paper works (apple exits) → green-tint why → dark contact. */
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
  x.fillStyle = '#10130b'; x.fillRect(0, 0, 640, 360);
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
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  mount.appendChild(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (fallback) fallback.hidden = false;
  });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf4f2ec);
  buildStudioEnvironment(renderer, scene);
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, 0.01, 8);

  const key = new THREE.DirectionalLight(0xfff3e2, 2.1);
  key.position.set(-0.22, 0.72, 0.22);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.05; key.shadow.camera.far = 1.6;
  const SB = 0.17;
  key.shadow.camera.left = -SB; key.shadow.camera.right = SB;
  key.shadow.camera.top = SB; key.shadow.camera.bottom = -SB;
  key.shadow.bias = -0.00035; key.shadow.normalBias = 0.0016;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xdfe8d8, 0.5);
  fill.position.set(0.5, 0.16, 0.36);
  const rim = new THREE.DirectionalLight(0xffffff, 1.1);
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
    new THREE.ShadowMaterial({ opacity: 0.2 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = floorY;
  ground.receiveShadow = true;
  scene.add(ground);

  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(0.13, 0.13),
    new THREE.MeshBasicMaterial({ map: makeContactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.6, toneMapped: false })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = floorY + 0.0006;
  contact.renderOrder = 1;
  scene.add(contact);

  /* Advertising screen (МФЦ): frame + emissive canvas face.
     Presence is continuous (pose.screen 0..1) so scrubbing is reversible. */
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
  scene.add(screenGroup);
  const screenPlaced = new THREE.Vector3(framing.target.x - 0.148, floorY + 0.118, framing.target.z - 0.015);
  screenGroup.position.copy(screenPlaced).y = floorY - 0.16;
  screenGroup.rotation.y = 0.3;

  const POSES = [
    { dist: 1.05, az: 0,        pol: 0,     offX:  0.095, offY: 0.004, rotY: 0.30, bg: 0xf4f2ec, key: 2.1, keyCol: 0xfff3e2, rim: 1.1, env: 0.90, shadow: 0.60, screen: 0 },
    { dist: 1.45, az: D(-10),   pol: D(-3), offX:  0.058, offY: 0.010, rotY: 1.15, bg: 0x101109, key: 1.5, keyCol: 0xffe9c9, rim: 2.3, env: 0.50, shadow: 0.40, screen: 1 },
    { dist: 1.30, az: D(5),     pol: D(3),  offX:  0.155, offY: -0.20, rotY: 1.80, bg: 0xf4f2ec, key: 1.6, keyCol: 0xfff3e2, rim: 0.9, env: 0.60, shadow: 0.00, screen: 0 },
    { dist: 0.80, az: D(12),    pol: D(-4), offX: -0.098, offY: 0.004, rotY: 2.50, bg: 0xe6edd8, key: 2.0, keyCol: 0xfff6e6, rim: 1.0, env: 0.95, shadow: 0.55, screen: 0 },
    { dist: 1.25, az: D(4),     pol: D(-2), offX: -0.092, offY: 0.022, rotY: 3.10, bg: 0x101109, key: 1.4, keyCol: 0xffe9c9, rim: 2.5, env: 0.45, shadow: 0.38, screen: 0 },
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

    const cOffX = cur.offX * (mob ? 0.22 : 1);
    const cOffY = cur.offY + (mob ? 0.035 : 0);
    const cDist = framing.distance * cur.dist * (mob ? 1.45 : 1);
    const cAz = framing.azimuth + cur.az;
    const cPol = framing.polar + cur.pol - (mob ? 0.06 : 0);

    pivot.position.set(framing.target.x + cOffX, framing.target.y + cOffY, framing.target.z);
    pivot.rotation.y = cur.rotY;

    camera.position.set(
      framing.target.x + cDist * Math.sin(cPol) * Math.sin(cAz),
      framing.target.y + cDist * Math.cos(cPol),
      framing.target.z + cDist * Math.sin(cPol) * Math.cos(cAz)
    );
    camera.lookAt(framing.target.x, framing.target.y + (mob ? -0.014 : 0), framing.target.z);

    key.intensity = cur.key;
    key.color.copy(cur.keyC);
    rim.intensity = cur.rim;
    scene.environmentIntensity = cur.env;
    scene.background.copy(cur.bgC);
    contact.position.x = pivot.position.x;
    contact.position.z = pivot.position.z;
    contact.material.opacity = cur.shadow;
    ground.material.opacity = 0.2 * Math.min(1, cur.shadow * 2);

    const s = cur.screen;
    screenGroup.position.y = (floorY - 0.16) + (screenPlaced.y - (floorY - 0.16)) * s;
    screenGroup.position.x = screenPlaced.x + (mob ? 0.05 * (1 - s) : 0);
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
