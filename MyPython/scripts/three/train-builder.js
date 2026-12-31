import * as THREE from 'three';
import { COACHES, TRAIN_SPEC } from './coaches.data.js';
import {
  buildBallastTextures,
  buildPlatformTextures,
  buildCoachSideTextures,
  buildEngineSideTextures,
  buildStationBoardTextures,
  buildCoachLabelTexture,
  buildShopTextures,
  buildTicketCounterTextures,
  buildTailXTexture
} from './pbr-textures.js';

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

      const sideMat = track(new THREE.MeshPhysicalMaterial({
        map: cTex.map,
        roughnessMap: cTex.roughnessMap,
        bumpMap: cTex.bumpMap,
        bumpScale: 0.055,
        emissive: 0xffffff,
        emissiveMap: cTex.emissiveMap,
        emissiveIntensity: coach.kind === 'freight' ? 0.55 : 1.3,
        metalness: coach.kind === 'freight' ? 0.62 : 0.44,
        roughness: 0.45,
        clearcoat: coach.kind === 'freight' ? 0.25 : 0.72,
        clearcoatRoughness: 0.2
      }));
      const endMat = track(new THREE.MeshStandardMaterial({ color: coach.body, metalness: 0.45, roughness: 0.36 }));

      const body = new THREE.Mesh(track(new THREE.BoxGeometry(len, bh, bw)), [
        endMat, endMat, roofMat, bogieMat, sideMat, sideMat
      ]);
      body.position.set(0, bodyBottomY + bh / 2, 0);
      body.castShadow = true;
      body.receiveShadow = true;
      unit.add(body);

      // Roof geometry per coach kind
      if (coach.kind === 'vistadome') {
        const domeGeo = getRoofGeo(len - 0.6, bw - 0.14, 0.68);
        const domeMat = track(new THREE.MeshPhysicalMaterial({
          color: 0xbae6fd,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.32,
          transparent: true,
          opacity: 0.52,
          metalness: 0.1,
          roughness: 0.05,
          clearcoat: 1.0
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

  /* ==================== 2. BALLAST, INSTANCED SLEEPERS & DUAL STEEL RAILS ==================== */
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
  const ballastBed = new THREE.Mesh(track(new THREE.BoxGeometry(worldSpan, 0.24, 5.4)), ballastMat);
  ballastBed.position.set(worldMidX, 0.02, 0);
  ballastBed.receiveShadow = true;
  scene.add(ballastBed);

  // Ground dark terrain apron extending behind track
  const groundMat = track(new THREE.MeshStandardMaterial({ color: 0x070c16, roughness: 0.88, metalness: 0.15 }));
  const groundApron = new THREE.Mesh(track(new THREE.PlaneGeometry(worldSpan + 90, 120)), groundMat);
  groundApron.rotation.x = -Math.PI / 2;
  groundApron.position.set(worldMidX, -0.08, -16);
  groundApron.receiveShadow = true;
  scene.add(groundApron);

  // Instanced concrete sleepers
  const sleeperSpacing = 0.85;
  const sleeperCount = Math.floor(worldSpan / sleeperSpacing);
  const sleeperInst = new THREE.InstancedMesh(track(new THREE.BoxGeometry(0.28, 0.14, 2.55)), sleeperMat, sleeperCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < sleeperCount; i++) {
    dummy.position.set(worldStartX + i * sleeperSpacing, 0.14, 0);
    dummy.updateMatrix();
    sleeperInst.setMatrixAt(i, dummy.matrix);
  }
  sleeperInst.receiveShadow = true;
  scene.add(sleeperInst);

  // Dual steel rails
  const railGeo = track(new THREE.BoxGeometry(worldSpan, 0.13, 0.095));
  [-TRAIN_SPEC.railGauge / 2, TRAIN_SPEC.railGauge / 2].forEach((zOff) => {
    const r = new THREE.Mesh(railGeo, railMat);
    r.position.set(worldMidX, TRAIN_SPEC.railY, zOff);
    scene.add(r);
  });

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

  // Subtle empty adjacent Track 2 rails in foreground so camera side feels like an active monsoon rail yard!
  [-3.85, -3.85 - TRAIN_SPEC.railGauge].forEach((zOff) => {
    const r2 = new THREE.Mesh(railGeo, railMat);
    r2.position.set(worldMidX, 0.14, -zOff);
    scene.add(r2);
  });

  // Overhead catenary contact wire + steel OHE masts + practical warm station lamps
  const contactWireY = 5.64;
  const contactWire = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, worldSpan, 6)), wireMat);
  contactWire.rotation.z = Math.PI / 2;
  contactWire.position.set(worldMidX, contactWireY, 0);
  scene.add(contactWire);

  const catWire = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, worldSpan, 6)), wireMat);
  catWire.rotation.z = Math.PI / 2;
  catWire.position.set(worldMidX, contactWireY + 0.65, 0);
  scene.add(catWire);

  const lampGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xffe4a8 }));
  const mastGeo = track(new THREE.BoxGeometry(0.24, 7.2, 0.24));
  const armGeo = track(new THREE.BoxGeometry(0.14, 0.14, 3.6));
  const lampHeadGeo = track(new THREE.BoxGeometry(0.85, 0.12, 0.35));

  for (let mx = -14; mx <= totalTrainLen + 18; mx += 22) {
    // Behind-track OHE portal mast
    const mast = new THREE.Mesh(mastGeo, mastMat);
    mast.position.set(mx, 3.5, -2.9);
    scene.add(mast);

    const arm = new THREE.Mesh(armGeo, mastMat);
    arm.position.set(mx, contactWireY + 0.35, -1.35);
    scene.add(arm);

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

  /* ==================== 7. COZY STATION SHOP ("CHAI & PY BOOKS") ON PLATFORM 1 (-Z) ==================== */
  const shopTex = buildShopTextures();
  track(shopTex.frontMap); track(shopTex.frontEmissive);
  track(shopTex.signMap); track(shopTex.signEmissive);

  const shopWallMat = track(new THREE.MeshStandardMaterial({ color: 0x3b1e14, roughness: 0.72, metalness: 0.14 }));
  const shopAwningMat = track(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45, metalness: 0.25 }));
  const shopFrontMat = track(new THREE.MeshStandardMaterial({
    map: shopTex.frontMap,
    emissive: 0xffffff,
    emissiveMap: shopTex.frontEmissive,
    emissiveIntensity: 0.85,
    roughness: 0.22,
    metalness: 0.12
  }));
  const shopSignMat = track(new THREE.MeshStandardMaterial({
    map: shopTex.signMap,
    emissive: 0xffffff,
    emissiveMap: shopTex.signEmissive,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.08
  }));

  function buildStationShop() {
    const g = new THREE.Group();
    // Main kiosk cabin
    const cabin = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 3.2, 3.1)), [
      shopWallMat, shopWallMat, roofMat, shopWallMat, shopFrontMat, shopWallMat
    ]);
    cabin.position.y = 1.6;
    cabin.castShadow = true;
    g.add(cabin);

    // Overhanging crimson awning roof tilted toward Platform 1 edge
    const awning = new THREE.Mesh(track(new THREE.BoxGeometry(7.8, 0.18, 1.85)), shopAwningMat);
    awning.position.set(0, 3.25, 2.05);
    awning.rotation.x = 0.24;
    g.add(awning);

    // Wooden serving counter shelf
    const counter = new THREE.Mesh(track(new THREE.BoxGeometry(7.4, 0.14, 0.65)), track(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.52 })));
    counter.position.set(0, 1.06, 1.82);
    g.add(counter);

    // Backlit "CHAI & PY BOOKS" signboard on top edge of awning
    const sign = new THREE.Mesh(track(new THREE.BoxGeometry(6.6, 1.35, 0.18)), [
      shopWallMat, shopWallMat, shopWallMat, shopWallMat, shopSignMat, shopWallMat
    ]);
    sign.position.set(0, 4.02, 1.48);
    g.add(sign);

    // Warm golden spill light illuminating the snowy platform in front of the stall
    const spill = new THREE.PointLight(0xffb454, 18, 20, 1.6);
    spill.position.set(0, 2.55, 2.55);
    g.add(spill);
    return g;
  }

  // Hero shop right behind WAP-7 / Platform 1 entry + second stall down the station!
  const shopMeshes = [];
  const shopSpots = [-12.5, 52, 134];
  shopSpots.forEach((sx, si) => {
    const shop = buildStationShop();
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
    steamEmitters.push(new THREE.Vector3(sx + 1.8, TRAIN_SPEC.platformY + 3.45, -4.7));
  });

  /* ==================== 8. INDIAN RAILWAYS TICKET COUNTER (UTS / PRS) ON PLATFORM 1 ==================== */
  const tktTex = buildTicketCounterTextures();
  track(tktTex.frontMap); track(tktTex.frontEmissive);
  track(tktTex.signMap); track(tktTex.signEmissive);

  const tktWallMat = track(new THREE.MeshStandardMaterial({ color: 0x0f2942, roughness: 0.56, metalness: 0.28 }));
  const tktFrontMat = track(new THREE.MeshStandardMaterial({
    map: tktTex.frontMap,
    emissive: 0xffffff,
    emissiveMap: tktTex.frontEmissive,
    emissiveIntensity: 0.78,
    roughness: 0.22,
    metalness: 0.22
  }));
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

  const tktBody = new THREE.Mesh(track(new THREE.BoxGeometry(6.4, 3.2, 3.0)), [
    tktWallMat, tktWallMat, roofMat, tktWallMat, tktFrontMat, tktWallMat
  ]);
  tktBody.position.y = 1.6;
  tktBody.castShadow = true;
  tktGroup.add(tktBody);

  const tktRoof = new THREE.Mesh(track(new THREE.BoxGeometry(7.0, 0.2, 1.75)), track(new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.4, metalness: 0.35 })));
  tktRoof.position.set(0, 3.26, 1.98);
  tktRoof.rotation.x = 0.2;
  tktGroup.add(tktRoof);

  const tktSign = new THREE.Mesh(track(new THREE.BoxGeometry(6.0, 1.32, 0.18)), [
    tktWallMat, tktWallMat, tktWallMat, tktWallMat, tktSignMat, tktWallMat
  ]);
  tktSign.position.set(0, 4.02, 1.48);
  tktGroup.add(tktSign);

  // Small stainless-steel queue divider railing out front
  const qRailGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 4.2, 8));
  qRailGeo.rotateZ(Math.PI / 2);
  const qRail = new THREE.Mesh(qRailGeo, handrailMat);
  qRail.position.set(0, 0.85, 2.35);
  tktGroup.add(qRail);
  [-1.9, 0, 1.9].forEach((qx) => {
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

  return {
    rakeGroup,
    wheelSets,
    coachMeshes,
    doorMeshes,
    doorAnimEntries,
    shopMeshes,
    shopSpots,
    ticketMeshes,
    ticketX,
    coachPositions,
    steamEmitters,
    totalTrainLen,
    platformBounds: { midX: worldMidX, span: worldSpan, y: 0.12, zCenter: fgEdgeZ + fgDepth / 2, depth: fgDepth },
    pantographSpark,
    tailLampLight,
    dispose() {
      disposables.forEach((d) => { try { d.dispose(); } catch {} });
    }
  };
}
