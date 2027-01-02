import * as THREE from 'three';
import { OrbitControls } from '/python/scripts/vendor/OrbitControls.js';

/** Build a crisp procedural studio softbox environment map for realistic PBR metals & clearcoat */
function buildStudioEnv(renderer) {
  try {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.32, '#dbeafe');
    g.addColorStop(0.58, '#475569');
    g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#fff7ed'; ctx.fillRect(18, 10, 92, 22); ctx.fillRect(142, 14, 86, 20);
    ctx.fillStyle = '#bae6fd'; ctx.fillRect(12, 42, 44, 24);
    ctx.fillStyle = '#e9d5ff'; ctx.fillRect(198, 42, 44, 24);
    const envTex = new THREE.CanvasTexture(c);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromEquirectangular(envTex);
    envTex.dispose();
    pmrem.dispose();
    return rt;
  } catch {
    return null;
  }
}

export function mountActStage(host, { camPos = [0, 1.3, 5.4] } = {}) {
  if (!host) return { scene: null, setTick() {}, dispose() {} };
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    host.innerHTML = '<div class="mono" style="padding:18px;color:#e9d5ff;font-size:0.75rem;">WebGL unavailable — interactive controls remain active.</div>';
    return { scene: null, setTick() {}, dispose() {} };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const w0 = host.clientWidth || 500, h0 = host.clientHeight || 300;
  renderer.setSize(w0, h0, false);
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;';
  host.innerHTML = ''; host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const envRT = buildStudioEnv(renderer);
  if (envRT) scene.environment = envRT.texture;
  const camera = new THREE.PerspectiveCamera(40, w0 / Math.max(1, h0), 0.1, 100);
  camera.position.set(...camPos);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 2.1; controls.maxDistance = 12;

  // Balanced 6-point studio lighting rig for metals, brass gears & translucent plastics
  scene.add(new THREE.HemisphereLight(0xf8fafc, 0x334155, 1.35));
  const key = new THREE.DirectionalLight(0xfff7ed, 2.2);
  key.position.set(5, 7, 6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbae6fd, 1.25);
  fill.position.set(-6, 3.5, 4); scene.add(fill);
  const front = new THREE.DirectionalLight(0xe2e8f0, 0.95);
  front.position.set(0, 1.8, 7); scene.add(front);
  const rim = new THREE.DirectionalLight(0xd8b4fe, 1.25);
  rim.position.set(-1, 5, -7); scene.add(rim);
  const bounce = new THREE.DirectionalLight(0x94a3b8, 0.55);
  bounce.position.set(2, -4, 3); scene.add(bounce);
  const grid = new THREE.GridHelper(10, 20, 0x6d28d9, 0x1e293b); grid.position.y = -1.6; scene.add(grid);

  const ro = new ResizeObserver(() => {
    const w = host.clientWidth || 400, h = host.clientHeight || 260;
    camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  });
  ro.observe(host);

  let tickFn = null, dead = false, rafId = 0, last = performance.now(), elapsed = 0;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const loop = (now) => {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!reduced) elapsed += dt;
    if (tickFn) tickFn(elapsed, dt, reduced);
    controls.update(); renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);
  return {
    scene,
    setTick(fn) { tickFn = fn; },
    dispose() { dead = true; cancelAnimationFrame(rafId); ro.disconnect(); controls.dispose(); envRT?.dispose(); renderer.dispose(); },
  };
}
