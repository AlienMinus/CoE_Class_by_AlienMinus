import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { BOARDS_CATALOG } from './boards.catalog.js';
import { buildBoard3D } from './board-builder.js';
import { Pi500DesktopOS, WALLPAPERS } from './pi500-desktop-os.js';

/* ==========================================================================
   Shared Geometry & Material Helpers
   ========================================================================== */

function roundedRectShape(w, h, r) {
  const hw = w / 2, hh = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/** Iconic official Raspberry Pi Monitor bezel outline with curved bottom kickstand notch */
function piMonitorBezelShape(w, h, r) {
  const hw = w / 2, hh = h / 2;
  const nw = 1.15;
  const nd = 0.24;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, hh);
  s.lineTo(hw - r, hh);
  s.quadraticCurveTo(hw, hh, hw, hh - r);
  s.lineTo(hw, -hh + r);
  s.quadraticCurveTo(hw, -hh, hw - r, -hh);
  s.lineTo(nw + 0.35, -hh);
  s.quadraticCurveTo(nw + 0.12, -hh, nw, -hh + nd * 0.45);
  s.lineTo(nw - 0.25, -hh + nd);
  s.lineTo(-nw + 0.25, -hh + nd);
  s.lineTo(-nw, -hh + nd * 0.45);
  s.quadraticCurveTo(-nw - 0.12, -hh, -nw - 0.35, -hh);
  s.lineTo(-hw + r, -hh);
  s.quadraticCurveTo(-hw, -hh, -hw, -hh + r);
  s.lineTo(-hw, hh - r);
  s.quadraticCurveTo(-hw, hh, -hw + r, hh);
  return s;
}

function makeCable(points, radius = 0.052, color = 0xf1f5f9, roughness = 0.36) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p instanceof THREE.Vector3 ? p : new THREE.Vector3(...p))));
  const geo = new THREE.TubeGeometry(curve, 44, radius, 12, false);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color, metalness: 0.04, roughness })
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Multi-part realistic connector plug with metallic barrel, gold pin contacts,
 * molded housing, grip ribs, and stepped strain-relief boot.
 * Local orientation: metallic pins point along +Z (inserted into port mouth at z=0),
 * wire exits along -Z (tailAnchor at z=-length).
 */
function buildConnectorPlug(type = 'usbc') {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, metalness: 0.04, roughness: 0.26 });
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.06, roughness: 0.4 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xd8dee6, metalness: 0.92, roughness: 0.22 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 0.95, roughness: 0.22 });
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x0b1016 });

  let bw = 0.56, bh = 0.26, bd = 0.46; // molded shell
  let bootZ = -0.58;
  let bootLen = 0.26;
  let pinWidth = 0.36, pinH = 0.14, pinD = 0.14;

  if (type === 'hdmi') {
    bw = 0.48; bh = 0.24; bd = 0.52;
    pinWidth = 0.32; pinH = 0.13; pinD = 0.14;
    bootZ = -0.64; bootLen = 0.24;
  } else if (type === 'usba') {
    bw = 0.68; bh = 0.34; bd = 0.56;
    pinWidth = 0.5; pinH = 0.19; pinD = 0.18;
    bootZ = -0.68; bootLen = 0.26;
  } else {
    // usbc
    bw = 0.52; bh = 0.24; bd = 0.48;
    pinWidth = 0.38; pinH = 0.13; pinD = 0.14;
    bootZ = -0.6; bootLen = 0.24;
  }

  // Metallic plug barrel protruding slightly out of port so the shiny steel edge gleams!
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(pinWidth, pinH, pinD), metalMat);
  barrel.position.z = pinD * 0.28;
  barrel.castShadow = true;
  g.add(barrel);

  // Subtle metallic contact pins / USB-A locking notches
  if (type === 'usba') {
    [-0.12, 0.12].forEach((nx) => {
      const notch = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.012, 0.055), darkMat);
      notch.position.set(nx, pinH / 2 + 0.002, 0.03);
      g.add(notch);
    });
    // 4 subtle gold pin contacts visible on edge
    [-0.12, -0.04, 0.04, 0.12].forEach((px) => {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.018, 0.09), goldMat);
      pin.position.set(px, -0.02, pinD * 0.6);
      g.add(pin);
    });
  } else if (type === 'hdmi') {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(pinWidth * 0.72, 0.02, 0.05), goldMat);
    lip.position.set(0, -0.01, pinD * 0.68);
    g.add(lip);
  } else {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(pinWidth * 0.76, 0.024, 0.04), goldMat);
    rim.position.set(0, 0, pinD * 0.66);
    g.add(rim);
  }

  // Molded white connector collar & body
  const collarGeo = new THREE.ExtrudeGeometry(roundedRectShape(bw, bh, Math.min(0.08, bh * 0.38)), {
    depth: bd,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.02,
    bevelSegments: 2
  });
  collarGeo.translate(0, 0, -bd);
  const collar = new THREE.Mesh(collarGeo, whiteMat);
  collar.castShadow = true;
  collar.receiveShadow = true;
  g.add(collar);

  // Tactile recessed grip ridges along top & bottom of plug
  [-0.14, -0.24, -0.34].forEach((rz) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.56, bh + 0.032, 0.03), ribMat);
    rib.position.z = rz;
    g.add(rib);
  });

  // Crimson subtle accent stripe on USB-C PD plug for instant visual recognition
  if (type === 'usbc') {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.018, bh + 0.018, 0.045),
      new THREE.MeshStandardMaterial({ color: 0xc51a4a, roughness: 0.35 })
    );
    band.position.z = -0.07;
    g.add(band);
  }

  // Stepped strain-relief boot leading straight into the wire
  const boot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.115, bootLen, 16),
    whiteMat
  );
  boot.rotation.x = Math.PI / 2;
  boot.position.z = bootZ;
  boot.castShadow = true;
  g.add(boot);

  const tail = new THREE.Object3D();
  tail.position.set(0, 0, bootZ - bootLen * 0.45);
  g.add(tail);
  g.userData.tail = tail;

  return g;
}

/* ==========================================================================
   Build Official Raspberry Pi Monitor (15.6" White Bezel + Crimson Rear Shell)
   ========================================================================== */

export function buildPiMonitor(screenTexture) {
  const group = new THREE.Group();
  const mw = 9.4;
  const mh = 5.95;
  const chinH = 0.56;

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f8fa, metalness: 0.05, roughness: 0.24 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc51a4a, metalness: 0.1, roughness: 0.3 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x3b4046, metalness: 0.05, roughness: 0.85 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, roughness: 0.22 });
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x05080b });

  const head = new THREE.Group();
  head.position.set(0, mh / 2 + 0.1, 0);
  head.rotation.x = -0.21;
  group.add(head);

  // Crimson rear shell
  const backGeo = new THREE.ExtrudeGeometry(piMonitorBezelShape(mw + 0.02, mh + 0.02, 0.28), {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 3
  });
  backGeo.translate(0, 0, -0.36);
  const backMesh = new THREE.Mesh(backGeo, redMat);
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;
  head.add(backMesh);

  // White front bezel with bottom notch
  const bezelGeo = new THREE.ExtrudeGeometry(piMonitorBezelShape(mw, mh, 0.26), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2
  });
  bezelGeo.translate(0, 0, -0.02);
  const bezelMesh = new THREE.Mesh(bezelGeo, whiteMat);
  bezelMesh.castShadow = true;
  bezelMesh.receiveShadow = true;
  head.add(bezelMesh);

  // Screen panel recessed inside bezel
  const sw = mw - 0.38;
  const sh = mh - chinH - 0.32;
  const screenY = (chinH - 0.12) / 2;

  const darkBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(sw + 0.08, sh + 0.08),
    new THREE.MeshBasicMaterial({ color: 0x05080a })
  );
  darkBorder.position.set(0, screenY, 0.122);
  head.add(darkBorder);

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(sw, sh),
    new THREE.MeshBasicMaterial({ map: screenTexture })
  );
  screenMesh.position.set(0, screenY, 0.126);
  head.add(screenMesh);

  // Subtle IPS anti-glare glass sheen
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(sw, sh),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.035,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08
    })
  );
  glass.position.set(0, screenY, 0.13);
  head.add(glass);

  // Iconic 3 angled diagonal speaker grille slots
  const slotGeo = new THREE.BoxGeometry(0.05, 0.24, 0.02);
  const slotMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
  [-1, 1].forEach((side) => {
    const cx = side * (mw / 2 - 0.65);
    const cy = -mh / 2 + 0.34;
    [-0.12, 0, 0.12].forEach((ox) => {
      const slot = new THREE.Mesh(slotGeo, slotMat);
      slot.position.set(cx + ox, cy, 0.125);
      slot.rotation.z = -0.68;
      head.add(slot);
    });
  });

  // Twin dark-grey rubber anti-slip feet
  [-2.6, 2.6].forEach((fx) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 0.36), rubberMat);
    foot.position.set(fx, 0.07, -0.05);
    foot.castShadow = true;
    group.add(foot);
  });

  // Fold-out crimson rear kickstand
  const kickstand = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.8, 0.14), redMat);
  kickstand.position.set(0, 1.15, -1.05);
  kickstand.rotation.x = 0.48;
  kickstand.castShadow = true;
  group.add(kickstand);

  // Realistic recessed Rear I/O bay with metallic HDMI, USB-C, and 3.5mm audio jacks!
  const ioBay = new THREE.Group();
  ioBay.position.set(0, -1.78, -0.39);
  const ioPlate = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.56, 0.09), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
  ioBay.add(ioPlate);

  // Full/micro HDMI jack (left)
  const monHdmi = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.19, 0.06), metalMat);
  monHdmi.position.set(-0.55, 0, -0.04);
  ioBay.add(monHdmi);
  const monHdmiHole = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.04), darkMat);
  monHdmiHole.position.set(-0.55, 0, -0.06);
  ioBay.add(monHdmiHole);

  // USB-C power input jack (middle)
  const monUsbc = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.17, 0.06), metalMat);
  monUsbc.position.set(0.08, 0, -0.04);
  ioBay.add(monUsbc);
  const monUsbcHole = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.04), darkMat);
  monUsbcHole.position.set(0.08, 0, -0.06);
  ioBay.add(monUsbcHole);

  // 3.5mm audio jack (right)
  const audioRing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), metalMat);
  audioRing.rotation.x = Math.PI / 2;
  audioRing.position.set(0.7, 0, -0.04);
  ioBay.add(audioRing);
  const audioHole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.09, 16), darkMat);
  audioHole.rotation.x = Math.PI / 2;
  audioHole.position.set(0.7, 0, -0.05);
  ioBay.add(audioHole);

  // Plug anchored right into the monitor's HDMI jack! (local +Z metal barrel points INTO monitor back)
  const monPlug = buildConnectorPlug('hdmi');
  monPlug.position.set(-0.55, 0, -0.06);
  ioBay.add(monPlug);

  // Monitor rear tactile buttons (power + brightness + volume)
  [-0.5, -0.1, 0.3].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.07), whiteMat);
    btn.position.set(-mw / 2 + 0.38, by, -0.4);
    head.add(btn);
  });

  head.add(ioBay);
  return { group, head, screenMesh, hdmiTail: monPlug.userData.tail };
}

/* ==========================================================================
   Build Official White & Red Raspberry Pi Mouse
   ========================================================================== */

export function buildPiMouse() {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, metalness: 0.05, roughness: 0.25 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc51a4a, metalness: 0.08, roughness: 0.32 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.18, roughness: 0.55 });
  const seamMat = new THREE.MeshBasicMaterial({ color: 0x475569 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.82, 0.18, 28), redMat);
  base.scale.set(0.85, 1, 1.48);
  base.position.y = 0.09;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.86, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52),
    whiteMat
  );
  dome.scale.set(0.86, 0.72, 1.5);
  dome.position.y = 0.16;
  dome.castShadow = true;
  dome.receiveShadow = true;
  g.add(dome);

  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 1.15), seamMat);
  seam.position.set(0, 0.72, -0.5);
  seam.rotation.x = 0.22;
  g.add(seam);

  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 20), wheelMat);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 0.65, -0.56);
  g.add(wheel);

  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.075, 0.26, 14), whiteMat);
  boot.rotation.x = Math.PI / 2;
  boot.position.set(0, 0.18, -1.36);
  g.add(boot);

  const tail = new THREE.Object3D();
  tail.position.set(0, 0.18, -1.5);
  g.add(tail);
  g.userData.tail = tail;

  return g;
}

/* ==========================================================================
   Build Sleek Desk AC Power Outlet Socket Block + Seated 27W USB-C PSU Brick
   ========================================================================== */

function buildAcSocketWithPsu() {
  const g = new THREE.Group();
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x262d35, metalness: 0.14, roughness: 0.5 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.08, roughness: 0.35 });
  const slotMat = new THREE.MeshBasicMaterial({ color: 0x050709 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f8fa, metalness: 0.04, roughness: 0.25 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, roughness: 0.2 });

  // Matte dark-grey heavy desktop AC outlet pedestal
  const boxGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.5, 2.55, 0.16), {
    depth: 1.9,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3
  });
  boxGeo.rotateX(Math.PI / 2);
  const box = new THREE.Mesh(boxGeo, housingMat);
  box.position.y = 1.95;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);

  // Subtle rubber grip skirt on bottom
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.12, 2.66), new THREE.MeshStandardMaterial({ color: 0x11161c, roughness: 0.9 }));
  skirt.position.y = 0.06;
  g.add(skirt);

  // Glowing power rocker switch on top of socket block
  const swBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.72), new THREE.MeshStandardMaterial({ color: 0x181f26, roughness: 0.4 }));
  swBase.position.set(0, 2.04, -0.58);
  g.add(swBase);
  const swLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.15, 0.52),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  swLed.position.set(0, 2.05, -0.58);
  g.add(swLed);

  // Warm orange glow light on socket switch
  const swGlow = new THREE.PointLight(0xf97316, 1.4, 2.5, 2);
  swGlow.position.set(0, 2.32, -0.58);
  g.add(swGlow);

  // Recessed cream/silver duplex receptacle faceplate facing +X (toward Pi 500!)
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.55, 1.92), plateMat);
  plate.position.set(0.81, 1.0, 0.12);
  g.add(plate);

  // Helper to draw a US duplex AC receptacle (2 vertical slots + ground hole)
  const addOutletFace = (zOff) => {
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45 }));
    face.rotation.z = Math.PI / 2;
    face.position.set(0.84, 1.0, zOff);
    g.add(face);
    // Live / Neutral vertical slots
    [-0.12, 0.12].forEach((sz) => {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.065), slotMat);
      slot.position.set(0.86, 1.08, zOff + sz);
      g.add(slot);
    });
    // Ground D-hole
    const gnd = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 12), slotMat);
    gnd.rotation.z = Math.PI / 2;
    gnd.position.set(0.86, 0.85, zOff);
    g.add(gnd);
  };
  addOutletFace(-0.56); // Empty spare outlet clearly showing it's a real AC socket!
  addOutletFace(0.56);  // Active outlet holding the 27W PSU brick!

  // Heavy dark AC mains cord exiting rear (-Z) of outlet pedestal
  const mainsTail = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.36, 14), housingMat);
  mainsTail.rotation.x = Math.PI / 2;
  mainsTail.position.set(0, 0.28, -1.42);
  g.add(mainsTail);
  g.add(makeCable([
    [0, 0.28, -1.56],
    [0.05, 0.1, -3.2],
    [-0.8, 0.1, -5.8],
    [-2.4, 0.1, -9.2]
  ], 0.085, 0x161c22, 0.72));

  // === Official White 27W USB-C PSU Brick PLUGGED DIRECTLY INTO the +X AC socket! ===
  const psu = new THREE.Group();
  psu.position.set(1.66, 1.0, 0.56);
  g.add(psu);

  const brickGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.06, 1.34, 0.2), {
    depth: 1.32,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 4
  });
  brickGeo.rotateY(Math.PI / 2);
  brickGeo.translate(-0.66, 0, 0);
  const brick = new THREE.Mesh(brickGeo, whiteMat);
  brick.castShadow = true;
  brick.receiveShadow = true;
  psu.add(brick);

  // Brushed steel US prongs bridging cleanly from the brick INTO the recessed socket slots
  [-0.12, 0.12].forEach((pz) => {
    const prong = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.19, 0.045), metalMat);
    prong.position.set(-0.78, 0.08, pz);
    psu.add(prong);
  });

  // Crisp "27W USB-C PD" label facing the camera (+Z) & top (+Y)
  const c = document.createElement('canvas');
  c.width = 160; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6f8fa';
  ctx.fillRect(0, 0, 160, 160);
  ctx.fillStyle = '#c51a4a';
  ctx.font = 'bold 38px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('27W', 80, 78);
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.fillText('USB-C PD', 80, 112);
  const decalTex = new THREE.CanvasTexture(c);
  decalTex.colorSpace = THREE.SRGBColorSpace;
  const decalMat = new THREE.MeshBasicMaterial({ map: decalTex, transparent: true });

  const sideDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), decalMat);
  sideDecal.position.set(0.05, 0, 0.62);
  psu.add(sideDecal);

  const frontDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.88), decalMat);
  frontDecal.rotation.y = Math.PI / 2;
  frontDecal.position.set(0.735, 0, 0);
  psu.add(frontDecal);

  // Strain-relief boot exiting right face of PSU toward Pi 500
  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.1, 0.28, 14), whiteMat);
  boot.rotation.z = Math.PI / 2;
  boot.position.set(0.82, -0.34, 0.08);
  psu.add(boot);

  const cableTail = new THREE.Object3D();
  cableTail.position.set(0.95, -0.34, 0.08);
  psu.add(cableTail);

  return { group: g, cableTail };
}

/* ==========================================================================
   Build Hyperrealistic Raspberry Pi Inspired Ceramic Coffee Mug + Coaster
   ========================================================================== */

function makeLatteArtTextures() {
  const S = 512;
  const cx = S / 2, cy = S / 2;
  const diff = document.createElement('canvas');
  diff.width = S; diff.height = S;
  const ctx = diff.getContext('2d');

  const bump = document.createElement('canvas');
  bump.width = S; bump.height = S;
  const bctx = bump.getContext('2d');
  bctx.fillStyle = '#555555';
  bctx.fillRect(0, 0, S, S);

  // 1. Deep espresso & golden-hazelnut crema radial base
  const crema = ctx.createRadialGradient(cx, cy, 32, cx, cy, S * 0.52);
  crema.addColorStop(0.0, '#5a3118');
  crema.addColorStop(0.45, '#7c4724');
  crema.addColorStop(0.76, '#9c6031');
  crema.addColorStop(0.92, '#b97b42');
  crema.addColorStop(1.0, '#6e3b1b');
  ctx.fillStyle = crema;
  ctx.fillRect(0, 0, S, S);

  // Soft swirling crema mottling (tiger-striping!)
  for (let i = 0; i < 64; i++) {
    const a = (i * 2.399) % (Math.PI * 2);
    const r = 40 + (i * 3.2) % 190;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(62, 30, 12, 0.16)' : 'rgba(218, 162, 98, 0.14)';
    ctx.beginPath();
    ctx.ellipse(x, y, 24 + (i % 18), 10 + (i % 10), a + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle rim meniscus shadow + tiny micro-bubbles hugging the cup wall
  const rimGrad = ctx.createRadialGradient(cx, cy, S * 0.39, cx, cy, S * 0.5);
  rimGrad.addColorStop(0, 'rgba(0,0,0,0)');
  rimGrad.addColorStop(1, 'rgba(42, 18, 6, 0.52)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 72; i++) {
    const a = i * 0.87;
    const r = 195 + (i % 9) * 5.2;
    const bx = cx + Math.cos(a) * r;
    const by = cy + Math.sin(a) * r;
    const br = 1.6 + (i % 4) * 1.1;
    ctx.fillStyle = 'rgba(244, 214, 178, 0.38)';
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(72, 36, 14, 0.35)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    bctx.fillStyle = '#888888';
    bctx.beginPath(); bctx.arc(bx, by, br, 0, Math.PI * 2); bctx.fill();
  }

  // Helper to paint velvety poured microfoam onto both diffuse & bump maps
  const paintFoam = (drawFn, alpha = 0.92, blur = 9) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = 'rgba(248, 232, 210, 0.85)';
    ctx.shadowBlur = blur;
    ctx.fillStyle = '#fbf4ea';
    drawFn(ctx);
    ctx.restore();

    bctx.save();
    bctx.globalAlpha = alpha * 0.9;
    bctx.shadowColor = '#dddddd';
    bctx.shadowBlur = blur * 0.7;
    bctx.fillStyle = '#e8e8e8';
    drawFn(bctx);
    bctx.restore();
  };

  // Delicate outer rosetta/swirl halo poured around the berry
  ctx.save();
  ctx.strokeStyle = 'rgba(250, 240, 224, 0.38)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy + 4, 174, 0.45, Math.PI - 0.45); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy + 4, 174, Math.PI + 0.52, Math.PI * 2 - 0.52); ctx.stroke();
  ctx.restore();

  // === WHITE STEAMED-MILK RASPBERRY PI LOGO LATTE ART ===
  // 1. Soft crema shadow cushion under berry so white milk floats naturally inside liquid
  ctx.save();
  ctx.fillStyle = 'rgba(68, 32, 12, 0.34)';
  ctx.filter = 'blur(8px)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 16, 98, 108, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // 2. Twin barista-pulled rosetta milk leaves at top
  const drawLeaf = (ox, oy, rot) => {
    paintFoam((c) => {
      c.save();
      c.translate(cx + ox, cy + oy);
      c.rotate(rot);
      c.beginPath();
      c.moveTo(0, 34);
      c.bezierCurveTo(-36, 14, -40, -34, 0, -52);
      c.bezierCurveTo(40, -34, 36, 14, 0, 34);
      c.closePath();
      c.fill();
      c.restore();
    }, 0.9, 10);

    // Subtle espresso center vein dragged through the milk leaf!
    ctx.save();
    ctx.translate(cx + ox, cy + oy);
    ctx.rotate(rot);
    ctx.strokeStyle = 'rgba(110, 58, 28, 0.52)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.quadraticCurveTo(3, -8, 0, -34);
    ctx.stroke();
    ctx.restore();
  };
  drawLeaf(-48, -94, -0.78);
  drawLeaf(48, -94, 0.78);

  // 3. Soft recessed warm-milk inner core (keeps berry 100% filled with zero empty holes!)
  ctx.save();
  ctx.fillStyle = '#ead8c2';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 48, 70, 80, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  bctx.save();
  bctx.fillStyle = '#a8a8a8';
  bctx.beginPath();
  bctx.ellipse(cx, cy + 48, 70, 80, 0, 0, Math.PI * 2);
  bctx.fill();
  bctx.restore();

  // 4. Plump poured milk-foam berry drupelets with crisp espresso-crema separation grooves!
  const drupelets = [
    [0, -24, 31, 28],
    [-49, -2, 30, 27], [49, -2, 30, 27],
    [-64, 46, 29, 27], [0, 28, 33, 30], [64, 46, 29, 27],
    [-42, 92, 29, 27], [0, 78, 30, 28], [42, 92, 29, 27],
    [0, 122, 28, 26]
  ];

  // Sculpted crema valley lines etched around every single drupelet on diffuse + bump maps
  drupelets.forEach(([dx, dy, rx, ry], i) => {
    const rot = i % 2 === 0 ? 0.14 : -0.14;
    ctx.save();
    ctx.strokeStyle = 'rgba(102, 54, 24, 0.56)';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.ellipse(cx + dx, cy + dy, rx + 1.5, ry + 1.5, rot, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    bctx.save();
    bctx.strokeStyle = '#606060';
    bctx.lineWidth = 6;
    bctx.beginPath();
    bctx.ellipse(cx + dx, cy + dy, rx + 1.5, ry + 1.5, rot, 0, Math.PI * 2);
    bctx.stroke();
    bctx.restore();

    // Raised velvety milk dome gradient (bright cream center -> warm toasted foam edge)
    const dg = ctx.createRadialGradient(cx + dx - 5, cy + dy - 6, 3, cx + dx, cy + dy, rx);
    dg.addColorStop(0.0, '#fffdf9');
    dg.addColorStop(0.62, '#f8efe2');
    dg.addColorStop(1.0, '#e5cfb4');
    ctx.save();
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.ellipse(cx + dx, cy + dy, rx - 1, ry - 1, rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rounded pillow height on bump map so studio light catches every single drupelet!
    const bg = bctx.createRadialGradient(cx + dx - 3, cy + dy - 4, 2, cx + dx, cy + dy, rx);
    bg.addColorStop(0.0, '#f8f8f8');
    bg.addColorStop(0.75, '#d6d6d6');
    bg.addColorStop(1.0, '#888888');
    bctx.save();
    bctx.fillStyle = bg;
    bctx.beginPath();
    bctx.ellipse(cx + dx, cy + dy, rx - 1, ry - 1, rot, 0, Math.PI * 2);
    bctx.fill();
    bctx.restore();
  });

  // Fine barista etched microfoam grain & tiny air pores across the berry & leaves
  for (let i = 0; i < 110; i++) {
    const a = i * 2.399;
    const r = Math.sqrt(i / 110) * 128;
    const px = cx + Math.cos(a) * r;
    const py = cy + 38 + Math.sin(a) * r * 1.1;
    const pr = 0.8 + (i % 3) * 0.55;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(130, 76, 36, 0.24)' : 'rgba(196, 152, 108, 0.22)';
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    bctx.fillStyle = '#929292';
    bctx.beginPath(); bctx.arc(px, py, pr, 0, Math.PI * 2); bctx.fill();
  }

  const map = new THREE.CanvasTexture(diff);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bump);
  return { map, bumpMap };
}

function makeCeramicMugTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const ctx = c.getContext('2d');

  // Warm satin stoneware ceramic base (natural off-white glaze!)
  const body = ctx.createLinearGradient(0, 0, 0, 512);
  body.addColorStop(0.0, '#f3efe8');
  body.addColorStop(0.68, '#ece6dc');
  body.addColorStop(0.71, '#8c1d40'); // dipped raspberry-crimson artisan glaze!
  body.addColorStop(1.0, '#6e1432');
  ctx.fillStyle = body;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle organic kiln-fired ceramic mineral speckles
  for (let i = 0; i < 380; i++) {
    const sx = (i * 73.1) % 1024;
    const sy = (i * 41.7) % 355;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(120, 106, 92, 0.16)' : 'rgba(165, 150, 134, 0.12)';
    ctx.beginPath(); ctx.arc(sx, sy, 0.9 + (i % 3) * 0.55, 0, Math.PI * 2); ctx.fill();
  }

  // Slight organic glaze wave at the dipped crimson border
  ctx.fillStyle = '#9f1239';
  ctx.beginPath();
  ctx.moveTo(0, 360);
  for (let x = 0; x <= 1024; x += 32) {
    ctx.lineTo(x, 354 + Math.sin(x * 0.025) * 4.5);
  }
  ctx.lineTo(1024, 376);
  ctx.lineTo(0, 376);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildRpiCoffeeMug() {
  const g = new THREE.Group();

  // Matte charcoal circular coaster grounded on desk
  const coaster = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.2, 0.08, 40),
    new THREE.MeshStandardMaterial({ color: 0x262d35, metalness: 0.06, roughness: 0.88 })
  );
  coaster.position.y = 0.04;
  coaster.castShadow = true;
  coaster.receiveShadow = true;
  g.add(coaster);

  // Subtle crimson inlay ring around coaster edge
  const cRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.02, 10, 48),
    new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.45 })
  );
  cRing.rotation.x = Math.PI / 2;
  cRing.position.y = 0.082;
  g.add(cRing);

  // Hollow artisan ceramic cup via LatheGeometry (thick rounded drinking rim!)
  const pts = [
    new THREE.Vector2(0.0, 0.08),
    new THREE.Vector2(0.84, 0.08),
    new THREE.Vector2(0.92, 0.16),
    new THREE.Vector2(0.92, 1.98),
    new THREE.Vector2(0.88, 2.08),
    new THREE.Vector2(0.82, 2.08),
    new THREE.Vector2(0.79, 1.96),
    new THREE.Vector2(0.77, 0.24),
    new THREE.Vector2(0.0, 0.24)
  ];
  const cupGeo = new THREE.LatheGeometry(pts, 56);
  const cupMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f0e8,
    roughness: 0.2,
    metalness: 0.02,
    clearcoat: 0.82,
    clearcoatRoughness: 0.16
  });
  const cup = new THREE.Mesh(cupGeo, cupMat);
  cup.castShadow = true;
  cup.receiveShadow = true;
  g.add(cup);

  // Subtle dipped-glaze stoneware exterior (clean, NO fake sticker decal!)
  const glazeMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.922, 0.922, 1.82, 56, 1, true),
    new THREE.MeshPhysicalMaterial({
      map: makeCeramicMugTexture(),
      roughness: 0.22,
      clearcoat: 0.78,
      clearcoatRoughness: 0.18
    })
  );
  glazeMesh.position.y = 1.07;
  g.add(glazeMesh);

  // Sculpted raspberry-crimson glazed C-handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.88, 1.62, 0),
    new THREE.Vector3(1.38, 1.56, 0),
    new THREE.Vector3(1.48, 1.12, 0),
    new THREE.Vector3(1.34, 0.64, 0),
    new THREE.Vector3(0.88, 0.56, 0)
  ]);
  const handle = new THREE.Mesh(
    new THREE.TubeGeometry(handleCurve, 30, 0.11, 16, false),
    new THREE.MeshPhysicalMaterial({ color: 0x8c1d40, roughness: 0.22, clearcoat: 0.8 })
  );
  handle.castShadow = true;
  g.add(handle);

  // Rich espresso + crema + WHITE STEAMED-MILK RASPBERRY PI LATTE ART right near the rim!
  const latte = makeLatteArtTextures();
  const coffee = new THREE.Mesh(
    new THREE.CircleGeometry(0.79, 56),
    new THREE.MeshPhysicalMaterial({
      map: latte.map,
      bumpMap: latte.bumpMap,
      bumpScale: 0.026,
      roughness: 0.24,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
      metalness: 0.02
    })
  );
  coffee.rotation.x = -Math.PI / 2;
  coffee.rotation.z = -0.35; // oriented toward the viewer / hero camera!
  coffee.position.y = 1.86;
  g.add(coffee);

  // Soft, delicate curling cafe steam wisps
  const steamGroup = new THREE.Group();
  const wisps = [];
  for (let i = 0; i < 3; i++) {
    const sCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, 0.28, 0.03),
      new THREE.Vector3(-0.06, 0.58, -0.03),
      new THREE.Vector3(0.04, 0.9, 0)
    ]);
    const mat = new THREE.MeshBasicMaterial({ color: 0xfefaf5, transparent: true, opacity: 0.09, depthWrite: false });
    const wisp = new THREE.Mesh(new THREE.TubeGeometry(sCurve, 18, 0.03, 8, false), mat);
    wisp.position.set((i - 1) * 0.22, 1.9 + i * 0.12, (i % 2 ? 0.1 : -0.1));
    wisp.rotation.y = i * 2.1;
    steamGroup.add(wisp);
    wisps.push({ mesh: wisp, mat, baseY: 1.9, phase: i * 2.0 });
  }
  g.add(steamGroup);
  g.userData.wisps = wisps;

  return g;
}

/* ==========================================================================
   Singleton Hyperrealistic Interactive Raspberry Pi 500 Desktop Kit Viewer
   ========================================================================== */

class Pi500KitViewer {
  constructor() {
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.controls = null;
    this.container = null;
    this.rafId = null;
    this.resizeObserver = null;

    this.monitorObj = null;
    this.pi500Obj = null;
    this.socketObj = null;
    this.mouseObj = null;
    this.mugObj = null;
    this.focusLight = null;

    this.os = new Pi500DesktopOS({
      onAccentChange: (hex) => {
        if (this.focusLight) this.focusLight.color.set(hex);
      }
    });
    this.screenTex = null;
    // Live embedded 3D Raspberry Pi 5 preview rendered inside Chromium browser tab!
    this.pi5Renderer = null;
    this.pi5Scene = null;
    this.pi5Cam = null;
    this.pi5Board = null;
    this.pi5ExplodeProg = 0;
    this.pi5Angle = -0.65;

    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.osMode = false;
    this.cameraGoal = null; // { pos, target } for smooth preset tweening

    this.exploded = false;
    this.explodeProgress = 0;
    this.lastFrameTime = performance.now();
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.onFocusChange = () => {};

    this._onPointerDown = this.handlePointerDown.bind(this);
    this._onPointerMove = this.handlePointerMove.bind(this);
    this._onPointerUp = this.handlePointerUp.bind(this);
    this._onKeyDown = this.handleKeyDown.bind(this);
  }

  ensureInit() {
    if (this.renderer) return;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 16 / 10, 0.1, 140);
    this.camera.position.set(3.8, 8.6, 18.8);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'kit-three-canvas';

    this.screenTex = new THREE.CanvasTexture(this.os.canvas);
    this.screenTex.colorSpace = THREE.SRGBColorSpace;
    this.screenTex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.screenTex.minFilter = THREE.LinearFilter;
    this.screenTex.magFilter = THREE.LinearFilter;

    // Studio reflection environment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x13181b);
    const pGeo = new THREE.PlaneGeometry(24, 12);
    const topL = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    topL.position.set(0, 12, 2); topL.rotation.x = Math.PI / 2; env.add(topL);
    const sideL = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: 0xffe6cc }));
    sideL.position.set(14, 5, 8); sideL.lookAt(0, 0, 0); env.add(sideL);
    const coolL = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: 0x93c5fd }));
    coolL.position.set(-14, 6, -6); coolL.lookAt(0, 0, 0); env.add(coolL);
    this.scene.environment = pmrem.fromScene(env, 0.04).texture;
    pmrem.dispose();

    // Lighting rig
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x1a2024, 0.94));

    const key = new THREE.DirectionalLight(0xffffff, 2.05);
    key.position.set(9, 16, 13);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -16; key.shadow.camera.right = 16;
    key.shadow.camera.top = 13; key.shadow.camera.bottom = -11;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.6);
    rim.position.set(-12, 7, -8);
    this.scene.add(rim);

    this.focusLight = new THREE.PointLight(0x22c55e, 24, 18, 1.4);
    this.focusLight.position.set(0, 4.8, 1.5);
    this.scene.add(this.focusLight);

    // Matte dark studio desk surface
    const desk = new THREE.Mesh(
      new THREE.CircleGeometry(20, 72),
      new THREE.MeshStandardMaterial({ color: 0x181d22, metalness: 0.05, roughness: 0.88 })
    );
    desk.rotation.x = -Math.PI / 2;
    desk.receiveShadow = true;
    this.scene.add(desk);

    // 1. Official Raspberry Pi Monitor (15.6") with live interactive OS!
    this.monitorObj = buildPiMonitor(this.screenTex);
    this.monitorObj.group.position.set(-0.2, 0, -3.55);
    this.scene.add(this.monitorObj.group);

    // 2. EXACT Pi 500 3D Keyboard PC from RaspberryPi/
    const pi500Spec = BOARDS_CATALOG['pi500'];
    this.pi500Obj = buildBoard3D(pi500Spec);
    this.pi500Obj.position.set(-0.4, 0.36, 2.95);
    this.scene.add(this.pi500Obj);

    // 3. Official White & Red Raspberry Pi Mouse (right side of desk)
    this.mouseObj = buildPiMouse();
    this.mouseObj.position.set(6.05, 0, 3.05);
    this.scene.add(this.mouseObj);

    // 4. Desktop AC Socket Block with the 27W USB-C PSU Brick (positioned cleanly BEHIND Pi 500 rear plane!)
    this.socketObj = buildAcSocketWithPsu();
    this.socketObj.group.position.set(-8.15, 0, -0.95);
    this.scene.add(this.socketObj.group);

    // 5. Raspberry Pi Inspired Ceramic Coffee Mug + Coaster (back-right desk spot!)
    this.mugObj = buildRpiCoffeeMug();
    this.mugObj.position.set(6.75, 0, -1.25);
    this.scene.add(this.mugObj);

    // === PROPER REALISTIC CONNECTOR PLUGS WITH METALLIC PINS AT EXACT PI 500 PORTS ===
    this.scene.updateMatrixWorld(true);

    // A) micro-HDMI 0 plug at exact Pi 500 mouth (-0.48, 0.19, 0.88) -> Monitor HDMI jack
    const hdmiPlug = buildConnectorPlug('hdmi');
    hdmiPlug.position.set(-0.48, 0.19, 0.88);
    this.scene.add(hdmiPlug);

    // B) USB-C PD plug at exact Pi 500 mouth (-1.58, 0.19, 0.88) -> PSU Brick in AC socket
    const usbcPlug = buildConnectorPlug('usbc');
    usbcPlug.position.set(-1.58, 0.19, 0.88);
    this.scene.add(usbcPlug);

    // C) USB-A Mouse plug at exact Pi 500 mouth (-3.66, 0.24, 0.88) -> Pi Mouse
    const usbaPlug = buildConnectorPlug('usba');
    usbaPlug.position.set(-3.66, 0.24, 0.88);
    this.scene.add(usbaPlug);

    this.scene.updateMatrixWorld(true);
    const getPos = (obj) => {
      const v = new THREE.Vector3();
      obj.getWorldPosition(v);
      return v;
    };

    const monHdmiTail = getPos(this.monitorObj.hdmiTail);
    const piHdmiTail = getPos(hdmiPlug.userData.tail);
    const psuTail = getPos(this.socketObj.cableTail);
    const piUsbcTail = getPos(usbcPlug.userData.tail);
    const mouseTail = getPos(this.mouseObj.userData.tail);
    const piUsbaTail = getPos(usbaPlug.userData.tail);

    // === Non-overlapping, zero-clipping desk cable routing ===
    // 1. PSU (in AC socket behind keyboard) -> arches cleanly ABOVE the flat mouse cable -> Pi 500 USB-C PD plug
    this.scene.add(makeCable([
      psuTail,
      new THREE.Vector3(-4.6, 0.42, -0.35),
      new THREE.Vector3(-3.66, 0.28, -0.34), // passes OVER mouse cable (y=0.042) with clean 0.14+ air gap!
      new THREE.Vector3(-2.35, 0.2, -0.26),
      new THREE.Vector3(-1.58, 0.19, -0.05),
      piUsbcTail
    ], 0.048, 0xf1f5f9));

    // 2. Pi 500 micro-HDMI 0 plug -> rises gently OVER the flat mouse cable -> Monitor rear HDMI plug
    this.scene.add(makeCable([
      piHdmiTail,
      new THREE.Vector3(-0.48, 0.19, -0.45),
      new THREE.Vector3(-0.56, 0.24, -2.15), // passes OVER mouse cable (y=0.042) with clean air gap!
      new THREE.Vector3(-0.7, 0.62, -3.45),
      monHdmiTail
    ], 0.052, 0xeef2f6));

    // 3. Pi Mouse -> hugs FLAT on the matte desk (y=0.042) completely beneath PSU & HDMI -> Pi 500 USB 2.0 plug
    this.scene.add(makeCable([
      mouseTail,
      new THREE.Vector3(5.65, 0.045, 0.15),
      new THREE.Vector3(4.35, 0.042, -2.05),
      new THREE.Vector3(-0.56, 0.042, -2.15),
      new THREE.Vector3(-3.66, 0.042, -1.55),
      new THREE.Vector3(-3.66, 0.042, -0.45),
      new THREE.Vector3(-3.66, 0.14, -0.08),
      piUsbaTail
    ], 0.04, 0xf4f6f8));

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 6.2;
    this.controls.maxDistance = 32;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.target.set(-0.2, 1.8, 0.2);
    this.controls.autoRotate = !this.reducedMotion;
    this.controls.autoRotateSpeed = 0.55;

    // Pointer + capture-phase keyboard listeners for live 3D OS interaction
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointermove', this._onPointerMove);
    dom.addEventListener('pointerup', this._onPointerUp);
    dom.addEventListener('pointerleave', () => this.os.onPointerLeave());
    window.addEventListener('keydown', this._onKeyDown, true);

    // Embedded offscreen Three.js scene for the live Raspberry Pi 5 inside Chromium!
    this.pi5Scene = new THREE.Scene();
    this.pi5Cam = new THREE.PerspectiveCamera(34, 480 / 280, 0.1, 80);
    this.pi5Cam.position.set(0, 6.2, 10.6);
    this.pi5Cam.lookAt(0, 0.25, 0);

    this.pi5Renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    this.pi5Renderer.setSize(480, 280, false);
    this.pi5Renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.pi5Renderer.toneMappingExposure = 1.25;
    this.pi5Renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.pi5Scene.add(new THREE.HemisphereLight(0xffffff, 0x1a2024, 1.05));
    const p5Key = new THREE.DirectionalLight(0xffffff, 2.2);
    p5Key.position.set(8, 12, 10);
    this.pi5Scene.add(p5Key);
    const p5Rim = new THREE.DirectionalLight(0x38bdf8, 0.7);
    p5Rim.position.set(-8, 5, -8);
    this.pi5Scene.add(p5Rim);

    const pi5Spec = BOARDS_CATALOG['pi5'];
    this.pi5Board = buildBoard3D(pi5Spec);
    this.pi5Scene.add(this.pi5Board);
    this.os.setPi5Canvas(this.pi5Renderer.domElement);

    this.startLoop();
  }

  getScreenUv(e) {
    if (!this.monitorObj?.screenMesh || !this.renderer) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObject(this.monitorObj.screenMesh, false);
    if (!hits.length || !hits[0].uv) return null;
    return hits[0].uv;
  }

  handlePointerDown(e) {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.cameraGoal = null;
    const uv = this.getScreenUv(e);
    if (uv) {
      if (this.osMode) {
        this.os.onPointerDown(uv.x, uv.y);
        this.onFocusChange(this.os.osFocused);
      }
    } else if (this.os.osFocused) {
      this.os.osFocused = false;
      this.os.dirty = true;
      this.onFocusChange(false);
    }
  }

  handlePointerMove(e) {
    const uv = this.getScreenUv(e);
    if (uv) {
      this.os.onPointerMove(uv.x, uv.y);
      this.renderer.domElement.style.cursor = this.osMode ? 'none' : 'pointer';
    } else {
      this.os.onPointerLeave();
      this.renderer.domElement.style.cursor = this.osMode ? 'default' : 'grab';
    }
  }

  handlePointerUp(e) {
    this.os.onPointerUp();
    if (!this.osMode) {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist < 6) {
        const uv = this.getScreenUv(e);
        if (uv) {
          this.os.onPointerDown(uv.x, uv.y);
          this.onFocusChange(this.os.osFocused);
        }
      }
    }
  }

  handleKeyDown(e) {
    if (!this.container || !document.body.contains(this.container)) return;
    const t = e.target;
    if (t instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return;
    if (!this.os.osFocused) return;

    const handled = this.os.handleKeyDown(e);
    if (handled) {
      e.preventDefault();
      e.stopPropagation();
      this.onFocusChange(this.os.osFocused);
    }
  }

  drawMonitorScreen(layer) {
    this.os.applyArchLayer(layer);
    if (this.focusLight) {
      this.focusLight.color.set(layer.color || '#22c55e');
      if (layer.id === 'hw') this.focusLight.position.set(-0.4, 4.2, 3.2);
      else if (layer.id === 'shell' || layer.id === 'kernel') this.focusLight.position.set(-0.2, 4.8, 0.2);
      else this.focusLight.position.set(-0.2, 5.2, -1.8);
    }
  }

  setOsMode(enabled) {
    this.osMode = Boolean(enabled);
    if (this.controls) {
      this.controls.enabled = !this.osMode;
      this.controls.autoRotate = false;
    }
    if (this.osMode) {
      this.os.osFocused = true;
      this.setView('screen');
    } else {
      this.os.osFocused = false;
    }
    this.onFocusChange(this.os.osFocused);
  }

  openApp(appId) {
    this.os.openApp(appId);
    this.os.osFocused = true;
    this.onFocusChange(true);
  }

  cycleWallpaper() {
    const wp = this.os.cycleWallpaper();
    return wp;
  }

  getWallpapers() {
    return WALLPAPERS;
  }

  mount(container, initialLayer, { onFocusChange } = {}) {
    this.ensureInit();
    if (this.resizeObserver) this.resizeObserver.disconnect();
    this.container = container;
    this.onFocusChange = onFocusChange || (() => {});
    this.exploded = false;
    this.explodeProgress = 0;
    this.osMode = false;
    if (this.controls) this.controls.enabled = true;

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    const hint = document.createElement('span');
    hint.className = 'kit-3d-hint';
    hint.textContent = 'Click monitor apps · Drag 360° · Scroll zoom';
    container.appendChild(hint);

    this.resize();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);

    if (initialLayer) this.drawMonitorScreen(initialLayer);
    this.resetCamera(true);
  }

  setExploded(val) { this.exploded = Boolean(val); }
  setAutoRotate(val) {
    if (this.controls) this.controls.autoRotate = Boolean(val) && !this.osMode && !this.reducedMotion;
  }

  resetCamera(instant = false) {
    const pos = new THREE.Vector3(3.8, 8.6, 18.8);
    const target = new THREE.Vector3(-0.2, 1.8, 0.2);
    if (instant && this.camera && this.controls) {
      this.camera.position.copy(pos);
      this.controls.target.copy(target);
      this.controls.update();
      this.cameraGoal = null;
    } else {
      this.cameraGoal = { pos, target };
    }
  }

  setView(preset) {
    if (!this.camera || !this.controls) return;
    if (preset === 'rear') {
      this.cameraGoal = {
        pos: new THREE.Vector3(-2.6, 3.3, -12.6),
        target: new THREE.Vector3(-1.4, 0.65, 0.6)
      };
    } else if (preset === 'screen') {
      this.cameraGoal = {
        pos: new THREE.Vector3(-0.2, 4.95, 5.1),
        target: new THREE.Vector3(-0.2, 3.25, -3.5)
      };
    } else if (preset === 'socket') {
      this.cameraGoal = {
        pos: new THREE.Vector3(-3.6, 3.3, 4.4),
        target: new THREE.Vector3(-7.0, 1.0, -0.6)
      };
    } else if (preset === 'mug') {
      this.cameraGoal = {
        pos: new THREE.Vector3(7.6, 5.2, 2.0),
        target: new THREE.Vector3(6.75, 1.65, -1.25)
      };
    } else {
      this.resetCamera();
    }
  }

  resize() {
    if (!this.container || !this.renderer || !this.camera) return;
    const r = this.container.getBoundingClientRect();
    const w = Math.max(240, Math.floor(r.width));
    const h = Math.max(220, Math.floor(r.height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  startLoop() {
    if (this.rafId) return;
    const tick = (now) => {
      this.rafId = requestAnimationFrame(tick);
      if (!this.container || !document.body.contains(this.container)) return;

      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      // Update & render live embedded 3D Raspberry Pi 5 ONLY when Chromium rpi tab is open!
      if (this.os.shouldRenderPi5() && this.pi5Renderer && this.pi5Board) {
        if (this.os.pi5Spin && !this.reducedMotion) this.pi5Angle += dt * 0.55;
        this.pi5Board.rotation.y = this.pi5Angle + (this.os.pi5YawOffset || 0);
        const p5Target = this.os.pi5Explode ? 1 : 0;
        this.pi5ExplodeProg += (p5Target - this.pi5ExplodeProg) * 0.1;
        if (this.pi5Board.userData?.layers) {
          const ly = this.pi5Board.userData.layers;
          const pe = this.pi5ExplodeProg;
          ly.pcb.position.y = -0.35 * pe;
          ly.chips.position.y = 0.55 * pe;
          ly.shields.position.y = 1.25 * pe;
          ly.gpio.position.y = 1.85 * pe;
        }
        this.pi5Renderer.render(this.pi5Scene, this.pi5Cam);
      }

      // Render animated live OS desktop onto 3D Monitor CanvasTexture
      this.os.tick(dt);
      this.os.render();
      if (this.screenTex) this.screenTex.needsUpdate = true;

      // Smoothly animate exploded Pi 500 hardware layers
      const target = this.exploded ? 1 : 0;
      this.explodeProgress += (target - this.explodeProgress) * 0.1;
      if (this.pi500Obj?.userData?.layers) {
        const layers = this.pi500Obj.userData.layers;
        const e = this.explodeProgress;
        layers.pcb.position.y = -0.35 * e;
        layers.chips.position.y = 0.65 * e;
        layers.shields.position.y = 1.6 * e;
        layers.gpio.position.y = 2.4 * e;
      }

      // Gentle rising steam wisps above Raspberry Pi coffee mug
      if (this.mugObj?.userData?.wisps && !this.reducedMotion) {
        const t = now * 0.001;
        this.mugObj.userData.wisps.forEach((w) => {
          const cycle = (t * 0.35 + w.phase) % 1;
          w.mesh.position.y = w.baseY + cycle * 0.55;
          w.mesh.rotation.y += dt * 0.4;
          w.mat.opacity = Math.sin(cycle * Math.PI) * 0.085;
        });
      }

      // Smooth preset camera transitions
      if (this.cameraGoal) {
        this.camera.position.lerp(this.cameraGoal.pos, 0.1);
        this.controls.target.lerp(this.cameraGoal.target, 0.1);
        if (this.camera.position.distanceTo(this.cameraGoal.pos) < 0.04) {
          this.cameraGoal = null;
        }
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}

export const pi500KitViewer = new Pi500KitViewer();
