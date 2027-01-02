import * as THREE from 'three';
import { makeBrushedMat, makeFerriteTex, makeLaserEpoxyTex, makeCanvasTex } from '../textures.js';

/** Hero Cluster: IRLZ44N TO-220 MOSFET + Copper Toroidal Inductor + Electrolytic Cap */
export function buildHeroCluster(scene) {
  const g = new THREE.Group();
  const alum = makeBrushedMat('#e2e8f0', 0.18, 0.95);
  const epoxy = new THREE.MeshStandardMaterial({ color: 0x262b34, roughness: 0.42, metalness: 0.12 });
  const face = new THREE.MeshStandardMaterial({ map: makeLaserEpoxyTex(['IRLZ44N', 'VOLTFORGE'], 'G · D · S'), roughness: 0.36 });
  const mos = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.08, 0.48), [epoxy, epoxy, epoxy, epoxy, face, epoxy]);
  mos.position.set(-1.3, 0.15, 0.2); mos.castShadow = true; g.add(mos);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.14), alum);
  tab.position.set(-1.3, 1.02, -0.06); g.add(tab);
  [-1.58, -1.3, -1.02].forEach((lx) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.92, 0.06), alum); p.position.set(lx, -0.82, 0.2); g.add(p);
  });

  // Copper-wound Toroid
  const { map: fm, bumpMap: fb } = makeFerriteTex();
  const core = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.30, 20, 38), new THREE.MeshStandardMaterial({ map: fm, bumpMap: fb, bumpScale: 0.015, roughness: 0.46 }));
  core.position.set(0.35, 0.2, 0.0); g.add(core);
  const copper = new THREE.MeshPhysicalMaterial({ color: 0xc26a26, roughness: 0.18, metalness: 0.94, clearcoat: 0.85 });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const tMesh = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.052, 8, 16), copper);
    tMesh.position.set(0.35 + Math.cos(a) * 0.72, 0.2 + Math.sin(a) * 0.72, 0);
    tMesh.rotation.y = Math.PI / 2; tMesh.rotation.x = -a;
    g.add(tMesh);
  }

  // Blue 470µF Capacitor
  const cTex = makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1e40af'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(36, 0, 34, h);
    ctx.fillStyle = '#fff'; ctx.font = '800 32px monospace'; ctx.textAlign = 'center';
    ctx.fillText('1000µF', 168, 72);
  });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.25, 28), new THREE.MeshPhysicalMaterial({ map: cTex, roughness: 0.22, clearcoat: 0.75 }));
  cap.position.set(1.9, 0.12, -0.2); g.add(cap);
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 28), alum);
  capTop.position.set(1.9, 0.76, -0.2); g.add(capTop);

  scene.add(g);
  return {
    tick(t, _dt, reduced) {
      if (!reduced) {
        g.rotation.y = t * 0.34;
        g.position.y = Math.sin(t * 1.4) * 0.08;
      }
    },
  };
}

/** Compact 3D Buck/Boost Converter Module Bench */
export function buildDcDcBench(scene) {
  const g = new THREE.Group();
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 2.0), new THREE.MeshStandardMaterial({ color: 0x0f5694, roughness: 0.32, metalness: 0.15 }));
  g.add(pcb);
  const { map: fm, bumpMap: fb } = makeFerriteTex();
  const core = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.22, 16, 32), new THREE.MeshStandardMaterial({ map: fm, bumpMap: fb, bumpScale: 0.012 }));
  core.rotation.x = Math.PI / 2; core.position.set(-0.3, 0.38, 0.0); g.add(core);
  const copper = new THREE.MeshPhysicalMaterial({ color: 0xc26a26, roughness: 0.2, metalness: 0.94, clearcoat: 0.8 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const tMesh = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.044, 8, 16), copper);
    tMesh.position.set(-0.3 + Math.cos(a) * 0.55, 0.38, Math.sin(a) * 0.55);
    tMesh.rotation.y = -a; g.add(tMesh);
  }
  const alum = makeBrushedMat('#e2e8f0', 0.2, 0.95);
  [-1.25, 0.95].forEach((cx) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.82, 24), alum);
    cap.position.set(cx, 0.49, 0.35); g.add(cap);
  });
  const ic = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.48), new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.4 }));
  ic.position.set(0.75, 0.22, -0.45); g.add(ic);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), ledMat);
  led.position.set(1.4, 0.14, -0.65); g.add(led);
  g.rotation.x = 0.32;
  scene.add(g);
  return {
    setDuty(d) {
      ledMat.color.setHex(d > 0.7 ? 0xf59e0b : 0x22c55e);
    },
    tick(t, _dt, reduced) {
      if (!reduced) g.rotation.y = Math.sin(t * 0.35) * 0.35;
    },
  };
}
