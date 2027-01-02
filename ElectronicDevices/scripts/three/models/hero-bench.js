import * as THREE from 'three';
import { makeBrushedMat, makeCanvasTex, makeLaserEpoxyTex } from '../textures.js';

/** Hero Cluster: 4-Band Resistor + 470µF Cap + Orange LED + DO-41 Diode + TO-92 BJT + DIP-8 IC */
export function buildHeroBench(scene) {
  const g = new THREE.Group();
  const metal = makeBrushedMat('#d1d5db', 0.2, 0.94);

  // Subtle dark solder breadboard base
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.14, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.15 }),
  );
  board.position.y = -0.95;
  g.add(board);

  // 1) Axial 4-band resistor (1 kΩ: brown-black-red-gold)
  const rTex = makeCanvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#d6b485'; ctx.fillRect(0, 0, w, h);
    const bands = [[38, '#78350f'], [78, '#111827'], [118, '#dc2626'], [190, '#eab308']];
    bands.forEach(([x, col]) => { ctx.fillStyle = col; ctx.fillRect(x, 0, 20, h); });
  });
  const res = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.1, 20), new THREE.MeshStandardMaterial({ map: rTex, roughness: 0.45 }));
  res.rotation.z = Math.PI / 2; res.position.set(-1.55, -0.35, 0.45); g.add(res);
  const rLead = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 10), metal);
  rLead.rotation.z = Math.PI / 2; rLead.position.set(-1.55, -0.35, 0.45); g.add(rLead);

  // 2) Blue 470µF electrolytic capacitor
  const cTex = makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1d4ed8'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(30, 0, 32, h);
    ctx.fillStyle = '#fff'; ctx.font = '800 30px monospace'; ctx.textAlign = 'center';
    ctx.fillText('470µF', 160, 74);
  });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.25, 28), new THREE.MeshPhysicalMaterial({ map: cTex, roughness: 0.22, clearcoat: 0.72 }));
  cap.position.set(-1.5, -0.25, -0.45); g.add(cap);
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 24), metal);
  capTop.position.set(-1.5, 0.40, -0.45); g.add(capTop);

  // 3) Translucent glowing amber-orange LED
  const ledMat = new THREE.MeshPhysicalMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.55, transmission: 0.4, roughness: 0.12, transparent: true, opacity: 0.9 });
  const ledBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.62, 24), ledMat);
  ledBody.position.set(-0.25, -0.15, 0.3); g.add(ledBody);
  const ledDome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), ledMat);
  ledDome.position.set(-0.25, 0.16, 0.3); g.add(ledDome);
  [-0.36, -0.14].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.55, 0.05), metal);
    leg.position.set(lx, -0.68, 0.3); g.add(leg);
  });

  // 4) TO-92 BJT
  const bjt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.55, 20, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.4 }),
  );
  bjt.rotation.y = Math.PI / 2; bjt.position.set(0.45, -0.25, -0.35); g.add(bjt);
  [0.32, 0.45, 0.58].forEach((lx) => {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.04), metal);
    pin.position.set(lx, -0.7, -0.35); g.add(pin);
  });

  // 5) DIP-8 Op-Amp IC
  const icTop = new THREE.MeshStandardMaterial({ map: makeLaserEpoxyTex(['LM741', 'SILICON'], 'OP-AMP'), roughness: 0.38 });
  const icSide = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.46 });
  const ic = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.36, 0.85), [icSide, icSide, icTop, icSide, icSide, icSide]);
  ic.position.set(1.55, -0.45, 0.1); g.add(ic);
  for (let i = 0; i < 4; i++) {
    [-0.48, 0.48].forEach((lz) => {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.05), metal);
      pin.position.set(1.16 + i * 0.26, -0.68, 0.1 + lz); g.add(pin);
    });
  }

  // Orbiting glowing electron sparks
  const sparkGrp = new THREE.Group();
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), sparkMat);
    sp.userData.ang = (i / 6) * Math.PI * 2;
    sparkGrp.add(sp);
  }
  g.add(sparkGrp);
  scene.add(g);

  return {
    tick(t, _dt, reduced) {
      if (reduced) return;
      g.rotation.y = Math.sin(t * 0.4) * 0.36 + t * 0.18;
      ledMat.emissiveIntensity = 0.45 + 0.35 * (Math.sin(t * 3.0) * 0.5 + 0.5);
      sparkGrp.children.forEach((sp) => {
        const a = sp.userData.ang + t * 1.15;
        sp.position.set(Math.cos(a) * 2.55, 0.2 + Math.sin(a * 2) * 0.38, Math.sin(a) * 1.45);
      });
    },
  };
}
