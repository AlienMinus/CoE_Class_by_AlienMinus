import * as THREE from 'three';
import {
  makePcbPair,
  makeLdrFaceTex,
  makeCanvasTex,
  addPinHotspot,
} from '../textures.js';
import {
  tinMat,
  darkEpoxyMat,
  makeBrushedMat,
  makePcbBoard,
  addMountingHole,
  makeSmdIc,
  makeSmdPart,
  makeSmdLed,
  makeBlueTrimpot3296,
  makeBlueCrossTrimpot,
  makeOrangeTrimpot,
  makeElectrolyticCap,
  makePinHeader,
} from '../parts.js';
import { SENSORS } from '../../data/sensors.data.js';

/** 5. PIR HC-SR501 — 32×24mm green PCB, RE200B TO-5 pyro can, faceted Fresnel dome & full back circuitry! */
export function buildPir(scene, hotspots) {
  const g = new THREE.Group();

  const frontPair = makePcbPair('#15803d', 'HC-SR501', 'PIR MOTION', {
    w: 768, h: 576,
    pinLabels: [
      { t: 'VCC', x: 0.37, y: 0.90 },
      { t: 'OUT', x: 0.50, y: 0.90 },
      { t: 'GND', x: 0.63, y: 0.90 },
    ],
  });
  const backPair = makePcbPair('#166534', '', '', {
    w: 768, h: 576,
    extraDraw: (ctx, w, h) => {
      ctx.fillStyle = '#fef9c3';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SENS', w * 0.24, h * 0.24);
      ctx.fillText('TIME', w * 0.76, h * 0.24);
      ctx.fillText('BISS0001', w * 0.5, h * 0.42);
      ctx.fillText('H  L', w * 0.80, h * 0.74);
    },
  });

  const pcb = makePcbBoard(2.72, 2.04, 0.14, frontPair, backPair);
  g.add(pcb);

  // Two M2 mounting holes (28mm pitch scaled)
  addMountingHole(g, -1.16, 0.05, 0.072, 0.13, 0.08);
  addMountingHole(g, 1.16, 0.05, 0.072, 0.13, 0.08);

  // Front RE200B TO-5 brushed nickel pyroelectric IR sensor can + dual-element dark silicon window
  const reCan = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.34, 32), makeBrushedMat('#d8dee6', 0.18, 0.95));
  reCan.rotation.x = Math.PI / 2;
  reCan.position.set(0, 0.05, 0.22);
  reCan.castShadow = true;
  g.add(reCan);
  const reWin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.05), darkEpoxyMat());
  reWin.position.set(0, 0.05, 0.38);
  g.add(reWin);
  // Dual differential pyro crystal strips visible inside window!
  [-0.085, 0.085].forEach((cx) => {
    const crys = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.02), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.6 }));
    crys.position.set(cx, 0.05, 0.41);
    g.add(crys);
  });

  // Back side fully populated (orange trimpots, BISS0001 SOIC-16, H/L jumper shunt, cap & regulator!)
  const potSens = makeOrangeTrimpot(); potSens.position.set(-0.68, 0.48, -0.16); potSens.rotation.y = Math.PI; g.add(potSens);
  const potTime = makeOrangeTrimpot(); potTime.position.set(0.68, 0.48, -0.16); potTime.rotation.y = Math.PI; g.add(potTime);
  const biss = makeSmdIc(0.76, 0.38, 0.1, 8, 'BISS0001', 'PIR IC');
  biss.rotation.y = Math.PI; biss.position.set(0, -0.05, -0.12); g.add(biss);
  const eCap = makeElectrolyticCap(0.15, 0.34, 0x1e293b);
  eCap.position.set(-0.78, -0.45, -0.24); g.add(eCap);
  const jumper = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.22), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }));
  jumper.position.set(0.84, -0.45, -0.18); g.add(jumper);

  // Iconic faceted translucent white polyethylene Fresnel dome with stepped ring flange
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.34,
    clearcoat: 0.32,
    transparent: true,
    opacity: 0.92,
    flatShading: true,
  });
  const domeGrp = new THREE.Group();
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.94, 0.1), domeMat);
  basePlate.position.set(0, 0, 0.04);
  domeGrp.add(basePlate);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), domeMat);
  dome.rotation.x = Math.PI / 2;
  dome.position.set(0, 0, 0.08);
  dome.castShadow = true;
  domeGrp.add(dome);
  domeGrp.position.set(0, 0.05, 0.07);
  g.add(domeGrp);

  // Motion indicator SMD LED on front corner
  const led = makeSmdLed(0x4ade80, false);
  led.group.position.set(1.06, 0.72, 0.09);
  g.add(led.group);

  // Warm stylized thermal person walking across Fresnel zones
  const walker = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.44, 8, 16), new THREE.MeshStandardMaterial({ color: 0xfb7185, emissive: 0xe11d48, emissiveIntensity: 0.3, roughness: 0.35 }));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.35 }));
  head.position.y = 0.5; walker.add(body, head);
  walker.position.set(-1.6, 0.1, 2.05);
  g.add(walker);

  // 3-pin header (VCC, OUT, GND) + hotspots
  const hdr = makePinHeader(3, 0.28, 0.52, 'gold');
  hdr.position.set(0, -1.1, 0);
  g.add(hdr);
  SENSORS.pir.pins.forEach((p, i) => {
    const px = -0.28 + i * 0.28;
    hotspots.push(addPinHotspot(g, [px, -1.62, 0], p, p.col));
  });

  g.position.set(0, 0.2, -0.45);
  scene.add(g);

  let motion = true, cutaway = false;
  return {
    setMotion(on) {
      motion = on;
      led.mat.color.setHex(on ? 0x4ade80 : 0x475569);
      led.mat.emissive.setHex(on ? 0x4ade80 : 0x000000);
      led.mat.emissiveIntensity = on ? 1.8 : 0;
    },
    setCutaway(on) { cutaway = on; },
    tick(t, _dt, reduced) {
      domeGrp.position.z = THREE.MathUtils.lerp(domeGrp.position.z, cutaway ? 1.08 : 0.07, 0.1);
      domeMat.opacity = THREE.MathUtils.lerp(domeMat.opacity, cutaway ? 0.26 : 0.92, 0.1);
      if (motion && !reduced) {
        walker.position.x = Math.sin(t * 1.9) * 1.5;
        walker.visible = true;
      } else {
        walker.visible = motion;
      }
    },
  };
}

/** 6. HW-201 / FC-51 IR Obstacle Avoidance Module — exact 1:1 workbench layout matching real photo */
export function buildIr(scene, hotspots) {
  const g = new THREE.Group();

  // Horizontal elongated cobalt-navy PCB: local +Y points to LED front (+Z), local -Y points to pins (-Z)
  const topPair = makePcbPair('#0c4a8a', '', '', {
    w: 512, h: 1024,
    edgeBorder: false,
    traceHex: 'rgba(125,211,252,0.16)',
    extraDraw: (ctx, w, h) => {
      // Crisp white LED lead pad boxes at front edge (top of canvas = +Z LED end)
      ctx.strokeStyle = 'rgba(248,250,252,0.88)';
      ctx.lineWidth = 6;
      [0.26, 0.74].forEach((fx) => {
        ctx.strokeRect(w * fx - 82, 18, 164, 96);
        [-40, 40].forEach((dx) => {
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath(); ctx.arc(w * fx + dx, 66, 20, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0c4a8a';
          ctx.beginPath(); ctx.arc(w * fx + dx, 66, 9, 0, Math.PI * 2); ctx.fill();
        });
      });

      // Bold iconic HW-201 silkscreen right behind LEDs
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 72px "JetBrains Mono", monospace';
      ctx.fillText('HW-201', w * 0.52, h * 0.16);

      // Subtle silkscreen rectangles around 5 top passives
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 4;
      [0.14, 0.30, 0.46, 0.64, 0.80].forEach((rx) => {
        ctx.strokeRect(w * rx - 26, h * 0.22, 52, 92);
      });

      // Side indicator labels & rear pin labels (OUT, GND, VCC) matching real HW-201
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillStyle = '#f8fafc';
      ctx.save();
      ctx.translate(w * 0.08, h * 0.66);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('OUT LED', 0, 0);
      ctx.restore();
      ctx.save();
      ctx.translate(w * 0.92, h * 0.72);
      ctx.rotate(Math.PI / 2);
      ctx.fillText('PWR HW-201', 0, 0);
      ctx.restore();

      ctx.font = '800 44px "JetBrains Mono", monospace';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('OUT', w * 0.26, h * 0.89);
      ctx.fillText('GND', w * 0.50, h * 0.89);
      ctx.fillText('VCC', w * 0.74, h * 0.89);
    },
  });

  // Board lies flat on workbench (width=1.45, length=3.15, thickness=0.14)
  const pcb = makePcbBoard(1.45, 3.15, 0.14, topPair, null, 0x093b6f);
  pcb.rotation.x = -Math.PI / 2;
  g.add(pcb);

  // Subtle slight presentation tilt so camera immediately sees top silkscreen, LEDs & pins
  g.rotation.x = 0.22;
  g.rotation.y = -0.35;

  // Central 3 mm unplated/HASL mounting hole near pin header end
  addMountingHole(pcb, 0.0, -1.04, 0.072, 0.18, 0.115);

  // Top edge (+Y on pcb = +Z front): Twin 5mm LEDs on bent silver leads
  const leadMat = tinMat();
  [-0.36, 0.36].forEach((lx) => {
    [-0.085, 0.085].forEach((lo) => {
      // Vertical riser leg from solder pad
      const legV = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.24, 10), leadMat);
      legV.rotation.x = Math.PI / 2;
      legV.position.set(lx + lo, 1.38, 0.17);
      pcb.add(legV);
      // Horizontal leg extending forward off board edge
      const legH = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.42, 10), leadMat);
      legH.position.set(lx + lo, 1.59, 0.27);
      pcb.add(legH);
    });
  });

  // LEFT LED: Crystal-clear polycarbonate 5mm IR emitter with flange rim & internal reflector cup!
  const clearGrp = new THREE.Group();
  const clearMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.46,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const clearBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.56, 28), clearMat);
  clearBody.position.y = 0.28; clearGrp.add(clearBody);
  const clearDome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), clearMat);
  clearDome.position.y = 0.56; clearGrp.add(clearDome);
  const clearFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.085, 28), clearMat);
  clearFlange.position.y = 0.02; clearGrp.add(clearFlange);
  // Visible internal metal anode/cathode anvil cup + post inside clear dome
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.04, 0.22, 12), leadMat);
  cup.position.set(0.04, 0.34, 0); clearGrp.add(cup);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.04), leadMat);
  post.position.set(-0.07, 0.22, 0); clearGrp.add(post);
  clearGrp.position.set(-0.36, 1.72, 0.27);
  pcb.add(clearGrp);

  // RIGHT LED: Glossy jet-black 5mm IR photodiode receiver with flange rim!
  const darkGrp = new THREE.Group();
  const darkMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a0d12,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    metalness: 0.14,
  });
  const darkBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.56, 28), darkMat);
  darkBody.position.y = 0.28; darkGrp.add(darkBody);
  const darkDome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), darkMat);
  darkDome.position.y = 0.56; darkGrp.add(darkDome);
  const darkFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.085, 28), darkMat);
  darkFlange.position.y = 0.02; darkGrp.add(darkFlange);
  darkGrp.position.set(0.36, 1.72, 0.27);
  pcb.add(darkGrp);

  // Row of 5 SMD passives right below "HW-201": 3 resistors (101/103/103) + 2 tan MLCC caps
  [-0.50, -0.27, -0.04, 0.20, 0.43].forEach((rx, idx) => {
    const smd = makeSmdPart(idx >= 3 ? 'cap' : 'res', 1.45);
    smd.rotation.z = Math.PI / 2;
    smd.position.set(rx, 0.68, 0.105);
    pcb.add(smd);
  });

  // Middle Row: SOIC-8 LM393 comparator IC (left) + Iconic royal-blue cross-slot trimmer pot (right)!
  const ic = makeSmdIc(0.56, 0.38, 0.11, 4, 'LM393', 'TI');
  ic.position.set(-0.34, 0.14, 0.125);
  pcb.add(ic);

  const pot = makeBlueCrossTrimpot(0.98);
  pot.position.set(0.34, 0.02, 0.165);
  pcb.add(pot);

  // Pair of "102" SMD resistors right below IC & blue pot
  const rLeft = makeSmdPart('res', 1.45);
  rLeft.position.set(-0.28, -0.44, 0.105); pcb.add(rLeft);
  const rRight = makeSmdPart('res', 1.45);
  rRight.position.set(0.26, -0.58, 0.105); pcb.add(rRight);

  // Two SMD indicator LEDs flanking the mounting hole (OUT green left, PWR red right)
  const outLed = makeSmdLed(0x22c55e, true);
  outLed.group.rotation.z = Math.PI / 2;
  outLed.group.scale.setScalar(1.35);
  outLed.group.position.set(-0.36, -0.82, 0.10);
  pcb.add(outLed.group);

  const pwrLed = makeSmdLed(0xef4444, true);
  pwrLed.group.rotation.z = Math.PI / 2;
  pwrLed.group.scale.setScalar(1.35);
  pwrLed.group.position.set(0.36, -0.82, 0.10);
  pcb.add(pwrLed.group);

  // Rear 3-pin black header block + straight silver pins (OUT, GND, VCC left to right!)
  const hdr = makePinHeader(3, 0.34, 0.68, 'tin');
  hdr.position.set(0, -1.62, 0.06);
  pcb.add(hdr);

  // Interactive pin hotspots matching real HW-201 pin order (OUT, GND, VCC)
  const hwPins = [
    SENSORS.ir.pins.find((p) => p.n === 'OUT'),
    SENSORS.ir.pins.find((p) => p.n === 'GND'),
    SENSORS.ir.pins.find((p) => p.n === 'VCC'),
  ].filter(Boolean);
  hwPins.forEach((p, i) => {
    const px = -0.34 + i * 0.34;
    hotspots.push(addPinHotspot(pcb, [px, -2.28, 0.06], p, p.col));
  });

  // Live IR beam cylinders shooting forward along pcb +Y (out from LED domes) + target card!
  const bOut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 1.4, 12),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.72 })
  );
  bOut.position.set(-0.36, 3.25, 0.27);
  pcb.add(bOut);

  const bIn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 1.4, 12),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.8 })
  );
  bIn.position.set(0.36, 3.25, 0.27);
  pcb.add(bIn);

  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.14, 1.15),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.34 })
  );
  wall.position.set(0, 3.55, 0.27);
  wall.castShadow = true;
  pcb.add(wall);

  g.position.set(0, 0.1, 0.2);
  scene.add(g);

  return {
    setDistance(cm) {
      const yDist = 2.65 + (cm / 40) * 1.9;
      wall.position.y = yDist;
      const hit = cm <= 16;
      const startY = 2.48;
      const len = Math.max(0.18, yDist - startY - 0.06);
      bOut.scale.y = len / 1.4;
      bOut.position.y = startY + len / 2;
      bIn.scale.y = bOut.scale.y;
      bIn.position.y = bOut.position.y;
      bIn.visible = hit;
      outLed.mat.color.setHex(hit ? 0x4ade80 : 0x475569);
      outLed.mat.emissive.setHex(hit ? 0x4ade80 : 0x000000);
      outLed.mat.emissiveIntensity = hit ? 1.9 : 0;
    },
    tick(t, _dt, reduced) {
      if (!reduced) g.rotation.y = -0.35 + Math.sin(t * 0.45) * 0.22;
    },
  };
}

/** 7. LDR Photoresistor Module (LM393) — exact 1:1 recreation matching real blue module photo */
export function buildLdr(scene, hotspots) {
  const g = new THREE.Group();

  const topPair = makePcbPair('#0c63a8', '', '', {
    w: 512, h: 1024,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.18)',
    extraDraw: (ctx, w, h) => {
      // Corner outer silver test pads flanking the LDR lead pads
      ctx.fillStyle = '#cbd5e1';
      [0.14, 0.86].forEach((px) => {
        ctx.beginPath(); ctx.arc(w * px, h * 0.08, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.arc(w * px, h * 0.08, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#cbd5e1';
      });

      // White figure-8 silkscreen box around LDR lead pads
      ctx.strokeStyle = 'rgba(248,250,252,0.9)';
      ctx.lineWidth = 6;
      ctx.strokeRect(w * 0.25, h * 0.03, w * 0.50, h * 0.10);
      [0.37, 0.63].forEach((lx) => {
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath(); ctx.arc(w * lx, h * 0.08, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0c63a8';
        ctx.beginPath(); ctx.arc(w * lx, h * 0.08, 10, 0, Math.PI * 2); ctx.fill();
      });

      // White silkscreen outlines around 4 passives row (2 resistors + 2 tan caps)
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 4;
      [0.18, 0.39, 0.61, 0.82].forEach((rx) => {
        ctx.strokeRect(w * rx - 28, h * 0.22, 56, 94);
      });

      // Side indicator labels & rear pin labels (AO, DO, GND, VCC) matching photo
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.save(); ctx.translate(w * 0.09, h * 0.72); ctx.rotate(-Math.PI / 2); ctx.fillText('DO-LED', 0, 0); ctx.restore();
      ctx.save(); ctx.translate(w * 0.91, h * 0.72); ctx.rotate(Math.PI / 2); ctx.fillText('PWR-LED', 0, 0); ctx.restore();

      ctx.font = '800 36px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fef9c3';
      ctx.fillText('AO', w * 0.18, h * 0.89);
      ctx.fillText('DO', w * 0.39, h * 0.89);
      ctx.fillText('GND', w * 0.61, h * 0.89);
      ctx.fillText('VCC', w * 0.82, h * 0.89);
    },
  });

  // Elongated horizontal cobalt-blue FR4 PCB
  const pcb = makePcbBoard(1.48, 3.02, 0.135, topPair, null, 0x094d85);
  pcb.rotation.x = -Math.PI / 2;
  g.add(pcb);

  // Subtle presentation angle so top components, red serpentine LDR & rear pins all pop!
  g.rotation.x = 0.26;
  g.rotation.y = -0.4;

  // Dual silver leads extending forward off front edge (+Y on pcb) holding GL5528 photoresistor
  const leadMat = tinMat();
  [-0.20, 0.20].forEach((lx) => {
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 10), leadMat);
    riser.rotation.x = Math.PI / 2;
    riser.position.set(lx, 1.28, 0.16);
    pcb.add(riser);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.50, 10), leadMat);
    arm.position.set(lx, 1.54, 0.26);
    pcb.add(arm);
  });

  // Authentic flat-sided GL5528 CdS photoresistor disc (amber ceramic rim + red serpentine face + clear coat)
  const ldrGrp = new THREE.Group();
  const faceMat = new THREE.MeshStandardMaterial({ map: makeLdrFaceTex(), roughness: 0.22 });
  const rimMat = new THREE.MeshPhysicalMaterial({ color: 0xe6a172, roughness: 0.34, clearcoat: 0.55 });
  const ldrDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.41, 0.41, 0.21, 36),
    [rimMat, faceMat, rimMat]
  );
  // Slight oval squash to mimic the real GL5528 flat-sided profile
  ldrDisc.scale.set(1.0, 1.0, 0.84);
  ldrDisc.rotation.x = Math.PI / 2;
  ldrDisc.castShadow = true;
  ldrGrp.add(ldrDisc);

  // Glossy clear domed epoxy protective coating
  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(0.40, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.46),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, roughness: 0.04, clearcoat: 1.0 })
  );
  lens.rotation.x = Math.PI / 2;
  lens.scale.set(1.0, 0.84, 0.16);
  lens.position.z = 0.105;
  ldrGrp.add(lens);

  ldrGrp.position.set(0, 1.88, 0.26);
  ldrGrp.rotation.x = 0.15; // tilted slightly up toward camera & sun lamp!
  pcb.add(ldrGrp);

  // Row of 4 SMD passives: 2 black '103' resistors (left) + 2 tan MLCC caps (right)
  [-0.46, -0.15, 0.16, 0.46].forEach((rx, i) => {
    const smd = makeSmdPart(i >= 2 ? 'cap' : 'res', 1.42);
    smd.rotation.z = Math.PI / 2;
    smd.position.set(rx, 0.68, 0.102);
    pcb.add(smd);
  });

  // Middle row: SOIC-8 LM393 comparator IC (left) + iconic royal-blue cross-slot trimmer pot (right)
  const ic = makeSmdIc(0.54, 0.36, 0.11, 4, 'LM393', 'TI');
  ic.position.set(-0.34, 0.12, 0.12);
  pcb.add(ic);

  const pot = makeBlueCrossTrimpot(0.96);
  pot.position.set(0.32, 0.0, 0.16);
  pcb.add(pot);

  // Tiny '102' resistor beside IC / mounting hole
  const r102 = makeSmdPart('res', 1.32);
  r102.position.set(-0.30, -0.44, 0.10);
  pcb.add(r102);

  // Lower central 3mm mounting hole flanked by DO-LED (green) & PWR-LED (red)
  addMountingHole(pcb, 0.0, -0.84, 0.07, 0.18, 0.115);
  const doLed = makeSmdLed(0x22c55e, false);
  doLed.group.rotation.z = Math.PI / 2;
  doLed.group.scale.setScalar(1.3);
  doLed.group.position.set(-0.38, -0.78, 0.095); pcb.add(doLed.group);

  const pwrLed = makeSmdLed(0xef4444, true);
  pwrLed.group.rotation.z = Math.PI / 2;
  pwrLed.group.scale.setScalar(1.3);
  pwrLed.group.position.set(0.38, -0.78, 0.095); pcb.add(pwrLed.group);

  // Rear 4-pin black nylon header + straight silver pins (AO, DO, GND, VCC)
  const hdr = makePinHeader(4, 0.28, 0.66, 'tin');
  hdr.position.set(0, -1.56, 0.05);
  pcb.add(hdr);

  const ldrPinOrder = [
    SENSORS.ldr.pins.find((p) => p.n === 'AO'),
    SENSORS.ldr.pins.find((p) => p.n === 'DO'),
    SENSORS.ldr.pins.find((p) => p.n === 'GND'),
    SENSORS.ldr.pins.find((p) => p.n === 'VCC'),
  ].filter(Boolean);
  ldrPinOrder.forEach((p, i) => {
    const px = -0.42 + i * 0.28;
    hotspots.push(addPinHotspot(pcb, [px, -2.18, 0.05], p, p.col));
  });

  // Dynamic overhead Sun / Moon lamp illuminating the GL5528 face!
  const sunMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.5, roughness: 0.2 });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.34, 28, 28), sunMat);
  sun.position.set(0.2, 1.85, -1.2);
  g.add(sun);
  const sunLight = new THREE.PointLight(0xfef08a, 14, 10, 1.3);
  sun.add(sunLight);

  g.position.set(0, -0.1, 0.15);
  scene.add(g);

  return {
    setLux(pct) {
      const t = pct / 100;
      sun.position.x = THREE.MathUtils.lerp(-1.6, 0.9, t);
      sun.position.y = THREE.MathUtils.lerp(0.95, 2.05, t);
      sunLight.intensity = 1.2 + t * 24;
      sunMat.color.setHex(t < 0.25 ? 0x94a3b8 : 0xfde047);
      sunMat.emissive.setHex(t < 0.25 ? 0x334155 : 0xf59e0b);
      sunMat.emissiveIntensity = 0.25 + t * 1.55;
      const lit = t < 0.35;
      doLed.mat.color.setHex(lit ? 0x22c55e : 0x475569);
      doLed.mat.emissive.setHex(lit ? 0x22c55e : 0x000000);
      doLed.mat.emissiveIntensity = lit ? 1.9 : 0;
    },
    tick(t, _dt, reduced) {
      if (!reduced) g.rotation.y = -0.4 + Math.sin(t * 0.45) * 0.22;
    },
  };
}

/** 11. GY-PAJ7620 9-Gesture Recognition Sensor — exact 1:1 recreation matching front & back photos */
export function buildPaj7620(scene, hotspots) {
  const g = new THREE.Group();

  const frontPair = makePcbPair('#6f1d6c', '', '', {
    w: 640, h: 640,
    edgeBorder: false,
    traceHex: 'rgba(236,72,153,0.28)',
    extraDraw: (ctx, w, h) => {
      // Bold horizontal white silkscreen "GY-PAJ7620"
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 54px "JetBrains Mono", monospace';
      ctx.fillText('GY-PAJ7620', w * 0.5, h * 0.52);

      // Vertical pin labels matching exact photo order: VIN, GND, SCL, SDA, INT
      const labels = ['VIN', 'GND', 'SCL', 'SDA', 'INT'];
      ctx.font = '800 44px "JetBrains Mono", monospace';
      labels.forEach((lbl, i) => {
        const px = w * (0.14 + i * 0.18);
        ctx.save();
        ctx.translate(px, h * 0.69);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(lbl, 0, 0);
        ctx.restore();
      });
    },
  });

  const backPair = makePcbPair('#661964', '', '', {
    w: 640, h: 640,
    edgeBorder: false,
    traceHex: 'rgba(244,114,182,0.28)',
    extraDraw: (ctx, w, h) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 4;
      ctx.strokeRect(w * 0.38, h * 0.56, w * 0.14, h * 0.22);
    },
  });

  // Square rounded-feel magenta-purple FR4 PCB (2.35 x 2.35)
  const pcb = makePcbBoard(2.35, 2.35, 0.13, frontPair, backPair);
  g.add(pcb);

  // Two large corner M3 mounting holes at top-left & top-right
  addMountingHole(pcb, -0.82, 0.80, 0.068, 0.27, 0.20);
  addMountingHole(pcb, 0.82, 0.80, 0.068, 0.27, 0.20);

  // --- FRONT: Iconic PAJ7620U2 dual-chamber optical gesture module ---
  const modGrp = new THREE.Group();
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x26262a, roughness: 0.42, metalness: 0.12 });
  const modBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.02, 0.28), housingMat);
  modBody.castShadow = true;
  modGrp.add(modBody);

  // Upper IR LED emitter window: tiny circular dark aperture hole
  const emHole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 20), new THREE.MeshBasicMaterial({ color: 0x05070d }));
  emHole.rotation.x = Math.PI / 2;
  emHole.position.set(0, 0.24, 0.13);
  modGrp.add(emHole);

  // Lower recessed optical cavity showing gold-tinted square IR image sensor die inside!
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.06), new THREE.MeshBasicMaterial({ color: 0x090d14 }));
  cavity.position.set(0, -0.26, 0.125);
  modGrp.add(cavity);
  const die = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.15, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xd9a13b, roughness: 0.18, metalness: 0.86 })
  );
  die.position.set(0, -0.26, 0.145);
  modGrp.add(die);

  modGrp.position.set(0, 0.56, 0.19);
  pcb.add(modGrp);

  // Bottom row: 5 shiny silver HASL through-hole solder pads (VIN, GND, SCL, SDA, INT)
  for (let i = 0; i < 5; i++) {
    const px = -0.84 + i * 0.42;
    const pad = new THREE.Mesh(new THREE.RingGeometry(0.095, 0.165, 24), tinMat());
    pad.material.side = THREE.DoubleSide;
    pad.position.set(px, -0.88, 0.072);
    pcb.add(pad);
    const padBack = pad.clone();
    padBack.position.z = -0.072;
    pcb.add(padBack);
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.148, 20), new THREE.MeshBasicMaterial({ color: 0x060a12 }));
    bore.rotation.x = Math.PI / 2;
    bore.position.set(px, -0.88, 0);
    pcb.add(bore);

    const pObj = SENSORS.paj7620.pins[i];
    if (pObj) hotspots.push(addPinHotspot(pcb, [px, -1.18, 0.08], pObj, pObj.col));
  }

  // --- POPULATED BACK SIDE (matches right half of user's reference photo!) ---
  const bCapTop = makeSmdPart('cap', 1.45);
  bCapTop.position.set(0, 0.94, -0.095); pcb.add(bCapTop);
  const regTop = makeSmdIc(0.42, 0.24, 0.10, 3, '662K', '');
  regTop.rotation.y = Math.PI; regTop.position.set(0, 0.58, -0.11); pcb.add(regTop);

  const rSide = makeSmdPart('res', 1.25);
  rSide.rotation.z = Math.PI / 2; rSide.position.set(-0.92, -0.05, -0.095); pcb.add(rSide);
  const icLeft = makeSmdIc(0.46, 0.34, 0.10, 3, 'K72', '');
  icLeft.rotation.y = Math.PI; icLeft.position.set(-0.48, -0.12, -0.11); pcb.add(icLeft);

  // Iconic wide black '103' SMD 4-resistor pull-up array!
  const arr = makeSmdIc(0.28, 0.54, 0.09, 4, '103', '');
  arr.rotation.y = Math.PI; arr.position.set(-0.02, -0.16, -0.10); pcb.add(arr);

  const bCapMid = makeSmdPart('cap', 2.0);
  bCapMid.rotation.z = Math.PI / 2; bCapMid.position.set(0.36, -0.10, -0.11); pcb.add(bCapMid);
  const regRight = makeSmdIc(0.42, 0.24, 0.10, 3, '662K', '');
  regRight.rotation.y = Math.PI; regRight.position.set(0.84, -0.06, -0.11); pcb.add(regRight);
  const bCapBot = makeSmdPart('cap', 1.35);
  bCapBot.position.set(0.68, -0.52, -0.095); pcb.add(bCapBot);

  // Subtle translucent cyan IR sensing cone projecting forward from optical window
  const coneMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.1, 28, 1, true), coneMat);
  cone.rotation.x = -Math.PI / 2;
  cone.position.set(0, 0.56, 1.32);
  pcb.add(cone);

  // --- Stylized Hovering 3D Hand performing live gestures inside the cone! ---
  const hand = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfbd3b5, roughness: 0.48, metalness: 0.05 });
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.66, 0.16), skinMat);
  palm.castShadow = true; hand.add(palm);
  [[-0.22, 0.52, 0.42], [-0.07, 0.58, 0.50], [0.08, 0.56, 0.46], [0.23, 0.48, 0.36]].forEach(([fx, fy, fl]) => {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, fl * 0.6, 6, 12), skinMat);
    f.position.set(fx, fy, 0); hand.add(f);
  });
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.28, 6, 12), skinMat);
  thumb.position.set(-0.4, 0.06, 0.02); thumb.rotation.z = 0.68; hand.add(thumb);
  hand.position.set(0, 0.45, 2.15);
  pcb.add(hand);

  g.position.set(0, 0.08, -0.3);
  scene.add(g);

  let gesture = 'right';
  let animT = 0;
  return {
    setGesture(name) {
      gesture = name || 'right';
      animT = 0;
      coneMat.color.setHex(0xf472b6);
      setTimeout(() => coneMat.color.setHex(0x38bdf8), 320);
    },
    tick(t, dt, reduced) {
      animT += dt;
      const p = reduced ? 0.5 : (animT * 1.15) % 1;
      const sweep = Math.sin(p * Math.PI * 2);
      hand.position.set(0, 0.45, 2.15);
      hand.rotation.set(0, 0, 0);

      if (gesture === 'right') hand.position.x = -0.95 + p * 1.9;
      else if (gesture === 'left') hand.position.x = 0.95 - p * 1.9;
      else if (gesture === 'up') hand.position.y = -0.35 + p * 1.6;
      else if (gesture === 'down') hand.position.y = 1.25 - p * 1.6;
      else if (gesture === 'forward') hand.position.z = 2.85 - p * 1.45;
      else if (gesture === 'back') hand.position.z = 1.4 + p * 1.45;
      else if (gesture === 'cw') { hand.position.x = Math.cos(p * Math.PI * 2) * 0.55; hand.position.y = 0.45 - Math.sin(p * Math.PI * 2) * 0.55; hand.rotation.z = -p * Math.PI * 2; }
      else if (gesture === 'ccw') { hand.position.x = Math.cos(p * Math.PI * 2) * 0.55; hand.position.y = 0.45 + Math.sin(p * Math.PI * 2) * 0.55; hand.rotation.z = p * Math.PI * 2; }
      else if (gesture === 'wave') { hand.position.x = sweep * 0.85; hand.rotation.z = -sweep * 0.35; }

      if (!reduced) g.rotation.y = Math.sin(t * 0.38) * 0.22;
    },
  };
}

/** 15. TCS3200 (GY-31) Color Sensor — exact 1:1 recreation matching blue square PCB & 4-LED shroud */
export function buildTcs3200(scene, hotspots) {
  const g = new THREE.Group();

  const frontPair = makePcbPair('#0b63a8', '', '', {
    w: 640, h: 640,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.18)',
    extraDraw: (ctx, w, h) => {
      // White vertical pin outline boxes on left & right edges
      ctx.strokeStyle = 'rgba(248,250,252,0.88)';
      ctx.lineWidth = 4;
      ctx.strokeRect(w * 0.14, h * 0.24, w * 0.08, h * 0.52);
      ctx.strokeRect(w * 0.78, h * 0.24, w * 0.08, h * 0.52);

      // Exact left-side pin labels: GND, OUT, S2, S3, VCC
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 26px "JetBrains Mono", monospace';
      ['GND', 'OUT', 'S2', 'S3', 'VCC'].forEach((lbl, i) => {
        const y = h * (0.29 + i * 0.105);
        ctx.save(); ctx.translate(w * 0.085, y); ctx.rotate(-Math.PI / 2); ctx.fillText(lbl, 0, 0); ctx.restore();
      });
      // Exact right-side pin labels: GND, LED, S0, S1, VCC
      ['GND', 'LED', 'S0', 'S1', 'VCC'].forEach((lbl, i) => {
        const y = h * (0.29 + i * 0.105);
        ctx.save(); ctx.translate(w * 0.915, y); ctx.rotate(Math.PI / 2); ctx.fillText(lbl, 0, 0); ctx.restore();
      });
    },
  });

  const backPair = makePcbPair('#094e87', 'TCS3200', 'GY-31 · RGB', {
    w: 640, h: 640,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.16)',
  });

  // Square cobalt-blue FR4 PCB (2.32 x 2.32)
  const pcb = makePcbBoard(2.32, 2.32, 0.13, frontPair, backPair);
  g.add(pcb);

  // 4 corner silver-ringed M3 mounting holes
  const ringMat = tinMat();
  [[-0.88, 0.88], [0.88, 0.88], [-0.88, -0.88], [0.88, -0.88]].forEach(([mx, my]) => {
    const pad = new THREE.Mesh(new THREE.RingGeometry(0.145, 0.22, 28), ringMat);
    pad.material.side = THREE.DoubleSide;
    pad.position.set(mx, my, 0.072); pcb.add(pad);
    const padB = pad.clone(); padB.position.z = -0.072; pcb.add(padB);
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.148, 24), new THREE.MeshBasicMaterial({ color: 0x05080f }));
    bore.rotation.x = Math.PI / 2; bore.position.set(mx, my, 0); pcb.add(bore);
  });

  // Left & Right 5-pin solder pad rows + clickable hotspots on left bank (GND, OUT, S2, S3, VCC)
  for (let i = 0; i < 5; i++) {
    const py = 0.48 - i * 0.24;
    [-0.74, 0.74].forEach((px) => {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.15, 14), ringMat);
      sp.rotation.x = Math.PI / 2; sp.position.set(px, py, 0); pcb.add(sp);
    });
    const pObj = SENSORS.tcs3200.pins[i];
    if (pObj) hotspots.push(addPinHotspot(pcb, [-1.06, py, 0.08], pObj, pObj.col));
  }

  // Tiny top & bottom SMD resistor pairs flanking LEDs
  [[-0.16, 0.94], [0.16, 0.94], [-0.16, -0.94], [0.16, -0.94]].forEach(([rx, ry]) => {
    const r = makeSmdPart('res', 1.15);
    r.position.set(rx, ry, 0.092);
    pcb.add(r);
  });

  // --- CENTER: Iconic matte-black circular optical shroud + white inner ring + TCS3200 chip ---
  const shroudMat = new THREE.MeshStandardMaterial({ color: 0x26262a, roughness: 0.62, metalness: 0.08 });
  // Base square block + top & bottom screw-ear tabs
  const sBase = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.06, 0.18), shroudMat);
  sBase.position.set(0, 0, 0.14); pcb.add(sBase);
  [-0.68, 0.68].forEach((ey) => {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 22), shroudMat);
    ear.rotation.x = Math.PI / 2; ear.position.set(0, ey, 0.14); pcb.add(ear);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 16), new THREE.MeshBasicMaterial({ color: 0x05080f }));
    hole.rotation.x = Math.PI / 2; hole.position.set(0, ey, 0.14); pcb.add(hole);
  });

  // White inner reflective ring cavity floor
  const innerWhite = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 32),
    new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.35 })
  );
  innerWhite.position.set(0, 0, 0.236); pcb.add(innerWhite);

  // Outer thick circular black lens baffle wall
  const bafflePts = [
    new THREE.Vector2(0.40, 0.0), new THREE.Vector2(0.54, 0.0),
    new THREE.Vector2(0.54, 0.36), new THREE.Vector2(0.44, 0.36),
    new THREE.Vector2(0.40, 0.24), new THREE.Vector2(0.40, 0.0),
  ];
  const baffle = new THREE.Mesh(new THREE.LatheGeometry(bafflePts, 40), shroudMat);
  baffle.rotation.x = Math.PI / 2;
  baffle.position.set(0, 0, 0.16);
  baffle.castShadow = true;
  pcb.add(baffle);

  // Tiny authentic TCS3200 clear-epoxy chip inside cavity with 8 silver legs & RGB photodiode die!
  const dieTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, 0, w, h);
    const cols = ['#ef4444', '#22c55e', '#3b82f6', '#f8fafc'];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = cols[(r + c) % 4];
        ctx.fillRect(22 + c * 22, 22 + r * 22, 18, 18);
      }
    }
  });
  const chip = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.28, 0.06),
    new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.14, clearcoat: 1, map: dieTex })
  );
  chip.position.set(0, 0, 0.265);
  pcb.add(chip);
  for (let i = 0; i < 4; i++) {
    const lx = -0.11 + i * 0.073;
    [-0.17, 0.17].forEach((ly) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.07, 0.025), ringMat);
      leg.position.set(lx, ly, 0.25); pcb.add(leg);
    });
  }

  // --- 4 Crystal-Clear 5mm White Illumination LEDs framing the optical shroud! ---
  const ledShellMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.52,
    roughness: 0.06,
    clearcoat: 1.0,
  });
  const ledCoreMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  [[-0.46, 0.64], [0.46, 0.64], [-0.46, -0.64], [0.46, -0.64]].forEach(([lx, ly]) => {
    const lg = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.34, 22), ledShellMat);
    body.rotation.x = Math.PI / 2; body.position.z = 0.24; lg.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), ledShellMat);
    dome.rotation.x = Math.PI / 2; dome.position.z = 0.41; lg.add(dome);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), ledCoreMat);
    core.position.z = 0.28; lg.add(core);
    lg.position.set(lx, ly, 0.07);
    pcb.add(lg);
  });

  // --- Interactive 3D Target Color Swatch Card floating in front of the 4 LEDs! ---
  const swatchMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.42, metalness: 0.05 });
  const swatch = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.35, 0.12), swatchMat);
  swatch.position.set(0, 0, 2.05);
  swatch.castShadow = true;
  g.add(swatch);

  // Subtle colored bounce glow light inside the shroud cavity matching target swatch!
  const bounceLight = new THREE.PointLight(0xef4444, 6, 4.5);
  bounceLight.position.set(0, 0, 1.15);
  g.add(bounceLight);

  g.position.set(0, 0.08, -0.45);
  scene.add(g);

  return {
    setColor(hex) {
      swatchMat.color.set(hex);
      bounceLight.color.set(hex);
    },
    tick(t, _dt, reduced) {
      if (!reduced) g.rotation.y = Math.sin(t * 0.36) * 0.28;
    },
  };
}

/** 17. FC-01 / YG1006 IR Flame Sensor (3-pin) — exact 1:1 recreation + flickering 3D flame */
export function buildFlame(scene, hotspots) {
  const g = new THREE.Group();

  const topPair = makePcbPair('#0c63a8', '', '', {
    w: 512, h: 1024,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.18)',
    extraDraw: (ctx, w, h) => {
      // Corner + / - symbols & white lead pad outline at front (top of canvas)
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 44px "JetBrains Mono", monospace';
      ctx.fillText('+', w * 0.16, h * 0.08);
      ctx.fillText('-', w * 0.84, h * 0.08);
      ctx.strokeStyle = 'rgba(248,250,252,0.9)';
      ctx.lineWidth = 6;
      ctx.strokeRect(w * 0.28, h * 0.03, w * 0.44, h * 0.10);

      // Subtle silkscreen boxes for 4 passives row
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 4;
      [0.18, 0.39, 0.61, 0.82].forEach((rx) => ctx.strokeRect(w * rx - 28, h * 0.22, 56, 94));

      // "FC-01" board silkscreen in center
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ctx.fillText('FC-01', w * 0.50, h * 0.58);

      // Side indicator labels & rear pin labels (VCC, GND, DO)
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.save(); ctx.translate(w * 0.09, h * 0.72); ctx.rotate(-Math.PI / 2); ctx.fillText('PWR', 0, 0); ctx.restore();
      ctx.save(); ctx.translate(w * 0.91, h * 0.72); ctx.rotate(Math.PI / 2); ctx.fillText('DO', 0, 0); ctx.restore();

      ctx.font = '800 42px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fef9c3';
      ctx.fillText('VCC', w * 0.24, h * 0.89);
      ctx.fillText('GND', w * 0.50, h * 0.89);
      ctx.fillText('DO', w * 0.76, h * 0.89);
    },
  });

  const backPair = makePcbPair('#094d85', 'YG1006', '760–1100 nm', {
    w: 512, h: 1024,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.16)',
  });

  // Elongated cobalt-blue FR4 PCB lying flat on workbench (width=1.48, length=3.02)
  const pcb = makePcbBoard(1.48, 3.02, 0.135, topPair, backPair);
  pcb.rotation.x = -Math.PI / 2;
  g.add(pcb);

  g.rotation.x = 0.22;
  g.rotation.y = -0.35;

  // Front edge: Single glossy jet-black 5mm YG1006 IR flame photodiode on bent silver leads!
  const leadMat = tinMat();
  [-0.10, 0.10].forEach((lx) => {
    const legV = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.22, 10), leadMat);
    legV.rotation.x = Math.PI / 2; legV.position.set(lx, 1.34, 0.16); pcb.add(legV);
    const legH = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.42, 10), leadMat);
    legH.position.set(lx, 1.56, 0.25); pcb.add(legH);
  });

  const diodeGrp = new THREE.Group();
  const blackMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d12,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    metalness: 0.18,
  });
  const dBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.56, 28), blackMat);
  dBody.position.y = 0.28; diodeGrp.add(dBody);
  const dDome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), blackMat);
  dDome.position.y = 0.56; diodeGrp.add(dDome);
  const dFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.278, 0.278, 0.085, 28), blackMat);
  dFlange.position.y = 0.02; diodeGrp.add(dFlange);
  diodeGrp.position.set(0, 1.72, 0.25);
  pcb.add(diodeGrp);

  // Passive row: 2 tan MLCC ceramic caps (left) + 2 black '103' resistors (right)
  [-0.46, -0.15, 0.16, 0.46].forEach((rx, i) => {
    const smd = makeSmdPart(i < 2 ? 'cap' : 'res', 1.42);
    smd.rotation.z = Math.PI / 2;
    smd.position.set(rx, 0.68, 0.102);
    pcb.add(smd);
  });

  // Middle row: blue cross-slot trimmer pot (LEFT) + SOIC-8 LM393 (RIGHT) — exact photo match!
  const pot = makeBlueCrossTrimpot(0.96);
  pot.position.set(-0.34, 0.04, 0.16);
  pcb.add(pot);
  const ic = makeSmdIc(0.54, 0.36, 0.11, 4, 'LM393', 'TI');
  ic.position.set(0.34, 0.08, 0.12);
  pcb.add(ic);

  // Lower central 3mm mounting hole flanked by PWR LED (red, left) & DO LED (green, right)
  addMountingHole(pcb, 0.0, -0.82, 0.07, 0.18, 0.115);
  const rL = makeSmdPart('res', 1.25); rL.position.set(-0.34, -0.44, 0.098); pcb.add(rL);
  const rR = makeSmdPart('res', 1.25); rR.position.set(0.34, -0.44, 0.098); pcb.add(rR);

  const pwrLed = makeSmdLed(0xef4444, true);
  pwrLed.group.rotation.z = Math.PI / 2; pwrLed.group.scale.setScalar(1.3);
  pwrLed.group.position.set(-0.38, -0.78, 0.095); pcb.add(pwrLed.group);
  const doLed = makeSmdLed(0x22c55e, true);
  doLed.group.rotation.z = Math.PI / 2; doLed.group.scale.setScalar(1.3);
  doLed.group.position.set(0.38, -0.78, 0.095); pcb.add(doLed.group);

  // Rear 3-pin black header + straight silver pins (VCC, GND, DO)
  const hdr = makePinHeader(3, 0.34, 0.66, 'tin');
  hdr.position.set(0, -1.58, 0.05);
  pcb.add(hdr);
  SENSORS.flame.pins.forEach((p, i) => {
    const px = -0.34 + i * 0.34;
    hotspots.push(addPinHotspot(pcb, [px, -2.2, 0.05], p, p.col));
  });

  // --- Movable Live Flickering 3D Candle & Flame in front of the YG1006 photodiode! ---
  const candle = new THREE.Group();
  const wax = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.19, 0.72, 20),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 })
  );
  wax.rotation.x = Math.PI / 2; wax.position.set(0, 0, -0.36); candle.add(wax);
  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.20, 0.62, 18),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.88 })
  );
  outerFlame.rotation.x = Math.PI / 2; outerFlame.position.set(0, 0, 0.30); candle.add(outerFlame);
  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.38, 16),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  innerFlame.rotation.x = Math.PI / 2; innerFlame.position.set(0, 0, 0.22); candle.add(innerFlame);
  const fLight = new THREE.PointLight(0xfb923c, 16, 6.5, 1.4);
  fLight.position.set(0, 0, 0.35); candle.add(fLight);

  candle.position.set(0, 3.15, 0.25);
  pcb.add(candle);

  g.position.set(0, 0.0, 0.18);
  scene.add(g);

  return {
    setDistance(cm) {
      candle.position.y = 2.65 + (cm / 100) * 1.85;
      const fire = cm <= 45;
      doLed.mat.color.setHex(fire ? 0x22c55e : 0x475569);
      doLed.mat.emissive.setHex(fire ? 0x22c55e : 0x000000);
      doLed.mat.emissiveIntensity = fire ? 2.0 : 0;
    },
    tick(t, _dt, reduced) {
      if (!reduced) {
        const flick = 0.9 + Math.sin(t * 17) * 0.1 + Math.sin(t * 29) * 0.06;
        outerFlame.scale.set(1, flick * 1.08, 1);
        innerFlame.scale.set(1, flick, 1);
        fLight.intensity = 14 + Math.sin(t * 21) * 4;
        g.rotation.y = -0.35 + Math.sin(t * 0.42) * 0.22;
      }
    },
  };
}

/** 25. Red TTP223 Capacitive Touch Sensor — exact 1:1 front TOUCH ring & populated back (A/B jumpers, TTP223) */
export function buildTouch(scene, hotspots) {
  const g = new THREE.Group();

  const frontPair = makePcbPair('#dc2626', '', '', {
    w: 512, h: 640,
    edgeBorder: false,
    traceHex: 'rgba(254,202,202,0.14)',
    extraDraw: (ctx, w, h) => {
      // Pin labels directly BELOW each through-hole on the FRONT side (GND, I/O, VCC)
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 34px "JetBrains Mono", monospace';
      ctx.fillText('GND', w * 0.255, h * 0.212);
      ctx.fillText('I/O', w * 0.500, h * 0.212);
      ctx.fillText('VCC', w * 0.745, h * 0.212);

      // Subtle square internal copper capacitive sense pad glow beneath solder mask
      ctx.fillStyle = '#c81e1e';
      ctx.fillRect(w * 0.08, h * 0.27, w * 0.84, h * 0.66);
      // Iconic bold white circular TOUCH ring!
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.60, w * 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 58px "JetBrains Mono", monospace';
      ctx.save();
      ctx.translate(w * 0.5, h * 0.60);
      ctx.rotate(-Math.PI / 4);
      ctx.fillText('TOUCH', 0, 0);
      ctx.restore();
    },
  });

  const backPair = makePcbPair('#b91c1c', '', '', {
    w: 512, h: 640,
    edgeBorder: false,
    traceHex: 'rgba(254,202,202,0.22)',
    extraDraw: (ctx, w, h) => {
      // Keep only A & B jumper labels cleanly above their twin pad pairs (pin labels live on front!)
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 44px "JetBrains Mono", monospace';
      ctx.fillText('A', w * 0.50, h * 0.315);
      ctx.fillText('B', w * 0.50, h * 0.465);
    },
  });

  // Compact glossy crimson-red FR4 PCB (1.88 x 2.38)
  const pcb = makePcbBoard(1.88, 2.38, 0.125, frontPair, backPair);
  g.add(pcb);

  // Top edge: 3 silver HASL through-hole pads (GND, I/O, VCC — square pad on VCC!)
  const ringMat = tinMat();
  const pinData = [
    { x: -0.46, p: SENSORS.touch.pins[0], sq: false }, // GND
    { x: 0.0,   p: SENSORS.touch.pins[1], sq: false }, // I/O
    { x: 0.46,  p: SENSORS.touch.pins[2], sq: true },  // VCC
  ];
  pinData.forEach(({ x, p, sq }) => {
    if (sq) {
      const sqPad = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.14), ringMat);
      sqPad.position.set(x, 0.96, 0); pcb.add(sqPad);
    } else {
      const pad = new THREE.Mesh(new THREE.RingGeometry(0.095, 0.155, 22), ringMat);
      pad.material.side = THREE.DoubleSide;
      pad.position.set(x, 0.96, 0.068); pcb.add(pad);
      const padB = pad.clone(); padB.position.z = -0.068; pcb.add(padB);
    }
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.15, 18), new THREE.MeshBasicMaterial({ color: 0x05080f }));
    bore.rotation.x = Math.PI / 2; bore.position.set(x, 0.96, 0); pcb.add(bore);
    if (p) hotspots.push(addPinHotspot(pcb, [x, 1.24, 0.08], p, p.col));
  });

  // --- POPULATED BACK SIDE (matches upper-right inset of user's photo, zero overlap with A/B jumpers!) ---
  const ttp = makeSmdIc(0.42, 0.30, 0.10, 3, 'T223', '');
  ttp.rotation.y = Math.PI; ttp.position.set(-0.50, -0.32, -0.105); pcb.add(ttp);

  const bCap = makeSmdPart('cap', 1.45);
  bCap.position.set(-0.46, 0.56, -0.095); pcb.add(bCap);

  const r121 = makeSmdPart('res', 1.45);
  r121.position.set(0.36, -0.34, -0.095); pcb.add(r121);

  // Glowing SMD status LED on back side + faint red/green light ring on front rim!
  const led = makeSmdLed(0x4ade80, false);
  led.group.rotation.y = Math.PI;
  led.group.scale.setScalar(1.3);
  led.group.position.set(0.18, -0.78, -0.09); pcb.add(led.group);

  // A / B solder jumper twin pad pairs
  [0.24, -0.08].forEach((jy) => {
    [-0.08, 0.08].forEach((jx) => {
      const jp = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, 0.03), ringMat);
      jp.position.set(jx, jy, -0.072); pcb.add(jp);
    });
  });

  // --- Front Capacitive Field Ripple Ring + Sculpted Hovering Touch Finger! ---
  const ripMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.54, 0.64, 40), ripMat);
  ripple.position.set(0, -0.24, 0.085);
  pcb.add(ripple);

  const finger = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfbd3b5, roughness: 0.44 });
  const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.72, 10, 18), skinMat);
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 0.36;
  tip.castShadow = true;
  finger.add(tip);
  const nail = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xfde2e4, roughness: 0.25 })
  );
  nail.scale.set(0.85, 0.35, 1.15);
  nail.position.set(0, 0.13, 0.08);
  finger.add(nail);
  finger.position.set(0, -0.24, 1.25);
  pcb.add(finger);

  g.position.set(0, 0.0, -0.1);
  scene.add(g);

  let touching = false;
  let active = false;
  let ripT = 0;
  return {
    setTouch(isTouching, isActive) {
      touching = isTouching;
      active = isActive;
      if (isActive) ripT = 0;
      led.mat.color.setHex(isActive ? 0x4ade80 : 0x475569);
      led.mat.emissive.setHex(isActive ? 0x22c55e : 0x000000);
      led.mat.emissiveIntensity = isActive ? 2.1 : 0;
    },
    tick(t, dt, reduced) {
      const targetZ = touching ? 0.28 : 1.18;
      finger.position.z = THREE.MathUtils.lerp(finger.position.z, targetZ, 0.18);
      if (active) {
        ripT += dt;
        const p = reduced ? 0.5 : (ripT * 1.35) % 1;
        ripple.scale.setScalar(0.85 + p * 0.72);
        ripMat.opacity = Math.sin(p * Math.PI) * 0.78;
      } else {
        ripMat.opacity = 0;
      }
      if (!reduced) g.rotation.y = Math.sin(t * 0.32) * 0.26;
    },
  };
}

/** 26. SW-520D / LM393 Digital Tilt Sensor Module — royal-blue PCB, machined brass ball-switch & cutaway rolling balls */
export function buildTilt(scene, hotspots) {
  const g = new THREE.Group();
  const pivot = new THREE.Group();
  g.add(pivot);

  // --- Royal-Blue PCB matching user's MakerHub photo (front & back inset!) ---
  const frontPair = makePcbPair('#0d5299', '', '', {
    w: 768, h: 356,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.2)',
    extraDraw: (ctx, w, h) => {
      // SW-520D white rectangular silkscreen footprint box + bold "L" mark
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 5;
      ctx.strokeRect(18, 96, 56, 152);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('L', 46, 286);

      // PWR-LED+ (top-right) & DO-LED+ (bottom-right)
      ctx.font = '800 22px "JetBrains Mono", monospace';
      ctx.fillText('PWR-LED+', w * 0.72, h * 0.13);
      ctx.fillText('DO-LED+', w * 0.72, h * 0.88);

      // Vertical right-edge pinout labels matching photo top->bottom: VCC, GND, DO
      ctx.save();
      ctx.translate(w * 0.915, h * 0.50);
      ctx.rotate(-Math.PI / 2);
      ctx.font = '800 28px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fef9c3';
      ctx.fillText('DO  GND  VCC', 0, 0);
      ctx.restore();

      // Tiny SMD silkscreen outlines
      ctx.strokeStyle = 'rgba(248,250,252,0.55)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(126, 70, 52, 26);
      ctx.strokeRect(126, 118, 52, 26);
      ctx.strokeRect(126, 196, 52, 26);
      ctx.strokeRect(126, 244, 52, 26);
    },
  });

  const backPair = makePcbPair('#0b4682', '', '', {
    w: 768, h: 356,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.14)',
    extraDraw: (ctx, w, h) => {
      // Iconic diagonal copper trace under blue solder mask seen in inset photo!
      ctx.strokeStyle = 'rgba(147,197,253,0.34)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w * 0.12, h * 0.78);
      ctx.lineTo(w * 0.25, h * 0.30);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(248,250,252,0.18)';
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 20, w - 40, h - 40);
    },
  });

  const pcb = makePcbBoard(2.86, 1.34, 0.115, frontPair, backPair);
  pivot.add(pcb);

  // Subtle chamfered corner/edge highlight strip to emphasize beveled PCB thickness
  const silverPadMat = tinMat();
  // Mounting & test holes: 2 small left-edge vias + 1 large center-right M3 hole
  addMountingHole(pivot, -1.24, 0.46, 0.06, 0.088, 0.044);
  addMountingHole(pivot, -1.24, -0.46, 0.06, 0.088, 0.044);
  addMountingHole(pivot, 0.62, 0.0, 0.06, 0.165, 0.105);

  // Two left SW-520D through-hole solder pads (upper square, lower round) + silver back fillets
  const sqPad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.145), silverPadMat);
  sqPad.position.set(-1.18, 0.14, 0);
  const rdPad = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.145, 20), silverPadMat);
  rdPad.rotation.x = Math.PI / 2; rdPad.position.set(-1.18, -0.14, 0);
  pivot.add(sqPad, rdPad);

  // --- Iconic Machined Brushed-Brass SW-520D Cylindrical Ball Switch (LatheGeometry with beveled cap!) ---
  const brassTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const gr = ctx.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#a17a26'); gr.addColorStop(0.28, '#f0ce6e');
    gr.addColorStop(0.55, '#c99b32'); gr.addColorStop(0.82, '#f5db86'); gr.addColorStop(1, '#8c681c');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) {
      const y = Math.random() * h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(60,40,0,0.06)';
      ctx.fillRect(0, y, w, 1.5);
    }
  });
  const brassBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const v = 105 + Math.floor(Math.random() * 48);
      ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(0, Math.random() * h, w, 1.5);
    }
  }, { linear: true });

  const brassTubeMat = new THREE.MeshStandardMaterial({
    map: brassTex, bumpMap: brassBump, bumpScale: 0.008,
    metalness: 0.94, roughness: 0.20, transparent: true, opacity: 1.0,
  });

  // Lathe profile for smooth beveled closed cap + subtle shoulder crimp at base
  const tubePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.23, 0.03),
    new THREE.Vector2(0.235, 0.08),
    new THREE.Vector2(0.235, 0.94),
    new THREE.Vector2(0.228, 1.00),
    new THREE.Vector2(0.195, 1.045),
    new THREE.Vector2(0.13, 1.06),
    new THREE.Vector2(0.0, 1.06),
  ];
  const tubeGeo = new THREE.LatheGeometry(tubePts, 40);
  tubeGeo.rotateZ(Math.PI / 2); // opens along -X (cap points to -X!)
  const tubeMesh = new THREE.Mesh(tubeGeo, brassTubeMat);
  tubeMesh.position.set(-1.38, 0.0, 0.02);
  tubeMesh.castShadow = true;
  pivot.add(tubeMesh);

  // Two rigid bent silver leads joining brass tube end into the square/round PCB pads
  [-0.14, 0.14].forEach((ly) => {
    const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 12), silverPadMat);
    lead.rotation.z = Math.PI / 2;
    lead.position.set(-1.28, ly, 0.02);
    pivot.add(lead);
  });

  // Internal Cutaway Components: gold contact rods + TWO rolling chrome steel ball bearings!
  const ballMat = makeBrushedMat('#f8fafc', 0.10, 0.98);
  const ball1 = new THREE.Mesh(new THREE.SphereGeometry(0.142, 24, 20), ballMat);
  const ball2 = new THREE.Mesh(new THREE.SphereGeometry(0.142, 24, 20), ballMat);
  ball1.position.set(-1.90, 0, 0.02);
  ball2.position.set(-1.62, 0, 0.02);
  pivot.add(ball1, ball2);

  const pinInMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.92, roughness: 0.18 });
  [-0.08, 0.08].forEach((py) => {
    const pIn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 10), pinInMat);
    pIn.rotation.z = Math.PI / 2;
    pIn.position.set(-1.54, py, 0.02);
    pivot.add(pIn);
  });

  // --- Front SMD Components matching exact photo positions! ---
  // Left-middle column: 2 tan MLCC caps (top) + 2 black 103 resistors (bottom)
  [0.36, 0.16].forEach((cy) => {
    const c = makeSmdPart('cap', 1.35);
    c.position.set(-0.78, cy, 0.082); pivot.add(c);
  });
  [-0.14, -0.34].forEach((ry) => {
    const r = makeSmdPart('res', 1.35);
    r.position.set(-0.78, ry, 0.082); pivot.add(r);
  });

  // Center top: Royal-blue 3302 single-turn cross-slot trimpot (P103)
  const pot = makeBlueCrossTrimpot(0.84);
  pot.position.set(-0.08, 0.25, 0.14);
  pivot.add(pot);

  // Center bottom: Black LM393 SOIC-8 comparator IC with gull-wing pins
  const ic = makeSmdIc(0.46, 0.34, 0.10, 4, 'LM393', '');
  ic.position.set(-0.08, -0.28, 0.11);
  pivot.add(ic);

  // Right-middle: 2x 102 resistors + PWR-LED (green, always on) + DO-LED (amber/red when tilted)
  const rPwr = makeSmdPart('res', 1.25); rPwr.rotation.z = Math.PI / 2; rPwr.position.set(0.36, 0.34, 0.082); pivot.add(rPwr);
  const rDo = makeSmdPart('res', 1.25); rDo.rotation.z = Math.PI / 2; rDo.position.set(0.36, -0.34, 0.082); pivot.add(rDo);

  const pwrLed = makeSmdLed(0x22c55e, true);
  pwrLed.group.position.set(0.62, 0.34, 0.08); pivot.add(pwrLed.group);
  const doLed = makeSmdLed(0x38bdf8, false);
  doLed.group.position.set(0.62, -0.34, 0.08); pivot.add(doLed.group);

  // --- Right-Edge Black 3-Pin Right-Angle Header + Chrome Pins (VCC, GND, DO) ---
  const hdrBlk = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.82, 0.20),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 })
  );
  hdrBlk.position.set(1.42, 0.0, 0.10);
  pivot.add(hdrBlk);

  const pinRows = [
    { y: 0.26, pin: SENSORS.tilt.pins[0] },   // VCC (top)
    { y: 0.00, pin: SENSORS.tilt.pins[1] },   // GND (mid)
    { y: -0.26, pin: SENSORS.tilt.pins[2] },  // DO  (bot)
  ];
  pinRows.forEach(({ y, pin }) => {
    // Horizontal blade exiting right side
    const hPin = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.052, 0.052), silverPadMat);
    hPin.position.set(1.66, y, 0.14);
    // Vertical leg into PCB pad + solder fillet
    const vPin = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.052, 0.22), silverPadMat);
    vPin.position.set(1.30, y, 0.04);
    const fillet = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.08, 12), silverPadMat);
    fillet.rotation.x = -Math.PI / 2; fillet.position.set(1.30, y, -0.095);
    pivot.add(hPin, vPin, fillet);
    if (pin) hotspots.push(addPinHotspot(pivot, [1.96, y, 0.14], pin, pin.col));
  });

  // Ground reference dashed horizon indicator behind the tilting board
  const refLine = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.014, 0.014),
    new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 })
  );
  refLine.position.set(-0.2, 0, -0.45);
  g.add(refLine);

  g.position.set(0.25, 0.05, 0.0);
  scene.add(g);

  let targetDeg = 0;
  let currentDeg = 0;
  let ballPos = -1.92;
  let cutaway = false;
  let tilted = false;
  return {
    setTilt(deg) {
      targetDeg = deg;
      tilted = deg >= 15; // balls roll onto the contact pins when tilted toward +X/+up!
      doLed.mat.color.setHex(tilted ? 0x38bdf8 : 0x475569);
      doLed.mat.emissive.setHex(tilted ? 0x0ea5e9 : 0x000000);
      doLed.mat.emissiveIntensity = tilted ? 2.1 : 0;
    },
    setCutaway(on) { cutaway = on; },
    tick(t, _dt, reduced) {
      currentDeg = THREE.MathUtils.lerp(currentDeg, targetDeg, reduced ? 1 : 0.12);
      // Positive tilt raises the brass cap (-X side) so gravity rolls the two balls down into the pins (-1.54)!
      pivot.rotation.z = -THREE.MathUtils.degToRad(currentDeg);

      const goalBall = tilted ? -1.56 : -1.96;
      ballPos = THREE.MathUtils.lerp(ballPos, goalBall, reduced ? 1 : 0.14);
      ball1.position.x = ballPos;
      ball2.position.x = ballPos - 0.28;

      brassTubeMat.opacity = THREE.MathUtils.lerp(brassTubeMat.opacity, cutaway ? 0.26 : 1.0, 0.12);
      brassTubeMat.depthWrite = !cutaway;
      if (!reduced) g.rotation.y = Math.sin(t * 0.26) * 0.16;
    },
  };
}
