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

/** 24. Sharp GP2Y1014AU0F Compact Optical Dust / PM2.5 Sensor — hyper-real beveled shield, PBR ABS & organized 6-wire harness */
export function buildDust(scene, hotspots) {
  const g = new THREE.Group();

  // --- PBR Texture Pairs ---
  // 1. Stippled matte-black ABS housing (color + bump + roughness)
  const absColor = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1f2126'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6500; i++) {
      const v = 22 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
    }
  }, { repeatX: 2, repeatY: 2 });
  const absBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 7500; i++) {
      const v = 60 + Math.floor(Math.random() * 140);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6);
    }
  }, { repeatX: 2, repeatY: 2, linear: true });

  // 2. Stamped brushed stainless-steel EMI shield (fine directional micro-grain)
  const ssColor = makeCanvasTex(512, 256, (ctx, w, h) => {
    const gr = ctx.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#cfd6de'); gr.addColorStop(0.35, '#eef2f6');
    gr.addColorStop(0.68, '#d4dbe3'); gr.addColorStop(1, '#e6ebf0');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const y = Math.random() * h;
      const a = 0.03 + Math.random() * 0.05;
      ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${a})` : `rgba(71,85,105,${a})`;
      ctx.fillRect(0, y, w, 1);
    }
  });
  const ssBump = makeCanvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1200; i++) {
      const v = 108 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, Math.random() * h, w, 1);
    }
  }, { linear: true });

  const bodyMat = new THREE.MeshStandardMaterial({
    map: absColor, bumpMap: absBump, bumpScale: 0.014, roughness: 0.62, metalness: 0.08,
  });
  const shieldMat = new THREE.MeshStandardMaterial({
    map: ssColor, bumpMap: ssBump, bumpScale: 0.006,
    roughness: 0.21, metalness: 0.94, transparent: true, opacity: 1.0,
  });
  const chromeScrewMat = makeBrushedMat('#f1f5f9', 0.14, 0.97);
  const darkRecessMat = new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.72, metalness: 0.05 });

  // Helper to trace a rounded rectangle shape (in X, Y — rotated to lie flat in X, Z)
  const makeRoundedRect = (w, h, r) => {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };

  // --- 1. Lower Matte-Black Beveled ABS Housing + Mounting Flange ---
  const absShape = makeRoundedRect(2.94, 1.96, 0.14);
  // Real central chimney through-hole bored through the black ABS body!
  const absChimney = new THREE.Path();
  absChimney.absarc(0.06, -0.02, 0.30, 0, Math.PI * 2, true);
  absShape.holes.push(absChimney);
  const baseGeo = new THREE.ExtrudeGeometry(absShape, {
    depth: 0.48, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.042, bevelSegments: 4,
  });
  baseGeo.rotateX(-Math.PI / 2);
  baseGeo.translate(0, -0.46, 0);
  const base = new THREE.Mesh(baseGeo, bodyMat);
  base.castShadow = true; base.receiveShadow = true;
  g.add(base);

  // Lower perimeter mounting skirt flange (beveled black lip + protruding corner tabs)
  const skirtShape = makeRoundedRect(3.04, 2.04, 0.16);
  const skirtGeo = new THREE.ExtrudeGeometry(skirtShape, {
    depth: 0.10, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3,
  });
  skirtGeo.rotateX(-Math.PI / 2);
  skirtGeo.translate(0, -0.50, 0);
  const skirt = new THREE.Mesh(skirtGeo, bodyMat);
  skirt.receiveShadow = true;
  g.add(skirt);

  // --- 2. Beveled Stamped Stainless-Steel EMI Shield (EXACT photo cutout & real punched holes!) ---
  const shieldGrp = new THREE.Group();
  // Outer shape traced CCW in (X, Y) where after rotateX(-PI/2): +Y_shape -> -Z_world, -Y_shape -> +Z_world (front edge!)
  const sw = 2.86, sh = 1.88, sr = 0.12;
  const x0 = -sw / 2, x1 = sw / 2, y0 = -sh / 2, y1 = sh / 2;
  const sShape = new THREE.Shape();
  // Start bottom-left corner, travel right across front edge (+Z_world = y0) with authentic stepped JST notch!
  sShape.moveTo(x0 + sr, y0);
  sShape.lineTo(-1.02, y0);
  // Step IN for recessed JST connector & front optical cavities
  sShape.lineTo(-0.98, y0 + 0.56);
  sShape.lineTo(-0.78, y0 + 0.62);
  sShape.lineTo(-0.08, y0 + 0.62);
  sShape.lineTo(0.28, y0 + 0.14);
  sShape.lineTo(0.18, y0);
  // Continue along front edge to bottom-right
  sShape.lineTo(x1 - sr, y0); sShape.quadraticCurveTo(x1, y0, x1, y0 + sr);
  // Right edge to top-right
  sShape.lineTo(x1, y1 - sr); sShape.quadraticCurveTo(x1, y1, x1 - sr, y1);
  // Back edge to top-left
  sShape.lineTo(x0 + sr, y1); sShape.quadraticCurveTo(x0, y1, x0, y1 - sr);
  // Left edge back down
  sShape.lineTo(x0, y0 + sr); sShape.quadraticCurveTo(x0, y0, x0 + sr, y0);

  // Real punched circular holes! Note Y_shape = -Z_world
  const addPunch = (hx, hz, r) => {
    const hp = new THREE.Path();
    hp.absarc(hx, -hz, r, 0, Math.PI * 2, true);
    sShape.holes.push(hp);
  };
  // Central large optical dust-sampling chimney
  addPunch(0.06, 0.02, 0.295);
  // Upper-left calibration screw hole
  addPunch(-0.44, -0.44, 0.105);
  // Exact photo 6-hole array (top-center, top-right, & 4-hole descending arc to right of chimney)
  [
    [0.18, -0.58, 0.095],
    [0.92, -0.56, 0.092],
    [0.39, -0.32, 0.092],
    [0.54, -0.16, 0.092],
    [0.72, -0.02, 0.090],
    [0.94, -0.16, 0.088],
  ].forEach(([hx, hz, hr]) => addPunch(hx, hz, hr));

  // Extrude with smooth chamfered stamped-metal bevel!
  const shieldGeo = new THREE.ExtrudeGeometry(sShape, {
    depth: 0.12, bevelEnabled: true, bevelThickness: 0.048, bevelSize: 0.032, bevelSegments: 5,
  });
  shieldGeo.rotateX(-Math.PI / 2);
  shieldGeo.translate(0, 0.075, 0);
  const topPlate = new THREE.Mesh(shieldGeo, shieldMat);
  topPlate.castShadow = true; topPlate.receiveShadow = true;
  shieldGrp.add(topPlate);

  // Subtle folded stamped stainless side flange skirt wrapping top of ABS body
  const skirtWalls = [
    [2.90, 0.16, 0.03, 0, 0.06, -0.95],     // back wall
    [0.03, 0.16, 1.92, 1.44, 0.06, 0],      // right wall
    [0.03, 0.16, 1.92, -1.44, 0.06, 0],     // left wall
    [1.30, 0.16, 0.03, 0.80, 0.06, 0.95],   // front-right wall
  ];
  skirtWalls.forEach(([w, h, d, wx, wy, wz]) => {
    const swMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), shieldMat);
    swMesh.position.set(wx, wy, wz);
    swMesh.castShadow = true;
    shieldGrp.add(swMesh);
  });

  // Dark interior floor liners inside chimney & small holes for deep photographic contrast
  const chimneyInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.285, 0.285, 0.56, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x05070c, side: THREE.BackSide })
  );
  chimneyInner.position.set(0.06, -0.14, 0.02);
  g.add(chimneyInner);
  const chimneyFloor = new THREE.Mesh(new THREE.CircleGeometry(0.29, 28), new THREE.MeshBasicMaterial({ color: 0x04060a }));
  chimneyFloor.rotation.x = -Math.PI / 2; chimneyFloor.position.set(0.06, -0.44, 0.02);
  g.add(chimneyFloor);

  // Recessed miniature calibration screw inside upper-left hole (-0.44, -0.44)
  const calWell = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.04, 18), darkRecessMat);
  calWell.position.set(-0.44, 0.09, -0.44);
  const calHead = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.045, 18), chromeScrewMat);
  calHead.position.set(-0.44, 0.115, -0.44);
  const calS1 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.016), darkRecessMat);
  calS1.position.set(-0.44, 0.14, -0.44);
  const calS2 = calS1.clone(); calS2.rotation.y = Math.PI / 2;
  shieldGrp.add(calWell, calHead, calS1, calS2);

  // Two diagonal stamped screw pocket wells + shiny pan-head Phillips screws!
  [[-1.14, 0.36], [1.14, -0.34]].forEach(([sx, sz]) => {
    const dimple = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.038, 12, 24),
      shieldMat
    );
    dimple.rotation.x = Math.PI / 2; dimple.position.set(sx, 0.21, sz);
    shieldGrp.add(dimple);
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.115, 0.08, 22), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.85 }));
    well.position.set(sx, 0.185, sz); shieldGrp.add(well);
    // Beveled dome pan-head Phillips screw
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), chromeScrewMat);
    head.scale.set(1, 0.52, 1);
    head.position.set(sx, 0.215, sz); shieldGrp.add(head);
    const slot1 = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.025, 0.022), darkRecessMat);
    slot1.position.set(sx, 0.262, sz);
    const slot2 = slot1.clone(); slot2.rotation.y = Math.PI / 2;
    shieldGrp.add(slot1, slot2);
  });
  g.add(shieldGrp);

  // Front-left black optical cavities flanking the JST notch (visible in photo!)
  const leftCav = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.36), darkRecessMat);
  leftCav.position.set(-1.18, 0.04, 0.72);
  g.add(leftCav);
  const rightCav = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.30), darkRecessMat);
  rightCav.position.set(0.02, 0.04, 0.68);
  rightCav.rotation.y = -0.35;
  g.add(rightCav);

  // --- 3. Internal Optical Chamber (revealed on Cutaway Shield!): angled IR LED + Photodiode ---
  const inner = new THREE.Group();
  const irLed = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 16), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
  irLed.rotation.z = Math.PI / 2; irLed.rotation.y = -0.35; irLed.position.set(-0.62, -0.02, -0.18); inner.add(irLed);
  const pd = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5 }));
  pd.rotation.z = Math.PI / 2; pd.rotation.y = 0.35; pd.position.set(0.68, -0.02, -0.18); inner.add(pd);
  const scatterBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.90, 8), new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.55 }));
  scatterBeam.rotation.z = Math.PI / 2; scatterBeam.position.set(-0.18, -0.02, -0.06); inner.add(scatterBeam);
  g.add(inner);

  // --- 4. Cream-Ivory Molded 6-Pin JST-PH Socket sitting cleanly in front-left notch ---
  const jstMat = new THREE.MeshStandardMaterial({ color: 0xf3ecd2, roughness: 0.36, metalness: 0.04 });
  const jstGrp = new THREE.Group();
  const jstShape = makeRoundedRect(0.96, 0.34, 0.03);
  const jstGeo = new THREE.ExtrudeGeometry(jstShape, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 2 });
  jstGeo.rotateX(-Math.PI / 2);
  jstGeo.translate(0, -0.12, 0);
  const jstBody = new THREE.Mesh(jstGeo, jstMat);
  jstBody.castShadow = true;
  jstGrp.add(jstBody);
  // Top retention flange ridge + side guide ears
  const jstLip = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.055, 0.14), jstMat);
  jstLip.position.set(0, 0.14, 0.12);
  jstGrp.add(jstLip);
  // 6 crisp rectangular top contact windows + metallic crimp pins inside!
  const bayMat = tinMat();
  for (let i = 0; i < 6; i++) {
    const bx = -0.345 + i * 0.138;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.03, 0.09), darkRecessMat);
    win.position.set(bx, 0.142, 0.02);
    const pinTip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.045, 0.08), bayMat);
    pinTip.position.set(bx, 0.02, 0.19);
    jstGrp.add(win, pinTip);
  }
  jstGrp.position.set(-0.54, 0.05, 0.62);
  g.add(jstGrp);

  // --- 5. NEATLY ORGANIZED Parallel 6-Wire Harness (exact diagram order + zero overlap!) ---
  const wirePalette = [
    { hex: 0x2563eb, pin: SENSORS.dust.pins[0] }, // Blue   V-LED
    { hex: 0x16a34a, pin: SENSORS.dust.pins[1] }, // Green  LED-GND
    { hex: 0x94a3b8, pin: SENSORS.dust.pins[2] }, // Grey   LED
    { hex: 0xfacc15, pin: SENSORS.dust.pins[3] }, // Yellow S-GND
    { hex: 0x1c1e22, pin: SENSORS.dust.pins[4] }, // Black  Vo
    { hex: 0xef4444, pin: SENSORS.dust.pins[5] }, // Red    VCC
  ];
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.18 });

  // Clean parallel sweeping lanes curving gently right into a neat fanned termination row
  const curveMid = new THREE.Vector3();
  wirePalette.forEach((wp, i) => {
    const laneOffset = i * 0.068;            // dedicated parallel lane spacing
    const startX = -0.54 - 0.345 + i * 0.138;
    const pts = [
      new THREE.Vector3(startX, 0.05, 0.81),                         // exact JST bay exit
      new THREE.Vector3(startX, 0.02, 1.18),                         // straight parallel exit
      new THREE.Vector3(startX + 0.18 + laneOffset * 0.3, -0.06, 1.48 + (5 - i) * 0.062), // smooth outer-nested bend
      new THREE.Vector3(0.45 + laneOffset * 0.55, -0.10, 1.62 + (5 - i) * 0.055),         // sweeping front curve
      new THREE.Vector3(1.18 + laneOffset * 0.65, -0.10, 1.46 - i * 0.085),               // parallel right exit
      new THREE.Vector3(1.66 + laneOffset * 0.40, -0.10, 1.16 - i * 0.135),               // tidy fanned tips
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const wt = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 44, 0.026, 10, false),
      new THREE.MeshStandardMaterial({ color: wp.hex, roughness: 0.40, metalness: 0.06 })
    );
    wt.castShadow = true;
    g.add(wt);

    // Stripped shiny tinned copper tip aligned cleanly along end tangent!
    const endP = curve.getPoint(1);
    const tan = curve.getTangent(1).normalize();
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 10), tipMat);
    tip.position.copy(endP).addScaledVector(tan, 0.08);
    tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
    g.add(tip);

    // Pin hotspot right at the stripped end
    if (wp.pin) {
      const hp = endP.clone().addScaledVector(tan, 0.20);
      hotspots.push(addPinHotspot(g, [hp.x, hp.y, hp.z], wp.pin, wp.pin.col));
    }
    if (i === 2) curveMid.copy(curve.getPoint(0.56));
  });

  // Subtle matte-black cable-tie organizer band hugging across all 6 parallel wire lanes!
  const tie = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.095, 0.36),
    darkRecessMat
  );
  tie.position.set(0.54, -0.10, 1.76);
  tie.rotation.y = -0.35;
  g.add(tie);

  // --- 6. Animated Floating PM2.5 Dust Motes passing through central chimney hole! ---
  const motes = Array.from({ length: 22 }, (_, i) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.036 + (i % 3) * 0.014, 8, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde047 : 0xe2e8f0, transparent: true, opacity: 0.72 })
    );
    m.userData = {
      ox: 0.06 + (Math.random() - 0.5) * 0.36,
      oz: 0.02 + (Math.random() - 0.5) * 0.36,
      phase: i / 22,
    };
    g.add(m);
    return m;
  });

  // Show off the beveled stainless cover, punched holes, JST socket & organized ribbon harness
  g.rotation.x = 0.58;
  g.position.set(-0.28, 0.06, -0.22);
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
      shieldMat.opacity = THREE.MathUtils.lerp(shieldMat.opacity, cutaway ? 0.16 : 1.0, 0.1);
      shieldMat.depthWrite = !cutaway;

      const count = Math.max(2, Math.round((dustUg / 500) * motes.length));
      motes.forEach((m, i) => {
        m.visible = i < count;
        if (!m.visible) return;
        const p = reduced ? 0.5 : (t * 0.52 + m.userData.phase) % 1;
        m.position.set(m.userData.ox + Math.sin(t * 2 + i) * 0.04, THREE.MathUtils.lerp(1.30, -0.40, p), m.userData.oz);
      });
      if (!reduced) g.rotation.y = Math.sin(t * 0.24) * 0.18;
    },
  };
}

/** 27. AD8232 Single-Lead ECG Heart Rate Monitor — hyper-real PBR red PCB, TRS plug, zero-overlap 3-lead harness & Ag/AgCl pads */
export function buildEcg(scene, hotspots) {
  const g = new THREE.Group();

  // --- Shared PBR Material Pairs ---
  const chromeMat = makeBrushedMat('#eef2f6', 0.14, 0.97);
  const greyCableMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.56, metalness: 0.06 });
  const greyBootMat = new THREE.MeshStandardMaterial({ color: 0x7b818c, roughness: 0.44, metalness: 0.08 });

  // White medical PE foam texture + micro-pore bump map for ECG electrode pads
  const foamColor = makeCanvasTex(512, 512, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    ctx.fillStyle = '#f8f9fa'; ctx.fillRect(0, 0, w, h);
    // Subtle stippled medical foam pores
    for (let i = 0; i < 4200; i++) {
      const v = 236 + Math.floor(Math.random() * 18);
      ctx.fillStyle = `rgb(${v},${v},${v + 1})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    // Lower woven mesh pull-tab crescent texture (authentic photo detail!)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.48, 0.55, 2.58);
    ctx.closePath();
    ctx.clip();
    ctx.strokeStyle = 'rgba(148,163,184,0.32)';
    ctx.lineWidth = 2;
    for (let i = -w; i < w * 2; i += 10) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
    }
    ctx.restore();
    // Subtle pale-teal circular "ECG electrode" medical ring print
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#0d9488';
    ctx.font = '700 22px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const txt = 'ECG electrode  •  Ag/AgCl  •  Single Use  •  ';
    const r = w * 0.30;
    for (let i = 0; i < txt.length; i++) {
      const ang = (i / txt.length) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.rotate(ang);
      ctx.fillText(txt[i], 0, -r);
      ctx.restore();
    }
    ctx.restore();
  });
  const foamBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4500; i++) {
      const v = 100 + Math.floor(Math.random() * 60);
      ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(Math.random() * w, Math.random() * h, 1.8, 1.8);
    }
  }, { linear: true });

  // Back side of disposable pad: glossy adhesive liner + translucent hydrogel disc center
  const padBackTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    ctx.fillStyle = '#f1f5f9'; ctx.fillRect(0, 0, w, h);
    const rg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 78);
    rg.addColorStop(0, '#cbd5e1'); rg.addColorStop(0.55, '#e2e8f0'); rg.addColorStop(1, '#94a3b8');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(cx, cy, 78, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.45)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, 80, 0, Math.PI * 2); ctx.stroke();
  });

  // --- 1. Glossy Crimson-Red AD8232 SparkFun-Style Breakout PCB ---
  const frontPair = makePcbPair('#b91c1c', '', '', {
    w: 512, h: 640,
    edgeBorder: false,
    traceHex: 'rgba(254,202,202,0.2)',
    extraDraw: (ctx, w, h) => {
      // Iconic white ECG HEART logo at bottom-right beside 3.5mm jack!
      ctx.save();
      ctx.translate(w * 0.68, h * 0.72);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, 42);
      ctx.bezierCurveTo(-56, 4, -58, -42, -26, -44);
      ctx.bezierCurveTo(-8, -45, 0, -28, 0, -22);
      ctx.bezierCurveTo(0, -28, 8, -45, 26, -44);
      ctx.bezierCurveTo(58, -42, 56, 4, 0, 42);
      ctx.stroke();
      // ECG pulse wave line through the heart
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-46, -2); ctx.lineTo(-18, -2); ctx.lineTo(-10, -26);
      ctx.lineTo(0, 22); ctx.lineTo(12, -16); ctx.lineTo(20, -2); ctx.lineTo(46, -2);
      ctx.stroke();
      ctx.restore();

      // Title silkscreen
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('AD8232', w * 0.44, h * 0.14);
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText('ECG MONITOR', w * 0.44, h * 0.21);

      // Right-edge 6-pin vertical silkscreen matching header order top->bottom
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fef9c3';
      ctx.font = '800 22px "JetBrains Mono", monospace';
      ['GND', '3.3V', 'OUT', 'LO-', 'LO+', 'SDN'].forEach((lbl, i) => {
        ctx.fillText(lbl, w * 0.80, h * (0.23 + i * 0.105));
      });

      // Left-edge RA / LA / RL markings
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ['RA', 'LA', 'RL'].forEach((lbl, i) => {
        ctx.fillText(lbl, w * 0.12, h * (0.30 + i * 0.10));
      });
    },
  });
  const backPair = makePcbPair('#991b1b', 'AD8232', 'SINGLE-LEAD ECG', {
    w: 512, h: 640,
    edgeBorder: false,
    traceHex: 'rgba(254,202,202,0.14)',
  });

  const boardGrp = new THREE.Group();
  const pcb = makePcbBoard(1.56, 1.88, 0.095, frontPair, backPair);
  boardGrp.add(pcb);

  // Corner mounting holes (gold ENIG)
  [[-0.64, 0.78], [0.64, 0.78], [-0.64, -0.78]].forEach(([mx, my]) =>
    addMountingHole(boardGrp, mx, my, 0.052, 0.115, 0.064)
  );

  // 6 Gold ENIG through-hole breakout pads along RIGHT edge (+X)
  ['GND', '3.3V', 'OUTPUT', 'LO-', 'LO+', 'SDN'].forEach((pinName, i) => {
    const py = 0.51 - i * 0.198;
    addMountingHole(boardGrp, 0.62, py, 0.052, 0.088, 0.044);
    const pObj = SENSORS.ecg.pins.find((p) => p.n === pinName);
    if (pObj) hotspots.push(addPinHotspot(boardGrp, [0.90, py, 0.055], pObj, pObj.col));
  });

  // 3 secondary RA / LA / RL pads on left edge
  [0.36, 0.17, -0.02].forEach((py) => addMountingHole(boardGrp, -0.62, py, 0.052, 0.072, 0.036));

  // Center-left: Black QFN-20 AD8232 instrumentation amp IC + dense surrounding SMD array!
  const qfn = makeSmdIc(0.30, 0.30, 0.065, 5, '8232', '');
  qfn.position.set(-0.08, 0.24, 0.078);
  boardGrp.add(qfn);

  [
    [-0.36, 0.52, 'cap'], [-0.36, 0.38, 'res'], [-0.36, 0.22, 'cap'], [-0.36, 0.06, 'res'],
    [0.24, 0.44, 'res'], [0.24, 0.28, 'cap'], [0.24, 0.12, 'res'], [-0.08, -0.06, 'cap'],
    [-0.32, -0.14, 'cap'], [0.16, -0.12, 'res'], [0.02, 0.56, 'cap'],
  ].forEach(([px, py, kind]) => {
    const smd = makeSmdPart(kind, 1.0);
    smd.position.set(px, py, 0.066);
    boardGrp.add(smd);
  });

  // Pulsing red heartbeat indicator LED on PCB (flashes strictly with QRS spike!)
  const hbLed = makeSmdLed(0xef4444, true);
  hbLed.group.scale.setScalar(1.25);
  hbLed.group.position.set(-0.08, 0.72, 0.07);
  boardGrp.add(hbLed.group);

  // Iconic Black 3.5 mm TRS Stereo Jack Socket along lower-left edge, pointing straight LEFT (-X)!
  const jackBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.34, 0.24),
    darkEpoxyMat()
  );
  jackBody.position.set(-0.38, -0.52, 0.165);
  jackBody.castShadow = true;
  const jackLip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.16, 24),
    chromeMat
  );
  jackLip.rotation.z = Math.PI / 2;
  jackLip.position.set(-0.79, -0.52, 0.165);
  const jackHole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.18, 20),
    new THREE.MeshBasicMaterial({ color: 0x05070c })
  );
  jackHole.rotation.z = Math.PI / 2;
  jackHole.position.set(-0.80, -0.52, 0.165);
  boardGrp.add(jackBody, jackLip, jackHole);

  // Lie PCB flat in X-Z world plane: local (x, y, z) -> world (boardX + x, z, boardZ - y)
  boardGrp.position.set(-0.28, 0.0, -0.32);
  boardGrp.rotation.x = -Math.PI / 2;
  boardGrp.updateMatrix();
  g.add(boardGrp);

  // --- 2. Mated Gold-Plated Right-Angle 3.5 mm TRS Audio Plug (exact jack alignment!) ---
  const plugGrp = new THREE.Group();
  const goldPlug = goldMat();
  // Gold TRS barrel entering chrome jack sleeve cleanly
  const trsShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.32, 20), goldPlug);
  trsShaft.rotation.z = Math.PI / 2;
  trsShaft.position.set(0.18, 0, 0);
  plugGrp.add(trsShaft);
  // Two iconic black insulating TRS rings
  [0.14, 0.24].forEach((rx) => {
    const ir = new THREE.Mesh(new THREE.CylinderGeometry(0.071, 0.071, 0.024, 18), darkEpoxyMat());
    ir.rotation.z = Math.PI / 2; ir.position.set(rx, 0, 0); plugGrp.add(ir);
  });
  // Light-grey molded right-angle elbow + ribbed strain-relief boot pointing straight toward +Z!
  const elbow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.36), greyBootMat);
  elbow.position.set(-0.04, 0, 0.12);
  elbow.castShadow = true;
  plugGrp.add(elbow);
  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.082, 0.32, 20), greyBootMat);
  boot.rotation.x = Math.PI / 2;
  boot.position.set(-0.04, 0, 0.42);
  plugGrp.add(boot);
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.095 - i * 0.006, 0.015, 8, 20), greyBootMat);
    rib.position.set(-0.04, 0, 0.33 + i * 0.065);
    plugGrp.add(rib);
  }
  // Exact jack chrome sleeve world coordinate: (-0.28 - 0.79, 0.165, -0.32 - (-0.52)) = (-1.07, 0.165, +0.20)
  plugGrp.position.set(-1.24, 0.165, 0.20);
  g.add(plugGrp);

  // --- 3. Helper: Molded Colored Medical Snap-Clip Electrode Lead Connector (Red RA, Green RL, Yellow LA) ---
  const makeSnapClip = (hexCol, label) => {
    const cg = new THREE.Group();
    const colMat = new THREE.MeshStandardMaterial({ color: hexCol, roughness: 0.28, metalness: 0.06 });

    // Sculpted teardrop body (rounded front disc + tapered neck along -Z)
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.11, 28), colMat);
    head.castShadow = true;
    cg.add(head);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.175, 0.32, 22), colMat);
    neck.rotation.x = Math.PI / 2; neck.position.set(0, 0, -0.22); neck.castShadow = true;
    cg.add(neck);
    // 3 molded flexible strain-relief ribs at cable entry
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.072 - i * 0.008, 0.014, 8, 18), colMat);
      r.position.set(0, 0, -0.39 - i * 0.055); cg.add(r);
    }
    // Recessed metallic silver snap socket ring on top face
    const sockOuter = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 10, 24), chromeMat);
    sockOuter.rotation.x = Math.PI / 2; sockOuter.position.set(0, 0.056, 0);
    const sockInner = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.06, 20), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    sockInner.position.set(0, 0.032, 0);
    const clipDot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 14), chromeMat);
    clipDot.position.set(0, 0.042, 0);
    cg.add(sockOuter, sockInner, clipDot);

    // Subtle crisp label dot badge on neck
    const lTex = makeCanvasTex(128, 64, (ctx, w, h) => {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 34px "JetBrains Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, w / 2, h / 2);
    });
    const lBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshBasicMaterial({ map: lTex }));
    lBadge.rotation.x = -Math.PI / 2; lBadge.position.set(0, 0.145, -0.18);
    cg.add(lBadge);
    return cg;
  };

  // --- 4. ZERO-OVERLAP Parallel 3-Lead Grey ECG Harness (generous daylight spacing, ZERO crossing!) ---
  const leadDefs = [
    {
      hex: 0xdc2626, label: 'RA', clipPos: [-1.58, 0.055, 1.54], clipRotY: 0.25,
      exitX: -1.36, pts: [
        [-1.36, 0.16, 0.72],
        [-1.66, 0.11, 0.90],
        [-1.76, 0.065, 1.15],
      ],
    },
    {
      hex: 0x16a34a, label: 'RL', clipPos: [-0.84, 0.055, 1.66], clipRotY: 0.0,
      exitX: -1.28, pts: [
        [-1.28, 0.16, 0.72],
        [-1.28, 0.11, 1.00],
        [-1.06, 0.065, 1.24],
      ],
    },
    {
      hex: 0xeab308, label: 'LA', clipPos: [-0.08, 0.055, 1.54], clipRotY: -0.35,
      exitX: -1.20, pts: [
        [-1.20, 0.16, 0.72],
        [-0.96, 0.11, 0.94],
        [-0.50, 0.065, 1.18],
      ],
    },
  ];
  const snapClips = [];
  leadDefs.forEach((ld) => {
    const clip = makeSnapClip(ld.hex, ld.label);
    clip.position.set(...ld.clipPos);
    clip.rotation.y = ld.clipRotY;
    g.add(clip);
    snapClips.push(clip);

    // Exact tail entry coordinate of the 3-ribbed molded boot!
    const tailEnd = new THREE.Vector3(0, 0, -0.52).applyAxisAngle(new THREE.Vector3(0, 1, 0), ld.clipRotY).add(clip.position);
    const curvePts = [
      new THREE.Vector3(ld.exitX, 0.165, 0.62),
      ...ld.pts.map((p) => new THREE.Vector3(...p)),
      tailEnd,
    ];
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 40, 0.025, 10, false),
      greyCableMat
    );
    cable.castShadow = true;
    g.add(cable);
  });

  // --- 5. Three Realistic Disposable White Ag/AgCl ECG Electrode Pads (cleanly arranged on RIGHT side!) ---
  const makeEcgPad = (showBack = false) => {
    const pg = new THREE.Group();
    const foamEdge = new THREE.MeshStandardMaterial({ color: 0xebeef2, roughness: 0.72 });
    const topMat = new THREE.MeshStandardMaterial({ map: foamColor, bumpMap: foamBump, bumpScale: 0.008, roughness: 0.76 });
    const botMat = new THREE.MeshStandardMaterial({ map: padBackTex, roughness: 0.34, metalness: 0.04 });

    // Chamfered foam disc (thin rounded cylinder)
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.036, 40),
      [foamEdge, showBack ? botMat : topMat, showBack ? topMat : botMat]
    );
    disc.castShadow = true; disc.receiveShadow = true;
    pg.add(disc);

    // Raised stainless-steel male snap stud button on the printed face!
    const studY = showBack ? -0.024 : 0.024;
    const studPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.095, 0.0),
      new THREE.Vector2(0.092, 0.018),
      new THREE.Vector2(0.056, 0.036),
      new THREE.Vector2(0.072, 0.068),
      new THREE.Vector2(0.056, 0.088),
      new THREE.Vector2(0.0, 0.092),
    ];
    const studGeo = new THREE.LatheGeometry(studPts, 24);
    const stud = new THREE.Mesh(studGeo, chromeMat);
    stud.position.y = studY;
    if (showBack) stud.rotation.x = Math.PI;
    pg.add(stud);
    return pg;
  };

  const pad1 = makeEcgPad(false); pad1.position.set(1.56, 0.02, -0.92);
  const pad2 = makeEcgPad(true);  pad2.position.set(1.88, 0.14, 0.02); pad2.rotation.z = 0.22; pad2.rotation.x = 0.08;
  const pad3 = makeEcgPad(false); pad3.position.set(1.56, 0.02, 0.94); pad3.rotation.y = 0.45;
  g.add(pad1, pad2, pad3);

  // Subtle camera-friendly presentation tilt showing PCB, TRS plug, zero-overlap harness & all 3 ECG pads!
  g.rotation.x = 0.62;
  g.position.set(-0.08, 0.05, -0.18);
  scene.add(g);

  let bpm = 72;
  let leadOff = false;
  return {
    setEcg(newBpm, isLeadOff) {
      bpm = newBpm;
      leadOff = isLeadOff;
      // Visually pop the red RA clip slightly up when testing Lead-Off detection!
      snapClips[0].position.y = isLeadOff ? 0.36 : 0.055;
    },
    tick(t, _dt, reduced) {
      if (!leadOff) {
        const period = 60 / bpm;
        const p = (t % period) / period;
        const spike = p > 0.30 && p < 0.39;
        hbLed.mat.color.setHex(spike ? 0xff4d6d : 0x451a1a);
        hbLed.mat.emissive.setHex(spike ? 0xef4444 : 0x000000);
        hbLed.mat.emissiveIntensity = spike ? 3.2 : 0;
      } else {
        // Rapid blink error alert on Lead-Off
        const err = Math.sin(t * 14) > 0;
        hbLed.mat.color.setHex(err ? 0xfb7185 : 0x451a1a);
        hbLed.mat.emissive.setHex(err ? 0xe11d48 : 0x000000);
        hbLed.mat.emissiveIntensity = err ? 2.2 : 0;
      }
      if (!reduced) g.rotation.y = Math.sin(t * 0.24) * 0.16;
    },
  };
}

/** 28. Piezoelectric Force / Vibration Sensor — brushed brass/PZT disc, zero-overlap twin leads & green terminal PCB */
export function buildPiezo(scene, hotspots) {
  const g = new THREE.Group();
  const chromeMat = makeBrushedMat('#edf2f7', 0.14, 0.97);

  // --- 1. Machined Brushed-Brass & Ceramic Piezoelectric Disc (exact 1:1 PBR!) ---
  const brassTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    const gr = ctx.createRadialGradient(cx, cy, 18, cx, cy, w * 0.5);
    gr.addColorStop(0, '#c29a3b'); gr.addColorStop(0.55, '#d8b45c');
    gr.addColorStop(0.82, '#b99238'); gr.addColorStop(1, '#9c7828');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    // Fine concentric lathe-brushed brass rings
    for (let r = 80; r < w * 0.5; r += 3) {
      ctx.strokeStyle = r % 6 === 0 ? 'rgba(255,248,210,0.12)' : 'rgba(60,42,8,0.08)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }
  });
  const brassBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let r = 40; r < w * 0.5; r += 2) {
      const v = r % 4 === 0 ? 150 : 108;
      ctx.strokeStyle = `rgb(${v},${v},${v})`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }
  }, { linear: true });

  const ceramicTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    // Cream-white PZT ceramic outer rim + pale silver-grey top electrode
    ctx.fillStyle = '#e5e2d5'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f1f3f5';
    ctx.beginPath(); ctx.arc(cx, cy, w * 0.445, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 3800; i++) {
      const v = 232 + Math.floor(Math.random() * 20);
      ctx.fillStyle = `rgb(${v},${v},${v + 1})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.8, 1.8);
    }
  });

  const brassDiscMat = new THREE.MeshStandardMaterial({
    map: brassTex, bumpMap: brassBump, bumpScale: 0.008, metalness: 0.88, roughness: 0.28,
  });
  const ceramicMat = new THREE.MeshStandardMaterial({
    map: ceramicTex, roughness: 0.56, metalness: 0.08,
  });

  const discGrp = new THREE.Group();
  const brassDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.028, 56), brassDiscMat);
  brassDisc.castShadow = true; brassDisc.receiveShadow = true;
  discGrp.add(brassDisc);

  const ceramicDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.575, 0.022, 48), ceramicMat);
  ceramicDisc.position.y = 0.024;
  discGrp.add(ceramicDisc);

  // Two glossy domed tin solder blobs on outer brass (-X/-Z) and inner ceramic (+X/-Z)
  const blobMat = tinMat();
  const blobBlk = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), blobMat);
  blobBlk.scale.set(1.25, 0.36, 0.92); blobBlk.position.set(-0.34, 0.028, -0.66);
  const blobRed = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 14), blobMat);
  blobRed.scale.set(1.15, 0.38, 0.95); blobRed.position.set(0.02, 0.044, -0.46);
  discGrp.add(blobBlk, blobRed);

  // Expanding amber piezo-voltage ripple ring triggered on Tap / Knock / Squeeze!
  const ripMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 44), ripMat);
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.y = 0.055;
  discGrp.add(ripple);

  // Subtle hovering rubber striker mallet / fingertip above the disc center
  const striker = new THREE.Group();
  const sTip = new THREE.Mesh(new THREE.SphereGeometry(0.17, 22, 16), new THREE.MeshStandardMaterial({ color: 0xfbd3b5, roughness: 0.44 }));
  sTip.scale.set(1, 0.72, 1);
  const sShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.56, 20), new THREE.MeshStandardMaterial({ color: 0xfbd3b5, roughness: 0.44 }));
  sShaft.position.y = 0.30;
  striker.add(sTip, sShaft);
  striker.position.set(0.04, 0.78, 0.04);
  discGrp.add(striker);

  discGrp.position.set(-1.28, 0.0, 0.52);
  g.add(discGrp);

  // --- 2. Teal-Blue Breakout PCB (green 2-pin terminal, mounting hole, 1MΩ res, Zener diode, yellow 3-pin header) ---
  const frontPair = makePcbPair('#0e6f9e', '', '', {
    w: 448, h: 576,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.2)',
    extraDraw: (ctx, w, h) => {
      ctx.fillStyle = '#fef9c3';
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S   +   -', w * 0.50, h * 0.78);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 22px "JetBrains Mono", monospace';
      ctx.fillText('PIEZO', w * 0.50, h * 0.62);
      ctx.fillText('+   -', w * 0.50, h * 0.08);
    },
  });
  const backPair = makePcbPair('#0b587d', 'PIEZO', '1MΩ · ZENER', {
    w: 448, h: 576,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.14)',
  });

  const boardGrp = new THREE.Group();
  const pcb = makePcbBoard(1.42, 1.88, 0.095, frontPair, backPair);
  boardGrp.add(pcb);

  // Single center M3 silver mounting hole
  addMountingHole(boardGrp, 0.0, -0.02, 0.052, 0.165, 0.105);

  // Iconic Green 2-Pin Screw Terminal Block along top edge (+Y_local -> -Z_world)
  const termMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42, metalness: 0.05 });
  const termGrp = new THREE.Group();
  const tBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.46), termMat);
  tBody.castShadow = true;
  termGrp.add(tBody);
  const tRidge = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.18, 0.16), termMat);
  tRidge.position.set(0, -0.14, 0.24);
  termGrp.add(tRidge);
  [-0.17, 0.17].forEach((sx) => {
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.06, 20), new THREE.MeshBasicMaterial({ color: 0x052e16 }));
    well.rotation.x = Math.PI / 2; well.position.set(sx, 0.02, 0.22);
    const scr = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 18), chromeMat);
    scr.rotation.x = Math.PI / 2; scr.position.set(sx, 0.02, 0.235);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.024, 0.02), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    slot.position.set(sx, 0.02, 0.265);
    // Recessed wire entry bay on the top/rear face (+Y_local -> -Z_world)
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.16), new THREE.MeshBasicMaterial({ color: 0x052e16 }));
    mouth.position.set(sx, 0.23, -0.02);
    termGrp.add(well, scr, slot, mouth);
  });
  termGrp.position.set(0.0, 0.56, 0.27);
  boardGrp.add(termGrp);

  // Lower-middle SMD 1MΩ resistor (left) + black Zener clamping diode w/ silver cathode stripe (right)
  const r1m = makeSmdPart('res', 1.45);
  r1m.position.set(-0.22, -0.34, 0.082);
  boardGrp.add(r1m);
  const zener = makeSmdPart('res', 1.65);
  zener.position.set(0.24, -0.34, 0.084);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.115, 0.095), chromeMat);
  band.position.set(0.30, -0.34, 0.088);
  boardGrp.add(zener, band);

  // Bright YELLOW 3-Pin Male Header Block along bottom edge (-Y_local -> +Z_world)
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.36 });
  const hdr = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.16), yellowMat);
  hdr.position.set(0, -0.78, 0.125);
  boardGrp.add(hdr);
  const pinOrder = [
    { x: -0.22, pin: SENSORS.piezo.pins[0] }, // S
    { x: 0.0,   pin: SENSORS.piezo.pins[1] }, // +
    { x: 0.22,  pin: SENSORS.piezo.pins[2] }, // -
  ];
  pinOrder.forEach(({ x, pin }) => {
    const pShaft = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.42, 0.052), chromeMat);
    pShaft.position.set(x, -0.96, 0.14);
    boardGrp.add(pShaft);
    if (pin) hotspots.push(addPinHotspot(boardGrp, [x, -1.24, 0.14], pin, pin.col));
  });

  // Lie flat in X-Z world plane: local (x, y, z) -> world (1.18 + x, z, 0.16 - y)
  boardGrp.position.set(1.18, 0.0, 0.16);
  boardGrp.rotation.x = -Math.PI / 2;
  boardGrp.updateMatrix();
  g.add(boardGrp);

  // --- 3. ZERO-OVERLAP Parallel Red (+) & Black (-) Silicone Leads ---
  const redStart = new THREE.Vector3(0.02, 0.044, -0.46).add(discGrp.position);
  const blkStart = new THREE.Vector3(-0.34, 0.028, -0.66).add(discGrp.position);
  const redEnd = new THREE.Vector3(1.18 - 0.17, 0.25, 0.16 - 0.79); // left terminal bay
  const blkEnd = new THREE.Vector3(1.18 + 0.17, 0.25, 0.16 - 0.79); // right terminal bay

  const redCurve = new THREE.CatmullRomCurve3([
    redStart,
    new THREE.Vector3(-1.32, 0.18, -0.58),
    new THREE.Vector3(-0.76, 0.25, -1.24),
    new THREE.Vector3(0.24, 0.27, -1.30),
    new THREE.Vector3(0.92, 0.26, -0.98),
    redEnd,
  ]);
  const blkCurve = new THREE.CatmullRomCurve3([
    blkStart,
    new THREE.Vector3(-1.68, 0.18, -0.78),
    new THREE.Vector3(-0.98, 0.25, -1.56),
    new THREE.Vector3(0.36, 0.27, -1.62),
    new THREE.Vector3(1.24, 0.26, -1.16),
    blkEnd,
  ]);

  const redWire = new THREE.Mesh(
    new THREE.TubeGeometry(redCurve, 44, 0.028, 10, false),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.42 })
  );
  const blkWire = new THREE.Mesh(
    new THREE.TubeGeometry(blkCurve, 44, 0.028, 10, false),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.46 })
  );
  redWire.castShadow = true; blkWire.castShadow = true;
  g.add(redWire, blkWire);

  // Studio display angle showcasing brass disc, parallel red/black arcs, green terminal & yellow header!
  g.rotation.x = 0.56;
  g.position.set(0.05, 0.12, 0.18);
  scene.add(g);

  let force = 0.0;
  let ripPhase = 1.0;
  let pressTimer = 0;
  return {
    strike(power = 0.85) {
      force = Math.max(force, power);
      ripPhase = 0;
      pressTimer = 0.22;
    },
    setForce(pct) {
      const f = pct / 100;
      if (f > force + 0.04) ripPhase = 0;
      force = f;
    },
    tick(t, dt, reduced) {
      if (pressTimer > 0) pressTimer = Math.max(0, pressTimer - dt);
      const targetY = pressTimer > 0 ? 0.17 : (0.78 - force * 0.58);
      striker.position.y = THREE.MathUtils.lerp(striker.position.y, targetY, reduced ? 1 : 0.25);

      if (ripPhase < 1.0) {
        ripPhase = Math.min(1.0, ripPhase + dt * 1.9);
        ripple.scale.setScalar(0.75 + ripPhase * 1.35);
        ripMat.opacity = (1 - ripPhase) * 0.85;
      } else {
        ripMat.opacity = 0;
      }
      if (!reduced) g.rotation.y = Math.sin(t * 0.26) * 0.16;
    },
  };
}

/** 29. 0–25V DC Voltage Divider Sensor Module — hyper-real PBR PCB, beveled KF301-2P terminal, 8-via gold ring & 3002/7501 resistors */
export function buildVoltage(scene, hotspots) {
  const g = new THREE.Group();
  const chromeMat = makeBrushedMat('#edf2f7', 0.14, 0.97);
  const enigGoldMat = new THREE.MeshStandardMaterial({ color: 0xe2b857, metalness: 0.93, roughness: 0.20 });

  // --- 1. Glossy Cross-Hatched Cobalt-Blue FR4 PCB with White Fiberglass Edge ---
  const buildBoardTex = (isBack) => {
    const map = makeCanvasTex(768, 384, (ctx, w, h) => {
      ctx.fillStyle = isBack ? '#0b4475' : '#0f528c';
      ctx.fillRect(0, 0, w, h);

      // Authentic cross-hatched copper ground-plane mesh beneath glossy solder mask!
      ctx.strokeStyle = 'rgba(125,211,252,0.16)';
      ctx.lineWidth = 3;
      for (let x = 0; x < w; x += 22) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += 22) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      if (!isBack) {
        // White silkscreen outline around blue KF301-2P terminal block (left)
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 6;
        ctx.strokeRect(20, 22, 226, h - 44);

        // Top silkscreen: "Voltage Sensor"
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 44px "Inter", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('Voltage Sensor', 274, 48);

        // Bottom silkscreen: "VCC<25V"
        ctx.font = '700 42px "JetBrains Mono", monospace';
        ctx.fillText('VCC<25V', 284, h - 42);

        // Resistor silkscreen boxes (3002 top, 7501 bottom)
        ctx.lineWidth = 5;
        ctx.strokeRect(528, 92, 62, 102);
        ctx.strokeRect(528, 206, 62, 102);

        // Right 3-pin header white silkscreen boxes & S / + / - labels
        ctx.strokeRect(634, 72, 104, h - 144);
        ctx.fillStyle = '#fef9c3';
        ctx.font = '800 32px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('S', 686, 122);
        ctx.fillText('+', 686, 192);
        ctx.fillText('-', 686, 262);
      } else {
        ctx.fillStyle = 'rgba(248,250,252,0.85)';
        ctx.font = '800 34px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Vout = Vin / 5  (R1=30kΩ, R2=7.5kΩ)', w / 2, h * 0.5);
        ctx.fillStyle = '#fef9c3';
        ctx.font = '700 26px "JetBrains Mono", monospace';
        ctx.fillText('MAX 16.5V DIRECT TO PICO 3.3V ADC!', w / 2, h * 0.72);
      }
    });
    const bumpMap = makeCanvasTex(768, 384, (ctx, w, h) => {
      ctx.fillStyle = '#505050'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#c8c8c8'; ctx.lineWidth = 3;
      for (let x = 0; x < w; x += 22) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += 22) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    }, { linear: true });
    return { map, bumpMap };
  };

  // Light raw fiberglass FR4 edge strip matching photo's crisp white-grey cut edges!
  const fibEdgeTex = makeCanvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#d1d5db'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(100,116,139,0.22)';
      ctx.fillRect(0, y, w, 2);
    }
  });
  const fibEdgeMat = new THREE.MeshStandardMaterial({ map: fibEdgeTex, roughness: 0.72, metalness: 0.04 });

  const frontPair = buildBoardTex(false);
  const backPair = buildBoardTex(true);
  const frontMat = new THREE.MeshStandardMaterial({ map: frontPair.map, bumpMap: frontPair.bumpMap, bumpScale: 0.008, roughness: 0.24, metalness: 0.16 });
  const backMat = new THREE.MeshStandardMaterial({ map: backPair.map, bumpMap: backPair.bumpMap, bumpScale: 0.008, roughness: 0.28, metalness: 0.14 });

  const boardGrp = new THREE.Group();
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(2.86, 1.38, 0.14),
    [fibEdgeMat, fibEdgeMat, fibEdgeMat, fibEdgeMat, frontMat, backMat]
  );
  pcb.castShadow = true; pcb.receiveShadow = true;
  boardGrp.add(pcb);

  // --- 2. Signature Center Gold M3 Mounting Ring + 8 Stitched Thermal Via Holes! ---
  const viaRingX = 0.08, viaRingY = 0.0;
  const goldPad = new THREE.Mesh(new THREE.RingGeometry(0.145, 0.345, 36), enigGoldMat);
  goldPad.material.side = THREE.DoubleSide;
  goldPad.position.set(viaRingX, viaRingY, 0.074);
  const goldPadBack = goldPad.clone();
  goldPadBack.position.z = -0.074;
  boardGrp.add(goldPad, goldPadBack);

  // Center brushed-brass lined bore
  const boreWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.15, 28, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xb88b2e, metalness: 0.85, roughness: 0.35, side: THREE.BackSide })
  );
  boreWall.rotation.x = Math.PI / 2; boreWall.position.set(viaRingX, viaRingY, 0);
  const boreVoid = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.155, 24), new THREE.MeshBasicMaterial({ color: 0x05080f }));
  boreVoid.rotation.x = Math.PI / 2; boreVoid.position.set(viaRingX, viaRingY, 0);
  boardGrp.add(boreWall, boreVoid);

  // 8 dark stitched thermal vias evenly spaced around the gold annular pad!
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const vx = viaRingX + Math.cos(a) * 0.245;
    const vy = viaRingY + Math.sin(a) * 0.245;
    const via = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.158, 14), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    via.rotation.x = Math.PI / 2; via.position.set(vx, vy, 0);
    boardGrp.add(via);
  }

  // --- 3. Sculpted Beveled Royal-Blue KF301-2P Screw Terminal Block (exact sloped front face!) ---
  const blueTermMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.36, metalness: 0.04 });
  const deepWellMat = new THREE.MeshBasicMaterial({ color: 0x0b1e3d });
  const termGrp = new THREE.Group();

  // Extrude authentic sloped-front profile in (X_depth, Z_height) then rotate into position!
  const prof = new THREE.Shape();
  prof.moveTo(-0.42, 0.0);
  prof.lineTo(0.42, 0.0);
  prof.lineTo(0.42, 0.64);
  prof.lineTo(0.18, 0.96);   // signature sloped bevel face toward PCB center!
  prof.lineTo(-0.42, 0.96);  // flat screw-well top
  prof.closePath();

  const tGeo = new THREE.ExtrudeGeometry(prof, {
    depth: 1.12, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.022, bevelSegments: 3,
  });
  // Center along extrusion depth (-0.56 .. +0.56), rotate so profile lies in X-Z facing up along +Z_board!
  tGeo.translate(0, 0, -0.56);
  tGeo.rotateX(Math.PI / 2);
  const tBody = new THREE.Mesh(tGeo, blueTermMat);
  tBody.castShadow = true; tBody.receiveShadow = true;
  termGrp.add(tBody);

  // Center raised divider slot between the 2 screw wells
  const midRib = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.08), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 }));
  midRib.position.set(-0.14, 0, 0.96);
  termGrp.add(midRib);

  // Dovetail side interlock groove visible on front-facing side (-Y_board)
  const slotSide = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.56), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.55 }));
  slotSide.position.set(-0.12, -0.57, 0.28);
  termGrp.add(slotSide);

  // Twin recessed circular top screw wells, gleaming chrome Phillips screws, sloped test vents & left wire mouths!
  [-0.27, 0.27].forEach((sy) => {
    // Top screw cavity + chrome Phillips head
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.165, 0.20, 24), deepWellMat);
    well.rotation.x = Math.PI / 2; well.position.set(-0.10, sy, 0.89);
    const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), chromeMat);
    sHead.rotation.x = Math.PI / 2; sHead.scale.set(1, 0.48, 1); sHead.position.set(-0.10, sy, 0.85);
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.032, 0.025), new THREE.MeshBasicMaterial({ color: 0x334155 }));
    c1.position.set(-0.10, sy, 0.92);
    const c2 = c1.clone(); c2.rotation.z = Math.PI / 2;

    // Sloped-face angled oval test probe vent!
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.10, 14), deepWellMat);
    vent.rotation.y = Math.PI / 2; vent.rotation.z = -0.62;
    vent.position.set(0.32, sy, 0.72);

    // Square wire-entry mouth on outer left face (-X) with shiny silver rising-cage plate inside!
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.30, 0.30), deepWellMat);
    mouth.position.set(-0.42, sy, 0.30);
    const cage = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.16), chromeMat);
    cage.position.set(-0.39, sy, 0.34);

    termGrp.add(well, sHead, c1, c2, vent, mouth, cage);
  });

  // Position cleanly over the left white silkscreen rectangle
  termGrp.position.set(-0.88, 0.0, 0.07);
  boardGrp.add(termGrp);

  // --- 4. Exact Laser-Etched 1206 SMD Voltage-Divider Resistors ("3002" = 30kΩ, "7501" = 7.5kΩ)! ---
  const makeMarked1206 = (code) => {
    const rg = new THREE.Group();
    const topTex = makeCanvasTex(192, 96, (ctx, w, h) => {
      ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 50px "JetBrains Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(code, w / 2, h / 2);
    });
    const dark = darkEpoxyMat();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.28, 0.068),
      [dark, dark, dark, dark, new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.42 }), dark]
    );
    body.castShadow = true;
    rg.add(body);
    // Gleaming curved chrome solder end caps
    [-0.145, 0.145].forEach((ry) => {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.166, 0.068, 0.074), chromeMat);
      cap.position.y = ry;
      rg.add(cap);
    });
    return rg;
  };

  const r3002 = makeMarked1206('3002');
  r3002.position.set(0.66, 0.22, 0.104);
  const r7501 = makeMarked1206('7501');
  r7501.position.set(0.66, -0.22, 0.104);
  boardGrp.add(r3002, r7501);

  // Subtle dynamic voltage indicator glow dot between the 2 divider resistors
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.0 });
  const glow = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.44, 36), glowMat);
  glow.position.set(viaRingX, viaRingY, 0.08);
  boardGrp.add(glow);

  // --- 5. Right-Edge Vertical Black 3-Pin Male Header (S, +, -) ---
  const blkHdrMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.42, metalness: 0.08 });
  const headerSpecs = [
    { y: 0.26, pin: SENSORS.voltage.pins[0] },  // S (Signal)
    { y: 0.00, pin: SENSORS.voltage.pins[1] },  // + (VCC/NC)
    { y: -0.26, pin: SENSORS.voltage.pins[2] }, // - (GND)
  ];
  headerSpecs.forEach(({ y, pin }) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), blkHdrMat);
    base.position.set(1.16, y, 0.19); base.castShadow = true;
    // Tall chrome square pin + chamfered tip
    const pinShaft = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.056, 0.72), chromeMat);
    pinShaft.position.set(1.16, y, 0.48); pinShaft.castShadow = true;
    const fillet = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.09, 12), chromeMat);
    fillet.rotation.x = -Math.PI / 2; fillet.position.set(1.16, y, -0.105);
    boardGrp.add(base, pinShaft, fillet);
    if (pin) hotspots.push(addPinHotspot(boardGrp, [1.16, y, 0.94], pin, pin.col));
  });

  // Position flat-angled in classic 3/4 product-shot view matching the user's photo!
  boardGrp.rotation.x = -0.92;
  boardGrp.rotation.z = -0.34;
  boardGrp.position.set(0.0, -0.05, 0.0);
  g.add(boardGrp);
  scene.add(g);

  let vin = 12.0;
  return {
    setVoltage(v) {
      vin = v;
      glowMat.color.setHex(v > 16.5 ? 0xef4444 : (v > 9.0 ? 0xf59e0b : 0x22c55e));
    },
    tick(t, _dt, reduced) {
      const intensity = Math.min(1, vin / 25);
      glowMat.opacity = intensity > 0.02 ? (0.28 + intensity * 0.45 + Math.sin(t * 5) * 0.12) : 0;
      glow.scale.setScalar(1.0 + intensity * 0.08 + Math.sin(t * 4) * 0.03);
      if (!reduced) g.rotation.y = Math.sin(t * 0.28) * 0.22;
    },
  };
}

/** 30. ACS712T ELC-30A Hall-Effect Current Sensor — hyper-real PBR PCB, emerald KF301-2P terminal, laser-etched U1 & C2/C1/R1/D1 */
export function buildCurrent(scene, hotspots) {
  const g = new THREE.Group();
  const chromeMat = makeBrushedMat('#edf2f7', 0.14, 0.97);

  // --- 1. Narrow Glossy Cobalt-Blue FR4 PCB with White-Grey Fiberglass Edges ---
  const buildTex = (isBack) => {
    const map = makeCanvasTex(768, 320, (ctx, w, h) => {
      ctx.fillStyle = isBack ? '#0a4375' : '#0f5694';
      ctx.fillRect(0, 0, w, h);

      // Subtle PCB fiberglass weave & heavy copper current bus trace beneath solder mask
      ctx.strokeStyle = 'rgba(125,211,252,0.12)';
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 20) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += 20) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      if (!isBack) {
        // Right emerald terminal white silkscreen outline
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 5;
        ctx.strokeRect(536, 18, 212, h - 36);

        // Component silkscreen labels matching photo: U1, C2, C1, R1, D1
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 32px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('U1', 428, 274);

        // Silkscreen outlines + labels for C2, C1, R1, D1 column!
        [
          { lbl: 'C2', y: 66 },
          { lbl: 'C1', y: 128 },
          { lbl: 'R1', y: 192 },
          { lbl: 'D1', y: 256 },
        ].forEach(({ lbl, y }) => {
          ctx.strokeStyle = 'rgba(248,250,252,0.85)';
          ctx.lineWidth = 4;
          ctx.strokeRect(204, y - 22, 86, 44);
          ctx.fillStyle = '#f8fafc';
          ctx.font = '800 28px "JetBrains Mono", monospace';
          ctx.textAlign = 'right';
          ctx.fillText(lbl, 192, y);
        });

        // Left vertical 3-pin header labels: GND (top), OUT (mid), VCC (bot)
        ctx.textAlign = 'left';
        ctx.fillStyle = '#fef9c3';
        ctx.font = '800 26px "JetBrains Mono", monospace';
        ctx.fillText('GND', 92, 92);
        ctx.fillText('OUT', 92, 160);
        ctx.fillText('VCC', 92, 228);

        ctx.fillStyle = 'rgba(248,250,252,0.75)';
        ctx.font = '700 20px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('ACS712 · 30A', 420, 42);
      } else {
        // Authentic wide heavy-current IP+/IP- copper bus pours under terminal -> U1
        ctx.fillStyle = 'rgba(56,189,248,0.20)';
        ctx.fillRect(420, 48, 290, 96);
        ctx.fillRect(420, 176, 290, 96);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 30px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('ACS712T ELC-30A', w * 0.42, h * 0.40);
        ctx.fillStyle = '#fef9c3';
        ctx.font = '700 24px "JetBrains Mono", monospace';
        ctx.fillText('66 mV/A · 2.50V ZERO · ±30A', w * 0.42, h * 0.62);
      }
    });
    const bumpMap = makeCanvasTex(768, 320, (ctx, w, h) => {
      ctx.fillStyle = '#505050'; ctx.fillRect(0, 0, w, h);
      if (isBack) {
        ctx.fillStyle = '#c8c8c8';
        ctx.fillRect(420, 48, 290, 96);
        ctx.fillRect(420, 176, 290, 96);
      }
    }, { linear: true });
    return { map, bumpMap };
  };

  const fibEdgeTex = makeCanvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#d1d5db'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(100,116,139,0.22)';
      ctx.fillRect(0, y, w, 2);
    }
  });
  const fibEdgeMat = new THREE.MeshStandardMaterial({ map: fibEdgeTex, roughness: 0.72, metalness: 0.04 });

  const frontPair = buildTex(false);
  const backPair = buildTex(true);
  const frontMat = new THREE.MeshStandardMaterial({ map: frontPair.map, bumpMap: frontPair.bumpMap, bumpScale: 0.008, roughness: 0.24, metalness: 0.16 });
  const backMat = new THREE.MeshStandardMaterial({ map: backPair.map, bumpMap: backPair.bumpMap, bumpScale: 0.008, roughness: 0.28, metalness: 0.14 });

  const boardGrp = new THREE.Group();
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(3.16, 1.32, 0.14),
    [fibEdgeMat, fibEdgeMat, fibEdgeMat, fibEdgeMat, frontMat, backMat]
  );
  pcb.castShadow = true; pcb.receiveShadow = true;
  boardGrp.add(pcb);

  // --- 2. Sculpted Beveled Emerald-Green 2-Pin High-Current KF301-2P Terminal (Right Side, +X) ---
  const greenTermMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.36, metalness: 0.05 });
  const deepWellMat = new THREE.MeshBasicMaterial({ color: 0x064e3b });
  const termGrp = new THREE.Group();

  // Sloped-front profile mirrored so sloped face aims LEFT toward U1!
  const prof = new THREE.Shape();
  prof.moveTo(0.42, 0.0);
  prof.lineTo(-0.42, 0.0);
  prof.lineTo(-0.42, 0.64);
  prof.lineTo(-0.18, 0.96);  // sloped bevel face facing U1!
  prof.lineTo(0.42, 0.96);
  prof.closePath();
  const tGeo = new THREE.ExtrudeGeometry(prof, {
    depth: 1.08, bevelEnabled: true, bevelThickness: 0.026, bevelSize: 0.022, bevelSegments: 3,
  });
  tGeo.translate(0, 0, -0.54);
  tGeo.rotateX(Math.PI / 2);
  const tBody = new THREE.Mesh(tGeo, greenTermMat);
  tBody.castShadow = true; tBody.receiveShadow = true;
  termGrp.add(tBody);

  // Center raised divider slot & side interlock rib
  const midRib = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.08), new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.45 }));
  midRib.position.set(0.14, 0, 0.96);
  const slotSide = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.56), new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.55 }));
  slotSide.position.set(0.10, -0.55, 0.28);
  termGrp.add(midRib, slotSide);

  // Twin recessed circular top screw wells, gleaming chrome Phillips screws, sloped vents & right wire mouths!
  [-0.26, 0.26].forEach((sy) => {
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.20, 24), deepWellMat);
    well.rotation.x = Math.PI / 2; well.position.set(0.10, sy, 0.89);
    const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), chromeMat);
    sHead.rotation.x = Math.PI / 2; sHead.scale.set(1, 0.48, 1); sHead.position.set(0.10, sy, 0.85);
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.032, 0.025), new THREE.MeshBasicMaterial({ color: 0x1f2937 }));
    c1.position.set(0.10, sy, 0.92);
    const c2 = c1.clone(); c2.rotation.z = Math.PI / 2;

    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.10, 14), deepWellMat);
    vent.rotation.y = Math.PI / 2; vent.rotation.z = 0.62;
    vent.position.set(-0.32, sy, 0.72);

    // Outer right wire-entry bay (+X) with internal chrome rising-cage plate
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.30, 0.30), deepWellMat);
    mouth.position.set(0.42, sy, 0.30);
    const cage = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.16), chromeMat);
    cage.position.set(0.39, sy, 0.34);

    termGrp.add(well, sHead, c1, c2, vent, mouth, cage);
  });

  termGrp.position.set(1.06, 0.0, 0.07);
  boardGrp.add(termGrp);

  // --- 3. Laser-Etched SOIC-8 "ACS712T / ELC-30A / 10487" Hall-Effect IC (U1) ---
  const icTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#181a1f'; ctx.fillRect(0, 0, w, h);
    // Subtle pin-1 laser dimple dot
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.arc(38, 38, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e5e7eb';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 38px "JetBrains Mono", monospace';
    ctx.fillText('ACS712T', w / 2, h * 0.34);
    ctx.fillText('ELC-30A', w / 2, h * 0.56);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 30px "JetBrains Mono", monospace';
    ctx.fillText('10487', w / 2, h * 0.78);
  });
  const icDark = darkEpoxyMat();
  const icGrp = new THREE.Group();
  const icBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.56, 0.14),
    [icDark, icDark, icDark, icDark, new THREE.MeshStandardMaterial({ map: icTex, roughness: 0.38, metalness: 0.14 }), icDark]
  );
  icBody.castShadow = true;
  icGrp.add(icBody);
  // 8 chrome gull-wing legs (4 heavy-current IP pins right, 4 signal pins left!)
  for (let i = 0; i < 4; i++) {
    const py = -0.18 + i * 0.12;
    [-1, 1].forEach((side) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.036), chromeMat);
      leg.position.set(side * 0.28, py, -0.052);
      icGrp.add(leg);
    });
  }
  icGrp.position.set(0.20, 0.0, 0.145);
  boardGrp.add(icGrp);

  // Subtle glowing Hall-effect magnetic field ring pulsing around U1 proportional to |Current|!
  const fluxMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
  const fluxRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.40, 32), fluxMat);
  fluxRing.position.set(0.20, 0.0, 0.09);
  boardGrp.add(fluxRing);

  // --- 4. Exact 4-Column SMD Row: C2 (cap), C1 (cap), R1 ("102"), D1 (glowing red PWR LED) ---
  const c2 = makeSmdPart('cap', 1.45); c2.position.set(-0.56, 0.38, 0.102); boardGrp.add(c2);
  const c1 = makeSmdPart('cap', 1.45); c1.position.set(-0.56, 0.13, 0.102); boardGrp.add(c1);

  const r102Tex = makeCanvasTex(160, 80, (ctx, w, h) => {
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 44px "JetBrains Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('102', w / 2, h / 2);
  });
  const r1 = new THREE.Group();
  const r1Body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.095, 0.068), [icDark, icDark, icDark, icDark, new THREE.MeshStandardMaterial({ map: r102Tex, roughness: 0.42 }), icDark]);
  r1.add(r1Body);
  [-0.10, 0.10].forEach((rx) => {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.098, 0.072), chromeMat);
    cap.position.x = rx; r1.add(cap);
  });
  r1.position.set(-0.56, -0.13, 0.104); boardGrp.add(r1);

  const d1 = makeSmdLed(0xef4444, true);
  d1.group.scale.setScalar(1.3);
  d1.group.position.set(-0.56, -0.39, 0.095);
  boardGrp.add(d1.group);

  // --- 5. Left-Edge Vertical Black 3-Pin Male Header (GND, OUT, VCC) ---
  const blkHdrMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.42, metalness: 0.08 });
  const pinOrder = [
    { y: 0.27, pin: SENSORS.current.pins[0] },  // GND (top)
    { y: 0.00, pin: SENSORS.current.pins[1] },  // OUT (mid)
    { y: -0.27, pin: SENSORS.current.pins[2] }, // VCC (bot)
  ];
  pinOrder.forEach(({ y, pin }) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), blkHdrMat);
    base.position.set(-1.32, y, 0.19); base.castShadow = true;
    const pinShaft = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.056, 0.72), chromeMat);
    pinShaft.position.set(-1.32, y, 0.48); pinShaft.castShadow = true;
    const fillet = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.09, 12), chromeMat);
    fillet.rotation.x = -Math.PI / 2; fillet.position.set(-1.32, y, -0.105);
    boardGrp.add(base, pinShaft, fillet);
    if (pin) hotspots.push(addPinHotspot(boardGrp, [-1.32, y, 0.94], pin, pin.col));
  });

  // Animated glowing current-direction electron pulses entering right terminal bays (+X)!
  const pulses = Array.from({ length: 5 }, (_, i) => {
    const pm = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0 })
    );
    pm.userData = { phase: i / 5 };
    boardGrp.add(pm);
    return pm;
  });

  // Classic 3/4 product-shot view matching the user's photo!
  boardGrp.rotation.x = -0.92;
  boardGrp.rotation.z = 0.34;
  boardGrp.position.set(0.0, -0.05, 0.0);
  g.add(boardGrp);
  scene.add(g);

  let amps = 5.0;
  return {
    setAmps(a) {
      amps = a;
      const col = Math.abs(a) > 20 ? 0xef4444 : (a >= 0 ? 0xf59e0b : 0x38bdf8);
      fluxMat.color.setHex(col);
      pulses.forEach((p) => p.material.color.setHex(col));
    },
    tick(t, _dt, reduced) {
      const mag = Math.min(1, Math.abs(amps) / 30);
      fluxMat.opacity = mag > 0.02 ? (0.24 + mag * 0.56 + Math.sin(t * 7) * 0.14) : 0;
      fluxRing.scale.setScalar(1.0 + mag * 0.22 + Math.sin(t * 5) * 0.04);

      pulses.forEach((pm) => {
        if (mag < 0.02) { pm.material.opacity = 0; return; }
        const dir = amps >= 0 ? 1 : -1;
        const speed = 0.35 + mag * 1.1;
        const p = reduced ? pm.userData.phase : ((t * speed * dir + pm.userData.phase) % 1 + 1) % 1;
        // Loop across IP+ bay (y=+0.26) -> U1 (x=0.20) -> IP- bay (y=-0.26)
        pm.position.set(0.20 + Math.sin(p * Math.PI) * 1.48, Math.cos(p * Math.PI) * 0.26, 0.32);
        pm.material.opacity = Math.sin(p * Math.PI) * 0.92;
      });
      if (!reduced) g.rotation.y = Math.sin(t * 0.28) * 0.20;
    },
  };
}

/** 31. WH148 B10K Rotary Potentiometer — 18-tooth knurled split shaft, M7 nut, phenolic wafer, cutaway carbon track & wiper */
export function buildPot(scene, hotspots) {
  const g = new THREE.Group();

  // --- PBR Material Suite ---
  const shaftMat = makeBrushedMat('#d8dfe6', 0.20, 0.95);
  const zincMat = makeBrushedMat('#c8cfd8', 0.28, 0.92);
  const lugMat = makeBrushedMat('#e5ebf2', 0.22, 0.94);

  // Champagne-gold anodized rear dust cup (fades on Cutaway Housing!)
  const cupTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const gr = ctx.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#c2b06f'); gr.addColorStop(0.32, '#ebe0a9');
    gr.addColorStop(0.65, '#c8b878'); gr.addColorStop(1, '#a99654');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 380; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(60,50,10,0.05)';
      ctx.fillRect(0, Math.random() * h, w, 1.5);
    }
  });
  const cupMat = new THREE.MeshStandardMaterial({
    map: cupTex, metalness: 0.90, roughness: 0.26, transparent: true, opacity: 1.0,
  });

  // Warm phenolic-brown bakelite tongue texture + subtle fiber grain bump
  const phenColor = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#7e3d1e'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const v = Math.random() * 24 - 12;
      ctx.fillStyle = `rgb(${126 + v},${61 + v * 0.5},${30 + v * 0.3})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 1.5);
    }
  });
  const phenBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const v = 96 + Math.floor(Math.random() * 64);
      ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(Math.random() * w, Math.random() * h, 2, 1.5);
    }
  }, { linear: true });
  const phenMat = new THREE.MeshStandardMaterial({
    map: phenColor, bumpMap: phenBump, bumpScale: 0.01, roughness: 0.56, metalness: 0.05,
  });

  // M7 threaded collar barrel texture + bump
  const thrMap = makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const gr = ctx.createLinearGradient(0, y, 0, y + 16);
      gr.addColorStop(0, '#475569'); gr.addColorStop(0.5, '#f1f5f9'); gr.addColorStop(1, '#334155');
      ctx.fillStyle = gr; ctx.fillRect(0, y, w, 16);
    }
  });
  const thrBump = makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#606060'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const gr = ctx.createLinearGradient(0, y, 0, y + 16);
      gr.addColorStop(0, '#000000'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, '#000000');
      ctx.fillStyle = gr; ctx.fillRect(0, y, w, 16);
    }
  }, { linear: true });
  const thrMat = new THREE.MeshStandardMaterial({
    map: thrMap, bumpMap: thrBump, bumpScale: 0.032, metalness: 0.93, roughness: 0.24,
  });

  // --- 1. Champagne-Gold Anodized Rear Dust Cup (LatheGeometry with smooth rounded bottom bevel!) ---
  const cupPts = [
    new THREE.Vector2(0.0, -0.66),
    new THREE.Vector2(0.84, -0.66),
    new THREE.Vector2(0.95, -0.61),
    new THREE.Vector2(0.98, -0.50),
    new THREE.Vector2(0.98, -0.04),
    new THREE.Vector2(0.94, -0.02),
  ];
  const cupGeo = new THREE.LatheGeometry(cupPts, 48);
  const cup = new THREE.Mesh(cupGeo, cupMat);
  cup.castShadow = true; cup.receiveShadow = true;
  g.add(cup);

  // --- 2. Cutaway Interior: Carbon Resistive Horseshoe Track (270°), Collector Ring & Spinning Brass Wiper! ---
  const trackGrp = new THREE.Group();
  const trackSub = new THREE.Mesh(new THREE.CylinderGeometry(0.90, 0.90, 0.06, 40), phenMat);
  trackSub.position.y = -0.32; trackGrp.add(trackSub);

  // Iconic dark charcoal C-shaped carbon resistance track (270° sweep leaving front gap!)
  const carbonTrack = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.80, 48, 1, -Math.PI * 0.25, Math.PI * 1.5),
    new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.68, metalness: 0.15, side: THREE.DoubleSide })
  );
  carbonTrack.rotation.x = -Math.PI / 2;
  carbonTrack.rotation.z = -Math.PI * 0.5;
  carbonTrack.position.y = -0.282;
  trackGrp.add(carbonTrack);

  // Inner brass collector ring (connected to pin 2 OUT wiper!)
  const collector = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.34, 36),
    new THREE.MeshStandardMaterial({ color: 0xe2b857, metalness: 0.92, roughness: 0.22, side: THREE.DoubleSide })
  );
  collector.rotation.x = -Math.PI / 2;
  collector.position.y = -0.282;
  trackGrp.add(collector);
  g.add(trackGrp);

  // Rotating Shaft Assembly (internal forked wiper + upper T18 knurled split-shaft!)
  const rotorGrp = new THREE.Group();

  // Internal forked brass wiper arm sweeping along the carbon track!
  const wiperArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.032, 0.72),
    new THREE.MeshStandardMaterial({ color: 0xe2b857, metalness: 0.94, roughness: 0.18 })
  );
  wiperArm.position.set(0, -0.25, -0.34);
  const wiperShoe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 14), zincMat);
  wiperShoe.position.set(0, -0.27, -0.68);
  rotorGrp.add(wiperArm, wiperShoe);

  // Inner vertical steel spindle shaft connecting rotor to top knob
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.85, 24), shaftMat);
  spindle.position.y = 0.05;
  rotorGrp.add(spindle);

  // Real 18-tooth T18 knurled split-shaft (two mirrored fluted semi-cylinders with central slot!)
  const makeSplitHalf = (side) => {
    const s = new THREE.Shape();
    const rOut = 0.305, rIn = 0.252, gap = 0.048;
    const startA = side > 0 ? 0.16 : Math.PI + 0.16;
    const endA = side > 0 ? Math.PI - 0.16 : Math.PI * 2 - 0.16;
    const teeth = 9;
    for (let i = 0; i <= teeth * 2; i++) {
      const f = i / (teeth * 2);
      const a = startA + f * (endA - startA);
      const r = i % 2 === 0 ? rOut : rIn;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    }
    // Straight inner split face
    s.lineTo(Math.cos(endA) * gap * 0.5, side * gap);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.96, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.024, bevelSegments: 3,
    });
    geo.rotateX(-Math.PI / 2);
    return new THREE.Mesh(geo, shaftMat);
  };
  const halfL = makeSplitHalf(1); halfL.position.y = 0.62;
  const halfR = makeSplitHalf(-1); halfR.position.y = 0.62;
  halfL.castShadow = true; halfR.castShadow = true;
  rotorGrp.add(halfL, halfR);

  // Crisp subtle engraved/painted position marker line across top crown so rotation reads unmistakably!
  const marker = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.03, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  marker.position.set(0, 1.635, -0.15);
  rotorGrp.add(marker);
  g.add(rotorGrp);

  // --- 3. Upper Zinc Flange Plate, 4 Folded Crimp Ears, Anti-Rotation Tab, M7 Bushing & Hex Nut ---
  const flangeMat = zincMat.clone();
  flangeMat.transparent = true; flangeMat.opacity = 1.0;

  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.99, 0.14, 44), flangeMat);
  flange.position.y = 0.02; flange.castShadow = true;
  g.add(flange);

  // 4 signature folded metal crimp tabs clamping around the perimeter
  [0.5, 2.64, -0.65, -2.5].forEach((a) => {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.10), flangeMat);
    tab.position.set(Math.cos(a) * 0.96, -0.05, Math.sin(a) * 0.96);
    tab.rotation.y = -a + Math.PI / 2;
    g.add(tab);
  });

  // Anti-rotation stamped locator lug rising straight up on left side (-X)
  const lugTab = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.34, 0.18), zincMat);
  lugTab.position.set(-0.78, 0.20, 0.02);
  lugTab.castShadow = true;
  g.add(lugTab);

  // Threaded M7 collar bushing
  const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.56, 36), thrMat);
  bushing.position.y = 0.34;
  bushing.castShadow = true;
  g.add(bushing);

  // Flat round mounting washer
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.045, 36), zincMat);
  washer.position.y = 0.13;
  g.add(washer);

  // Real beveled hexagonal mounting nut (with true inner circular bore!)
  const hexShape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 0.64;
    const y = Math.sin(a) * 0.64;
    if (i === 0) hexShape.moveTo(x, y); else hexShape.lineTo(x, y);
  }
  hexShape.closePath();
  const hexHole = new THREE.Path();
  hexHole.absarc(0, 0, 0.425, 0, Math.PI * 2, true);
  hexShape.holes.push(hexHole);
  const nutGeo = new THREE.ExtrudeGeometry(hexShape, {
    depth: 0.22, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2,
  });
  nutGeo.rotateX(-Math.PI / 2);
  const nut = new THREE.Mesh(nutGeo, zincMat);
  nut.position.y = 0.16; nut.castShadow = true;
  g.add(nut);

  // --- 4. Front Phenolic-Brown Terminal Tongue + 3 Stamped Rivets + 3 Protruding Solder Lugs (GND, OUT, VCC) ---
  const tShape = new THREE.Shape();
  tShape.moveTo(-0.88, -0.78);
  tShape.lineTo(0.88, -0.78);
  tShape.lineTo(0.88, 0.10);
  tShape.lineTo(-0.88, 0.10);
  tShape.closePath();
  const tGeo = new THREE.ExtrudeGeometry(tShape, {
    depth: 0.13, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.018, bevelSegments: 2,
  });
  tGeo.rotateX(-Math.PI / 2);
  const wafer = new THREE.Mesh(tGeo, phenMat);
  wafer.position.set(0, -0.14, 0.72);
  wafer.castShadow = true; wafer.receiveShadow = true;
  g.add(wafer);

  const pinSpecs = [
    { x: -0.56, pin: SENSORS.pot.pins[0] }, // 1 GND
    { x: 0.00,  pin: SENSORS.pot.pins[1] }, // 2 OUT
    { x: 0.56,  pin: SENSORS.pot.pins[2] }, // 3 VCC
  ];
  pinSpecs.forEach(({ x, pin }) => {
    // Round stamped chrome eyelet rivet on top of phenolic tongue
    const rivet = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.036, 10, 22), lugMat);
    rivet.rotation.x = Math.PI / 2; rivet.position.set(x, 0.008, 1.18);
    const rivetHole = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.18, 18), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    rivetHole.position.set(x, -0.06, 1.18);

    // Sculpted protruding tinned solder-lug pin extending forward (+Z)!
    const lugShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.042, 0.34), lugMat);
    lugShoulder.position.set(x, -0.075, 1.56);
    const lugBlade = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.038, 0.52), lugMat);
    lugBlade.position.set(x, -0.095, 1.94);
    lugBlade.rotation.x = 0.08;
    lugBlade.castShadow = true;
    g.add(rivet, rivetHole, lugShoulder, lugBlade);

    if (pin) hotspots.push(addPinHotspot(g, [x, -0.06, 2.34], pin, pin.col));
  });

  // Gentle 3/4 display angle matching user's photo!
  g.rotation.x = 0.36;
  g.rotation.y = -0.45;
  g.position.set(0.0, -0.22, -0.18);
  scene.add(g);

  let targetRad = 0.0;
  let curRad = 0.0;
  let cutaway = false;
  return {
    setPct(pct) {
      // Full 270° travel (-135° at GND -> +135° at VCC)
      targetRad = THREE.MathUtils.degToRad(-135 + (pct / 100) * 270);
    },
    setCutaway(on) { cutaway = on; },
    tick(t, _dt, reduced) {
      curRad = THREE.MathUtils.lerp(curRad, targetRad, reduced ? 1 : 0.16);
      rotorGrp.rotation.y = -curRad;
      cupMat.opacity = THREE.MathUtils.lerp(cupMat.opacity, cutaway ? 0.14 : 1.0, 0.12);
      cupMat.depthWrite = !cutaway;
      flangeMat.opacity = THREE.MathUtils.lerp(flangeMat.opacity, cutaway ? 0.22 : 1.0, 0.12);
      flangeMat.depthWrite = !cutaway;
      if (!reduced) g.rotation.y = -0.45 + Math.sin(t * 0.26) * 0.24;
    },
  };
}

/** 32. KY-023 / HW-504 Dual-Axis Thumb Joystick — stippled rubber cap, steel gimbal, twin B103 pots & rear SW button */
export function buildJoystick(scene, hotspots) {
  const g = new THREE.Group();
  const chromeMat = makeBrushedMat('#edf2f7', 0.16, 0.96);
  const steelMat = makeBrushedMat('#c8d0da', 0.28, 0.90);

  // --- PBR Micro-Pebbled Elastomer Rubber Texture for Thumbstick Cap ---
  const rubColor = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1f2126'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6200; i++) {
      const v = 22 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.8, 1.8);
    }
  }, { repeatX: 3, repeatY: 3 });
  const rubBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 7200; i++) {
      const v = 50 + Math.floor(Math.random() * 155);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.9, 1.9);
    }
  }, { repeatX: 3, repeatY: 3, linear: true });

  const rubMat = new THREE.MeshStandardMaterial({
    map: rubColor, bumpMap: rubBump, bumpScale: 0.016,
    roughness: 0.72, metalness: 0.05, transparent: true, opacity: 1.0,
  });

  // White-grey fiberglass edge strip matching HW-504 photo!
  const fibEdgeTex = makeCanvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(71,85,105,0.22)';
      ctx.fillRect(0, y, w, 2);
    }
  });
  const fibEdgeMat = new THREE.MeshStandardMaterial({ map: fibEdgeTex, roughness: 0.72, metalness: 0.04 });

  // --- 1. Matte-Black HW-504 / KY-023 PCB (2.76 x 2.20 x 0.12) ---
  const frontPair = makePcbPair('#181a1f', '', '', {
    w: 640, h: 512,
    edgeBorder: false,
    traceHex: 'rgba(148,163,184,0.12)',
    extraDraw: (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('MH', 92, h - 54);
      ctx.fillText('R1', 56, 76);

      // Right-edge vertical pin labels matching exact order: GND, +5V, VRx, VRy, SW
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fef9c3';
      ctx.font = '800 24px "JetBrains Mono", monospace';
      ['GND', '+5V', 'VRx', 'VRy', 'SW'].forEach((lbl, i) => {
        ctx.fillText(lbl, w - 76, 128 + i * 64);
      });

      ctx.fillStyle = 'rgba(248,250,252,0.55)';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('HW-504', w * 0.44, h - 28);
    },
  });
  const backPair = makePcbPair('#14161a', 'KY-023', 'DUAL-AXIS JOYSTICK', {
    w: 640, h: 512,
    edgeBorder: false,
    traceHex: 'rgba(148,163,184,0.10)',
  });

  const boardGrp = new THREE.Group();
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(2.76, 2.20, 0.12),
    [fibEdgeMat, fibEdgeMat, fibEdgeMat, fibEdgeMat,
      new THREE.MeshStandardMaterial({ map: frontPair.map, bumpMap: frontPair.bumpMap, bumpScale: 0.008, roughness: 0.34, metalness: 0.12 }),
      new THREE.MeshStandardMaterial({ map: backPair.map, bumpMap: backPair.bumpMap, bumpScale: 0.008, roughness: 0.38, metalness: 0.10 })]
  );
  pcb.castShadow = true; pcb.receiveShadow = true;
  boardGrp.add(pcb);

  // 4 corner silver-ringed M3 mounting holes
  [[-1.12, 0.86], [1.12, 0.86], [-1.12, -0.86], [1.12, -0.86]].forEach(([mx, my]) =>
    addMountingHole(boardGrp, mx, my, 0.064, 0.14, 0.082)
  );

  // Lie PCB flat in X-Z world plane: local (x, y, z) -> world (x, z, -y)
  boardGrp.rotation.x = -Math.PI / 2;
  g.add(boardGrp);

  // --- 2. Right-Edge Black 5-Pin Right-Angle Male Header (GND, +5V, VRx, VRy, SW) ---
  const hdrBlk = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.22, 1.38),
    new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.44 })
  );
  hdrBlk.position.set(1.30, 0.16, 0.0);
  g.add(hdrBlk);

  const pinNames = ['GND', '+5V', 'VRx', 'VRy', 'SW'];
  pinNames.forEach((pName, i) => {
    const pz = -0.52 + i * 0.26;
    const hPin = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.048, 0.048), chromeMat);
    hPin.position.set(1.56, 0.19, pz); hPin.castShadow = true;
    const vPin = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.28, 0.048), chromeMat);
    vPin.position.set(1.20, 0.06, pz);
    const fillet = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.075, 10), chromeMat);
    fillet.rotation.x = Math.PI; fillet.position.set(1.20, -0.09, pz);
    g.add(hPin, vPin, fillet);
    const pObj = SENSORS.joystick.pins[i];
    if (pObj) hotspots.push(addPinHotspot(g, [1.94, 0.19, pz], pObj, pObj.col));
  });

  // --- 3. Brushed-Steel ALPS Gimbal Cage (centered slightly left at x = -0.18!) ---
  const joyX = -0.18;
  const cageGrp = new THREE.Group();
  cageGrp.position.set(joyX, 0.06, 0.0);

  // Corner structural steel frame posts + rear arched steel wall framing the push button!
  const postPositions = [[-0.56, -0.56], [0.56, -0.56], [-0.56, 0.56], [0.56, 0.56]];
  postPositions.forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.88, 0.11), steelMat);
    post.position.set(px, 0.44, pz); post.castShadow = true;
    cageGrp.add(post);
  });
  // Solid brushed steel rear arch plate framing the center push button cutout!
  const rearArch = new THREE.Shape();
  rearArch.moveTo(-0.56, 0); rearArch.lineTo(0.56, 0); rearArch.lineTo(0.56, 0.82);
  rearArch.lineTo(-0.56, 0.82); rearArch.closePath();
  const rearCut = new THREE.Path();
  rearCut.absarc(0, 0.34, 0.24, 0, Math.PI * 2, true);
  rearArch.holes.push(rearCut);
  const rearGeo = new THREE.ExtrudeGeometry(rearArch, { depth: 0.06, bevelEnabled: false });
  rearGeo.translate(0, 0, -0.56);
  const rearWall = new THREE.Mesh(rearGeo, steelMat);
  cageGrp.add(rearWall);
  // Right steel frame wall facing header (with round pivot trunnion hole)
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, 1.12), steelMat);
  rightWall.position.set(0.56, 0.41, 0.0);
  cageGrp.add(rightWall);
  // Base mounting deck floor inside gimbal housing
  const cageFloor = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 1.12), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 }));
  cageFloor.position.set(0, 0.03, 0);
  cageGrp.add(cageFloor);

  // Helper: Authentic side-mounted miniature B103 (10kΩ) rotary potentiometer with rotating grey cross wiper!
  const potTex = makeCanvasTex(192, 192, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    ctx.fillStyle = '#25272c'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#475569';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('B103', cx, 28);
    // Dark brown/charcoal circular track recess
    ctx.fillStyle = '#3f2e24';
    ctx.beginPath(); ctx.arc(cx, cy + 8, 58, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy + 8, 58, 0, Math.PI * 2); ctx.stroke();
  });
  const makeSidePot = () => {
    const pg = new THREE.Group();
    const darkC = new THREE.MeshStandardMaterial({ color: 0x26282e, roughness: 0.48 });
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.72, 0.19),
      [darkC, darkC, darkC, darkC, new THREE.MeshStandardMaterial({ map: potTex, roughness: 0.45 }), darkC]
    );
    housing.castShadow = true; pg.add(housing);
    // Rotatable grey cross-slot wiper rotor inside recess!
    const rotor = new THREE.Group();
    const rDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.36 }));
    rDisc.rotation.x = Math.PI / 2;
    const slot1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.075), new THREE.MeshBasicMaterial({ color: 0x18181b }));
    const slot2 = slot1.clone(); slot2.rotation.z = Math.PI / 2;
    rotor.add(rDisc, slot1, slot2);
    rotor.position.set(0, -0.03, 0.095);
    pg.add(rotor);
    // 3 tiny chrome solder legs going into PCB
    [-0.20, 0, 0.20].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.04), chromeMat);
      leg.position.set(lx, -0.44, 0.02); pg.add(leg);
    });
    return { group: pg, rotor };
  };

  // Front (+Z) = X-Axis Potentiometer | Left (-X) = Y-Axis Potentiometer (matches photo!)
  const potX = makeSidePot();
  potX.group.position.set(0.0, 0.42, 0.62);
  cageGrp.add(potX.group);

  const potY = makeSidePot();
  potY.group.rotation.y = -Math.PI / 2;
  potY.group.position.set(-0.62, 0.42, 0.0);
  cageGrp.add(potY.group);

  // Rear (-Z) = Authentic Seafoam-Green Lever Bracket + Miniature Tactile Push Button (SW)!
  const leverBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.18, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xd1fae5, roughness: 0.46 })
  );
  leverBase.position.set(0.0, 0.14, -0.68);
  const swBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.22), new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.46 }));
  swBody.position.set(0.0, 0.28, -0.68);
  const swCap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.10, 16), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38 }));
  swCap.position.set(0.0, 0.40, -0.68);
  // 2 tactile button solder glow indicators when pressed
  const swLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.0 });
  const swGlow = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.16, 20), swLedMat);
  swGlow.rotation.x = -Math.PI / 2; swGlow.position.set(0.0, 0.38, -0.68);
  cageGrp.add(leverBase, swBody, swCap, swGlow);

  // --- 4. REAL ALPS RKJXV Orthogonal Dual Slotted-Arc Gimbal + Helical Return Spring + Pivot Lever! ---
  const ivoryNylon = new THREE.MeshStandardMaterial({ color: 0xf1f0ea, roughness: 0.42, metalness: 0.04 });
  const skyNylon = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.42, metalness: 0.04 });
  const brassPinMat = new THREE.MeshStandardMaterial({ color: 0xe2b857, metalness: 0.92, roughness: 0.22 });

  // Center Return-to-Center Helical Coil Spring + Conical Self-Centering Plunger Collar!
  const springPts = [];
  const sTurns = 5;
  for (let i = 0; i <= 60; i++) {
    const f = i / 60;
    const a = f * Math.PI * 2 * sTurns;
    springPts.push(new THREE.Vector3(Math.cos(a) * 0.22, f * 0.26, Math.sin(a) * 0.22));
  }
  const coilSpring = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 72, 0.022, 8, false),
    chromeMat
  );
  coilSpring.position.set(0, 0.07, 0);
  cageGrp.add(coilSpring);

  // Conical self-centering slider plate riding on top of coil spring!
  const sliderPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.06, 28),
    ivoryNylon
  );
  sliderPlate.position.set(0, 0.34, 0);
  cageGrp.add(sliderPlate);

  // Helper: authentic curved slotted arch yoke (two parallel curved guide rails bridged by end trunnions!)
  const makeSlottedArc = (radius, width, mat) => {
    const ag = new THREE.Group();
    const arcGeo = new THREE.TorusGeometry(radius, 0.036, 10, 28, Math.PI * 0.92);
    arcGeo.rotateZ(Math.PI * 0.04);
    const rail1 = new THREE.Mesh(arcGeo, mat); rail1.position.z = -width / 2;
    const rail2 = new THREE.Mesh(arcGeo, mat); rail2.position.z = width / 2;
    ag.add(rail1, rail2);
    // Side pivot trunnion hubs connecting axle stubs into pot rotors!
    [-radius, radius].forEach((tx) => {
      const hub = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, width + 0.07), mat);
      hub.position.set(tx, 0.02, 0);
      ag.add(hub);
    });
    return ag;
  };

  // X-AXIS CRADLE (rotates around Z-axis -> drives FRONT potX wiper rotor via Z axle!)
  const cradleX = new THREE.Group();
  cradleX.position.set(0.0, 0.42, 0.0);
  const arcX = makeSlottedArc(0.46, 0.22, ivoryNylon);
  arcX.rotation.y = Math.PI / 2; // arch spans Z (-0.46..+0.46) with slot open along X!
  cradleX.add(arcX);
  // Front Z-axle pin physically plugged straight into potX's cross-slot rotor (+Z face)!
  const axleX = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.24, 14), brassPinMat);
  axleX.rotation.x = Math.PI / 2; axleX.position.set(0, 0, 0.54);
  cradleX.add(axleX);
  // Rear Z-pivot arm reaching through rear steel arch to depress the seafoam SW tactile button lever!
  const swArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.28), ivoryNylon);
  swArm.position.set(0, -0.02, -0.58);
  cradleX.add(swArm);
  cageGrp.add(cradleX);

  // Y-AXIS CRADLE (rotates around X-axis -> drives LEFT potY wiper rotor via X axle!)
  const cradleY = new THREE.Group();
  cradleY.position.set(0.0, 0.42, 0.0);
  const arcY = makeSlottedArc(0.39, 0.19, skyNylon); // arch spans X (-0.39..+0.39) with slot open along Z!
  cradleY.add(arcY);
  // Left X-axle pin physically plugged straight into potY's cross-slot rotor (-X face)!
  const axleY = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.26, 14), brassPinMat);
  axleY.rotation.z = Math.PI / 2; axleY.position.set(-0.50, 0, 0);
  cradleY.add(axleY);
  // Right X-axle support pivot resting in steel wall
  const axleYR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 12), chromeMat);
  axleYR.rotation.z = Math.PI / 2; axleYR.position.set(0.46, 0, 0);
  cradleY.add(axleYR);
  cageGrp.add(cradleY);

  // Gimbal-Mounted Thumbstick Stalk + Ball Pivot + Dual-Dome Stippled Rubber Cap!
  const stickPivot = new THREE.Group();
  stickPivot.position.set(0.0, 0.42, 0.0);

  // Molded ball-joint gimbal hub seated directly at intersection of both slotted arcs
  const ballHub = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 18), ivoryNylon);
  stickPivot.add(ballHub);

  // Metallic control stalk passing straight UP through BOTH perpendicular arc slots!
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.92, 20), chromeMat);
  stalk.position.y = 0.48;
  stickPivot.add(stalk);

  // Authentic dual-dome mushroom silhouette matching user's photo!
  const capPts = [
    new THREE.Vector2(0.84, 0.02),
    new THREE.Vector2(0.86, 0.12),
    new THREE.Vector2(0.76, 0.38),
    new THREE.Vector2(0.56, 0.56),
    new THREE.Vector2(0.32, 0.66),  // lower dust-guard skirt top
    new THREE.Vector2(0.30, 0.98),  // thick cylindrical stem
    new THREE.Vector2(0.52, 1.08),
    new THREE.Vector2(0.65, 1.24),  // mushroom thumb grip overhang
    new THREE.Vector2(0.60, 1.38),
    new THREE.Vector2(0.38, 1.48),
    new THREE.Vector2(0.0,  1.52),  // rounded concave-feel top dome
  ];
  const capGeo = new THREE.LatheGeometry(capPts, 48);
  const capMesh = new THREE.Mesh(capGeo, rubMat);
  capMesh.position.y = 0.22;
  capMesh.castShadow = true; capMesh.receiveShadow = true;
  stickPivot.add(capMesh);

  cageGrp.add(stickPivot);
  g.add(cageGrp);

  g.position.set(-0.08, -0.52, 0.0);
  scene.add(g);

  let targetX = 0, targetY = 0, curX = 0, curY = 0;
  let pressed = false;
  let cutaway = false;
  return {
    setAxes(nx, ny, isPressed) {
      targetX = nx; // -1..+1
      targetY = ny; // -1..+1
      pressed = isPressed;
      swLedMat.opacity = isPressed ? 0.92 : 0.0;
    },
    setCutaway(on) { cutaway = on; },
    tick(t, _dt, reduced) {
      curX = THREE.MathUtils.lerp(curX, targetX, reduced ? 1 : 0.18);
      curY = THREE.MathUtils.lerp(curY, targetY, reduced ? 1 : 0.18);
      const maxTilt = THREE.MathUtils.degToRad(26);
      const rotZ = -curX * maxTilt;
      const rotX = curY * maxTilt;
      const tiltMag = Math.min(1, Math.hypot(curX, curY));
      const dropY = pressed ? 0.10 : 0.0;

      // Exact orthogonal gimbal coupling: stick tilts in X+Y while each slotted arc isolates ONE axis!
      stickPivot.rotation.set(rotX, 0, rotZ);
      stickPivot.position.y = THREE.MathUtils.lerp(stickPivot.position.y, 0.42 - dropY, 0.22);

      cradleX.rotation.z = rotZ; // isolates X tilt -> drives front potX!
      cradleX.position.y = THREE.MathUtils.lerp(cradleX.position.y, 0.42 - dropY, 0.22);

      cradleY.rotation.x = rotX; // isolates Y tilt -> drives left potY!
      cradleY.position.y = THREE.MathUtils.lerp(cradleY.position.y, 0.42 - dropY, 0.22);

      // Coil return spring physically compresses under tilt AND click press!
      const comp = Math.max(0.55, 1.0 - tiltMag * 0.26 - (pressed ? 0.24 : 0));
      coilSpring.scale.y = THREE.MathUtils.lerp(coilSpring.scale.y, comp, 0.2);
      sliderPlate.position.y = 0.07 + 0.26 * coilSpring.scale.y;

      swCap.position.y = THREE.MathUtils.lerp(swCap.position.y, pressed ? 0.34 : 0.40, 0.22);

      // Sync side-mounted B103 potentiometer wiper rotors 1:1 with cradle axles!
      potX.rotor.rotation.z = rotZ;
      potY.rotor.rotation.z = -rotX;

      rubMat.opacity = THREE.MathUtils.lerp(rubMat.opacity, cutaway ? 0.12 : 1.0, 0.12);
      rubMat.depthWrite = !cutaway;
      if (!reduced) g.rotation.y = Math.sin(t * 0.24) * 0.28;
    },
  };
}

/** 33. 6×6×5mm 4-Pin Tactile Push Button Switch — beveled PBR nylon, stainless cover, curved snap-dome cutaway & S-curve legs */
export function buildButton(scene, hotspots) {
  const g = new THREE.Group();
  const legMat = makeBrushedMat('#e5ebf2', 0.18, 0.96);

  // --- PBR Texture Pairs ---
  // 1. Stippled matte-black PA66 nylon housing
  const nylonColor = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#202227'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) {
      const v = 24 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6);
    }
  }, { repeatX: 2, repeatY: 2 });
  const nylonBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6500; i++) {
      const v = 70 + Math.floor(Math.random() * 125);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.7, 1.7);
    }
  }, { repeatX: 2, repeatY: 2, linear: true });

  const bodyMat = new THREE.MeshStandardMaterial({
    map: nylonColor, bumpMap: nylonBump, bumpScale: 0.012,
    roughness: 0.60, metalness: 0.06, transparent: true, opacity: 1.0,
  });
  const plungerMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d22, bumpMap: nylonBump, bumpScale: 0.005,
    roughness: 0.34, metalness: 0.10, transparent: true, opacity: 1.0,
  });
  const ssMat = makeBrushedMat('#dde4ec', 0.20, 0.95);
  ssMat.transparent = true; ssMat.opacity = 1.0;

  const makeRoundedRect = (w, h, r) => {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };

  // --- 1. Matte-Black Beveled Nylon Base Body + 4 Underside Standoff Nubs ---
  const baseShape = makeRoundedRect(1.68, 1.68, 0.12);
  const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: 0.80, bevelEnabled: true, bevelThickness: 0.032, bevelSize: 0.028, bevelSegments: 3,
  });
  baseGeo.rotateX(-Math.PI / 2);
  baseGeo.translate(0, -0.40, 0);
  const body = new THREE.Mesh(baseGeo, bodyMat);
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);

  // 4 underside molded corner locator nubs (exact photo detail!)
  [[-0.56, -0.56], [0.56, -0.56], [-0.56, 0.56], [0.56, 0.56]].forEach(([nx, nz]) => {
    const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.12, 16), bodyMat);
    nub.position.set(nx, -0.46, nz);
    g.add(nub);
  });

  // --- 2. Cutaway Interior: Twin Bridged Copper Rails + Curved Stainless SNAP DOME! ---
  const railMat = new THREE.MeshStandardMaterial({ color: 0xd99b43, metalness: 0.92, roughness: 0.24 });
  // Pair A permanently bridges left-side legs (-Z side) | Pair B permanently bridges right-side legs (+Z side)
  const railA = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.055, 0.22), railMat);
  railA.position.set(0, 0.02, -0.52);
  const railB = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.055, 0.22), railMat);
  railB.position.set(0, 0.02, 0.52);
  // Center isolated copper contact target pad connected to Rail B
  const centerBridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.52), railMat);
  centerBridge.position.set(0, 0.02, 0.26);
  const centerPad = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 24), railMat);
  centerPad.position.set(0, 0.02, 0);
  g.add(railA, railB, centerBridge, centerPad);

  // Curved circular stainless-steel clicker SNAP DOME (flattens downward when pressed!)
  const domePts = [
    new THREE.Vector2(0.0, 0.20),
    new THREE.Vector2(0.22, 0.18),
    new THREE.Vector2(0.42, 0.10),
    new THREE.Vector2(0.56, 0.0),
  ];
  const domeGeo = new THREE.LatheGeometry(domePts, 36);
  const snapDome = new THREE.Mesh(domeGeo, makeBrushedMat('#f1f5f9', 0.14, 0.97));
  snapDome.position.set(0, 0.05, 0);
  g.add(snapDome);

  // Crisp green continuity pulse ring visible across interior when button closes!
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
  const glowRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.58, 32), glowMat);
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.set(0, 0.08, 0);
  g.add(glowRing);

  // --- 3. Stamped Brushed Stainless-Steel Top Cover Plate (with real center hole!) + 4 Heat-Staked Rivet Domes ---
  const plateShape = makeRoundedRect(1.64, 1.64, 0.10);
  const pHole = new THREE.Path();
  pHole.absarc(0, 0, 0.50, 0, Math.PI * 2, true);
  plateShape.holes.push(pHole);
  const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
    depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.016, bevelSegments: 2,
  });
  plateGeo.rotateX(-Math.PI / 2);
  plateGeo.translate(0, 0.43, 0);
  const plate = new THREE.Mesh(plateGeo, ssMat);
  plate.castShadow = true; plate.receiveShadow = true;
  g.add(plate);

  // 4 signature rounded black heat-staked corner rivet bosses holding steel plate down
  [[-0.58, -0.58], [0.58, -0.58], [-0.58, 0.58], [0.58, 0.58]].forEach(([rx, rz]) => {
    const rivet = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      bodyMat
    );
    rivet.scale.set(1, 0.65, 1);
    rivet.position.set(rx, 0.495, rz);
    rivet.castShadow = true;
    g.add(rivet);
  });

  // --- 4. Center Beveled Satin-Black Cylindrical Plunger Cap (LatheGeometry!) ---
  const plungerPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.46, 0.40),
    new THREE.Vector2(0.43, 0.46),
    new THREE.Vector2(0.36, 0.49),
    new THREE.Vector2(0.0, 0.50),
  ];
  const plungerGeo = new THREE.LatheGeometry(plungerPts, 40);
  const plunger = new THREE.Mesh(plungerGeo, plungerMat);
  plunger.position.set(0, 0.42, 0);
  plunger.castShadow = true;
  g.add(plunger);

  // --- 5. Four Authentic Sculpted S-Curve Breadboard Retention Legs (ExtrudeGeometry!) ---
  const makeBentLeg = () => {
    const s = new THREE.Shape();
    s.moveTo(0.0, 0.04);
    s.lineTo(0.16, 0.02);
    s.quadraticCurveTo(0.28, -0.04, 0.28, -0.22);
    s.lineTo(0.18, -0.56);
    s.quadraticCurveTo(0.16, -0.66, 0.26, -0.78);
    s.lineTo(0.32, -0.92);
    s.lineTo(0.22, -0.96);
    s.lineTo(0.14, -0.82);
    s.quadraticCurveTo(0.04, -0.66, 0.07, -0.54);
    s.lineTo(0.17, -0.20);
    s.quadraticCurveTo(0.17, -0.10, 0.08, -0.08);
    s.lineTo(0.0, -0.08);
    s.closePath();
    const lg = new THREE.ExtrudeGeometry(s, {
      depth: 0.14, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2,
    });
    lg.translate(0, 0, -0.07);
    return new THREE.Mesh(lg, legMat);
  };

  const legs = [
    { x: -0.84, z: -0.54, ry: Math.PI, pin: SENSORS.button.pins[0] }, // Pin 1A (Pair A - GND)
    { x: 0.84,  z: -0.54, ry: 0,       pin: SENSORS.button.pins[1] }, // Pin 2A (Pair A - GND)
    { x: -0.84, z: 0.54,  ry: Math.PI, pin: SENSORS.button.pins[2] }, // Pin 1B (Pair B - GPIO)
    { x: 0.84,  z: 0.54,  ry: 0,       pin: SENSORS.button.pins[3] }, // Pin 2B (Pair B - GPIO)
  ];
  legs.forEach(({ x, z, ry, pin }) => {
    const leg = makeBentLeg();
    leg.position.set(x, -0.14, z);
    leg.rotation.y = ry;
    leg.castShadow = true;
    g.add(leg);
    const hx = x + (x < 0 ? -0.34 : 0.34);
    if (pin) hotspots.push(addPinHotspot(g, [hx, -1.06, z], pin, pin.col));
  });

  // Classic 3/4 macro product-shot angle matching user's photo!
  g.rotation.x = 0.28;
  g.rotation.y = -0.58;
  g.position.set(0.0, 0.18, 0.0);
  scene.add(g);

  let pressed = false;
  let cutaway = false;
  return {
    setPressed(isDown) {
      pressed = isDown;
      glowMat.opacity = isDown ? 0.85 : 0.0;
    },
    setCutaway(on) { cutaway = on; },
    tick(t, _dt, reduced) {
      plunger.position.y = THREE.MathUtils.lerp(plunger.position.y, pressed ? 0.24 : 0.42, reduced ? 1 : 0.28);
      snapDome.scale.y = THREE.MathUtils.lerp(snapDome.scale.y, pressed ? 0.22 : 1.0, reduced ? 1 : 0.30);

      ssMat.opacity = THREE.MathUtils.lerp(ssMat.opacity, cutaway ? 0.18 : 1.0, 0.12);
      ssMat.depthWrite = !cutaway;
      bodyMat.opacity = THREE.MathUtils.lerp(bodyMat.opacity, cutaway ? 0.22 : 1.0, 0.12);
      bodyMat.depthWrite = !cutaway;
      plungerMat.opacity = THREE.MathUtils.lerp(plungerMat.opacity, cutaway ? 0.38 : 1.0, 0.12);
      if (!reduced) g.rotation.y = -0.58 + Math.sin(t * 0.28) * 0.22;
    },
  };
}

/** 34. Raspberry Pi Camera Module V2 (IMX219 8MP) — emerald PCB, stainless lens shield, sapphire glass, CSI-2 FFC ribbon & FOV cone */
export function buildCamera(scene, hotspots) {
  const g = new THREE.Group();
  const chromeMat = makeBrushedMat('#edf2f7', 0.16, 0.96);

  // --- 1. Iconic 25×24mm Emerald-Green Camera PCB with 4 Chunky Gold Corner Ears ---
  const frontPair = makePcbPair('#1c8a47', '', '', {
    w: 512, h: 496,
    edgeBorder: false,
    traceHex: 'rgba(187,247,208,0.18)',
    extraDraw: (ctx, w, h) => {
      // Iconic stylized white Raspberry Pi berry + leaves logo on left side!
      ctx.save();
      ctx.translate(w * 0.17, h * 0.56);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 5;
      // Twin top leaves
      ctx.beginPath(); ctx.ellipse(-12, -32, 16, 8, -0.5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(12, -32, 16, 8, 0.5, 0, Math.PI * 2); ctx.stroke();
      // Berry body drupelets
      [[0, -6, 9], [-13, 2, 8], [13, 2, 8], [-10, 18, 8], [10, 18, 8], [0, 12, 9], [0, 28, 7]].forEach(([bx, by, br]) => {
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.restore();

      // "© Raspberry Pi" along bottom-left edge
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 20px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('© Raspberry Pi', w * 0.5, h * 0.87);

      // Right-edge tiny DataMatrix QR + "4222 / 13.18" markings
      ctx.fillStyle = '#f8fafc';
      for (let y = 0; y < 6; y++) {
        for (let x = 0; x < 6; x++) {
          if ((x * 3 + y * 5 + x * y) % 2 === 0) ctx.fillRect(w * 0.78 + x * 8, h * 0.36 + y * 8, 7, 7);
        }
      }
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText('4222', w * 0.82, h * 0.60);
      ctx.fillText('13.18', w * 0.82, h * 0.66);
    },
  });
  const backPair = makePcbPair('#166534', 'IMX219', '8MP · CSI-2', {
    w: 512, h: 496,
    edgeBorder: false,
    traceHex: 'rgba(187,247,208,0.12)',
  });

  const boardGrp = new THREE.Group();
  const pcb = makePcbBoard(1.88, 1.82, 0.095, frontPair, backPair);
  boardGrp.add(pcb);

  // 4 chunky ENIG gold M2.2 mounting holes matching photo!
  [[-0.74, 0.72], [0.74, 0.72], [-0.74, -0.72], [0.74, -0.72]].forEach(([mx, my]) =>
    addMountingHole(boardGrp, mx, my, 0.052, 0.165, 0.088)
  );

  // --- 2. Center Shielded IMX219 Lens Module (Beveled Stainless Collar + Stepped Barrel + Sapphire Glass!) ---
  const camGrp = new THREE.Group();
  camGrp.position.set(0.0, 0.04, 0.05);

  const carrier = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.18), darkEpoxyMat());
  carrier.position.z = 0.09; carrier.castShadow = true;
  camGrp.add(carrier);

  // Beveled brushed-stainless square EMI lens collar with real circular hole!
  const cs = new THREE.Shape();
  const cr = 0.09, hw = 0.37;
  cs.moveTo(-hw + cr, -hw); cs.lineTo(hw - cr, -hw); cs.quadraticCurveTo(hw, -hw, hw, -hw + cr);
  cs.lineTo(hw, hw - cr); cs.quadraticCurveTo(hw, hw, hw - cr, hw);
  cs.lineTo(-hw + cr, hw); cs.quadraticCurveTo(-hw, hw, -hw, hw - cr);
  cs.lineTo(-hw, -hw + cr); cs.quadraticCurveTo(-hw, -hw, -hw + cr, -hw);
  const cHole = new THREE.Path(); cHole.absarc(0, 0, 0.255, 0, Math.PI * 2, true);
  cs.holes.push(cHole);
  const collarGeo = new THREE.ExtrudeGeometry(cs, {
    depth: 0.14, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.022, bevelSegments: 3,
  });
  const collar = new THREE.Mesh(collarGeo, chromeMat);
  collar.position.z = 0.16; collar.castShadow = true;
  camGrp.add(collar);

  // Multi-stepped matte-black ABS lens barrel (LatheGeometry!)
  const lensPts = [
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.25, 0.0),
    new THREE.Vector2(0.25, 0.14),
    new THREE.Vector2(0.22, 0.19),
    new THREE.Vector2(0.16, 0.22),
    new THREE.Vector2(0.12, 0.21),
    new THREE.Vector2(0.10, 0.17),
  ];
  const barrelGeo = new THREE.LatheGeometry(lensPts, 36);
  barrelGeo.rotateX(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.44 }));
  barrel.position.z = 0.18;
  camGrp.add(barrel);

  // Glossy sapphire-blue multi-coated optical glass lens dome + bright sky glint!
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9, roughness: 0.04, metalness: 0.35, clearcoat: 1.0, clearcoatRoughness: 0.04,
  });
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.125, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), glassMat);
  glass.rotation.x = Math.PI / 2;
  glass.scale.set(1, 0.38, 1);
  glass.position.z = 0.34;
  camGrp.add(glass);

  // Shutter flash glow disc right over lens (flashes white on Capture Snapshot!)
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
  const flashDisc = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), flashMat);
  flashDisc.position.z = 0.40;
  camGrp.add(flashDisc);

  // Translucent cyan 62.2° × 48.8° Field-of-View cone pyramid (toggleable!)
  const fovMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false,
  });
  const fovGeo = new THREE.ConeGeometry(1.15, 2.2, 4, 1, true);
  fovGeo.rotateY(Math.PI / 4);
  fovGeo.rotateX(-Math.PI / 2);
  const fovCone = new THREE.Mesh(fovGeo, fovMat);
  fovCone.scale.set(1.22, 0.94, 1.0);
  fovCone.position.z = 1.48;
  fovCone.visible = false;
  camGrp.add(fovCone);

  boardGrp.add(camGrp);

  // Signature miniature black Kapton flex + white QR sticker extending from lens base to top-left!
  const sunnyTex = makeCanvasTex(160, 96, (ctx, w, h) => {
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d97706'; ctx.fillRect(108, 22, 36, 52);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(16, 16, 64, 64);
    ctx.fillStyle = '#0f172a';
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if ((x + y * 2) % 2 === 0) ctx.fillRect(22 + x * 10, 22 + y * 10, 9, 9);
  });
  const sunny = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.28, 0.05),
    new THREE.MeshStandardMaterial({ map: sunnyTex, roughness: 0.42 })
  );
  sunny.position.set(-0.32, 0.46, 0.09);
  boardGrp.add(sunny);

  // --- 3. Bottom/Rear Edge Black 15-Pin CSI-2 ZIF Connector + Folded White FFC Ribbon Cable! ---
  const zif = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 0.16), darkEpoxyMat());
  zif.position.set(0.0, -0.82, -0.10);
  boardGrp.add(zif);

  // Repeating blue "AWM 20706 105°C 60V VW-1" FFC ribbon texture!
  const ffcTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, w, h);
    // Subtle vertical conductor shadow ribs
    ctx.fillStyle = 'rgba(203,213,225,0.45)';
    for (let i = 0; i < 15; i++) ctx.fillRect(22 + i * 31, 0, 12, h);
    // Signature repeating blue UL/AWM markings
    ctx.fillStyle = '#1d4ed8';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let y = 64; y < h - 90; y += 110) {
      ctx.fillText('AWM  20706  105°C  60V  VW-1', w / 2, y);
    }
    // Exposed gleaming silver 15-pin contact strip at ribbon tip!
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, h - 76, w, 4);
    for (let i = 0; i < 15; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#cbd5e1' : '#e2e8f0';
      ctx.fillRect(16 + i * 32, h - 70, 22, 70);
    }
  });
  const ffcMat = new THREE.MeshStandardMaterial({ map: ffcTex, roughness: 0.36, metalness: 0.08, side: THREE.DoubleSide });

  // Lie PCB angled flat in X-Z so white ribbon sweeps cleanly forward toward viewer (+Z)!
  boardGrp.rotation.x = -Math.PI / 2 + 0.32;
  boardGrp.position.set(0.0, 0.34, -0.78);
  boardGrp.updateMatrix();
  g.add(boardGrp);

  // Smoothly sweeping white 15-pin FFC ribbon emerging directly from the ZIF latch socket!
  const zifWorld = new THREE.Vector3(0.0, -0.86, -0.11).applyMatrix4(boardGrp.matrix);
  const segs = 24;
  const ffcGeo = new THREE.PlaneGeometry(1.12, 2.30, 1, segs);
  const posAttr = ffcGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const v = (posAttr.getY(i) + 1.15) / 2.30; // 0 = tip, 1 = ZIF socket
    const zOff = (1 - v) * 2.15;
    const yOff = -Math.sin((1 - v) * Math.PI * 0.55) * 0.42;
    posAttr.setXYZ(i, posAttr.getX(i), zifWorld.y + yOff, zifWorld.z + zOff);
  }
  ffcGeo.computeVertexNormals();
  const ffcMesh = new THREE.Mesh(ffcGeo, ffcMat);
  ffcMesh.castShadow = true; ffcMesh.receiveShadow = true;
  g.add(ffcMesh);

  // Pin hotspots hovering neatly across the exposed silver 15-pin CSI-2 contact strip!
  const ffcTipZ = zifWorld.z + 2.18;
  const ffcTipY = zifWorld.y - 0.36;
  const pinXs = [-0.42, -0.14, 0.14, 0.42];
  SENSORS.camera.pins.forEach((pObj, i) => {
    hotspots.push(addPinHotspot(g, [pinXs[i], ffcTipY + 0.14, ffcTipZ], pObj, pObj.col));
  });

  g.position.set(0.0, -0.08, -0.12);
  scene.add(g);

  let flash = 0;
  let fovOn = false;
  return {
    capture() { flash = 1.0; },
    setFov(on) { fovOn = on; fovCone.visible = on; },
    tick(t, dt, reduced) {
      if (flash > 0) {
        flash = Math.max(0, flash - dt * 3.8);
        flashMat.opacity = flash * 0.92;
      }
      if (fovOn && !reduced) {
        fovMat.opacity = 0.14 + Math.sin(t * 4) * 0.04;
      }
      if (!reduced) g.rotation.y = Math.sin(t * 0.26) * 0.24;
    },
  };
}
