import * as THREE from 'three';
import { buildRippleNormalMap, buildSteamPuffTexture, buildSnowflakeTexture } from './pbr-textures.js';

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BRIGHT_FRAG = /* glsl */ `
  uniform sampler2D tInput;
  uniform float uThreshold;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(tInput, vUv).rgb;
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float soft = smoothstep(uThreshold * 0.7, uThreshold * 1.4, lum);
    gl_FragColor = vec4(c * soft, 1.0);
  }
`;

const BLUR_FRAG = /* glsl */ `
  uniform sampler2D tInput;
  uniform vec2 uDir;
  varying vec2 vUv;
  void main() {
    vec3 sum = texture2D(tInput, vUv).rgb * 0.227027;
    sum += texture2D(tInput, vUv + uDir * 1.384615).rgb * 0.316216;
    sum += texture2D(tInput, vUv - uDir * 1.384615).rgb * 0.316216;
    sum += texture2D(tInput, vUv + uDir * 3.230769).rgb * 0.070270;
    sum += texture2D(tInput, vUv - uDir * 3.230769).rgb * 0.070270;
    gl_FragColor = vec4(sum, 1.0);
  }
`;

const COMPOSITE_FRAG = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tBloom;
  uniform float uBloomStrength;
  uniform float uExposure;
  uniform vec2 uBlurVec;
  uniform float uAoStrength;
  uniform vec2 uTexelSize;
  varying vec2 vUv;

  vec3 acesFilm(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

  void main() {
    // 1. Velocity-scaled directional Motion Blur (stronger toward screen edges for crisp speed sense!)
    vec2 edgeBoost = (vUv - 0.5);
    float radialFactor = mix(0.42, 1.25, clamp(length(edgeBoost) * 1.9, 0.0, 1.0));
    vec2 blurStep = uBlurVec * radialFactor;
    vec3 sceneCol = vec3(0.0);
    if (length(blurStep) > 0.0002) {
      float wSum = 0.0;
      for (int i = -4; i <= 4; i++) {
        float fi = float(i) / 4.0;
        float wt = exp(-fi * fi * 2.2);
        vec2 suv = clamp(vUv + blurStep * fi, 0.001, 0.999);
        sceneCol += texture2D(tScene, suv).rgb * wt;
        wSum += wt;
      }
      sceneCol /= wSum;
    } else {
      sceneCol = texture2D(tScene, vUv).rgb;
    }

    // 2. Fast Crevice Ambient Occlusion (darkens tight contact seams without dulling glowing lights!)
    float cL = luma(sceneCol);
    float aoSum = 0.0;
    vec2 r = uTexelSize * 3.5;
    aoSum += luma(texture2D(tScene, vUv + vec2( r.x,  0.0)).rgb);
    aoSum += luma(texture2D(tScene, vUv + vec2(-r.x,  0.0)).rgb);
    aoSum += luma(texture2D(tScene, vUv + vec2( 0.0,  r.y)).rgb);
    aoSum += luma(texture2D(tScene, vUv + vec2( 0.0, -r.y)).rgb);
    aoSum += luma(texture2D(tScene, vUv + vec2( r.x,  r.y) * 0.72).rgb);
    aoSum += luma(texture2D(tScene, vUv + vec2(-r.x,  r.y) * 0.72).rgb);
    aoSum += luma(texture2D(tScene, vUv + vec2( r.x, -r.y) * 0.72).rgb);
    aoSum += luma(texture2D(tScene, vUv + vec2(-r.x, -r.y) * 0.72).rgb);
    float avgN = aoSum * 0.125;
    float occlude = smoothstep(0.0, 0.35, max(0.0, avgN - cL));
    float emissiveProtect = 1.0 - smoothstep(0.65, 1.4, cL);
    float aoFactor = 1.0 - occlude * uAoStrength * emissiveProtect;
    sceneCol *= aoFactor;

    vec3 bloomCol = texture2D(tBloom, vUv).rgb;
    vec3 col = (sceneCol + bloomCol * uBloomStrength) * uExposure;

    // ACES Filmic tone mapping
    col = acesFilm(col);

    // Cinematic split-tone grade: cool cyan-indigo shadows + warm amber highlights
    float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    vec3 shadowTint = vec3(0.88, 0.96, 1.08);
    vec3 highTint   = vec3(1.06, 1.01, 0.94);
    col *= mix(shadowTint, highTint, smoothstep(0.15, 0.78, lum));

    // Subtle saturation & vignette
    col = mix(vec3(lum), col, 1.12);
    vec2 d = vUv - 0.5;
    float vig = 1.0 - dot(d, d) * 0.58;
    col *= clamp(vig, 0.62, 1.0);

    // Gamma encode (linear -> sRGB)
    col = pow(max(col, 0.0), vec3(1.0 / 2.2));
    gl_FragColor = vec4(col, 1.0);
  }
`;

const REFLECTION_VERT = /* glsl */ `
  varying vec4 vClipPos;
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vClipPos = projectionMatrix * viewMatrix * wp;
    gl_Position = vClipPos;
  }
`;

const REFLECTION_FRAG = /* glsl */ `
  uniform sampler2D tReflect;
  uniform sampler2D tRipple;
  uniform vec3 uCamPos;
  uniform float uTime;
  uniform float uOpacity;
  varying vec4 vClipPos;
  varying vec3 vWorldPos;

  void main() {
    vec2 ndc = (vClipPos.xy / vClipPos.w) * 0.5 + 0.5;
    vec2 ripUv1 = vWorldPos.xz * 0.36 + vec2(uTime * 0.05, -uTime * 0.04);
    vec2 ripUv2 = vWorldPos.xz * 0.24 - vec2(uTime * 0.035, uTime * 0.045);
    vec2 n1 = texture2D(tRipple, ripUv1).xy * 2.0 - 1.0;
    vec2 n2 = texture2D(tRipple, ripUv2).xy * 2.0 - 1.0;
    vec2 distort = (n1 + n2) * 0.0085;

    // Flip vertically for mirrored camera render target
    vec2 uv = clamp(vec2(ndc.x, 1.0 - ndc.y) + distort, 0.002, 0.998);
    vec3 refl = texture2D(tReflect, uv).rgb;

    // Fresnel strength: stronger at grazing cinematic camera angles
    vec3 viewDir = normalize(uCamPos - vWorldPos);
    float fresnel = pow(1.0 - max(dot(viewDir, vec3(0.0, 1.0, 0.0)), 0.0), 2.4);
    float puddlePatch = smoothstep(0.15, 0.85, sin(vWorldPos.x * 0.42) * cos(vWorldPos.z * 0.85) * 0.5 + 0.65);

    gl_FragColor = vec4(refl * vec3(0.84, 0.94, 1.08), uOpacity * (0.28 + 0.72 * fresnel) * (0.55 + 0.45 * puddlePatch));
  }
`;

export function createAtmosphereAndPostFX(renderer, scene, camera, { platformBounds, steamEmitters }) {
  const disposables = [];
  const keep = (x) => { if (x?.dispose) disposables.push(x); return x; };

  /* -------------------- 1. Planar Wet-Platform Reflection -------------------- */
  const rippleTex = keep(buildRippleNormalMap());
  rippleTex.wrapS = THREE.RepeatWrapping;
  rippleTex.wrapT = THREE.RepeatWrapping;

  const reflRT = keep(new THREE.WebGLRenderTarget(512, 256, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter
  }));
  const mirrorCam = new THREE.PerspectiveCamera();

  const reflMat = keep(new THREE.ShaderMaterial({
    vertexShader: REFLECTION_VERT,
    fragmentShader: REFLECTION_FRAG,
    transparent: true,
    depthWrite: false,
    uniforms: {
      tReflect: { value: reflRT.texture },
      tRipple: { value: rippleTex },
      uCamPos: { value: new THREE.Vector3() },
      uTime: { value: 0 },
      uOpacity: { value: 0.76 }
    }
  }));
  const reflPlane = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(platformBounds.span, platformBounds.depth)),
    reflMat
  );
  reflPlane.rotation.x = -Math.PI / 2;
  reflPlane.position.set(platformBounds.midX, platformBounds.y + 0.008, platformBounds.zCenter);
  reflPlane.renderOrder = 2;
  scene.add(reflPlane);

  /* -------------------- 2. Volumetric Steam & Night Ground Mist -------------------- */
  const puffTex = keep(buildSteamPuffTexture());
  const steamGroup = new THREE.Group();
  const steamParticles = [];
  const emitters = steamEmitters.length ? steamEmitters : [new THREE.Vector3(14, 4.3, 0)];

  emitters.forEach((origin, ei) => {
    for (let i = 0; i < 8; i++) {
      const mat = keep(new THREE.SpriteMaterial({
        map: puffTex,
        color: ei % 2 === 0 ? 0xdbeafe : 0xf1f5f9,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      }));
      const sp = new THREE.Sprite(mat);
      const age = (i / 8);
      sp.position.copy(origin);
      steamGroup.add(sp);
      steamParticles.push({ sp, mat, origin: origin.clone(), age, speed: 0.24 + (i % 3) * 0.06, driftX: 0.8 + (i % 4) * 0.22 });
    }
  });

  // Low drifting night ground mist along rails
  const mistParticles = [];
  for (let i = 0; i < 16; i++) {
    const mat = keep(new THREE.SpriteMaterial({
      map: puffTex,
      color: 0x64748b,
      transparent: true,
      opacity: 0.08,
      depthWrite: false
    }));
    const sp = new THREE.Sprite(mat);
    const sx = -10 + i * 14;
    sp.position.set(sx, 0.9 + (i % 2) * 0.4, (i % 2 === 0 ? 1.8 : -1.5));
    sp.scale.set(9.5, 3.0, 1);
    steamGroup.add(sp);
    mistParticles.push({ sp, baseX: sx, phase: i * 1.3 });
  }
  scene.add(steamGroup);

  /* -------------------- 3. Slow Gentle Winter Snowfall Particles -------------------- */
  const snowTex = keep(buildSnowflakeTexture());
  const snowCount = 1100;
  const snowPos = new Float32Array(snowCount * 3);
  const snowOffsets = new Float32Array(snowCount * 3);
  const snowFallSpeed = new Float32Array(snowCount);
  const snowPhase = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowOffsets[i * 3] = (Math.random() - 0.5) * 42;
    snowOffsets[i * 3 + 1] = Math.random() * 14;
    snowOffsets[i * 3 + 2] = (Math.random() - 0.5) * 24;
    snowFallSpeed[i] = 0.55 + Math.random() * 0.95; // Slow cozy drifting snowfall!
    snowPhase[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = keep(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = keep(new THREE.PointsMaterial({
    map: snowTex,
    color: 0xf0f7ff,
    size: 0.24,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.frustumCulled = false;
  scene.add(snowPoints);

  /* -------------------- 4. HDR Scene + Separable Bloom + ACES Composite -------------------- */
  let w = 800, h = 500;
  const rtOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const sceneRT = keep(new THREE.WebGLRenderTarget(w, h, rtOpts));
  const brightRT = keep(new THREE.WebGLRenderTarget(w / 2, h / 2, rtOpts));
  const blurRT_A = keep(new THREE.WebGLRenderTarget(w / 2, h / 2, rtOpts));
  const blurRT_B = keep(new THREE.WebGLRenderTarget(w / 2, h / 2, rtOpts));

  const fsScene = new THREE.Scene();
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fsQuadGeo = keep(new THREE.PlaneGeometry(2, 2));

  const brightMat = keep(new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: BRIGHT_FRAG,
    uniforms: { tInput: { value: sceneRT.texture }, uThreshold: { value: 0.82 } }
  }));
  const blurMat = keep(new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: BLUR_FRAG,
    uniforms: { tInput: { value: brightRT.texture }, uDir: { value: new THREE.Vector2(1 / 400, 0) } }
  }));
  const compMat = keep(new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: COMPOSITE_FRAG,
    uniforms: {
      tScene: { value: sceneRT.texture },
      tBloom: { value: blurRT_B.texture },
      uBloomStrength: { value: 0.48 },
      uExposure: { value: 1.24 },
      uBlurVec: { value: new THREE.Vector2(0, 0) },
      uAoStrength: { value: 0.48 },
      uTexelSize: { value: new THREE.Vector2(1 / w, 1 / h) }
    }
  }));
  const fsMesh = new THREE.Mesh(fsQuadGeo, brightMat);
  fsScene.add(fsMesh);

  let rainEnabled = true;

  function resize(width, height, dpr) {
    w = Math.max(64, Math.floor(width * dpr));
    h = Math.max(64, Math.floor(height * dpr));
    sceneRT.setSize(w, h);
    const hw = Math.max(32, Math.floor(w * 0.5));
    const hh = Math.max(32, Math.floor(h * 0.5));
    brightRT.setSize(hw, hh);
    blurRT_A.setSize(hw, hh);
    blurRT_B.setSize(hw, hh);
    reflRT.setSize(hw, hh);
    compMat.uniforms.uTexelSize.value.set(1 / w, 1 / h);
  }

  function updateEffects(dt, time, focusX) {
    // Gentle slower shimmer across glistening cold platform puddles
    reflMat.uniforms.uTime.value = time * 0.42;

    // Animate volumetric steam plumes (EOG / PC / hot Chai shop!)
    steamParticles.forEach((p) => {
      p.age = (p.age + dt * p.speed) % 1;
      const a = p.age;
      p.sp.position.set(
        p.origin.x + a * p.driftX * 3.4,
        p.origin.y + a * 3.1,
        p.origin.z + Math.sin(time * 0.8 + a * 4) * 0.25
      );
      const scale = 0.75 + a * 3.4;
      p.sp.scale.set(scale, scale, 1);
      p.mat.opacity = Math.sin(a * Math.PI) * 0.34;
    });

    mistParticles.forEach((m) => {
      m.sp.position.x = m.baseX + Math.sin(time * 0.16 + m.phase) * 3.5;
    });

    // Update slow drifting snowfall particles centered around active camera focusX
    snowPoints.visible = rainEnabled;
    if (rainEnabled) {
      const arr = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        let oy = snowOffsets[i * 3 + 1] - snowFallSpeed[i] * dt;
        if (oy < 0) oy += 14;
        snowOffsets[i * 3 + 1] = oy;

        const swayX = Math.sin(time * 0.65 + snowPhase[i]) * 0.85;
        const swayZ = Math.cos(time * 0.48 + snowPhase[i] * 1.3) * 0.55;
        const i3 = i * 3;
        arr[i3] = focusX + snowOffsets[i * 3] + swayX;
        arr[i3 + 1] = oy;
        arr[i3 + 2] = snowOffsets[i * 3 + 2] + swayZ;
      }
      snowGeo.attributes.position.needsUpdate = true;
    }
  }

  function renderFrame() {
    // 1. Planar mirror reflection pass (hide reflection plane & snow for clean mirror)
    reflPlane.visible = false;
    const prevSnowVis = snowPoints.visible;
    snowPoints.visible = false;

    const planeY = platformBounds.y;
    mirrorCam.copy(camera);
    mirrorCam.position.y = 2 * planeY - camera.position.y;
    mirrorCam.up.set(0, 1, 0);
    const lookDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const tgt = camera.position.clone().add(lookDir.multiplyScalar(20));
    tgt.y = 2 * planeY - tgt.y;
    mirrorCam.lookAt(tgt);
    mirrorCam.updateMatrixWorld();

    renderer.setRenderTarget(reflRT);
    renderer.clear();
    renderer.render(scene, mirrorCam);

    reflPlane.visible = true;
    snowPoints.visible = prevSnowVis;
    reflMat.uniforms.uCamPos.value.copy(camera.position);

    // 2. Main HDR Scene render
    renderer.setRenderTarget(sceneRT);
    renderer.clear();
    renderer.render(scene, camera);

    // 3. Bright-pass extract
    fsMesh.material = brightMat;
    brightMat.uniforms.tInput.value = sceneRT.texture;
    renderer.setRenderTarget(brightRT);
    renderer.render(fsScene, fsCam);

    // 4. Dual separable Gaussian blur passes (tight + soft wide glow)
    fsMesh.material = blurMat;
    blurMat.uniforms.tInput.value = brightRT.texture;
    blurMat.uniforms.uDir.value.set(1.6 / blurRT_A.width, 0);
    renderer.setRenderTarget(blurRT_A);
    renderer.render(fsScene, fsCam);

    blurMat.uniforms.tInput.value = blurRT_A.texture;
    blurMat.uniforms.uDir.value.set(0, 1.6 / blurRT_B.height);
    renderer.setRenderTarget(blurRT_B);
    renderer.render(fsScene, fsCam);

    blurMat.uniforms.tInput.value = blurRT_B.texture;
    blurMat.uniforms.uDir.value.set(3.4 / blurRT_A.width, 0);
    renderer.setRenderTarget(blurRT_A);
    renderer.render(fsScene, fsCam);

    blurMat.uniforms.tInput.value = blurRT_A.texture;
    blurMat.uniforms.uDir.value.set(0, 3.4 / blurRT_B.height);
    renderer.setRenderTarget(blurRT_B);
    renderer.render(fsScene, fsCam);

    // 5. Final ACES Filmic color-graded composite to screen
    fsMesh.material = compMat;
    compMat.uniforms.tScene.value = sceneRT.texture;
    compMat.uniforms.tBloom.value = blurRT_B.texture;
    renderer.setRenderTarget(null);
    renderer.render(fsScene, fsCam);
  }

  return {
    resize,
    updateEffects,
    renderFrame,
    setMotionBlur(bx, by) {
      compMat.uniforms.uBlurVec.value.set(bx, by);
    },
    setRain(on) { rainEnabled = Boolean(on); },
    isRainOn() { return rainEnabled; },
    dispose() {
      disposables.forEach((d) => { try { d.dispose(); } catch {} });
    }
  };
}
