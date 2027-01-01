import * as THREE from 'three';
import {
  makePcbPair,
  makeTransducerMeshPair,
  makeSoilPair,
  makeCanvasTex,
  addPinHotspot,
} from '../textures.js';
import {
  goldMat,
  tinMat,
  copperMat,
  darkEpoxyMat,
  makeBrushedMat,
  makePcbBoard,
  addMountingHole,
  makeSmdIc,
  makeSmdPart,
  makeSmdLed,
  makeBlueTrimpot3296,
  makeBlueCrossTrimpot,
  makeCrystalHc49,
  makePinHeader,
} from '../parts.js';
import { SENSORS } from '../../data/sensors.data.js';

/** 1. HC-SR04 Ultrasonic Sensor — 45×20mm PCB, brushed aluminum 40kHz cans, populated rear side */
export function buildHcsr04(scene, hotspots) {
  const g = new THREE.Group();

  const frontPair = makePcbPair('#1e4ed8', 'HC-SR04', '', {
    pinLabels: [
      { t: 'VCC', x: 0.35, y: 0.90 },
      { t: 'TRIG', x: 0.45, y: 0.90 },
      { t: 'ECHO', x: 0.55, y: 0.90 },
      { t: 'GND', x: 0.65, y: 0.90 },
    ],
    extraDraw: (ctx, w, h) => {
      ctx.fillStyle = '#fef9c3';
      ctx.font = '800 42px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('T', w * 0.14, h * 0.87);
      ctx.fillText('R', w * 0.86, h * 0.87);
      // White circle silkscreens around transducers
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(w * 0.21, h * 0.48, 126, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(w * 0.79, h * 0.48, 126, 0, Math.PI * 2); ctx.stroke();
    },
  });
  const backPair = makePcbPair('#1b45be', '', '', {
    extraDraw: (ctx, w, h) => {
      ctx.fillStyle = 'rgba(248,250,252,0.85)';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Y1 4.000MHz', w * 0.5, h * 0.2);
      ctx.fillText('U1', w * 0.27, h * 0.74);
      ctx.fillText('U2', w * 0.50, h * 0.74);
      ctx.fillText('U3', w * 0.73, h * 0.74);
    },
  });

  const pcb = makePcbBoard(3.38, 1.5, 0.14, frontPair, backPair);
  g.add(pcb);

  // Corner mounting holes (M1.5 ENIG pads)
  [[-1.48, 0.58], [1.48, 0.58], [-1.48, -0.58], [1.48, -0.58]].forEach(([mx, my]) =>
    addMountingHole(g, mx, my, 0.072, 0.12, 0.07)
  );

  // Two hyper-realistic 40 kHz brushed aluminum piezo transducer cans
  const brushed = makeBrushedMat('#dfe6ef', 0.2, 0.96);
  const meshPair = makeTransducerMeshPair();
  const meshMat = new THREE.MeshStandardMaterial({
    map: meshPair.map,
    bumpMap: meshPair.bumpMap,
    bumpScale: 0.035,
    roughness: 0.55,
    metalness: 0.35,
  });

  [-0.96, 0.96].forEach((tx) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.84, 48), brushed);
    body.rotation.x = Math.PI / 2;
    body.position.set(tx, 0.05, 0.49);
    body.castShadow = true;
    g.add(body);

    // Machined chamfered aluminum front bezel lip
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.535, 0.048, 16, 48), brushed);
    lip.position.set(tx, 0.05, 0.90);
    g.add(lip);

    // Recessed acoustic perforated mesh grille
    const grille = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.05, 40), meshMat);
    grille.rotation.x = Math.PI / 2;
    grille.position.set(tx, 0.05, 0.875);
    g.add(grille);

    // Subtle dark collar ring where can meets PCB
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.585, 0.018, 10, 40), darkEpoxyMat());
    ring.position.set(tx, 0.05, 0.09);
    g.add(ring);
  });

  // Front HC-49S 4.000 MHz crystal oscillator seated cleanly between the cans
  const xtal = makeCrystalHc49();
  xtal.position.set(0, -0.34, 0.07);
  g.add(xtal);

  // Rear side fully populated (shows real electronics when students orbit 360°!)
  const ic1 = makeSmdIc(0.58, 0.34, 0.1, 7, 'LM324', 'OP-AMP');
  ic1.rotation.y = Math.PI; ic1.position.set(-0.78, 0.0, -0.12); g.add(ic1);
  const ic2 = makeSmdIc(0.52, 0.32, 0.1, 4, 'STC11', 'MCU');
  ic2.rotation.y = Math.PI; ic2.position.set(0, 0.0, -0.12); g.add(ic2);
  const ic3 = makeSmdIc(0.62, 0.34, 0.1, 8, 'MAX232', 'DRV');
  ic3.rotation.y = Math.PI; ic3.position.set(0.82, 0.0, -0.12); g.add(ic3);

  // Scattered 0805 SMD resistors & capacitors on back
  [[-0.95, 0.42], [-0.55, 0.42], [0.45, 0.42], [0.9, 0.42], [-0.35, -0.45], [0.42, -0.45]].forEach(([rx, ry], idx) => {
    const p = makeSmdPart(idx % 2 === 0 ? 'res' : 'cap', 1.15);
    p.position.set(rx, ry, -0.095);
    g.add(p);
  });

  // 4-pin header (VCC, TRIG, ECHO, GND) + nylon housing + clickable hotspots
  const hdr = makePinHeader(4, 0.254, 0.56, 'gold');
  hdr.position.set(0, -0.84, 0.02);
  g.add(hdr);
  SENSORS.hcsr04.pins.forEach((p, i) => {
    const px = -0.381 + i * 0.254;
    hotspots.push(addPinHotspot(g, [px, -1.36, 0.02], p, p.col));
  });

  // Front ruler-marked obstacle target wall reflecting sonar waves
  const wallTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#18181b';
    for (let i = 0; i < w; i += 32) {
      ctx.fillRect(i, 0, 14, 24);
      ctx.fillRect(i + 14, h - 24, 14, 24);
    }
    ctx.font = '800 32px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TARGET', w / 2, h / 2 + 10);
  });
  const targetWall = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 1.38, 0.16),
    new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.36, metalness: 0.08 })
  );
  targetWall.position.set(0, 0.05, 2.75);
  targetWall.castShadow = true;
  g.add(targetWall);

  // Dual Tx (cyan) & Echo (emerald) wavefront rings
  const waves = [];
  for (let i = 0; i < 6; i++) {
    const isEcho = i >= 3;
    const mat = new THREE.MeshBasicMaterial({
      color: isEcho ? 0x4ade80 : 0x38bdf8,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.30, 36), mat);
    ring.position.set(isEcho ? 0.96 : -0.96, 0.05, 1.0);
    ring.userData = { mat, phase: (i % 3) / 3, isEcho };
    g.add(ring);
    waves.push(ring);
  }

  g.position.set(0, 0.32, -0.75);
  scene.add(g);

  return {
    setDistance(cm) {
      targetWall.position.z = 1.2 + (cm / 150) * 3.0;
    },
    tick(t, _dt, reduced) {
      const zMax = targetWall.position.z - 0.14;
      waves.forEach((rg) => {
        const p = reduced ? 0.45 : (t * 0.9 + rg.userData.phase) % 1;
        rg.position.z = rg.userData.isEcho
          ? THREE.MathUtils.lerp(zMax, 0.95, p)
          : THREE.MathUtils.lerp(0.95, zMax, p);
        rg.scale.setScalar(0.75 + p * 1.05);
        rg.userData.mat.opacity = Math.sin(p * Math.PI) * 0.72;
      });
    },
  };
}

/** 2. DHT22 (AM2302) — Molded beveled white ABS case with real 3D recessed grille slots */
export function buildDht22(scene, hotspots) {
  const g = new THREE.Group();

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f5f7,
    roughness: 0.32,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
    transparent: true,
    opacity: 1.0,
  });

  // Main rear molded housing shell
  const backBox = new THREE.Mesh(new THREE.BoxGeometry(1.66, 2.15, 0.44), shellMat);
  backBox.position.set(0, 0.25, -0.2);
  backBox.castShadow = true;
  backBox.receiveShadow = true;
  g.add(backBox);

  // Embossed back label plate ("AM2302 / DHT22")
  const backLabel = makeCanvasTex(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#eceef2';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.font = '800 40px "JetBrains Mono", monospace';
    ctx.fillText('AM2302', w / 2, h * 0.42);
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText('DHT22', w / 2, h * 0.56);
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('3.3-5.5V DC', w / 2, h * 0.72);
  });
  const backPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 1.88),
    new THREE.MeshStandardMaterial({ map: backLabel, roughness: 0.48, transparent: true, opacity: 1.0 })
  );
  backPlate.rotation.y = Math.PI;
  backPlate.position.set(0, 0.25, -0.425);
  g.add(backPlate);

  // Front molded grille frame built from real 3D window bars so interior shows through!
  const grilleGroup = new THREE.Group();
  const frameT = 0.22;
  const frameBars = [
    [1.66, 0.34, 0.34, 0, 1.15, 0.19], // top bar
    [1.66, 0.34, 0.34, 0, -0.65, 0.19], // bottom bar
    [frameT, 2.15, 0.34, -0.72, 0.25, 0.19], // left rail
    [frameT, 2.15, 0.34, 0.72, 0.25, 0.19], // right rail
  ];
  frameBars.forEach(([bw, bh, bd, bx, by, bz]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), shellMat);
    bar.position.set(bx, by, bz);
    bar.castShadow = true;
    grilleGroup.add(bar);
  });
  // Horizontal + vertical louver grid slats
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.085, 0.12), shellMat);
    slat.position.set(0, 0.25 + i * 0.27, 0.30);
    grilleGroup.add(slat);
  }
  [-0.24, 0.24].forEach((sx) => {
    const vbar = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.48, 0.12), shellMat);
    vbar.position.set(sx, 0.25, 0.30);
    grilleGroup.add(vbar);
  });
  g.add(grilleGroup);

  // Top molded mounting flange tab with realistic oval screw hole
  const tab = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.22), shellMat);
  tab.position.set(0, 1.58, -0.31);
  tab.castShadow = true;
  g.add(tab);
  const tabHole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.25, 24), new THREE.MeshBasicMaterial({ color: 0x0b1220 }));
  tabHole.rotation.x = Math.PI / 2;
  tabHole.position.set(0, 1.62, -0.31);
  g.add(tabHole);

  // Authentic internal PCB + NTC Thermistor + Interdigitated Humidity Capacitor + CMOS IC
  const inner = new THREE.Group();
  const iPcbPair = makePcbPair('#15803d', 'AM2302', '', { edgeBorder: false });
  const iPcb = makePcbBoard(1.28, 1.65, 0.07, iPcbPair, null, 0x14532d);
  iPcb.position.set(0, 0.22, -0.02);
  inner.add(iPcb);

  // Glass-bead orange/amber NTC thermistor on thin copper leads
  const thermMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.35,
    roughness: 0.22,
  });
  const therm = new THREE.Mesh(new THREE.SphereGeometry(0.17, 22, 22), thermMat);
  therm.scale.set(1, 1.3, 0.9);
  therm.position.set(-0.30, 0.58, 0.11);
  inner.add(therm);
  [-0.04, 0.04].forEach((ox) => {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.26, 8), tinMat());
    l.position.set(-0.30 + ox, 0.32, 0.08);
    inner.add(l);
  });

  // Polymer capacitive humidity plate (gold interdigitated comb pattern!)
  const humTex = makeCanvasTex(128, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 6;
    for (let y = 18; y < h - 12; y += 18) {
      ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(w - 28, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(28, y + 9); ctx.lineTo(w - 12, y + 9); ctx.stroke();
    }
  });
  const humPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.58, 0.055),
    new THREE.MeshStandardMaterial({ map: humTex, roughness: 0.25, metalness: 0.45 })
  );
  humPlate.position.set(0.27, 0.42, 0.08);
  inner.add(humPlate);

  // Signal conditioning CMOS IC inside
  const ic = makeSmdIc(0.42, 0.28, 0.08, 4, 'AS', 'MCU');
  ic.position.set(0, -0.22, 0.06);
  inner.add(ic);
  g.add(inner);

  // Ambient moisture droplets reacting to humidity slider
  const drops = Array.from({ length: 12 }, (_, i) => {
    const dm = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 12, 12),
      new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.78 })
    );
    dm.position.set((Math.random() - 0.5) * 2.2, -0.5 + i * 0.2, 0.65 + (Math.random() - 0.5) * 0.35);
    g.add(dm);
    return dm;
  });

  // 4 flat tinned leads in exact real-world order: VCC, DATA, NC, GND
  SENSORS.dht22.pins.forEach((p, i) => {
    const px = -0.45 + i * 0.30;
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.64, 0.032), tinMat());
    pin.position.set(px, -1.12, -0.02);
    g.add(pin);
    hotspots.push(addPinHotspot(g, [px, -1.48, -0.02], p, p.col));
  });

  scene.add(g);

  let temp = 26, hum = 55;
  return {
    setEnv(tVal, rhVal) {
      temp = tVal; hum = rhVal;
      const heat = THREE.MathUtils.clamp((temp - 5) / 45, 0, 1);
      thermMat.emissive.setHSL(0.08 - heat * 0.08, 0.95, 0.34 + heat * 0.26);
      thermMat.emissiveIntensity = 0.2 + heat * 1.4;
      drops.forEach((d, i) => { d.visible = i < Math.round((hum / 100) * drops.length); });
    },
    setCutaway(on) {
      shellMat.opacity = on ? 0.16 : 1.0;
      backPlate.material.opacity = on ? 0.16 : 1.0;
      shellMat.depthWrite = !on;
      backPlate.material.depthWrite = !on;
    },
    tick(t, _dt, reduced) {
      if (!reduced) {
        g.rotation.y = Math.sin(t * 0.52) * 0.24;
        drops.forEach((d, i) => { d.position.y = -0.45 + ((t * 0.52 + i * 0.19) % 1.9); });
      }
    },
  };
}

/** 3. YL-69 / FC-28 Resistive Fork Soil Moisture Sensor + YL-38 LM393 Module + Jumper Wires */
export function buildSoil(scene, hotspots) {
  const g = new THREE.Group();

  // --- Beveled Terracotta Plant Pot + Saucer + Granulated Soil (sits neatly under the fork!) ---
  const potMat = new THREE.MeshStandardMaterial({ color: 0xb85828, roughness: 0.78, metalness: 0.02 });
  const potPts = [
    new THREE.Vector2(0, -1.25), new THREE.Vector2(0.76, -1.25),
    new THREE.Vector2(1.06, -0.02), new THREE.Vector2(1.16, 0.02),
    new THREE.Vector2(1.14, 0.28), new THREE.Vector2(0.95, 0.28),
    new THREE.Vector2(0.92, -0.02), new THREE.Vector2(0, -0.02),
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potPts, 48), potMat);
  pot.position.set(-0.92, -0.02, 0);
  pot.castShadow = true; pot.receiveShadow = true; g.add(pot);

  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.86, 0.12, 40), new THREE.MeshStandardMaterial({ color: 0x9a441e, roughness: 0.8 }));
  saucer.position.set(-0.92, -1.32, 0); saucer.receiveShadow = true; g.add(saucer);

  const sPair = makeSoilPair(0.5);
  const soilMat = new THREE.MeshStandardMaterial({
    map: sPair.map,
    bumpMap: sPair.bumpMap,
    bumpScale: 0.045,
    roughness: 0.9,
  });
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.88, 0.2, 40), soilMat);
  soil.position.set(-0.92, 0.0, 0); soil.receiveShadow = true; g.add(soil);

  // Little plant sprout reacting to soil moisture!
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.48, side: THREE.DoubleSide });
  const sprout = new THREE.Group();
  sprout.position.set(-1.42, 0.08, 0.2);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.038, 0.65, 12), new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.7 }));
  stem.position.y = 0.32; sprout.add(stem);
  [-1, 1].forEach((s, idx) => {
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), leafMat);
    lf.scale.set(1.35, 0.22, 0.72);
    lf.position.set(s * 0.22, 0.62 + idx * 0.03, 0);
    lf.rotation.z = s * -0.45;
    sprout.add(lf);
  });
  g.add(sprout);

  // --- YL-69 TWO-PRONG RESISTIVE FORK PROBE (exact match to photo!) ---
  const forkGrp = new THREE.Group();
  const forkShape = new THREE.Shape();
  // U-shaped fork outline with sharp pointed tips at bottom (y = -1.35)
  forkShape.moveTo(-0.56, 1.0);
  forkShape.lineTo(0.56, 1.0);
  forkShape.lineTo(0.56, -0.95);
  forkShape.lineTo(0.37, -1.32); // right tip point
  forkShape.lineTo(0.18, -0.95);
  forkShape.lineTo(0.18, 0.38);
  forkShape.quadraticCurveTo(0, 0.54, -0.18, 0.38); // rounded inner U-arch
  forkShape.lineTo(-0.18, -0.95);
  forkShape.lineTo(-0.37, -1.32); // left tip point
  forkShape.lineTo(-0.56, -0.95);
  forkShape.closePath();

  const forkGeo = new THREE.ExtrudeGeometry(forkShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  // Translucent yellow-olive raw FR4 fiberglass body!
  const fr4ForkMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2b858,
    roughness: 0.45,
    metalness: 0.04,
    clearcoat: 0.25,
  });
  const forkMesh = new THREE.Mesh(forkGeo, fr4ForkMat);
  forkMesh.castShadow = true;
  forkGrp.add(forkMesh);

  // Matte-black top solder-mask crossbar with "SOIL MOISTURE" silkscreen
  const topCapTex = makeCanvasTex(384, 160, (ctx, w, h) => {
    ctx.fillStyle = '#111317';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 32px "JetBrains Mono", monospace';
    ctx.fillText('SOIL PROBE', w / 2, h * 0.62);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
  });
  const topBand = new THREE.Mesh(
    new THREE.BoxGeometry(1.13, 0.52, 0.116),
    [darkEpoxyMat(), darkEpoxyMat(), darkEpoxyMat(), darkEpoxyMat(), new THREE.MeshStandardMaterial({ map: topCapTex, roughness: 0.35 }), darkEpoxyMat()]
  );
  topBand.position.set(0, 0.74, 0.045);
  forkGrp.add(topBand);

  // Two top corner mounting holes on black crossbar
  addMountingHole(forkGrp, -0.44, 0.85, 0.056, 0.085, 0.05);
  addMountingHole(forkGrp, 0.44, 0.85, 0.056, 0.085, 0.05);

  // Iconic thick shiny nickel-silver conductive strips with circular lobe bulges & via holes down EACH prong!
  const nickelMat = makeBrushedMat('#cfd5dd', 0.24, 0.88);
  [-0.37, 0.37].forEach((px) => {
    // Central continuous vertical conductive bar on front & back
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.145, 1.48, 0.125), nickelMat);
    bar.position.set(px, -0.22, 0.045);
    forkGrp.add(bar);
    // 5 circular conductive lobe pads with tiny drilled vias along each prong!
    for (let i = 0; i < 5; i++) {
      const ly = 0.36 - i * 0.29;
      const lobe = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.128, 22), nickelMat);
      lobe.rotation.x = Math.PI / 2;
      lobe.position.set(px, ly, 0.045);
      forkGrp.add(lobe);
      const via = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.138, 12), new THREE.MeshBasicMaterial({ color: 0x3b3d22 }));
      via.rotation.x = Math.PI / 2;
      via.position.set(px, ly, 0.045);
      forkGrp.add(via);
    }
  });

  // Top 2-pin right-angle header on the fork probe
  const fHdr = makePinHeader(2, 0.24, 0.42, 'tin');
  fHdr.position.set(0, 1.05, 0.08);
  fHdr.rotation.x = Math.PI / 2;
  forkGrp.add(fHdr);

  forkGrp.position.set(-0.76, 0.82, -0.05);
  forkGrp.rotation.y = 0.18;
  g.add(forkGrp);

  // --- YL-38 / FC-28 BLUE LM393 COMPARATOR MODULE (exact match to right side of photo!) ---
  const modPair = makePcbPair('#0c63a8', '', '', {
    w: 512, h: 1024,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.18)',
    extraDraw: (ctx, w, h) => {
      // + and - probe labels at top edge
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 44px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+', w * 0.34, h * 0.13);
      ctx.fillText('-', w * 0.66, h * 0.13);
      // Side LED silkscreen labels
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.save(); ctx.translate(w * 0.09, h * 0.72); ctx.rotate(-Math.PI / 2); ctx.fillText('DO-LED', 0, 0); ctx.restore();
      ctx.save(); ctx.translate(w * 0.91, h * 0.72); ctx.rotate(Math.PI / 2); ctx.fillText('PWR-LED', 0, 0); ctx.restore();
      // Bottom 4-pin silkscreen labels matching photo: AO, DO, GND, VCC
      ctx.font = '800 36px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fef9c3';
      ctx.fillText('AO', w * 0.17, h * 0.88);
      ctx.fillText('DO', w * 0.39, h * 0.88);
      ctx.fillText('GND', w * 0.61, h * 0.88);
      ctx.fillText('VCC', w * 0.83, h * 0.88);
    },
  });
  const modGrp = new THREE.Group();
  const mod = makePcbBoard(1.22, 2.48, 0.12, modPair, null, 0x094d85);
  modGrp.add(mod);

  // Top 2-pin right-angle header receiving probe wires
  const pHdr = makePinHeader(2, 0.24, 0.4, 'tin');
  pHdr.position.set(0, 1.24, 0.08);
  pHdr.rotation.x = Math.PI / 2;
  modGrp.add(pHdr);

  // Top passives: 2 SMD resistors (103) + 2 tan MLCC ceramic caps
  [-0.36, -0.12, 0.14, 0.38].forEach((rx, i) => {
    const smd = makeSmdPart(i >= 2 ? 'cap' : 'res', 1.2);
    smd.rotation.z = Math.PI / 2;
    smd.position.set(rx, 0.68, 0.09);
    modGrp.add(smd);
  });

  // Middle: SOIC-8 LM393 (left) + flat royal-blue cross-slot trimmer pot (right)
  const ic = makeSmdIc(0.46, 0.32, 0.09, 4, 'LM393', '');
  ic.position.set(-0.28, 0.18, 0.105);
  modGrp.add(ic);

  const trimpot = makeBlueCrossTrimpot(0.84);
  trimpot.position.set(0.28, 0.10, 0.14);
  modGrp.add(trimpot);

  // Lower central mounting hole flanked by DO-LED (green) & PWR-LED (red)
  addMountingHole(modGrp, 0.0, -0.68, 0.062, 0.15, 0.095);
  const doLed = makeSmdLed(0x22c55e, true);
  doLed.group.scale.setScalar(1.2);
  doLed.group.position.set(-0.34, -0.62, 0.085); modGrp.add(doLed.group);
  const pwrLed = makeSmdLed(0xef4444, true);
  pwrLed.group.scale.setScalar(1.2);
  pwrLed.group.position.set(0.34, -0.62, 0.085); modGrp.add(pwrLed.group);

  // 4-pin header at bottom edge (AO, DO, GND, VCC) + clickable hotspots
  const mHdr = makePinHeader(4, 0.254, 0.56, 'tin');
  mHdr.position.set(0, -1.26, 0.0);
  modGrp.add(mHdr);

  const soilPinOrder = [
    SENSORS.soil.pins.find((p) => p.n === 'AO'),
    SENSORS.soil.pins.find((p) => p.n === 'DO'),
    SENSORS.soil.pins.find((p) => p.n === 'GND'),
    SENSORS.soil.pins.find((p) => p.n === 'VCC'),
  ].filter(Boolean);
  soilPinOrder.forEach((p, i) => {
    const px = -0.381 + i * 0.254;
    hotspots.push(addPinHotspot(modGrp, [px, -1.78, 0], p, p.col));
  });

  modGrp.position.set(1.26, 0.12, 0.18);
  modGrp.rotation.x = -0.28;
  modGrp.rotation.y = -0.22;
  g.add(modGrp);

  // --- Curved Orange & Yellow DuPont Jumper Wires linking Fork Probe → Blue Comparator! ---
  const wirePairs = [
    { color: 0xf97316, pts: [[-0.86, 1.88, 0.22], [-0.45, 2.38, -0.35], [0.55, 2.15, -0.38], [1.08, 1.44, 0.02]] },
    { color: 0xfacc15, pts: [[-0.64, 1.88, 0.16], [-0.25, 2.22, -0.52], [0.72, 1.98, -0.55], [1.32, 1.44, -0.04]] },
  ];
  wirePairs.forEach((w) => {
    const curve = new THREE.CatmullRomCurve3(w.pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, 0.042, 10, false),
      new THREE.MeshStandardMaterial({ color: w.color, roughness: 0.42 })
    );
    tube.castShadow = true;
    g.add(tube);
  });

  scene.add(g);

  return {
    setMoisture(pct) {
      const w = pct / 100;
      const np = makeSoilPair(w);
      soilMat.map?.dispose(); soilMat.bumpMap?.dispose();
      soilMat.map = np.map; soilMat.bumpMap = np.bumpMap;
      soilMat.roughness = THREE.MathUtils.lerp(0.95, 0.36, w);
      soilMat.needsUpdate = true;
      sprout.rotation.z = (1 - w) * 0.42;
      const dry = pct < 30;
      doLed.mat.color.setHex(dry ? 0x22c55e : 0x475569);
      doLed.mat.emissive.setHex(dry ? 0x22c55e : 0x000000);
      doLed.mat.emissiveIntensity = dry ? 1.85 : 0;
    },
    tick(t, _dt, reduced) {
      if (!reduced) g.rotation.y = Math.sin(t * 0.42) * 0.22;
    },
  };
}

/** 4. GYBMEP BME/BMP280 (4-pin) — exact 1:1 recreation matching front & populated back photos */
export function buildBmp280(scene, hotspots) {
  const g = new THREE.Group();

  const frontPair = makePcbPair('#6a218c', '', '', {
    w: 512, h: 640,
    edgeBorder: false,
    traceHex: 'rgba(232,121,249,0.22)',
    extraDraw: (ctx, w, h) => {
      // Bold horizontal white silkscreen "BME/BMP280"
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 56px "JetBrains Mono", monospace';
      ctx.fillText('BME/BMP280', w * 0.5, h * 0.50);

      // Tiny white square I2C/GND marker blocks between labels (exact photo detail!)
      ctx.fillRect(w * 0.23, h * 0.58, 30, 34);
      ctx.fillRect(w * 0.55, h * 0.58, 30, 34);

      // Vertical pin labels matching exact 4-pin photo order: VIN, GND, SCL, SDA
      const names = ['VIN', 'GND', 'SCL', 'SDA'];
      ctx.font = '800 54px "JetBrains Mono", monospace';
      names.forEach((lbl, i) => {
        const px = w * (0.16 + i * 0.226);
        ctx.save();
        ctx.translate(px, h * 0.71);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(lbl, 0, 0);
        ctx.restore();
      });
    },
  });

  const backPair = makePcbPair('#5e1c7d', '', '', {
    w: 512, h: 640,
    edgeBorder: false,
    traceHex: 'rgba(232,121,249,0.20)',
    extraDraw: (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 58px "JetBrains Mono", monospace';
      ctx.fillText('GYBMEP', w * 0.65, h * 0.79);
    },
  });

  // Compact vertical purple FR4 PCB (2.05 wide x 2.52 tall)
  const pcb = makePcbBoard(2.05, 2.52, 0.13, frontPair, backPair);
  pcb.rotation.x = -0.22;
  g.add(pcb);

  // ONE large gold-plated ENIG M3 mounting hole at top-left (exact photo match!)
  addMountingHole(pcb, -0.58, 0.76, 0.068, 0.36, 0.255);

  // Top-right: Tiny Bosch BMP280 LGA-8 brushed nickel metal lid + vent hole + solder pads
  const lidGrp = new THREE.Group();
  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.50, 0.15),
    makeBrushedMat('#dfe5ec', 0.16, 0.96)
  );
  lid.castShadow = true; lidGrp.add(lid);
  const lidFaceTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#dde3ea';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#64748b';
    ctx.font = '700 42px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('UP', w * 0.36, h * 0.44);
    ctx.fillStyle = '#090d14';
    ctx.beginPath(); ctx.arc(w * 0.72, h * 0.32, 22, 0, Math.PI * 2); ctx.fill();
  });
  const lidTop = new THREE.Mesh(
    new THREE.PlaneGeometry(0.52, 0.46),
    new THREE.MeshStandardMaterial({ map: lidFaceTex, metalness: 0.78, roughness: 0.24 })
  );
  lidTop.position.z = 0.078;
  lidGrp.add(lidTop);
  // Exposed silver edge LGA solder pads around Bosch chip
  const padMat = tinMat();
  [-0.16, 0, 0.16].forEach((ox) => {
    const pT = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.04), padMat);
    pT.position.set(ox, 0.28, -0.055); lidGrp.add(pT);
    const pB = pT.clone(); pB.position.y = -0.28; lidGrp.add(pB);
  });
  lidGrp.position.set(0.36, 0.80, 0.14);
  pcb.add(lidGrp);

  // Iconic row of 3 bright silver solder-jumper pads directly underneath Bosch chip!
  [0.14, 0.36, 0.58].forEach((sx) => {
    const sj = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.08), padMat);
    sj.position.set(sx, 0.36, 0.092);
    pcb.add(sj);
  });

  // Bottom row: 4 gold-plated ENIG through-hole pads (VIN, GND, SCL, SDA)
  for (let i = 0; i < 4; i++) {
    const px = -0.68 + i * 0.453;
    addMountingHole(pcb, px, -1.0, 0.068, 0.19, 0.11);
    const pObj = SENSORS.bmp280.pins[i];
    if (pObj) hotspots.push(addPinHotspot(pcb, [px, -1.32, 0.08], pObj, pObj.col));
  }

  // --- POPULATED BACK SIDE (matches right half of user's photo!) ---
  const bCapL = makeSmdPart('cap', 1.35);
  bCapL.position.set(-0.62, 0.32, -0.095); pcb.add(bCapL);

  const reg = makeSmdIc(0.46, 0.28, 0.11, 3, '662K', '');
  reg.rotation.y = Math.PI; reg.position.set(-0.42, -0.04, -0.115); pcb.add(reg);

  // Bold black '103' 4-resistor pull-up array (center-top)
  const arr = makeSmdIc(0.30, 0.58, 0.10, 4, '103', '');
  arr.rotation.y = Math.PI; arr.position.set(0.06, 0.24, -0.11); pcb.add(arr);

  // Black 6-pin 'RK' level-shifter IC (top-right)
  const rk = makeSmdIc(0.42, 0.30, 0.10, 3, 'RK', '');
  rk.rotation.y = Math.PI; rk.position.set(0.58, 0.40, -0.11); pcb.add(rk);

  // Row of 3 tan MLCC ceramic caps underneath array & RK IC
  [0.14, 0.44, 0.72].forEach((cx) => {
    const cc = makeSmdPart('cap', 1.48);
    cc.rotation.z = Math.PI / 2;
    cc.position.set(cx, -0.22, -0.10);
    pcb.add(cc);
  });

  // Glassy barometric altitude column beside PCB
  const col = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 2.35, 28),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.15, transparent: true, opacity: 0.38, clearcoat: 0.8 })
  );
  col.position.set(1.88, 0.05, 0);
  g.add(col);
  for (let t = -1; t <= 1; t += 0.5) {
    const tickRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.015, 8, 24), new THREE.MeshBasicMaterial({ color: 0x64748b }));
    tickRing.rotation.x = Math.PI / 2;
    tickRing.position.set(1.88, t, 0);
    g.add(tickRing);
  }
  const marker = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75, roughness: 0.2 })
  );
  marker.position.set(1.88, -0.7, 0);
  g.add(marker);

  g.position.set(-0.2, 0.12, 0);
  scene.add(g);
  let targetY = -0.5;
  return {
    setAltitude(m) {
      targetY = THREE.MathUtils.lerp(-0.98, 0.98, m / 4000);
    },
    tick(t, _dt, reduced) {
      marker.position.y = THREE.MathUtils.lerp(marker.position.y, targetY, 0.12);
      if (!reduced) g.rotation.y = Math.sin(t * 0.48) * 0.2;
    },
  };
}

/** 12. DS18B20 Waterproof Stainless-Steel Digital Temperature Probe — exact 1:1 coiled cable photo */
export function buildDs18b20(scene, hotspots) {
  const g = new THREE.Group();

  // --- Coiled matte-black PVC waterproof cable (2.5 smooth loops matching reference photo!) ---
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.46, metalness: 0.08 });
  const loopPts = [];
  const turns = 2.45;
  const segs = 120;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const ang = f * Math.PI * 2 * turns - 0.6;
    const r = 1.48 + Math.sin(f * Math.PI * 3) * 0.12 + f * 0.18;
    const y = -0.35 + f * 0.42;
    loopPts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r * 0.92));
  }
  const coilCurve = new THREE.CatmullRomCurve3(loopPts);
  const coilTube = new THREE.Mesh(new THREE.TubeGeometry(coilCurve, 140, 0.088, 14, false), cableMat);
  coilTube.castShadow = true;
  coilTube.receiveShadow = true;
  g.add(coilTube);

  // Straight tail entering heat-shrink collar & stainless probe (foreground-left like photo!)
  const probeGrp = new THREE.Group();
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.12, 0.72, 24),
    new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.65 })
  );
  collar.rotation.z = Math.PI / 2;
  collar.position.set(0.38, 0, 0);
  collar.castShadow = true;
  probeGrp.add(collar);

  // Iconic brushed stainless-steel cylindrical sheath + smooth rounded dome tip
  const sheathMat = makeBrushedMat('#dfe5ec', 0.16, 0.96);
  sheathMat.transparent = true;
  sheathMat.opacity = 1.0;

  const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 1.38, 36), sheathMat);
  sheath.rotation.z = Math.PI / 2;
  sheath.position.set(-0.62, 0, 0);
  sheath.castShadow = true;
  probeGrp.add(sheath);

  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.155, 28, 20), sheathMat);
  tip.scale.set(0.85, 1, 1);
  tip.position.set(-1.31, 0, 0);
  probeGrp.add(tip);

  // Internal cutaway reveal: black TO-92 DS18B20 chip + thermal glow ring!
  const chipMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.4, roughness: 0.35 });
  const to92 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.34, 16), chipMat);
  to92.rotation.z = Math.PI / 2;
  to92.position.set(-0.98, 0, 0);
  probeGrp.add(to92);
  // 3 tiny silver legs inside sheath leading back to cable
  [-0.04, 0, 0.04].forEach((lz) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.65, 8), tinMat());
    leg.rotation.z = Math.PI / 2;
    leg.position.set(-0.48, 0, lz);
    probeGrp.add(leg);
  });

  // Subtle ambient thermal halo around probe tip responding live to temperature!
  const haloMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 12, 32), haloMat);
  halo.rotation.y = Math.PI / 2;
  halo.position.set(-1.05, 0, 0);
  probeGrp.add(halo);

  // Position probe cleanly resting across front of coil, THEN compute exact collar tail point!
  probeGrp.position.set(-0.26, 0.14, 0.62);
  probeGrp.rotation.y = -0.24;
  probeGrp.rotation.z = 0.04;
  probeGrp.updateMatrix();
  g.add(probeGrp);

  // Exact tail center & tangent direction of the matte-black heat-shrink collar in `g` local space!
  const collarTail = new THREE.Vector3(0.72, 0, 0).applyMatrix4(probeGrp.matrix);
  const collarExit = new THREE.Vector3(1.22, 0, 0).applyMatrix4(probeGrp.matrix);
  const coilEnd = loopPts[segs].clone();
  const coilPrev = loopPts[segs - 6].clone();
  const coilTan = coilEnd.clone().sub(coilPrev).normalize();
  const leadMid = coilEnd.clone().add(coilTan.multiplyScalar(0.55));

  // Smooth continuous PVC lead-in curving dead-center right into the heat-shrink collar!
  const leadInCurve = new THREE.CatmullRomCurve3([coilEnd, leadMid, collarExit, collarTail]);
  const leadIn = new THREE.Mesh(new THREE.TubeGeometry(leadInCurve, 40, 0.088, 14, false), cableMat);
  leadIn.castShadow = true;
  g.add(leadIn);

  // --- Stripped front end with 3 fanned-out insulated wires (RED=VCC, YELLOW=DATA, BLACK=GND)! ---
  const wireBase = loopPts[0].clone();
  const wireSpecs = [
    { pin: SENSORS.ds18b20.pins[0], color: 0xef4444, dy: 0.14, dz: 0.10 },  // Red VCC
    { pin: SENSORS.ds18b20.pins[1], color: 0xfacc15, dy: 0.0, dz: 0.22 },   // Yellow DATA
    { pin: SENSORS.ds18b20.pins[2], color: 0x18181b, dy: -0.14, dz: 0.34 }, // Black GND
  ];
  wireSpecs.forEach((ws) => {
    const start = wireBase.clone();
    const mid = start.clone().add(new THREE.Vector3(0.45, ws.dy * 0.4, 0.22 + ws.dz * 0.5));
    const end = start.clone().add(new THREE.Vector3(0.92, ws.dy * 0.9, 0.26 + ws.dz));
    const wTube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([start, mid, end]), 18, 0.032, 10, false),
      new THREE.MeshStandardMaterial({ color: ws.color, roughness: 0.45 })
    );
    wTube.castShadow = true;
    g.add(wTube);
    // Tiny bare tinned copper stripped tip
    const bare = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8), tinMat());
    bare.rotation.z = Math.PI / 2;
    bare.position.copy(end).add(new THREE.Vector3(0.07, 0, 0));
    g.add(bare);
    if (ws.pin) hotspots.push(addPinHotspot(g, [end.x + 0.18, end.y, end.z], ws.pin, ws.pin.col));
  });

  // Gentle top-down bench presentation tilt
  g.rotation.x = 0.52;
  g.position.set(0, -0.05, 0);
  scene.add(g);

  let temp = 25, cutaway = false;
  return {
    setTemp(c) {
      temp = c;
      const frac = THREE.MathUtils.clamp((temp + 55) / 180, 0, 1);
      // Icy blue (cold) -> crisp teal/green (room) -> fiery orange-red (hot)
      haloMat.color.setHSL(0.58 - frac * 0.58, 0.92, 0.55);
      chipMat.emissive.setHSL(0.58 - frac * 0.58, 0.95, 0.42);
      chipMat.emissiveIntensity = 0.35 + frac * 1.3;
    },
    setCutaway(on) { cutaway = on; },
    tick(t, _dt, reduced) {
      const targetOp = cutaway ? 0.24 : 1.0;
      sheathMat.opacity = THREE.MathUtils.lerp(sheathMat.opacity, targetOp, 0.1);
      sheathMat.depthWrite = !cutaway;
      if (!reduced) {
        g.rotation.y = Math.sin(t * 0.36) * 0.26;
        halo.scale.setScalar(1 + Math.sin(t * 3.0) * 0.14);
      }
    },
  };
}

/** 14. VL53L0X V2 (HW-843) Laser Time-of-Flight (LiDAR) — signature winged purple PCB + laser beam */
export function buildVl53l0x(scene, hotspots) {
  const g = new THREE.Group();

  const frontPair = makePcbPair('#6b2178', '', '', {
    w: 768, h: 480,
    edgeBorder: false,
    traceHex: 'rgba(232,121,249,0.22)',
    extraDraw: (ctx, w, h) => {
      // Bold top silkscreen "VL53L0XV2"
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 58px "JetBrains Mono", monospace';
      ctx.fillText('VL53L0XV2', w * 0.48, h * 0.15);

      // Left side "HW-843"
      ctx.save();
      ctx.translate(w * 0.08, h * 0.56);
      ctx.rotate(-Math.PI / 2);
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.fillText('HW-843', 0, 0);
      ctx.restore();

      // 6 vertical pin labels along bottom matching exact photo order
      const labels = ['VCC', 'GND', 'SCL', 'SDA', 'GPIO1', 'XSHUT'];
      ctx.font = '800 36px "JetBrains Mono", monospace';
      labels.forEach((lbl, i) => {
        const px = w * (0.16 + i * 0.136);
        ctx.save();
        ctx.translate(px, h * 0.67);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(lbl, 0, 0);
        ctx.restore();
      });
    },
  });

  const backPair = makePcbPair('#5e1b6a', '', '', {
    w: 768, h: 480,
    edgeBorder: false,
    traceHex: 'rgba(232,121,249,0.22)',
  });

  // Main central purple FR4 body (2.42 x 1.50)
  const pcb = makePcbBoard(2.42, 1.50, 0.13, frontPair, backPair);
  g.add(pcb);

  // Signature rounded dog-bone mounting ears on LEFT & RIGHT ends + large gold M3 holes!
  const earMat = new THREE.MeshStandardMaterial({ color: 0x6b2178, roughness: 0.34, metalness: 0.12 });
  [-1.24, 1.24].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.13, 32), earMat);
    ear.rotation.x = Math.PI / 2;
    ear.position.set(ex, 0.0, 0);
    ear.castShadow = true;
    pcb.add(ear);
    addMountingHole(pcb, ex + Math.sign(ex) * 0.08, 0.0, 0.068, 0.30, 0.205);
  });

  // Top-right corner small gold calibration pad (front + matching back!)
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.065, 16), goldMat());
  dot.position.set(0.95, 0.56, 0.068);
  pcb.add(dot);
  const dotBack = dot.clone();
  dotBack.rotation.y = Math.PI;
  dotBack.position.set(0.95, 0.56, -0.068);
  pcb.add(dotBack);

  // --- POPULATED BACK SIDE (exact 1:1 match to user's VL53L0X V2 backside photo!) ---
  // Note: viewing back from -Z mirrors X, so pcb +X appears on viewer's LEFT.
  // Top-center row: 3 tan MLCC ceramic caps
  [0.24, 0.02, -0.20].forEach((cx) => {
    const cap = makeSmdPart('cap', 1.25);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(cx, 0.48, -0.095);
    pcb.add(cap);
  });

  // Left side (pcb +X): 2 black '103' SMD resistors vertically oriented
  [0.82, 0.62].forEach((rx) => {
    const r = makeSmdPart('res', 1.22);
    r.rotation.z = Math.PI / 2;
    r.position.set(rx, -0.02, -0.095);
    pcb.add(r);
  });

  // Center-left (pcb +X): Black 6-pin SOT-23-6 I2C level-shifter IC
  const shifter = makeSmdIc(0.32, 0.24, 0.095, 3, '', '');
  shifter.rotation.y = Math.PI;
  shifter.position.set(0.28, -0.02, -0.105);
  pcb.add(shifter);

  // Center (pcb -X): Bold black '103' 4-resistor pull-up array!
  const arr = makeSmdIc(0.28, 0.50, 0.095, 4, '103', '');
  arr.rotation.y = Math.PI;
  arr.position.set(-0.22, -0.04, -0.105);
  pcb.add(arr);

  // Right side (pcb -X): Black SOT-23 2.8V voltage regulator + lower tan MLCC cap
  const reg28 = makeSmdIc(0.36, 0.22, 0.10, 3, '', '');
  reg28.rotation.y = Math.PI;
  reg28.position.set(-0.78, 0.10, -0.108);
  pcb.add(reg28);
  const capBot = makeSmdPart('cap', 1.25);
  capBot.position.set(-0.74, -0.28, -0.095);
  pcb.add(capBot);

  // Center VL53L0X optical ToF LGA-12 package (matte black + twin VCSEL/SPAD windows + edge pads)
  const tofGrp = new THREE.Group();
  const tofBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.46, 0.19), darkEpoxyMat());
  tofBody.castShadow = true;
  tofGrp.add(tofBody);

  // Exposed silver LGA edge solder lands along front & back edges
  const padMat = tinMat();
  for (let i = 0; i < 4; i++) {
    const lx = -0.24 + i * 0.16;
    const pT = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.04), padMat);
    pT.position.set(lx, 0.24, -0.06); tofGrp.add(pT);
    const pB = pT.clone(); pB.position.y = -0.24; tofGrp.add(pB);
  }

  // Twin dark ruby/violet optical apertures (VCSEL laser emitter + SPAD photon detector)
  [-0.18, 0.18].forEach((ox) => {
    const win = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.05, 22),
      new THREE.MeshPhysicalMaterial({ color: 0x2e1065, roughness: 0.08, clearcoat: 1.0, metalness: 0.4 })
    );
    win.rotation.x = Math.PI / 2;
    win.position.set(ox, 0, 0.085);
    tofGrp.add(win);
  });

  // Tiny authentic translucent amber Kapton factory protective strip at top edge
  const kapton = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.12, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xd97706, transparent: true, opacity: 0.72, roughness: 0.2 })
  );
  kapton.position.set(0, 0.22, 0.105);
  tofGrp.add(kapton);

  tofGrp.position.set(0.0, 0.12, 0.16);
  pcb.add(tofGrp);

  // Bottom row: 6 gold-plated ENIG through-hole pads (VCC, GND, SCL, SDA, GPIO1, XSHUT)
  for (let i = 0; i < 6; i++) {
    const px = -0.82 + i * 0.328;
    addMountingHole(pcb, px, -0.58, 0.068, 0.115, 0.065);
    const pObj = SENSORS.vl53l0x.pins[i];
    if (pObj) hotspots.push(addPinHotspot(pcb, [px, -0.92, 0.06], pObj, pObj.col));
  }

  // --- Movable Laser Target Block + Thin Crimson 940nm-vis Beam + Glowing Hit Dot! ---
  const targetWall = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 1.32, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 })
  );
  targetWall.position.set(0, 0.12, 2.5);
  targetWall.castShadow = true;
  g.add(targetWall);

  const beamMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.88 });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.0, 10), beamMat);
  beam.rotation.x = Math.PI / 2;
  beam.position.set(-0.18, 0.12, 1.4);
  g.add(beam);

  const hitDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xfb7185 })
  );
  hitDot.position.set(-0.18, 0.12, 2.42);
  g.add(hitDot);

  // Subtle return photon pulse ring gliding back to the SPAD receiver!
  const retMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
  const retRing = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.13, 24), retMat);
  retRing.position.set(0.18, 0.12, 1.6);
  g.add(retRing);

  g.position.set(0, 0.25, -0.65);
  scene.add(g);

  return {
    setDistanceMm(mm) {
      const z = 1.05 + ((mm - 30) / 1970) * 3.15;
      targetWall.position.z = z;
      const startZ = 0.26;
      const len = Math.max(0.2, z - startZ - 0.08);
      beam.scale.y = len;
      beam.position.z = startZ + len / 2;
      hitDot.position.z = z - 0.075;
    },
    tick(t, _dt, reduced) {
      const p = reduced ? 0.5 : (t * 1.4) % 1;
      const zMax = targetWall.position.z - 0.09;
      retRing.position.z = THREE.MathUtils.lerp(zMax, 0.28, p);
      retMat.opacity = Math.sin(p * Math.PI) * 0.72;
      if (!reduced) hitDot.scale.setScalar(0.9 + Math.sin(t * 12) * 0.22);
    },
  };
}

/** 16. FC-37 / YL-83 Raindrop Sensor + LM393 Comparator + Animated Falling Raindrops */
export function buildRain(scene, hotspots) {
  const g = new THREE.Group();

  // --- LEFT: Dark cobalt-blue LM393 comparator module (same YL-38 board family!) ---
  const modPair = makePcbPair('#0c4a7a', '', '', {
    w: 512, h: 1024,
    edgeBorder: false,
    traceHex: 'rgba(186,230,253,0.18)',
    extraDraw: (ctx, w, h) => {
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
  const modGrp = new THREE.Group();
  const mod = makePcbBoard(1.22, 2.48, 0.12, modPair, null, 0x093b61);
  modGrp.add(mod);

  // Top 2-pin male header pointing straight UP + black DuPont sockets gripping each pin!
  const pHdr = new THREE.Group();
  const hBlk = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.16, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.55 })
  );
  hBlk.position.set(0, 0.06, 0);
  pHdr.add(hBlk);
  [-0.12, 0.12].forEach((px) => {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.055), tinMat());
    pin.position.set(px, 0.24, 0);
    pHdr.add(pin);
    // Black female DuPont wire sleeve seated cleanly over the pin tip!
    const sleeve = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.22, 0.11),
      new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.5 })
    );
    sleeve.position.set(px, 0.42, 0);
    pHdr.add(sleeve);
  });
  pHdr.position.set(0, 1.22, 0.0);
  modGrp.add(pHdr);

  [-0.36, -0.12, 0.14, 0.38].forEach((rx, i) => {
    const smd = makeSmdPart(i >= 2 ? 'cap' : 'res', 1.2);
    smd.rotation.z = Math.PI / 2;
    smd.position.set(rx, 0.68, 0.09);
    modGrp.add(smd);
  });

  const ic = makeSmdIc(0.46, 0.32, 0.09, 4, 'LM393', '');
  ic.position.set(-0.28, 0.18, 0.105); modGrp.add(ic);
  const trimpot = makeBlueCrossTrimpot(0.84);
  trimpot.position.set(0.28, 0.10, 0.14); modGrp.add(trimpot);

  addMountingHole(modGrp, 0.0, -0.68, 0.062, 0.15, 0.095);
  const doLed = makeSmdLed(0x22c55e, true);
  doLed.group.scale.setScalar(1.2);
  doLed.group.position.set(-0.34, -0.62, 0.085); modGrp.add(doLed.group);
  const pwrLed = makeSmdLed(0xef4444, true);
  pwrLed.group.scale.setScalar(1.2);
  pwrLed.group.position.set(0.34, -0.62, 0.085); modGrp.add(pwrLed.group);

  const mHdr = makePinHeader(4, 0.254, 0.56, 'tin');
  mHdr.position.set(0, -1.26, 0); modGrp.add(mHdr);
  const rainPinOrder = [
    SENSORS.rain.pins.find((p) => p.n === 'AO'),
    SENSORS.rain.pins.find((p) => p.n === 'DO'),
    SENSORS.rain.pins.find((p) => p.n === 'GND'),
    SENSORS.rain.pins.find((p) => p.n === 'VCC'),
  ].filter(Boolean);
  rainPinOrder.forEach((p, i) => {
    const px = -0.381 + i * 0.254;
    hotspots.push(addPinHotspot(modGrp, [px, -1.78, 0], p, p.col));
  });

  modGrp.position.set(-1.55, 0.0, 0.15);
  modGrp.rotation.y = 0.22;
  modGrp.rotation.x = -0.18;
  g.add(modGrp);

  // --- RIGHT: Iconic emerald-green FC-37 / YL-83 Raindrop Sensing Plate ---
  const plateTex = makeCanvasTex(512, 640, (ctx, w, h) => {
    ctx.fillStyle = '#0d8a3f';
    ctx.fillRect(0, 0, w, h);

    // Subtle white inner border frame
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    // Outer shiny nickel-silver interdigitated comb bus bars (left & right!)
    const metal = ctx.createLinearGradient(0, 0, w, 0);
    metal.addColorStop(0, '#c8d0d8');
    metal.addColorStop(0.5, '#eef2f6');
    metal.addColorStop(1, '#bcc4cd');
    ctx.fillStyle = metal;

    // Top-center feed bars linking solder pads to comb rails
    ctx.fillRect(w * 0.08, h * 0.14, w * 0.38, 18);
    ctx.fillRect(w * 0.54, h * 0.14, w * 0.38, 18);

    // Vertical left & right comb spine bars
    ctx.fillRect(w * 0.08, h * 0.14, 22, h * 0.76);
    ctx.fillRect(w * 0.92 - 22, h * 0.14, 22, h * 0.76);

    // 13 alternating interleaved horizontal nickel-silver comb fingers!
    const startY = h * 0.20;
    const rows = 13;
    const step = (h * 0.68) / rows;
    for (let i = 0; i < rows; i++) {
      const y = startY + i * step;
      if (i % 2 === 0) {
        ctx.fillRect(w * 0.08, y, w * 0.76, step * 0.48);
      } else {
        ctx.fillRect(w * 0.16, y, w * 0.76, step * 0.48);
      }
    }
  });

  const plateBump = makeCanvasTex(512, 640, (ctx, w, h) => {
    ctx.fillStyle = '#303030';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(w * 0.08, h * 0.14, w * 0.38, 18);
    ctx.fillRect(w * 0.54, h * 0.14, w * 0.38, 18);
    ctx.fillRect(w * 0.08, h * 0.14, 22, h * 0.76);
    ctx.fillRect(w * 0.92 - 22, h * 0.14, 22, h * 0.76);
    const startY = h * 0.20;
    const rows = 13;
    const step = (h * 0.68) / rows;
    for (let i = 0; i < rows; i++) {
      const y = startY + i * step;
      if (i % 2 === 0) ctx.fillRect(w * 0.08, y, w * 0.76, step * 0.48);
      else ctx.fillRect(w * 0.16, y, w * 0.76, step * 0.48);
    }
  }, { linear: true });

  const plateGrp = new THREE.Group();
  const plateMat = new THREE.MeshStandardMaterial({
    map: plateTex,
    bumpMap: plateBump,
    bumpScale: 0.025,
    roughness: 0.32,
    metalness: 0.35,
  });
  const plate = makePcbBoard(2.12, 2.58, 0.12, { map: plateTex, bumpMap: plateBump }, null, 0x09682f);
  plate.material[4] = plateMat;
  plateGrp.add(plate);

  // 4 corner mounting holes on green plate
  [[-0.90, 1.12], [0.90, 1.12], [-0.90, -1.12], [0.90, -1.12]].forEach(([mx, my]) =>
    addMountingHole(plateGrp, mx, my, 0.062, 0.115, 0.068)
  );
  // Top-center dual solder pads where red & black wires attach
  [-0.14, 0.14].forEach((sx) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 16), tinMat());
    pad.rotation.x = Math.PI / 2;
    pad.position.set(sx, 1.02, 0.04);
    plateGrp.add(pad);
  });

  // Glistening wet water beads resting on the silver comb traces (scale up with rain %!)
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.04,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });
  const puddles = Array.from({ length: 14 }, (_, i) => {
    const r = 0.08 + (i % 3) * 0.045;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), puddleMat);
    bead.scale.set(1.25, 1.0, 0.42);
    bead.position.set((Math.random() - 0.5) * 1.45, -0.78 + (i / 14) * 1.42, 0.085);
    bead.visible = false;
    plateGrp.add(bead);
    return bead;
  });

  plateGrp.position.set(0.88, 0.0, 0.0);
  plateGrp.rotation.x = -0.35;
  plateGrp.rotation.y = -0.18;
  g.add(plateGrp);

  // Compute exact wire anchor endpoints straight inside the DuPont sleeves & plate solder pads!
  modGrp.updateMatrix();
  plateGrp.updateMatrix();
  const wireSpecs = [
    {
      color: 0xef4444,
      a: new THREE.Vector3(-0.12, 1.72, 0.0).applyMatrix4(modGrp.matrix),
      aTan: new THREE.Vector3(-0.12, 2.08, 0.0).applyMatrix4(modGrp.matrix),
      b: new THREE.Vector3(-0.14, 1.02, 0.06).applyMatrix4(plateGrp.matrix),
      bTan: new THREE.Vector3(-0.14, 1.56, 0.08).applyMatrix4(plateGrp.matrix),
    },
    {
      color: 0x18181b,
      a: new THREE.Vector3(0.12, 1.72, 0.0).applyMatrix4(modGrp.matrix),
      aTan: new THREE.Vector3(0.12, 2.22, 0.0).applyMatrix4(modGrp.matrix),
      b: new THREE.Vector3(0.14, 1.02, 0.06).applyMatrix4(plateGrp.matrix),
      bTan: new THREE.Vector3(0.14, 1.66, 0.08).applyMatrix4(plateGrp.matrix),
    },
  ];
  wireSpecs.forEach((w) => {
    const curve = new THREE.CatmullRomCurve3([w.a, w.aTan, w.bTan, w.b]);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.036, 10, false),
      new THREE.MeshStandardMaterial({ color: w.color, roughness: 0.44 })
    );
    tube.castShadow = true;
    g.add(tube);
  });

  // Animated falling translucent raindrops above the green sensing plate!
  const dropMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.8 });
  const drops = Array.from({ length: 18 }, (_, i) => {
    const dm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.22, 8), dropMat);
    dm.userData = {
      x: 0.88 + (Math.random() - 0.5) * 1.6,
      z: (Math.random() - 0.5) * 1.2,
      phase: (i / 18) + Math.random() * 0.2,
    };
    g.add(dm);
    return dm;
  });

  scene.add(g);

  let rainPct = 45;
  return {
    setRain(pct) {
      rainPct = pct;
      const wet = pct / 100;
      const showBeads = Math.round(wet * puddles.length);
      puddles.forEach((b, i) => {
        b.visible = i < showBeads;
        b.scale.setScalar(0.65 + wet * 0.8);
      });
      plateMat.roughness = THREE.MathUtils.lerp(0.42, 0.12, wet); // slick wet shine!
      const triggered = pct >= 35;
      doLed.mat.color.setHex(triggered ? 0x22c55e : 0x475569);
      doLed.mat.emissive.setHex(triggered ? 0x22c55e : 0x000000);
      doLed.mat.emissiveIntensity = triggered ? 1.9 : 0;
    },
    tick(t, _dt, reduced) {
      const activeCount = Math.round((rainPct / 100) * drops.length);
      drops.forEach((dm, i) => {
        dm.visible = i < activeCount;
        if (!dm.visible) return;
        const p = reduced ? 0.5 : (t * (1.1 + (rainPct / 100) * 1.4) + dm.userData.phase) % 1;
        dm.position.set(dm.userData.x, THREE.MathUtils.lerp(2.2, -0.3, p), dm.userData.z);
      });
      if (!reduced) g.rotation.y = Math.sin(t * 0.34) * 0.18;
    },
  };
}

/** 20. YF-S201 G1/2" Water Flow Sensor — exact 1:1 nylon turbine chamber, sticker, screws & spinning rotor */
export function buildFlow(scene, hotspots) {
  const g = new THREE.Group();

  // Procedural matte-black nylon pipe thread texture + bump map
  const thMap = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1e2024'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 20) {
      const gr = ctx.createLinearGradient(0, y, 0, y + 20);
      gr.addColorStop(0, '#090a0c');
      gr.addColorStop(0.5, '#464952');
      gr.addColorStop(1, '#090a0c');
      ctx.fillStyle = gr; ctx.fillRect(0, y, w, 20);
    }
  });
  const thBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#404040'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 20) {
      const gr = ctx.createLinearGradient(0, y, 0, y + 20);
      gr.addColorStop(0, '#000000');
      gr.addColorStop(0.5, '#ffffff');
      gr.addColorStop(1, '#000000');
      ctx.fillStyle = gr; ctx.fillRect(0, y, w, 20);
    }
  }, { linear: true });

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.44, metalness: 0.08, transparent: true, opacity: 1.0 });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x22242a, roughness: 0.42, metalness: 0.08, transparent: true, opacity: 1.0 });
  const threadMat = new THREE.MeshStandardMaterial({ map: thMap, bumpMap: thBump, bumpScale: 0.045, roughness: 0.45, metalness: 0.1 });
  const chromeMat = makeBrushedMat('#dfe5ec', 0.16, 0.96);

  // --- Main Cylindrical Black Nylon Turbine Chamber ---
  const chamber = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.88, 44), bodyMat);
  chamber.castShadow = true; chamber.receiveShadow = true;
  g.add(chamber);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.86, 0.18, 44), lidMat);
  lid.position.y = 0.52; lid.castShadow = true;
  g.add(lid);

  // Exact circular silver-white "Sea / YF-S201" printed label sticker on top lid!
  const stickerTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e5e7eb'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 232, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 214, 0, Math.PI * 2); ctx.stroke();
    // Red "Sea" brand mark + PASS QC stamp
    ctx.fillStyle = '#dc2626';
    ctx.font = 'italic 800 84px Georgia, serif';
    ctx.textAlign = 'left'; ctx.fillText('Sea', 92, 198);
    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(315, 168, 52, 34, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#18181b'; ctx.font = '800 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'center'; ctx.fillText('PASS', 315, 164); ctx.fillText('QC', 315, 186);
    // Specs text
    ctx.textAlign = 'center'; ctx.font = '700 28px "Inter", sans-serif';
    ctx.fillText('Water Flow Sensor', w / 2, 266);
    ctx.font = '800 32px "JetBrains Mono", monospace';
    ctx.fillText('Model: YF-S201', w / 2, 312);
    ctx.font = '600 25px "Inter", sans-serif';
    ctx.fillText('working range: 1-30L/min', w / 2, 354);
    ctx.fillText('pressure: ≤ 1.75 MPa', w / 2, 392);
  });
  const stickerMat = new THREE.MeshStandardMaterial({ map: stickerTex, roughness: 0.3, transparent: true, opacity: 1.0 });
  const sticker = new THREE.Mesh(new THREE.CircleGeometry(0.64, 40), stickerMat);
  sticker.rotation.x = -Math.PI / 2;
  sticker.position.y = 0.616;
  g.add(sticker);

  // 4 corner screw bosses + shiny chrome Phillips pan-head screws (exact 45° match!)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bx = Math.cos(a) * 0.86;
    const bz = Math.sin(a) * 0.86;
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.94, 20), bodyMat);
    boss.position.set(bx, 0.04, bz); g.add(boss);
    const screw = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), chromeMat);
    screw.position.set(bx, 0.51, bz); g.add(screw);
    const sl1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.032), new THREE.MeshBasicMaterial({ color: 0x374151 }));
    sl1.position.set(bx, 0.64, bz);
    const sl2 = sl1.clone(); sl2.rotation.y = Math.PI / 2;
    g.add(sl1, sl2);
  }

  // --- Internal spinning 6-blade water turbine rotor (vividly revealed on Cutaway!) ---
  const rotor = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 20), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));
  rotor.add(hub);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 });
  for (let i = 0; i < 6; i++) {
    const ba = (i / 6) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.055), bladeMat);
    blade.position.set(Math.cos(ba) * 0.38, 0, Math.sin(ba) * 0.38);
    blade.rotation.y = -ba;
    rotor.add(blade);
  }
  // Tiny embedded magnet riding on one blade!
  const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.09, 16), chromeMat);
  mag.position.set(0.54, 0.14, 0);
  rotor.add(mag);
  rotor.position.y = 0.05;
  g.add(rotor);

  // --- Opposite G1/2" externally-threaded inlet (LEFT) & outlet (RIGHT) spigots ---
  [-1.22, 1.22].forEach((sx) => {
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.48, 32), bodyMat);
    neck.rotation.z = Math.PI / 2; neck.position.set(sx * 0.85, -0.04, 0); g.add(neck);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.68, 36), threadMat);
    pipe.rotation.z = Math.PI / 2; pipe.position.set(sx, -0.04, 0); pipe.castShadow = true; g.add(pipe);
    // Dark hollow water bore hole
    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.29, 28), new THREE.MeshBasicMaterial({ color: 0x05080f }));
    bore.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
    bore.position.set(sx + Math.sign(sx) * 0.345, -0.04, 0);
    g.add(bore);
  });

  // --- Practical Clear Vinyl Inlet/Outlet Hoses + Animated Scrolling Water Flow Stream! ---
  const flowTex = makeCanvasTex(256, 128, (ctx, w, h) => {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#0284c7');
    gr.addColorStop(0.5, '#38bdf8');
    gr.addColorStop(1, '#0284c7');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
    // Crisp aerated white/cyan liquid velocity streaks
    for (let i = 0; i < 16; i++) {
      const x = (i * 37) % w;
      const y = (i * 29) % h;
      const len = 30 + (i % 4) * 18;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(224,242,254,0.72)' : 'rgba(125,211,252,0.45)';
      ctx.fillRect(x, y, len, 6 + (i % 3) * 2);
      if (x + len > w) ctx.fillRect(x - w, y, len, 6 + (i % 3) * 2);
    }
  }, { repeatX: 2, repeatY: 1 });
  flowTex.wrapS = THREE.RepeatWrapping;
  flowTex.wrapT = THREE.RepeatWrapping;

  const streamMat = new THREE.MeshPhysicalMaterial({
    map: flowTex,
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.78,
    roughness: 0.08,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const hoseMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.22,
    roughness: 0.1,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Left inlet & right outlet clear vinyl hoses + solid animated water column inside!
  [-2.22, 2.22].forEach((hx) => {
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1.48, 28, 1, false), streamMat);
    stream.rotation.z = Math.PI / 2;
    stream.position.set(hx, -0.04, 0);
    g.add(stream);

    const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.50, 28, 1, true), hoseMat);
    hose.rotation.z = Math.PI / 2;
    hose.position.set(hx, -0.04, 0);
    g.add(hose);
  });

  // Subtle swirling water ring visible inside chamber on Cutaway!
  const swirlMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
  const swirl = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.76, 36), swirlMat);
  swirl.rotation.x = -Math.PI / 2;
  swirl.position.y = -0.14;
  g.add(swirl);

  // --- Clean non-overlapping 3-wire cable ending cleanly BEFORE connector so Red/Yellow/Black wires bridge in! ---
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x18191d, roughness: 0.46 });
  const coilPts = [
    new THREE.Vector3(0.48, 0.04, 0.74),
    new THREE.Vector3(0.95, 0.02, 1.12),
    new THREE.Vector3(1.42, -0.34, 1.38),
    new THREE.Vector3(1.12, -0.78, 1.24),
    new THREE.Vector3(0.66, -0.66, 1.06),
    new THREE.Vector3(0.86, -0.32, 1.14),
    new THREE.Vector3(1.24, -0.28, 1.26), // cable jacket mouth stops cleanly left of connector!
  ];
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 68, 0.072, 12, false), cableMat);
  cable.castShadow = true;
  g.add(cable);
  // Crisp flat cap ring closing the stripped black jacket mouth
  const mouthCap = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.03, 14), new THREE.MeshStandardMaterial({ color: 0x111215, roughness: 0.7 }));
  mouthCap.rotation.z = Math.PI / 2;
  mouthCap.position.set(1.24, -0.28, 1.26);
  g.add(mouthCap);

  // --- Realistic 3-Bay Female JST-SM Connector Plug (matches close-up inset photo 1-to-1!) ---
  const smGrp = new THREE.Group();
  const smMat = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.46, metalness: 0.08 });
  const cavityMat = new THREE.MeshBasicMaterial({ color: 0x05070b });
  const crimpMat = makeBrushedMat('#d8dee6', 0.2, 0.94);

  // Rear solid wire-crimp body block (connects to Red/Yellow/Black wires on -X)
  const smRear = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 0.22), smMat);
  smRear.position.set(-0.14, 0, 0);
  smRear.castShadow = true;
  smGrp.add(smRear);

  // Top/bottom shell walls & 4 vertical divider ribs creating 3 OPEN female pin bays facing +X!
  [-0.10, 0.10].forEach((cz) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.56, 0.035), smMat);
    wall.position.set(0.15, 0, cz); smGrp.add(wall);
  });
  [-0.26, -0.085, 0.085, 0.26].forEach((cy) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.038, 0.22), smMat);
    rib.position.set(0.15, cy, 0); smGrp.add(rib);
  });
  // Top-center raised latching tab ridge & signature side retention wing ears!
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.06), smMat);
  latch.position.set(0.0, 0, 0.13); smGrp.add(latch);
  [-0.31, 0.31].forEach((wy) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.16), smMat);
    wing.position.set(0.02, wy, 0); wing.rotation.z = wy > 0 ? -0.18 : 0.18; smGrp.add(wing);
  });

  // 3 recessed dark female cavity bays + shiny metallic silver internal socket terminals!
  const wireColors = [0xef4444, 0xfacc15, 0x18181b]; // Red VCC, Yellow SIG, Black GND
  const cOrigin = coilPts[coilPts.length - 1];
  const smPos = new THREE.Vector3(1.88, -0.28, 1.26);
  smGrp.position.copy(smPos);
  g.add(smGrp);

  [-0.172, 0.0, 0.172].forEach((bayY, i) => {
    // Dark hollow socket cavity
    const cav = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.135, 0.15), cavityMat);
    cav.position.set(0.14, bayY, 0); smGrp.add(cav);
    // Visible metallic silver female terminal clip rails inside each open slot!
    const clipTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.028), crimpMat);
    clipTop.position.set(0.16, bayY, 0.045); smGrp.add(clipTop);
    const clipBot = clipTop.clone();
    clipBot.position.z = -0.045; smGrp.add(clipBot);

    // Separated colored wire cleanly bridging from black jacket mouth -> rear crimp slot!
    const wEnd = smPos.clone().add(new THREE.Vector3(-0.26, bayY * 0.92, 0));
    const wMid = cOrigin.clone().lerp(wEnd, 0.5).add(new THREE.Vector3(0, bayY * 0.35, 0));
    const wt = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([cOrigin.clone(), wMid, wEnd]), 14, 0.028, 8, false),
      new THREE.MeshStandardMaterial({ color: wireColors[i], roughness: 0.42 })
    );
    g.add(wt);

    // Spaced clickable hotspot right in front of each open female port bay!
    const pObj = SENSORS.flow.pins[i];
    if (pObj) hotspots.push(addPinHotspot(smGrp, [0.40, bayY, 0], pObj, pObj.col));
  });

  // Gentle top-down presentation tilt so the iconic "Sea / YF-S201" sticker & threads pop!
  g.rotation.x = 0.52;
  g.position.set(0.0, 0.08, -0.18);
  scene.add(g);

  let lpm = 12;
  let cutaway = false;
  return {
    setFlow(val) { lpm = val; },
    setCutaway(on) { cutaway = on; },
    tick(t, dt, reduced) {
      const targetOp = cutaway ? 0.20 : 1.0;
      lidMat.opacity = THREE.MathUtils.lerp(lidMat.opacity, targetOp, 0.1);
      stickerMat.opacity = THREE.MathUtils.lerp(stickerMat.opacity, cutaway ? 0.14 : 1.0, 0.1);
      bodyMat.opacity = THREE.MathUtils.lerp(bodyMat.opacity, cutaway ? 0.38 : 1.0, 0.1);
      lidMat.depthWrite = !cutaway;
      stickerMat.depthWrite = !cutaway;

      const frac = lpm / 30;
      streamMat.opacity = lpm > 0 ? 0.58 + frac * 0.32 : 0.22;
      swirlMat.opacity = cutaway && lpm > 0 ? 0.35 + frac * 0.3 : 0.0;

      if (!reduced) {
        rotor.rotation.y += dt * (lpm * 0.58);
        // Smoothly scroll liquid velocity streaks along X (left inlet -> right outlet)!
        flowTex.offset.x -= dt * (lpm * 0.12);
        swirl.rotation.z -= dt * (lpm * 0.32);
        g.rotation.y = Math.sin(t * 0.30) * 0.20;
      }
    },
  };
}

/** 21. ZP4510 Vertical PP Float Water Level Sensor — exact 1:1 stem, hex nut, O-ring, yellow coil & live tank */
export function buildWaterLevel(scene, hotspots) {
  const g = new THREE.Group();

  // Pale ice-blue polypropylene (PP) material matching reference photo
  const ppMat = new THREE.MeshPhysicalMaterial({ color: 0xcbe0eb, roughness: 0.44, clearcoat: 0.18, transparent: true, opacity: 1.0 });
  const floatMat = new THREE.MeshPhysicalMaterial({ color: 0xc2dce9, roughness: 0.42, clearcoat: 0.22, transparent: true, opacity: 1.0 });

  // White fine thread texture for top M10 mounting stub
  const wThMap = makeCanvasTex(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#dce7ee'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 18) {
      const gr = ctx.createLinearGradient(0, y, 0, y + 18);
      gr.addColorStop(0, '#94a3b8'); gr.addColorStop(0.5, '#f8fafc'); gr.addColorStop(1, '#94a3b8');
      ctx.fillStyle = gr; ctx.fillRect(0, y, w, 18);
    }
  });
  const wThBump = makeCanvasTex(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#606060'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 18) {
      const gr = ctx.createLinearGradient(0, y, 0, y + 18);
      gr.addColorStop(0, '#000'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, '#000');
      ctx.fillStyle = gr; ctx.fillRect(0, y, w, 18);
    }
  }, { linear: true });

  // --- Central Vertical PP Stem ---
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 2.25, 28), ppMat);
  stem.position.y = 0.0; stem.castShadow = true;
  g.add(stem);

  // Top M10 threaded mounting stud
  const threadStub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.175, 0.56, 28),
    new THREE.MeshStandardMaterial({ map: wThMap, bumpMap: wThBump, bumpScale: 0.032, roughness: 0.45 })
  );
  threadStub.position.y = 1.38;
  g.add(threadStub);

  // Brick-red silicone O-ring sealing washer right above hex nut (exact photo match!)
  const oRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.21, 0.048, 16, 32),
    new THREE.MeshStandardMaterial({ color: 0x9f2c22, roughness: 0.58 })
  );
  oRing.rotation.x = Math.PI / 2;
  oRing.position.y = 1.12;
  g.add(oRing);

  // Matching pale-blue hex mounting nut with real center bore
  const hex = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 0.34, y = Math.sin(a) * 0.34;
    if (i === 0) hex.moveTo(x, y); else hex.lineTo(x, y);
  }
  hex.closePath();
  const hHole = new THREE.Path(); hHole.absarc(0, 0, 0.16, 0, Math.PI * 2, true); hex.holes.push(hHole);
  const nut = new THREE.Mesh(
    new THREE.ExtrudeGeometry(hex, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 }),
    ppMat
  );
  nut.rotation.x = Math.PI / 2;
  nut.position.y = 1.06;
  nut.castShadow = true;
  g.add(nut);

  // Bottom snap-in notched retainer clip washer!
  const clip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.08, 32, 1, false, 0.35, Math.PI * 2 - 0.7),
    ppMat
  );
  clip.position.y = -0.96;
  g.add(clip);
  const capEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.145, 0.12, 24), ppMat);
  capEnd.position.y = -1.14; g.add(capEnd);

  // --- Internal Cutaway Detail: Glass Magnetic Reed Switch inside stem! ---
  const reed = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.56, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65, roughness: 0.08, clearcoat: 1 })
  );
  reed.add(glass);
  const contactMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const cTop = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.02), contactMat); cTop.position.set(0.012, 0.12, 0); reed.add(cTop);
  const cBot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.02), contactMat); cBot.position.set(-0.012, -0.12, 0); reed.add(cBot);
  reed.position.y = 0.28;
  g.add(reed);

  // --- Buoyant Cylindrical PP Float Collar + Internal Magnet Ring (moves with water!) ---
  const floatGrp = new THREE.Group();
  const fPts = [
    new THREE.Vector2(0.155, -0.34), new THREE.Vector2(0.38, -0.34),
    new THREE.Vector2(0.45, -0.22), new THREE.Vector2(0.45, 0.30),
    new THREE.Vector2(0.39, 0.38), new THREE.Vector2(0.155, 0.38),
  ];
  const fBody = new THREE.Mesh(new THREE.LatheGeometry(fPts, 40), floatMat);
  fBody.castShadow = true;
  floatGrp.add(fBody);
  const magRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.045, 12, 28),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.35 })
  );
  magRing.rotation.x = Math.PI / 2;
  magRing.position.y = 0.16;
  floatGrp.add(magRing);
  floatGrp.position.y = 0.0;
  g.add(floatGrp);

  // --- Coiled Signature Bright YELLOW 2-Wire Cable completely OUTSIDE the beaker (x ≥ 1.39)! ---
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42 });
  [-0.04, 0.04].forEach((ox, idx) => {
    const coilPts = [];
    const turns = 2.0;
    const steps = 72;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const a = f * Math.PI * 2 * turns - Math.PI;
      const r = 0.52 + idx * 0.035;
      coilPts.push(new THREE.Vector3(1.92 + Math.cos(a) * r, 0.92 + Math.sin(a) * r, ox * 1.4 + f * 0.08));
    }
    // Exit straight UP out of stem -> arch over beaker lip -> coil cleanly at x = 1.92!
    const fullCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ox, 1.62, 0),
      new THREE.Vector3(ox + 0.08, 2.08, 0),
      new THREE.Vector3(0.95, 2.12, ox),
      new THREE.Vector3(1.42, 1.65, ox),
      ...coilPts,
      new THREE.Vector3(2.38 + idx * 0.14, 0.18, 0.12),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(fullCurve, 128, 0.028, 8, false), yellowMat);
    tube.castShadow = true;
    g.add(tube);

    // Bare tinned copper stripped wire tip hanging clearly outside beaker
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 8), tinMat());
    tip.position.set(2.38 + idx * 0.14, 0.02, 0.12);
    g.add(tip);
    const pObj = SENSORS.water.pins[idx];
    if (pObj) hotspots.push(addPinHotspot(g, [2.38 + idx * 0.14, -0.18, 0.12], pObj, pObj.col));
  });

  // --- Realistic Graduated Borosilicate Lab Beaker (thick base + pouring lip + mL scale!) ---
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.20,
    roughness: 0.06,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beakerPts = [
    new THREE.Vector2(0.0, -1.30),
    new THREE.Vector2(1.02, -1.30),
    new THREE.Vector2(1.08, -1.20),
    new THREE.Vector2(1.08, 0.86),
    new THREE.Vector2(1.18, 0.96), // flared pouring rim lip
    new THREE.Vector2(1.13, 0.98),
    new THREE.Vector2(1.03, 0.86),
    new THREE.Vector2(1.03, -1.20),
    new THREE.Vector2(0.0, -1.20),
  ];
  const beaker = new THREE.Mesh(new THREE.LatheGeometry(beakerPts, 48), glassMat);
  g.add(beaker);

  // Printed white mL graduation markings on beaker front wall!
  const gradTex = makeCanvasTex(512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(248,250,252,0.78)';
    ctx.fillStyle = 'rgba(248,250,252,0.85)';
    ctx.lineWidth = 4;
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    [500, 400, 300, 200, 100].forEach((ml, i) => {
      const y = 32 + i * 48;
      ctx.beginPath(); ctx.moveTo(w * 0.42, y); ctx.lineTo(w * 0.50, y); ctx.stroke();
      ctx.fillText(`${ml} mL`, w * 0.52, y + 7);
    });
  });
  const gradWrap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.09, 1.09, 1.92, 48, 1, true, -Math.PI * 0.35, Math.PI * 0.7),
    new THREE.MeshBasicMaterial({ map: gradTex, transparent: true, depthWrite: false })
  );
  gradWrap.position.y = -0.22;
  g.add(gradWrap);

  // Rising Translucent Cyan Water + Crisp Meniscus Highlight Ring!
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.38,
    roughness: 0.08,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1.01, 1.01, 1.0, 44), waterMat);
  water.position.y = -0.7;
  g.add(water);

  const meniscus = new THREE.Mesh(
    new THREE.TorusGeometry(1.00, 0.022, 10, 44),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.75 })
  );
  meniscus.rotation.x = Math.PI / 2;
  meniscus.position.y = -0.2;
  g.add(meniscus);

  g.position.set(-0.52, -0.1, 0);
  scene.add(g);

  let level = 55;
  let cutaway = false;
  let curFloatY = -0.1;
  return {
    setLevel(pct) {
      level = pct;
      const frac = pct / 100;
      const wH = Math.max(0.08, frac * 1.92);
      water.scale.y = wH;
      water.position.y = -1.19 + wH / 2;
      meniscus.position.y = -1.19 + wH;
      const full = pct >= 65;
      contactMat.color.setHex(full ? 0x4ade80 : 0xfacc15);
      cTop.rotation.z = full ? -0.1 : 0.05;
      cBot.rotation.z = full ? -0.1 : 0.05;
    },
    setCutaway(on) { cutaway = on; },
    tick(t, _dt, reduced) {
      const targetY = THREE.MathUtils.lerp(-0.56, 0.56, level / 100);
      curFloatY = THREE.MathUtils.lerp(curFloatY, targetY, 0.12);
      floatGrp.position.y = curFloatY + (reduced ? 0 : Math.sin(t * 2.6) * 0.025);

      const op = cutaway ? 0.28 : 1.0;
      ppMat.opacity = THREE.MathUtils.lerp(ppMat.opacity, op, 0.1);
      floatMat.opacity = THREE.MathUtils.lerp(floatMat.opacity, cutaway ? 0.26 : 1.0, 0.1);
      ppMat.depthWrite = !cutaway;
      floatMat.depthWrite = !cutaway;
      if (!reduced) g.rotation.y = Math.sin(t * 0.34) * 0.22;
    },
  };
}

/** 22. Analog pH Meter V1.1 — zero-overlap bench layout + real Lift → Slide → Dip beaker animation! */
export function buildPh(scene, hotspots) {
  const g = new THREE.Group();
  const chromeMat = makeBrushedMat('#e2e8f0', 0.16, 0.96);

  // Shared bench floor height so board AND tray sit cleanly side-by-side (ZERO intersection!)
  const BENCH_Y = -0.82;

  // --- 1. FRONT-LEFT: Matte-Black "pH meter V1.1" Signal Board (completely clear of beakers!) ---
  const boardPair = makePcbPair('#18191d', '', '', {
    w: 768, h: 520,
    edgeBorder: false,
    traceHex: 'rgba(148,163,184,0.16)',
    extraDraw: (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 36px "JetBrains Mono", monospace';
      ctx.fillText('pH meter', w * 0.56, h * 0.84);
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.fillText('V1.1', w * 0.62, h * 0.92);
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.fillText('PWR', w * 0.72, h * 0.18);
      ctx.fillStyle = '#fef9c3';
      ctx.fillText('A  +  -', w * 0.92, h * 0.52);
    },
  });
  const boardGrp = new THREE.Group();
  const pcb = makePcbBoard(2.15, 1.48, 0.12, boardPair, null, 0x111216);
  boardGrp.add(pcb);

  addMountingHole(boardGrp, 0.86, 0.52, 0.064, 0.15, 0.09);
  addMountingHole(boardGrp, 0.86, -0.52, 0.064, 0.15, 0.09);

  // White right-angle BNC socket + shiny chrome plug exiting LEFT edge
  const bncBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.60, 0.56),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.34 })
  );
  bncBlock.position.set(-0.68, 0.14, 0.34); bncBlock.castShadow = true; boardGrp.add(bncBlock);
  const bncNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.38, 24), chromeMat);
  bncNeck.rotation.z = Math.PI / 2; bncNeck.position.set(-1.18, 0.14, 0.34); boardGrp.add(bncNeck);
  const bncPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.46, 24), makeBrushedMat('#d8dee6', 0.22, 0.95));
  bncPlug.rotation.z = Math.PI / 2; bncPlug.position.set(-1.56, 0.14, 0.34); bncPlug.castShadow = true; boardGrp.add(bncPlug);
  const bncBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.50, 20), new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.6 }));
  bncBoot.rotation.z = Math.PI / 2; bncBoot.position.set(-2.02, 0.14, 0.34); boardGrp.add(bncBoot);

  const pot = makeBlueTrimpot3296(0.62);
  pot.position.set(-0.16, 0.34, 0.22); boardGrp.add(pot);
  const ic1 = makeSmdIc(0.36, 0.25, 0.085, 4, 'TLC', '4502'); ic1.position.set(-0.24, -0.34, 0.10); boardGrp.add(ic1);
  const ic2 = makeSmdIc(0.32, 0.22, 0.085, 4, '7660', ''); ic2.position.set(0.32, 0.26, 0.10); boardGrp.add(ic2);
  const ic3 = makeSmdIc(0.32, 0.22, 0.085, 4, 'LM', ''); ic3.position.set(0.26, -0.28, 0.10); boardGrp.add(ic3);
  [[-0.60, -0.42], [0.0, 0.02], [0.54, 0.04], [0.60, -0.30]].forEach(([rx, ry], i) => {
    const p = makeSmdPart(i % 2 === 0 ? 'cap' : 'res', 1.15); p.position.set(rx, ry, 0.088); boardGrp.add(p);
  });
  const pwrLed = makeSmdLed(0x22c55e, true);
  pwrLed.group.scale.setScalar(1.15); pwrLed.group.position.set(0.54, 0.52, 0.088); boardGrp.add(pwrLed.group);

  // Cream-white 3-pin JST PH2.0 shrouded connector + clickable hotspots
  const jst = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.54, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xf5f0e1, roughness: 0.36 })
  );
  jst.position.set(0.90, 0.0, 0.17); boardGrp.add(jst);
  SENSORS.ph.pins.forEach((p, i) => {
    const py = 0.16 - i * 0.16;
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.042, 0.042), tinMat());
    pin.position.set(1.08, py, 0.17); boardGrp.add(pin);
    hotspots.push(addPinHotspot(boardGrp, [1.34, py, 0.17], p, p.col));
  });

  // Lie board cleanly flat at FRONT-LEFT on bench (completely away from the beakers!)
  boardGrp.position.set(-1.35, BENCH_Y + 0.08, 0.88);
  boardGrp.rotation.x = -Math.PI / 2 + 0.22;
  boardGrp.rotation.y = 0.18;
  boardGrp.updateMatrix();
  g.add(boardGrp);

  // --- 2. REAR-RIGHT: 3 Calibration Solution Beakers on Dark Acrylic Sliding Lab Tray ---
  const PROBE_X = 1.15;
  const PROBE_Z = -0.35;
  const tray = new THREE.Group();
  const glassBeakerMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.22,
    roughness: 0.06,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const bPts = [
    new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.46, 0.07), new THREE.Vector2(0.46, 0.96),
    new THREE.Vector2(0.51, 1.02), new THREE.Vector2(0.48, 1.03),
    new THREE.Vector2(0.43, 0.96), new THREE.Vector2(0.43, 0.07),
    new THREE.Vector2(0.0, 0.07),
  ];
  const beakerGeo = new THREE.LatheGeometry(bPts, 32);

  const makeBeaker = (x, title, sub, hex) => {
    const bg = new THREE.Group();
    bg.add(new THREE.Mesh(beakerGeo, glassBeakerMat));

    const liqMat = new THREE.MeshPhysicalMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.14,
      transparent: true,
      opacity: 0.60,
      roughness: 0.08,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.415, 0.415, 0.68, 28), liqMat);
    liq.position.y = 0.42;
    bg.add(liq);

    const lblTex = makeCanvasTex(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = hex; ctx.fillRect(0, 0, w, 24);
      ctx.fillStyle = '#18181b';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 36px "JetBrains Mono", monospace';
      ctx.fillText(title, w / 2, h * 0.48);
      ctx.fillStyle = '#475569';
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillText(sub, w / 2, h * 0.78);
    });
    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(0.47, 0.47, 0.36, 28, 1, true, -0.78, 1.56),
      new THREE.MeshBasicMaterial({ map: lblTex })
    );
    label.position.y = 0.38;
    bg.add(label);

    bg.position.set(x, 0, 0);
    tray.add(bg);
    return { liqMat };
  };

  const bSpacing = 1.18;
  const acidB = makeBeaker(-bSpacing, 'ACID', 'pH 4.0', '#ef4444');
  const neutB = makeBeaker(0, 'NEUTRAL', 'pH 7.0', '#22c55e');
  const baseB = makeBeaker(bSpacing, 'BASE', 'pH 10.0', '#3b82f6');

  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(3.68, 0.08, 1.14),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.3 })
  );
  basePlate.position.y = -0.04;
  tray.add(basePlate);

  // Tray rests flat on bench BEHIND/RIGHT of the signal board (ZERO overlap!)
  tray.position.set(PROBE_X, BENCH_Y + 0.08, PROBE_Z);
  g.add(tray);

  // --- 3. VERTICAL TURQUOISE GLASS pH ELECTRODE (straight UP/DOWN inside active beaker!) ---
  const probeGrp = new THREE.Group();
  // Top stepped white strain-relief cap
  const wCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.22, 0.56, 28),
    new THREE.MeshStandardMaterial({ color: 0xf0ece0, roughness: 0.38 })
  );
  wCap.position.y = 1.48; wCap.castShadow = true; probeGrp.add(wCap);
  const wCapStep = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.19, 0.22, 24),
    new THREE.MeshStandardMaterial({ color: 0xe6e1d3, roughness: 0.42 })
  );
  wCapStep.position.y = 1.85; probeGrp.add(wCapStep);

  // Glossy translucent turquoise-blue vertical glass barrel
  const blueGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.72,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const bodyTube = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.92, 32), blueGlassMat);
  bodyTube.position.y = 0.26; bodyTube.castShadow = true; probeGrp.add(bodyTube);

  // Internal silver sensing rod
  const innerRod = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 1.98, 16), chromeMat);
  innerRod.position.y = 0.24; probeGrp.add(innerRod);

  // Clear knurled collar ring + lower open guard
  const blackGasket = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 28), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 }));
  blackGasket.position.y = -0.34; probeGrp.add(blackGasket);
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.24, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.58, roughness: 0.22, clearcoat: 0.9 })
  );
  collar.position.y = -0.50; probeGrp.add(collar);

  // Glowing spherical glass pH sensing bulb at bottom tip (y = -0.78 local)
  const bulbMat = new THREE.MeshPhysicalMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.55,
    roughness: 0.08,
    clearcoat: 1.0,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.125, 24, 24), bulbMat);
  bulb.position.y = -0.76; probeGrp.add(bulb);

  const DIP_Y = BENCH_Y + 0.08 + 1.12;   // bulb sits cleanly at y ≈ -0.38 inside beaker liquid!
  const LIFT_Y = BENCH_Y + 0.08 + 2.08;  // bulb clears top beaker rim (1.03) with generous air gap!
  probeGrp.position.set(PROBE_X, DIP_Y, PROBE_Z);
  g.add(probeGrp);

  // --- 4. Smooth Overhead Black Coax Cable (dynamically follows vertical probe lift cleanly!) ---
  const bncExit = new THREE.Vector3(-2.28, 0.14, 0.34).applyMatrix4(boardGrp.matrix);
  const coaxMat = new THREE.MeshStandardMaterial({ color: 0x18191d, roughness: 0.45 });
  const buildCoaxGeo = (py) => {
    const pTop = new THREE.Vector3(PROBE_X, py + 1.94, PROBE_Z);
    const pts = [
      bncExit,
      bncExit.clone().add(new THREE.Vector3(-0.45, 0.25, -0.10)),
      new THREE.Vector3(-2.35, 1.45, -0.45),
      new THREE.Vector3(-0.45, Math.max(py + 2.45, 2.55), -0.65),
      new THREE.Vector3(PROBE_X, py + 2.38, PROBE_Z),
      pTop,
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, 0.058, 10, false);
  };
  const coaxMesh = new THREE.Mesh(buildCoaxGeo(DIP_Y), coaxMat);
  coaxMesh.castShadow = true;
  g.add(coaxMesh);

  g.position.set(0.0, 0.15, 0.0);
  scene.add(g);

  // --- 3-Stage Animation State Machine: DIPPED -> LIFT -> SLIDE -> DIP! ---
  let targetTrayX = PROBE_X;
  let curTrayX = PROBE_X;
  let curProbeY = DIP_Y;
  let phase = 'idle'; // 'lift' | 'slide' | 'dip' | 'idle'
  let lastProbeY = DIP_Y;

  return {
    setPh(ph) {
      const hue = THREE.MathUtils.clamp((ph / 14) * 0.78, 0, 0.78);
      bulbMat.color.setHSL(hue, 0.9, 0.5);
      bulbMat.emissive.setHSL(hue, 0.95, 0.35);

      const offset = ph < 5.5 ? bSpacing : (ph > 8.5 ? -bSpacing : 0);
      const nextX = PROBE_X + offset;
      if (Math.abs(nextX - targetTrayX) > 0.05) {
        targetTrayX = nextX;
        phase = 'lift'; // ALWAYS lift vertically BEFORE sliding the beaker tray!
      }

      acidB.liqMat.emissiveIntensity = ph < 5.5 ? 0.58 : 0.08;
      neutB.liqMat.emissiveIntensity = (ph >= 5.5 && ph <= 8.5) ? 0.58 : 0.08;
      baseB.liqMat.emissiveIntensity = ph > 8.5 ? 0.58 : 0.08;
    },
    tick(t, _dt, reduced) {
      if (reduced) {
        curTrayX = targetTrayX;
        curProbeY = DIP_Y;
        phase = 'idle';
      } else if (phase === 'lift') {
        curProbeY = THREE.MathUtils.lerp(curProbeY, LIFT_Y, 0.18);
        if (Math.abs(curProbeY - LIFT_Y) < 0.04) phase = 'slide';
      } else if (phase === 'slide') {
        curTrayX = THREE.MathUtils.lerp(curTrayX, targetTrayX, 0.15);
        if (Math.abs(curTrayX - targetTrayX) < 0.03) {
          curTrayX = targetTrayX;
          phase = 'dip';
        }
      } else if (phase === 'dip') {
        curProbeY = THREE.MathUtils.lerp(curProbeY, DIP_Y, 0.16);
        if (Math.abs(curProbeY - DIP_Y) < 0.02) {
          curProbeY = DIP_Y;
          phase = 'idle';
        }
      }

      tray.position.x = curTrayX;
      probeGrp.position.y = curProbeY;
      if (Math.abs(curProbeY - lastProbeY) > 0.008) {
        const oldGeo = coaxMesh.geometry;
        coaxMesh.geometry = buildCoaxGeo(curProbeY);
        oldGeo.dispose();
        lastProbeY = curProbeY;
      }
      if (!reduced) g.rotation.y = Math.sin(t * 0.22) * 0.12;
    },
  };
}
