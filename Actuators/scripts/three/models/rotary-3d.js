import * as THREE from 'three';
import { makeBrushedMat, makeLabelTex } from '../textures.js';

/** Hero Cluster: SG90 Servo + NEMA-17 Stepper + NeoPixel Ring */
export function buildHeroActuators(scene) {
  const g = new THREE.Group();
  const s = buildRotaryActuator('sg90'); s.group.position.set(-1.6, 0, 0.2); g.add(s.group);
  const n = buildRotaryActuator('nema17'); n.group.position.set(0.3, -0.1, -0.3); g.add(n.group);
  const ring = new THREE.Group();
  const leds = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(i / 8, 0.9, 0.58) }));
    m.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0);
    leds.push(m); ring.add(m);
  }
  const pcb = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.14, 12, 32), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 }));
  ring.add(pcb); ring.position.set(1.9, 0.1, 0.2); g.add(ring);
  scene.add(g);
  return {
    tick(t, dt, reduced) {
      if (reduced) return;
      g.rotation.y = Math.sin(t * 0.35) * 0.35;
      s.setVal(Math.sin(t * 1.4) * 0.5 + 0.5); s.tick(t, dt, reduced);
      n.tick(t, dt, reduced);
      ring.rotation.z = t * 0.6;
    },
  };
}

/** 9 Rotary Actuators: sg90 | mg996r | dc | tt | 28byj48 | nema17 | bldc | vibro | fan */
export function buildRotaryActuator(kind = 'sg90') {
  const g = new THREE.Group();
  const metal = makeBrushedMat('#d1d5db', 0.2, 0.94);
  const copper = new THREE.MeshPhysicalMaterial({ color: 0xc26a26, roughness: 0.2, metalness: 0.92, clearcoat: 0.8 });
  let rotor = null;
  let val = 0.5;

  if (kind === 'sg90' || kind === 'mg996r') {
    const isBig = kind === 'mg996r';
    const bodyMat = isBig
      ? new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.42 })
      : new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, roughness: 0.2, transparent: true, opacity: 0.72 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(isBig ? 1.9 : 1.5, isBig ? 1.6 : 1.25, isBig ? 0.95 : 0.7), bodyMat);
    g.add(body);
    const tabs = new THREE.Mesh(new THREE.BoxGeometry(isBig ? 2.55 : 2.1, 0.14, isBig ? 0.95 : 0.7), bodyMat);
    tabs.position.y = isBig ? 0.35 : 0.28; g.add(tabs);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(isBig ? 1.4 : 1.1, 0.55), new THREE.MeshBasicMaterial({ map: makeLabelTex(isBig ? '#111827' : '#1e40af', '#fde047', isBig ? 'MG996R' : 'SG90', isBig ? 'METAL GEAR' : 'MICRO 9g') }));
    lbl.position.set(0, -0.05, isBig ? 0.48 : 0.36); g.add(lbl);
    rotor = new THREE.Group(); rotor.position.set(0.32, isBig ? 0.86 : 0.72, 0);
    const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 20), isBig ? metal : new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    rotor.add(gear);
    const horn = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.24), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    horn.position.set(0.45, 0.12, 0); rotor.add(horn);
    g.add(rotor);
  } else if (kind === 'dc' || kind === 'tt') {
    const isTT = kind === 'tt';
    const body = new THREE.Mesh(
      isTT ? new THREE.BoxGeometry(2.1, 0.85, 0.75) : new THREE.CylinderGeometry(0.75, 0.75, 1.75, 28),
      new THREE.MeshStandardMaterial({ color: isTT ? 0xfacc15 : 0x94a3b8, roughness: isTT ? 0.32 : 0.24, metalness: isTT ? 0.05 : 0.88 }),
    );
    if (!isTT) body.rotation.z = Math.PI / 2;
    g.add(body);
    rotor = new THREE.Group(); rotor.position.x = isTT ? 1.0 : 1.05;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.9, 16), metal); shaft.rotation.z = Math.PI / 2; rotor.add(shaft);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.12, 12), new THREE.MeshStandardMaterial({ color: isTT ? 0x18181b : 0xf97316 }));
    disc.rotation.z = Math.PI / 2; disc.position.x = 0.25; rotor.add(disc);
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.12), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    mark.position.set(0.28, 0.32, 0); rotor.add(mark);
    g.add(rotor);
  } else if (kind === '28byj48') {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.95, 32), metal); can.rotation.x = Math.PI / 2; g.add(can);
    const blueCap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 0.45), new THREE.MeshStandardMaterial({ color: 0x2563eb })); blueCap.position.set(0, -0.82, -0.15); g.add(blueCap);
    rotor = new THREE.Group(); rotor.position.set(0, 0.28, 0.62);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 16), metal); shaft.rotation.x = Math.PI / 2; rotor.add(shaft);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xa855f7 })); bar.position.z = 0.24; rotor.add(bar);
    g.add(rotor);
  } else if (kind === 'nema17') {
    const blk = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 1.6), new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.45 })); g.add(blk);
    const front = new THREE.Mesh(new THREE.BoxGeometry(1.76, 1.76, 0.2), metal); front.position.z = 0.72; g.add(front);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.76, 1.76, 0.2), metal); back.position.z = -0.72; g.add(back);
    rotor = new THREE.Group(); rotor.position.z = 1.05;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.85, 20), metal); shaft.rotation.x = Math.PI / 2; rotor.add(shaft);
    const ptr = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: 0x4ade80 })); ptr.position.set(0.32, 0, 0.35); rotor.add(ptr);
    g.add(rotor);
  } else if (kind === 'bldc') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.35, 24), metal); base.position.y = -0.4; g.add(base);
    const stator = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.55, 12), copper); stator.position.y = 0.05; g.add(stator);
    rotor = new THREE.Group();
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.65, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.85, side: THREE.DoubleSide }));
    bell.position.y = 0.12; rotor.add(bell);
    const prop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.05, 0.28), new THREE.MeshStandardMaterial({ color: 0xa855f7 }));
    prop.position.y = 0.62; rotor.add(prop);
    g.add(rotor);
  } else if (kind === 'vibro') {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.32, 32), metal); coin.rotation.x = Math.PI / 2; g.add(coin);
    rotor = new THREE.Group();
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.3, 0.35), new THREE.MeshBasicMaterial({ color: 0xf97316 })); tag.position.x = 0.38; rotor.add(tag); g.add(rotor);
  } else {
    // 12V PWM Fan
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 0.52), new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.45 })); g.add(frame);
    rotor = new THREE.Group(); rotor.position.z = 0.08;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.58, 20), metal); hub.rotation.x = Math.PI / 2; rotor.add(hub);
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.24, 0.08), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }));
      const a = (i / 7) * Math.PI * 2;
      b.position.set(Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0.16);
      b.rotation.z = a; b.rotation.x = 0.42; rotor.add(b);
    }
    g.add(rotor);
  }

  return {
    group: g,
    setVal(v) { val = v; },
    tick(t, dt, reduced) {
      if (!rotor || reduced) return;
      if (kind === 'sg90' || kind === 'mg996r') {
        rotor.rotation.y = (val - 0.5) * Math.PI;
      } else if (kind === 'dc' || kind === 'tt') {
        rotor.rotation.x += (val - 0.5) * 14 * dt;
      } else if (kind === 'bldc') {
        rotor.rotation.y += (0.5 + val * 18) * dt;
      } else if (kind === 'vibro') {
        g.position.x = val > 0.1 ? Math.sin(t * 55) * 0.12 * val : 0;
        g.position.y = val > 0.1 ? Math.cos(t * 48) * 0.08 * val : 0;
      } else if (kind === 'fan') {
        rotor.rotation.z -= val * 16 * dt;
      } else {
        rotor.rotation.z = val;
      }
    },
  };
}
