import * as THREE from 'three';
import { OrbitControls } from '/python/scripts/vendor/OrbitControls.js';

/** Reusable Dark-CRT Three.js Stage with 5-point lighting, OrbitControls, ResizeObserver & fallback */
export function mountEdStage(host, { camPos = [0, 1.3, 5.6], bg = null } = {}) {
  if (!host) return { scene: null, setTick() {}, resetCam() {}, dispose() {} };
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    host.innerHTML = '<div class="mono" style="padding:18px;color:#fde68a;font-size:0.75rem;">WebGL unavailable — interactive 2D simulation remains active.</div>';
    return { scene: null, setTick() {}, resetCam() {}, dispose() {} };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const w0 = host.clientWidth || 520;
  const h0 = host.clientHeight || 320;
  renderer.setSize(w0, h0, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  host.innerHTML = '';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  if (bg) scene.background = new THREE.Color(bg);
  const camera = new THREE.PerspectiveCamera(40, w0 / Math.max(1, h0), 0.1, 100);
  camera.position.set(...camPos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.1;
  controls.maxDistance = 12;

  // 5-point studio lighting for crisp PBR metals & translucent dielectrics
  scene.add(new THREE.HemisphereLight(0xfff7ed, 0x0f172a, 0.95));
  const key = new THREE.DirectionalLight(0xffffff, 1.55); key.position.set(5, 6, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0x38bdf8, 0.65); fill.position.set(-5, 3, 4); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xf97316, 0.72); rim.position.set(0, 4, -6); scene.add(rim);
  const grid = new THREE.GridHelper(10, 20, 0x334155, 0x1e293b);
  grid.position.y = -1.6;
  scene.add(grid);

  const ro = new ResizeObserver(() => {
    const w = host.clientWidth || 400;
    const h = host.clientHeight || 260;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  });
  ro.observe(host);

  let tickFn = null;
  let dead = false;
  let rafId = 0;
  let last = performance.now();
  let elapsed = 0;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const loop = (now) => {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!reduced) elapsed += dt;
    if (tickFn) tickFn(elapsed, dt, reduced);
    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  return {
    scene,
    camera,
    setTick(fn) { tickFn = fn; },
    resetCam() { camera.position.set(...camPos); controls.target.set(0, 0, 0); controls.update(); },
    dispose() {
      dead = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    },
  };
}
