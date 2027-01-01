import * as THREE from 'three';
import { makeIcLabelTex, makeBrushedMetalPair } from './textures.js';

/** Shared realistic PBR electronics material factory */
export const goldMat = () => new THREE.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.2, metalness: 0.94 });
export const tinMat = () => new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.22, metalness: 0.92 });
export const brassMat = () => new THREE.MeshStandardMaterial({ color: 0xd9a13b, roughness: 0.24, metalness: 0.9 });
export const copperMat = () => new THREE.MeshStandardMaterial({ color: 0xc26a3b, roughness: 0.26, metalness: 0.88 });
export const darkEpoxyMat = () => new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.42, metalness: 0.14 });
export const fr4EdgeMat = () => new THREE.MeshStandardMaterial({ color: 0x9b8c59, roughness: 0.65, metalness: 0.05 });

export function makeBrushedMat(base = '#dce2ea', roughness = 0.22, metalness = 0.94) {
  const { map, bumpMap } = makeBrushedMetalPair({ base });
  return new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 0.012, roughness, metalness });
}

/** Realistic FR4 PCB slab with authentic tan fiberglass edges & front/back solder-mask maps */
export function makePcbBoard(w, h, d, frontPair, backPair = null, backHex = 0x1e3a8a) {
  const edge = fr4EdgeMat();
  const frontMat = new THREE.MeshStandardMaterial({
    map: frontPair.map,
    bumpMap: frontPair.bumpMap,
    bumpScale: 0.008,
    roughness: 0.34,
    metalness: 0.12,
  });
  const backMat = backPair
    ? new THREE.MeshStandardMaterial({
      map: backPair.map,
      bumpMap: backPair.bumpMap,
      bumpScale: 0.008,
      roughness: 0.36,
      metalness: 0.12,
    })
    : new THREE.MeshStandardMaterial({ color: backHex, roughness: 0.42, metalness: 0.1 });

  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    [edge, edge, edge, edge, frontMat, backMat]
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Plated mounting hole (ENIG gold pad ring + dark bore) */
export function addMountingHole(parent, x, y, zFront = 0.072, outerR = 0.14, holeR = 0.085) {
  const pad = new THREE.Mesh(new THREE.RingGeometry(holeR, outerR, 24), goldMat());
  pad.position.set(x, y, zFront + 0.003);
  pad.material.side = THREE.DoubleSide;
  parent.add(pad);
  const padBack = pad.clone();
  padBack.position.z = -zFront - 0.003;
  parent.add(padBack);
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(holeR, holeR, zFront * 2 + 0.008, 20), new THREE.MeshBasicMaterial({ color: 0x05080f }));
  bore.rotation.x = Math.PI / 2;
  bore.position.set(x, y, 0);
  parent.add(bore);
}

/** SOIC surface-mount IC with laser-etched marking + silver gull-wing legs */
export function makeSmdIc(w, h, d, pinsPerSide = 4, line1 = 'LM393', line2 = '') {
  const grp = new THREE.Group();
  const topTex = makeIcLabelTex(line1, line2);
  const sideMat = darkEpoxyMat();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    [sideMat, sideMat, sideMat, sideMat, new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.42, metalness: 0.12 }), sideMat]
  );
  body.castShadow = true;
  grp.add(body);

  const legMat = tinMat();
  const span = w * 0.78;
  for (let i = 0; i < pinsPerSide; i++) {
    const px = pinsPerSide === 1 ? 0 : -span / 2 + (i / (pinsPerSide - 1)) * span;
    [-1, 1].forEach((side) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(Math.min(0.055, span / (pinsPerSide * 2.1)), 0.095, 0.03), legMat);
      leg.position.set(px, side * (h / 2 + 0.035), -d / 2 + 0.018);
      grp.add(leg);
    });
  }
  return grp;
}

/** 0805 SMD resistor or MLCC ceramic capacitor */
export function makeSmdPart(type = 'res', scale = 1) {
  const g = new THREE.Group();
  const bodyCol = type === 'cap' ? 0xb88c58 : 0x18181b;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.11 * scale, 0.065 * scale, 0.05 * scale), new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.45 }));
  g.add(body);
  const capMat = tinMat();
  [-0.062 * scale, 0.062 * scale].forEach((cx) => {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.032 * scale, 0.068 * scale, 0.054 * scale), capMat);
    cap.position.x = cx;
    g.add(cap);
  });
  return g;
}

/** SMD status LED with metallic pads + glowing center die */
export function makeSmdLed(colorHex = 0x22c55e, on = true) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }));
  g.add(base);
  const mat = new THREE.MeshStandardMaterial({
    color: on ? colorHex : 0x475569,
    emissive: on ? colorHex : 0x000000,
    emissiveIntensity: on ? 1.6 : 0,
    roughness: 0.15,
  });
  const die = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.065, 0.045), mat);
  die.position.z = 0.025;
  g.add(die);
  return { group: g, mat };
}

/** Iconic square blue single-turn top-adjust trimmer pot (3302 / 103) with recessed cross wiper */
export function makeBlueCrossTrimpot(scale = 1) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.62 * scale, 0.62 * scale, 0.19 * scale),
    new THREE.MeshStandardMaterial({ color: 0x2155b8, roughness: 0.42, metalness: 0.06 })
  );
  base.castShadow = true;
  g.add(base);

  // Subtle recessed circular collar ring
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24 * scale, 0.24 * scale, 0.03 * scale, 28),
    new THREE.MeshStandardMaterial({ color: 0x1a4498, roughness: 0.48 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.z = 0.095 * scale;
  g.add(collar);

  // Inner metallic silver wiper disc visible inside cross cutout
  const metal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165 * scale, 0.165 * scale, 0.032 * scale, 24),
    tinMat()
  );
  metal.rotation.x = Math.PI / 2;
  metal.position.z = 0.098 * scale;
  g.add(metal);

  // Dark Phillips cross recess bars
  const cMat = new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.65 });
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.21 * scale, 0.048 * scale, 0.02 * scale), cMat);
  c1.position.z = 0.118 * scale;
  const c2 = c1.clone();
  c2.rotation.z = Math.PI / 2;
  g.add(c1, c2);

  // Small blue center dot indicator at corner
  const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * scale, 0.022 * scale, 0.02 * scale, 10), new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
  dot.rotation.x = Math.PI / 2;
  dot.position.set(-0.21 * scale, -0.21 * scale, 0.105 * scale);
  g.add(dot);
  return g;
}

/** Iconic Bourns 3296W royal-blue multi-turn trimmer potentiometer with brass slotted screw */
export function makeBlueTrimpot3296(scale = 1) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.56 * scale, 0.56 * scale, 0.34 * scale),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.36, metalness: 0.08 })
  );
  box.castShadow = true;
  g.add(box);
  // Corner embossed ridge
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.58 * scale, 0.58 * scale, 0.06 * scale), new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.4 }));
  lip.position.z = -0.14 * scale;
  g.add(lip);
  // Slotted brass screw head
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * scale, 0.085 * scale, 0.08 * scale, 20), brassMat());
  screw.rotation.x = Math.PI / 2;
  screw.position.set(0.16 * scale, 0.16 * scale, 0.18 * scale);
  g.add(screw);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.14 * scale, 0.022 * scale, 0.02 * scale), darkEpoxyMat());
  slot.position.set(0.16 * scale, 0.16 * scale, 0.22 * scale);
  slot.rotation.z = 0.5;
  g.add(slot);
  return g;
}

/** Iconic HC-SR501 orange cross-slotted rotary trimmer potentiometer */
export function makeOrangeTrimpot() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.18), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.38 }));
  base.castShadow = true;
  g.add(base);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.12, 20), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 }));
  dial.rotation.x = Math.PI / 2;
  dial.position.z = 0.08;
  g.add(dial);
  const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.036, 0.04), new THREE.MeshStandardMaterial({ color: 0x431407 }));
  cross1.position.z = 0.145;
  const cross2 = cross1.clone();
  cross2.rotation.z = Math.PI / 2;
  g.add(cross1, cross2);
  return g;
}

/** Stadium-shaped HC-49S 4.000 MHz quartz crystal oscillator can */
export function makeCrystalHc49() {
  const g = new THREE.Group();
  const mat = makeBrushedMat('#e5e7eb', 0.18, 0.96);
  const s = new THREE.Shape();
  const r = 0.12; const l = 0.18;
  s.absarc(-l, 0, r, Math.PI / 2, -Math.PI / 2, false);
  s.absarc(l, 0, r, -Math.PI / 2, Math.PI / 2, false);
  const can = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 3 }), mat);
  can.castShadow = true;
  g.add(can);
  return g;
}

/** Radial electrolytic capacitor with silver scored K-vent top */
export function makeElectrolyticCap(r = 0.14, h = 0.34, color = 0x111827) {
  const g = new THREE.Group();
  const can = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2 }));
  can.rotation.x = Math.PI / 2;
  can.castShadow = true;
  g.add(can);
  const top = new THREE.Mesh(new THREE.CircleGeometry(r * 0.86, 22), makeBrushedMat('#dbe2ea', 0.22, 0.94));
  top.position.z = h / 2 + 0.002;
  g.add(top);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(r * 0.35, r * 0.12, h * 0.98), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }));
  stripe.position.set(r * 0.86, 0, 0);
  g.add(stripe);
  return g;
}

/** Realistic 2.54mm male pin header strip with black nylon housing & tapered pins */
export function makePinHeader(count, pitch = 0.254, pinLen = 0.56, finish = 'gold') {
  const g = new THREE.Group();
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(count * pitch, 0.17, 0.17),
    new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.55 })
  );
  housing.position.y = -0.02;
  g.add(housing);

  const pMat = finish === 'gold' ? goldMat() : tinMat();
  const solderMat = tinMat();
  const start = -((count - 1) * pitch) / 2;
  for (let i = 0; i < count; i++) {
    const px = start + i * pitch;
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.055, pinLen, 0.055), pMat);
    pin.position.set(px, -pinLen / 2 + 0.08, 0);
    g.add(pin);
    // Tiny conical solder fillet pad on top side
    const fillet = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.07, 14), solderMat);
    fillet.position.set(px, 0.11, 0);
    g.add(fillet);
  }
  return g;
}
