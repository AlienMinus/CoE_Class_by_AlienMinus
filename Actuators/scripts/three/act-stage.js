import * as THREE from 'three';
import { OrbitControls } from '/python/scripts/vendor/OrbitControls.js';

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
  const w0 = host.clientWidth || 500, h0 = host.clientHeight || 300;
  renderer.setSize(w0, h0, false);
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;';
  host.innerHTML = ''; host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, w0 / Math.max(1, h0), 0.1, 100);
  camera.position.set(...camPos);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 2.1; controls.maxDistance = 12;

  scene.add(new THREE.HemisphereLight(0xf5f3ff, 0x0f172a, 0.95));
  const key = new THREE.DirectionalLight(0xffffff, 1.55); key.position.set(5, 6, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0x38bdf8, 0.7); fill.position.set(-5, 3, 4); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xa855f7, 0.75); rim.position.set(0, 4, -6); scene.add(rim);
  const grid = new THREE.GridHelper(10, 20, 0x4c1d95, 0x1e293b); grid.position.y = -1.6; scene.add(grid);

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
    dispose() { dead = true; cancelAnimationFrame(rafId); ro.disconnect(); controls.dispose(); renderer.dispose(); },
  };
}
