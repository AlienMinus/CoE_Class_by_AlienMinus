import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { buildNightHDRI } from './night-env.js';
import { buildRailwayWorld } from './train-builder.js?v=11';
import { TRAIN_SPEC } from './coaches.data.js';
import { createTrainAudio } from './train-audio.js?v=1';
import { getTunnelZone } from './tunnels.js?v=1';
import { createAtmosphereAndPostFX } from './postfx.js?v=2';

/**
 * Mounts the high-magnification interactive night-rain Three.js Python 3 Express viewer.
 * Returns a control API with `focusCoach`, `setPreset`, `toggleRain`, and `dispose`.
 */
export function mountTrainViewer(container, { onSelectCoach, onEnterCoach, onHoverDoor, onVisitShop, onHoverShop, onVisitTicket, onHoverTicket, onTrainStatus, initialCoach = 0 } = {}) {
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

  // Deep stormy night scene with atmospheric horizon mist
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050d1e);
  scene.fog = new THREE.FogExp2(0x0b1a30, 0.0115);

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

  // High-magnification telephoto perspective camera (extended far plane for atmospheric sky dome!)
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.25, 620);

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

  // Train departure + WAP-7 notch controller + 2nd-order spring-damper suspension physics!
  let notch = 0; // -2: B2 Emerg, -1: B1 Service, 0: Neutral, 1..8: Power Notches (up to 130 km/h!)
  let departing = false;
  let trainX = 0;
  let trainSpeed = 0;
  const maxNotchSpeed = 36.1; // 130 km/h superfast express scale!
  const notchSpeedMap = [0, 4.4, 8.9, 13.5, 18.5, 22.8, 27.2, 31.6, maxNotchSpeed];
  const steamBaseX = world.steamEmitters.map((v) => v.x);
  const audio = createTrainAudio();
  let soundUserMuted = false;
  let lastStatusEmit = 0;
  let currentZone = 'open';
  const fogOpenCol = new THREE.Color(0x0b1a30);
  const fogMtCol = new THREE.Color(0x060b14);
  const fogUwCol = new THREE.Color(0x04243d);
  // Coupled secondary air-spring mass-spring-damper states
  let susY = 0, susVy = 0;
  let susPitch = 0, susVp = 0;
  let susRoll = 0, susVr = 0;
  let lastJointIdx = 0;
  const rightCamVec = new THREE.Vector3();

  function emitTrainStatus(force = false) {
    if (!onTrainStatus) return;
    if (!force && elapsed - lastStatusEmit < 0.14) return;
    lastStatusEmit = elapsed;
    onTrainStatus({
      notch,
      departing,
      speedKmh: Math.round(trainSpeed * 3.6),
      distanceM: Math.round(Math.abs(trainX)),
      atStation: Math.abs(trainX) < 0.5 && trainSpeed < 0.2,
      zone: currentZone,
      soundOn: audio.isEnabled(),
    });
  }

  function computeGoal(idx) {
    const info = world.coachPositions[idx] || world.coachPositions[0];
    const x = info.x + trainX;
    if (preset === 'side') {
      targetGoal.set(x, 2.25, 0);
      camGoal.set(x, 2.65, 10.6);
    } else if (preset === 'loco') {
      const lx = world.coachPositions[0].x + trainX - 1.2;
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

    // 1.5 Clicking the real 3D "Python Programming Notes" book at the shop zooms in & flips pages!
    if (world.shopBookMeshes?.length && world.shopBookCtrl) {
      const bookHits = raycaster.intersectObjects(world.shopBookMeshes, false);
      if (bookHits.length) {
        world.shopBookCtrl.flipNext();
        const wp = new THREE.Vector3();
        world.shopBookCtrl.bookWrap.getWorldPosition(wp);
        targetGoal.set(wp.x, wp.y + 0.44, wp.z);
        camGoal.set(wp.x + 0.06, wp.y + 0.92, wp.z + 1.85);
        autoGlide = true;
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

  function toggleSound() {
    const on = audio.toggle();
    soundUserMuted = !on;
    emitTrainStatus(true);
    return on;
  }

  function setNotch(nextNotch) {
    const n = Math.max(-2, Math.min(8, Math.round(nextNotch)));
    const wasIdle = notch <= 0 && trainSpeed < 0.2;
    notch = n;
    departing = n > 0;
    if (departing) {
      hoveredDoorEntry = null;
      if (!soundUserMuted && !audio.isEnabled()) audio.setEnabled(true);
      if (wasIdle) audio.playHorn(1.35);
    }
    emitTrainStatus(true);
    return notch;
  }

  function toggleDepart() {
    if (notch <= 0) {
      setNotch(4); // Jump straight to crisp Notch 4 (~67 km/h)!
      computeGoal(activeCoachIdx);
    } else {
      setNotch(-1); // Smooth B1 service braking
    }
    return departing;
  }

  function returnToStation() {
    notch = 0;
    departing = false;
    trainSpeed = 0;
    susY = 0; susVy = 0; susPitch = 0; susVp = 0; susRoll = 0; susVr = 0;
    lastJointIdx = 0;
    const dx = -trainX;
    trainX = 0;
    currentZone = 'open';
    world.rakeGroup.position.x = 0;
    world.rakeGroup.position.y = 0;
    world.rakeGroup.rotation.x = 0;
    world.rakeGroup.rotation.z = 0;
    for (let i = 0; i < world.steamEmitters.length; i++) {
      world.steamEmitters[i].x = steamBaseX[i];
    }
    controls.target.x += dx;
    camera.position.x += dx;
    postFX.setMotionBlur(0, 0);
    computeGoal(activeCoachIdx);
    autoGlide = true;
    emitTrainStatus(true);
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

    // WAP-7 Notch Throttle Physics + Real 2nd-Order Spring-Damper Suspension!
    const targetSpeed = notch > 0 ? notchSpeedMap[notch] : 0;
    const prevSpeed = trainSpeed;
    let rate;
    if (notch === -2) rate = 9.5;      // B2 Emergency Air Brake!
    else if (notch === -1) rate = 4.5; // B1 Service Brake
    else if (notch === 0) rate = 0.75; // N Coasting rolling friction
    else rate = trainSpeed < targetSpeed ? (1.6 + notch * 0.34) : 2.1;

    if (Math.abs(trainSpeed - targetSpeed) > 0.01) {
      const step = Math.sign(targetSpeed - trainSpeed) * rate * dt;
      trainSpeed = Math.abs(step) >= Math.abs(targetSpeed - trainSpeed) ? targetSpeed : trainSpeed + step;
    } else {
      trainSpeed = targetSpeed;
    }
    const accel = dt > 0.0001 ? (trainSpeed - prevSpeed) / dt : 0;
    const speedNorm = Math.min(1.6, trainSpeed / 18.5);

    if (trainSpeed > 0.001) {
      const dx = -trainSpeed * dt; // WAP-7 nose faces -X!
      trainX += dx;
      world.rakeGroup.position.x = trainX;
      // Accurate rolling wheel spin synced to exact track velocity without slipping
      const dRot = (trainSpeed * dt) / TRAIN_SPEC.bogieWheelR;
      for (let i = 0; i < world.wheelSets.length; i++) {
        world.wheelSets[i].rotation.z += dRot;
      }
      // Trigger realistic vertical impulse kick at every 12m rail joint!
      const jIdx = Math.floor(Math.abs(trainX) / 12.0);
      if (jIdx !== lastJointIdx) {
        lastJointIdx = jIdx;
        susVy -= 0.14 * Math.min(1.4, speedNorm);
        susVr += ((jIdx % 2 === 0 ? 1 : -1) * 0.035) * Math.min(1.4, speedNorm);
      }

      // Keep steam emitters anchored to moving pantry/EOG stacks
      for (let i = 0; i < world.steamEmitters.length; i++) {
        world.steamEmitters[i].x = steamBaseX[i] + trainX;
      }
      // Ride alongside the train seamlessly (free 360° orbit still works!)
      controls.target.x += dx;
      camera.position.x += dx;
      targetGoal.x += dx;
      camGoal.x += dx;
      emitTrainStatus(false);
    }

    // Integrate coupled LHB Secondary Air-Spring Suspension (bounce Y, squat/dive Pitch, cross-level Roll)
    const railWaveY = trainSpeed > 0.2 ? Math.sin(trainX * 0.29) * 0.014 * speedNorm : 0;
    const railWaveR = trainSpeed > 0.2 ? (Math.sin(trainX * 0.17) + 0.5 * Math.cos(trainX * 0.41)) * 0.006 * speedNorm : 0;
    const targetPitch = Math.max(-0.018, Math.min(0.018, -accel * 0.0022)); // nose rises on accel, dives on brake!
    susVy += (82.0 * (railWaveY - susY) - 7.4 * susVy) * dt;
    susY += susVy * dt;
    susVp += (54.0 * (targetPitch - susPitch) - 6.2 * susVp) * dt;
    susPitch += susVp * dt;
    susVr += (46.0 * (railWaveR - susRoll) - 5.2 * susVr) * dt;
    susRoll += susVr * dt;
    world.rakeGroup.position.y = susY;
    world.rakeGroup.rotation.z = susPitch;
    world.rakeGroup.rotation.x = susRoll;

    // Velocity-scaled directional Motion Blur aligned to camera horizontal axis!
    rightCamVec.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const motionMag = trainSpeed > 2.0 ? Math.min(0.022, Math.pow(trainSpeed / maxNotchSpeed, 1.45) * 0.019) : 0.0;
    const tunnelBoost = currentZone === 'open' ? 1.0 : 1.32;
    postFX.setMotionBlur(rightCamVec.x * motionMag * tunnelBoost, 0.0);

    // Track tunnel zone (Mountain Pass / Aqua Strait Underwater) + acoustic fog tint
    const locoX = world.coachPositions[0].x + trainX;
    currentZone = getTunnelZone(locoX);
    const targetFog = currentZone === 'underwater' ? fogUwCol : currentZone === 'mountain' ? fogMtCol : fogOpenCol;
    scene.fog.color.lerp(targetFog, 1 - Math.exp(-dt * 3.5));

    // Update synthesized Web Audio engine (clickety-clack, IGBT motor, horn & tunnel reverb)
    audio.update(dt, { speed: trainSpeed, cruiseSpeed: 18.5, departing, zone: currentZone });

    // Animate underwater tunnel waves & swimming 3D fish
    world.tunnels?.update(elapsed);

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
        const wantOpen = !departing && (entry === hoveredDoorEntry || (enteringDoor && entry.coachIdx === enteringDoor.coachIdx));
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

    // Animate seated working employees inside the Ticket Counter & Chai Shops!
    if (world.workers?.length) {
      world.workers.forEach((w) => {
        const t = elapsed + w.phase;
        // Gentle breathing torso sway
        w.upper.rotation.x = Math.sin(t * 1.4) * 0.04;
        if (w.role === 'clerk') {
          // Typing smoothly on keyboard + glancing between monitor & passenger window
          w.armL.rotation.x = 0.25 + Math.sin(t * 11.0) * 0.09;
          w.armR.rotation.x = 0.25 + Math.cos(t * 12.5) * 0.09;
          w.headGrp.rotation.y = Math.sin(t * 0.7) * 0.28;
          w.headGrp.rotation.x = 0.06 + Math.sin(t * 1.4) * 0.04;
        } else {
          // Shopkeeper stirring chai & serving books out the window!
          w.armR.rotation.x = 0.20 + Math.sin(t * 3.8) * 0.24;
          w.armR.rotation.y = Math.cos(t * 3.8) * 0.16;
          w.armL.rotation.x = 0.12 + Math.sin(t * 1.8) * 0.10;
          w.headGrp.rotation.y = Math.sin(t * 0.9) * 0.24;
        }
      });
    }

    // Animate platform people (waiting passengers breathe/look around; walkers stroll smoothly!)
    if (world.walkers?.length) {
      world.walkers.forEach((p) => {
        const t = elapsed + p.phase;
        if (p.walking) {
          p.x += p.dir * p.speed * dt;
          if (p.x > p.maxX) { p.x = p.maxX; p.dir = -1; p.group.rotation.y = -Math.PI / 2; }
          else if (p.x < p.minX) { p.x = p.minX; p.dir = 1; p.group.rotation.y = Math.PI / 2; }
          p.group.position.x = p.x;
          const swing = Math.sin(t * 6.5) * 0.42;
          p.legL.rotation.x = swing;
          p.legR.rotation.x = -swing;
          p.armL.rotation.x = -swing * 0.65;
          p.armR.rotation.x = swing * 0.65;
        } else {
          p.head.rotation.y = Math.sin(t * 0.8) * 0.25;
          p.armR.rotation.x = Math.sin(t * 1.4) * 0.08;
        }
      });
    }

    // Animate flipping real PDF pages on the 3D shop book
    world.shopBookCtrl?.update(dt);

    // Subtle head movement for real 3D seated passengers visible inside coach windows & Vistadome
    if (world.coachPassengers?.length) {
      for (let i = 0; i < world.coachPassengers.length; i++) {
        const cp = world.coachPassengers[i];
        cp.headGrp.rotation.y = Math.sin(elapsed * 0.9 + cp.phase) * 0.22;
      }
    }

    // Stream 3x3 Perlin terrain chunks & drive wind shader + volumetric clouds + sky dome!
    world.openWorld?.update(controls.target.x, controls.target.z, elapsed, camera.position);

    postFX.updateEffects(dt, elapsed, controls.target.x);
    postFX.renderFrame();
  }
  animate();

  return {
    focusCoach,
    focusShop,
    setPreset,
    toggleRain,
    toggleSound,
    toggleDepart,
    setNotch,
    returnToStation,
    getTrainState: () => ({ notch, departing, trainX, speedKmh: Math.round(trainSpeed * 3.6), zone: currentZone }),
    dispose() {
      disposed = true;
      audio.dispose();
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
