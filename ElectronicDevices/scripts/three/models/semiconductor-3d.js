import * as THREE from 'three';
import { makeBrushedMat, makeLaserEpoxyTex } from '../textures.js';

/** Interactive Cutaway 3D Semiconductor Devices: diode | npn | pnp | jfet | dmos | emos */
export function buildSemiDevice(kind = 'diode') {
  const g = new THREE.Group();
  const metal = makeBrushedMat('#cbd5e1', 0.2, 0.94);
  const pMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.38, transparent: true, opacity: 0.9 });
  const nMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.38, transparent: true, opacity: 0.9 });
  const depMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.25, roughness: 0.28, transparent: true, opacity: 0.58 });
  const oxideMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.15, transparent: true, opacity: 0.72 });

  let depMesh = null;
  let chMesh = null;
  let shellMesh = null;
  let arrows = [];

  if (kind === 'diode') {
    const pBlk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 1.05), pMat); pBlk.position.x = -0.8; g.add(pBlk);
    const nBlk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 1.05), nMat); nBlk.position.x = 0.8; g.add(nBlk);
    depMesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.08, 1.08), depMat); g.add(depMesh);
    [-1.95, 1.95].forEach((lx) => {
      const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.9, 16), metal);
      lead.rotation.z = Math.PI / 2; lead.position.x = lx; g.add(lead);
    });
    shellMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 3.15, 24), new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.44, transparent: true, opacity: 0.26, depthWrite: false }));
    shellMesh.rotation.z = Math.PI / 2; g.add(shellMesh);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.87, 0.87, 0.26, 24), metal);
    band.rotation.z = Math.PI / 2; band.position.x = 1.08; g.add(band);
  } else if (kind === 'npn' || kind === 'pnp') {
    const isNpn = kind === 'npn';
    const eBlk = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.15, 1.1), isNpn ? nMat : pMat); eBlk.position.x = -1.05; g.add(eBlk);
    const bBlk = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.15, 1.1), isNpn ? pMat : nMat); bBlk.position.x = -0.34; g.add(bBlk);
    const cBlk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 1.1), isNpn ? nMat : pMat); cBlk.position.x = 0.62; g.add(cBlk);
    [-1.05, -0.34, 0.62].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.08), metal);
      leg.position.set(lx, -1.05, 0); g.add(leg);
    });
    shellMesh = new THREE.Mesh(
      new THREE.BoxGeometry(3.05, 1.45, 1.32),
      new THREE.MeshStandardMaterial({ map: makeLaserEpoxyTex([isNpn ? '2N2222' : '2N2907', isNpn ? 'NPN' : 'PNP'], 'E · B · C'), roughness: 0.4, transparent: true, opacity: 0.28, depthWrite: false }),
    );
    g.add(shellMesh);
    // Animated carrier spheres
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), new THREE.MeshBasicMaterial({ color: isNpn ? 0x38bdf8 : 0xfb7185 }));
      sp.userData.phase = i / 6;
      arrows.push(sp);
      g.add(sp);
    }
  } else if (kind === 'jfet') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.1, 1.1), nMat); g.add(body);
    const topGate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.36, 1.14), pMat); topGate.position.y = 0.56; g.add(topGate);
    const botGate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.36, 1.14), pMat); botGate.position.y = -0.56; g.add(botGate);
    depMesh = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.36, 1.16), depMat); depMesh.position.y = 0.25; g.add(depMesh);
    chMesh = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.36, 1.16), depMat); chMesh.position.y = -0.25; g.add(chMesh);
    [-1.85, 1.85].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.8, 12), metal);
      leg.rotation.z = Math.PI / 2; leg.position.x = lx; g.add(leg);
    });
  } else {
    // D-MOSFET / E-MOSFET cutaway
    const isEnh = kind === 'emos';
    const sub = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 1.3), pMat); sub.position.y = -0.3; g.add(sub);
    const src = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 1.32), nMat); src.position.set(-0.98, 0.0, 0); g.add(src);
    const drn = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 1.32), nMat); drn.position.set(0.98, 0.0, 0); g.add(drn);
    const ox = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 1.32), oxideMat); ox.position.set(0, 0.26, 0); g.add(ox);
    const gate = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.22, 1.24), metal); gate.position.set(0, 0.48, 0); g.add(gate);
    chMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.18, 1.34),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, transparent: true, opacity: isEnh ? 0.05 : 0.85 }),
    );
    chMesh.position.set(0, 0.08, 0); g.add(chMesh);
  }

  let param = 0.5;
  return {
    group: g,
    setParam(v) {
      param = Math.max(0, Math.min(1, v));
      if (kind === 'diode' && depMesh) {
        depMesh.scale.x = 0.22 + (1 - param) * 2.2;
      } else if (kind === 'jfet' && depMesh && chMesh) {
        const squeeze = 0.25 + param * 1.15;
        depMesh.scale.y = squeeze;
        chMesh.scale.y = squeeze;
        depMesh.position.y = 0.42 - squeeze * 0.16;
        chMesh.position.y = -0.42 + squeeze * 0.16;
      } else if ((kind === 'dmos' || kind === 'emos') && chMesh) {
        chMesh.material.opacity = kind === 'emos' ? Math.max(0.04, (param - 0.35) * 1.45) : Math.max(0.08, param);
        chMesh.scale.y = 0.4 + param * 1.1;
      }
    },
    tick(t, _dt, reduced) {
      if (!reduced) g.rotation.y = Math.sin(t * 0.38) * 0.42;
      arrows.forEach((sp) => {
        const u = reduced ? sp.userData.phase : (sp.userData.phase + t * (0.25 + param * 0.9)) % 1;
        sp.position.set(-1.35 + u * 2.7, Math.sin(u * 6.28) * 0.22, 0.62);
        sp.visible = param > 0.08;
      });
    },
  };
}
