import * as THREE from 'three';
import { makeBrushedMat, makeLabelTex } from '../textures.js';

/** 6 Acoustic, Light & Display Actuators: buzzer | speaker | neopixel | 7seg | oled | lcd */
export function buildAvDisplay(kind = 'buzzer') {
  const g = new THREE.Group();
  const metal = makeBrushedMat('#d1d5db', 0.2, 0.92);
  let anim = null;
  let active = true;

  if (kind === 'buzzer') {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.85, 32), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.38 })); g.add(cyl);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.88, 16), metal); g.add(hole);
    anim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.7 }));
    anim.rotation.x = Math.PI / 2; anim.position.y = 0.52; g.add(anim);
  } else if (kind === 'speaker') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.75, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x1f2937, side: THREE.DoubleSide, roughness: 0.55 }));
    cone.rotation.x = Math.PI / 2; g.add(cone);
    anim = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }));
    g.add(anim);
    const amp = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.14), new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.35 }));
    amp.position.set(1.55, 0, 0); g.add(amp);
  } else if (kind === 'neopixel') {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 0.65), new THREE.MeshStandardMaterial({ color: 0x18181b })); g.add(strip);
    anim = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.28), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(i / 8, 0.9, 0.55) }));
      m.position.set(-1.5 + i * 0.43, 0.14, 0); anim.add(m);
    }
    g.add(anim);
  } else if (kind === '7seg') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 0.38), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35 })); g.add(body);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.95), new THREE.MeshBasicMaterial({ map: makeLabelTex('#090d16', '#f43f5e', '12:48', 'TM1637') }));
    face.position.z = 0.2; g.add(face);
  } else if (kind === 'oled') {
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 0.14), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.36 })); g.add(pcb);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.1), new THREE.MeshBasicMaterial({ map: makeLabelTex('#020617', '#38bdf8', 'SSD1306', '128×64 I2C') }));
    scr.position.set(0, 0.08, 0.09); g.add(scr);
  } else {
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.5, 0.16), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.35 })); g.add(pcb);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 0.92), new THREE.MeshBasicMaterial({ map: makeLabelTex('#84cc16', '#1a2e05', 'HELLO COE!', 'LCD 16x2 I2C') }));
    scr.position.z = 0.1; g.add(scr);
  }

  return {
    group: g,
    setActive(on) { active = on; },
    tick(t, _dt, reduced) {
      if (!reduced) g.rotation.y = Math.sin(t * 0.38) * 0.36;
      if (kind === 'buzzer' && anim) {
        const s = active ? 1 + ((t * 2) % 0.8) : 1;
        anim.scale.set(s, s, 1); anim.visible = active;
      } else if (kind === 'speaker' && anim) {
        anim.position.z = active ? Math.sin(t * 22) * 0.14 : 0;
      } else if (kind === 'neopixel' && anim) {
        anim.children.forEach((m, i) => m.material.color.setHSL(((i / 8) + (reduced ? 0 : t * 0.25)) % 1, 0.9, active ? 0.56 : 0.15));
      }
    },
  };
}
