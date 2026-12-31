import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { buildNightHDRI } from './night-env.js';
import { buildRailwayWorld } from './train-builder.js';
import { createAtmosphereAndPostFX } from './postfx.js';

/**
 * Mounts the high-magnification interactive night-rain Three.js Python 3 Express viewer.
 * Returns a control API with `focusCoach`, `setPreset`, `toggleRain`, and `dispose`.
 */
export function mountTrainViewer(container, { onSelectCoach, onEnterCoach, onHoverDoor, onVisitShop, onHoverShop, onVisitTicket, onHoverTicket, initialCoach = 0 } = {}) {
  const width = Math.max(container.clientWidth || 780, 320);
  const height = Math.max(container.clientHeight || 420, 260);
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    container.innerHTML = `<div class="mono" style="padding:28px; color:#fca5a5; text-align:center;">WebGL unavailable (${err?.message || 'error'}). Use the right-side coach selector to browse all 22 coaches.</div>`;
    return { focusCoach() {}, setPreset() {}, toggleRain() { return false; }, dispose() {} };
  }

  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.NoToneMapping; // Handled in ACES postFX composite shader
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  // Deep stormy night scene with cool exponential mist
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060d1b);
  scene.fog = new THREE.FogExp2(0x071122, 0.016);

  // Night HDRI environment map for wet metal & glass specular reflections
  const nightEnv = buildNightHDRI(renderer);
  scene.environment = nightEnv.texture;

  // Practical ambient + moonlight key + snow-bounce fill + cool rear rim light
  const hemi = new THREE.HemisphereLight(0x8bbbf0, 0x202a3d, 0.66);
  scene.add(hemi);
  const moonDir = new THREE.DirectionalLight(0xb8d8ff, 1.58);
  moonDir.position.set(-14, 24, 18);
  moonDir.castShadow = true;
  moonDir.shadow.mapSize.set(1024, 1024);
  scene.add(moonDir);
  const frontFill = new THREE.DirectionalLight(0x93c5fd, 0.8);
  frontFill.position.set(-8, 6, 20);
  scene.add(frontFill);
  const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.05);
  rimLight.position.set(18, 14, -20);
  scene.add(rimLight);

  // High-magnification telephoto perspective camera
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.25, 220);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minPolarAngle = Math.PI * 0.22;
  controls.minDistance = 5.5;
  controls.maxDistance = 36;

  // Build world: WAP-7 + 21 authentic LHB coaches + tracks + OHE + wet platform
  const world = buildRailwayWorld(scene);
  const postFX = createAtmosphereAndPostFX(renderer, scene, camera, {
    platformBounds: world.platformBounds,
    steamEmitters: world.steamEmitters
  });
  postFX.resize(width, height, dpr);

  // Camera presets (high-magnification framing!)
  let preset = 'hero'; // 'hero' | 'side' | 'loco'
  let activeCoachIdx = initialCoach;
  const targetGoal = new THREE.Vector3();
  const camGoal = new THREE.Vector3();
  let autoGlide = true;
  let wheelSpinVel = 0;

  function computeGoal(idx) {
    const info = world.coachPositions[idx] || world.coachPositions[0];
    const x = info.x;
    if (preset === 'side') {
      targetGoal.set(x, 2.25, 0);
      camGoal.set(x, 2.65, 10.6);
    } else if (preset === 'loco') {
      const lx = world.coachPositions[0].x - 1.2;
      targetGoal.set(lx, 2.15, 0);
      camGoal.set(lx - 6.8, 2.25, 7.6);
    } else {
      // Hero 3/4 cinematic low-angle high-magnification shot
      targetGoal.set(x + (idx === 0 ? 1.6 : 0), 2.15, 0);
      camGoal.set(x - (idx === 0 ? 8.2 : 5.6), 2.55, 10.2);
    }
  }

  computeGoal(activeCoachIdx);
  controls.target.copy(targetGoal);
  camera.position.copy(camGoal);
  controls.update();

  // Pause auto-glide when the user manually grabs OrbitControls
  controls.addEventListener('start', () => { autoGlide = false; });

  // Direct 3D raycast hover & click (doors slide open on hover & zoom you straight inside!)
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0, downY = 0;
  let hoveredDoorEntry = null;
  let hoveredShop = false;
  let hoveredTicket = false;
  let enteringDoor = null; // { coachIdx, timer }

  function updatePointer(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
  }

  renderer.domElement.addEventListener('pointermove', (e) => {
    if (enteringDoor) return;
    updatePointer(e);
    const doorHits = raycaster.intersectObjects(world.doorMeshes, false);
    const nextEntry = doorHits.length ? (doorHits[0].object.userData.doorEntry || null) : null;
    if (nextEntry !== hoveredDoorEntry) {
      hoveredDoorEntry = nextEntry;
      renderer.domElement.style.cursor = nextEntry ? 'pointer' : 'grab';
      onHoverDoor?.(nextEntry ? nextEntry.coachIdx : null);
    }
    if (!nextEntry && world.shopMeshes?.length) {
      const shopHits = raycaster.intersectObjects(world.shopMeshes, false);
      const isShop = shopHits.length > 0;
      if (isShop !== hoveredShop) {
        hoveredShop = isShop;
        renderer.domElement.style.cursor = isShop ? 'pointer' : 'grab';
        onHoverShop?.(isShop);
      }
    } else if (hoveredShop) {
      hoveredShop = false;
      onHoverShop?.(false);
    }
    if (!nextEntry && !hoveredShop && world.ticketMeshes?.length) {
      const tktHits = raycaster.intersectObjects(world.ticketMeshes, false);
      const isTkt = tktHits.length > 0;
      if (isTkt !== hoveredTicket) {
        hoveredTicket = isTkt;
        renderer.domElement.style.cursor = isTkt ? 'pointer' : 'grab';
        onHoverTicket?.(isTkt);
      }
    } else if (hoveredTicket) {
      hoveredTicket = false;
      onHoverTicket?.(false);
    }
  });

  renderer.domElement.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (enteringDoor || Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    updatePointer(e);

    // 1. Priority check: clicking a compartment door zooms camera inside & enters the episode!
    const doorHits = raycaster.intersectObjects(world.doorMeshes, false);
    if (doorHits.length) {
      const hitObj = doorHits[0].object;
      const entry = hitObj.userData.doorEntry;
      const idx = hitObj.userData.coachIndex;
      if (typeof idx === 'number') {
        onSelectCoach?.(idx);
        const wp = new THREE.Vector3();
        hitObj.getWorldPosition(wp);
        const sideSign = entry ? entry.sideSign : 1;
        targetGoal.set(wp.x, wp.y, wp.z - sideSign * 0.8);
        camGoal.set(wp.x, wp.y + 0.08, wp.z + sideSign * 1.15);
        autoGlide = true;
        hoveredDoorEntry = entry || hoveredDoorEntry;
        enteringDoor = { coachIdx: idx, timer: 0 };
        renderer.domElement.style.cursor = 'progress';
        return;
      }
    }

    // 2. Clicking any CHAI & PY BOOKS station shop glides right up to the counter!
    if (world.shopMeshes?.length) {
      const shopHits = raycaster.intersectObjects(world.shopMeshes, false);
      if (shopHits.length) {
        const sx = shopHits[0].object.userData.shopX ?? -12.5;
        focusShop(sx);
        onVisitShop?.(sx);
        return;
      }
    }

    // 3. Clicking the Ticket Counter glides right up to the UTS/PRS booking window!
    if (world.ticketMeshes?.length) {
      const tktHits = raycaster.intersectObjects(world.ticketMeshes, false);
      if (tktHits.length) {
        const tx = tktHits[0].object.userData.ticketX ?? -21.2;
        focusShop(tx);
        onVisitTicket?.(tx);
        return;
      }
    }

    // 4. Otherwise clicking a coach body or overhead label glides to inspect it
    const hits = raycaster.intersectObjects(world.coachMeshes, false);
    if (hits.length) {
      const idx = hits[0].object.userData.coachIndex;
      if (typeof idx === 'number') {
        focusCoach(idx);
        onSelectCoach?.(idx);
      }
    }
  });

  // Resize observer keeps viewport crisp across window changes
  const ro = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const w = Math.max(entry.contentRect.width, 100);
      const h = Math.max(entry.contentRect.height, 100);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.75);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      postFX.resize(w, h, nextDpr);
    }
  });
  ro.observe(container);

  function focusShop(sx = -12.5) {
    targetGoal.set(sx, 2.55, -5.2);
    camGoal.set(sx + 0.6, 2.95, 1.45);
    autoGlide = true;
  }

  function focusCoach(idx) {
    const prevX = world.coachPositions[activeCoachIdx]?.x ?? 0;
    activeCoachIdx = Math.max(0, Math.min(world.coachPositions.length - 1, idx));
    const nextX = world.coachPositions[activeCoachIdx]?.x ?? 0;
    wheelSpinVel = Math.sign(nextX - prevX || 1) * 5.2;
    computeGoal(activeCoachIdx);
    autoGlide = true;
  }

  function setPreset(next) {
    preset = next;
    computeGoal(activeCoachIdx);
    autoGlide = true;
  }

  function toggleRain() {
    const next = !postFX.isRainOn();
    postFX.setRain(next);
    return next;
  }

  // Animation loop with pantograph arc sparks, damped focus glide, spinning bogies & rain
  const clock = new THREE.Clock();
  let rafId = null;
  let disposed = false;
  let elapsed = 0;

  const sparkOrb = scene.getObjectByName('sparkOrb');

  function animate() {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    if (autoGlide) {
      const k = 1 - Math.exp(-dt * 4.2);
      controls.target.lerp(targetGoal, k);
      camera.position.lerp(camGoal, k);
      if (camera.position.distanceTo(camGoal) < 0.08 && controls.target.distanceTo(targetGoal) < 0.08) {
        autoGlide = false;
      }
    }
    controls.update();

    // Subtle wheel rotation decay whenever shifting coaches
    if (Math.abs(wheelSpinVel) > 0.04) {
      world.wheelSets.forEach((ws) => { ws.rotation.z -= wheelSpinVel * dt; });
      wheelSpinVel *= Math.exp(-dt * 2.4);
    }

    // Occasional electric blue spark flash on WAP-7 pantograph contact wire
    if (world.pantographSpark) {
      const flash = Math.sin(elapsed * 23.0) * Math.sin(elapsed * 7.3) > 0.94;
      world.pantographSpark.intensity = flash ? 18 : 0;
      if (sparkOrb) sparkOrb.material.opacity = flash ? 0.95 : 0.0;
    }

    // Subtle red tail-lamp pulse on SLR rear coach
    if (world.tailLampLight) {
      world.tailLampLight.intensity = 7 + Math.sin(elapsed * 4.2) * 2.2;
    }

    // Animate sliding plug doors (hover / click slides door open revealing warm golden portal!)
    if (world.doorAnimEntries) {
      world.doorAnimEntries.forEach((entry) => {
        const wantOpen = entry === hoveredDoorEntry || (enteringDoor && entry.coachIdx === enteringDoor.coachIdx);
        const goal = wantOpen ? 1 : 0;
        entry.openAmount += (goal - entry.openAmount) * (1 - Math.exp(-dt * 9.5));
        entry.group.position.x = entry.closedX + entry.openSlideX * entry.openAmount;
        entry.group.position.z = entry.closedZ + entry.sideSign * 0.08 * entry.openAmount;
      });
    }

    // Complete doorway entry transition into compartment's interactive episode slide
    if (enteringDoor) {
      enteringDoor.timer += dt;
      if (enteringDoor.timer >= 0.58) {
        const dest = enteringDoor.coachIdx;
        enteringDoor = null;
        onEnterCoach?.(dest);
        return;
      }
    }

    postFX.updateEffects(dt, elapsed, controls.target.x);
    postFX.renderFrame();
  }
  animate();

  return {
    focusCoach,
    focusShop,
    setPreset,
    toggleRain,
    dispose() {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      postFX.dispose();
      world.dispose();
      nightEnv.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
  };
}
