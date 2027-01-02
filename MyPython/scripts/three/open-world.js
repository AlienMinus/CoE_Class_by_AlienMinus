import * as THREE from 'three';
import { buildBarkTextures, buildPineBoughTexture, buildMoonTextures, buildMoonCoronaTexture } from './pbr-textures.js?v=6';

/* ==================== 1. SEEDED 2D PERLIN GRADIENT NOISE ==================== */
function makePerm(seed = 1337) {
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  let s = seed >>> 0;
  for (let i = 255; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = p[i]; p[i] = p[j]; p[j] = tmp;
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  return perm;
}

const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + t * (b - a);
function grad(hash, x, y) {
  switch (hash & 7) {
    case 0: return x + y;
    case 1: return -x + y;
    case 2: return x - y;
    case 3: return -x - y;
    case 4: return x;
    case 5: return -x;
    case 6: return y;
    default: return -y;
  }
}

export function createPerlin(seed = 2027) {
  const perm = makePerm(seed);
  function noise(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf), v = fade(yf);
    const aa = perm[perm[X] + Y];
    const ab = perm[perm[X] + Y + 1];
    const ba = perm[perm[X + 1] + Y];
    const bb = perm[perm[X + 1] + Y + 1];
    return lerp(
      lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u),
      lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u),
      v,
    );
  }
  function fbm(x, y, octaves = 4) {
    let val = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += noise(x * freq, y * freq) * amp;
      norm += amp; amp *= 0.5; freq *= 2.05;
    }
    return val / norm;
  }
  return { noise, fbm };
}

const smoothstep = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/* ==================== 2. BRIDSON'S POISSON-DISC BLUE-NOISE SCATTER ==================== */
export function poissonDisc2D(ox, oz, size, minDist, rand, maxPoints = 64, k = 16) {
  const pad = Math.min(minDist * 0.45, size * 0.12);
  const inner = Math.max(1, size - pad * 2);
  const cellSize = minDist / Math.SQRT2;
  const cols = Math.ceil(inner / cellSize);
  const rows = Math.ceil(inner / cellSize);
  const grid = new Int32Array(cols * rows).fill(-1);
  const points = [];
  const active = [];
  const minDistSq = minDist * minDist;

  const insert = (lx, lz) => {
    const idx = points.length;
    points.push({ lx, lz, x: ox - inner / 2 + lx, z: oz - inner / 2 + lz });
    active.push(idx);
    const gx = Math.min(cols - 1, Math.max(0, Math.floor(lx / cellSize)));
    const gz = Math.min(rows - 1, Math.max(0, Math.floor(lz / cellSize)));
    grid[gz * cols + gx] = idx;
  };

  insert(rand() * inner, rand() * inner);

  while (active.length && points.length < maxPoints) {
    const aIdx = Math.floor(rand() * active.length);
    const p = points[active[aIdx]];
    let accepted = false;

    for (let attempt = 0; attempt < k; attempt++) {
      const ang = rand() * Math.PI * 2;
      const rad = minDist * (1 + rand());
      const nx = p.lx + Math.cos(ang) * rad;
      const nz = p.lz + Math.sin(ang) * rad;
      if (nx < 0 || nx >= inner || nz < 0 || nz >= inner) continue;

      const gx = Math.floor(nx / cellSize);
      const gz = Math.floor(nz / cellSize);
      let ok = true;
      for (let dz = -2; dz <= 2 && ok; dz++) {
        const cz = gz + dz;
        if (cz < 0 || cz >= rows) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const cx = gx + dx;
          if (cx < 0 || cx >= cols) continue;
          const nIdx = grid[cz * cols + cx];
          if (nIdx !== -1) {
            const np = points[nIdx];
            const rx = np.lx - nx;
            const rz = np.lz - nz;
            if (rx * rx + rz * rz < minDistSq) { ok = false; break; }
          }
        }
      }
      if (ok) {
        insert(nx, nz);
        accepted = true;
        break;
      }
    }
    if (!accepted) {
      active[aIdx] = active[active.length - 1];
      active.pop();
    }
  }
  return points;
}

/* ==================== 3. SHARED GLSL NOISE & ATMOSPHERIC CONSTANTS ==================== */
const GLSL_NOISE = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float fbm2(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = rot * p * 2.04 + vec2(11.3, 7.1);
      a *= 0.5;
    }
    return v;
  }
`;

const MOON_DIR = new THREE.Vector3(0.36, 0.275, -0.892).normalize();
const MOON_DIST = 252;
const FOG_HORIZON_COL = new THREE.Color(0x0b1a30);
const FOG_ZENITH_COL = new THREE.Color(0x030816);
const WIND_DIR = new THREE.Vector2(0.86, 0.51).normalize();

/* ==================== 4. BIOME SPLAT MAPPING TERRAIN SHADER ==================== */
function createTerrainSplatMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMoonDir: { value: MOON_DIR.clone() },
      uFogColor: { value: FOG_HORIZON_COL.clone() },
      uZenithColor: { value: FOG_ZENITH_COL.clone() },
      uFogDensity: { value: 0.0115 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uMoonDir;
      uniform vec3 uFogColor;
      uniform vec3 uZenithColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      ${GLSL_NOISE}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float h = vWorldPos.y;
        float absZ = abs(vWorldPos.z);

        // Multi-scale procedural splat breakup noise (zero harsh contour banding!)
        float macro = fbm2(vWorldPos.xz * 0.035);
        float detail = fbm2(vWorldPos.xz * 0.22);
        float grit = vnoise(vWorldPos.xz * 1.45);
        float strata = vnoise(vec2(vWorldPos.y * 0.55 + macro * 1.6, (vWorldPos.x + vWorldPos.z) * 0.08));

        // 5 Biome Albedos (linear space for postfx ACES tone mapping)
        vec3 colBallast = mix(vec3(0.012, 0.016, 0.025), vec3(0.030, 0.038, 0.052), grit);
        vec3 colSoil    = mix(vec3(0.016, 0.022, 0.016), vec3(0.036, 0.044, 0.028), detail);
        vec3 colGrass   = mix(vec3(0.014, 0.042, 0.028), vec3(0.038, 0.075, 0.044), macro * 0.7 + detail * 0.3);
        vec3 colRock    = mix(vec3(0.032, 0.040, 0.054), vec3(0.082, 0.095, 0.118), strata * 0.7 + grit * 0.3);
        vec3 colSnow    = mix(vec3(0.28, 0.36, 0.48), vec3(0.46, 0.55, 0.68), detail);

        // Splat weights from corridor proximity, elevation, slope (N.y) & noise
        float wBallast = 1.0 - smoothstep(15.5, 22.5, absZ + (macro - 0.5) * 3.0);
        float wGrass   = smoothstep(0.4, 3.2, h + (macro - 0.5) * 2.4) * (1.0 - smoothstep(12.5, 21.0, h));
        float slope    = 1.0 - N.y;
        float wRock    = clamp(smoothstep(0.16, 0.38, slope + (detail - 0.5) * 0.08) + smoothstep(14.0, 26.0, h) * 0.55, 0.0, 1.0);
        float wSnow    = smoothstep(16.5, 25.5, h + (macro - 0.5) * 5.0) * smoothstep(0.54, 0.78, N.y + (detail - 0.5) * 0.14);

        vec3 albedo = colSoil;
        albedo = mix(albedo, colGrass, wGrass);
        albedo = mix(albedo, colRock, wRock);
        albedo = mix(albedo, colSnow, wSnow);
        albedo = mix(albedo, colBallast, wBallast);

        // Night-sky Hemisphere + Moonlight Diffuse + Subtle Snow Fresnel Sheen
        float nDotL = max(dot(N, uMoonDir), 0.0);
        float hemi = 0.5 + 0.5 * N.y;
        vec3 ambient = mix(vec3(0.04, 0.06, 0.10), vec3(0.14, 0.22, 0.36), hemi);
        vec3 moonCol = vec3(0.75, 0.88, 1.15);
        vec3 H = normalize(uMoonDir + V);
        float specPow = mix(10.0, 48.0, wSnow);
        float specAmt = mix(0.04, 0.34, wSnow);
        float spec = pow(max(dot(N, H), 0.0), specPow) * specAmt * nDotL;

        // Subtle cool station bounce light right near track corridor
        float corrGlow = (1.0 - smoothstep(14.0, 32.0, absZ)) * 0.10;
        vec3 color = albedo * (ambient + moonCol * nDotL * 1.15 + vec3(0.45, 0.55, 0.75) * corrGlow) + moonCol * spec;

        // Atmospheric Scattering Distance Fog (aerial perspective blending to horizon/moon glow!)
        float dist = length(cameraPosition - vWorldPos);
        float fogAmt = 1.0 - exp(-pow(dist * uFogDensity, 1.6));
        vec3 viewDir = normalize(vWorldPos - cameraPosition);
        float mie = pow(max(dot(viewDir, uMoonDir), 0.0), 6.0);
        vec3 skyTint = mix(uFogColor, uZenithColor, clamp(viewDir.y * 1.5, 0.0, 1.0)) + vec3(0.09, 0.16, 0.28) * mie;
        color = mix(color, skyTint, clamp(fogAmt, 0.0, 0.94));

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/* ==================== 5. GPU WIND SWAY ALPHA-FROND SHADER (PINES, SNOW & SHRUBS) ==================== */
function createWindMaterial({ map, colorTop, colorBot, baseY, height, swayAmt, alphaTest = 0.34, doubleSide = true, emissiveTint = 0x000000 }) {
  return new THREE.ShaderMaterial({
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    uniforms: {
      uMap: { value: map },
      uAlphaTest: { value: alphaTest },
      uTime: { value: 0 },
      uWindDir: { value: WIND_DIR.clone() },
      uWindStrength: { value: swayAmt },
      uBaseY: { value: baseY },
      uHeight: { value: height },
      uColorTop: { value: new THREE.Color(colorTop) },
      uColorBot: { value: new THREE.Color(colorBot) },
      uEmissive: { value: new THREE.Color(emissiveTint) },
      uMoonDir: { value: MOON_DIR.clone() },
      uFogColor: { value: FOG_HORIZON_COL.clone() },
      uFogDensity: { value: 0.0115 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uWindDir;
      uniform float uWindStrength;
      uniform float uBaseY;
      uniform float uHeight;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vH;
      varying float vRadius;
      void main() {
        vUv = uv;
        vec3 localPos = position;
        float hMask = clamp((localPos.y - uBaseY) / max(0.1, uHeight), 0.0, 1.0);
        vH = hMask;
        vRadius = length(localPos.xz);

        // World anchor coordinate for spatially coherent traveling wind waves
        vec4 anchor = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          anchor = modelMatrix * instanceMatrix * anchor;
        #else
          anchor = modelMatrix * anchor;
        #endif

        float gust = sin(uTime * 1.45 + anchor.x * 0.09 + anchor.z * 0.07);
        float flutter = sin(uTime * 3.6 + anchor.x * 0.42 - anchor.z * 0.31 + localPos.y * 1.8 + vRadius * 2.2) * 0.36;
        float disp = (gust + flutter) * uWindStrength * hMask * hMask;
        // Tips of drooping boughs flutter slightly extra
        float tipFlex = flutter * uWindStrength * 0.25 * clamp(vRadius * 0.45, 0.0, 1.0);
        localPos.xz += uWindDir * disp;
        localPos.y -= abs(disp) * 0.12 - tipFlex * 0.18;

        #ifdef USE_INSTANCING
          vec4 wp = modelMatrix * instanceMatrix * vec4(localPos, 1.0);
          vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        #else
          vec4 wp = modelMatrix * vec4(localPos, 1.0);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
        #endif
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uAlphaTest;
      uniform vec3 uColorTop;
      uniform vec3 uColorBot;
      uniform vec3 uEmissive;
      uniform vec3 uMoonDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vH;
      varying float vRadius;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        if (tex.a < uAlphaTest) discard;

        vec3 N = normalize(vWorldNormal);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Self-occlusion darker near inner trunk, crisp moonlit needles toward tips & crown
        float ao = mix(0.46, 1.08, clamp(vRadius * 0.45 + vH * 0.38, 0.0, 1.0));
        vec3 albedo = mix(uColorBot, uColorTop, clamp(vH * 0.8 + vUv.y * 0.3, 0.0, 1.0)) * (0.45 + tex.rgb * 1.15) * ao;

        float nDotL = max(dot(N, uMoonDir), 0.0);
        float wrap = max(0.0, (dot(N, uMoonDir) + 0.45) / 1.45);
        // Subtle moonlight subsurface scattering through delicate pine needles!
        float sss = pow(max(dot(V, -uMoonDir), 0.0), 3.0) * 0.30 * (0.4 + 0.6 * vH);
        vec3 lit = albedo * (vec3(0.08, 0.14, 0.24) + vec3(0.76, 0.90, 1.16) * (nDotL * 0.65 + wrap * 0.45 + sss)) + uEmissive;

        float dist = length(cameraPosition - vWorldPos);
        float fogAmt = 1.0 - exp(-pow(dist * uFogDensity, 1.6));
        lit = mix(lit, uFogColor, clamp(fogAmt, 0.0, 0.94));
        gl_FragColor = vec4(lit, 1.0);
      }
    `,
  });
}

/* ==================== 5B. SCULPTED REALISTIC TREE & SHRUB GEOMETRY BUILDERS ==================== */
function mergeBufferGeos(geos) {
  let totalVerts = 0, totalIdx = 0;
  for (const g of geos) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index ? g.index.count : g.attributes.position.count;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = new Uint32Array(totalIdx);

  let vOff = 0, iOff = 0;
  for (const g of geos) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    positions.set(pos.array, vOff * 3);
    if (norm) normals.set(norm.array, vOff * 3);
    if (uv) uvs.set(uv.array, vOff * 2);
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) indices[iOff + i] = g.index.getX(i) + vOff;
      iOff += g.index.count;
    } else {
      for (let i = 0; i < pos.count; i++) indices[iOff + i] = vOff + i;
      iOff += pos.count;
    }
    vOff += pos.count;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

/** Gently curved, drooping pine bough card anchored at origin extending outward along +Z */
function makeBoughCard(w, len, droop, roll, yaw, yOff, pitchBase = -0.22) {
  const g = new THREE.PlaneGeometry(w, len, 2, 3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i) + len * 0.5; // shift base to 0 -> len
    const t = y / len;
    // Natural arch: slightly rises near trunk, droops gracefully at tip, slight cup across width
    const zCurve = -droop * t * t - Math.abs(x) * 0.14;
    p.setXYZ(i, x, y, zCurve);
  }
  g.computeVertexNormals();
  // Tilt card outward horizontally & droop downward around trunk
  const m = new THREE.Matrix4()
    .makeTranslation(0, yOff, 0)
    .multiply(new THREE.Matrix4().makeRotationY(yaw))
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI * 0.5 + pitchBase))
    .multiply(new THREE.Matrix4().makeRotationZ(roll));
  g.applyMatrix4(m);
  return g;
}

function buildPineTrunkGeo() {
  // Flared root buttresses at base -> slender tapered Himalayan deodar trunk up through crown
  const pts = [
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.28, 0.38),
    new THREE.Vector2(0.22, 1.15),
    new THREE.Vector2(0.18, 2.35),
    new THREE.Vector2(0.12, 3.65),
    new THREE.Vector2(0.06, 4.75),
    new THREE.Vector2(0.025, 5.45),
  ];
  return new THREE.LatheGeometry(pts, 9);
}

function buildPineCrownGeo({ snowyOnly = false } = {}) {
  const cards = [];
  const tiers = snowyOnly
    ? [
        { y: 3.15, n: 5, w: 1.50, len: 1.85, droop: 0.34, pitch: -0.22 },
        { y: 3.95, n: 4, w: 1.15, len: 1.38, droop: 0.24, pitch: -0.34 },
        { y: 4.65, n: 4, w: 0.78, len: 0.98, droop: 0.14, pitch: -0.46 },
      ]
    : [
        { y: 1.35, n: 7, w: 2.05, len: 2.55, droop: 0.55, pitch: 0.16 },
        { y: 2.05, n: 7, w: 1.85, len: 2.25, droop: 0.46, pitch: 0.08 },
        { y: 2.75, n: 6, w: 1.58, len: 1.92, droop: 0.38, pitch: -0.02 },
        { y: 3.45, n: 5, w: 1.32, len: 1.56, droop: 0.28, pitch: -0.14 },
        { y: 4.10, n: 5, w: 1.02, len: 1.24, droop: 0.20, pitch: -0.28 },
        { y: 4.68, n: 4, w: 0.68, len: 0.92, droop: 0.10, pitch: -0.48 },
      ];
  tiers.forEach((tr, ti) => {
    for (let i = 0; i < tr.n; i++) {
      const yaw = (i / tr.n) * Math.PI * 2 + ti * 0.57;
      const roll = ((i % 2 === 0 ? 1 : -1) * 0.12);
      cards.push(makeBoughCard(tr.w, tr.len, tr.droop, roll, yaw, tr.y + (snowyOnly ? 0.09 : 0), tr.pitch));
    }
  });
  // Upright central leader tip frond so silhouette ends in a delicate sharp pine spire
  if (!snowyOnly) {
    [0, Math.PI * 0.5].forEach((yaw) => {
      const tip = new THREE.PlaneGeometry(0.68, 1.15);
      tip.translate(0, 5.25, 0);
      tip.rotateY(yaw);
      cards.push(tip);
    });
  }
  return mergeBufferGeos(cards);
}

function buildShrubGeo() {
  const cards = [];
  for (let i = 0; i < 6; i++) {
    const yaw = (i / 6) * Math.PI * 2 + (i % 2) * 0.25;
    cards.push(makeBoughCard(0.92, 0.96, 0.18, 0, yaw, 0.04, -0.46));
  }
  return mergeBufferGeos(cards);
}

/* ==================== 6. ATMOSPHERIC SCATTERING + VOLUMETRIC CLOUDS SKY DOME ==================== */
function createAtmosphereSkyDome() {
  const geo = new THREE.SphereGeometry(280, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uMoonDir: { value: MOON_DIR.clone() },
      uWindDir: { value: WIND_DIR.clone() },
      uZenithColor: { value: FOG_ZENITH_COL.clone() },
      uHorizonColor: { value: new THREE.Color(0x0d213d) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uMoonDir;
      uniform vec2 uWindDir;
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      varying vec3 vDir;
      ${GLSL_NOISE}

      float hgPhase(float cosTheta, float g) {
        float g2 = g * g;
        return (1.0 - g2) / (4.0 * 3.14159265 * pow(max(0.001, 1.0 + g2 - 2.0 * g * cosTheta), 1.5));
      }

      // Layered density sampling for volumetric night clouds
      float cloudDensity(vec2 p, float hNorm) {
        vec2 drift = uWindDir * uTime * 0.045;
        float shape = fbm2(p * 1.15 + drift);
        float detail = fbm2(p * 3.1 - drift * 0.45 + vec2(4.2, -3.1));
        float base = smoothstep(0.41, 0.78, shape * 0.78 + detail * 0.28);
        // Sculpted flat bottom & billowing tops
        float heightProfile = smoothstep(0.0, 0.22, hNorm) * (1.0 - smoothstep(0.45, 1.0, hNorm));
        return base * heightProfile;
      }

      void main() {
        vec3 dir = normalize(vDir);
        float up = clamp(dir.y, 0.0, 1.0);
        float cosTheta = dot(dir, uMoonDir);

        // --- Rayleigh Atmospheric Scattering Gradient ---
        float rayleighCurve = pow(1.0 - up, 2.7);
        vec3 sky = mix(uZenithColor, uHorizonColor, rayleighCurve);
        // Extra subtle atmospheric band right along the misty horizon
        sky += vec3(0.025, 0.055, 0.10) * exp(-abs(dir.y) * 9.5);

        // --- Mie Forward-Scattering Halo (3D cratered Moon sphere renders inside!) ---
        float mieWide = hgPhase(cosTheta, 0.62) * 0.26;
        float mieTight = hgPhase(cosTheta, 0.88) * 0.18;
        sky += vec3(0.28, 0.46, 0.78) * (mieWide + mieTight) * smoothstep(-0.08, 0.12, dir.y);

        // --- Subtle Twinkling Starfield (masked near horizon & behind clouds) ---
        vec2 starUv = floor(dir.xz / max(0.12, up + 0.18) * 260.0);
        float st = hash21(starUv);
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + st * 90.0);
        float starMask = smoothstep(0.9968, 0.9996, st) * smoothstep(0.08, 0.45, up);
        vec3 stars = vec3(0.75, 0.86, 1.0) * starMask * twinkle * 0.95;

        // --- Volumetric Raymarched Clouds (6-step Beer-Lambert + Silver Lining!) ---
        vec3 cloudCol = vec3(0.0);
        float transmittance = 1.0;
        if (dir.y > 0.03) {
          float planeScale = 1.0 / (dir.y + 0.14);
          vec2 uvBase = dir.xz * planeScale * 1.15;
          vec2 moonStep = uMoonDir.xz * 0.18;
          float phaseSilver = 0.35 + hgPhase(cosTheta, 0.68) * 1.35;

          for (int i = 0; i < 6; i++) {
            float hNorm = (float(i) + 0.5) / 6.0;
            vec2 samplePos = uvBase * (1.0 + hNorm * 0.22);
            float d = cloudDensity(samplePos, hNorm);
            if (d > 0.01) {
              // Directional light march toward moon for Beer-Lambert self-shadowing
              float shadowD = cloudDensity(samplePos + moonStep, clamp(hNorm + 0.24, 0.0, 1.0));
              float lightEnergy = exp(-shadowD * 2.6);
              vec3 darkBase = vec3(0.025, 0.045, 0.085);
              vec3 litRim = vec3(0.38, 0.52, 0.78) * lightEnergy * phaseSilver;
              vec3 layerCol = mix(darkBase, litRim, 0.25 + 0.75 * hNorm);

              float alpha = 1.0 - exp(-d * 0.92);
              cloudCol += transmittance * layerCol * alpha;
              transmittance *= (1.0 - alpha);
              if (transmittance < 0.04) break;
            }
          }
          // Soft horizon fade so clouds dissolve seamlessly into atmospheric haze
          float cloudFade = smoothstep(0.03, 0.18, dir.y);
          float cloudAlpha = clamp(1.0 - transmittance, 0.0, 1.0) * cloudFade;
          sky = sky + stars * (1.0 - cloudAlpha);
          sky = sky * (1.0 - cloudAlpha) + cloudCol * cloudFade;
        } else {
          sky += stars;
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, mat, geo };
}

/* ==================== 7. LAZY CHUNK-STREAMED OPEN WORLD ORCHESTRATOR ==================== */
export const CHUNK_SIZE = 64;
const LOAD_RADIUS = 1;   // 3x3 small local chunks around observation target -> fast boot!
const UNLOAD_RADIUS = 2; // dispose distant chunks cleanly

export function buildOpenWorld(scene, { initialX = 0, initialZ = 0, trackAssets = null } = {}) {
  const perlin = createPerlin(2027);
  const group = new THREE.Group();
  scene.add(group);

  // Atmospheric Scattering Sky Dome + Raymarched Volumetric Clouds
  const sky = createAtmosphereSkyDome();
  sky.mesh.renderOrder = -12;
  group.add(sky.mesh);

  // Realistic Cratered Full Moon + Soft Silver-Blue Atmospheric Corona Halo
  const moonTex = buildMoonTextures();
  const moonCoronaTex = buildMoonCoronaTexture();
  const moonGeo = new THREE.SphereGeometry(12.2, 32, 24);
  const moonMat = new THREE.ShaderMaterial({
    depthWrite: false,
    fog: false,
    uniforms: {
      uMap: { value: moonTex.map },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      void main() {
        vUv = uv;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec2 vUv;
      varying vec3 vNormalV;
      void main() {
        vec3 tex = texture2D(uMap, vUv).rgb;
        // Soft spherical limb darkening + luminous silver-cream moonlight (linear space)
        float limb = clamp(vNormalV.z, 0.0, 1.0);
        float shade = mix(0.45, 1.08, pow(limb, 0.55));
        float rimGlow = pow(1.0 - limb, 3.0) * 0.35;
        vec3 col = tex * vec3(1.18, 1.24, 1.38) * shade * 1.45 + vec3(0.32, 0.48, 0.80) * rimGlow;
        gl_FragColor = vec4(col, smoothstep(0.0, 0.08, limb));
      }
    `,
  });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.position.copy(MOON_DIR).multiplyScalar(MOON_DIST);
  moonMesh.rotation.y = Math.PI * 0.35; // aim iconic basaltic maria face toward the camera!
  moonMesh.renderOrder = -11;
  moonMesh.frustumCulled = false;

  const moonHaloMat = new THREE.SpriteMaterial({
    map: moonCoronaTex,
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  });
  const moonHalo = new THREE.Sprite(moonHaloMat);
  moonHalo.position.copy(MOON_DIR).multiplyScalar(MOON_DIST + 4);
  moonHalo.scale.set(68, 68, 1);
  moonHalo.renderOrder = -10;
  moonHalo.frustumCulled = false;

  const moonAnchor = new THREE.Group();
  moonAnchor.add(moonMesh, moonHalo);
  group.add(moonAnchor);

  // Shared GPU shaders, PBR textures & sculpted organic geometries (disposed once!)
  const terrainMat = createTerrainSplatMaterial();
  const barkTex = buildBarkTextures();
  const boughTex = buildPineBoughTexture({ snowy: false });
  const boughSnowTex = buildPineBoughTexture({ snowy: true });

  const trunkGeo = buildPineTrunkGeo();
  const crownGeo = buildPineCrownGeo({ snowyOnly: false });
  const snowCrownGeo = buildPineCrownGeo({ snowyOnly: true });
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  // Subtle organic displacement on boulder vertices so rocks never look geometric
  {
    const rp = rockGeo.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const vx = rp.getX(i), vy = rp.getY(i), vz = rp.getZ(i);
      const n = 0.84 + 0.24 * (0.5 + 0.5 * Math.sin(vx * 3.7 + vy * 2.9 - vz * 4.1));
      rp.setXYZ(i, vx * n, vy * (n * 0.82), vz * n);
    }
    rockGeo.computeVertexNormals();
  }
  const shrubGeo = buildShrubGeo();

  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkTex.map,
    bumpMap: barkTex.bumpMap,
    bumpScale: 0.14,
    roughnessMap: barkTex.roughnessMap,
    roughness: 0.96,
    metalness: 0.02,
  });
  const pineMat = createWindMaterial({ map: boughTex, colorBot: 0x0b261d, colorTop: 0x1e6046, baseY: 1.0, height: 4.8, swayAmt: 0.28, alphaTest: 0.34 });
  const snowCapMat = createWindMaterial({ map: boughSnowTex, colorBot: 0xaab9cc, colorTop: 0xeaf2fc, baseY: 1.0, height: 4.8, swayAmt: 0.29, alphaTest: 0.38 });
  const shrubMat = createWindMaterial({ map: boughTex, colorBot: 0x102c1e, colorTop: 0x2c6e44, baseY: 0.0, height: 1.05, swayAmt: 0.22, alphaTest: 0.34 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.92, metalness: 0.06, flatShading: true });

  const cabinWallGeo = new THREE.BoxGeometry(2.8, 1.9, 2.2);
  const cabinRoofGeo = new THREE.ConeGeometry(2.35, 1.2, 4);
  const cabinWinGeo = new THREE.BoxGeometry(0.95, 0.55, 0.12);
  const cabinWallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const cabinRoofMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 });
  const cabinWinMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

  const windMats = [pineMat, snowCapMat, shrubMat];

  // Shared infinite railway corridor geometries (streamed per cz === 0 chunk -> endless in both -X & +X!)
  const railGauge = trackAssets?.railGauge ?? 1.58;
  const railY = trackAssets?.railY ?? 0.24;
  const contactWireY = 5.64;
  const ballastGeo = new THREE.BoxGeometry(CHUNK_SIZE, 0.24, 5.4);
  const sleeperGeo = new THREE.BoxGeometry(0.28, 0.14, 2.55);
  const railSegGeo = new THREE.BoxGeometry(CHUNK_SIZE, 0.13, 0.095);
  const wireSegGeo = new THREE.CylinderGeometry(0.022, 0.022, CHUNK_SIZE, 6);
  wireSegGeo.rotateZ(Math.PI / 2);
  const catSegGeo = new THREE.CylinderGeometry(0.018, 0.018, CHUNK_SIZE, 6);
  catSegGeo.rotateZ(Math.PI / 2);
  const oheMastGeo = new THREE.BoxGeometry(0.24, 7.2, 0.24);
  const oheArmGeo = new THREE.BoxGeometry(0.14, 0.14, 3.6);
  const ballastMat = trackAssets?.ballastMat || new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.92 });
  const sleeperMat = trackAssets?.sleeperMat || new THREE.MeshStandardMaterial({ color: 0x2a313c, roughness: 0.86 });
  const railMat = trackAssets?.railMat || new THREE.MeshStandardMaterial({ color: 0x9aa9bd, metalness: 0.96, roughness: 0.18 });
  const wireMat = trackAssets?.wireMat || new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.35 });
  const mastMat = trackAssets?.mastMat || new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.38 });
  const ownedTrackMats = trackAssets ? [] : [ballastMat, sleeperMat, railMat, wireMat, mastMat];
  const sleepersPerChunk = 75;
  const sleeperStep = CHUNK_SIZE / sleepersPerChunk;

  function heightAt(x, z) {
    const absZ = Math.abs(z);
    const corridorMask = smoothstep(16, 46, absZ);
    const ridge = smoothstep(52, 160, absZ);
    const base = perlin.fbm(x * 0.012, z * 0.013, 4);
    const detail = perlin.fbm(x * 0.045 + 11.3, z * 0.045 - 7.1, 3);
    const hills = Math.max(0, (base + 0.55) * 16.0) + detail * 2.1;
    const mountains = Math.max(0, (base + 0.42) * 56.0) * ridge;
    return -0.25 + (hills + mountains) * corridorMask;
  }

  function approxSlopeY(x, z) {
    const e = 1.0;
    const dx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e);
    const dz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e);
    return 1.0 / Math.sqrt(dx * dx + 1.0 + dz * dz);
  }

  function chunkRand(cx, cz) {
    let s = ((cx * 73856093) ^ (cz * 19349663) ^ 0x9e3779b9) >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  const chunks = new Map(); // key "cx,cz" -> { cx, cz, grp, geo, instanced }
  let lastCx = null, lastCz = null;
  let totalTrees = 0, totalRocks = 0, totalShrubs = 0;

  function createChunk(cx, cz) {
    const grp = new THREE.Group();
    const ox = cx * CHUNK_SIZE;
    const oz = cz * CHUNK_SIZE;
    const seg = 22; // crisp slope & splat normal transitions per streamed chunk!
    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + ox;
      const wz = pos.getZ(i) + oz;
      pos.setX(i, wx);
      pos.setY(i, heightAt(wx, wz));
      pos.setZ(i, wz);
    }
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, terrainMat);
    mesh.receiveShadow = true;
    grp.add(mesh);

    const rand = chunkRand(cx, cz);
    const instanced = [];
    const dummy = new THREE.Object3D();

    // --- Infinite Seamless Railway Track Corridor on cz === 0 (-∞ ← X → +∞) ---
    if (cz === 0) {
      const bMesh = new THREE.Mesh(ballastGeo, ballastMat);
      bMesh.position.set(ox, 0.02, 0);
      bMesh.receiveShadow = true;
      grp.add(bMesh);

      // Instanced sleepers tiled seamlessly across chunk edges
      const slInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleepersPerChunk);
      const startSlX = ox - CHUNK_SIZE / 2 + sleeperStep * 0.5;
      for (let i = 0; i < sleepersPerChunk; i++) {
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(startSlX + i * sleeperStep, 0.14, 0);
        dummy.updateMatrix();
        slInst.setMatrixAt(i, dummy.matrix);
      }
      slInst.receiveShadow = true;
      grp.add(slInst);
      instanced.push(slInst);

      // Main Track 1 dual steel rails
      [-railGauge / 2, railGauge / 2].forEach((zOff) => {
        const r = new THREE.Mesh(railSegGeo, railMat);
        r.position.set(ox, railY, zOff);
        grp.add(r);
      });

      // Adjacent Track 2 dual steel rails extending infinitely alongside foreground
      [3.85, 3.85 + railGauge].forEach((zOff) => {
        const r2 = new THREE.Mesh(railSegGeo, railMat);
        r2.position.set(ox, 0.14, zOff);
        grp.add(r2);
      });

      // Infinite overhead catenary contact & messenger wires
      const cw = new THREE.Mesh(wireSegGeo, wireMat);
      cw.position.set(ox, contactWireY, 0);
      grp.add(cw);
      const mw = new THREE.Mesh(catSegGeo, wireMat);
      mw.position.set(ox, contactWireY + 0.65, 0);
      grp.add(mw);

      // Periodic OHE portal masts every 32m along -Z side of infinite track
      [-16, 16].forEach((mx) => {
        const mast = new THREE.Mesh(oheMastGeo, mastMat);
        mast.position.set(ox + mx, 3.5, -2.9);
        grp.add(mast);
        const arm = new THREE.Mesh(oheArmGeo, mastMat);
        arm.position.set(ox + mx, contactWireY + 0.35, -1.35);
        grp.add(arm);
      });
    }

    // Exclude station corridor, Mountain Tunnel portals & Underwater Tunnel fjord
    const inTunnelZone = (x, z) =>
      (x > -332 && x < -178 && Math.abs(z) < 42) ||
      (x > -628 && x < -442 && Math.abs(z) < 58);

    // --- Poisson-Disc Scattered Alpine Pines (minDist = 8.4 -> zero clumping!) ---
    const treePts = poissonDisc2D(ox, oz, CHUNK_SIZE, 8.4, rand, 32);
    const trees = [];
    for (const pt of treePts) {
      if (Math.abs(pt.z) < 22 || inTunnelZone(pt.x, pt.z)) continue;
      const ty = heightAt(pt.x, pt.z);
      if (ty > 0.0 && ty < 22.0 && approxSlopeY(pt.x, pt.z) > 0.65) {
        trees.push({ x: pt.x, y: ty, z: pt.z, sc: 0.85 + rand() * 0.95, rot: rand() * Math.PI * 2 });
      }
    }
    if (trees.length) {
      const tInst = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
      const cInst = new THREE.InstancedMesh(crownGeo, pineMat, trees.length);
      const sInst = new THREE.InstancedMesh(snowCrownGeo, snowCapMat, trees.length);
      trees.forEach((t, i) => {
        dummy.scale.set(t.sc, t.sc * (0.9 + (t.rot % 0.28)), t.sc);
        dummy.rotation.set(0, t.rot, 0);
        dummy.position.set(t.x, t.y - 0.12, t.z);
        dummy.updateMatrix();
        tInst.setMatrixAt(i, dummy.matrix);
        cInst.setMatrixAt(i, dummy.matrix);
        sInst.setMatrixAt(i, dummy.matrix);
      });
      grp.add(tInst, cInst, sInst);
      instanced.push(tInst, cInst, sInst);
    }

    // --- Poisson-Disc Scattered Alpine Boulders (minDist = 11.2) ---
    const rockPts = poissonDisc2D(ox + 3.1, oz - 2.7, CHUNK_SIZE, 11.2, rand, 18);
    const rocks = [];
    for (const pt of rockPts) {
      if (Math.abs(pt.z) < 20.5 || inTunnelZone(pt.x, pt.z)) continue;
      const ry = heightAt(pt.x, pt.z);
      if (ry < 29.0) {
        rocks.push({ x: pt.x, y: ry, z: pt.z, sx: 0.75 + rand() * 1.15, sy: 0.45 + rand() * 0.75, sz: 0.75 + rand() * 1.05, rot: rand() * Math.PI * 2 });
      }
    }
    if (rocks.length) {
      const rInst = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
      rocks.forEach((r, i) => {
        dummy.scale.set(r.sx, r.sy, r.sz); dummy.rotation.set(rand() * 0.4, r.rot, rand() * 0.4);
        dummy.position.set(r.x, r.y + r.sy * 0.25, r.z); dummy.updateMatrix(); rInst.setMatrixAt(i, dummy.matrix);
      });
      grp.add(rInst);
      instanced.push(rInst);
    }

    // --- Poisson-Disc Scattered Wind-Swept Shrubs / Meadow Tufts (minDist = 5.6) ---
    const shrubPts = poissonDisc2D(ox - 1.9, oz + 4.3, CHUNK_SIZE, 5.6, rand, 44);
    const shrubs = [];
    for (const pt of shrubPts) {
      if (Math.abs(pt.z) < 19.5 || inTunnelZone(pt.x, pt.z)) continue;
      const sy = heightAt(pt.x, pt.z);
      if (sy > -0.1 && sy < 13.5 && approxSlopeY(pt.x, pt.z) > 0.74) {
        shrubs.push({ x: pt.x, y: sy, z: pt.z, sc: 0.7 + rand() * 0.85, rot: rand() * Math.PI * 2 });
      }
    }
    if (shrubs.length) {
      const shInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubs.length);
      shrubs.forEach((s, i) => {
        dummy.scale.set(s.sc, s.sc * (0.78 + rand() * 0.42), s.sc); dummy.rotation.set(0, s.rot, 0);
        dummy.position.set(s.x, s.y - 0.04, s.z); dummy.updateMatrix(); shInst.setMatrixAt(i, dummy.matrix);
      });
      grp.add(shInst);
      instanced.push(shInst);
    }

    // Occasional cozy alpine cabin positioned cleanly away from steep cliffs on -Z hills
    if (rand() > 0.45) {
      const kx = ox + (rand() - 0.5) * 40;
      const kz = oz + (rand() - 0.5) * 40;
      if (kz < -32 && approxSlopeY(kx, kz) > 0.80) {
        const ky = heightAt(kx, kz);
        if (ky > 1.0 && ky < 16.0) {
          const cab = new THREE.Group();
          cab.position.set(kx, ky - 0.15, kz);
          cab.rotation.y = (rand() - 0.5) * 0.5;
          const body = new THREE.Mesh(cabinWallGeo, cabinWallMat); body.position.y = 0.95; cab.add(body);
          const roof = new THREE.Mesh(cabinRoofGeo, cabinRoofMat); roof.position.y = 2.45; roof.rotation.y = Math.PI / 4; cab.add(roof);
          const win = new THREE.Mesh(cabinWinGeo, cabinWinMat); win.position.set(0, 1.05, 1.12); cab.add(win);
          grp.add(cab);
        }
      }
    }

    group.add(grp);
    totalTrees += trees.length;
    totalRocks += rocks.length;
    totalShrubs += shrubs.length;
    return { cx, cz, grp, geo, instanced, nTrees: trees.length, nRocks: rocks.length, nShrubs: shrubs.length };
  }

  function unloadChunk(ch) {
    group.remove(ch.grp);
    ch.geo.dispose();
    ch.instanced.forEach((im) => im.dispose());
    totalTrees -= ch.nTrees;
    totalRocks -= ch.nRocks;
    totalShrubs -= ch.nShrubs;
  }

  function update(focusX, focusZ, elapsed = 0, camPos = null) {
    // 1. Update GPU Wind Shaders + Volumetric Clouds + Atmospheric Sky Dome
    sky.mat.uniforms.uTime.value = elapsed;
    for (let i = 0; i < windMats.length; i++) {
      windMats[i].uniforms.uTime.value = elapsed;
    }
    if (camPos) {
      sky.mesh.position.set(camPos.x, 0, camPos.z);
      moonAnchor.position.set(camPos.x, 0, camPos.z);
    }

    // 2. Lazy Chunk Streaming around observation point
    const cx = Math.round(focusX / CHUNK_SIZE);
    const cz = Math.round(focusZ / CHUNK_SIZE);
    if (cx === lastCx && cz === lastCz) return false;
    lastCx = cx; lastCz = cz;

    for (let dx = -LOAD_RADIUS; dx <= LOAD_RADIUS; dx++) {
      for (let dz = -LOAD_RADIUS; dz <= LOAD_RADIUS; dz++) {
        const key = `${cx + dx},${cz + dz}`;
        if (!chunks.has(key)) chunks.set(key, createChunk(cx + dx, cz + dz));
      }
    }
    for (const [key, ch] of chunks) {
      if (Math.abs(ch.cx - cx) > UNLOAD_RADIUS || Math.abs(ch.cz - cz) > UNLOAD_RADIUS) {
        unloadChunk(ch);
        chunks.delete(key);
      }
    }
    return true;
  }

  function dispose() {
    for (const ch of chunks.values()) unloadChunk(ch);
    chunks.clear();
    [sky.geo, sky.mat, moonGeo, moonMat, moonTex.map, moonTex.bumpMap, moonCoronaTex, moonHaloMat, terrainMat, barkTex.map, barkTex.bumpMap, barkTex.roughnessMap, boughTex, boughSnowTex, trunkGeo, crownGeo, snowCrownGeo, rockGeo, shrubGeo, trunkMat, ...windMats, rockMat, cabinWallGeo, cabinRoofGeo, cabinWinGeo, cabinWallMat, cabinRoofMat, cabinWinMat, ballastGeo, sleeperGeo, railSegGeo, wireSegGeo, catSegGeo, oheMastGeo, oheArmGeo, ...ownedTrackMats].forEach((d) => d.dispose());
    scene.remove(group);
  }

  // Initial tiny 3x3 load around starting observation point!
  update(initialX, initialZ, 0);

  return {
    group,
    heightAt,
    update,
    getLoadedCount: () => chunks.size,
    getStats: () => ({ chunks: chunks.size, trees: totalTrees, rocks: totalRocks, shrubs: totalShrubs }),
    dispose,
  };
}
