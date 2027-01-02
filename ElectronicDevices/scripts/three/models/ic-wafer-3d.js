import * as THREE from 'three';
import { makeBrushedMat, makeLaserEpoxyTex, makeWaferTex } from '../textures.js';

/** DIP-8 Monolithic Op-Amp IC Cutaway (LM741) */
export function buildOpAmp3d() {
  const g = new THREE.Group();
  const metal = makeBrushedMat('#d1d5db', 0.2, 0.94);
  const side = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.44 });
  const top = new THREE.MeshStandardMaterial({ map: makeLaserEpoxyTex(['LM741CN', 'OP-AMP'], 'IN- · IN+ · OUT'), roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.68, 1.8), [side, side, top, side, side, side]);
  g.add(body);
  // Silicon die visible on cutaway lift
  const die = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.72), new THREE.MeshStandardMaterial({ map: makeWaferTex(), roughness: 0.2, metalness: 0.85 }));
  die.position.y = 0.02;
  g.add(die);
  for (let i = 0; i < 4; i++) {
    [-1.02, 1.02].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.09), metal);
      leg.position.set(-0.9 + i * 0.6, -0.35, lz);
      g.add(leg);
    });
  }
  return {
    group: g,
    setCutaway(on) {
      body.position.y = on ? 0.58 : 0;
      body.material.forEach?.(() => {});
      side.transparent = on; side.opacity = on ? 0.45 : 1;
      top.transparent = on; top.opacity = on ? 0.45 : 1;
    },
    tick(t, _dt, reduced) {
      if (!reduced) g.rotation.y = Math.sin(t * 0.35) * 0.45;
    },
  };
}

/** 6-Layer Monolithic Silicon Wafer Fabrication Stack */
export function buildWaferStack() {
  const g = new THREE.Group();
  const layers = [
    { name: 'P-Substrate', col: 0x334155, h: 0.28 },
    { name: 'SiO2 Oxide', col: 0xe2e8f0, h: 0.14 },
    { name: 'Photoresist Mask', col: 0xa855f7, h: 0.12 },
    { name: 'Etched Wells', col: 0x0ea5e9, h: 0.14 },
    { name: 'N+/P+ Doping', col: 0xf43f5e, h: 0.12 },
    { name: 'Al/Cu Metal + Passiv.', col: 0xf59e0b, h: 0.16 },
  ];
  let y = -0.7;
  const meshes = layers.map((ly) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.55, ly.h, 36),
      new THREE.MeshStandardMaterial({
        color: ly.col,
        map: ly.name === 'P-Substrate' ? makeWaferTex() : null,
        roughness: ly.name.includes('Metal') ? 0.2 : 0.45,
        metalness: ly.name.includes('Metal') ? 0.9 : 0.2,
      }),
    );
    m.position.y = y + ly.h / 2;
    y += ly.h + 0.16;
    g.add(m);
    return m;
  });
  return {
    group: g,
    setStep(stepIdx) {
      meshes.forEach((m, i) => { m.visible = i <= stepIdx; });
    },
    tick(t, _dt, reduced) {
      if (!reduced) g.rotation.y = t * 0.35;
    },
  };
}
