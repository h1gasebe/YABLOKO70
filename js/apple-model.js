/* ==========================================================================
   Granny Smith — procedural apple model (extracted module).
   Source: user-provided `index (1).html` (Three.js 0.169.0), integrated
   2026-12-25 for YABLOKO70. Geometry, skin, droplets, stem, leaf and calyx
   builders are the original procedural implementations, preserved except
   ADAPTED spots (demo UI / OrbitControls / veil labels removed; renderer
   and camera passed in explicitly). See docs/3D_INTEGRATION.md.
   ========================================================================== */
import * as THREE from 'three';

/* -- 1. CONFIG / QUALITY / noise (original) -- */
  const CONFIG = {
    seed: 0x5eed1e,

    apple: {
      radius: 0.0405,        // 81 mm across
      heightScale: 1.060,    // height / width
      poleExpTop: 2.90,      // broad shoulders that still roll over
      poleExpBase: 2.35,     // the base squares off where it meets the table
      silhouette: 0.435,     // < 0.5 is fuller than a sphere
      shoulder: 0.010,
      belly: 0.035,          // widest point sits below the equator
      taper: 0.120,
      lobing: 0.011,         // subtle five-lobed body
      asymmetry: 0.040,      // never a surface of revolution
      lean: 0.050,           // organic tilt off the vertical axis
      noiseAmp: 0.0072,      // low-frequency organic swelling
      noiseScale: 3.1,
      topCavity: 0.255,      // gaussian well around the stem
      topCavityWidth: 0.380, // in radians of polar angle
      topNeck: 0.095,
      topRidge: 0.012,       // raised ring around the well
      calyxDepth: 0.058,     // shallow basin at the base
      calyxWidth: 0.500,
      calyxLobes: 0.012,
      segments: [220, 160],  // [around, pole to pole] — overridden by quality
    },

    skin: {
      // Organic blend of Granny Smith greens; never applied as stripes.
      deep: 0x2c5405,
      natural: 0x4a830d,
      granny: 0x69a31b,
      lime: 0x84ba28,
      yellow: 0xa4c744,
      pale: 0xb9d076,
      roughness: 0.36,
      clearcoat: 0.38,
      clearcoatRoughness: 0.13,
      ior: 1.45,
      sheen: 0.12,
      lenticels: 9000,       // micro-dots, scaled by texture area
      relief: 0.0011,        // bump strength in metres
    },

    droplets: {
      small:  { count: 280, r: [0.000110, 0.000300], h: 0.78 },
      medium: { count: 62,  r: [0.000330, 0.000820], h: 0.68 },
      large:  { count: 13,  r: [0.000900, 0.001800], h: 0.58 },
      minGap: 0.0016,
      clusterCount: 6,
    },

    stem: {
      length: 0.0225,
      radiusBase: 0.00215,
      radiusTip: 0.00130,
      radialSegments: 26,
      tubularSegments: 54,
      bend: 0.0032,
    },

    leaf: {
      length: 0.0435,
      width: 0.0245,
      droop: 0.0060,
      cup: 0.0058,
      twist: 0.11,
      serration: 0.065,
      petiole: 0.0062,
      lengthSegments: 128,
      widthSegments: 40,
      veinPairs: 11,
    },

    camera: {
      fov: 26,               // ≈ 80 mm equivalent: no wide-angle distortion
      fill: 0.76,            // fraction of the viewport the whole plant spans
      azimuth: 18,           // degrees
      elevation: 18,         // degrees above the equator
      frameScale: 1.18,      // room above the fruit for stem and leaf
    },

    light: {
      key: 2.2,
      fill: 0.38,
      rim: 1.5,
      exposure: 0.92,
      envIntensity: 1.0,
    },

    studio: {
      light: { bg: 0xf2f2ef, floor: 0xe9e9e4, fogNear: 0.40, fogFar: 1.30 },
      dark:  { bg: 0x121311, floor: 0x1b1c18, fogNear: 0.34, fogFar: 1.10 },
    },

    quality: 'auto',
  };

  /* Quality ladder. Each rung is a complete description of the scene. */
  const QUALITY = {
    low: {
      apple: [96, 64], skin: 1024, detail: 512, shadow: 1024, dpr: 1.0,
      droplets: { small: 70, medium: 10, large: 3 },
      veins: false, aniso: 2, transmissionScale: 0.35,
    },
    medium: {
      apple: [150, 108], skin: 2048, detail: 1024, shadow: 1536, dpr: 1.5,
      droplets: { small: 150, medium: 28, large: 6 },
      veins: true, aniso: 4, transmissionScale: 0.45,
    },
    high: {
      apple: [220, 160], skin: 2048, detail: 2048, shadow: 2048, dpr: 2.0,
      droplets: { small: 280, medium: 62, large: 13 },
      veins: true, aniso: 8, transmissionScale: 0.5,
    },
    ultra: {
      apple: [320, 256], skin: 4096, detail: 2048, shadow: 3072, dpr: 2.0,
      droplets: { small: 400, medium: 96, large: 19 },
      veins: true, aniso: 16, transmissionScale: 0.6,
    },
  };

  const LADDER = ['low', 'medium', 'high', 'ultra'];

  /* ───────────────────── 2. SEEDED RANDOM GENERATOR ───────────────────── */

  function mulberry32(seed) {
    let a = seed >>> 0;
    const api = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    api.range = (lo, hi) => lo + api() * (hi - lo);
    api.int = (lo, hi) => Math.floor(api.range(lo, hi + 1));
    api.gauss = () => {
      const u = Math.max(1e-9, api());
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * api());
    };
    api.pick = (arr) => arr[Math.min(arr.length - 1, Math.floor(api() * arr.length))];
    return api;
  }

  /* ───────────────────────── 3. NOISE FUNCTIONS ───────────────────────── */

  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0 || 1e-9), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const mix = (a, b, t) => a + (b - a) * t;

  /* Deterministic hash → [0,1). Used for value noise (3D) and tiling noise (2D). */
  function hash3(i, j, k, seed) {
    let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647) ^ seed;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function valueNoise3(x, y, z, seed) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
    const c000 = hash3(xi, yi, zi, seed),       c100 = hash3(xi + 1, yi, zi, seed);
    const c010 = hash3(xi, yi + 1, zi, seed),   c110 = hash3(xi + 1, yi + 1, zi, seed);
    const c001 = hash3(xi, yi, zi + 1, seed),   c101 = hash3(xi + 1, yi, zi + 1, seed);
    const c011 = hash3(xi, yi + 1, zi + 1, seed), c111 = hash3(xi + 1, yi + 1, zi + 1, seed);
    const x00 = mix(c000, c100, xf), x10 = mix(c010, c110, xf);
    const x01 = mix(c001, c101, xf), x11 = mix(c011, c111, xf);
    return mix(mix(x00, x10, yf), mix(x01, x11, yf), zf);
  }

  function fbm3(x, y, z, octaves = 3, seed = 1337) {
    let sum = 0, amp = 0.5, norm = 0, f = 1;
    for (let o = 0; o < octaves; o++) {
      sum += amp * valueNoise3(x * f, y * f, z * f, seed + o * 71);
      norm += amp;
      amp *= 0.5;
      f *= 2.03;
    }
    return sum / norm;
  }

  /* Tileable 2D value noise, period in lattice cells. Keeps the UV seam invisible. */
  function tileNoise2(x, y, period, seed) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = fade(x - xi), yf = fade(y - yi);
    const xi0 = ((xi % period) + period) % period, yi0 = ((yi % period) + period) % period;
    const xi1 = (xi0 + 1) % period, yi1 = (yi0 + 1) % period;
    const c00 = hash3(xi0, yi0, 0, seed), c10 = hash3(xi1, yi0, 0, seed);
    const c01 = hash3(xi0, yi1, 0, seed), c11 = hash3(xi1, yi1, 0, seed);
    return mix(mix(c00, c10, xf), mix(c01, c11, xf), yf);
  }

  function fbmTile2(x, y, period, octaves, seed) {
    let sum = 0, amp = 0.5, norm = 0, f = 1;
    for (let o = 0; o < octaves; o++) {
      sum += amp * tileNoise2(x * f, y * f, period * f, seed + o * 37);
      norm += amp;
      amp *= 0.5;
      f *= 2;
    }
    return sum / norm;
  }

  /* ───────────────────────── 4. SMALL UTILITIES ───────────────────────── */

  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => reduceMotionQuery.matches;
  const status = (msg) => { const el = document.getElementById('status'); if (el) el.textContent = msg; };

  const rgba = (hex, a) => {
    const c = new THREE.Color(hex);
    return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;
  };

  function makeCanvas(size, h) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = h || size;
    return c;
  }

  
/* -- 2. Surface, skin, droplets, stem, leaf, calyx (original) -- */
  const _srf = new THREE.Vector3();
  const _nP = new THREE.Vector3();
  const _nU = new THREE.Vector3();
  const _nV = new THREE.Vector3();

  function appleSurface(u, v, target) {
    const A = CONFIG.apple;
    const theta = u * Math.PI * 2;
    const phi = v * Math.PI;
    const cy = Math.cos(phi);
    const sy = Math.sin(phi);

    // Fuller than a sphere: the superellipse profile keeps the shoulders high
    // and squares off the base, which is what reads as "apple" in silhouette.
    const poleE = cy > 0 ? A.poleExpTop : A.poleExpBase;
    let radial = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(cy), poleE)), A.silhouette);
    radial *= 1 + A.shoulder * cy - A.taper * cy * cy;
    // The belly: widest a little below the middle, as on a real Granny Smith.
    radial *= 1 + A.belly * Math.exp(-Math.pow((cy + 0.22) / 0.55, 2));
    // A soft raised ridge where the shoulder rolls into the stem well.
    radial *= 1 + A.topRidge * Math.exp(-Math.pow((phi - 0.48) / 0.26, 2));

    // Five-lobed body — felt at the calyx, hinted at the shoulders.
    const lobeW = smoothstep(0.30, 1.0, v) * 0.85 + (1 - smoothstep(0.0, 0.30, v)) * 0.18;
    radial *= 1 + A.lobing * lobeW * Math.cos(5 * theta + 0.65);

    // Organic asymmetry, stronger below the equator.
    const asym = Math.sin(theta + 1.15) * 0.62 + Math.sin(2 * theta + 2.35) * 0.38;
    radial *= 1 + A.asymmetry * asym * (0.42 + 0.58 * smoothstep(0.12, 0.92, v));

    // Broad swelling: the quiet irregularity of a real fruit.
    const nx = sy * Math.cos(theta);
    const nz = sy * Math.sin(theta);
    const swelling = fbm3(
      nx * A.noiseScale + 9.7,
      cy * A.noiseScale + 3.1,
      nz * A.noiseScale + 6.3,
      3,
      20251
    );
    radial *= 1 + A.noiseAmp * (swelling - 0.5) * 2;

    // Stem well: gaussian depression, with the neck pulled in around it.
    const topW = Math.exp(-Math.pow(phi / A.topCavityWidth, 2));
    radial *= 1 - A.topNeck * topW;
    let y = cy - A.topCavity * topW;

    // Calyx basin: wide, shallow, five soft lobes.
    const botW = Math.exp(-Math.pow((Math.PI - phi) / A.calyxWidth, 2));
    y += A.calyxDepth * botW;
    y -= A.calyxLobes * botW * Math.cos(5 * theta - 0.4);

    const R = A.radius;
    const r = R * radial;
    const lean = A.lean * (1 - cy) * 0.5;

    target.set(
      Math.cos(theta) * r + R * lean,
      y * R * A.heightScale,
      Math.sin(theta) * r + R * lean * 0.35
    );
    return target;
  }

  /* Analytic normal from finite differences of the surface itself: no seam,
     no pole singularity, no reliance on triangle winding. */
  function appleNormal(u, v, target) {
    const eps = 0.0016;
    appleSurface(u, v, _nP);
    appleSurface(u + eps, v, _nU);
    appleSurface(u, v + eps, _nV);
    _nU.sub(_nP);
    _nV.sub(_nP);
    target.crossVectors(_nU, _nV);
    if (target.lengthSq() < 1e-16) {
      target.set(0, v < 0.5 ? 1 : -1, 0);
    }
    target.normalize();
    if (target.dot(_nP) < 0) target.negate();
    return target;
  }

  /* ══════════════════ 11. APPLE GEOMETRY GENERATOR ══════════════════ */

  /* Reverses every triangle if the signed volume comes out negative, so the
     mesh is guaranteed to be wound outward whatever order the fans use. */
  function ensureOutwardWinding(positions, index) {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    let volume = 0;
    for (let i = 0; i < index.length; i += 3) {
      a.fromArray(positions, index[i] * 3);
      b.fromArray(positions, index[i + 1] * 3);
      c.fromArray(positions, index[i + 2] * 3);
      volume += a.dot(b.cross(c)) / 6;
    }
    if (volume < 0) {
      for (let i = 0; i < index.length; i += 3) {
        const t = index[i + 1];
        index[i + 1] = index[i + 2];
        index[i + 2] = t;
      }
    }
    return volume;
  }

  function createAppleGeometry(segX, segY) {
    const cols = segX + 1;          // duplicated seam column keeps UVs clean
    const rings = segY - 1;
    const count = 2 + rings * cols; // top apex + rings + bottom apex
    const positions = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const index = [];

    const p = new THREE.Vector3();
    const n = new THREE.Vector3();

    // Top apex — the floor of the stem well.
    appleSurface(0.5, 0, p);
    positions.set([p.x, p.y, p.z], 0);
    normals.set([0, 1, 0], 0);
    uvs.set([0.5, 0], 0);

    let k = 1;
    for (let j = 1; j <= rings; j++) {
      const v = j / segY;
      for (let i = 0; i <= segX; i++) {
        const u = i / segX;
        appleSurface(u, v, p);
        appleNormal(u, v, n);
        const o = k * 3;
        positions[o] = p.x; positions[o + 1] = p.y; positions[o + 2] = p.z;
        normals[o] = n.x; normals[o + 1] = n.y; normals[o + 2] = n.z;
        uvs[k * 2] = u; uvs[k * 2 + 1] = v;
        k++;
      }
    }

    // Bottom apex — the centre of the calyx basin.
    appleSurface(0.5, 1, p);
    const bottom = count - 1;
    positions.set([p.x, p.y, p.z], bottom * 3);
    normals.set([0, -1, 0], bottom * 3);
    uvs.set([0.5, 1], bottom * 2);

    // Top fan.
    for (let i = 0; i < segX; i++) index.push(0, 1 + i + 1, 1 + i);

    // Body quads.
    for (let j = 0; j < rings - 1; j++) {
      const rowA = 1 + j * cols;
      const rowB = 1 + (j + 1) * cols;
      for (let i = 0; i < segX; i++) {
        const a = rowA + i, b = rowA + i + 1, c = rowB + i, d = rowB + i + 1;
        index.push(a, b, c, b, d, c);
      }
    }

    // Bottom fan.
    const last = 1 + (rings - 1) * cols;
    for (let i = 0; i < segX; i++) index.push(last + i, last + i + 1, bottom);

    const indices = new Uint32Array(index);
    ensureOutwardWinding(positions, indices);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    geometry.computeBoundingSphere();
    return geometry;
  }

  /* ═══════════════ 12. APPLE TEXTURE GENERATOR (PROCEDURAL) ═══════════════ */

  const rgbOf = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
  const cssRgb = (hex, a) => { const c = rgbOf(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

  /* Granny Smith greens, sampled along one continuous ramp. */
  const SKIN_RAMP = [
    [0.00, CONFIG.skin.deep],
    [0.20, CONFIG.skin.natural],
    [0.46, CONFIG.skin.granny],
    [0.70, CONFIG.skin.lime],
    [0.88, CONFIG.skin.yellow],
    [1.00, CONFIG.skin.pale],
  ];

  function skinColorAt(t) {
    t = clamp(t, 0, 1);
    for (let i = 1; i < SKIN_RAMP.length; i++) {
      if (t <= SKIN_RAMP[i][0]) {
        const [t0, h0] = SKIN_RAMP[i - 1];
        const [t1, h1] = SKIN_RAMP[i];
        const f = (t - t0) / (t1 - t0 || 1);
        const a = rgbOf(h0), b = rgbOf(h1);
        return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)];
      }
    }
    return rgbOf(CONFIG.skin.pale);
  }

  function generateLenticels(size, count, seed) {
    const rng = mulberry32(seed);
    const scale = size / 2048;
    const out = [];
    for (let i = 0; i < count; i++) {
      // Avoid the two poles, where UV density collapses.
      const v = 0.035 + Math.pow(rng(), 0.92) * 0.93;
      const u = rng();
      const r = (0.55 + Math.pow(rng(), 2.4) * 2.9) * scale;
      out.push({
        x: u * size,
        y: v * size,
        r,
        alpha: 0.10 + rng() * 0.26,
        squash: 0.55 + rng() * 0.9,
        angle: rng() * Math.PI,
        dark: rng() < 0.18,
        halo: rng() < 0.42,
      });
    }
    return out;
  }

  function paintLenticels(ctx, lenticels, size, mode) {
    const TAU = Math.PI * 2;

    /* Equirectangular UVs stretch the u axis by two to one at the equator, so
       every dot is squeezed by half before it is drawn: what lands on the skin
       is a round lenticel, not a smear. */
    const dot = (d, shift) => {
      ctx.save();
      ctx.translate(d.x + shift, d.y);
      ctx.scale(0.5, d.squash);
      ctx.rotate(d.angle);
      const r = Math.max(0.55, d.r);
      if (mode === 'color') {
        if (d.halo) {
          ctx.beginPath();
          ctx.arc(0, 0, r * 2.4, 0, TAU);
          ctx.fillStyle = d.dark ? 'rgba(52,48,22,0.09)' : 'rgba(126,152,66,0.10)';
          ctx.fill();
        }
        // Corky rim, then the pale core sitting in it.
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.32, 0, TAU);
        ctx.fillStyle = d.dark ? 'rgba(84,76,34,0.20)' : 'rgba(146,158,84,0.18)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.fillStyle = d.dark
          ? `rgba(108,98,46,${d.alpha * 0.75})`
          : `rgba(236,243,205,${d.alpha})`;
        ctx.fill();
      } else if (mode === 'rough') {
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.4, 0, TAU);
        ctx.fillStyle = d.dark ? 'rgba(214,214,214,0.22)' : 'rgba(188,188,188,0.34)';
        ctx.fill();
      } else if (mode === 'bump') {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, r * 1.5));
        g.addColorStop(0, 'rgba(255,255,255,0.92)');
        g.addColorStop(0.62, 'rgba(255,255,255,0.30)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.5, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    };

    for (const d of lenticels) {
      dot(d, 0);
      // Keep the pattern seamless across the U wrap.
      if (d.x < d.r * 4) dot(d, size);
      if (d.x > size - d.r * 4) dot(d, -size);
    }
  }

  /* One smooth, tileable field painted per pixel at modest resolution and
     scaled up: broad organic colour, not visible noise. */
  function paintField(ctx, size, res, fn, alpha = 1) {
    const tmp = makeCanvas(res);
    const tctx = tmp.getContext('2d');
    const img = tctx.createImageData(res, res);
    const data = img.data;
    const out = [0, 0, 0, 255];
    for (let y = 0; y < res; y++) {
      for (let x = 0; x < res; x++) {
        out[3] = 255;
        fn(x / res, y / res, out);
        const i = (y * res + x) * 4;
        data[i] = out[0]; data[i + 1] = out[1]; data[i + 2] = out[2];
        data[i + 3] = out[3];
      }
    }
    tctx.putImageData(img, 0, 0);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(tmp, 0, 0, size, size);
    ctx.restore();
  }

  function makeSkinTextures(size, detailSize, seed) {
    const lenticels = generateLenticels(size, Math.round(CONFIG.skin.lenticels * Math.pow(size / 2048, 1.35)), seed + 7);

    /* ── Base colour ── */
    const colorCv = makeCanvas(size);
    const colorCtx = colorCv.getContext('2d');
    paintField(colorCtx, size, 320, (u, v, out) => {
      const n1 = fbmTile2(u * 2.6, v * 2.6, 3, 4, 11);
      const n2 = fbmTile2(u * 6.4 + 4.1, v * 6.4 + 1.7, 7, 3, 23);
      const n3 = fbmTile2(u * 15.0 + 2.3, v * 15.0 + 8.1, 15, 2, 31);
      let t = 0.34 + (n1 - 0.5) * 0.46 + (n2 - 0.5) * 0.26 + (n3 - 0.5) * 0.10;
      // The shoulders of a Granny Smith run yellower; the base stays deeper.
      t += smoothstep(0.55, 0.05, v) * 0.055;
      const c = skinColorAt(t);
      out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
    });

    // Mid-scale blotching adds pigment depth without becoming a pattern.
    paintField(colorCtx, size, 220, (u, v, out) => {
      const n = fbmTile2(u * 9 + 11, v * 9 + 3, 9, 3, 47);
      const w = clamp((n - 0.46) * 1.5, 0, 1);
      const deep = n < 0.5;
      const c = deep ? skinColorAt(0.22) : skinColorAt(0.80);
      out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
      out[3] = Math.round(w * 72);
    });

    paintLenticels(colorCtx, lenticels, size, 'color');

    // Fine grain: a small tile, drawn a few times, keeps the surface alive.
    const grain = makeCanvas(256);
    const gctx = grain.getContext('2d');
    const gimg = gctx.createImageData(256, 256);
    const rngG = mulberry32(seed + 991);
    for (let i = 0; i < gimg.data.length; i += 4) {
      const v = 128 + (rngG() - 0.5) * 60;
      gimg.data[i] = gimg.data[i + 1] = gimg.data[i + 2] = v;
      gimg.data[i + 3] = 255;
    }
    gctx.putImageData(gimg, 0, 0);
    colorCtx.save();
    colorCtx.globalAlpha = 0.055;
    colorCtx.globalCompositeOperation = 'overlay';
    const pattern = colorCtx.createPattern(grain, 'repeat');
    colorCtx.fillStyle = pattern;
    colorCtx.fillRect(0, 0, size, size);
    colorCtx.restore();

    const colorTex = new THREE.CanvasTexture(colorCv);
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.wrapS = THREE.RepeatWrapping;
    colorTex.wrapT = THREE.ClampToEdgeWrapping;

    /* ── Roughness: waxy sheen varies, lenticels are drier ── */
    const roughCv = makeCanvas(detailSize);
    const roughCtx = roughCv.getContext('2d');
    paintField(roughCtx, detailSize, 256, (u, v, out) => {
      const n = fbmTile2(u * 4.2 + 3, v * 4.2 + 9, 4, 4, 71);
      const m = fbmTile2(u * 12 + 1, v * 12 + 5, 12, 2, 89);
      const streak = fbmTile2(u * 3.0 + 17, v * 34.0 + 6, 3, 2, 131);
      const r = 0.30 + (n - 0.5) * 0.13 + (m - 0.5) * 0.05 + (streak - 0.5) * 0.055;
      const g = Math.round(clamp(r, 0, 1) * 255);
      out[0] = out[1] = out[2] = g;
    });
    paintLenticels(roughCtx, lenticels, detailSize, 'rough');

    const roughTex = new THREE.CanvasTexture(roughCv);
    roughTex.wrapS = THREE.RepeatWrapping;
    roughTex.wrapT = THREE.ClampToEdgeWrapping;

    /* ── Relief: micro-pitting, lenticel domes, faint waxy ridges ── */
    const bumpCv = makeCanvas(detailSize);
    const bumpCtx = bumpCv.getContext('2d');
    bumpCtx.fillStyle = '#808080';
    bumpCtx.fillRect(0, 0, detailSize, detailSize);
    paintField(bumpCtx, detailSize, 320, (u, v, out) => {
      const n = fbmTile2(u * 26 + 5, v * 26 + 2, 26, 3, 101);
      const m = fbmTile2(u * 70 + 9, v * 70 + 4, 70, 2, 113);
      const h = 128 + (n - 0.5) * 62 + (m - 0.5) * 26;
      out[0] = out[1] = out[2] = clamp(h, 0, 255);
    }, 0.9);
    paintLenticels(bumpCtx, lenticels, detailSize, 'bump');

    // Full-resolution grain: one texel of relief per texel, so the skin never
    // looks airbrushed however close the camera gets.
    const micro = makeCanvas(512);
    const mctx = micro.getContext('2d');
    const mimg = mctx.createImageData(512, 512);
    const rngM = mulberry32(seed + 1777);
    for (let i = 0; i < mimg.data.length; i += 4) {
      const v = 128 + (rngM() - 0.5) * 96;
      mimg.data[i] = mimg.data[i + 1] = mimg.data[i + 2] = v;
      mimg.data[i + 3] = 255;
    }
    mctx.putImageData(mimg, 0, 0);
    bumpCtx.save();
    bumpCtx.globalAlpha = 0.5;
    bumpCtx.globalCompositeOperation = 'overlay';
    bumpCtx.fillStyle = bumpCtx.createPattern(micro, 'repeat');
    bumpCtx.fillRect(0, 0, detailSize, detailSize);
    bumpCtx.restore();

    const bumpTex = new THREE.CanvasTexture(bumpCv);
    bumpTex.wrapS = THREE.RepeatWrapping;
    bumpTex.wrapT = THREE.ClampToEdgeWrapping;

    return { colorTex, roughTex, bumpTex };
  }

  /* ════════════════ 13. APPLE MATERIAL GENERATOR (PBR) ════════════════ */

  function makeSkinMaterial(textures, anisotropy) {
    const [map, roughMap, bumpMap] = [textures.colorTex, textures.roughTex, textures.bumpTex];
    map.anisotropy = anisotropy;
    roughMap.anisotropy = anisotropy;
    bumpMap.anisotropy = anisotropy;

    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map,
      roughnessMap: roughMap,
      roughness: 1.0,                 // the map carries the real values
      metalness: 0.0,
      bumpMap,
      bumpScale: CONFIG.skin.relief,
      clearcoat: CONFIG.skin.clearcoat,
      clearcoatRoughness: CONFIG.skin.clearcoatRoughness,
      ior: CONFIG.skin.ior,
      reflectivity: 0.5,
      specularIntensity: 0.78,
      sheen: CONFIG.skin.sheen,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xcfe6a4),
      envMapIntensity: 0.8,
    });
  }

  /* ═════════════════════ 14. WATER DROPLET GEOMETRY ═════════════════════
     A lens, not a sphere: a domed cap with a flattened contact base and a thin
     skirt that hides the intersection with the skin.
     ═════════════════════════════════════════════════════════════════════════ */

  function createDropletGeometry(radialSegments = 22, ringCount = 12) {
    const positions = [];
    const uvs = [];
    const index = [];

    // Apex.
    positions.push(0, 1, 0);
    uvs.push(0.5, 1);

    for (let r = 1; r <= ringCount; r++) {
      const a = (r / ringCount) * (Math.PI / 2);
      const rad = Math.pow(Math.sin(a), 0.93) * (r === ringCount ? 1.045 : 1.0);
      const y = Math.pow(Math.cos(a), 0.95) * 0.62 - (r === ringCount ? 0.03 : 0);
      for (let i = 0; i < radialSegments; i++) {
        const th = (i / radialSegments) * Math.PI * 2;
        positions.push(Math.cos(th) * rad, y, Math.sin(th) * rad);
        uvs.push(i / radialSegments, 1 - r / ringCount);
      }
    }

    // Cap the base so the bead is watertight when seen from below.
    const capIndex = positions.length / 3;
    positions.push(0, -0.03, 0);
    uvs.push(0.5, 0);

    const ringStart = (r) => 1 + (r - 1) * radialSegments;
    const wrap = (i) => (i + radialSegments) % radialSegments;

    for (let i = 0; i < radialSegments; i++) {
      index.push(0, 1 + wrap(i + 1), 1 + wrap(i));
    }
    for (let r = 1; r < ringCount; r++) {
      const a = ringStart(r), b = ringStart(r + 1);
      for (let i = 0; i < radialSegments; i++) {
        const i0 = a + i, i1 = a + wrap(i + 1);
        const j0 = b + i, j1 = b + wrap(i + 1);
        index.push(i0, i1, j0, i1, j1, j0);
      }
    }
    const lastRing = ringStart(ringCount);
    for (let i = 0; i < radialSegments; i++) {
      index.push(lastRing + i, lastRing + wrap(i + 1), capIndex);
    }

    const positionsArr = new Float32Array(positions);
    const indices = new Uint32Array(index);
    ensureOutwardWinding(positionsArr, indices);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positionsArr, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    geo.computeVertexNormals();
    return geo;
  }

  /* ═══════════════ 15. WATER DROPLET DISTRIBUTION ═══════════════
     Sampled in surface space, checked against a spatial hash so beads never
     interpenetrate, and biased into a few clustering runs plus the shoulders.
     ══════════════════════════════════════════════════════════════════ */

  function buildDropletData(level) {
    const dropCounts = QUALITY[level].droplets;
    const rng = mulberry32(CONFIG.seed ^ 0xd40b);
    const cell = 0.0035;
    const grid = new Map();
    const keyOf = (p) =>
      `${Math.round(p.x / cell)},${Math.round(p.y / cell)},${Math.round(p.z / cell)}`;

    const points = [];
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();

    function nearAny(p, minDist) {
      const cx = Math.round(p.x / cell), cy = Math.round(p.y / cell), cz = Math.round(p.z / cell);
      const d2 = minDist * minDist;
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          for (let dz = -2; dz <= 2; dz++) {
            const bucket = grid.get(`${cx + dx},${cy + dy},${cz + dz}`);
            if (!bucket) continue;
            for (const q of bucket) if (q.distanceToSquared(p) < d2) return true;
          }
        }
      }
      return false;
    }

    function remember(p) {
      const k = keyOf(p);
      let bucket = grid.get(k);
      if (!bucket) { bucket = []; grid.set(k, bucket); }
      bucket.push(p.clone());
    }

    const clusters = [];
    for (let i = 0; i < CONFIG.droplets.clusterCount; i++) {
      clusters.push({ u: rng(), v: 0.12 + Math.pow(rng(), 1.2) * 0.62 });
    }

    function place(radius) {
      for (let attempt = 0; attempt < 64; attempt++) {
        let u, v;
        if (rng() < 0.36) {
          const c = clusters[rng.int(0, clusters.length - 1)];
          u = c.u + rng.gauss() * 0.075;
          v = clamp(c.v + rng.gauss() * 0.05, 0.07, 0.93);
        } else {
          u = rng();
          v = 0.075 + Math.pow(rng(), 1.5) * 0.84;
        }
        u = ((u % 1) + 1) % 1;
        // Keep beads out of the stem well and the calyx basin.
        if (v < 0.085 || v > 0.93) continue;

        appleSurface(u, v, P);
        appleNormal(u, v, N);
        if (nearAny(P, Math.max(CONFIG.droplets.minGap, radius * 2.1))) continue;
        remember(P);
        return {
          u, v,
          position: P.clone(),
          normal: N.clone(),
          radius,
          h: 0,
          seed: rng(),
        };
      }
      return null;
    }

    const tiers = [
      { key: 'small', cfg: CONFIG.droplets.small, count: dropCounts.small },
      { key: 'medium', cfg: CONFIG.droplets.medium, count: dropCounts.medium },
      { key: 'large', cfg: CONFIG.droplets.large, count: dropCounts.large },
    ];

    for (const tier of tiers) {
      for (let i = 0; i < tier.count; i++) {
        const bias = Math.pow(rng(), 1.35);
        const radius = mix(tier.cfg.r[0], tier.cfg.r[1], bias);
        const d = place(radius);
        if (d) { d.h = tier.cfg.h; d.tier = tier.key; points.push(d); }
      }
    }

    return points;
  }

  function createDropletMesh(level) {
    const data = buildDropletData(level);
    const geometry = createDropletGeometry(level === 'low' ? 16 : 30, level === 'low' ? 9 : 16);

    const material = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.0,
      roughness: 0.018,
      transmission: 1.0,
      ior: 1.333,
      thickness: 0.0007,
      attenuationDistance: 1.0,
      attenuationColor: new THREE.Color(0xffffff),
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      specularIntensity: 1.0,
      envMapIntensity: 2.3,
      transparent: false,
      side: THREE.FrontSide,
    });

    const mesh = new THREE.InstancedMesh(geometry, material, data.length);
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;

    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const qLocal = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const down = new THREE.Vector3(0, -1, 0);
    const ex = new THREE.Vector3();
    const ez = new THREE.Vector3();

    data.forEach((d, i) => {
      q.setFromUnitVectors(up, d.normal);

      // Bigger beads sag downhill: rotate the long axis toward the floor.
      let stretch = 1.0;
      if (d.radius > 0.00065) {
        ex.set(1, 0, 0).applyQuaternion(q);
        ez.set(0, 0, 1).applyQuaternion(q);
        const angle = Math.atan2(down.dot(ez), down.dot(ex));
        qLocal.setFromAxisAngle(up, -angle);
        q.multiply(qLocal);
        stretch = 1.0 + clamp(d.radius / 0.0016, 0, 1) * 0.22;
      }

      const r = d.radius;
      scale.set(r * stretch, r * d.h, r * (2 - stretch));
      const lift = r * 0.22;

      m4.compose(
        new THREE.Vector3(
          d.position.x - d.normal.x * lift,
          d.position.y - d.normal.y * lift,
          d.position.z - d.normal.z * lift
        ),
        q,
        scale
      );
      mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;

    return { mesh, material, geometry, count: data.length };
  }

  /* ═════════════════ 16. TUBE GENERATOR (STEM AND VEINS) ═════════════════
     A tube with a radius that varies along its length, optional longitudinal
     ridges and per-ring wobble — the difference between a stalk and a pipe.
     ═════════════════════════════════════════════════════════════════════════ */

  function createTube(curve, opts) {
    const tubular = opts.tubular || 40;
    const radial = opts.radial || 16;
    const radiusFn = opts.radiusFn || (() => 0.001);
    const ridgeFn = opts.ridgeFn || null;
    const frames = curve.computeFrenetFrames(tubular, false);

    const positions = [];
    const uvs = [];
    const index = [];

    for (let i = 0; i <= tubular; i++) {
      const t = i / tubular;
      const p = curve.getPoint(t);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * Math.PI * 2;
        const sin = Math.sin(a);
        const cos = -Math.cos(a);
        let r = radiusFn(t);
        if (ridgeFn) r *= ridgeFn(t, a);
        const nx = cos * N.x + sin * B.x;
        const ny = cos * N.y + sin * B.y;
        const nz = cos * N.z + sin * B.z;
        positions.push(p.x + r * nx, p.y + r * ny, p.z + r * nz);
        uvs.push(j / radial, t);
      }
    }

    for (let i = 0; i < tubular; i++) {
      for (let j = 0; j < radial; j++) {
        const a = i * (radial + 1) + j;
        const b = a + radial + 1;
        index.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return geo;
  }

  /* Minimal indexed-geometry merge: keeps draw calls low without the addons. */
  function mergeGeometries(list) {
    const names = ['position', 'normal', 'uv'];
    let vertexTotal = 0;
    let indexTotal = 0;
    for (const g of list) {
      vertexTotal += g.attributes.position.count;
      indexTotal += g.index ? g.index.count : g.attributes.position.count;
    }
    const out = new THREE.BufferGeometry();
    const arrays = {};
    for (const name of names) {
      const src = list[0].attributes[name];
      arrays[name] = new Float32Array(vertexTotal * src.itemSize);
    }
    const indices = new Uint32Array(indexTotal);

    let vOffset = 0;
    let iOffset = 0;
    for (const g of list) {
      for (const name of names) {
        const src = g.attributes[name];
        if (!src) continue;
        arrays[name].set(src.array.subarray(0, src.count * src.itemSize), vOffset * src.itemSize);
      }
      const count = g.attributes.position.count;
      if (g.index) {
        const gi = g.index.array;
        for (let i = 0; i < gi.length; i++) indices[iOffset + i] = gi[i] + vOffset;
        iOffset += gi.length;
      } else {
        for (let i = 0; i < count; i++) indices[iOffset + i] = vOffset + i;
        iOffset += count;
      }
      vOffset += count;
    }

    for (const name of names) {
      out.setAttribute(name, new THREE.BufferAttribute(arrays[name], list[0].attributes[name].itemSize));
    }
    out.setIndex(new THREE.BufferAttribute(indices, 1));
    out.computeBoundingSphere();
    return out;
  }

  /* ═════════════════════════ 17. STEM GEOMETRY ═════════════════════════ */

  function makeBarkTextures(seed) {
    const rng = mulberry32(seed);
    const W = 256, H = 512;

    const colorCv = makeCanvas(W, H);
    const ctx = colorCv.getContext('2d');
    ctx.fillStyle = cssRgb(0x5f4225, 1);
    ctx.fillRect(0, 0, W, H);

    // Broad tonal drift along the stalk.
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, cssRgb(0x77552f, 0.55));
    g.addColorStop(0.45, cssRgb(0x503418, 0.4));
    g.addColorStop(1, cssRgb(0x8a6438, 0.5));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Longitudinal fibres.
    for (let i = 0; i < 420; i++) {
      const x = rng() * W;
      const y0 = rng() * H;
      const len = H * (0.15 + rng() * 0.7);
      const light = rng() < 0.45;
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.bezierCurveTo(x + (rng() - 0.5) * 5, y0 + len * 0.33, x + (rng() - 0.5) * 6, y0 + len * 0.66, x + (rng() - 0.5) * 4, y0 + len);
      ctx.strokeStyle = light ? cssRgb(0xb38c55, 0.05 + rng() * 0.16) : cssRgb(0x2c1c0c, 0.06 + rng() * 0.22);
      ctx.lineWidth = 0.5 + rng() * 1.7;
      ctx.stroke();
    }

    // Cracks and dry patches.
    for (let i = 0; i < 40; i++) {
      const x = rng() * W;
      const y0 = rng() * H;
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x + (rng() - 0.5) * 8, y0 + 12 + rng() * 40);
      ctx.strokeStyle = 'rgba(20,12,5,0.32)';
      ctx.lineWidth = 0.6 + rng() * 1.1;
      ctx.stroke();
    }

    // The pale cut surface at the very tip.
    const tip = ctx.createLinearGradient(0, 0, 0, 26);
    tip.addColorStop(0, 'rgba(196,168,120,0.85)');
    tip.addColorStop(1, 'rgba(196,168,120,0)');
    ctx.fillStyle = tip;
    ctx.fillRect(0, 0, W, 26);

    const detailCv = makeCanvas(W, H);
    const dctx = detailCv.getContext('2d');
    dctx.fillStyle = '#8a8a8a';
    dctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 520; i++) {
      const x = rng() * W;
      const y0 = rng() * H;
      const len = H * (0.1 + rng() * 0.65);
      dctx.beginPath();
      dctx.moveTo(x, y0);
      dctx.bezierCurveTo(x + (rng() - 0.5) * 4, y0 + len * 0.33, x + (rng() - 0.5) * 5, y0 + len * 0.66, x + (rng() - 0.5) * 3, y0 + len);
      dctx.strokeStyle = rng() < 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(40,40,40,0.30)';
      dctx.lineWidth = 0.5 + rng() * 2.0;
      dctx.stroke();
    }

    const colorTex = new THREE.CanvasTexture(colorCv);
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.wrapS = THREE.RepeatWrapping;
    colorTex.wrapT = THREE.RepeatWrapping;
    const detailTex = new THREE.CanvasTexture(detailCv);
    detailTex.wrapS = THREE.RepeatWrapping;
    detailTex.wrapT = THREE.RepeatWrapping;
    return { colorTex, detailTex };
  }

  function createStem(anisotropy) {
    const S = CONFIG.stem;
    const rng = mulberry32(CONFIG.seed ^ 0x57e3);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, -0.0022, 0.0),
      new THREE.Vector3(0.0010, 0.0052, 0.0007),
      new THREE.Vector3(0.0019, 0.0122, -0.0005),
      new THREE.Vector3(0.0024, 0.0178, 0.0008),
      new THREE.Vector3(0.0021, S.length, 0.0003),
    ]);

    const geometry = createTube(curve, {
      tubular: S.tubularSegments,
      radial: S.radialSegments,
      radiusFn: (t) => {
        const taper = mix(S.radiusBase, S.radiusTip, Math.pow(t, 0.85));
        const flare = 1 + 0.34 * Math.exp(-Math.pow(t / 0.055, 2));
        const wobble = 1 + 0.075 * (valueNoise3(t * 11, 0.5, 0.5, 77) - 0.5) * 2;
        return taper * flare * wobble;
      },
      ridgeFn: (t, a) => 1 + 0.045 * Math.cos(9 * a + t * 7.0 + 1.3) + 0.02 * Math.sin(3 * a - t * 4.0),
    });
    geometry.scale(1.06, 1, 1);

    const bark = makeBarkTextures(CONFIG.seed ^ 0x1234);
    bark.colorTex.anisotropy = anisotropy;
    bark.detailTex.anisotropy = anisotropy;
    bark.colorTex.repeat.set(1, 3);
    bark.detailTex.repeat.set(1, 3);

    const material = new THREE.MeshStandardMaterial({
      map: bark.colorTex,
      bumpMap: bark.detailTex,
      bumpScale: 0.00045,
      roughnessMap: bark.detailTex,
      roughness: 1.0,
      metalness: 0.0,
      color: 0xffffff,
      envMapIntensity: 0.55,
    });

    const stem = new THREE.Mesh(geometry, material);
    stem.castShadow = true;
    stem.receiveShadow = true;

    // The cut face at the tip.
    const tipPoint = curve.getPoint(1);
    const tipTangent = curve.getTangent(1).normalize();
    const tipGeo = new THREE.CircleGeometry(S.radiusTip * 1.02, 20);
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0xb99a68,
      roughness: 0.85,
      metalness: 0,
      envMapIntensity: 0.4,
    });
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.copy(tipPoint);
    tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tipTangent);
    tip.castShadow = false;

    const group = new THREE.Group();
    group.add(stem, tip);
    group.userData.tipPoint = tipPoint.clone();
    return { group, material, tipMat, geometry, tipGeo, textures: [bark.colorTex, bark.detailTex] };
  }

  /* ══════════════════════ 18. LEAF GEOMETRY ══════════════════════
     A parametric blade over (t along the leaf, u across it): width profile,
     serrated margin, longitudinal droop, cross-sectional cupping, a slow twist
     and a pointed tip. Petiole and veins are modelled on top of it.
     ═══════════════════════════════════════════════════════════════ */

  function leafPoint(t, u, target) {
    const L = CONFIG.leaf;
    const tc = clamp(t, 0, 1);
    const wProfile = Math.pow(Math.sin(Math.PI * Math.pow(tc, 0.72)), 0.92);
    const serration =
      1 +
      L.serration *
        (0.5 * Math.sin(tc * 118.0) + 0.5 * Math.sin(tc * 63.0 + 1.7)) *
        smoothstep(0.03, 0.20, tc) *
        (1 - smoothstep(0.88, 1.0, tc));
    const halfWidth = 0.5 * L.width * wProfile * serration;
    const asym = 1 + 0.055 * Math.sin(tc * 3.4 + 0.6);
    const half = u >= 0 ? halfWidth * asym : halfWidth * (2 - asym);

    const x = L.petiole + L.length * tc;
    const baseY = -L.droop * Math.pow(tc, 1.9) + 0.0032 * Math.sin(tc * 2.2);
    const z0 = u * half;
    const cup = L.cup * (u * u) * wProfile;

    // Twist the cross-section about the midrib so light travels along it.
    const tw = L.twist * (tc - 0.18) + L.twist * 0.7 * smoothstep(0.6, 1.0, tc);
    const cos = Math.cos(tw), sin = Math.sin(tw);

    target.set(x, baseY + cup * cos - z0 * sin, cup * sin + z0 * cos);
    return target;
  }

  function createLeafGeometry(lengthSegments, widthSegments) {
    const positions = [];
    const uvs = [];
    const index = [];
    const p = new THREE.Vector3();

    for (let j = 0; j <= lengthSegments; j++) {
      const t = j / lengthSegments;
      for (let i = 0; i <= widthSegments; i++) {
        const u = -1 + (i / widthSegments) * 2;
        leafPoint(t, u, p);
        positions.push(p.x, p.y, p.z);
        uvs.push((u + 1) * 0.5, t);
      }
    }

    const cols = widthSegments + 1;
    for (let j = 0; j < lengthSegments; j++) {
      for (let i = 0; i < widthSegments; i++) {
        const a = j * cols + i;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        index.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return geo;
  }

  function makeLeafTextures(seed, size = 1024) {
    const rng = mulberry32(seed);
    const colorCv = makeCanvas(size);
    const ctx = colorCv.getContext('2d');
    ctx.fillStyle = cssRgb(0x3d8a1c, 1);
    ctx.fillRect(0, 0, size, size);

    // Pigment variation: darker margins, lighter centre, some yellowing.
    paintField(ctx, size, 220, (u, v, out) => {
      const n = fbmTile2(u * 4.0 + 2, v * 4.0 + 7, 4, 4, 301);
      const edge = Math.min(u, 1 - u) * 2;
      let t = 0.5 + (n - 0.5) * 0.9 - (1 - clamp(edge, 0, 1)) * 0.28;
      t = clamp(t, 0, 1);
      const a = skinColorAt(0.24 + t * 0.5);
      // Blend toward the leaf's own greens rather than the skin ramp.
      const dark = rgbOf(0x24550d), mid = rgbOf(0x3f8a1d), light = rgbOf(0x79b93b);
      const k = t;
      out[0] = k < 0.5 ? mix(dark[0], mid[0], k * 2) : mix(mid[0], light[0], (k - 0.5) * 2);
      out[1] = k < 0.5 ? mix(dark[1], mid[1], k * 2) : mix(mid[1], light[1], (k - 0.5) * 2);
      out[2] = k < 0.5 ? mix(dark[2], mid[2], k * 2) : mix(mid[2], light[2], (k - 0.5) * 2);
      out[3] = 255;
      // keep the reference alive so the ramp is not tree-shaken away
      if (a[0] < -1) out[3] = 0;
    });

    const bumpCv = makeCanvas(size);
    const bctx = bumpCv.getContext('2d');
    bctx.fillStyle = '#7d7d7d';
    bctx.fillRect(0, 0, size, size);

    // Midrib.
    const drawVein = (target, width, alpha, color) => {
      target.save();
      target.globalAlpha = alpha;
      target.strokeStyle = color;
      target.lineWidth = width;
      target.lineCap = 'round';
      target.stroke();
      target.restore();
    };

    const midrib = (target, width, color, alpha) => {
      target.beginPath();
      target.moveTo(size * 0.5, 0);
      target.bezierCurveTo(size * 0.5 + 3, size * 0.3, size * 0.5 - 2, size * 0.7, size * 0.5, size);
      drawVein(target, width, alpha, color);
    };

    const secondary = (target, width, color, alpha, pairs) => {
      target.lineCap = 'round';
      for (let k = 0; k < pairs; k++) {
        const t = 0.09 + (k / pairs) * 0.84;
        const span = 0.13 + rng() * 0.04;
        for (const side of [-1, 1]) {
          target.beginPath();
          target.moveTo(size * 0.5, size * t);
          target.bezierCurveTo(
            size * (0.5 + side * 0.16), size * (t + span * 0.22),
            size * (0.5 + side * 0.34), size * (t + span * 0.6),
            size * (0.5 + side * 0.47), size * (t + span)
          );
          drawVein(target, width * (1 - k / (pairs * 1.6)), alpha, color);
        }
      }
    };

    const tertiary = (target, alpha, color) => {
      target.lineWidth = 0.8;
      target.strokeStyle = color;
      target.globalAlpha = alpha;
      for (let i = 0; i < 900; i++) {
        const x = rng() * size;
        const y = rng() * size;
        const len = 6 + rng() * 22;
        const ang = (rng() - 0.5) * 1.6 + Math.PI * 0.5;
        target.beginPath();
        target.moveTo(x, y);
        target.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        target.stroke();
      }
      target.globalAlpha = 1;
    };

    // Colour: veins paler, fibre visible.
    ctx.save();
    tertiary(ctx, 0.07, cssRgb(0xa2c95b, 1));
    secondary(ctx, 2.4, cssRgb(0x9dc257, 1), 0.35, 12);
    midrib(ctx, 4.5, cssRgb(0xbfd97a, 1), 0.5);
    ctx.restore();

    // Relief: veins raised, tissue slightly pitted.
    paintField(bctx, size, 300, (u, v, out) => {
      const n = fbmTile2(u * 30 + 3, v * 30 + 8, 30, 3, 401);
      const h = 118 + (n - 0.5) * 22;
      out[0] = out[1] = out[2] = clamp(h, 0, 255);
      out[3] = 255;
    }, 0.9);
    bctx.save();
    tertiary(bctx, 0.35, '#c8c8c8');
    secondary(bctx, 3.0, '#e0e0e0', 0.55, 12);
    midrib(bctx, 6.0, '#f2f2f2', 0.8);
    bctx.restore();

    const colorTex = new THREE.CanvasTexture(colorCv);
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.anisotropy = 8;
    const bumpTex = new THREE.CanvasTexture(bumpCv);
    bumpTex.anisotropy = 8;
    return { colorTex, bumpTex };
  }

  function createLeaf(level, anisotropy) {
    const L = CONFIG.leaf;
    const segments = level === 'low' ? [48, 16] : level === 'medium' ? [72, 22] : [L.lengthSegments, L.widthSegments];
    const bladeGeo = createLeafGeometry(segments[0], segments[1]);

    const textures = makeLeafTextures(CONFIG.seed ^ 0x1eaf, level === 'low' ? 512 : 1024);
    textures.colorTex.anisotropy = anisotropy;
    textures.bumpTex.anisotropy = anisotropy;

    const material = new THREE.MeshPhysicalMaterial({
      map: textures.colorTex,
      bumpMap: textures.bumpTex,
      bumpScale: 0.00032,
      roughness: 0.58,
      metalness: 0.0,
      color: 0xffffff,
      sheen: 0.55,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color(0x9ecb5c),
      clearcoat: 0.18,
      clearcoatRoughness: 0.5,
      side: THREE.DoubleSide,
      envMapIntensity: 0.8,
    });

    const blade = new THREE.Mesh(bladeGeo, material);
    blade.castShadow = true;
    blade.receiveShadow = true;

    // Petiole: a short stalk from the stem tip to the blade.
    const petioleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(L.petiole * 0.4, 0.0011, 0.0002),
      new THREE.Vector3(L.petiole * 0.85, 0.0021, 0.0),
      new THREE.Vector3(L.petiole, leafPoint(0, 0, new THREE.Vector3()).y, 0),
    ]);
    const petioleGeo = createTube(petioleCurve, {
      tubular: 14,
      radial: 10,
      radiusFn: (t) => mix(0.00062, 0.00042, t),
    });
    const petioleMat = new THREE.MeshStandardMaterial({
      color: 0x6d8f31,
      roughness: 0.7,
      metalness: 0,
      envMapIntensity: 0.6,
    });
    const petiole = new THREE.Mesh(petioleGeo, petioleMat);
    petiole.castShadow = true;

    const leafGroup = new THREE.Group();
    leafGroup.add(blade, petiole);

    /* Veins as geometry: midrib plus paired secondaries. Tertiary veins live in
       the maps — geometry there would cost more than it shows. */
    const veinParts = [];
    const surfacePoint = new THREE.Vector3();

    const midribPoints = [];
    for (let s = 0; s <= 12; s++) {
      const t = 0.015 + (s / 12) * 0.97;
      leafPoint(t, 0, surfacePoint);
      midribPoints.push(new THREE.Vector3(surfacePoint.x, surfacePoint.y + 0.00045, surfacePoint.z));
    }
    veinParts.push(
      createTube(new THREE.CatmullRomCurve3(midribPoints), {
        tubular: 30,
        radial: 7,
        radiusFn: (t) => mix(0.00052, 0.00009, Math.pow(t, 0.7)),
      })
    );

    const pairs = level === 'low' ? 7 : L.veinPairs;
    for (let k = 0; k < pairs; k++) {
      const t0 = 0.07 + (k / pairs) * 0.82;
      for (const side of [-1, 1]) {
        const pts = [];
        for (let s = 0; s <= 6; s++) {
          const f = s / 6;
          const t = t0 + f * (0.15 + 0.02 * Math.sin(k));
          const u = side * Math.pow(f, 0.85) * 0.97;
          leafPoint(t, u, surfacePoint);
          const lift = 0.00038 * (1 - f * 0.85);
          pts.push(new THREE.Vector3(surfacePoint.x, surfacePoint.y + lift, surfacePoint.z));
        }
        veinParts.push(
          createTube(new THREE.CatmullRomCurve3(pts), {
            tubular: 12,
            radial: 5,
            radiusFn: (t) => mix(0.00026, 0.00006, t),
          })
        );
      }
    }

    const veinsGeo = mergeGeometries(veinParts);
    veinParts.forEach((g) => g.dispose());
    const veinMat = new THREE.MeshStandardMaterial({
      color: 0xbdd67d,
      roughness: 0.62,
      metalness: 0,
      envMapIntensity: 0.5,
    });
    const veins = new THREE.Mesh(veinsGeo, veinMat);
    veins.castShadow = false;
    leafGroup.add(veins);

    // Hang the leaf off the stem tip, angled up and out as in the references.
    leafGroup.rotation.set(0.24, -0.55, 0.22);
    leafGroup.position.set(0, 0, 0);

    return {
      group: leafGroup,
      materials: [material, petioleMat, veinMat],
      geometries: [bladeGeo, petioleGeo, veinsGeo],
      textures: [textures.colorTex, textures.bumpTex],
      blade,
    };
  }

  /* ═══════════════ 19. CALYX GEOMETRY (DRIED SEPALS) ═══════════════ */

  function createCalyx(appleBottomY) {
    const rng = mulberry32(CONFIG.seed ^ 0xca17);
    const parts = [];

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const spread = 0.0042 + rng() * 0.0012;
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const pts = [
        new THREE.Vector3(0, 0.0002, 0),
        dir.clone().multiplyScalar(spread * 0.45).setY(0.0009),
        dir.clone().multiplyScalar(spread).setY(0.0002 - rng() * 0.0006),
        dir.clone().multiplyScalar(spread * 1.25).setY(-0.0011),
      ];
      const geo = createTube(new THREE.CatmullRomCurve3(pts), {
        tubular: 10,
        radial: 6,
        radiusFn: (t) => mix(0.00042, 0.00006, Math.pow(t, 0.8)),
      });
      parts.push(geo);
    }

    // A small dry remnant at the very centre of the basin.
    const coreGeo = new THREE.SphereGeometry(0.0011, 12, 8);
    coreGeo.scale(1, 0.55, 1);
    parts.push(coreGeo.toNonIndexed());

    const geo = mergeGeometries(parts.map((p) => (p.index ? p : p)));
    parts.forEach((p) => p.dispose());

    const material = new THREE.MeshStandardMaterial({
      color: 0x6b5330,
      roughness: 0.92,
      metalness: 0,
      envMapIntensity: 0.3,
    });
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(0, appleBottomY + 0.0009, 0);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    return { mesh, material, geo };
  }

  
/* -- 3. Model assembly (ADAPTED) -- */
  let model = null;        // { group, dispose }
  let leafPivot = null;    // sway target
  let leafBaseRotation = null;
  let swayTime = 0;
  let framing = { target: new THREE.Vector3(), distance: 0.3, azimuth: 0.31, polar: 1.34 };

  function collectResources() {
    const res = { geometries: [], materials: [], textures: [] };
    res.track = (entry) => {
      if (entry.geometry) res.geometries.push(entry.geometry);
      if (entry.material) res.materials.push(entry.material);
      (entry.textures || []).forEach((t) => res.textures.push(t));
      return entry;
    };
    res.dispose = () => {
      res.geometries.forEach((g) => g && g.dispose && g.dispose());
      res.materials.forEach((m) => m && m.dispose && m.dispose());
      res.textures.forEach((t) => t && t.dispose && t.dispose());
      res.geometries.length = 0;
      res.materials.length = 0;
      res.textures.length = 0;
    };
    return res;
  }

  async function buildModel(level, renderer, opts = {}) {
    const Q = QUALITY[level];
    const anisotropy = Math.min(Q.aniso, renderer.capabilities.getMaxAnisotropy());
    const res = collectResources();

    opts.onStage && opts.onStage('Shaping the fruit…');
    await nextFrame();

    /* ── Skin: geometry, maps, PBR material ── */
    const appleGeo = createAppleGeometry(Q.apple[0], Q.apple[1]);
    res.track({ geometry: appleGeo });

    opts.onStage && opts.onStage('Painting the skin…');
    await nextFrame();

    const skinTextures = makeSkinTextures(Q.skin, Q.detail, CONFIG.seed);
    const skinMaterial = makeSkinMaterial(skinTextures, anisotropy);
    res.track({
      material: skinMaterial,
      textures: [skinTextures.colorTex, skinTextures.roughTex, skinTextures.bumpTex],
    });

    const apple = new THREE.Mesh(appleGeo, skinMaterial);
    apple.castShadow = true;
    apple.receiveShadow = true;
    apple.name = 'apple';

    const topY = appleSurface(0.5, 0, new THREE.Vector3()).y;
    const bottomY = appleSurface(0.5, 1, new THREE.Vector3()).y;

    /* ── Water ── */
    opts.onStage && opts.onStage('Beading water…');
    await nextFrame();
    const droplets = createDropletMesh(level);
    res.track({ geometry: droplets.geometry, material: droplets.material });
    droplets.mesh.visible = true;

    /* ── Stem ── */
    const stem = createStem(anisotropy);
    res.track({ geometry: stem.geometry, material: stem.material, textures: stem.textures });
    res.track({ geometry: stem.tipGeo, material: stem.tipMat });
    stem.group.position.set(0, topY - 0.0016, 0);

    /* ── Leaf ── */
    opts.onStage && opts.onStage('Growing the leaf…');
    await nextFrame();
    const leaf = createLeaf(level, anisotropy);
    leaf.geometries.forEach((g) => res.track({ geometry: g }));
    leaf.materials.forEach((m) => res.track({ material: m }));
    leaf.textures.forEach((t) => res.track({ textures: [t] }));
    leaf.group.position.copy(stem.group.position).add(stem.group.userData.tipPoint);
    leafPivot = leaf.group;
    leafBaseRotation = leaf.group.rotation.clone();

    /* ── Calyx ── */
    const calyx = createCalyx(bottomY);
    res.track({ geometry: calyx.geo, material: calyx.material });

    const group = new THREE.Group();
    group.add(apple, droplets.mesh, stem.group, leaf.group, calyx.mesh);
    group.name = 'granny-smith';

    // Nothing here is decorative-but-fake: the floor is placed from the fruit.
    const appleBox = new THREE.Box3().setFromObject(apple);

    // Framing: centre on the whole plant, fit its box in both axes.
    const modelBox = new THREE.Box3().setFromObject(apple);
    modelBox.expandByObject(leaf.group);
    modelBox.expandByObject(stem.group);
    const appleSize = appleBox.getSize(new THREE.Vector3());
    const appleRadius = Math.max(appleSize.x, appleSize.z) * 0.5;
    const centre = modelBox.getCenter(new THREE.Vector3());

    framing = {
      target: centre,
      appleRadius,
      halfH: Math.max(modelBox.max.y - centre.y, centre.y - modelBox.min.y),
      halfW: Math.max(
        modelBox.max.x - centre.x, centre.x - modelBox.min.x,
        modelBox.max.z - centre.z, centre.z - modelBox.min.z
      ),
      azimuth: THREE.MathUtils.degToRad(CONFIG.camera.azimuth),
      polar: Math.PI / 2 - THREE.MathUtils.degToRad(CONFIG.camera.elevation),
    };
    framing.distance = computeDistance(opts.camera);

    return {
      group,
      droplets,
      apple,
      skinMaterial,
      leaf,
      stem,
      calyx,
      resources: res,
      appleBox,
      bottomY,
      topY,
      dispose: () => res.dispose(),
    };
  }

  /* Distance that fits the framed box in both axes. Fitting the box (not a
     sphere around it) is what lets the fruit fill two thirds of the frame with
     the stem and leaf still inside. */
  function computeDistance(camera) {
    const fovV = THREE.MathUtils.degToRad(camera.fov);
    const fovH = 2 * Math.atan(Math.tan(fovV / 2) * Math.max(0.2, camera.aspect));
    const fitH = framing.halfH / Math.tan(fovV / 2);
    const fitW = framing.halfW / Math.tan(fovH / 2);
    return Math.max(fitH, fitW) / CONFIG.camera.fill;
  }


/* -- 4. Quality heuristic (original) -- */
  function guessInitialLevel() {
    const mobile = window.matchMedia('(max-width: 760px)').matches ||
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (mobile) return 'medium';
    return 'high';
  }


/* -- 5. Studio environment (ADAPTED) -- */
  function buildStudioEnvironment(renderer, scene) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const env = new THREE.Scene();
    env.background = new THREE.Color(0x0a0b09);

    const plane = new THREE.PlaneGeometry(1, 1);
    const softbox = (hex, intensity, pos, rot, w, h) => {
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex), side: THREE.DoubleSide });
      mat.color.multiplyScalar(intensity);
      const mesh = new THREE.Mesh(plane, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.set(rot[0], rot[1], rot[2]);
      mesh.scale.set(w, h, 1);
      env.add(mesh);
      return mesh;
    };

    // Key softbox: big, high, front-left. Its reflection is the long highlight
    // that wraps the shoulder of the fruit.
    softbox(0xfff4e2, 7.6, [-1.25, 1.55, 0.95], [-0.62, -0.62, 0.12], 1.35, 0.95);
    // Fill: cool, large and dim on the right.
    softbox(0xdce9ff, 1.6, [1.7, 0.35, 1.1], [-0.12, -1.05, 0], 2.6, 3.0);
    // Rim strip behind and to the right: separates the silhouette.
    softbox(0xffffff, 7.0, [0.55, 0.85, -1.9], [0.25, 3.14, 0], 1.5, 0.42);
    // A narrow kicker on the far side, so the left edge is not dead.
    softbox(0xe8f2ff, 2.4, [-1.55, 0.15, -1.25], [0.1, -2.5, 0], 0.55, 1.6);
    // Bounce from the floor.
    softbox(0xffffff, 0.35, [0, -1.0, 0.2], [Math.PI / 2, 0, 0], 3.4, 3.4);

    const target = pmrem.fromScene(env, 0.035, 0.1, 12);
    const envTexture = target.texture;
    scene.environment = envTexture;
    return envTexture;

    plane.dispose();
    env.traverse((o) => {
      if (o.isMesh) { o.material.dispose(); }
    });
    pmrem.dispose();
  }

  
/* -- 6. Contact shadow texture (original) -- */
  function makeContactShadowTexture(size = 512) {
    const canvas = makeCanvas(size);
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0.00, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.28, 'rgba(0,0,0,0.40)');
    g.addColorStop(0.58, 'rgba(0,0,0,0.14)');
    g.addColorStop(1.00, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }


/* -- Public API -- */
export async function buildAppleModel(level, renderer, opts = {}) {
  const built = await buildModel(level, renderer, opts);
  return { ...built, framing };
}
export function computeFramingDistance(camera) { return computeDistance(camera); }
export function getFraming() { return framing; }
export { CONFIG, QUALITY, LADDER, guessInitialLevel, buildStudioEnvironment, makeContactShadowTexture, appleSurface };
