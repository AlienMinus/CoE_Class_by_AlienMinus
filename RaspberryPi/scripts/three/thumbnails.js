import * as THREE from 'three';
import { BOARDS_CATALOG } from './boards.catalog.js';
import { buildBoard3D } from './board-builder.js';

/**
 * Generates crisp offscreen 3D PNG renders for every board in BOARDS_CATALOG
 * using ONE temporary WebGLRenderer so we never hit browser WebGL context limits.
 */
const thumbCache = new Map();
let pendingPromise = null;

function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x101815);

  const geo = new THREE.PlaneGeometry(18, 10);
  const top = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
  top.position.set(0, 10, 0);
  top.rotation.x = Math.PI / 2;
  envScene.add(top);

  const side = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffe4b5 }));
  side.position.set(12, 4, 6);
  side.lookAt(0, 0, 0);
  envScene.add(side);

  const cool = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x67e8f9 }));
  cool.position.set(-12, 5, -6);
  cool.lookAt(0, 0, 0);
  envScene.add(cool);

  const tex = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
  return tex;
}

export function getCachedThumb(id) {
  return thumbCache.get(id) || null;
}

export async function renderBoardThumbnails(ids, onThumb) {
  // Immediately emit any cached renders
  const missing = [];
  ids.forEach((id) => {
    if (thumbCache.has(id)) {
      onThumb?.(id, thumbCache.get(id));
    } else if (BOARDS_CATALOG[id]) {
      missing.push(id);
    }
  });

  if (!missing.length) return thumbCache;

  if (pendingPromise) {
    await pendingPromise;
    missing.forEach((id) => {
      if (thumbCache.has(id)) onThumb?.(id, thumbCache.get(id));
    });
    return thumbCache;
  }

  pendingPromise = (async () => {
    const W = 280;
    const H = 190;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(W, H, false);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.environment = createStudioEnvironment(renderer);

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x101c18, 0.95);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.3);
    key.position.set(6, 12, 8);
    scene.add(key);

    const rim = new THREE.PointLight(0xe31c58, 28, 22, 1.4);
    rim.position.set(-6, 4.2, -5.5);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(0xfbbf24, 0.55);
    fill.position.set(-8, 3, 6);
    scene.add(fill);

    const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 80);

    for (const id of missing) {
      const spec = BOARDS_CATALOG[id];
      const board = buildBoard3D(spec);
      scene.add(board);

      // Fit camera distance dynamically so tiny Pico & wide Keyboard PC both frame nicely
      const box = new THREE.Box3().setFromObject(board);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const maxDim = Math.max(size.x * 0.72, size.z * 1.15, size.y * 1.8);
      const dist = maxDim * 1.45 + 1.8;

      // Show rear ports slightly on classic boards, sleek front 3/4 on keyboards
      if (spec.form === 'keyboard') {
        camera.position.set(center.x + dist * 0.42, center.y + dist * 0.62, center.z + dist * 0.78);
      } else {
        camera.position.set(center.x + dist * 0.48, center.y + dist * 0.72, center.z + dist * 0.68);
      }
      camera.lookAt(center);

      renderer.render(scene, camera);
      const dataUrl = renderer.domElement.toDataURL('image/png');
      thumbCache.set(id, dataUrl);
      onThumb?.(id, dataUrl);

      scene.remove(board);
      // Yield briefly to keep UI responsive while capturing
      await new Promise((r) => setTimeout(r, 0));
    }

    if (scene.environment) scene.environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss?.();
    pendingPromise = null;
  })();

  await pendingPromise;
  return thumbCache;
}
