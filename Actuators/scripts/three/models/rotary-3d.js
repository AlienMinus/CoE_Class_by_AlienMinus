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
  let sgGears = [];
  let val = 0.5;

  if (kind === 'sg90') {
    const sgGroup = new THREE.Group();
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e40af, roughness: 0.16, metalness: 0.08,
      clearcoat: 0.92, clearcoatRoughness: 0.1, transparent: true, opacity: 0.62, depthWrite: false,
    });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.28, metalness: 0.12 });
    const whiteHornMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.26, metalness: 0.04, clearcoat: 0.45 });
    const nylonGearMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a017, roughness: 0.24, metalness: 0.9 });
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.48 });

    // Internal electronics visible through translucent blue shell
    const motorCan = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.68, 20), metal);
    motorCan.position.set(-0.34, -0.05, 0); sgGroup.add(motorCan);
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.56), pcbMat);
    pcb.position.set(0.08, -0.44, 0); sgGroup.add(pcb);

    // Meshing internal gear train (visible inside upper turret!)
    const g1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 14), brassMat);
    g1.position.set(-0.18, 0.52, 0); sgGroup.add(g1);
    const g2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 16), nylonGearMat);
    g2.position.set(0.08, 0.56, 0.08); sgGroup.add(g2);
    const g3 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 18), nylonGearMat);
    g3.position.set(0.38, 0.60, 0); sgGroup.add(g3);
    sgGears = [g1, g2, g3];

    // Translucent blue lower case, mounting flange tabs & upper stepped gear turret
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.18, 0.78), shellMat);
    lowerBody.position.set(0, -0.02, 0); sgGroup.add(lowerBody);
    const midFlange = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.15, 0.78), edgeMat);
    midFlange.position.set(0, 0.30, 0); sgGroup.add(midFlange);
    [-0.94, 0.94].forEach((tx) => {
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.17, 14), new THREE.MeshBasicMaterial({ color: 0x06101c }));
      hole.position.set(tx, 0.30, 0); sgGroup.add(hole);
    });
    const upperCap = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.32, 0.78), shellMat);
    upperCap.position.set(0, 0.50, 0); sgGroup.add(upperCap);
    // Main output turret boss + smaller secondary gear dome
    const mainBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.39, 0.28, 28), shellMat);
    mainBoss.position.set(0.38, 0.74, 0); sgGroup.add(mainBoss);
    const subBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.22, 22), shellMat);
    subBoss.position.set(-0.08, 0.70, 0); sgGroup.add(subBoss);
    // 4 tiny corner mounting screws on top cap
    [[-0.64, -0.28], [0.64, -0.28], [-0.64, 0.28], [0.64, 0.28]].forEach(([sx, sz]) => {
      const scr = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 8), metal);
      scr.position.set(sx, 0.67, sz); sgGroup.add(scr);
    });

    // Authentic TowerPro black & gold side sticker
    const sticker = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.44),
      new THREE.MeshBasicMaterial({ map: makeLabelTex('#111827', '#facc15', 'TowerPro SG90', 'Micro Servo 9g') }),
    );
    sticker.position.set(0, -0.10, 0.402); sgGroup.add(sticker);

    // Output spline collar + double-arm tapered white horn + Phillips screw
    const spline = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 16), whiteHornMat);
    spline.position.set(0.38, 0.90, 0); sgGroup.add(spline);
    rotor = new THREE.Group(); rotor.position.set(0.38, 0.96, 0);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.10, 20), whiteHornMat);
    rotor.add(hub);
    const hornShape = new THREE.Shape();
    hornShape.moveTo(0, -0.11); hornShape.lineTo(1.15, -0.055);
    hornShape.absarc(1.15, 0, 0.055, -Math.PI / 2, Math.PI / 2, false);
    hornShape.lineTo(0, 0.11); hornShape.lineTo(-0.46, 0.055);
    hornShape.absarc(-0.46, 0, 0.055, Math.PI / 2, -Math.PI / 2, false);
    hornShape.closePath();
    const hornGeo = new THREE.ExtrudeGeometry(hornShape, { depth: 0.075, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
    hornGeo.rotateX(Math.PI / 2);
    const hornMesh = new THREE.Mesh(hornGeo, whiteHornMat);
    hornMesh.position.y = 0.04; rotor.add(hornMesh);
    // Tiny mounting holes along the white horn
    [0.36, 0.54, 0.72, 0.90, 1.06].forEach((hx) => {
      const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 8), new THREE.MeshBasicMaterial({ color: 0x334155 }));
      mh.position.set(hx, 0.01, 0); rotor.add(mh);
    });
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.045, 16), metal);
    screw.position.y = 0.07; rotor.add(screw);
    sgGroup.add(rotor);

    // Looped 3-Wire Ribbon Harness (Brown GND, Red +5V, Yellow PWM) + Black JR Connector
    const wireColors = [
      { col: 0x5c3419, oz: -0.055 }, // Brown GND
      { col: 0xdc2626, oz: 0.0 },    // Red +5V
      { col: 0xfacc15, oz: 0.055 },  // Yellow PWM
    ];
    wireColors.forEach(({ col, oz }) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.74, -0.44, oz),
        new THREE.Vector3(-1.35, -0.52, oz + 0.08),
        new THREE.Vector3(-1.68, 0.02, oz + 0.14),
        new THREE.Vector3(-1.36, 0.42, oz + 0.10),
        new THREE.Vector3(-1.12, 0.02, oz + 0.04),
        new THREE.Vector3(-1.62, -0.42, oz - 0.06),
        new THREE.Vector3(-2.35, -0.42, oz - 0.08),
      ]);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.026, 8, false), new THREE.MeshStandardMaterial({ color: col, roughness: 0.48 }));
      sgGroup.add(wire);
    });
    // Black 3-pin DuPont / JR female connector housing
    const conn = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.28), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.42 }));
    conn.position.set(-2.60, -0.42, -0.08); sgGroup.add(conn);
    [-0.055, 0, 0.055].forEach((pz) => {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.04), metal);
      pin.position.set(-2.87, -0.42, -0.08 + pz); sgGroup.add(pin);
    });

    // Shift slightly right so ribbon + connector stay centered nicely in viewport
    sgGroup.position.set(0.75, -0.06, 0);
    g.add(sgGroup);
  } else if (kind === 'mg996r') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.42 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.6, 0.95), bodyMat); g.add(body);
    const tabs = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 0.95), bodyMat); tabs.position.y = 0.35; g.add(tabs);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.55), new THREE.MeshBasicMaterial({ map: makeLabelTex('#111827', '#fde047', 'MG996R', 'METAL GEAR') }));
    lbl.position.set(0, -0.05, 0.48); g.add(lbl);
    rotor = new THREE.Group(); rotor.position.set(0.32, 0.86, 0);
    const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 20), metal); rotor.add(gear);
    const horn = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.24), new THREE.MeshStandardMaterial({ color: 0xf8fafc })); horn.position.set(0.45, 0.12, 0); rotor.add(horn);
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
        if (sgGears.length === 3) {
          sgGears[0].rotation.y = val * Math.PI * 6;
          sgGears[1].rotation.y = -val * Math.PI * 3;
          sgGears[2].rotation.y = (val - 0.5) * Math.PI;
        }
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
