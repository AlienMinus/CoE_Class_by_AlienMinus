import * as THREE from 'three';
import { COACHES, TRAIN_SPEC } from './coaches.data.js';
import { buildOpenWorld } from './open-world.js?v=7';
import { buildTunnels } from './tunnels.js?v=1';
import {
  buildBallastTextures,
  buildPlatformTextures,
  buildCoachSideTextures,
  buildEngineSideTextures,
  buildStationBoardTextures,
  buildCoachLabelTexture,
  buildShopTextures,
  buildTicketCounterTextures,
  buildTailXTexture,
  buildFaceTexture,
  buildFabricTextures
} from './pbr-textures.js?v=6';

function createRoundedRoofShape(width, archH) {
  const hw = width / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.quadraticCurveTo(-hw * 0.86, archH * 0.92, 0, archH);
  s.quadraticCurveTo(hw * 0.86, archH * 0.92, hw, 0);
  s.closePath();
  return s;
}

function buildBogie(wheelMat, frameMat, wheelSets, zSpacing = 1.65) {
  const g = new THREE.Group();
  const r = TRAIN_SPEC.bogieWheelR;
  const halfG = TRAIN_SPEC.railGauge / 2;

  // Heavy steel bogie side frames & bolster
  const frameGeo = new THREE.BoxGeometry(zSpacing + 0.9, 0.28, 0.16);
  [-halfG - 0.14, halfG + 0.14].forEach((zOff) => {
    const beam = new THREE.Mesh(frameGeo, frameMat);
    beam.position.set(0, r + 0.12, zOff);
    beam.castShadow = true;
    g.add(beam);
  });
  const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.26, TRAIN_SPEC.railGauge + 0.36), frameMat);
  bolster.position.set(0, r + 0.28, 0);
  g.add(bolster);

  // Suspension coil springs
  const springGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.34, 10);
  const springMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.36 });
  [-halfG - 0.14, halfG + 0.14].forEach((zOff) => {
    [-0.24, 0.24].forEach((xOff) => {
      const sp = new THREE.Mesh(springGeo, springMat);
      sp.position.set(xOff, r + 0.24, zOff);
      g.add(sp);
    });
  });

  // Rotating wheelsets (2 per LHB bogie; caller passes wider spacing for WAP-7)
  const wheelGeo = new THREE.CylinderGeometry(r, r, 0.14, 24);
  wheelGeo.rotateX(Math.PI / 2);
  const flangeGeo = new THREE.CylinderGeometry(r + 0.055, r + 0.055, 0.035, 24);
  flangeGeo.rotateX(Math.PI / 2);
  const axleGeo = new THREE.CylinderGeometry(0.08, 0.08, TRAIN_SPEC.railGauge + 0.28, 12);
  axleGeo.rotateX(Math.PI / 2);

  const offsets = zSpacing > 2.2 ? [-zSpacing / 2, 0, zSpacing / 2] : [-zSpacing / 2, zSpacing / 2];
  const hubGeo = new THREE.CylinderGeometry(r * 0.42, r * 0.42, 0.19, 14);
  hubGeo.rotateX(Math.PI / 2);
  const axleBoxGeo = new THREE.BoxGeometry(0.28, 0.24, 0.22);
  const brakeDiscGeo = new THREE.CylinderGeometry(r * 0.68, r * 0.68, 0.04, 18);
  brakeDiscGeo.rotateX(Math.PI / 2);
  const discMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.88, roughness: 0.38 });
  const wheelMarkGeo = new THREE.BoxGeometry(0.055, r * 1.48, 0.045);
  const wheelMarkMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });

  offsets.forEach((xOff) => {
    const ws = new THREE.Group();
    ws.position.set(xOff, r, 0);
    const axle = new THREE.Mesh(axleGeo, frameMat);
    ws.add(axle);
    [-halfG, halfG].forEach((zOff) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.z = zOff;
      ws.add(w);
      const fl = new THREE.Mesh(flangeGeo, wheelMat);
      fl.position.z = zOff + (zOff > 0 ? -0.065 : 0.065);
      ws.add(fl);
      const hub = new THREE.Mesh(hubGeo, frameMat);
      hub.position.z = zOff;
      ws.add(hub);
      // High-contrast radial wheel balancing stripes so rolling speed is unmistakably visible!
      const outZ = zOff + (zOff > 0 ? 0.088 : -0.088);
      const m1 = new THREE.Mesh(wheelMarkGeo, wheelMarkMat);
      m1.position.z = outZ;
      ws.add(m1);
      const m2 = new THREE.Mesh(wheelMarkGeo, wheelMarkMat);
      m2.rotation.z = Math.PI / 2;
      m2.position.z = outZ;
      ws.add(m2);
      const disc = new THREE.Mesh(brakeDiscGeo, discMat);
      disc.position.z = zOff + (zOff > 0 ? -0.14 : 0.14);
      ws.add(disc);
      // Fixed outer axle-box housing
      const ab = new THREE.Mesh(axleBoxGeo, frameMat);
      ab.position.set(xOff, r, zOff + (zOff > 0 ? 0.16 : -0.16));
      g.add(ab);
    });
    wheelSets.push(ws);
    g.add(ws);
  });

  return g;
}

export function buildRailwayWorld(scene) {
  const disposables = [];
  const track = (obj) => { if (obj?.dispose) disposables.push(obj); return obj; };

  const wheelSets = [];
  const coachMeshes = [];
  const coachPositions = [];
  const steamEmitters = [];

  // Shared high-craft PBR materials
  const steelWheelMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.92, roughness: 0.24 }));
  const bogieMat = track(new THREE.MeshStandardMaterial({ color: 0x161d29, metalness: 0.65, roughness: 0.56 }));
  const roofMat = track(new THREE.MeshStandardMaterial({ color: 0x3b4454, metalness: 0.68, roughness: 0.34 }));
  const gangwayMat = track(new THREE.MeshStandardMaterial({ color: 0x0b0f18, metalness: 0.15, roughness: 0.85 }));
  const bufferMat = track(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.3 }));
  const railMat = track(new THREE.MeshStandardMaterial({ color: 0x9aa9bd, metalness: 0.96, roughness: 0.18 }));
  const sleeperMat = track(new THREE.MeshStandardMaterial({ color: 0x2a313c, metalness: 0.08, roughness: 0.86 }));
  const mastMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.38 }));
  const wireMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.35 }));

  const tailXTex = track(buildTailXTexture());
  const engineTex = buildEngineSideTextures();
  track(engineTex.map); track(engineTex.emissiveMap); track(engineTex.roughnessMap); track(engineTex.bumpMap);
  const stationBoardTex = buildStationBoardTextures();
  track(stationBoardTex.map); track(stationBoardTex.emissiveMap);

  const doorFrameMat = track(new THREE.MeshStandardMaterial({ color: 0x0b1220, metalness: 0.55, roughness: 0.46 }));
  const doorGlassMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xf59e0b, emissiveIntensity: 0.72, roughness: 0.12, metalness: 0.25 }));
  const handrailMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.2 }));
  const stepMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.35 }));

  const doorMeshes = [];
  const doorAnimEntries = [];
  const coachPassengers = [];

  // Shared materials for realistic hollow coach interiors & seated passengers
  const cabinFloorMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 }));
  const cabinAisleMat = track(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.9 }));
  const cabinCeilingGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
  const cabinTableMat = track(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.48 }));
  const seatMatBlue = track(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.76 }));
  const seatMatTeal = track(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.72 }));
  const cabinGlassStdMat = track(new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.22,
    roughness: 0.06,
    metalness: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide
  }));
  const cabinGlassVistaMat = track(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.13,
    roughness: 0.04,
    metalness: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide
  }));
  const paxShirtPalette = [0xe11d48, 0x2563eb, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899, 0x0ea5e9, 0xf97316, 0x14b8a6, 0xf8fafc];
  const paxSkinHexes = ['#d4a373', '#c68642', '#e0ac69', '#8d5524', '#f1c27d', '#b07b50'];
  const paxHairMat = track(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72 }));
  const paxBrownHairMat = track(new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.74 }));
  const fabricTex = buildFabricTextures();
  track(fabricTex.bumpMap); track(fabricTex.roughnessMap);
  const faceMats = paxSkinHexes.map((hex, i) => {
    const tex = track(buildFaceTexture(hex, { hasBeard: i === 1 || i === 4, hasMustache: i === 2 }));
    return track(new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.56, metalness: 0.02, sheen: 0.16, sheenColor: 0xffd2b8 }));
  });
  const plainSkinMats = paxSkinHexes.map((hex) => track(new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.58, metalness: 0.02 })));
  const glassesFrameMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 }));

  // Sculpted anatomical human head geometry (rotated -PI/2 so face UV u=0.5 points along +Z!)
  const humanHeadGeo = track(new THREE.SphereGeometry(0.155, 16, 14));
  humanHeadGeo.scale(0.92, 1.08, 0.98);
  humanHeadGeo.rotateY(-Math.PI / 2);
  const humanEarGeo = track(new THREE.SphereGeometry(0.036, 8, 8));
  const humanNoseGeo = track(new THREE.ConeGeometry(0.026, 0.068, 6));
  humanNoseGeo.rotateX(Math.PI * 0.42);
  const humanNeckGeo = track(new THREE.CylinderGeometry(0.064, 0.072, 0.12, 10));
  const humanHairCapGeo = track(new THREE.SphereGeometry(0.164, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58));
  humanHairCapGeo.scale(0.95, 1.04, 1.02);
  const humanBunGeo = track(new THREE.SphereGeometry(0.068, 10, 8));
  const humanLensRimGeo = track(new THREE.TorusGeometry(0.034, 0.006, 6, 14));

  function buildSculptedHead({ skinIdx = 0, hairStyle = 0, hatHex = null, hasGlasses = false, scale = 1 } = {}) {
    const hg = new THREE.Group();
    const sMat = plainSkinMats[skinIdx % plainSkinMats.length];
    const fMat = faceMats[skinIdx % faceMats.length];
    const headMesh = new THREE.Mesh(humanHeadGeo, fMat);
    headMesh.castShadow = true;
    hg.add(headMesh);
    // Ears
    [-0.140, 0.140].forEach((ex) => {
      const ear = new THREE.Mesh(humanEarGeo, sMat);
      ear.scale.set(0.55, 1.1, 0.8);
      ear.position.set(ex, 0.0, 0.005);
      hg.add(ear);
    });
    // Subtle sculpted nose bridge
    const nose = new THREE.Mesh(humanNoseGeo, sMat);
    nose.position.set(0, -0.014, 0.150);
    hg.add(nose);
    // Hair or knit winter beanie with folded cuff & pom-pom!
    if (hatHex) {
      const hatMat = track(new THREE.MeshPhysicalMaterial({ color: hatHex, bumpMap: fabricTex.bumpMap, bumpScale: 0.03, roughness: 0.88, sheen: 0.45 }));
      const dome = new THREE.Mesh(humanHairCapGeo, hatMat);
      dome.position.set(0, 0.032, -0.012);
      hg.add(dome);
      const cuff = new THREE.Mesh(track(new THREE.TorusGeometry(0.145, 0.028, 8, 18)), hatMat);
      cuff.rotation.x = Math.PI / 2 - 0.1;
      cuff.position.set(0, 0.055, -0.01);
      hg.add(cuff);
      const pom = new THREE.Mesh(track(new THREE.SphereGeometry(0.044, 10, 8)), hatMat);
      pom.position.set(0, 0.21, -0.04);
      hg.add(pom);
    } else {
      const hMat = hairStyle === 2 ? paxBrownHairMat : paxHairMat;
      const crown = new THREE.Mesh(humanHairCapGeo, hMat);
      crown.position.set(0, 0.026, -0.014);
      crown.rotation.x = -0.18;
      hg.add(crown);
      if (hairStyle === 1) {
        const bun = new THREE.Mesh(humanBunGeo, hMat);
        bun.position.set(0, 0.015, -0.165);
        hg.add(bun);
      } else if (hairStyle === 3) {
        // Neat side-swept fringe hair
        const bang = new THREE.Mesh(track(new THREE.SphereGeometry(0.095, 10, 8)), hMat);
        bang.scale.set(1.3, 0.42, 0.55);
        bang.position.set(0.03, 0.115, 0.095);
        hg.add(bang);
      }
    }
    if (hasGlasses) {
      [-0.048, 0.048].forEach((gx) => {
        const rim = new THREE.Mesh(humanLensRimGeo, glassesFrameMat);
        rim.position.set(gx, 0.014, 0.146);
        hg.add(rim);
      });
      const br = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 0.008, 0.008)), glassesFrameMat);
      br.position.set(0, 0.016, 0.149);
      hg.add(br);
    }
    hg.scale.setScalar(scale);
    return hg;
  }

  function makeFabricMat(hex, { roughness = 0.78, sheen = 0.35 } = {}) {
    return track(new THREE.MeshPhysicalMaterial({
      color: hex,
      bumpMap: fabricTex.bumpMap,
      bumpScale: 0.024,
      roughnessMap: fabricTex.roughnessMap,
      roughness,
      metalness: 0.02,
      sheen,
      sheenRoughness: 0.65,
    }));
  }

  const paxTorsoGeo = track(new THREE.CapsuleGeometry(0.165, 0.22, 6, 12));
  const paxCollarGeo = track(new THREE.TorusGeometry(0.092, 0.028, 6, 12));
  const paxPropGeo = track(new THREE.BoxGeometry(0.22, 0.025, 0.16));

  /** Builds hollow cabin interior, seats, tables, tinted glass panes & real 3D seated passengers! */
  function addCoachInterior(unit, coach, len, bodyBottomY, bh, bw, coachIdx) {
    const isVista = coach.kind === 'vistadome';
    const isAC = /3E|3A|2A|1A|CC|EC|EA/.test(coach.code);
    const innerLen = len - 0.8;
    const winSpanX = len * 0.68;
    const floorY = bodyBottomY + 0.08;

    // Warm interior cabin floor + central aisle runner
    const floor = new THREE.Mesh(track(new THREE.BoxGeometry(innerLen, 0.08, bw - 0.14)), cabinFloorMat);
    floor.position.set(0, floorY, 0);
    unit.add(floor);
    const aisle = new THREE.Mesh(track(new THREE.BoxGeometry(innerLen - 0.4, 0.02, 0.66)), cabinAisleMat);
    aisle.position.set(0, floorY + 0.05, 0);
    unit.add(aisle);

    // Warm interior ceiling glow strip (two side strips in Vistadome so sky-roof stays crystal clear!)
    if (isVista) {
      [-bw * 0.36, bw * 0.36].forEach((lz) => {
        const rail = new THREE.Mesh(track(new THREE.BoxGeometry(innerLen - 0.3, 0.06, 0.12)), cabinCeilingGlowMat);
        rail.position.set(0, bodyBottomY + bh - 0.08, lz);
        unit.add(rail);
      });
    } else {
      const strip = new THREE.Mesh(track(new THREE.BoxGeometry(innerLen - 0.4, 0.05, 0.42)), cabinCeilingGlowMat);
      strip.position.set(0, bodyBottomY + bh - 0.08, 0);
      unit.add(strip);
    }

    // Transparent glossy window glass panes right inside the cutout walls on BOTH +Z & -Z sides
    const glassMat = isVista ? cabinGlassVistaMat : cabinGlassStdMat;
    const paneH = isVista ? bh * 0.40 : bh * 0.31;
    const paneY = bodyBottomY + (isVista ? bh * 0.55 : bh * 0.53);
    const paneGeo = track(new THREE.PlaneGeometry(winSpanX, paneH));
    [-1, 1].forEach((sideSign) => {
      const pane = new THREE.Mesh(paneGeo, glassMat);
      pane.position.set(0, paneY, sideSign * (bw / 2 - 0.032));
      unit.add(pane);
    });

    // Warm interior practical point light inside Vistadome, Pantry & every 3rd coach (crisp & fast!)
    if (isVista || coach.kind === 'pantry' || coachIdx % 3 === 1) {
      const cLight = new THREE.PointLight(isVista ? 0xe0f2fe : 0xffdf9e, isVista ? 12 : 9, 9.5, 1.5);
      cLight.position.set(0, bodyBottomY + bh * 0.72, 0);
      unit.add(cLight);
    }

    // Real facing seats, window tables & seated 3D passengers behind every window bay!
    const seatCount = isVista ? 5 : 6;
    const seatMat = isVista || isAC ? seatMatTeal : seatMatBlue;
    const seatBaseGeo = track(new THREE.BoxGeometry(0.46, 0.24, 0.76));
    const seatBackGeo = track(new THREE.BoxGeometry(0.11, 0.64, 0.76));
    const tableGeo = track(new THREE.BoxGeometry(0.42, 0.05, 0.58));

    for (let s = 0; s < seatCount; s++) {
      const bx = -winSpanX * 0.44 + (s / Math.max(1, seatCount - 1)) * winSpanX * 0.88;
      [-1, 1].forEach((sideSign) => {
        const seatZ = sideSign * (bw / 2 - 0.56);
        const faceDir = s % 2 === 0 ? 1 : -1;

        // Seat cushion & high backrest (aligned cleanly with window sill!)
        const base = new THREE.Mesh(seatBaseGeo, seatMat);
        base.position.set(bx, floorY + 0.42, seatZ);
        unit.add(base);
        const back = new THREE.Mesh(seatBackGeo, seatMat);
        back.position.set(bx - faceDir * 0.19, floorY + 0.84, seatZ);
        unit.add(back);

        // Occasional window table in Vistadome & AC/Pantry coaches
        if ((isVista || coach.kind === 'pantry' || isAC) && s % 2 === 0 && s < seatCount - 1) {
          const tbl = new THREE.Mesh(tableGeo, cabinTableMat);
          tbl.position.set(bx + 0.48, floorY + 0.82, seatZ);
          unit.add(tbl);
        }

        // Seated 3D passenger with sculpted shoulders, collar, neck & expressive face-textured head!
        const hSeed = Math.sin((coachIdx * 17 + s * 31 + (sideSign > 0 ? 7 : 3)) * 12.9898) * 43758.5453;
        const frac = hSeed - Math.floor(hSeed);
        if (frac > 0.16) {
          const pax = new THREE.Group();
          pax.position.set(bx, floorY + 0.58, seatZ + sideSign * 0.08);
          // Turn subtly toward window or opposite passenger
          pax.rotation.y = faceDir > 0 ? 0.45 * sideSign : Math.PI - 0.45 * sideSign;

          const skinIdx = (coachIdx + s * 5) % paxSkinHexes.length;
          const shirtMat = makeFabricMat(paxShirtPalette[(coachIdx + s * 3 + (sideSign > 0 ? 1 : 0)) % paxShirtPalette.length]);
          const torso = new THREE.Mesh(paxTorsoGeo, shirtMat);
          torso.scale.set(1.08, 1.0, 0.72);
          torso.position.set(0, 0.29, 0);
          pax.add(torso);
          const collar = new THREE.Mesh(paxCollarGeo, shirtMat);
          collar.rotation.x = Math.PI / 2;
          collar.position.set(0, 0.54, 0);
          pax.add(collar);
          const neck = new THREE.Mesh(humanNeckGeo, plainSkinMats[skinIdx]);
          neck.position.set(0, 0.58, 0);
          pax.add(neck);

          const headGrp = buildSculptedHead({
            skinIdx,
            hairStyle: (coachIdx + s) % 4,
            hatHex: frac > 0.86 ? 0xd97706 : null,
            hasGlasses: frac > 0.52 && frac < 0.68,
            scale: 0.92,
          });
          headGrp.position.set(0, 0.73, 0.01);
          pax.add(headGrp);

          // Occasional laptop / open book held on lap
          if (frac > 0.64) {
            const prop = new THREE.Mesh(paxPropGeo, bogieMat);
            prop.position.set(0, 0.26, 0.22);
            prop.rotation.x = -0.35;
            pax.add(prop);
          }

          unit.add(pax);
          coachPassengers.push({ headGrp, phase: frac * 6.28 + coachIdx * 0.4 });
        }
      });
    }
  }

  /** Adds authentic recessed 3D LHB plug doors, observation windows, grab rails & boarding steps */
  function addCoachDoors(parent, coachIdx, len, bodyBottomY, bh, bw, { isEngine = false, isFreight = false } = {}) {
    const doorW = isFreight ? 1.55 : isEngine ? 0.68 : 0.86;
    const doorH = isFreight ? bh * 0.78 : isEngine ? bh * 0.72 : bh * 0.78;
    const xPositions = isFreight
      ? [0]
      : isEngine
        ? [-len * 0.27, len * 0.33]
        : [-len * 0.42, len * 0.42];
    const doorPanelGeo = track(new THREE.BoxGeometry(doorW, doorH, 0.08));
    const doorFrameGeo = track(new THREE.BoxGeometry(doorW + 0.14, doorH + 0.12, 0.055));
    const winGeo = track(new THREE.BoxGeometry(doorW * 0.42, doorH * 0.34, 0.095));
    const railGeo = track(new THREE.CylinderGeometry(0.022, 0.022, doorH * 0.62, 8));
    const stepGeo = track(new THREE.BoxGeometry(doorW + 0.18, 0.06, 0.26));
    const interiorGlowGeo = track(new THREE.PlaneGeometry(doorW - 0.06, doorH - 0.06));
    const interiorGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xffd580, transparent: true, opacity: 0.92 }));

    [-1, 1].forEach((sideSign) => {
      const zFace = sideSign * (bw / 2);
      xPositions.forEach((dx) => {
        // Outer dark recessed door seal frame
        const frame = new THREE.Mesh(doorFrameGeo, doorFrameMat);
        frame.position.set(dx, bodyBottomY + doorH / 2 + 0.04, zFace + sideSign * 0.018);
        parent.add(frame);

        // Warm lit interior doorway backing revealed when plug door slides open!
        const portal = new THREE.Mesh(interiorGlowGeo, interiorGlowMat);
        portal.position.set(dx, bodyBottomY + doorH / 2 + 0.04, zFace + sideSign * 0.022);
        if (sideSign < 0) portal.rotation.y = Math.PI;
        portal.userData.isDoor = true;
        portal.userData.coachIndex = coachIdx;
        parent.add(portal);
        doorMeshes.push(portal);

        // Sliding plug door leaf group (slides open on hover / click!)
        const leafGroup = new THREE.Group();
        const closedX = dx;
        const closedZ = zFace + sideSign * 0.036;
        leafGroup.position.set(closedX, bodyBottomY + doorH / 2 + 0.04, closedZ);

        const leaf = new THREE.Mesh(doorPanelGeo, isFreight ? mastMat : doorFrameMat);
        leaf.userData.isDoor = true;
        leaf.userData.coachIndex = coachIdx;
        leafGroup.add(leaf);
        doorMeshes.push(leaf);

        if (!isFreight) {
          const win = new THREE.Mesh(winGeo, doorGlassMat);
          win.position.set(0, doorH * 0.16, sideSign * 0.008);
          win.userData.isDoor = true;
          win.userData.coachIndex = coachIdx;
          leafGroup.add(win);
          doorMeshes.push(win);
        }
        parent.add(leafGroup);

        const entry = {
          coachIdx,
          group: leafGroup,
          closedX,
          closedZ,
          openSlideX: dx >= 0 ? -doorW * 0.72 : doorW * 0.72,
          sideSign,
          openAmount: 0
        };
        leafGroup.userData.doorEntry = entry;
        leaf.userData.doorEntry = entry;
        portal.userData.doorEntry = entry;
        doorAnimEntries.push(entry);

        if (!isFreight) {
          // Twin brushed stainless-steel grab handrails flanking doorway
          [-doorW * 0.56, doorW * 0.56].forEach((hx) => {
            const hr = new THREE.Mesh(railGeo, handrailMat);
            hr.position.set(dx + hx, bodyBottomY + doorH * 0.42, zFace + sideSign * 0.11);
            parent.add(hr);
          });

          // Boarding footstep tread sticking out above platform edge
          const step = new THREE.Mesh(stepGeo, stepMat);
          step.position.set(dx, bodyBottomY + 0.02, zFace + sideSign * 0.13);
          parent.add(step);
        }
      });
    });
  }

  /* ==================== 1. RAKE LAYOUT (Engine at x = 0, coaches trailing +X) ==================== */
  let cursorX = 0;
  const rakeGroup = new THREE.Group();
  scene.add(rakeGroup);

  const roofGeoCache = {};
  function getRoofGeo(len, w, archH) {
    const k = `${len}_${w}_${archH}`;
    if (!roofGeoCache[k]) {
      const g = new THREE.ExtrudeGeometry(createRoundedRoofShape(w, archH), { depth: len, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2 });
      g.rotateY(Math.PI / 2);
      g.translate(-len / 2, 0, 0);
      roofGeoCache[k] = track(g);
    }
    return roofGeoCache[k];
  }

  let headlightGroup = null;
  let pantographSpark = null;
  let tailLampLight = null;

  COACHES.forEach((coach, idx) => {
    const len = coach.isEngine ? TRAIN_SPEC.engineLen : TRAIN_SPEC.coachLen;
    const centerX = cursorX + len / 2;
    cursorX += len + TRAIN_SPEC.gapLen;

    const unit = new THREE.Group();
    unit.position.set(centerX, TRAIN_SPEC.railY, 0);
    unit.userData.coachIndex = idx;
    unit.name = `coach_${coach.code}`;

    const bodyBottomY = TRAIN_SPEC.bogieWheelR * 2 + 0.14;
    const bw = TRAIN_SPEC.bodyWidth;
    const bh = TRAIN_SPEC.bodyHeight;

    if (coach.isEngine) {
      /* ---------------- HIGH-POLY WAP-7 PYTHON 3 ELECTRIC LOCOMOTIVE ---------------- */
      const sideMat = track(new THREE.MeshPhysicalMaterial({
        map: engineTex.map,
        roughnessMap: engineTex.roughnessMap,
        bumpMap: engineTex.bumpMap,
        bumpScale: 0.055,
        emissive: 0xffffff,
        emissiveMap: engineTex.emissiveMap,
        emissiveIntensity: 1.05,
        metalness: 0.56,
        roughness: 0.34,
        clearcoat: 0.88,
        clearcoatRoughness: 0.14
      }));
      const noseMat = track(new THREE.MeshPhysicalMaterial({
        color: 0x1d4ed8,
        metalness: 0.38,
        roughness: 0.24,
        clearcoat: 0.8,
        clearcoatRoughness: 0.14
      }));
      const goldTrim = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.62, roughness: 0.22 }));

      // Main chassis body
      const mainBox = new THREE.Mesh(track(new THREE.BoxGeometry(len - 1.2, bh, bw)), [
        noseMat, noseMat, roofMat, bogieMat, sideMat, sideMat
      ]);
      mainBox.position.set(0.45, bodyBottomY + bh / 2, 0);
      mainBox.castShadow = true;
      mainBox.receiveShadow = true;
      unit.add(mainBox);

      // Sloped aerodynamic WAP-7 front nose facing -X
      const noseShape = new THREE.Shape();
      noseShape.moveTo(0, 0);
      noseShape.lineTo(1.25, 0);
      noseShape.lineTo(1.25, bh);
      noseShape.lineTo(0.48, bh);
      noseShape.quadraticCurveTo(0.18, bh * 0.72, 0.06, bh * 0.45);
      noseShape.lineTo(0, 0.1);
      noseShape.closePath();
      const noseGeo = track(new THREE.ExtrudeGeometry(noseShape, { depth: bw - 0.04, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 3 }));
      noseGeo.translate(-len / 2 + 0.05, bodyBottomY, -(bw - 0.04) / 2);
      const noseMesh = new THREE.Mesh(noseGeo, noseMat);
      noseMesh.castShadow = true;
      unit.add(noseMesh);

      // Twin angled windshields on nose + wiper blades (seated proud of sloped face so clearly visible!)
      const glassMat = track(new THREE.MeshPhysicalMaterial({ color: 0x050914, emissive: 0xd97706, emissiveIntensity: 0.34, metalness: 0.25, roughness: 0.05, clearcoat: 1.0 }));
      const bezelMat = track(new THREE.MeshStandardMaterial({ color: 0x070c16, metalness: 0.5, roughness: 0.45 }));
      const wiperGeo = track(new THREE.BoxGeometry(0.035, 0.62, 0.04));
      [-0.68, 0.68].forEach((zOff) => {
        const bezel = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.86, 1.08)), bezelMat);
        bezel.position.set(-len / 2 + 0.14, bodyBottomY + bh * 0.72, zOff);
        bezel.rotation.z = -0.14;
        unit.add(bezel);

        const win = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.72, 0.94)), glassMat);
        win.position.set(-len / 2 + 0.11, bodyBottomY + bh * 0.72, zOff);
        win.rotation.z = -0.14;
        unit.add(win);

        const wiper = new THREE.Mesh(wiperGeo, bufferMat);
        wiper.position.set(-len / 2 + 0.04, bodyBottomY + bh * 0.68, zOff + 0.12);
        wiper.rotation.set(0.28, 0, -0.14);
        unit.add(wiper);
      });

      // Red/white safety face band across WAP-7 nose below windshield
      const noseStripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.18, bw * 0.94)), track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.3 })));
      noseStripe.position.set(-len / 2 - 0.02, bodyBottomY + 0.48, 0);
      unit.add(noseStripe);

      // Roof dynamic-brake resistor grid + twin air horns
      const dbGrid = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.28, 1.95)), bogieMat);
      dbGrid.position.set(-0.5, bodyBottomY + bh + 0.44, 0);
      unit.add(dbGrid);
      const hornGeo = track(new THREE.CylinderGeometry(0.075, 0.035, 0.48, 10));
      hornGeo.rotateZ(Math.PI / 2);
      [-0.36, 0.36].forEach((hz) => {
        const horn = new THREE.Mesh(hornGeo, bufferMat);
        horn.position.set(-len / 2 + 1.15, bodyBottomY + bh + 0.36, hz);
        unit.add(horn);
      });

      // Gold cowcatcher / cattle-guard skirt + dual buffers + central CBC coupler & air hoses
      const plow = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.56, bw * 0.94)), goldTrim);
      plow.position.set(-len / 2 + 0.16, 0.44, 0);
      plow.rotation.z = 0.25;
      unit.add(plow);

      const cbc = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.32, 0.36)), bogieMat);
      cbc.position.set(-len / 2 - 0.12, bodyBottomY + 0.16, 0);
      unit.add(cbc);
      [-0.32, 0.32].forEach((hz) => {
        const hose = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 8)), gangwayMat);
        hose.position.set(-len / 2 - 0.08, bodyBottomY - 0.06, hz);
        hose.rotation.z = 0.22;
        unit.add(hose);
      });

      [-0.9, 0.9].forEach((zOff) => {
        const buf = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.14, 0.46, 14)), bufferMat);
        buf.rotation.z = Math.PI / 2;
        buf.position.set(-len / 2 - 0.14, bodyBottomY + 0.18, zOff);
        unit.add(buf);
      });

      // Curved roof + equipment pods + twin headlights
      const roof = new THREE.Mesh(getRoofGeo(len - 1.1, bw, 0.42), roofMat);
      roof.position.set(0.45, bodyBottomY + bh, 0);
      unit.add(roof);

      // Glowing Twin Headlights + Top Marker Lamp + Volumetric Light Cones
      headlightGroup = new THREE.Group();
      const bulbMat = track(new THREE.MeshBasicMaterial({ color: 0xfff8d6 }));
      const coneGeo = track(new THREE.ConeGeometry(3.6, 26, 24, 1, true));
      coneGeo.rotateZ(-Math.PI / 2);
      coneGeo.translate(-13, 0, 0);
      const coneMat = track(new THREE.MeshBasicMaterial({
        color: 0xffefc2,
        transparent: true,
        opacity: 0.095,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      }));
      [-0.45, 0.45].forEach((zOff) => {
        const lamp = new THREE.Mesh(track(new THREE.CylinderGeometry(0.19, 0.22, 0.18, 16)), bulbMat);
        lamp.rotation.z = Math.PI / 2;
        lamp.position.set(-len / 2 - 0.02, bodyBottomY + 0.85, zOff);
        headlightGroup.add(lamp);
      });
      const topLamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.17, 14, 14)), bulbMat);
      topLamp.position.set(-len / 2 + 0.56, bodyBottomY + bh + 0.14, 0);
      headlightGroup.add(topLamp);

      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(-len / 2 - 0.05, bodyBottomY + 0.82, 0);
      headlightGroup.add(cone);

      const spot = new THREE.SpotLight(0xffe9b0, 42, 48, Math.PI * 0.23, 0.55, 1.35);
      spot.position.set(-len / 2 + 0.1, bodyBottomY + 0.9, 0);
      spot.target.position.set(-len / 2 - 22, 0.1, 0);
      headlightGroup.add(spot);
      headlightGroup.add(spot.target);
      unit.add(headlightGroup);

      // Raised Articulated Diamond Pantograph touching overhead catenary wire (y = 5.65)
      const panto = new THREE.Group();
      panto.position.set(1.85, bodyBottomY + bh + 0.36, 0);
      const pBarMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.26 }));
      const baseIns = track(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 10));
      [-0.45, 0.45].forEach((zOff) => {
        const ins = new THREE.Mesh(baseIns, track(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 })));
        ins.position.set(0, 0.11, zOff);
        panto.add(ins);
      });
      const armGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 1.3, 8));
      const a1 = new THREE.Mesh(armGeo, pBarMat); a1.position.set(-0.38, 0.68, 0); a1.rotation.z = -0.58; panto.add(a1);
      const a2 = new THREE.Mesh(armGeo, pBarMat); a2.position.set(0.38, 0.68, 0); a2.rotation.z = 0.58; panto.add(a2);
      const panHead = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.06, 1.45)), goldTrim);
      panHead.position.set(0, 1.24, 0);
      panto.add(panHead);
      // Blue electric contact arc spark (pulsed in viewer loop)
      pantographSpark = new THREE.PointLight(0x60a5fa, 0, 10, 2);
      pantographSpark.position.set(0, 1.32, 0);
      panto.add(pantographSpark);
      const sparkOrb = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 10, 10)), track(new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.0 })));
      sparkOrb.position.set(0, 1.28, 0);
      sparkOrb.name = 'sparkOrb';
      panto.add(sparkOrb);
      unit.add(panto);

      // Dual Co-Co 3-axle bogies
      const bFront = buildBogie(steelWheelMat, bogieMat, wheelSets, 2.75);
      bFront.position.x = -2.45;
      const bRear = buildBogie(steelWheelMat, bogieMat, wheelSets, 2.75);
      bRear.position.x = 2.65;
      unit.add(bFront, bRear);
      addCoachDoors(unit, idx, len, bodyBottomY, bh, bw, { isEngine: true });
    } else {
      /* ---------------- HIGH-POLY LHB COACHES (EOG / PC / EV / BCN / SLR / PASSENGER) ---------------- */
      const cTex = buildCoachSideTextures(coach);
      track(cTex.map); track(cTex.roughnessMap); track(cTex.bumpMap); track(cTex.emissiveMap);

      const isWindowed = coach.kind !== 'eog' && coach.kind !== 'freight';
      const sideMat = track(new THREE.MeshPhysicalMaterial({
        map: cTex.map,
        roughnessMap: cTex.roughnessMap,
        bumpMap: cTex.bumpMap,
        bumpScale: 0.055,
        emissive: 0xffffff,
        emissiveMap: cTex.emissiveMap,
        emissiveIntensity: coach.kind === 'freight' ? 0.55 : isWindowed ? 0.92 : 1.15,
        metalness: coach.kind === 'freight' ? 0.62 : 0.44,
        roughness: 0.45,
        clearcoat: coach.kind === 'freight' ? 0.25 : 0.72,
        clearcoatRoughness: 0.2,
        alphaTest: isWindowed ? 0.5 : 0,
        side: isWindowed ? THREE.DoubleSide : THREE.FrontSide
      }));
      const endMat = track(new THREE.MeshStandardMaterial({ color: coach.body, metalness: 0.45, roughness: 0.36 }));

      const body = new THREE.Mesh(track(new THREE.BoxGeometry(len, bh, bw)), [
        endMat, endMat, roofMat, bogieMat, sideMat, sideMat
      ]);
      body.position.set(0, bodyBottomY + bh / 2, 0);
      body.castShadow = true;
      body.receiveShadow = true;
      unit.add(body);

      // Real hollow interior, seats, glass panes & seated 3D passengers behind transparent windows!
      if (isWindowed) {
        addCoachInterior(unit, coach, len, bodyBottomY, bh, bw, idx);
      }

      // Roof geometry per coach kind
      if (coach.kind === 'vistadome') {
        const domeGeo = getRoofGeo(len - 0.6, bw - 0.14, 0.68);
        const domeMat = track(new THREE.MeshPhysicalMaterial({
          color: 0xe0f2fe,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.12,
          transparent: true,
          opacity: 0.20,
          metalness: 0.08,
          roughness: 0.04,
          clearcoat: 1.0,
          depthWrite: false,
          side: THREE.DoubleSide
        }));
        const dome = new THREE.Mesh(domeGeo, domeMat);
        dome.position.set(0, bodyBottomY + bh, 0);
        unit.add(dome);
        // Steel roof mullion ribs across panoramic glass dome
        const ribGeo = track(new THREE.BoxGeometry(0.1, 0.72, bw - 0.08));
        [-2.8, -1.4, 0, 1.4, 2.8].forEach((rx) => {
          const rib = new THREE.Mesh(ribGeo, roofMat);
          rib.position.set(rx, bodyBottomY + bh + 0.34, 0);
          unit.add(rib);
        });
      } else {
        const roof = new THREE.Mesh(getRoofGeo(len, bw, 0.36), roofMat);
        roof.position.set(0, bodyBottomY + bh, 0);
        unit.add(roof);
      }

      // Roof AC pods on AC coaches / Exhaust stacks on Pantry Car & EOG
      if (coach.kind === 'pantry') {
        [-1.8, 1.8].forEach((px) => {
          const stack = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.42, 1.1)), bogieMat);
          stack.position.set(px, bodyBottomY + bh + 0.42, 0);
          unit.add(stack);
          steamEmitters.push(new THREE.Vector3(centerX + px, TRAIN_SPEC.railY + bodyBottomY + bh + 0.75, 0));
        });
      } else if (coach.kind === 'eog') {
        [-2.0, 2.0].forEach((px) => {
          const exh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.28, 0.46, 12)), bogieMat);
          exh.position.set(px, bodyBottomY + bh + 0.42, 0);
          unit.add(exh);
          steamEmitters.push(new THREE.Vector3(centerX + px, TRAIN_SPEC.railY + bodyBottomY + bh + 0.78, 0));
        });
      } else if (coach.kind !== 'freight' && coach.kind !== 'slr') {
        [-2.2, 2.2].forEach((px) => {
          const acPod = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 0.26, 1.65)), mastMat);
          acPod.position.set(px, bodyBottomY + bh + 0.34, 0);
          unit.add(acPod);
        });
      }

      // Iconic Indian Railways yellow/black X + glowing Red Tail Lamp on SLR rear (+X face)
      if (coach.kind === 'slr') {
        const xPlate = new THREE.Mesh(track(new THREE.PlaneGeometry(1.8, 1.8)), track(new THREE.MeshBasicMaterial({ map: tailXTex })));
        xPlate.position.set(len / 2 + 0.04, bodyBottomY + bh * 0.48, 0);
        xPlate.rotation.y = Math.PI / 2;
        unit.add(xPlate);

        const tailBulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 12, 12)), track(new THREE.MeshBasicMaterial({ color: 0xff2a4b })));
        tailBulb.position.set(len / 2 + 0.08, bodyBottomY + 0.72, 0);
        unit.add(tailBulb);
        tailLampLight = new THREE.PointLight(0xff2a4b, 8, 12, 2);
        tailLampLight.position.set(len / 2 + 0.4, bodyBottomY + 0.75, 0);
        unit.add(tailLampLight);
      }

      // Dual LHB FIAT bogies + realistic underframe battery box & air brake tanks
      const b1 = buildBogie(steelWheelMat, bogieMat, wheelSets, 1.68);
      b1.position.x = -len * 0.31;
      const b2 = buildBogie(steelWheelMat, bogieMat, wheelSets, 1.68);
      b2.position.x = len * 0.31;
      unit.add(b1, b2);

      const uBox = new THREE.Mesh(track(new THREE.BoxGeometry(2.15, 0.48, 1.78)), bogieMat);
      uBox.position.set(-0.35, bodyBottomY - 0.24, 0);
      unit.add(uBox);
      const airTankGeo = track(new THREE.CylinderGeometry(0.18, 0.18, 1.25, 12));
      airTankGeo.rotateZ(Math.PI / 2);
      const airTank = new THREE.Mesh(airTankGeo, mastMat);
      airTank.position.set(1.25, bodyBottomY - 0.26, 0.55);
      unit.add(airTank);

      addCoachDoors(unit, idx, len, bodyBottomY, bh, bw, { isFreight: coach.kind === 'freight' });
    }

    // Flexible black vestibule rubber gangway linking to previous coach
    if (idx > 0) {
      const gw = new THREE.Mesh(track(new THREE.BoxGeometry(TRAIN_SPEC.gapLen + 0.24, bh * 0.8, 1.65)), gangwayMat);
      gw.position.set(-len / 2 - TRAIN_SPEC.gapLen / 2, bodyBottomY + bh * 0.44, 0);
      unit.add(gw);
    }

    // Always-readable floating 3D railway coach-position badge above roof (clickable too!)
    const lblTex = track(buildCoachLabelTexture(coach));
    const lblMat = track(new THREE.SpriteMaterial({
      map: lblTex,
      transparent: true,
      depthTest: false,
      depthWrite: false
    }));
    const lblSprite = new THREE.Sprite(lblMat);
    lblSprite.position.set(0, bodyBottomY + bh + (coach.isEngine ? 1.95 : 1.52), 0);
    lblSprite.scale.set(coach.isEngine ? 3.9 : 3.25, coach.isEngine ? 1.46 : 1.22, 1);
    lblSprite.renderOrder = 20;
    lblSprite.userData.coachIndex = idx;
    unit.add(lblSprite);
    coachMeshes.push(lblSprite);

    // Tag all child meshes for instant raycast coach picking
    unit.traverse((child) => {
      if (child.isMesh) {
        child.userData.coachIndex = idx;
        coachMeshes.push(child);
      }
    });

    rakeGroup.add(unit);
    coachPositions.push({ x: centerX, len, coach });
  });

  const totalTrainLen = cursorX;
  const worldStartX = -32;
  const worldEndX = totalTrainLen + 38;
  const worldSpan = worldEndX - worldStartX;
  const worldMidX = (worldStartX + worldEndX) / 2;

  // Soft Ambient Occlusion Contact Shadow Strip grounded right underneath the entire rake & bogies!
  {
    const aoC = document.createElement('canvas');
    aoC.width = 64; aoC.height = 64;
    const actx = aoC.getContext('2d');
    const ag = actx.createLinearGradient(0, 0, 0, 64);
    ag.addColorStop(0.0, 'rgba(0,0,0,0)');
    ag.addColorStop(0.28, 'rgba(0,0,0,0.48)');
    ag.addColorStop(0.5, 'rgba(0,0,0,0.82)');
    ag.addColorStop(0.72, 'rgba(0,0,0,0.48)');
    ag.addColorStop(1.0, 'rgba(0,0,0,0)');
    actx.fillStyle = ag;
    actx.fillRect(0, 0, 64, 64);
    const aoTex = track(new THREE.CanvasTexture(aoC));
    const aoMat = track(new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: 0.9, depthWrite: false }));
    const aoStrip = new THREE.Mesh(track(new THREE.PlaneGeometry(totalTrainLen + 2.4, 4.4)), aoMat);
    aoStrip.rotation.x = -Math.PI / 2;
    aoStrip.position.set(totalTrainLen / 2 - 0.5, 0.215, 0);
    rakeGroup.add(aoStrip);
  }

  /* ==================== 2. STATION BALLAST TEXTURE (TRACKS STREAMED INFINITELY IN open-world.js!) ==================== */
  const ballastTex = buildBallastTextures();
  track(ballastTex.map); track(ballastTex.bumpMap); track(ballastTex.roughnessMap);
  const ballastMat = track(new THREE.MeshStandardMaterial({
    map: ballastTex.map,
    bumpMap: ballastTex.bumpMap,
    bumpScale: 0.14,
    roughnessMap: ballastTex.roughnessMap,
    roughness: 0.92,
    metalness: 0.08
  }));

  /* ==================== 3. UNIFIED PLATFORM 1 (-Z: TILES + CANOPY + BSW SIGNS) & FOREGROUND WET APRON ==================== */
  const platTex = buildPlatformTextures();
  track(platTex.map); track(platTex.roughnessMap); track(platTex.bumpMap);
  const platMat = track(new THREE.MeshStandardMaterial({
    map: platTex.map,
    roughnessMap: platTex.roughnessMap,
    bumpMap: platTex.bumpMap,
    bumpScale: 0.06,
    metalness: 0.28,
    roughness: 0.44
  }));

  // TRUE STATION PLATFORM 1 sits on the -Z side directly underneath the steel canopy roof & BSW boards!
  const platDepth = 6.8;
  const platEdgeZ = -2.08;
  const platBackZ = platEdgeZ - platDepth;
  const platMesh = new THREE.Mesh(track(new THREE.BoxGeometry(worldSpan, TRAIN_SPEC.platformY, platDepth)), platMat);
  platMesh.position.set(worldMidX, TRAIN_SPEC.platformY / 2 - 0.05, platEdgeZ - platDepth / 2);
  platMesh.receiveShadow = true;
  scene.add(platMesh);

  // Yellow tactile safety edge along Platform 1
  const safetyLineBack = new THREE.Mesh(
    track(new THREE.BoxGeometry(worldSpan, 0.025, 0.26)),
    track(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.1, emissive: 0x713f12, emissiveIntensity: 0.18 }))
  );
  safetyLineBack.position.set(worldMidX, TRAIN_SPEC.platformY - 0.032, platEdgeZ - 0.55);
  scene.add(safetyLineBack);

  // Low foreground wet railway service apron (+Z camera side — no missing roof confusion, keeps crisp rain reflection!)
  const fgEdgeZ = 2.05;
  const fgDepth = 6.0;
  const fgApronMat = track(new THREE.MeshStandardMaterial({
    map: ballastTex.map,
    bumpMap: ballastTex.bumpMap,
    bumpScale: 0.1,
    roughnessMap: platTex.roughnessMap,
    color: 0x1e293b,
    metalness: 0.26,
    roughness: 0.52
  }));
  const fgApron = new THREE.Mesh(track(new THREE.BoxGeometry(worldSpan, 0.16, fgDepth)), fgApronMat);
  fgApron.position.set(worldMidX, 0.03, fgEdgeZ + fgDepth / 2);
  fgApron.receiveShadow = true;
  scene.add(fgApron);

  // Practical warm station lamps along Platform 1 (OHE masts & infinite catenary wires stream in open-world.js!)
  const lampGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xffe4a8 }));
  const lampHeadGeo = track(new THREE.BoxGeometry(0.85, 0.12, 0.35));

  for (let mx = -14; mx <= totalTrainLen + 18; mx += 22) {
    // Tall practical sodium station lamp behind the rake (creates gorgeous rim reflection in rain!)
    const lamp = new THREE.Mesh(lampHeadGeo, lampGlowMat);
    lamp.position.set(mx + 4.5, 6.2, -3.2);
    scene.add(lamp);

    const pLight = new THREE.PointLight(0xffcf86, 18, 30, 1.5);
    pLight.position.set(mx + 4.5, 5.8, -2.6);
    scene.add(pLight);
  }

  /* ==================== 4. INDIAN RAILWAYS STATION NAMEBOARDS: "BROWSER WINDOW (BSW)" ==================== */
  const boardFaceMat = track(new THREE.MeshStandardMaterial({
    map: stationBoardTex.map,
    emissive: 0xffffff,
    emissiveMap: stationBoardTex.emissiveMap,
    emissiveIntensity: 0.28,
    roughness: 0.34,
    metalness: 0.08
  }));
  const boardFrameMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.4 }));
  const boardGeo = track(new THREE.BoxGeometry(5.8, 1.82, 0.16));
  const boardMats = [boardFrameMat, boardFrameMat, boardFrameMat, boardFrameMat, boardFaceMat, boardFaceMat];
  const postGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 5.2, 12));

  // Hero station board right ahead of WAP-7 nose + elevated boards clearly visible above roofline down the station
  const boardSpots = [
    { x: -6.2, z: -3.2, y: 2.35, postH: 2.5, rotY: 0.28 },
    { x: 16,   z: -4.6, y: 5.15, postH: 5.2, rotY: 0 },
    { x: 64,   z: -4.6, y: 5.15, postH: 5.2, rotY: 0 },
    { x: 118,  z: -4.6, y: 5.15, postH: 5.2, rotY: 0 },
    { x: 170,  z: -4.6, y: 5.15, postH: 5.2, rotY: 0 }
  ];
  boardSpots.forEach(({ x, z, y, postH, rotY }) => {
    const signGroup = new THREE.Group();
    signGroup.position.set(x, 0.1, z);
    signGroup.rotation.y = rotY;

    const pGeo = postH === 5.2 ? postGeo : track(new THREE.CylinderGeometry(0.11, 0.13, postH, 12));
    const pL = new THREE.Mesh(pGeo, boardFrameMat);
    pL.position.set(-2.3, postH / 2, 0);
    const pR = new THREE.Mesh(pGeo, boardFrameMat);
    pR.position.set(2.3, postH / 2, 0);
    signGroup.add(pL, pR);

    const panel = new THREE.Mesh(boardGeo, boardMats);
    panel.position.set(0, y, 0);
    signGroup.add(panel);

    const glow = new THREE.PointLight(0xffe082, 5.5, 14, 2.0);
    glow.position.set(0, y + 0.9, 1.2);
    signGroup.add(glow);

    scene.add(signGroup);
  });

  /* ==================== 5. CONTINUOUS STATION CANOPY OVER PLATFORM 1 (-Z) ==================== */
  const canopyRoof = new THREE.Mesh(
    track(new THREE.BoxGeometry(worldSpan, 0.22, platDepth + 0.8)),
    track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.42 }))
  );
  canopyRoof.position.set(worldMidX, 7.6, (platEdgeZ + platBackZ) / 2);
  canopyRoof.rotation.x = 0.07;
  scene.add(canopyRoof);

  // Subtle station bench silhouettes standing on tiled Platform 1
  const benchMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.45 }));
  const benchGeo = track(new THREE.BoxGeometry(2.6, 0.48, 0.7));
  for (let bx = -10; bx <= totalTrainLen + 14; bx += 22) {
    const bench = new THREE.Mesh(benchGeo, benchMat);
    bench.position.set(bx, TRAIN_SPEC.platformY + 0.22, platEdgeZ - 3.6);
    scene.add(bench);
  }

  const ledTubeGeo = track(new THREE.BoxGeometry(11.5, 0.08, 0.14));
  const ledTubeMat = track(new THREE.MeshBasicMaterial({ color: 0xdbeafe }));
  for (let lx = -18; lx <= totalTrainLen + 20; lx += 16) {
    const tube = new THREE.Mesh(ledTubeGeo, ledTubeMat);
    tube.position.set(lx, 7.26, -3.55);
    scene.add(tube);

    const truss = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 7.4, 0.24)), mastMat);
    truss.position.set(lx, 3.8, -6.9);
    scene.add(truss);
  }

  /* ==================== 6. VINTAGE HERITAGE STREET LANTERNS (LEFT SIDE / FOREGROUND ROW) ==================== */
  const ironMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.82, roughness: 0.34 }));
  const bronzeMat = track(new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.76, roughness: 0.38 }));
  const amberGlassMat = track(new THREE.MeshPhysicalMaterial({
    color: 0xffd27a,
    emissive: 0xff9f2e,
    emissiveIntensity: 1.55,
    roughness: 0.14,
    metalness: 0.05,
    transparent: true,
    opacity: 0.9
  }));
  const bulbCoreMat = track(new THREE.MeshBasicMaterial({ color: 0xfff7d6 }));

  // Sculpted cast-iron Victorian pedestal + fluted column profile (LatheGeometry)
  const postProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.28, 0.12),
    new THREE.Vector2(0.20, 0.28),
    new THREE.Vector2(0.16, 0.75),
    new THREE.Vector2(0.21, 0.92),
    new THREE.Vector2(0.12, 1.08),
    new THREE.Vector2(0.09, 2.55),
    new THREE.Vector2(0.15, 2.70),
    new THREE.Vector2(0.08, 2.86),
    new THREE.Vector2(0.18, 3.02),
    new THREE.Vector2(0.0, 3.02)
  ];
  const lathePostGeo = track(new THREE.LatheGeometry(postProfile, 12));
  const lanternGlassGeo = track(new THREE.CylinderGeometry(0.32, 0.19, 0.56, 4));
  const lanternCapGeo = track(new THREE.ConeGeometry(0.45, 0.26, 4));
  const lanternKnobGeo = track(new THREE.SphereGeometry(0.075, 10, 10));
  const strutGeo = track(new THREE.CylinderGeometry(0.016, 0.016, 0.60, 6));
  const filamentGeo = track(new THREE.SphereGeometry(0.085, 8, 8));

  function buildVintageLantern(withLight = true) {
    const g = new THREE.Group();
    const post = new THREE.Mesh(lathePostGeo, ironMat);
    post.castShadow = true;
    g.add(post);

    // Tapered 4-sided amber glowing lantern housing
    const glass = new THREE.Mesh(lanternGlassGeo, amberGlassMat);
    glass.position.y = 3.32;
    glass.rotation.y = Math.PI / 4;
    g.add(glass);

    // 4 dark iron corner frame struts around lantern cage
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const strut = new THREE.Mesh(strutGeo, bronzeMat);
      strut.position.set(Math.cos(a) * 0.255, 3.32, Math.sin(a) * 0.255);
      strut.rotation.z = Math.cos(a) * -0.22;
      strut.rotation.x = Math.sin(a) * 0.22;
      g.add(strut);
    }

    // Inner twin glowing tungsten bulbs
    [-0.06, 0.06].forEach((bx) => {
      const bulb = new THREE.Mesh(filamentGeo, bulbCoreMat);
      bulb.position.set(bx, 3.34, 0);
      g.add(bulb);
    });

    // Stepped pyramid overhanging metal roof cap + top finial
    const cap = new THREE.Mesh(lanternCapGeo, ironMat);
    cap.position.y = 3.72;
    cap.rotation.y = Math.PI / 4;
    g.add(cap);

    const knob = new THREE.Mesh(lanternKnobGeo, ironMat);
    knob.position.y = 3.9;
    g.add(knob);

    if (withLight) {
      const glow = new THREE.PointLight(0xffb454, 15, 19, 1.75);
      glow.position.set(0, 3.32, 0);
      g.add(glow);
    }
    return g;
  }

  // Row along the left/foreground wet walkway framing the WAP-7 nose & receding down the rake
  const lanternXs = [-26, -15.5, -7.8, 12, 30, 48, 66, 84, 102, 120, 138, 156, 174, 192];
  lanternXs.forEach((lx, i) => {
    const lantern = buildVintageLantern(i < 5 || i % 2 === 0);
    lantern.position.set(lx, 0.11, 2.72);
    scene.add(lantern);
  });

  /* ==================== 7. COZY STATION SHOP ("CHAI & PY BOOKS") WITH DOORS, WINDOWS & STAFF ==================== */
  const shopTex = buildShopTextures();
  track(shopTex.frontMap); track(shopTex.frontEmissive);
  track(shopTex.signMap); track(shopTex.signEmissive);

  const shopWallMat = track(new THREE.MeshStandardMaterial({ color: 0x3b1e14, roughness: 0.72, metalness: 0.14 }));
  const shopInWallMat = track(new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.82 }));
  const shopFloorMat = track(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.78 }));
  const shopAwningMat = track(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45, metalness: 0.25 }));
  const shopTrimMat = track(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.38, metalness: 0.65 }));
  const brassMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.9 }));
  const woodShelfMat = track(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.52 }));
  const clearGlassMat = track(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe, transparent: true, opacity: 0.24, roughness: 0.06, metalness: 0.1, clearcoat: 1.0, depthWrite: false
  }));
  const warmBulbMat = track(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
  const skinMat = track(new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.62 }));
  const hairMat = track(new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 }));
  const chairMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.3 }));
  const shopSignMat = track(new THREE.MeshStandardMaterial({
    map: shopTex.signMap,
    emissive: 0xffffff,
    emissiveMap: shopTex.signEmissive,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.08
  }));

  const workers = []; // animated seated employees inside shops & ticket counter!
  const shopBookMeshes = [];
  let shopBookCtrl = null;

  function buildNotesBook() {
    const baseUrl = new URL('../../assets/notes_pages/', import.meta.url).href;
    const loader = new THREE.TextureLoader();
    const SPREADS = [
      ['cover.jpg', 'p02.jpg'],
      ['p26.jpg', 'p27.jpg'],
      ['p31.jpg', 'p32.jpg'],
      ['p34.jpg', 'p46.jpg'],
    ];
    const texCache = new Map();
    const loadPageTex = (file) => {
      if (texCache.has(file)) return texCache.get(file);
      const t = loader.load(baseUrl + file);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      track(t);
      texCache.set(file, t);
      return t;
    };
    SPREADS.flat().forEach(loadPageTex);

    const bookWrap = new THREE.Group();
    const leatherMat = track(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.62, metalness: 0.14 }));
    const edgeMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 }));

    // 1. Slanted brass book stand resting flush on counter top
    const standBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 0.03, 0.34)), brassMat);
    standBase.position.set(0, 0.015, 0.04); bookWrap.add(standBase);
    const standLip = new THREE.Mesh(track(new THREE.BoxGeometry(1.22, 0.07, 0.03)), brassMat);
    standLip.position.set(0, 0.055, 0.21); bookWrap.add(standLip);

    // 2. Open Hardcover Book tilted toward Platform 1 visitors
    const book = new THREE.Group();
    book.position.set(0, 0.44, 0.0);
    book.rotation.x = -0.34;
    bookWrap.add(book);

    const pW = 0.60, pH = 0.84; // matches 834:1179 PDF page aspect ratio!
    // Hardcover back boards + spine
    const coverBack = new THREE.Mesh(track(new THREE.BoxGeometry(pW * 2 + 0.14, pH + 0.08, 0.03)), leatherMat);
    coverBack.position.set(0, 0, -0.045); book.add(coverBack);
    const blockL = new THREE.Mesh(track(new THREE.BoxGeometry(pW, pH, 0.045)), edgeMat);
    blockL.position.set(-pW / 2 - 0.015, 0, -0.01); book.add(blockL);
    const blockR = new THREE.Mesh(track(new THREE.BoxGeometry(pW, pH, 0.045)), edgeMat);
    blockR.position.set(pW / 2 + 0.015, 0, -0.01); book.add(blockR);

    // Left & Right visible REAL PDF pages!
    const leftMat = track(new THREE.MeshStandardMaterial({ map: loadPageTex(SPREADS[0][0]), roughness: 0.72 }));
    const rightMat = track(new THREE.MeshStandardMaterial({ map: loadPageTex(SPREADS[0][1]), roughness: 0.72 }));
    const pageL = new THREE.Mesh(track(new THREE.PlaneGeometry(pW, pH)), leftMat);
    pageL.position.set(-pW / 2 - 0.015, 0, 0.015); book.add(pageL);
    const pageR = new THREE.Mesh(track(new THREE.PlaneGeometry(pW, pH)), rightMat);
    pageR.position.set(pW / 2 + 0.015, 0, 0.015); book.add(pageR);

    // Animated flipping leaf pivoted at center spine!
    const flipPivot = new THREE.Group();
    flipPivot.position.set(0, 0, 0.020);
    flipPivot.visible = false;
    book.add(flipPivot);
    const flipMatF = track(new THREE.MeshStandardMaterial({ map: loadPageTex(SPREADS[0][1]), roughness: 0.7, side: THREE.FrontSide }));
    const flipMatB = track(new THREE.MeshStandardMaterial({ map: loadPageTex(SPREADS[1][0]), roughness: 0.7, side: THREE.FrontSide }));
    const flipGeo = track(new THREE.PlaneGeometry(pW, pH));
    const flipF = new THREE.Mesh(flipGeo, flipMatF); flipF.position.set(pW / 2 + 0.01, 0, 0.002); flipPivot.add(flipF);
    const flipB = new THREE.Mesh(flipGeo, flipMatB); flipB.rotation.y = Math.PI; flipB.position.set(pW / 2 + 0.01, 0, -0.002); flipPivot.add(flipB);

    // Tag all interactive book meshes so clicking flips to the next real PDF spread!
    [coverBack, pageL, pageR].forEach((m) => {
      m.userData.isNotesBook = true;
      shopBookMeshes.push(m);
    });

    let spreadIdx = 0;
    let flipping = false;
    let flipT = 0;

    shopBookCtrl = {
      bookWrap,
      spreadCount: SPREADS.length,
      flipNext() {
        if (flipping) return spreadIdx;
        const nextIdx = (spreadIdx + 1) % SPREADS.length;
        flipMatF.map = loadPageTex(SPREADS[spreadIdx][1]);
        flipMatB.map = loadPageTex(SPREADS[nextIdx][0]);
        flipMatF.needsUpdate = true; flipMatB.needsUpdate = true;
        // Reveal upcoming right page underneath while leaf turns!
        rightMat.map = loadPageTex(SPREADS[nextIdx][1]); rightMat.needsUpdate = true;
        flipPivot.rotation.y = 0;
        flipPivot.visible = true;
        flipping = true; flipT = 0;
        spreadIdx = nextIdx;
        return spreadIdx;
      },
      update(dt) {
        if (!flipping) return;
        flipT += dt * 1.9;
        const p = Math.min(1, flipT);
        const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        flipPivot.rotation.y = -Math.PI * ease;
        if (p >= 1) {
          flipping = false;
          flipPivot.visible = false;
          leftMat.map = loadPageTex(SPREADS[spreadIdx][0]);
          leftMat.needsUpdate = true;
        }
      },
    };

    // 3. Closed companion stack copy showing the real cover.jpg flat beside the stand!
    const closedCoverMat = track(new THREE.MeshStandardMaterial({ map: loadPageTex('cover.jpg'), roughness: 0.55 }));
    const closedBook = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.56, 0.09, 0.78)),
      [edgeMat, edgeMat, closedCoverMat, leatherMat, edgeMat, leatherMat],
    );
    closedBook.position.set(-0.98, 0.045, 0.02);
    closedBook.rotation.y = 0.22;
    closedBook.castShadow = true;
    closedBook.userData.isNotesBook = true;
    shopBookMeshes.push(closedBook);
    bookWrap.add(closedBook);

    // Dedicated reading light right above the book pages
    const readLight = new THREE.PointLight(0xfffbeb, 6.5, 4.5, 1.5);
    readLight.position.set(-0.15, 1.15, 0.65);
    bookWrap.add(readLight);

    return bookWrap;
  }

  function buildSeatedEmployee({ shirtHex, apronHex = null, role = 'clerk', phase = 0 }) {
    const e = new THREE.Group();
    const shirtMat = makeFabricMat(shirtHex, { roughness: 0.68, sheen: 0.28 });
    const pantsMat = makeFabricMat(0x0f172a, { roughness: 0.80, sheen: 0.2 });
    const skinIdx = Math.abs(Math.floor(phase * 3)) % paxSkinHexes.length;
    const empSkinMat = plainSkinMats[skinIdx];

    // Ergonomic swivel office chair w/ armrests
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.50, 0.075, 0.48)), chairMat);
    seat.position.set(0, 0.52, -0.05); e.add(seat);
    const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.06, 0.50, 10)), handrailMat);
    stem.position.set(0, 0.25, -0.05); e.add(stem);
    const backRest = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.54, 0.07)), chairMat);
    backRest.position.set(0, 0.84, -0.27); e.add(backRest);
    [-0.25, 0.25].forEach((ax) => {
      const ar = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.04, 0.34)), chairMat);
      ar.position.set(ax, 0.68, -0.04); e.add(ar);
    });

    // Sculpted seated thighs
    const thighGeo = track(new THREE.CapsuleGeometry(0.082, 0.26, 6, 10));
    thighGeo.rotateX(Math.PI / 2);
    [-0.12, 0.12].forEach((lx) => {
      const thigh = new THREE.Mesh(thighGeo, pantsMat);
      thigh.position.set(lx, 0.60, 0.10); e.add(thigh);
    });

    // Upper body pivot (contoured shoulders, collar & optional apron)
    const upper = new THREE.Group();
    upper.position.set(0, 0.64, -0.02); e.add(upper);

    const torso = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.185, 0.30, 8, 14)), shirtMat);
    torso.scale.set(1.14, 1.0, 0.68);
    torso.position.y = 0.31; upper.add(torso);
    const collar = new THREE.Mesh(paxCollarGeo, shirtMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.59, 0.01); upper.add(collar);
    if (apronHex !== null) {
      const apronMat = makeFabricMat(apronHex, { roughness: 0.72, sheen: 0.3 });
      const apron = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.44, 0.035)), apronMat);
      apron.position.set(0, 0.25, 0.13); upper.add(apron);
    }

    // Neck + sculpted face-textured head w/ ears, hair & clerk eyeglasses!
    const neck = new THREE.Mesh(humanNeckGeo, empSkinMat);
    neck.position.set(0, 0.64, 0.01); upper.add(neck);
    const headGrp = buildSculptedHead({
      skinIdx,
      hairStyle: role === 'clerk' ? 3 : 2,
      hasGlasses: role === 'clerk',
      scale: 1.0,
    });
    headGrp.position.set(0, 0.80, 0.02); upper.add(headGrp);

    // Two articulated rounded arms with cuffs & sculpted hands
    const armGeo = track(new THREE.CapsuleGeometry(0.056, 0.32, 6, 10));
    armGeo.rotateX(Math.PI / 2);
    const armL = new THREE.Group(); armL.position.set(-0.24, 0.51, 0.02); upper.add(armL);
    const armR = new THREE.Group(); armR.position.set(0.24, 0.51, 0.02); upper.add(armR);
    [armL, armR].forEach((ag) => {
      const armMesh = new THREE.Mesh(armGeo, shirtMat);
      armMesh.position.set(0, -0.04, 0.18); ag.add(armMesh);
      const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.058, 12, 10)), empSkinMat);
      hand.scale.set(0.9, 0.78, 1.15);
      hand.position.set(0, -0.04, 0.39); ag.add(hand);
    });

    workers.push({ upper, headGrp, armL, armR, role, phase });
    return e;
  }

  function addPanelDoor(parent, x, z, h, w, panelMat, frameMat, handleMat) {
    // Frame (left, right, top)
    [-w / 2 - 0.04, w / 2 + 0.04].forEach((fx) => {
      const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, h + 0.08, 0.18)), frameMat);
      post.position.set(x + fx, h / 2, z); parent.add(post);
    });
    const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.16, 0.09, 0.18)), frameMat);
    lintel.position.set(x, h + 0.04, z); parent.add(lintel);
    // Solid lower door leaf + upper framed glass window
    const lower = new THREE.Mesh(track(new THREE.BoxGeometry(w, h * 0.50, 0.08)), panelMat);
    lower.position.set(x, h * 0.25, z); parent.add(lower);
    const upperFrame = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.10, 0.09)), panelMat);
    upperFrame.position.set(x, h - 0.05, z); parent.add(upperFrame);
    [-w / 2 + 0.05, w / 2 - 0.05].forEach((sx) => {
      const st = new THREE.Mesh(track(new THREE.BoxGeometry(0.10, h * 0.48, 0.09)), panelMat);
      st.position.set(x + sx, h * 0.74, z); parent.add(st);
    });
    const glass = new THREE.Mesh(track(new THREE.BoxGeometry(w - 0.20, h * 0.40, 0.03)), clearGlassMat);
    glass.position.set(x, h * 0.74, z); parent.add(glass);
    // Brass doorknob handle
    const knob = new THREE.Mesh(track(new THREE.SphereGeometry(0.048, 10, 8)), handleMat);
    knob.position.set(x - w / 2 + 0.14, h * 0.46, z + 0.075); parent.add(knob);
  }

  function buildStationShop(si = 0) {
    const g = new THREE.Group();
    const W = 7.2, H = 3.2, D = 3.1, t = 0.16;

    // Hollow floor, ceiling, back wall & side walls so you see RIGHT inside!
    const floor = new THREE.Mesh(track(new THREE.BoxGeometry(W, 0.10, D)), shopFloorMat);
    floor.position.set(0, 0.05, 0); g.add(floor);
    const ceil = new THREE.Mesh(track(new THREE.BoxGeometry(W, 0.14, D)), roofMat);
    ceil.position.set(0, H - 0.07, 0); g.add(ceil);
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(W, H, t)), shopInWallMat);
    back.position.set(0, H / 2, -D / 2 + t / 2); back.castShadow = true; g.add(back);
    [-W / 2 + t / 2, W / 2 - t / 2].forEach((sx) => {
      const sw = new THREE.Mesh(track(new THREE.BoxGeometry(t, H, D)), shopWallMat);
      sw.position.set(sx, H / 2, 0); sw.castShadow = true; g.add(sw);
    });

    // Front wall split around a BIG open serving window (x: -3.1..+1.55, y: 1.05..2.65) + staff DOOR (x: +2.35)!
    const fz = D / 2 - t / 2;
    const lowWall = new THREE.Mesh(track(new THREE.BoxGeometry(4.95, 1.05, t)), shopWallMat);
    lowWall.position.set(-1.12, 0.525, fz); g.add(lowWall);
    const header = new THREE.Mesh(track(new THREE.BoxGeometry(W, 0.55, t)), shopWallMat);
    header.position.set(0, 2.925, fz); g.add(header);
    const leftPier = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 1.60, t)), shopWallMat);
    leftPier.position.set(-3.32, 1.85, fz); g.add(leftPier);
    const midPier = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 2.65, t)), shopWallMat);
    midPier.position.set(1.56, 1.325, fz); g.add(midPier);
    const rightPier = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 2.65, t)), shopWallMat);
    rightPier.position.set(3.34, 1.325, fz); g.add(rightPier);

    // Window frame mullions & subtle open glass side panes (center stays open for serving chai!)
    [-1.55, 0.0].forEach((mx) => {
      const mull = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 1.60, 0.08)), shopTrimMat);
      mull.position.set(mx, 1.85, fz); g.add(mull);
    });
    const sidePaneL = new THREE.Mesh(track(new THREE.BoxGeometry(1.48, 1.56, 0.03)), clearGlassMat);
    sidePaneL.position.set(-2.32, 1.85, fz); g.add(sidePaneL);
    const sidePaneR = new THREE.Mesh(track(new THREE.BoxGeometry(1.30, 1.56, 0.03)), clearGlassMat);
    sidePaneR.position.set(0.70, 1.85, fz); g.add(sidePaneR);

    // Real half-glass entry DOOR on the right bay (x = +2.44)!
    addPanelDoor(g, 2.44, fz, 2.38, 1.18, woodShelfMat, shopTrimMat, brassMat);

    // Wooden serving counter shelf
    const counter = new THREE.Mesh(track(new THREE.BoxGeometry(5.2, 0.14, 0.72)), woodShelfMat);
    counter.position.set(-0.95, 1.06, fz + 0.18); g.add(counter);

    // Interior back-wall book shelves with colorful books + steaming brass chai kettle on counter!
    const bookColors = [0x38bdf8, 0xfacc15, 0xf43f5e, 0x4ade80, 0xa78bfa];
    [1.25, 1.85, 2.45].forEach((sy, ri) => {
      const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 0.07, 0.42)), woodShelfMat);
      shelf.position.set(-0.85, sy, -D / 2 + 0.36); g.add(shelf);
      for (let bi = 0; bi < 8; bi++) {
        const bk = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.18, 0.34, 0.24)),
          track(new THREE.MeshStandardMaterial({ color: bookColors[(bi + ri) % bookColors.length], roughness: 0.55 })),
        );
        bk.position.set(-2.8 + bi * 0.52, sy + 0.20, -D / 2 + 0.36); g.add(bk);
      }
    });
    // Brass chai samovar / kettle & stack of paper cups on serving ledge
    const kettle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.22, 0.42, 16)), brassMat);
    kettle.position.set(0.65, 1.34, fz + 0.06); g.add(kettle);
    const cup = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.045, 0.16, 12)), warmBulbMat);
    cup.position.set(0.15, 1.21, fz + 0.16); g.add(cup);

    // Hero shop gets the real clickable 3D "Python Programming Notes" book embedded with real PDF pages!
    if (si === 0) {
      const notesBook = buildNotesBook();
      notesBook.position.set(-1.95, 1.13, fz + 0.18);
      g.add(notesBook);
    }

    // Hanging warm pendant bulbs inside the shop
    [-1.6, 0.3].forEach((bx) => {
      const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.10, 12, 10)), warmBulbMat);
      bulb.position.set(bx, 2.55, 0.15); g.add(bulb);
    });

    // REAL SEATED SHOPKEEPER WORKING INSIDE!
    const keeper = buildSeatedEmployee({ shirtHex: 0xfef3c7, apronHex: 0x991b1b, role: 'chai', phase: si * 1.7 });
    keeper.position.set(-0.75, 0.10, 0.35);
    g.add(keeper);

    // Overhanging crimson awning roof tilted toward Platform 1 edge
    const awning = new THREE.Mesh(track(new THREE.BoxGeometry(7.8, 0.18, 1.85)), shopAwningMat);
    awning.position.set(0, 3.25, 2.05);
    awning.rotation.x = 0.24;
    g.add(awning);

    // Backlit "CHAI & PY BOOKS" signboard on top edge of awning
    const sign = new THREE.Mesh(track(new THREE.BoxGeometry(6.6, 1.35, 0.18)), [
      shopWallMat, shopWallMat, shopWallMat, shopWallMat, shopSignMat, shopWallMat
    ]);
    sign.position.set(0, 4.02, 1.48);
    g.add(sign);

    // Warm interior + spill lights illuminating both the shopkeeper inside and the snowy platform!
    const inLight = new THREE.PointLight(0xffcf86, 16, 10, 1.4);
    inLight.position.set(-0.7, 2.35, 0.25); g.add(inLight);
    const spill = new THREE.PointLight(0xffb454, 18, 20, 1.6);
    spill.position.set(0, 2.55, 2.65); g.add(spill);
    return g;
  }

  // Hero shop right behind WAP-7 / Platform 1 entry + second stall down the station!
  const shopMeshes = [];
  const shopSpots = [-12.5, 52, 134];
  shopSpots.forEach((sx, si) => {
    const shop = buildStationShop(si);
    shop.position.set(sx, TRAIN_SPEC.platformY, -6.2);
    shop.traverse((child) => {
      if (child.isMesh) {
        child.userData.isShop = true;
        child.userData.shopIndex = si;
        child.userData.shopX = sx;
        shopMeshes.push(child);
      }
    });
    scene.add(shop);
    // Warm rising chai steam drifting up into the cold snowfall
    steamEmitters.push(new THREE.Vector3(sx + 0.65, TRAIN_SPEC.platformY + 3.45, -4.7));
  });

  /* ==================== 8. INDIAN RAILWAYS TICKET COUNTER (UTS / PRS) WITH DOORS, WINDOWS & CLERKS ==================== */
  const tktTex = buildTicketCounterTextures();
  track(tktTex.frontMap); track(tktTex.frontEmissive);
  track(tktTex.signMap); track(tktTex.signEmissive);

  const tktWallMat = track(new THREE.MeshStandardMaterial({ color: 0x0f2942, roughness: 0.56, metalness: 0.28 }));
  const tktInWallMat = track(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.72 }));
  const tktTrimMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.78 }));
  const tktDoorMat = track(new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.42, metalness: 0.45 }));
  const tktScrMat = track(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
  const tktSignMat = track(new THREE.MeshStandardMaterial({
    map: tktTex.signMap,
    emissive: 0xffffff,
    emissiveMap: tktTex.signEmissive,
    emissiveIntensity: 0.62,
    roughness: 0.3,
    metalness: 0.12
  }));

  const ticketMeshes = [];
  const ticketX = -21.2;
  const tktGroup = new THREE.Group();
  tktGroup.position.set(ticketX, TRAIN_SPEC.platformY, -6.2);

  const TW = 6.4, TH = 3.2, TD = 3.0, Tt = 0.16;
  const tFz = TD / 2 - Tt / 2;

  // Hollow Ticket Office shell
  const tFloor = new THREE.Mesh(track(new THREE.BoxGeometry(TW, 0.10, TD)), chairMat);
  tFloor.position.set(0, 0.05, 0); tktGroup.add(tFloor);
  const tCeil = new THREE.Mesh(track(new THREE.BoxGeometry(TW, 0.14, TD)), roofMat);
  tCeil.position.set(0, TH - 0.07, 0); tktGroup.add(tCeil);
  const tBack = new THREE.Mesh(track(new THREE.BoxGeometry(TW, TH, Tt)), tktInWallMat);
  tBack.position.set(0, TH / 2, -TD / 2 + Tt / 2); tBack.castShadow = true; tktGroup.add(tBack);
  [-TW / 2 + Tt / 2, TW / 2 - Tt / 2].forEach((sx) => {
    const sw = new THREE.Mesh(track(new THREE.BoxGeometry(Tt, TH, TD)), tktWallMat);
    sw.position.set(sx, TH / 2, 0); sw.castShadow = true; tktGroup.add(sw);
  });

  // Front wall with 2 real glazed ticket windows (x = -1.78, +0.26) + staff DOOR (x = +2.25)!
  const tLow = new THREE.Mesh(track(new THREE.BoxGeometry(4.65, 1.05, Tt)), tktWallMat);
  tLow.position.set(-0.88, 0.525, tFz); tktGroup.add(tLow);
  const tHead = new THREE.Mesh(track(new THREE.BoxGeometry(TW, 0.65, Tt)), tktWallMat);
  tHead.position.set(0, 2.875, tFz); tktGroup.add(tHead);
  [-2.90, -0.76, 1.38, 3.00].forEach((px, pi) => {
    const pw = pi === 0 ? 0.60 : (pi === 1 ? 0.44 : (pi === 2 ? 0.42 : 0.40));
    const pier = new THREE.Mesh(track(new THREE.BoxGeometry(pw, pi >= 2 ? 2.55 : 1.55, Tt)), tktWallMat);
    pier.position.set(px, pi >= 2 ? 1.275 : 1.825, tFz); tktGroup.add(pier);
  });

  // Two clear glass ticket windows with stainless speaking pass-through frames
  [-1.78, 0.26].forEach((wx) => {
    const gPane = new THREE.Mesh(track(new THREE.BoxGeometry(1.58, 1.48, 0.03)), clearGlassMat);
    gPane.position.set(wx, 1.82, tFz); tktGroup.add(gPane);
    const sill = new THREE.Mesh(track(new THREE.BoxGeometry(1.66, 0.08, 0.46)), handrailMat);
    sill.position.set(wx, 1.06, tFz + 0.14); tktGroup.add(sill);
    // Curved pass-through notch frame at base of glass
    const slot = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.025, 8, 20, Math.PI)), handrailMat);
    slot.position.set(wx, 1.12, tFz + 0.03); tktGroup.add(slot);

    // Interior desk + glowing PRS monitor + keyboard
    const desk = new THREE.Mesh(track(new THREE.BoxGeometry(1.55, 0.08, 0.72)), woodShelfMat);
    desk.position.set(wx, 0.88, 0.72); tktGroup.add(desk);
    const mon = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.36, 0.05)), tktTrimMat);
    mon.position.set(wx + 0.34, 1.18, 0.86); mon.rotation.y = Math.PI - 0.25; tktGroup.add(mon);
    const scr = new THREE.Mesh(track(new THREE.PlaneGeometry(0.46, 0.28)), tktScrMat);
    scr.position.set(wx + 0.33, 1.18, 0.83); scr.rotation.y = Math.PI - 0.25; tktGroup.add(scr);
    const kb = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.03, 0.18)), tktTrimMat);
    kb.position.set(wx, 0.93, 0.62); tktGroup.add(kb);

    // Real animated ticket clerk seated in swivel chair!
    const clerk = buildSeatedEmployee({ shirtHex: 0x38bdf8, role: 'clerk', phase: wx * 1.3 });
    clerk.position.set(wx, 0.10, 0.10);
    tktGroup.add(clerk);
  });

  // Real glazed STAFF DOOR on right front bay (x = +2.22)!
  addPanelDoor(tktGroup, 2.22, tFz, 2.38, 1.14, tktDoorMat, tktTrimMat, brassMat);

  // Cool white tube light illuminating both clerks inside the booth!
  const tube = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 0.07, 0.14)), warmBulbMat);
  tube.position.set(-0.75, 2.72, 0.15); tktGroup.add(tube);
  const tktInLight = new THREE.PointLight(0xe0f2fe, 18, 11, 1.35);
  tktInLight.position.set(-0.75, 2.35, 0.35); tktGroup.add(tktInLight);

  const tktRoof = new THREE.Mesh(track(new THREE.BoxGeometry(7.0, 0.2, 1.75)), track(new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.4, metalness: 0.35 })));
  tktRoof.position.set(0, 3.26, 1.98);
  tktRoof.rotation.x = 0.2;
  tktGroup.add(tktRoof);

  const tktSign = new THREE.Mesh(track(new THREE.BoxGeometry(6.0, 1.32, 0.18)), [
    tktWallMat, tktWallMat, tktWallMat, tktWallMat, tktSignMat, tktWallMat
  ]);
  tktSign.position.set(0, 4.02, 1.48);
  tktGroup.add(tktSign);

  // Small stainless-steel queue divider railing out front (in front of windows only, leaving STAFF DOOR clear!)
  const qRailGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 8));
  qRailGeo.rotateZ(Math.PI / 2);
  const qRail = new THREE.Mesh(qRailGeo, handrailMat);
  qRail.position.set(-0.76, 0.85, 2.35);
  tktGroup.add(qRail);
  [-2.35, -0.76, 0.82].forEach((qx) => {
    const qp = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8)), handrailMat);
    qp.position.set(qx, 0.45, 2.35);
    tktGroup.add(qp);
  });

  const tktLight = new THREE.PointLight(0x7dd3fc, 14, 18, 1.65);
  tktLight.position.set(0, 2.55, 2.45);
  tktGroup.add(tktLight);

  tktGroup.traverse((child) => {
    if (child.isMesh) {
      child.userData.isTicket = true;
      child.userData.ticketX = ticketX;
      ticketMeshes.push(child);
    }
  });
  scene.add(tktGroup);

  /* ==================== 9. LAZY CHUNK-STREAMED PERLIN NOISE OPEN WORLD + INFINITE RAIL TRACKS ==================== */
  const openWorld = buildOpenWorld(scene, {
    initialX: -12,
    initialZ: 0,
    trackAssets: {
      railGauge: TRAIN_SPEC.railGauge,
      railY: TRAIN_SPEC.railY,
      ballastMat,
      sleeperMat,
      railMat,
      wireMat,
      mastMat,
    },
  });

  /* ==================== 9B. MOUNTAIN TUNNEL & UNDERWATER GLASS TUNNEL ==================== */
  const tunnels = buildTunnels(scene);

  /* ==================== 10. REAL 3D PEOPLE ON PLATFORM 1 (QUEUE, SHOPPERS & WALKERS) ==================== */
  const walkers = [];
  const coatPalette = [0xdc2626, 0x2563eb, 0x059669, 0xd97706, 0x7c3aed, 0x0f766e, 0xe11d48, 0x334155];
  const bagMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 }));

  let personSerial = 0;
  function buildPlatformPerson({ coatHex, hasBag = false, hasSuitcase = false, hatHex = null }) {
    const pid = personSerial++;
    const p = new THREE.Group();
    const coatMat = makeFabricMat(coatHex, { roughness: 0.76, sheen: 0.48 });
    const pantMat = makeFabricMat(pid % 2 === 0 ? 0x1e293b : 0x2c2a29, { roughness: 0.84, sheen: 0.22 });
    const bootMat = track(new THREE.MeshStandardMaterial({ color: pid % 3 === 0 ? 0x3b2314 : 0x111827, roughness: 0.42, metalness: 0.12 }));
    const skinIdx = pid % paxSkinHexes.length;
    const pSkinMat = plainSkinMats[skinIdx];
    const legGeo = track(new THREE.CapsuleGeometry(0.072, 0.54, 6, 10));
    const shoeGeo = track(new THREE.BoxGeometry(0.11, 0.08, 0.22));
    const armGeo = track(new THREE.CapsuleGeometry(0.052, 0.36, 6, 10));
    const handGeo = track(new THREE.SphereGeometry(0.048, 10, 8));

    // Articulated sculpted walking legs + leather boots/sneakers
    const legL = new THREE.Group(); legL.position.set(-0.105, 0.76, 0); p.add(legL);
    const legR = new THREE.Group(); legR.position.set(0.105, 0.76, 0); p.add(legR);
    [legL, legR].forEach((lg) => {
      const m = new THREE.Mesh(legGeo, pantMat);
      m.position.y = -0.34; m.castShadow = true; lg.add(m);
      const boot = new THREE.Mesh(shoeGeo, bootMat);
      boot.position.set(0, -0.71, 0.045); boot.castShadow = true; lg.add(boot);
    });

    // Contoured wool winter coat torso + flared coat hem + dark zipper placket + cozy scarf
    const torso = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.185, 0.36, 8, 14)), coatMat);
    torso.scale.set(1.12, 1.0, 0.68);
    torso.position.y = 1.12; torso.castShadow = true; p.add(torso);
    const skirt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.20, 0.23, 0.28, 14)), coatMat);
    skirt.scale.set(1.02, 1.0, 0.68);
    skirt.position.y = 0.86; skirt.castShadow = true; p.add(skirt);
    const zip = new THREE.Mesh(track(new THREE.BoxGeometry(0.018, 0.62, 0.02)), bootMat);
    zip.position.set(0, 1.06, 0.138); p.add(zip);
    const scarfMat = makeFabricMat(hatHex || (pid % 2 === 0 ? 0x991b1b : 0x334155), { roughness: 0.9, sheen: 0.55 });
    const scarf = new THREE.Mesh(track(new THREE.TorusGeometry(0.105, 0.036, 8, 14)), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 1.43, 0.01); p.add(scarf);

    // Tapered neck + sculpted realistic face-textured head w/ ears, nose, hair/beanie & glasses
    const neck = new THREE.Mesh(humanNeckGeo, pSkinMat);
    neck.position.set(0, 1.48, 0); p.add(neck);
    const head = buildSculptedHead({
      skinIdx,
      hairStyle: pid % 4,
      hatHex,
      hasGlasses: pid % 5 === 2,
      scale: 0.96,
    });
    head.position.set(0, 1.66, 0.01); p.add(head);

    // Rounded swinging arms + sculpted skin hands
    const armL = new THREE.Group(); armL.position.set(-0.245, 1.38, 0); p.add(armL);
    const armR = new THREE.Group(); armR.position.set(0.245, 1.38, 0); p.add(armR);
    [armL, armR].forEach((ag) => {
      const am = new THREE.Mesh(armGeo, coatMat);
      am.position.y = -0.22; am.castShadow = true; ag.add(am);
      const hand = new THREE.Mesh(handGeo, pSkinMat);
      hand.position.y = -0.46; ag.add(hand);
    });

    if (hasBag) {
      const bp = new THREE.Mesh(track(new THREE.BoxGeometry(0.29, 0.39, 0.16)), makeFabricMat(0x1e293b, { roughness: 0.65, sheen: 0.15 }));
      bp.position.set(0, 1.15, -0.19); bp.castShadow = true; p.add(bp);
      const pocket = new THREE.Mesh(track(new THREE.BoxGeometry(0.21, 0.16, 0.04)), makeFabricMat(0x0f172a, { roughness: 0.6 }));
      pocket.position.set(0, 1.07, -0.28); p.add(pocket);
    }
    if (hasSuitcase) {
      const cMat = track(new THREE.MeshPhysicalMaterial({ color: pid % 2 === 0 ? 0x0369a1 : 0x7f1d1d, roughness: 0.34, metalness: 0.25, clearcoat: 0.5 }));
      const caseMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.48, 0.34)), cMat);
      caseMesh.position.set(0.37, 0.28, 0.10); caseMesh.castShadow = true; p.add(caseMesh);
      const handle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6)), handrailMat);
      handle.position.set(0.37, 0.68, 0.10); p.add(handle);
      [-0.10, 0.10].forEach((wz) => {
        const wh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 10)), bootMat);
        wh.rotation.z = Math.PI / 2;
        wh.position.set(0.37, 0.036, 0.10 + wz); p.add(wh);
      });
    }

    return { group: p, legL, legR, armL, armR, head };
  }

  // Ticket counter queue (3 waiting passengers facing the booking windows!)
  [-22.8, -21.2, -19.8].forEach((qx, qi) => {
    const person = buildPlatformPerson({ coatHex: coatPalette[qi], hasBag: qi === 0, hasSuitcase: qi === 2, hatHex: qi === 1 ? 0xfacc15 : null });
    person.group.position.set(qx, TRAIN_SPEC.platformY, -3.42);
    person.group.rotation.y = Math.PI; // facing ticket booth (-Z)
    scene.add(person.group);
    walkers.push({ ...person, walking: false, phase: qi * 1.4 });
  });

  // Shoppers at Hero "CHAI & PY BOOKS" (one admiring the real PDF book!)
  [
    { x: -14.4, z: -3.55, hasBag: true },
    { x: -12.0, z: -3.48, hasSuitcase: true },
    { x: -10.3, z: -3.55, hatHex: 0xef4444 },
  ].forEach((sp, si) => {
    const person = buildPlatformPerson({ coatHex: coatPalette[(si + 3) % coatPalette.length], hasBag: sp.hasBag, hasSuitcase: sp.hasSuitcase, hatHex: sp.hatHex || null });
    person.group.position.set(sp.x, TRAIN_SPEC.platformY, sp.z);
    person.group.rotation.y = Math.PI + (si === 0 ? -0.25 : 0.15);
    scene.add(person.group);
    walkers.push({ ...person, walking: false, phase: si * 1.9 + 0.5 });
  });

  // 12 Animated Walking Passengers strolling along Platform 1!
  for (let i = 0; i < 12; i++) {
    const minX = -30 + i * 15;
    const maxX = minX + 18;
    const dir = i % 2 === 0 ? 1 : -1;
    const startX = minX + 4 + (i % 3) * 4;
    const zLane = i % 2 === 0 ? -3.05 : -2.85;
    const person = buildPlatformPerson({
      coatHex: coatPalette[i % coatPalette.length],
      hasBag: i % 3 === 0,
      hasSuitcase: i % 4 === 1,
      hatHex: i % 3 === 2 ? 0xf59e0b : null,
    });
    person.group.position.set(startX, TRAIN_SPEC.platformY, zLane);
    person.group.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(person.group);
    walkers.push({ ...person, walking: true, x: startX, minX, maxX, dir, speed: 0.72 + (i % 3) * 0.22, phase: i * 0.85 });
  }

  return {
    rakeGroup,
    wheelSets,
    coachMeshes,
    doorMeshes,
    doorAnimEntries,
    shopMeshes,
    shopSpots,
    shopBookMeshes,
    shopBookCtrl,
    ticketMeshes,
    ticketX,
    workers,
    walkers,
    coachPassengers,
    openWorld,
    tunnels,
    coachPositions,
    steamEmitters,
    totalTrainLen,
    platformBounds: { midX: worldMidX, span: worldSpan, y: 0.12, zCenter: fgEdgeZ + fgDepth / 2, depth: fgDepth },
    pantographSpark,
    tailLampLight,
    dispose() {
      tunnels.dispose();
      openWorld.dispose();
      disposables.forEach((d) => { try { d.dispose(); } catch {} });
    }
  };
}
