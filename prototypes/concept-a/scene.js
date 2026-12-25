/* Concept A — Organic Luxury.
   One WebGL scene reused across chapters (no per-screen contexts).
   Scroll is a pure, reversible function of scroll position: pose is
   interpolated between chapter centres, never wheel-hijacked.
   The apple lives in the empty visual column; text panels are opaque. */
import * as THREE from 'three';
import {
  buildAppleModel, buildStudioEnvironment, makeContactShadowTexture,
  guessInitialLevel, CONFIG,
} from '../../js/apple-model.js';

const mount = document.getElementById('gl');
const fallback = document.querySelector('.gl-fallback');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const D = THREE.MathUtils.degToRad;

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
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  mount.appendChild(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (fallback) fallback.hidden = false;
  });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf2eee4);
  buildStudioEnvironment(renderer, scene);
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, 0.01, 8);

  const key = new THREE.DirectionalLight(0xfff1dd, 1.7);
  key.position.set(-0.22, 0.72, 0.22);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.05; key.shadow.camera.far = 1.6;
  const SB = 0.16;
  key.shadow.camera.left = -SB; key.shadow.camera.right = SB;
  key.shadow.camera.top = SB; key.shadow.camera.bottom = -SB;
  key.shadow.bias = -0.00035; key.shadow.normalBias = 0.0016;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xdfe8d8, 0.55);
  fill.position.set(0.5, 0.16, 0.36);
  const rim = new THREE.DirectionalLight(0xffffff, 0.7);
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
    new THREE.ShadowMaterial({ opacity: 0.16 })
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

  /* Chapter poses: dist = × framing distance, off = metres from centre. */
  const POSES = [
    { dist: 1.02, az: 0,        pol: 0,  offX:  0.098, offY:  0.004, rotY: 0.35, bg: 0xf2eee4, key: 1.7, keyCol: 0xfff1dd, rim: 0.7, env: 0.85, shadow: 0.60 },
    { dist: 0.60, az: D(-18),   pol: D(-8), offX:  0.104, offY:  0.012, rotY: 0.95, bg: 0xece6d6, key: 1.5, keyCol: 0xfff3e0, rim: 0.6, env: 0.80, shadow: 0.35 },
    { dist: 1.25, az: D(6),     pol: D(4),  offX:  0.17,  offY: -0.20,  rotY: 1.35, bg: 0xf2eee4, key: 1.2, keyCol: 0xfff1dd, rim: 0.5, env: 0.50, shadow: 0.00 },
    { dist: 0.85, az: D(14),    pol: D(-4), offX: -0.098, offY:  0.002, rotY: 1.95, bg: 0xe7e0cd, key: 1.8, keyCol: 0xfff6e8, rim: 0.9, env: 0.90, shadow: 0.52 },
    { dist: 1.18, az: D(6),     pol: D(-2), offX:  0.088, offY:  0.030, rotY: 2.45, bg: 0xf2eee4, key: 1.6, keyCol: 0xfff1dd, rim: 0.7, env: 0.80, shadow: 0.42 },
  ].map((p) => ({ ...p, bgC: new THREE.Color(p.bg), keyC: new THREE.Color(p.keyCol) }));

  const sections = [...document.querySelectorAll('[data-chapter]')];
  const tmpC = new THREE.Color(), tmpK = new THREE.Color();
  const cur = { ...POSES[0] };
  const mobile = () => window.matchMedia('(max-width: 1020px)').matches;

  function poseAt(scrollCenterY) {
    const centres = sections.map((s) => s.offsetTop + s.offsetHeight / 2);
    if (scrollCenterY <= centres[0]) return POSES[0];
    for (let i = 0; i < centres.length - 1; i++) {
      if (scrollCenterY <= centres[i + 1]) {
        const t = THREE.MathUtils.clamp((scrollCenterY - centres[i]) / (centres[i + 1] - centres[i]), 0, 1);
        const e = t * t * (3 - 2 * t);
        const a = POSES[i], b = POSES[i + 1], o = {};
        for (const k of ['dist', 'az', 'pol', 'offX', 'offY', 'rotY', 'key', 'rim', 'env', 'shadow']) {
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
    const offX = p.offX * (mob ? 0.25 : 1);
    const offY = p.offY + (mob ? 0.03 : 0);
    const dist = framing.distance * p.dist * (mob ? 1.4 : 1);
    const az = framing.azimuth + p.az;
    const pol = framing.polar + p.pol - (mob ? 0.06 : 0);

    const k = reduced ? 1 : 1 - Math.exp(-dt * 5);
    for (const key2 of ['dist', 'az', 'pol', 'offX', 'offY', 'rotY', 'key', 'rim', 'env', 'shadow']) {
      cur[key2] += (p[key2] - cur[key2]) * k;
    }
    cur.bgC.copy(cur.bgC || p.bgC).lerp(p.bgC, k);
    cur.keyC.copy(cur.keyC || p.keyC).lerp(p.keyC, k);

    const cOffX = cur.offX * (mob ? 0.25 : 1);
    const cOffY = cur.offY + (mob ? 0.03 : 0);
    const cDist = framing.distance * cur.dist * (mob ? 1.4 : 1);
    const cAz = framing.azimuth + cur.az;
    const cPol = framing.polar + cur.pol - (mob ? 0.06 : 0);

    pivot.position.set(framing.target.x + cOffX, framing.target.y + cOffY, framing.target.z);
    pivot.rotation.y = cur.rotY;

    camera.position.set(
      framing.target.x + cDist * Math.sin(cPol) * Math.sin(cAz),
      framing.target.y + cDist * Math.cos(cPol),
      framing.target.z + cDist * Math.sin(cPol) * Math.cos(cAz)
    );
    camera.lookAt(framing.target.x, framing.target.y + (mob ? -0.012 : 0), framing.target.z);

    key.intensity = cur.key;
    key.color.copy(cur.keyC);
    rim.intensity = cur.rim;
    scene.environmentIntensity = cur.env;
    scene.background.copy(cur.bgC);
    contact.position.x = pivot.position.x;
    contact.position.z = pivot.position.z;
    contact.material.opacity = cur.shadow;
    ground.material.opacity = 0.16 * Math.min(1, cur.shadow * 2);
  }

  /* seed cur colours properly */
  cur.bgC = POSES[0].bgC.clone(); cur.keyC = POSES[0].keyC.clone();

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
    const target = reduced ? nearestPose(cy) : poseAt(cy);
    applyPose(target, reduced ? 1 : dt);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
}

init().catch(() => {
  mount.innerHTML = '';
  if (fallback) fallback.hidden = false;
});
