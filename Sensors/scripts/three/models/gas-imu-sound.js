import * as THREE from 'three';
import {
  makePcbPair,
  makeStainlessWeavePair,
  makeCanvasTex,
  addPinHotspot,
} from '../textures.js';
import {
  goldMat,
  tinMat,
  brassMat,
  darkEpoxyMat,
  makeBrushedMat,
  makePcbBoard,
  addMountingHole,
  makeSmdIc,
  makeSmdPart,
  makeSmdLed,
  makeBlueTrimpot3296,
  makeBlueCrossTrimpot,
  makeElectrolyticCap,
  makePinHeader,
} from '../parts.js';
import { SENSORS } from '../../data/sensors.data.js';

/** 8. MQ-135 Air Quality / Gas Sensor — exact 1:1 recreation matching reference photo (front + populated back!) */
export function buildMq135(scene, hotspots) {
  const g = new THREE.Group();

  const frontPair = makePcbPair('#0d5ea6', '', '', {
    w: 512, h: 768,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.18)',
    extraDraw: (ctx, w, h) => {
      // Pin solder pads along bottom edge (-Y)
      ctx.fillStyle = '#fef9c3';
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('VCC  GND  DO  AO', w * 0.5, h * 0.90);
    },
  });
  const backPair = makePcbPair('#0b5598', '', '', {
    w: 512, h: 768,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.16)',
    extraDraw: (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.font = '800 34px "JetBrains Mono", monospace';
      ctx.fillText('FC-22', w * 0.5, h * 0.34);
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.fillText('MQ-135', w * 0.5, h * 0.42);
      ctx.fillStyle = '#fef9c3';
      ctx.font = '800 28px "JetBrains Mono", monospace';
      ctx.fillText('AO  DO  GND  VCC', w * 0.5, h * 0.91);
      // White outline rectangles for top SMD passives on back
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 4;
      [0.24, 0.42, 0.60, 0.78].forEach((rx) => {
        ctx.strokeRect(w * rx - 24, h * 0.08, 48, 86);
      });
    },
  });

  // Elongated cobalt-blue FR4 PCB lying flat on workbench (+Y = top/sensor, -Y = header pins)
  const pcb = makePcbBoard(1.88, 2.95, 0.13, frontPair, backPair);
  pcb.rotation.x = -Math.PI / 2;
  g.add(pcb);

  // Subtle presentation tilt so students immediately see the stamped "MQ-135" chrome ring & dome!
  g.rotation.x = 0.28;
  g.rotation.y = -0.52;

  // 4 corner M2 mounting holes (exact match to photo!)
  [[-0.74, 1.26], [0.74, 1.26], [-0.74, -1.26], [0.74, -1.26]].forEach(([mx, my]) =>
    addMountingHole(pcb, mx, my, 0.068, 0.145, 0.09)
  );

  // --- TOP / FRONT: Iconic MQ-135 Cylindrical Gas Sensor Assembly ---
  const mqPos = [0, 0.36, 0.07];

  // Dark molded bakelite internal base plate + 6 through-hole silver leads poking out the BACK!
  const bakelite = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.80, 0.14, 40),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.42 })
  );
  bakelite.rotation.x = Math.PI / 2;
  bakelite.position.set(mqPos[0], mqPos[1], 0.13);
  pcb.add(bakelite);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const lx = mqPos[0] + Math.cos(a) * 0.46;
    const ly = mqPos[1] + Math.sin(a) * 0.46;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.56, 10), tinMat());
    leg.rotation.x = Math.PI / 2;
    leg.position.set(lx, ly, -0.06); // extends cleanly out the rear PCB!
    pcb.add(leg);
    const fillet = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.06, 12), tinMat());
    fillet.rotation.x = -Math.PI / 2;
    fillet.position.set(lx, ly, -0.085);
    pcb.add(fillet);
  }

  // Internal realistic white alumina ceramic tube + glowing helical nichrome heater coil!
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.62, 24),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.58 })
  );
  tube.rotation.x = Math.PI / 2;
  tube.position.set(mqPos[0], mqPos[1], 0.48);
  pcb.add(tube);
  const coilMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.0, roughness: 0.26 });
  const coil = new THREE.Mesh(new THREE.TorusKnotGeometry(0.24, 0.042, 64, 10, 2, 5), coilMat);
  coil.position.set(mqPos[0], mqPos[1], 0.52);
  pcb.add(coil);

  // Stamped shiny chrome stainless lower collar ring with curved "MQ-135" black side lettering!
  const capGrp = new THREE.Group();
  const collarSideTex = makeCanvasTex(1024, 192, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#eef2f6');
    grad.addColorStop(0.5, '#cbd5e1');
    grad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Subtle brushed horizontal polish
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
    // Authentic stamped black "MQ-135" marking visible from front-left!
    ctx.fillStyle = '#111827';
    ctx.font = '800 92px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MQ-135', w * 0.25, h * 0.54);
    ctx.fillText('MQ-135', w * 0.75, h * 0.54);
  });
  const collarSideMat = new THREE.MeshStandardMaterial({
    map: collarSideTex,
    metalness: 0.88,
    roughness: 0.22,
    transparent: true,
    opacity: 1.0,
  });
  const collarTopMat = makeBrushedMat('#e5eaf0', 0.16, 0.96);
  collarTopMat.transparent = true;

  // Rolled upper & lower stainless bezel shoulders + cylinder sidewall
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.84, 0.38, 48, 1, true),
    collarSideMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.z = 0.22;
  capGrp.add(collar);
  const shoulder = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.095, 16, 48), collarTopMat);
  shoulder.position.z = 0.39;
  capGrp.add(shoulder);
  const lowerLip = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.06, 14, 48), collarTopMat);
  lowerLip.position.z = 0.04;
  capGrp.add(lowerLip);

  // Iconic slightly-tapered domed 100-mesh stainless wire gauze cap (LatheGeometry!)
  const weavePair = makeStainlessWeavePair();
  const meshMat = new THREE.MeshStandardMaterial({
    map: weavePair.map,
    bumpMap: weavePair.bumpMap,
    bumpScale: 0.03,
    metalness: 0.78,
    roughness: 0.38,
    transparent: true,
    opacity: 1.0,
  });
  const domePts = [
    new THREE.Vector2(0.68, 0.40),
    new THREE.Vector2(0.66, 0.72),
    new THREE.Vector2(0.60, 0.96),
    new THREE.Vector2(0.46, 1.12),
    new THREE.Vector2(0.24, 1.19),
    new THREE.Vector2(0.0, 1.21),
  ];
  const meshDome = new THREE.Mesh(new THREE.LatheGeometry(domePts, 48), meshMat);
  meshDome.rotation.x = Math.PI / 2;
  meshDome.castShadow = true;
  capGrp.add(meshDome);

  capGrp.position.set(mqPos[0], mqPos[1], 0.06);
  pcb.add(capGrp);

  // Front edge 4 shiny solder fillets where the right-angle header enters!
  [-0.45, -0.15, 0.15, 0.45].forEach((sx) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.09, 14), tinMat());
    f.rotation.x = Math.PI / 2;
    f.position.set(sx, -1.04, 0.105);
    pcb.add(f);
  });

  // --- POPULATED BACK SIDE (matches upper-left inset of user's reference photo!) ---
  const pot = makeBlueCrossTrimpot(1.06);
  pot.rotation.y = Math.PI;
  pot.position.set(-0.34, -0.62, -0.165);
  pcb.add(pot);

  const ic = makeSmdIc(0.54, 0.38, 0.10, 4, 'LM393', '');
  ic.rotation.y = Math.PI;
  ic.position.set(0.38, -0.62, -0.12);
  pcb.add(ic);

  // Top back edge: 3 resistors + 1 tan MLCC ceramic cap
  [-0.44, -0.15, 0.15, 0.44].forEach((rx, i) => {
    const smd = makeSmdPart(i === 3 ? 'cap' : 'res', 1.35);
    smd.rotation.z = Math.PI / 2;
    smd.position.set(rx, 1.06, -0.10);
    pcb.add(smd);
  });

  // Dual SMD indicator LEDs on back side (PWR green + DO red alarm)
  const pwrLed = makeSmdLed(0x22c55e, true);
  pwrLed.group.rotation.y = Math.PI;
  pwrLed.group.scale.setScalar(1.3);
  pwrLed.group.position.set(-0.42, -0.10, -0.09); pcb.add(pwrLed.group);
  const alarmLed = makeSmdLed(0xfb7185, false);
  alarmLed.group.rotation.y = Math.PI;
  alarmLed.group.scale.setScalar(1.3);
  alarmLed.group.position.set(0.42, -0.10, -0.09); pcb.add(alarmLed.group);

  // Right-angle 4-pin male header extending straight off bottom edge (-Y on pcb = +Z front)
  const hdrBlock = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.22, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.55 })
  );
  hdrBlock.position.set(0, -1.24, -0.18);
  pcb.add(hdrBlock);
  SENSORS.mq2.pins.forEach((p, i) => {
    const px = -0.45 + i * 0.30;
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), tinMat());
    pin.position.set(px, -1.62, -0.18);
    pcb.add(pin);
    // Tiny vertical stub linking PCB pad to right-angle bend
    const stub = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.24), tinMat());
    stub.position.set(px, -1.24, -0.05);
    pcb.add(stub);
    hotspots.push(addPinHotspot(pcb, [px, -2.06, -0.18], p, p.col));
  });

  // Gas / smoke translucent cloud puffs drifting over dome
  const puffs = Array.from({ length: 14 }, (_, i) => {
    const pm = new THREE.Mesh(
      new THREE.SphereGeometry(0.18 + (i % 3) * 0.07, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.0 })
    );
    pm.position.set((Math.random() - 0.5) * 1.9, 0.35 + (Math.random() - 0.5) * 1.2, 1.35 + Math.random() * 0.8);
    pcb.add(pm);
    return pm;
  });

  scene.add(g);
  let density = 0.08, cutaway = false;
  return {
    setGas(ppm) {
      density = THREE.MathUtils.clamp((ppm - 50) / 950, 0, 1);
      const alarm = ppm >= 400;
      alarmLed.mat.color.setHex(alarm ? 0xfb7185 : 0x475569);
      alarmLed.mat.emissive.setHex(alarm ? 0xf43f5e : 0x000000);
      alarmLed.mat.emissiveIntensity = alarm ? 1.9 : 0;
      coilMat.emissiveIntensity = 0.65 + density * 1.5;
    },
    setCutaway(on) { cutaway = on; },
    tick(t, _dt, reduced) {
      capGrp.position.z = THREE.MathUtils.lerp(capGrp.position.z, cutaway ? 1.35 : 0.06, 0.1);
      const targetOp = cutaway ? 0.24 : 1.0;
      meshMat.opacity = THREE.MathUtils.lerp(meshMat.opacity, targetOp, 0.1);
      collarSideMat.opacity = THREE.MathUtils.lerp(collarSideMat.opacity, targetOp, 0.1);
      collarTopMat.opacity = THREE.MathUtils.lerp(collarTopMat.opacity, targetOp, 0.1);
      if (!reduced) {
        coil.rotation.z = t * 0.7;
        g.rotation.y = -0.52 + Math.sin(t * 0.42) * 0.22;
      }
      puffs.forEach((p, i) => {
        p.material.opacity = density * 0.46 * (0.6 + 0.4 * Math.sin(t * 2 + i));
        p.position.z = 1.2 + ((t * 0.48 + i * 0.16) % 1.45);
      });
    },
  };
}

// Backwards-compatible alias so Slide 01 hero cluster & imports stay seamless
export const buildMq2 = buildMq135;

/** 9. GY-521 (ITG/MPU) MPU-6050 — exact 1:1 recreation matching macro photo */
export function buildMpu6050(scene, hotspots) {
  const pivot = new THREE.Group();

  const topPair = makePcbPair('#0a527a', '', '', {
    w: 640, h: 832,
    edgeBorder: false,
    traceHex: 'rgba(125,211,252,0.18)',
    extraDraw: (ctx, w, h) => {
      // 8 pin labels stacked vertically along LEFT edge (exact photo order: VCC..INT)
      const names = ['VCC', 'GND', 'SCL', 'SDA', 'XDA', 'XCL', 'AD0', 'INT'];
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '800 34px "JetBrains Mono", monospace';
      names.forEach((n, i) => {
        const y = h * (0.09 + i * 0.114);
        ctx.fillText(n, w * 0.16, y);
      });

      // Signature vertical "ITG/MPU" silkscreen along right edge between mounting holes
      ctx.save();
      ctx.translate(w * 0.90, h * 0.50);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.font = '800 38px "JetBrains Mono", monospace';
      ctx.fillText('ITG/MPU', 0, 0);
      ctx.restore();

      // Tiny white silkscreen gyro/accel X & Y rotation arrows at bottom edge
      ctx.strokeStyle = '#f8fafc';
      ctx.fillStyle = '#f8fafc';
      ctx.lineWidth = 5;
      // X arrow
      ctx.beginPath(); ctx.moveTo(w * 0.34, h * 0.90); ctx.lineTo(w * 0.52, h * 0.90); ctx.stroke();
      ctx.beginPath(); ctx.arc(w * 0.41, h * 0.90, 20, -Math.PI * 0.7, Math.PI * 0.7); ctx.stroke();
      ctx.font = '800 26px "JetBrains Mono", monospace';
      ctx.fillText('X', w * 0.53, h * 0.90);
      // Y arrow
      ctx.beginPath(); ctx.moveTo(w * 0.64, h * 0.94); ctx.lineTo(w * 0.64, h * 0.82); ctx.stroke();
      ctx.beginPath(); ctx.arc(w * 0.64, h * 0.89, 20, 0, Math.PI * 1.4); ctx.stroke();
      ctx.fillText('Y', w * 0.67, h * 0.83);
    },
  });

  const backPair = makePcbPair('#084366', 'GY-521', 'I2C 0x68', {
    w: 640, h: 832,
    edgeBorder: false,
    traceHex: 'rgba(125,211,252,0.14)',
  });

  // Compact horizontal FR4 PCB (~21x16mm aspect -> 2.15 wide x 2.78 tall before rotateX)
  const pcb = makePcbBoard(2.15, 2.78, 0.13, topPair, backPair);
  pcb.rotation.x = -Math.PI / 2;
  pivot.add(pcb);

  // Two large gold-plated M3 corner mounting holes on RIGHT side (exact photo match!)
  addMountingHole(pcb, 0.76, 1.06, 0.068, 0.25, 0.165);
  addMountingHole(pcb, 0.76, -1.06, 0.068, 0.25, 0.165);

  // 8 gold-plated through-hole solder pads running vertically along LEFT edge (VCC..INT)
  for (let i = 0; i < 8; i++) {
    const py = 1.14 - i * 0.318;
    addMountingHole(pcb, -0.89, py, 0.068, 0.125, 0.068);
  }

  // Interactive clickable pin hotspots on the first 4 core I2C gold pads (VCC, GND, SCL, SDA)
  SENSORS.mpu6050.pins.forEach((p, i) => {
    const py = 1.14 - i * 0.318;
    hotspots.push(addPinHotspot(pcb, [-1.14, py, 0.08], p, p.col));
  });

  // Center: Square matte-black QFN-24 MPU-6050 IC with flat exposed silver lands along all 4 sides!
  const qfnGrp = new THREE.Group();
  const qfnBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.56, 0.115),
    new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.52, metalness: 0.1 })
  );
  qfnBody.castShadow = true;
  qfnGrp.add(qfnBody);
  const landMat = tinMat();
  for (let i = 0; i < 6; i++) {
    const o = -0.20 + i * 0.08;
    // Left & right QFN lands
    const lL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.036, 0.028), landMat);
    lL.position.set(-0.295, o, -0.042); qfnGrp.add(lL);
    const lR = lL.clone(); lR.position.x = 0.295; qfnGrp.add(lR);
    // Top & bottom QFN lands
    const lT = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.055, 0.028), landMat);
    lT.position.set(o, 0.295, -0.042); qfnGrp.add(lT);
    const lB = lT.clone(); lB.position.y = -0.295; qfnGrp.add(lB);
  }
  qfnGrp.position.set(0.02, 0.02, 0.125);
  pcb.add(qfnGrp);

  // Iconic bright yellow-amber Tantalum polarized capacitor ("106C") RIGHT of MPU-6050!
  const tantGrp = new THREE.Group();
  const tantBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.44, 0.19),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.36, metalness: 0.06 })
  );
  tantBody.castShadow = true; tantGrp.add(tantBody);
  // Brown-orange polarity stripe along top (+) end
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.266, 0.075, 0.196),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45 })
  );
  stripe.position.y = 0.15; tantGrp.add(stripe);
  // Exposed silver solder end tabs underneath
  [-0.21, 0.21].forEach((ty) => {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.08), landMat);
    tab.position.set(0, ty, -0.065); tantGrp.add(tab);
  });
  tantGrp.position.set(0.56, -0.06, 0.16);
  pcb.add(tantGrp);

  // Top edge: Black SOT-23-5 3.3V LDO voltage regulator ("4A2D" / "LG33")
  const reg = makeSmdIc(0.32, 0.20, 0.095, 3, '4A', '3V3');
  reg.position.set(0.22, 1.08, 0.112);
  pcb.add(reg);

  // Upper SMD passive cluster: 2 black '472' pull-up resistors + 3 tan MLCC ceramic caps
  const upperParts = [
    ['cap', 0.48, 1.06, Math.PI / 2],
    ['cap', 0.02, 0.80, 0],
    ['res', 0.02, 0.62, 0],
    ['res', 0.02, 0.44, 0],
    ['cap', 0.34, 0.68, 0],
    ['cap', 0.34, 0.50, 0],
  ];
  upperParts.forEach(([tp, rx, ry, rz]) => {
    const p = makeSmdPart(tp, 1.28);
    p.rotation.z = rz;
    p.position.set(rx, ry, 0.095);
    pcb.add(p);
  });

  // Lower SMD passive cluster + green PWR LED (below MPU-6050 chip)
  const lowerParts = [
    ['cap', -0.22, -0.44, 0],
    ['res', -0.22, -0.62, 0],
    ['cap', 0.14, -0.48, 0],
    ['res', 0.14, -0.68, 0],
  ];
  lowerParts.forEach(([tp, rx, ry, rz]) => {
    const p = makeSmdPart(tp, 1.28);
    p.rotation.z = rz;
    p.position.set(rx, ry, 0.095);
    pcb.add(p);
  });
  const pwrLed = makeSmdLed(0x22c55e, true);
  pwrLed.group.scale.setScalar(1.25);
  pwrLed.group.position.set(-0.22, -0.86, 0.095);
  pcb.add(pwrLed.group);

  // Crisp slim RGB orientation axis arrows floating slightly above the chip
  const axX = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0.34, 0), 1.55, 0xf43f5e, 0.24, 0.13);
  const axY = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.34, 0), 1.25, 0x22c55e, 0.24, 0.13);
  const axZ = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0.34, 0), 1.45, 0x38bdf8, 0.24, 0.13);
  pivot.add(axX, axY, axZ);

  scene.add(pivot);
  let targetRot = { p: 16, r: -10, y: 20 };
  return {
    setAngles(p, r, y) { targetRot = { p, r, y }; },
    tick() {
      pivot.rotation.x = THREE.MathUtils.lerp(pivot.rotation.x, THREE.MathUtils.degToRad(targetRot.p), 0.14);
      pivot.rotation.z = THREE.MathUtils.lerp(pivot.rotation.z, THREE.MathUtils.degToRad(targetRot.r), 0.14);
      pivot.rotation.y = THREE.MathUtils.lerp(pivot.rotation.y, THREE.MathUtils.degToRad(targetRot.y), 0.14);
    },
  };
}

/** 10. KY-037 Sound & Vibration Sensor — exact 1:1 recreation matching crimson PCB photo */
export function buildSound(scene, hotspots) {
  const g = new THREE.Group();

  const topPair = makePcbPair('#b91c1c', '', '', {
    w: 512, h: 1024,
    edgeBorder: false,
    traceHex: 'rgba(254,202,202,0.20)',
    extraDraw: (ctx, w, h) => {
      // Crisp white component designators matching photo (R1, R2, U1, VR1, LED1, LED2, R5, R6)
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ctx.fillText('R1', w * 0.16, h * 0.14);
      ctx.fillText('R2', w * 0.16, h * 0.25);
      ctx.fillText('U1', w * 0.30, h * 0.50);
      ctx.fillText('VR1', w * 0.68, h * 0.32);

      ctx.save(); ctx.translate(w * 0.14, h * 0.66); ctx.rotate(-Math.PI / 2); ctx.fillText('LED1', 0, 0); ctx.restore();
      ctx.save(); ctx.translate(w * 0.86, h * 0.66); ctx.rotate(Math.PI / 2); ctx.fillText('LED2', 0, 0); ctx.restore();
      ctx.fillText('R5', w * 0.15, h * 0.82);
      ctx.fillText('R6', w * 0.85, h * 0.82);

      // Pin labels matching exact photo order: DO, +, G, AO
      ctx.font = '800 40px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fef9c3';
      ctx.fillText('DO', w * 0.18, h * 0.90);
      ctx.fillText('+', w * 0.39, h * 0.90);
      ctx.fillText('G', w * 0.61, h * 0.90);
      ctx.fillText('AO', w * 0.82, h * 0.90);
    },
  });

  const backPair = makePcbPair('#991b1b', 'KY-037', 'SOUND / MIC', {
    w: 512, h: 1024,
    edgeBorder: false,
    traceHex: 'rgba(254,202,202,0.16)',
  });

  // Elongated crimson-red FR4 PCB lying flat on workbench (width=1.52, length=3.10)
  const pcb = makePcbBoard(1.52, 3.10, 0.135, topPair, backPair);
  pcb.rotation.x = -Math.PI / 2;
  g.add(pcb);

  // Subtle presentation tilt so mic capsule, tall blue W104 pot, LM393 & 4 pins all shine!
  g.rotation.x = 0.24;
  g.rotation.y = -0.38;

  // --- FRONT EDGE (+Y on pcb): Iconic 9.7mm brushed aluminum electret condenser microphone capsule ---
  const leadMat = tinMat();
  [-0.18, 0.18].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 10), leadMat);
    leg.position.set(lx, 1.44, 0.22);
    pcb.add(leg);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 14), leadMat);
    pad.rotation.x = Math.PI / 2;
    pad.position.set(lx, 1.28, 0.09);
    pcb.add(pad);
  });

  const micCan = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.64, 44), makeBrushedMat('#e2e8f0', 0.16, 0.96));
  micCan.position.set(0.0, 1.88, 0.28);
  micCan.castShadow = true;
  pcb.add(micCan);

  // Outer crimped aluminum bezel lip + black porous acoustic felt face!
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.445, 0.036, 14, 44), makeBrushedMat('#cbd5e1', 0.22, 0.95));
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0.0, 2.20, 0.28);
  pcb.add(bezel);
  const felt = new THREE.Mesh(new THREE.CylinderGeometry(0.415, 0.415, 0.032, 36), new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.96 }));
  felt.position.set(0.0, 2.19, 0.28);
  pcb.add(felt);

  // Front passive resistors behind mic: R1/R2 (103, 104 left) & 102/152 (right)
  [[-0.42, 0.98], [-0.42, 0.72], [0.42, 0.98], [0.42, 0.72]].forEach(([rx, ry]) => {
    const r = makeSmdPart('res', 1.32);
    r.position.set(rx, ry, 0.098);
    pcb.add(r);
  });

  // --- MIDDLE: Tall sky-blue Bourns 3296W "W 104" trimpot (right) + SOIC-8 LM393 (left)! ---
  const potGrp = new THREE.Group();
  const potTopTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0c4a6e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 54px "JetBrains Mono", monospace';
    ctx.fillText('W 104', w * 0.54, h * 0.44);
    ctx.font = '700 42px "JetBrains Mono", monospace';
    ctx.fillText('110 T', w * 0.48, h * 0.72);
  });
  const potSideMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.36, metalness: 0.08 });
  const potBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.64, 0.62),
    [potSideMat, potSideMat, potSideMat, potSideMat, new THREE.MeshStandardMaterial({ map: potTopTex, roughness: 0.36 }), potSideMat]
  );
  potBody.castShadow = true;
  potGrp.add(potBody);
  // Signature protruding slotted brass adjustment screw turret!
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.14, 20), brassMat());
  screw.rotation.x = Math.PI / 2;
  screw.position.set(0.16, -0.18, 0.36);
  potGrp.add(screw);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.026, 0.03), darkEpoxyMat());
  slot.position.set(0.16, -0.18, 0.43);
  slot.rotation.z = 0.6;
  potGrp.add(slot);
  potGrp.position.set(0.36, 0.16, 0.38);
  pcb.add(potGrp);

  // SOIC-8 LM393 comparator IC (left side)
  const ic = makeSmdIc(0.54, 0.36, 0.10, 4, 'LM393', '');
  ic.position.set(-0.34, 0.06, 0.12);
  pcb.add(ic);

  // --- REAR: Central 3mm mounting hole flanked by LED1 (red PWR), LED2 (clap), R5 & R6 ---
  addMountingHole(pcb, 0.0, -0.78, 0.07, 0.21, 0.135);

  const pwrLed = makeSmdLed(0xef4444, true);
  pwrLed.group.rotation.z = Math.PI / 2;
  pwrLed.group.scale.setScalar(1.28);
  pwrLed.group.position.set(-0.46, -0.46, 0.095); pcb.add(pwrLed.group);

  const clapLed = makeSmdLed(0x22c55e, false);
  clapLed.group.rotation.z = Math.PI / 2;
  clapLed.group.scale.setScalar(1.28);
  clapLed.group.position.set(0.46, -0.46, 0.095); pcb.add(clapLed.group);

  const r5 = makeSmdPart('res', 1.3); r5.position.set(-0.46, -0.86, 0.095); pcb.add(r5);
  const r6 = makeSmdPart('res', 1.3); r6.position.set(0.46, -0.86, 0.095); pcb.add(r6);

  // Rear 4-pin black nylon header + straight silver pins (DO, +, G, AO matching exact photo!)
  const hdr = makePinHeader(4, 0.28, 0.66, 'tin');
  hdr.position.set(0, -1.58, 0.05);
  pcb.add(hdr);

  const kyOrder = [
    SENSORS.sound.pins.find((p) => p.n === 'DO'),
    SENSORS.sound.pins.find((p) => p.n === 'VCC'),
    SENSORS.sound.pins.find((p) => p.n === 'GND'),
    SENSORS.sound.pins.find((p) => p.n === 'AO'),
  ].filter(Boolean);
  kyOrder.forEach((p, i) => {
    const px = -0.42 + i * 0.28;
    hotspots.push(addPinHotspot(pcb, [px, -2.18, 0.05], p, p.col));
  });

  // Expanding violet acoustic shockwave rings shooting out of the black felt mic face!
  const shockRings = [0, 1, 2].map((i) => {
    const sm = new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
    const sr = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.44, 40), sm);
    sr.rotation.x = Math.PI / 2;
    sr.position.set(0, 2.32 + i * 0.28, 0.28);
    sr.userData = { mat: sm, offset: i * 0.18 };
    pcb.add(sr);
    return sr;
  });

  g.position.set(0, 0.02, 0.25);
  scene.add(g);

  let energy = 0;
  return {
    clap() { energy = 1.0; },
    setLevel(lvl) {
      if (lvl > 0.65) energy = Math.max(energy, lvl);
    },
    tick(t, dt, reduced) {
      energy = Math.max(0, energy - dt * 1.1);
      const hot = energy > 0.22;
      clapLed.mat.color.setHex(hot ? 0x4ade80 : 0x475569);
      clapLed.mat.emissive.setHex(hot ? 0x4ade80 : 0x000000);
      clapLed.mat.emissiveIntensity = hot ? 2.1 : 0;
      shockRings.forEach((sr) => {
        const active = Math.max(0, energy - sr.userData.offset);
        sr.scale.setScalar(1 + (1 - energy) * 1.9);
        sr.userData.mat.opacity = active * 0.85;
      });
      if (!reduced) g.rotation.y = -0.38 + Math.sin(t * 0.42) * 0.22;
    },
  };
}

/** 13. Flex / Bend Sensor (2.2" Spectra Symbol) — real-time curling amber Kapton & segmented silver pads */
export function buildFlex(scene, hotspots) {
  const g = new THREE.Group();

  // Iconic amber-orange Kapton front texture with 20 segmented silver pads over dark carbon ink!
  const frontTex = makeCanvasTex(256, 1024, (ctx, w, h) => {
    // Amber polyimide substrate margin
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 0, w, h);

    // Subtle longitudinal golden inner trace border
    ctx.fillStyle = '#d97706';
    ctx.fillRect(14, 16, w - 28, h - 32);

    // Matte dark charcoal conductive carbon ink backbone stripe
    ctx.fillStyle = '#18181b';
    ctx.fillRect(36, 40, w - 72, h - 98);

    // Segmented metallic silver conductor pads (18 crisp blocks matching photo!)
    const segs = 18;
    const topY = 58;
    const botY = h - 132;
    const step = (botY - topY) / segs;
    for (let i = 0; i < segs; i++) {
      const y = topY + i * step;
      const gPad = ctx.createLinearGradient(44, y, w - 44, y);
      gPad.addColorStop(0, '#c8cdd4');
      gPad.addColorStop(0.5, '#eef1f5');
      gPad.addColorStop(1, '#bfc5cc');
      ctx.fillStyle = gPad;
      ctx.fillRect(46, y + 4, w - 92, step - 8);
    }

    // Bottom reinforced silver crimp-tab solder pads
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(52, h - 92, 52, 68);
    ctx.fillRect(w - 104, h - 92, 52, 68);
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.arc(78, h - 58, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w - 78, h - 58, 12, 0, Math.PI * 2); ctx.fill();
  });

  const backTex = makeCanvasTex(256, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#9a430b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(28, 30, w - 56, h - 60);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = 'rgba(255,247,237,0.72)';
    ctx.font = '800 40px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FLEX SENSOR 2.2"', 0, 0);
    ctx.restore();
  });

  // High-segment thin ribbon geometry deformed smoothly into a real circular arc on setBend(deg)!
  const L = 3.85;
  const W = 0.56;
  const T = 0.042;
  const segY = 52;
  const geo = new THREE.BoxGeometry(W, L, T, 2, segY, 1);
  // Shift geometry so base (y=0) stays anchored while tip (y=L) curls cleanly!
  geo.translate(0, L / 2, 0);
  const basePos = new Float32Array(geo.attributes.position.array);

  const edgeMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.4 });
  const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.28, metalness: 0.35 });
  const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.34, metalness: 0.1 });
  const ribbon = new THREE.Mesh(geo, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat]);
  ribbon.castShadow = true;
  ribbon.receiveShadow = true;
  g.add(ribbon);

  // Two anchored shiny crimped solder pin leads at base (non-polarized!)
  const pinMat = tinMat();
  [-0.14, 0.14].forEach((px, i) => {
    const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 16), pinMat);
    rivet.rotation.x = Math.PI / 2;
    rivet.position.set(px, 0.14, 0.0);
    g.add(rivet);
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.58, 0.045), pinMat);
    pin.position.set(px, -0.26, 0.0);
    g.add(pin);
    const pObj = SENSORS.flex.pins[i];
    if (pObj) hotspots.push(addPinHotspot(g, [px, -0.60, 0], pObj, pObj.col));
  });

  // Subtle translucent arc angle guide indicator beside the base
  const guideMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  const guide = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.72, 32, 1, 0, Math.PI * 0.5), guideMat);
  guide.rotation.y = Math.PI / 2;
  guide.position.set(0.45, 0, 0);
  g.add(guide);

  g.position.set(0, -1.25, -0.15);
  g.rotation.y = -0.78; // 3/4 side view so the curling arc reads dramatically!
  scene.add(g);

  let curDeg = 45;
  let targetDeg = 45;

  const applyBend = (deg) => {
    const pos = geo.attributes.position;
    const rad = THREE.MathUtils.degToRad(Math.max(0.01, deg));
    const isFlat = deg < 0.5;
    for (let i = 0; i < pos.count; i++) {
      const bx = basePos[i * 3];
      const by = basePos[i * 3 + 1];
      const bz = basePos[i * 3 + 2];
      if (isFlat) {
        pos.setXYZ(i, bx, by, bz);
      } else {
        const R = L / rad;
        const theta = (by / L) * rad;
        // Curl ribbon cleanly along +Z (silver pads on OUTSIDE of bend, matching real photo!)
        const r = R + bz;
        const ny = r * Math.sin(theta);
        const nz = R - r * Math.cos(theta);
        pos.setXYZ(i, bx, ny, nz);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    guide.visible = deg > 4;
    guide.scale.setScalar(1);
  };
  applyBend(curDeg);

  return {
    setBend(deg) {
      targetDeg = THREE.MathUtils.clamp(deg, 0, 175);
    },
    tick(t, _dt, reduced) {
      if (Math.abs(targetDeg - curDeg) > 0.15) {
        curDeg = THREE.MathUtils.lerp(curDeg, targetDeg, 0.18);
        applyBend(curDeg);
      }
      if (!reduced) g.rotation.y = -0.78 + Math.sin(t * 0.35) * 0.25;
    },
  };
}

/** 18. INMP441 I2S Omnidirectional MEMS Microphone — circular matte-black gold-ring PCB (front & back!) */
export function buildInmp441(scene, hotspots) {
  const g = new THREE.Group();

  const drawFace = (ctx, w, h, isBack) => {
    ctx.fillStyle = '#18191e';
    ctx.fillRect(0, 0, w, h);

    // Signature thick ENIG gold outer crescent border arcs (top-left, top-right, bottom-left, bottom-right)
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 28;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.44, 0.22, Math.PI * 0.5 - 0.22); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.44, Math.PI * 0.5 + 0.22, Math.PI - 0.22); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.44, Math.PI + 0.22, Math.PI * 1.5 - 0.22); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.44, Math.PI * 1.5 + 0.22, Math.PI * 2 - 0.22); ctx.stroke();

    if (isBack) {
      // Crisp white vertical pin labels matching exact photo back: L/R, WS, SCK | SD, VDD, GND
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ['L/R', 'WS', 'SCK'].forEach((lbl, i) => {
        const y = h * (0.29 + i * 0.21);
        ctx.save(); ctx.translate(w * 0.34, y); ctx.rotate(Math.PI / 2); ctx.fillText(lbl, 0, 0); ctx.restore();
      });
      ['GND', 'VDD', 'SD'].forEach((lbl, i) => {
        const y = h * (0.29 + i * 0.21);
        ctx.save(); ctx.translate(w * 0.66, y); ctx.rotate(-Math.PI / 2); ctx.fillText(lbl, 0, 0); ctx.restore();
      });

      // Signature white microphone icon right beside the gold acoustic port hole!
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.roundRect(w * 0.46, h * 0.60, w * 0.08, h * 0.14, 16); ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(w * 0.50, h * 0.69, w * 0.065, 0, Math.PI); ctx.stroke();
    }
  };

  const frontTex = makeCanvasTex(512, 512, (ctx, w, h) => drawFace(ctx, w, h, false));
  const backTex = makeCanvasTex(512, 512, (ctx, w, h) => drawFace(ctx, w, h, true));

  // Circular black FR4 PCB disc (radius=1.22, thickness=0.13)
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x222328, roughness: 0.5 });
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.22, 0.13, 48),
    [edgeMat, new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.32, metalness: 0.22 }), new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.32, metalness: 0.22 })]
  );
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  g.add(disc);

  // Subtle dark semicircular notch cutouts at top & bottom rim (exact photo silhouette!)
  [-1.20, 1.20].forEach((ny) => {
    const notch = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.15, 20), new THREE.MeshBasicMaterial({ color: 0x071222 }));
    notch.rotation.x = Math.PI / 2;
    notch.position.set(0, ny, 0);
    g.add(notch);
  });

  // --- FRONT: Brushed nickel-silver rectangular MEMS acoustic shield can stamped "441 / NP0558" ---
  const canTex = makeCanvasTex(256, 200, (ctx, w, h) => {
    ctx.fillStyle = '#dde3ea';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 44px "JetBrains Mono", monospace';
    ctx.fillText('441', w / 2, h * 0.38);
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText('NP0558', w / 2, h * 0.68);
  });
  const canSide = makeBrushedMat('#d8dee6', 0.18, 0.96);
  const memsCan = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.72, 0.22),
    [canSide, canSide, canSide, canSide, new THREE.MeshStandardMaterial({ map: canTex, roughness: 0.22, metalness: 0.85 }), canSide]
  );
  memsCan.position.set(0.12, 0.0, 0.175);
  memsCan.castShadow = true;
  g.add(memsCan);

  // Left of shield can: 1 tan MLCC ceramic cap + 1 black '104' SMD resistor!
  const capF = makeSmdPart('cap', 1.45);
  capF.rotation.z = Math.PI / 2;
  capF.position.set(-0.76, 0.0, 0.095);
  g.add(capF);
  const resF = makeSmdPart('res', 1.45);
  resF.rotation.z = Math.PI / 2;
  resF.position.set(-0.52, 0.0, 0.095);
  g.add(resF);

  // --- BACK: Gold-ringed circular bottom acoustic port hole! ---
  const portRing = new THREE.Mesh(new THREE.RingGeometry(0.095, 0.18, 28), goldMat());
  portRing.material.side = THREE.DoubleSide;
  portRing.rotation.y = Math.PI;
  portRing.position.set(0.0, 0.02, -0.070);
  g.add(portRing);
  const portHole = new THREE.Mesh(new THREE.CircleGeometry(0.098, 24), new THREE.MeshBasicMaterial({ color: 0x05070d }));
  portHole.rotation.y = Math.PI;
  portHole.position.set(0.0, 0.02, -0.072);
  g.add(portHole);

  // --- Two rows of 3 gold ENIG through-hole pads + signature YELLOW 3-pin headers! ---
  const padCoords = [
    [-0.44, 0.68, SENSORS.inmp441.pins[0]], // L/R
    [0.00, 0.68, SENSORS.inmp441.pins[1]],  // WS
    [0.44, 0.68, SENSORS.inmp441.pins[2]],  // SCK
    [-0.44, -0.68, SENSORS.inmp441.pins[3]], // SD
    [0.00, -0.68, SENSORS.inmp441.pins[4]],  // VDD
    [0.44, -0.68, SENSORS.inmp441.pins[5]],  // GND
  ];
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.36 });
  [-0.68, 0.68].forEach((py) => {
    const yBlk = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.19, 0.16), yellowMat);
    yBlk.position.set(0, py, -0.15);
    g.add(yBlk);
  });
  padCoords.forEach(([px, py, pObj]) => {
    addMountingHole(g, px, py, 0.068, 0.145, 0.082);
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.56), tinMat());
    pin.position.set(px, py, -0.32);
    g.add(pin);
    if (pObj) hotspots.push(addPinHotspot(g, [px, py, -0.64], pObj, pObj.col));
  });

  // Expanding cyan digital I2S soundwave rings pulsing into the front/port!
  const waves = [0, 1, 2].map((i) => {
    const wm = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
    const wr = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.53, 40), wm);
    wr.position.set(0, 0, 0.45 + i * 0.34);
    wr.userData = { mat: wm, offset: i * 0.2 };
    g.add(wr);
    return wr;
  });

  scene.add(g);
  let energy = 0.25;
  let active = false;
  return {
    pulse(lvl = 0.95) {
      energy = Math.max(energy, lvl);
      active = true;
    },
    setQuiet() {
      active = false;
      energy = 0.08;
    },
    tick(t, dt, reduced) {
      if (active) energy = Math.max(0.18, energy - dt * 0.45);
      else energy = Math.max(0.06, energy - dt * 0.8);
      waves.forEach((wr) => {
        const w = Math.max(0, energy - wr.userData.offset);
        wr.scale.setScalar(1 + (1 - energy) * 0.9 + Math.sin(t * 6) * 0.05);
        wr.userData.mat.opacity = w * 0.72;
      });
      if (!reduced) g.rotation.y = Math.sin(t * 0.42) * 0.34;
    },
  };
}

/** 19. NJK-5002C M12 Threaded Hall-Effect Magnetic Proximity Sensor — exact 1:1 barrel, nuts, coil & magnet */
export function buildHall(scene, hotspots) {
  const g = new THREE.Group();

  // Procedural fine M12 helical thread texture + bump map for the chrome barrel!
  const threadMap = makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 14) {
      const grad = ctx.createLinearGradient(0, y, 0, y + 14);
      grad.addColorStop(0, '#475569');
      grad.addColorStop(0.45, '#f1f5f9');
      grad.addColorStop(0.8, '#94a3b8');
      grad.addColorStop(1, '#334155');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, w, 14);
    }
  }, { repeatX: 1, repeatY: 1 });
  const threadBump = makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#606060';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 14) {
      const grad = ctx.createLinearGradient(0, y, 0, y + 14);
      grad.addColorStop(0, '#000000');
      grad.addColorStop(0.5, '#ffffff');
      grad.addColorStop(1, '#000000');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, w, 14);
    }
  }, { repeatX: 1, repeatY: 1, linear: true });

  const threadMat = new THREE.MeshStandardMaterial({
    map: threadMap,
    bumpMap: threadBump,
    bumpScale: 0.045,
    metalness: 0.94,
    roughness: 0.2,
  });
  const blueCapMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.34, metalness: 0.08 });
  const chromeMat = makeBrushedMat('#dfe5ec', 0.16, 0.96);

  // --- M12 Threaded Barrel Probe Group ---
  const barrelGrp = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.82, 40), threadMat);
  barrel.rotation.z = Math.PI / 2;
  barrel.castShadow = true;
  barrelGrp.add(barrel);

  // Iconic sky-blue plastic front sensing face cap (faces -X toward magnet)
  const frontCap = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.31, 0.16, 36), blueCapMat);
  frontCap.rotation.z = Math.PI / 2;
  frontCap.position.set(-0.97, 0, 0);
  barrelGrp.add(frontCap);

  // Rear sky-blue strain-relief boot + glowing red trigger indicator LED!
  const rearBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, 0.44, 28), blueCapMat);
  rearBoot.rotation.z = Math.PI / 2;
  rearBoot.position.set(1.12, 0, 0);
  barrelGrp.add(rearBoot);
  const rearLedMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
  const rearLed = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 14), rearLedMat);
  rearLed.position.set(1.18, 0.16, 0.16);
  barrelGrp.add(rearLed);

  // Two hexagonal chrome mounting nuts with real inner thread hole threaded onto barrel!
  const hexShape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 0.50;
    const y = Math.sin(a) * 0.50;
    if (i === 0) hexShape.moveTo(x, y); else hexShape.lineTo(x, y);
  }
  hexShape.closePath();
  const hexHole = new THREE.Path();
  hexHole.absarc(0, 0, 0.325, 0, Math.PI * 2, true);
  hexShape.holes.push(hexHole);
  const nutGeo = new THREE.ExtrudeGeometry(hexShape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2 });
  nutGeo.center();
  [-0.36, 0.34].forEach((nx) => {
    const nut = new THREE.Mesh(nutGeo, chromeMat);
    nut.rotation.y = Math.PI / 2;
    nut.position.set(nx, 0, 0);
    nut.castShadow = true;
    barrelGrp.add(nut);
  });

  barrelGrp.position.set(-0.35, -0.35, 0.65);
  barrelGrp.rotation.y = -0.18;
  barrelGrp.updateMatrix();
  g.add(barrelGrp);

  // --- Coiled matte-black PVC 3-wire cable joined seamlessly into rear blue boot! ---
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.45, metalness: 0.08 });
  const loopPts = [];
  const turns = 2.15;
  const segs = 100;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const ang = f * Math.PI * 2 * turns - 0.8;
    const r = 1.15 + f * 0.14;
    const z = -0.35 - f * 0.26;
    loopPts.push(new THREE.Vector3(0.85 + Math.cos(ang) * r, 0.48 + Math.sin(ang) * r * 0.85, z));
  }
  const coilTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loopPts), 120, 0.075, 12, false), cableMat);
  coilTube.castShadow = true;
  g.add(coilTube);

  // Exact boot exit coordinate computed from barrelGrp matrix!
  const bootEnd = new THREE.Vector3(1.32, 0, 0).applyMatrix4(barrelGrp.matrix);
  const bootOut = new THREE.Vector3(1.85, 0, 0).applyMatrix4(barrelGrp.matrix);
  const coilStart = loopPts[0].clone();
  const leadCurve = new THREE.CatmullRomCurve3([bootEnd, bootOut, bootOut.clone().lerp(coilStart, 0.5).add(new THREE.Vector3(0.25, -0.2, 0)), coilStart]);
  const lead = new THREE.Mesh(new THREE.TubeGeometry(leadCurve, 32, 0.074, 12, false), cableMat);
  lead.castShadow = true;
  g.add(lead);

  // Small white cable ID tag wrapped onto coil
  const tagTex = makeCanvasTex(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0284c7'; ctx.font = '800 32px "JetBrains Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('NJK-5002C', w / 2, h / 2);
  });
  const tag = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.34, 20),
    new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.45 })
  );
  tag.position.copy(loopPts[32]);
  tag.rotation.z = 0.7;
  g.add(tag);

  // Stripped front cable end with 3 industrial wire colors: BROWN (VCC), BLUE (GND), BLACK (OUT)
  const wireOrigin = loopPts[segs].clone();
  const wireSpecs = [
    { pin: SENSORS.hall.pins[0], color: 0x7c2d12, dy: 0.14, dz: 0.06 },  // Brown VCC
    { pin: SENSORS.hall.pins[1], color: 0x1d4ed8, dy: 0.0, dz: 0.14 },   // Blue GND
    { pin: SENSORS.hall.pins[2], color: 0x18181b, dy: -0.14, dz: 0.22 }, // Black OUT
  ];
  wireSpecs.forEach((ws) => {
    const end = wireOrigin.clone().add(new THREE.Vector3(-0.78, ws.dy, ws.dz));
    const mid = wireOrigin.clone().lerp(end, 0.5).add(new THREE.Vector3(0, ws.dy * 0.2, 0.08));
    const wt = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([wireOrigin, mid, end]), 16, 0.028, 8, false),
      new THREE.MeshStandardMaterial({ color: ws.color, roughness: 0.45 })
    );
    g.add(wt);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.88, roughness: 0.25 }));
    tip.rotation.z = Math.PI / 2;
    tip.position.copy(end).add(new THREE.Vector3(-0.07, 0, 0));
    g.add(tip);
    if (ws.pin) hotspots.push(addPinHotspot(g, [end.x - 0.18, end.y, end.z], ws.pin, ws.pin.col));
  });

  // --- Interactive Neodymium Disc Magnet sliding toward the blue sensing face! ---
  const magnet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.16, 32),
    makeBrushedMat('#eef2f6', 0.12, 0.98)
  );
  magnet.rotation.z = Math.PI / 2;
  magnet.position.set(-2.05, 0, 0);
  magnet.castShadow = true;
  barrelGrp.add(magnet);

  // Pulsing cyan magnetic field ring between magnet & blue cap
  const fieldMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const fieldRing = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.30, 32), fieldMat);
  fieldRing.rotation.y = Math.PI / 2;
  fieldRing.position.set(-1.35, 0, 0);
  barrelGrp.add(fieldRing);

  g.position.set(0.1, -0.05, 0.0);
  scene.add(g);

  let trig = true;
  return {
    setDistanceMm(mm) {
      magnet.position.x = -1.16 - (mm / 30) * 1.35;
      trig = mm <= 10;
      rearLedMat.color.setHex(trig ? 0xfb7185 : 0x475569);
      fieldRing.position.x = (-1.05 + magnet.position.x) / 2;
    },
    tick(t, _dt, reduced) {
      if (!reduced) {
        fieldRing.scale.setScalar(trig ? 1.0 + Math.sin(t * 9) * 0.18 : 0.72);
        fieldMat.opacity = trig ? 0.85 : 0.18;
        g.rotation.y = Math.sin(t * 0.34) * 0.22;
      }
    },
  };
}

/** 23. GY-GPS6MV2 u-blox NEO-6M GPS Module + Ceramic Patch Antenna + Orbiting Satellites */
export function buildGps(scene, hotspots) {
  const g = new THREE.Group();
  const chromeMat = makeBrushedMat('#e2e8f0', 0.16, 0.96);

  // --- MAIN NAVY-BLUE "GY-GPS6MV2" RECEIVER PCB (front-left) ---
  const frontPair = makePcbPair('#0f4c81', '', '', {
    w: 576, h: 768,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.18)',
    extraDraw: (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // Signature vertical "GY-GPS6MV2" on left edge
      ctx.save();
      ctx.translate(w * 0.08, h * 0.48);
      ctx.rotate(-Math.PI / 2);
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ctx.fillText('GY-GPS6MV2', 0, 0);
      ctx.restore();

      // Exact bottom 4-pin labels matching photo: GND, TX, RX, VCC
      ctx.font = '800 34px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fef9c3';
      ['GND', 'TX', 'RX', 'VCC'].forEach((lbl, i) => {
        ctx.fillText(lbl, w * (0.28 + i * 0.145), h * 0.82);
      });
    },
  });
  const backPair = makePcbPair('#0b3b64', 'NEO-6M', 'UART · 9600', {
    w: 576, h: 768,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.14)',
  });

  const boardGrp = new THREE.Group();
  const pcb = makePcbBoard(2.12, 2.74, 0.125, frontPair, backPair);
  boardGrp.add(pcb);

  // 4 corner gold M3 mounting holes + extra upper-center hole matching photo!
  [[-0.84, 1.14], [0.84, 1.14], [-0.84, -1.14], [0.84, -1.14], [0.16, 1.06]].forEach(([mx, my]) =>
    addMountingHole(boardGrp, mx, my, 0.065, 0.165, 0.105)
  );

  // Center: Iconic square brushed-silver u-blox NEO-6M-0-001 shield can + QR mark!
  const ubloxTex = makeCanvasTex(320, 320, (ctx, w, h) => {
    ctx.fillStyle = '#dde3ea'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
    // Tiny DataMatrix QR square on top-left
    ctx.fillStyle = '#18181b';
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 6; x++) {
        if ((x + y * 3 + x * y) % 2 === 0) ctx.fillRect(36 + x * 13, 40 + y * 13, 12, 12);
      }
    }
    // Red u-blox dot logo + text
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(218, 86, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1f2937'; ctx.font = '800 32px "Inter", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('u-blox', 218, 138);
    ctx.font = '800 28px "JetBrains Mono", monospace';
    ctx.fillText('NEO-6M-0-001', w / 2, 196);
    ctx.fillStyle = '#64748b'; ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText('24229245827', w / 2, 232);
    ctx.fillText('0300 11', w / 2, 260);
  });
  const canSide = makeBrushedMat('#d5dce4', 0.2, 0.94);
  const shieldCan = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 1.04, 0.22),
    [canSide, canSide, canSide, canSide, new THREE.MeshStandardMaterial({ map: ubloxTex, roughness: 0.24, metalness: 0.72 }), canSide]
  );
  shieldCan.position.set(-0.18, 0.14, 0.17);
  shieldCan.castShadow = true;
  boardGrp.add(shieldCan);

  // Exposed silver castellated side solder pads around NEO-6M shield
  const padMat = tinMat();
  for (let i = 0; i < 8; i++) {
    const px = -0.68 + i * 0.145;
    const pB = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.06), padMat);
    pB.position.set(px, -0.40, 0.085); boardGrp.add(pB);
    const pT = pB.clone(); pT.position.y = 0.68; boardGrp.add(pT);
  }

  // Right side: SOIC-8 24C32 EEPROM IC + yellow-amber Tantalum capacitor!
  const eeprom = makeSmdIc(0.32, 0.42, 0.09, 4, '24C', '32');
  eeprom.position.set(0.68, 0.26, 0.105); boardGrp.add(eeprom);
  const tant = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.30, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.36 })
  );
  tant.position.set(0.68, -0.22, 0.125); boardGrp.add(tant);

  // Bottom-right: Miniature shiny silver coin-cell backup battery (MS621FE)!
  const batt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 24), chromeMat);
  batt.rotation.x = Math.PI / 2; batt.position.set(0.60, -0.68, 0.12); batt.castShadow = true; boardGrp.add(batt);

  // Bottom-center: 3.3V regulator + SMD resistors + blinking green PPS status LED!
  const reg = makeSmdIc(0.26, 0.18, 0.08, 3, '', '');
  reg.position.set(-0.08, -0.66, 0.095); boardGrp.add(reg);
  const ppsLed = makeSmdLed(0x22c55e, true);
  ppsLed.group.scale.setScalar(1.2);
  ppsLed.group.position.set(-0.46, -0.66, 0.09); boardGrp.add(ppsLed.group);

  // Top-left gold U.FL IPEX coax socket + mated right-angle gold plug!
  const ufl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 18), goldMat());
  ufl.rotation.x = Math.PI / 2; ufl.position.set(-0.46, 1.04, 0.12); boardGrp.add(ufl);
  const uflCap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 16), goldMat());
  uflCap.rotation.x = Math.PI / 2; uflCap.position.set(-0.46, 1.04, 0.21); boardGrp.add(uflCap);

  // Bottom row: 4 gold-plated ENIG through-hole pads matching exact order GND, TX, RX, VCC
  ['GND', 'TX', 'RX', 'VCC'].forEach((pinName, i) => {
    const px = -0.46 + i * 0.305;
    addMountingHole(boardGrp, px, -1.06, 0.065, 0.115, 0.062);
    const pObj = SENSORS.gps.pins.find((p) => p.n === pinName);
    if (pObj) hotspots.push(addPinHotspot(boardGrp, [px, -1.38, 0.08], pObj, pObj.col));
  });

  boardGrp.position.set(-1.05, -0.35, 0.58);
  boardGrp.rotation.x = -Math.PI / 2 + 0.32;
  boardGrp.updateMatrix();
  g.add(boardGrp);

  // --- EXTERNAL SQUARE CERAMIC PATCH ANTENNA (rear-right!) ---
  const antGrp = new THREE.Group();
  const antBase = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.56, 0.10), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 }));
  antGrp.add(antBase);
  const antShield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.48, 0.18), chromeMat);
  antShield.position.z = -0.09; antGrp.add(antShield);

  // Signature chamfered cream-beige ceramic dielectric block!
  const ceramicTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e8d1a0'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(34, 34, w - 68, h - 68);
    // Tiny central silver feed solder dome
    const rg = ctx.createRadialGradient(w * 0.56, h * 0.44, 4, w * 0.56, h * 0.44, 22);
    rg.addColorStop(0, '#f8fafc'); rg.addColorStop(1, '#94a3b8');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(w * 0.56, h * 0.44, 20, 0, Math.PI * 2); ctx.fill();
  });
  const cerSide = new THREE.MeshStandardMaterial({ color: 0xdfc48d, roughness: 0.38 });
  const ceramic = new THREE.Mesh(
    new THREE.BoxGeometry(1.44, 1.44, 0.24),
    [cerSide, cerSide, cerSide, cerSide, new THREE.MeshStandardMaterial({ map: ceramicTex, roughness: 0.26, metalness: 0.18 }), cerSide]
  );
  ceramic.position.z = 0.17;
  ceramic.castShadow = true;
  antGrp.add(ceramic);

  antGrp.position.set(1.45, -0.32, -0.45);
  antGrp.rotation.x = -Math.PI / 2 + 0.22;
  antGrp.rotation.z = -0.25;
  antGrp.updateMatrix();
  g.add(antGrp);

  // --- Seamless Thin Black U.FL Coax Cable arching cleanly UP & OVER the top PCB edge (ZERO clipping!) ---
  const uflWorld = new THREE.Vector3(-0.46, 1.04, 0.22).applyMatrix4(boardGrp.matrix);
  const uflLift = new THREE.Vector3(-0.46, 1.48, 0.34).applyMatrix4(boardGrp.matrix);
  const antEdge = new THREE.Vector3(-0.78, 0.0, 0.04).applyMatrix4(antGrp.matrix);
  const midHigh = uflLift.clone().lerp(antEdge, 0.45).add(new THREE.Vector3(0.0, 0.34, -0.18));
  const coax = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([uflWorld, uflLift, midHigh, antEdge]), 40, 0.032, 10, false),
    new THREE.MeshStandardMaterial({ color: 0x18191d, roughness: 0.45 })
  );
  coax.castShadow = true;
  g.add(coax);

  // --- PBR Textures for Realistic GPS Block III-Style Spacecraft Satellites ---
  // 1. Crinkled Gold Kapton MLI Thermal Blanket (color + normal/bump!)
  const mliMap = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d4a024'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      const sz = 14 + Math.random() * 28;
      const l = 38 + Math.random() * 34;
      ctx.fillStyle = `hsl(${41 + Math.random() * 8}, 86%, ${l}%)`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + sz, y + (Math.random() - 0.5) * sz);
      ctx.lineTo(x + (Math.random() - 0.5) * sz, y + sz);
      ctx.closePath(); ctx.fill();
    }
  });
  const mliBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      const sz = 12 + Math.random() * 26;
      const v = Math.round(40 + Math.random() * 190);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + sz, y + (Math.random() - 0.5) * sz);
      ctx.lineTo(x + (Math.random() - 0.5) * sz, y + sz);
      ctx.closePath(); ctx.fill();
    }
  }, { linear: true });

  // 2. Monocrystalline Silicon Solar Array Cells + Silver Busbars (color + bump!)
  const solarMap = makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#0f2854'; ctx.fillRect(0, 0, w, h);
    const cols = 6, rows = 3;
    const cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const gC = ctx.createLinearGradient(c * cw, r * ch, (c + 1) * cw, (r + 1) * ch);
        gC.addColorStop(0, '#0b1e42'); gC.addColorStop(0.5, '#1d4ed8'); gC.addColorStop(1, '#0d2654');
        ctx.fillStyle = gC;
        ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
        // Fine silver micro-fingers
        ctx.fillStyle = 'rgba(203,213,225,0.45)';
        for (let fx = 8; fx < cw - 4; fx += 9) ctx.fillRect(c * cw + fx, r * ch + 2, 1.5, ch - 4);
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.5;
        ctx.strokeRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
      }
    }
  });
  const solarBump = makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#404040'; ctx.fillRect(0, 0, w, h);
    const cols = 6, rows = 3;
    const cw = w / cols, ch = h / rows;
    ctx.strokeStyle = '#e5e5e5'; ctx.lineWidth = 4;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) ctx.strokeRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
    }
  }, { linear: true });

  const mliMat = new THREE.MeshStandardMaterial({
    map: mliMap,
    bumpMap: mliBump,
    bumpScale: 0.025,
    metalness: 0.92,
    roughness: 0.28,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    map: solarMap,
    bumpMap: solarBump,
    bumpScale: 0.014,
    metalness: 0.55,
    roughness: 0.16,
  });
  const strutMat = makeBrushedMat('#cbd5e1', 0.22, 0.94);

  // --- 3 Realistic Orbiting GPS Satellites + Signal Beams targeting the Ceramic Patch! ---
  const antTop = new THREE.Vector3(0, 0, 0.32).applyMatrix4(antGrp.matrix);
  const sats = Array.from({ length: 3 }, (_, i) => {
    const sg = new THREE.Group();
    // Crinkled gold Kapton octagonal bus body + silver trim collar
    const sBody = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.18, 8), mliMat);
    sBody.castShadow = true;
    sg.add(sBody);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.025, 16), strutMat);
    collar.position.y = -0.08; sg.add(collar);

    // Metallic hinge booms + twin articulated solar array wings!
    [-1, 1].forEach((side) => {
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), strutMat);
      boom.rotation.z = Math.PI / 2; boom.position.x = side * 0.18; sg.add(boom);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.018, 0.175), strutMat);
      frame.position.x = side * 0.44;
      const cellTop = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.024, 0.155), solarMat);
      cellTop.position.x = side * 0.44;
      sg.add(frame, cellTop);
    });

    // Bottom L-band helical transmit antenna pointing toward Earth / patch!
    const lAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.042, 0.09, 12), chromeMat);
    lAnt.position.y = -0.13; sg.add(lAnt);

    sg.userData = { angle: (i / 3) * Math.PI * 2, radius: 1.55 };
    g.add(sg);

    const beamMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
    const bGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), antTop.clone()]);
    const line = new THREE.Line(bGeo, beamMat);
    g.add(line);
    return { sg, line, beamMat };
  });

  scene.add(g);
  let fixLevel = 2; // 0=search, 1=2D, 2=3D lock
  return {
    setFix(lvl) {
      fixLevel = lvl;
      sats.forEach((s, i) => {
        s.line.visible = lvl === 2 || (lvl === 1 && i < 2);
      });
    },
    tick(t, _dt, reduced) {
      sats.forEach((s, i) => {
        const a = s.sg.userData.angle + (reduced ? 0 : t * 0.48);
        const px = antTop.x + Math.cos(a) * s.sg.userData.radius;
        const pz = antTop.z + Math.sin(a) * (s.sg.userData.radius * 0.72);
        const py = 1.65 + Math.sin(t * 1.4 + i) * 0.12;
        s.sg.position.set(px, py, pz);
        s.sg.rotation.y = -a;
        const pos = s.line.geometry.attributes.position;
        pos.setXYZ(0, px, py, pz);
        pos.setXYZ(1, antTop.x, antTop.y, antTop.z);
        pos.needsUpdate = true;
      });
      // Classic 1 Hz PPS LED blink when locked!
      const blink = fixLevel === 2 ? (Math.sin(t * 6.28) > 0.35) : (fixLevel === 1 ? (Math.sin(t * 2.5) > 0.2) : false);
      ppsLed.mat.color.setHex(blink ? 0x4ade80 : 0x334155);
      ppsLed.mat.emissive.setHex(blink ? 0x22c55e : 0x000000);
      ppsLed.mat.emissiveIntensity = blink ? 2.0 : 0;
      if (!reduced) g.rotation.y = Math.sin(t * 0.24) * 0.18;
    },
  };
}

/** 24. Sharp GP2Y1014AU0F Compact Optical Dust / PM2.5 Sensor — exact diagram wire order + shield & dust motes */
export function buildDust(scene, hotspots) {
  const g = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.48, metalness: 0.08 });
  const shieldMat = makeBrushedMat('#dfe5ec', 0.16, 0.96);
  shieldMat.transparent = true;
  shieldMat.opacity = 1.0;

  // --- Lower Matte-Black ABS Optical Chamber Body ---
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.56, 1.88), bodyMat);
  base.position.y = -0.22;
  base.castShadow = true; base.receiveShadow = true;
  g.add(base);

  // Subtle black front corner notch cutout housing connector
  const shieldGrp = new THREE.Group();
  // Stamped brushed stainless-steel top cover plate (beveled raised plateau!)
  const topPlate = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.18, 1.84), shieldMat);
  topPlate.position.y = 0.14; topPlate.castShadow = true;
  shieldGrp.add(topPlate);

  // Central dark circular optical dust-sampling chimney hole (r = 0.34)
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x05070d });
  const centerHole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.78, 32), holeMat);
  centerHole.position.set(0.05, -0.02, -0.02);
  g.add(centerHole);
  // Crisp thin bevel collar ring around central chimney hole
  const cRim = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.022, 12, 32), shieldMat);
  cRim.rotation.x = Math.PI / 2; cRim.position.set(0.05, 0.232, -0.02);
  shieldGrp.add(cRim);

  // Exact photo cluster of 5 small calibration/access holes + 1 recessed trimpot screw hole
  [[0.52, -0.35, 0.095], [0.76, -0.20, 0.09], [0.64, -0.62, 0.085], [0.22, -0.58, 0.085], [0.40, -0.46, 0.085], [-0.45, -0.42, 0.10]].forEach(([hx, hz, hr]) => {
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(hr, hr, 0.22, 18), holeMat);
    sh.position.set(hx, 0.15, hz);
    shieldGrp.add(sh);
  });

  // Two diagonal recessed circular mounting wells + shiny Phillips screws!
  [[-1.08, 0.56], [1.08, -0.52]].forEach(([sx, sz]) => {
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4 }));
    well.position.set(sx, 0.22, sz); shieldGrp.add(well);
    const scr = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 18), makeBrushedMat('#f1f5f9', 0.16, 0.96));
    scr.position.set(sx, 0.24, sz); shieldGrp.add(scr);
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.024), holeMat);
    c1.position.set(sx, 0.275, sz);
    const c2 = c1.clone(); c2.rotation.y = Math.PI / 2;
    shieldGrp.add(c1, c2);
  });
  g.add(shieldGrp);

  // --- Internal Optical Chamber (revealed on Cutaway Shield!): angled IR LED + Photodiode ---
  const inner = new THREE.Group();
  const irLed = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 16), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
  irLed.rotation.z = Math.PI / 2; irLed.rotation.y = -0.35; irLed.position.set(-0.62, 0.02, -0.25); inner.add(irLed);
  const pd = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5 }));
  pd.rotation.z = Math.PI / 2; pd.rotation.y = 0.35; pd.position.set(0.68, 0.02, -0.25); inner.add(pd);
  const scatterBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 8), new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.55 }));
  scatterBeam.rotation.z = Math.PI / 2; scatterBeam.position.set(-0.22, 0.02, -0.14); inner.add(scatterBeam);
  g.add(inner);

  // --- Cream-White 6-Pin JST Connector recessed along front edge (+Z) ---
  const jst = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.26, 0.38),
    new THREE.MeshStandardMaterial({ color: 0xf5f0dc, roughness: 0.36 })
  );
  jst.position.set(-0.12, 0.08, 0.72);
  jst.castShadow = true;
  g.add(jst);

  // Exact 6-wire harness matching GP2Y1014AU0F pinout diagram: Blue, Green, Grey, Yellow, Black, Red!
  const wirePalette = [
    { hex: 0x2563eb, pin: SENSORS.dust.pins[0] }, // Blue   V-LED
    { hex: 0x16a34a, pin: SENSORS.dust.pins[1] }, // Green  LED-GND
    { hex: 0x94a3b8, pin: SENSORS.dust.pins[2] }, // Grey   LED
    { hex: 0xfacc15, pin: SENSORS.dust.pins[3] }, // Yellow S-GND
    { hex: 0x18181b, pin: SENSORS.dust.pins[4] }, // Black  Vo
    { hex: 0xef4444, pin: SENSORS.dust.pins[5] }, // Red    VCC
  ];
  wirePalette.forEach((wp, i) => {
    const startX = -0.56 + i * 0.175;
    const pts = [
      new THREE.Vector3(startX, 0.08, 0.90),
      new THREE.Vector3(startX + 0.05, 0.04, 1.38 + (i % 2) * 0.06),
      new THREE.Vector3(startX + 0.42, -0.12, 1.62 + i * 0.05),
      new THREE.Vector3(0.75 + i * 0.11, -0.18, 1.32 + (i % 3) * 0.08),
      new THREE.Vector3(1.15 + i * 0.10, -0.16, 0.92 + i * 0.06),
    ];
    const wt = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.028, 8, false),
      new THREE.MeshStandardMaterial({ color: wp.hex, roughness: 0.42 })
    );
    wt.castShadow = true;
    g.add(wt);

    const endP = pts[pts.length - 1];
    if (wp.pin) hotspots.push(addPinHotspot(g, [endP.x + 0.06, endP.y, endP.z], wp.pin, wp.pin.col));
  });

  // --- Animated Floating PM2.5 Dust Motes passing through central chimney hole! ---
  const motes = Array.from({ length: 22 }, (_, i) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.036 + (i % 3) * 0.014, 8, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde047 : 0xe2e8f0, transparent: true, opacity: 0.72 })
    );
    m.userData = {
      ox: 0.05 + (Math.random() - 0.5) * 0.42,
      oz: -0.02 + (Math.random() - 0.5) * 0.42,
      phase: i / 22,
    };
    g.add(m);
    return m;
  });

  // Gentle tilted view so stainless top cover, central hole, screws & 6-wire harness all pop!
  g.rotation.x = 0.55;
  g.position.set(-0.22, 0.05, -0.25);
  scene.add(g);

  let dustUg = 85;
  let cutaway = false;
  return {
    setDust(ug) {
      dustUg = ug;
      scatterBeam.material.opacity = 0.25 + (ug / 500) * 0.65;
    },
    setCutaway(on) { cutaway = on; },
    tick(t, _dt, reduced) {
      shieldMat.opacity = THREE.MathUtils.lerp(shieldMat.opacity, cutaway ? 0.18 : 1.0, 0.1);
      shieldMat.depthWrite = !cutaway;

      const count = Math.max(2, Math.round((dustUg / 500) * motes.length));
      motes.forEach((m, i) => {
        m.visible = i < count;
        if (!m.visible) return;
        const p = reduced ? 0.5 : (t * 0.52 + m.userData.phase) % 1;
        m.position.set(m.userData.ox + Math.sin(t * 2 + i) * 0.04, THREE.MathUtils.lerp(1.35, -0.42, p), m.userData.oz);
      });
      if (!reduced) g.rotation.y = Math.sin(t * 0.28) * 0.20;
    },
  };
}
