import * as THREE from 'three';
import { OrbitControls } from '/python/scripts/vendor/OrbitControls.js';
import { makeStudioEnv } from './textures.js';

export function mountPeStage(container, { camPos = [0, 1.8, 6.2], target = [0, 0.1, 0], bgHex = 0x071222 } = {}) {
  const w = Math.max(container.clientWidth || 560, 220);
  const h = Math.max(container.clientHeight || 300, 180);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    container.innerHTML = `<div class="mono" style="padding:20px;color:#fde047;text-align:center;">WebGL unavailable (${err?.message || 'error'}). Controls remain active.</div>`;
    return { scene: null, setTick() {}, resetCam() {}, dispose() {} };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);
  renderer.domElement.style.touchAction = 'none';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bgHex);
  const envRT = makeStudioEnv(renderer);
  scene.environment = envRT.texture;

  const camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 60);
  camera.position.set(camPos[0], camPos[1], camPos[2]);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.4;
  controls.maxDistance = 14;
  controls.target.set(target[0], target[1], target[2]);
  controls.update();

  scene.add(new THREE.HemisphereLight(0xfffbeb, 0x1e293b, 1.2));
  const key = new THREE.DirectionalLight(0xfff7ed, 2.3);
  key.position.set(5, 8, 7); key.castShadow = true; scene.add(key);
  const rim = new THREE.DirectionalLight(0xef4444, 1.35);
  rim.position.set(-6, 4, -5); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xbae6fd, 1.3);
  fill.position.set(-3, 2, 6); scene.add(fill);

  const grid = new THREE.GridHelper(16, 16, 0x334155, 0x0f1d30);
  grid.position.y = -1.45;
  scene.add(grid);

  const ro = new ResizeObserver(() => {
    const nw = Math.max(container.clientWidth || 260, 200);
    const nh = Math.max(container.clientHeight || 200, 160);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });
  ro.observe(container);

  let tickFn = () => {};
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const clock = new THREE.Clock();
  let rafId = 0;
  let disposed = false;

  const animate = () => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    tickFn(clock.elapsedTime, dt, reduced);
    controls.update();
    renderer.render(scene, camera);
  };
  animate();

  return {
    scene, camera, controls,
    setTick: (fn) => { tickFn = fn; },
    resetCam: () => {
      camera.position.set(camPos[0], camPos[1], camPos[2]);
      controls.target.set(target[0], target[1], target[2]);
      controls.update();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      envRT.dispose();
      renderer.dispose();
    },
  };
}
