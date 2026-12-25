/* ==========================================================================
   AppleScene — one reusable WebGL scene for the whole scroll story.
   Owns: renderer, studio environment, lights, ground/contact shadow,
   the procedural Granny Smith model (js/apple-model.js), extra organic
   objects (rings / glass orbs / particles), the scroll-driven camera rig,
   adaptive quality (auto-degrade, as in the source viewer), resize,
   visibility pausing, context-loss handling and a static fallback hook.

   Scroll input arrives only as a normalised progress value (0..1) via
   setProgress(). The scene damps toward it internally, so reversing the
   scroll plays every keyframe backwards without jumps. No OrbitControls:
   camera ownership belongs exclusively to the scroll rig (+ a subtle
   pointer parallax), which avoids control conflicts with page scrolling.
   ========================================================================== */
import * as THREE from 'three';
import {
  CONFIG, QUALITY, LADDER, guessInitialLevel,
  buildAppleModel, buildStudioEnvironment, makeContactShadowTexture,
  computeFramingDistance,
} from './apple-model.js';

const LIGHT_BG = new THREE.Color(CONFIG.studio.light.bg);   // #f2f2ef
const DARK_BG = new THREE.Color(CONFIG.studio.dark.bg);     // #121311
const LIGHT_FLOOR = new THREE.Color(CONFIG.studio.light.floor);
const DARK_FLOOR = new THREE.Color(CONFIG.studio.dark.floor);

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

/* Piecewise keyframe interpolation over normalised story progress.
   keys: [[p, value], ...] sorted; smoothstepped between neighbours. */
function keyValue(keys, p) {
  if (p <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (p <= keys[i][0]) {
      const [p1, v1] = keys[i - 1], [p2, v2] = keys[i];
      return lerp(v1, v2, smooth(clamp01((p - p1) / Math.max(1e-6, p2 - p1))));
    }
  }
  return keys[keys.length - 1][1];
}

/* Background blend 0 (light studio) → 1 (dark studio) → 0 → 1 by chapter,
   so DOM theme switching in main.js shares these exact ranges. */
export function bgBlendAt(p) {
  return keyValue([[0, 0], [0.3, 0], [0.4, 1], [0.58, 1], [0.68, 0], [0.84, 0], [0.94, 1], [1, 1]], p);
}

export async function createAppleScene(mount, opts = {}) {
  const onFallback = opts.onFallback || (() => {});
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true, alpha: false, powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
  } catch (err) {
    onFallback(err);
    return nullFallback();
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = CONFIG.light.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if ('transmissionResolutionScale' in renderer) renderer.transmissionResolutionScale = 0.5;
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = LIGHT_BG.clone();
  scene.fog = new THREE.Fog(LIGHT_BG.clone(), CONFIG.studio.light.fogNear, CONFIG.studio.light.fogFar);

  const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, 0.01, 8);
  camera.position.set(0, 0.05, 0.3);

  /* Studio PMREM environment (original softboxes). */
  let envTexture = buildStudioEnvironment(renderer, scene);

  /* Lights (original values; shadow box widened because the scroll rig
     translates the fruit across the frame). */
  const keyLight = new THREE.DirectionalLight(0xfff4e6, CONFIG.light.key);
  keyLight.position.set(-0.22, 0.72, 0.22);
  keyLight.castShadow = true;
  keyLight.shadow.camera.near = 0.05;
  keyLight.shadow.camera.far = 1.6;
  const SB = 0.15;
  keyLight.shadow.camera.left = -SB; keyLight.shadow.camera.right = SB;
  keyLight.shadow.camera.top = SB; keyLight.shadow.camera.bottom = -SB;
  keyLight.shadow.bias = -0.00035;
  keyLight.shadow.normalBias = 0.0016;
  keyLight.shadow.radius = 3.4;
  scene.add(keyLight, keyLight.target);
  keyLight.target.position.set(0, 0.012, 0);

  const fillLight = new THREE.DirectionalLight(0xdce8ff, CONFIG.light.fill);
  fillLight.position.set(0.5, 0.16, 0.36);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0xffffff, CONFIG.light.rim);
  rimLight.position.set(0.12, 0.34, -0.55);
  scene.add(rimLight);

  /* Ground + contact shadow (original construction). */
  const groundMaterial = new THREE.MeshStandardMaterial({
    color: CONFIG.studio.light.floor, roughness: 0.78, metalness: 0, envMapIntensity: 0.25,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const contactTexture = makeContactShadowTexture();
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(0.12, 0.12),
    new THREE.MeshBasicMaterial({
      map: contactTexture, transparent: true, depthWrite: false, opacity: 0.7, toneMapped: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.renderOrder = 1;
  scene.add(contact);

  /* Extra organic objects ------------------------------------------------ */
  const extras = new THREE.Group();
  extras.name = 'extras';
  scene.add(extras);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x8fae6b, roughness: 0.32, metalness: 0.15,
    transparent: true, opacity: 0, envMapIntensity: 0.9,
  });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.0011, 12, 180), ringMat);
  ring1.rotation.set(1.15, 0.2, 0.35);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.0008, 12, 180), ringMat);
  ring2.rotation.set(1.45, -0.35, -0.2);
  ring2.position.y = 0.012;
  extras.add(ring1, ring2);

  const orbGlass = new THREE.MeshPhysicalMaterial({
    color: 0xeaf5e2, roughness: 0.06, metalness: 0,
    transmission: 0.92, thickness: 0.012, ior: 1.4,
    transparent: true, opacity: 0, envMapIntensity: 1.2,
  });
  const orbs = [];
  const orbDefs = [
    { r: 0.0105, pos: [0.085, 0.045, -0.02] },
    { r: 0.007, pos: [-0.095, 0.02, 0.03] },
    { r: 0.005, pos: [0.045, -0.055, 0.055] },
  ];
  for (const d of orbDefs) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(d.r, 32, 24), orbGlass);
    orb.position.set(...d.pos);
    orb.castShadow = false;
    extras.add(orb);
    orbs.push(orb);
  }

  /* Particle shell: instanced micro-spheres on a loose organic shell. */
  const PARTICLE_COUNT = 140;
  const particleGeo = new THREE.SphereGeometry(0.0009, 8, 6);
  const particleMat = new THREE.MeshStandardMaterial({
    color: 0xa9c48c, roughness: 0.5, metalness: 0,
    transparent: true, opacity: 0, emissive: 0x2c4a12, emissiveIntensity: 0.35,
  });
  const particles = new THREE.InstancedMesh(particleGeo, particleMat, PARTICLE_COUNT);
  {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const v = new THREE.Vector3();
    let seed = 712367;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const theta = rnd() * Math.PI * 2;
      const y = rnd() * 2 - 1;
      const rr = Math.sqrt(Math.max(0, 1 - y * y));
      const radius = 0.095 + rnd() * 0.075;
      v.set(Math.cos(theta) * rr * radius, y * radius * 0.75 + 0.02, Math.sin(theta) * rr * radius);
      const sc = 0.5 + rnd() * 1.5;
      s.set(sc, sc, sc);
      m4.compose(v, q, s);
      particles.setMatrixAt(i, v === null ? m4 : m4);
    }
    particles.instanceMatrix.needsUpdate = true;
  }
  extras.add(particles);

  /* Model lifecycle ------------------------------------------------------ */
  let model = null;
  let leafPivot = null;
  let leafBaseRotation = null;
  let framing = null;
  let level = guessInitialLevel();
  let busy = false;
  let downgrades = 0;

  function applyDPR() {
    const dpr = Math.min(window.devicePixelRatio || 1, QUALITY[level].dpr);
    renderer.setPixelRatio(dpr);
    if ('transmissionResolutionScale' in renderer) {
      renderer.transmissionResolutionScale = QUALITY[level].transmissionScale;
    }
  }
  function applyShadowQuality() {
    const size = QUALITY[level].shadow;
    keyLight.shadow.mapSize.set(size, size);
    if (keyLight.shadow.map) { keyLight.shadow.map.dispose(); keyLight.shadow.map = null; }
  }
  function disposeModel() {
    if (!model) return;
    scene.remove(model.group);
    model.group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
    model.dispose();
    model = null; leafPivot = null; leafBaseRotation = null;
  }
  async function buildAt(nextLevel) {
    busy = true;
    disposeModel();
    const built = await buildAppleModel(nextLevel, renderer, {
      camera,
      onStage: opts.onStage,
    });
    model = built;
    framing = built.framing;
    leafPivot = built.leaf.group;
    leafBaseRotation = built.leaf.group.rotation.clone();
    scene.add(built.group);

    const appleBox = built.appleBox;
    const groundY = (appleBox ? appleBox.min.y : -0.04) - 0.0001;
    ground.position.y = groundY;
    contact.position.y = groundY + 0.0002;
    contact.scale.setScalar(Math.max(0.8, (appleBox ? appleBox.getSize(new THREE.Vector3()).x : 0.08) / 0.30));
    extras.position.y = framing && framing.target ? framing.target.y : 0.02;

    applyDPR();
    applyShadowQuality();
    /* Glass orbs need real transmission; on low/mobile keep them simple. */
    const cheap = nextLevel === 'low' || nextLevel === 'medium';
    orbGlass.transmission = cheap ? 0 : 0.92;
    orbGlass.opacity = 0;
    busy = false;
    return built;
  }

  /* Scroll rig ------------------------------------------------------------
     Keyframes (p : story progress):
       0.00 arrival   — full framing, centred
       0.24 transform — fruit drifts right, camera swings
       0.46 detail    — close-up on skin / droplets
       0.66 space     — pulled wide, rings+orbs+particles appear
       0.84 content   — fruit settles right, smaller, calm
       1.00 finale    — widest, centred-low, brand moment            */
  const KEYS = {
    distMul: [[0, 1.0], [0.16, 1.02], [0.3, 0.92], [0.46, 0.5], [0.56, 0.85], [0.7, 1.55], [0.84, 1.28], [1, 1.85]],
    azOff:   [[0, 0], [0.3, 0.55], [0.46, 1.05], [0.66, 1.7], [0.84, 2.15], [1, 2.6]],
    polarOff:[[0, 0], [0.46, -0.22], [0.7, 0.1], [1, 0.06]],
    posX:    [[0, 0.02], [0.16, 0.026], [0.3, 0.038], [0.46, 0.028], [0.66, -0.02], [0.84, 0.045], [1, 0.0]],
    posY:    [[0, 0], [0.46, 0.004], [0.7, -0.004], [1, -0.01]],
    rotY:    [[0, 0], [0.46, 0.85], [0.7, 1.5], [1, 2.35]],
    extras:  [[0, 0], [0.5, 0], [0.66, 1], [0.84, 0.7], [1, 1]],
    scale:   [[0, 1], [0.46, 1], [0.7, 1], [1, 0.94]],
  };

  let targetProgress = opts.initialProgress || 0;
  let progress = targetProgress;
  let pointerX = 0, pointerY = 0, pointerTX = 0, pointerTY = 0;
  let swayTime = 0;
  let elapsed = 0;

  const sph = new THREE.Spherical(0.3, 1.3, 0.3);
  const bgColor = new THREE.Color();
  const floorColor = new THREE.Color();

  function applyRig(dt) {
    if (!framing || !model) return;
    const narrow = camera.aspect < 1 ? 0.55 : 1;
    const wide = camera.aspect > 1.6 ? 1.15 : 1;

    const distMul = keyValue(KEYS.distMul, progress);
    sph.radius = Math.max(0.03, framing.distance * distMul);
    sph.theta = framing.azimuth + keyValue(KEYS.azOff, progress) + pointerX * 0.055;
    sph.phi = THREE.MathUtils.clamp(
      framing.polar + keyValue(KEYS.polarOff, progress) + pointerY * 0.03, 0.15, Math.PI - 0.15);

    const group = model.group;
    const idleBob = reducedMotion ? 0 : Math.sin(elapsed * 0.55) * 0.0007;
    const idleRot = reducedMotion ? 0 : Math.sin(elapsed * 0.22) * 0.02;
    group.position.set(
      keyValue(KEYS.posX, progress) * narrow * wide,
      keyValue(KEYS.posY, progress) + idleBob,
      0,
    );
    const sc = keyValue(KEYS.scale, progress);
    group.scale.setScalar(sc);
    group.rotation.y = keyValue(KEYS.rotY, progress) + idleRot;

    /* Camera looks at the fruit's framed centre (not the moving group),
       so translating the group composes it left/right in the frame. */
    const target = framing.target;
    camera.position.setFromSpherical(sph).add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();

    /* Extras ride along with the fruit, fade/scale by chapter. */
    const ex = keyValue(KEYS.extras, progress);
    extras.position.x = group.position.x;
    extras.position.z = group.position.z;
    extras.position.y = (framing.target ? framing.target.y : 0.02) + group.position.y;
    extras.rotation.y = group.rotation.y * 0.55 + (reducedMotion ? 0 : elapsed * 0.02);
    extras.rotation.x = reducedMotion ? 0 : Math.sin(elapsed * 0.15) * 0.05;
    ringMat.opacity = ex * 0.85;
    orbGlass.opacity = ex * (orbGlass.transmission > 0 ? 1 : 0.5);
    particleMat.opacity = ex * 0.9;
    const es = 0.6 + ex * 0.4;
    extras.scale.setScalar(es);
    extras.visible = ex > 0.01;

    /* Contact shadow follows the fruit on the floor plane. */
    contact.position.x = group.position.x;
    contact.position.z = group.position.z;
    contact.material.opacity = 0.7 * (1 - Math.min(0.55, Math.abs(group.position.y) * 18)) * (1 - (distMul - 1) * 0.25 > 0 ? 1 : 1);

    /* Shadow light target follows so the fruit never leaves the shadow box. */
    keyLight.target.position.set(group.position.x, 0.012, group.position.z);

    /* Background / fog / floor blend (shared ranges with DOM theme). */
    const b = bgBlendAt(progress);
    bgColor.copy(LIGHT_BG).lerp(DARK_BG, b);
    scene.background.copy(bgColor);
    if (scene.fog) {
      scene.fog.color.copy(bgColor);
      scene.fog.near = lerp(CONFIG.studio.light.fogNear, CONFIG.studio.dark.fogNear, b);
      scene.fog.far = lerp(CONFIG.studio.light.fogFar, CONFIG.studio.dark.fogFar, b);
    }
    floorColor.copy(LIGHT_FLOOR).lerp(DARK_FLOOR, b);
    groundMaterial.color.copy(floorColor);
    keyLight.intensity = lerp(CONFIG.light.key, CONFIG.light.key * 1.12, b);
    rimLight.intensity = lerp(CONFIG.light.rim, CONFIG.light.rim * 1.25, b);

    /* Leaf sway — original draught response, attachment point fixed. */
    if (leafPivot && leafBaseRotation && !reducedMotion) {
      swayTime += dt;
      leafPivot.rotation.z = leafBaseRotation.z + Math.sin(swayTime * 0.62) * 0.011;
      leafPivot.rotation.y = leafBaseRotation.y + Math.sin(swayTime * 0.47 + 1.3) * 0.009;
      leafPivot.rotation.x = leafBaseRotation.x + Math.sin(swayTime * 0.81 + 0.4) * 0.006;
    }
  }

  /* Resize ---------------------------------------------------------------- */
  function resize() {
    const w = Math.max(1, mount.clientWidth || window.innerWidth);
    const h = Math.max(1, mount.clientHeight || window.innerHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (framing && model) framing.distance = computeFramingDistance(camera);
  }
  const ro = new ResizeObserver(() => resize());
  ro.observe(mount);
  resize();

  /* Render loop with visibility pausing + original auto-degrade watch. */
  let raf = 0;
  let running = false;
  let inView = true;
  const perf = { ema: 16.7, timer: 0, settle: 2.5 };
  const clock = new THREE.Clock();

  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    /* Damp progress & pointer so scroll scrubs feel like camera moves —
       still a pure function of scroll position: reversible, no jumps. */
    const kp = reducedMotion ? 1 : 1 - Math.exp(-dt * 7);
    progress += (targetProgress - progress) * kp;
    pointerX += (pointerTX - pointerX) * (1 - Math.exp(-dt * 3.2));
    pointerY += (pointerTY - pointerY) * (1 - Math.exp(-dt * 3.2));
    applyRig(dt);
    renderer.render(scene, camera);

    if (perf.settle > 0) {
      perf.settle -= dt;
    } else if (!busy) {
      const ms = dt * 1000;
      if (ms > 0 && ms < 250) perf.ema = perf.ema * 0.93 + ms * 0.07;
      perf.timer += dt;
      if (perf.timer > 1.2) {
        perf.timer = 0;
        const fps = 1000 / Math.max(1, perf.ema);
        if (fps < 44 && downgrades < 2) {
          const idx = LADDER.indexOf(level);
          if (idx > 0) {
            downgrades++;
            level = LADDER[idx - 1];
            buildAt(level).catch(() => onFallback(new Error('quality rebuild failed')));
          }
        }
      }
    }
  }
  function startLoop() {
    if (running) return;
    running = true;
    clock.getDelta();
    raf = requestAnimationFrame(frame);
  }
  function stopLoop() {
    running = false;
    cancelAnimationFrame(raf);
  }
  const io = new IntersectionObserver((entries) => {
    inView = entries[0].isIntersecting;
    if (inView && !document.hidden) startLoop(); else stopLoop();
  }, { threshold: 0.02 });
  io.observe(mount);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else if (inView) { clock.getDelta(); startLoop(); }
  });

  /* Context loss / restore */
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    stopLoop();
    onFallback(new Error('webglcontextlost'));
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    resize();
    buildAt(level).then(() => { if (inView && !document.hidden) startLoop(); })
      .catch((err) => onFallback(err));
  });

  /* Pointer parallax (fine pointers only; never hijacks touch scroll). */
  let onPointerMove = null;
  if (finePointer && !reducedMotion) {
    onPointerMove = (e) => {
      pointerTX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerTY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }

  /* Boot the model. */
  try {
    await buildAt(level);
    resize();
  } catch (err) {
    onFallback(err);
    return nullFallback();
  }
  startLoop();
  mount.classList.add('is-ready');

  return {
    setProgress(p) { targetProgress = clamp01(p); },
    getProgress() { return progress; },
    getLevel() { return level; },
    renderOnce() { applyRig(0); renderer.render(scene, camera); },
    dispose() {
      stopLoop();
      io.disconnect();
      ro.disconnect();
      if (onPointerMove) window.removeEventListener('pointermove', onPointerMove);
      disposeModel();
      scene.traverse((o) => {
        if (o.isMesh || o.isInstancedMesh) {
          o.geometry?.dispose?.();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => m?.dispose?.());
        }
      });
      contactTexture.dispose();
      envTexture?.dispose?.();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

function nullFallback() {
  return {
    setProgress() {}, getProgress() { return 0; }, getLevel() { return 'fallback'; },
    renderOnce() {}, dispose() {},
  };
}
