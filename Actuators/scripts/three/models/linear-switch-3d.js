import * as THREE from 'three';
import { makeBrushedMat, makeLabelTex } from '../textures.js';

/** 6 Switching, Driver, Linear & Fluid Actuators: relay | ssr | mosfet | l298n | solenoid | pump */
export function buildSwitchLinear(kind = 'relay') {
  const g = new THREE.Group();
  const metal = makeBrushedMat('#d1d5db', 0.2, 0.94);
  const copper = new THREE.MeshStandardMaterial({ color: 0xc26a26, roughness: 0.25, metalness: 0.9 });
  let mover = null;
  let state = false;

  if (kind === 'relay') {
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.5), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.36 })); pcb.position.y = -0.65; g.add(pcb);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 1.1), new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.25, transparent: true, opacity: 0.55 }));
    box.position.set(0.3, -0.02, 0); g.add(box);
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.65, 20), copper); coil.position.set(0.05, -0.15, 0); g.add(coil);
    mover = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.22), metal); mover.position.set(0.45, 0.28, 0); g.add(mover);
    const term = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 1.1), new THREE.MeshStandardMaterial({ color: 0x1d4ed8 })); term.position.set(-0.95, -0.25, 0); g.add(term);
  } else if (kind === 'ssr') {
    const top = new THREE.MeshStandardMaterial({ map: makeLabelTex('#f1f5f9', '#0f172a', 'SSR-40DA', 'ZERO-CROSS'), roughness: 0.35 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 1.6), [metal, metal, top, metal, metal, metal]); g.add(body);
    mover = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    mover.position.set(0.85, 0.45, 0.55); g.add(mover);
  } else if (kind === 'mosfet') {
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 1.6), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 })); pcb.position.y = -0.5; g.add(pcb);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.38), new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.4 })); body.position.set(0, 0.1, 0); g.add(body);
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.62, 0.12), metal); tab.position.set(0, 0.82, -0.13); g.add(tab);
    mover = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    mover.position.set(-0.85, -0.35, 0.45); g.add(mover);
  } else if (kind === 'l298n') {
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 2.4), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35 })); pcb.position.y = -0.55; g.add(pcb);
    const sink = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.25, 0.72), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.3, metalness: 0.75 })); sink.position.set(0, 0.15, -0.35); g.add(sink);
    [[-1.05, 0.25], [1.05, 0.25]].forEach(([x, z]) => {
      const tb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.95), new THREE.MeshStandardMaterial({ color: 0x2563eb })); tb.position.set(x, -0.2, z); g.add(tb);
    });
    mover = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
    mover.position.set(0, -0.35, 0.95); g.add(mover);
  } else if (kind === 'solenoid') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.05, 1.05), metal); frame.position.x = -0.3; g.add(frame);
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.2, 24), copper); coil.rotation.z = Math.PI / 2; coil.position.x = -0.3; g.add(coil);
    mover = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.5, 20), metal);
    mover.rotation.z = Math.PI / 2; mover.position.x = 0.75; g.add(mover);
  } else {
    // Micro DC Water Pump
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.4, 28), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })); g.add(body);
    const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.95, 20), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })); outlet.position.set(0, 1.0, 0); g.add(outlet);
    const side = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.9, 20), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })); side.rotation.z = Math.PI / 2; side.position.set(1.0, -0.25, 0); g.add(side);
    mover = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      drop.userData.p = i / 6; mover.add(drop);
    }
    g.add(mover);
  }

  return {
    group: g,
    setOn(on) { state = on; },
    tick(t, _dt, reduced) {
      if (!reduced) g.rotation.y = Math.sin(t * 0.34) * 0.36;
      if (kind === 'relay' && mover) mover.rotation.z = state ? -0.35 : 0.08;
      if (kind === 'solenoid' && mover) mover.position.x = state ? 0.15 : 0.92;
      if ((kind === 'ssr' || kind === 'mosfet' || kind === 'l298n') && mover) mover.material.color.setHex(state ? 0x4ade80 : 0x475569);
      if (kind === 'pump' && mover) {
        mover.children.forEach((d) => {
          d.visible = state;
          const u = ((d.userData.p + t * 1.6) % 1);
          d.position.set(0, 1.15 + u * 1.15, 0);
        });
      }
    },
  };
}
