import * as THREE from 'three';
import { OrbitControls } from '/python/scripts/vendor/OrbitControls.js';
import { makeStudioEnv } from './textures.js';

/**
 * Reusable studio Three.js viewer for every Sensors module slide.
 * Handles lighting, OrbitControls, ResizeObserver, clickable pinout hotspots, and clean disposal.
 */
export function mountSensorStage(container, { onPinSelect, camPos = [0, 2.3, 6.2], target = [0, 0.25, 0], bgHex = 0x071222 } = {}) {
  const w = Math.max(container.clientWidth || 640, 260);
  const h = Math.max(container.clientHeight || 340, 220);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    container.innerHTML = `<div class="mono" style="padding:24px;color:#fde047;text-align:center;">WebGL unavailable (${err?.message || 'error'}).</div>`;
    return { scene: null, hotspots: [], setTick() {}, setPinHighlight() {}, dispose() {} };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);
  renderer.domElement.style.touchAction = 'none';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bgHex);
  const envRT = makeStudioEnv(renderer);
  scene.environment = envRT.texture;

  const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60);
  camera.position.set(camPos[0], camPos[1], camPos[2]);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.6;
  controls.maxDistance = 14;
  controls.maxPolarAngle = Math.PI * 0.56;
  controls.target.set(target[0], target[1], target[2]);
  controls.update();

  // Macro product-photography 5-point lighting (front + rear readability on 360° orbit!)
  scene.add(new THREE.HemisphereLight(0xfffbeb, 0x1e293b, 1.15));
  const key = new THREE.DirectionalLight(0xfff7ed, 2.35);
  key.position.set(5, 8, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x38bdf8, 1.35);
  rim.position.set(-6, 5, -6);
  scene.add(rim);

  const rearFill = new THREE.DirectionalLight(0xfef3c7, 1.25);
  rearFill.position.set(4, 3, -7);
  scene.add(rearFill);

  const underBounce = new THREE.DirectionalLight(0xbae6fd, 0.55);
  underBounce.position.set(0, -5, 4);
  scene.add(underBounce);

  const grid = new THREE.GridHelper(16, 16, 0x1e3a5f, 0x0f1d30);
  grid.position.y = -1.32;
  scene.add(grid);

  const hotspots = [];
  let activePinName = null;
  let tickFn = () => {};
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0, downY = 0;

  const setPtr = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
  };

  const onDown = (e) => { downX = e.clientX; downY = e.clientY; };
  const onMove = (e) => {
    if (!hotspots.length) return;
    setPtr(e);
    renderer.domElement.style.cursor = raycaster.intersectObjects(hotspots, false).length ? 'pointer' : 'grab';
  };
  const onUp = (e) => {
    if (!hotspots.length || Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    setPtr(e);
    const hits = raycaster.intersectObjects(hotspots, false);
    if (hits.length) {
      const p = hits[0].object.userData.pin;
      activePinName = p?.n || null;
      onPinSelect?.(p);
    }
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerup', onUp);

  const onResize = () => {
    const nw = Math.max(container.clientWidth || 320, 200);
    const nh = Math.max(container.clientHeight || 220, 180);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(container);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = new THREE.Clock();
  let rafId = 0;
  let disposed = false;

  const animate = () => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    tickFn(t, dt, reduced);
    hotspots.forEach((dot) => {
      const isAct = dot.userData.pin?.n === activePinName;
      const s = isAct ? 1.45 + Math.sin(t * 7) * 0.14 : 1.0;
      dot.scale.setScalar(s);
    });
    controls.update();
    renderer.render(scene, camera);
  };
  animate();

  return {
    scene,
    camera,
    controls,
    hotspots,
    setTick: (fn) => { tickFn = fn; },
    setPinHighlight: (name) => { activePinName = name; },
    resetCam: () => {
      camera.position.set(camPos[0], camPos[1], camPos[2]);
      controls.target.set(target[0], target[1], target[2]);
      controls.update();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      envRT.dispose();
      renderer.dispose();
      container.innerHTML = '';
    }
  };
}
