import * as THREE from 'three';
import { OrbitControls } from '/python/scripts/vendor/OrbitControls.js';

/** Build a crisp procedural studio softbox environment map for realistic PBR metals & clearcoat */
function buildStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0f172a);
  const panel = (w, h, color, pos, rot) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    envScene.add(m);
  };
  // Overhead warm-white main softbox
  panel(12, 8, 0xffffff, [0, 7, 1], [Math.PI / 2, 0, 0]);
  // Right warm key strip
  panel(6, 5, 0xfff3d6, [7, 2.5, 4], [0, -Math.PI / 2.6, 0]);
  // Left cool sky fill strip
  panel(7, 5, 0x7dd3fc, [-7, 2.2, 3], [0, Math.PI / 2.5, 0]);
  // Rear rim highlights (violet + white edge separation)
  panel(8, 4, 0xd8b4fe, [0, 3.5, -7], [0, 0, 0]);
  // Subtle front studio bounce so labels, PCBs & internal gears stay legible
  panel(9, 4, 0xcbd5e1, [0, 0.8, 8], [0, Math.PI, 0]);
  // Soft ground bounce
  panel(14, 14, 0x334155, [0, -5, 0], [-Math.PI / 2, 0, 0]);
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt;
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
  scene.environment = envRT.texture;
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
    dispose() { dead = true; cancelAnimationFrame(rafId); ro.disconnect(); controls.dispose(); envRT.dispose(); renderer.dispose(); },
  };
}
