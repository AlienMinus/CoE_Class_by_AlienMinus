import * as THREE from 'three';

/**
 * Shared spatial bounds of both landmark tunnels along the infinite -X railway line.
 * Train departs BSW (x = 0) moving in -X:
 *  - Mountain Tunnel:   x ∈ [-315, -195]  (120m long, ~10s after depart)
 *  - Underwater Tunnel: x ∈ [-605, -465]  (140m long, ~8s after mountain exit)
 */
export const TUNNEL_ZONES = {
  mountain:   { xEntry: -195, xExit: -315, len: 120, name: 'HIMALAYA PASS TUNNEL' },
  underwater: { xEntry: -465, xExit: -605, len: 140, name: 'AQUA STRAIT TUNNEL' },
};

export function getTunnelZone(x) {
  if (x <= TUNNEL_ZONES.mountain.xEntry && x >= TUNNEL_ZONES.mountain.xExit) return 'mountain';
  if (x <= TUNNEL_ZONES.underwater.xEntry && x >= TUNNEL_ZONES.underwater.xExit) return 'underwater';
  return 'open';
}

function makePortalSignTexture(title, sub, borderHex, bgHex) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.textAlign = 'center';
  ctx.fillStyle = borderHex;
  ctx.font = '800 32px "Space Grotesk", Arial, sans-serif';
  ctx.fillText(title, 256, 62);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 20px monospace';
  ctx.fillText(sub, 256, 98);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildTunnels(scene) {
  const disposables = [];
  const track = (d) => { if (d?.dispose) disposables.push(d); return d; };
  const group = new THREE.Group();
  scene.add(group);

  const concreteMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9, metalness: 0.08 }));
  const darkInnerMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.95, metalness: 0.1, side: THREE.BackSide }));
  const yellowTrimMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, emissive: 0x713f12, emissiveIntensity: 0.25 }));
  const steelRibMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.85 }));
  const greenSigMat = track(new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  const rockMat = track(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.95, metalness: 0.04, flatShading: true }));
  const snowPeakMat = track(new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.78, flatShading: true }));
  const amberBulbMat = track(new THREE.MeshBasicMaterial({ color: 0xffd580 }));
  const aquaLedMat = track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));

  /* ==================== 1. MOUNTAIN TUNNEL (x: -195 to -315, 120m) ==================== */
  const mt = TUNNEL_ZONES.mountain;
  const mtMid = (mt.xEntry + mt.xExit) / 2;
  const archR = 4.5;      // generous clearance over 6.3m catenary wire!
  const archSpringY = 3.2;

  // Construct an exact extruded hollow arch cross-section so normals & opening are guaranteed exact!
  const makeArchExtrude = (rOuter, rInner, springY, length) => {
    const s = new THREE.Shape();
    s.moveTo(-rOuter, -0.3);
    s.lineTo(-rOuter, springY);
    s.absarc(0, springY, rOuter, Math.PI, 0, true);
    s.lineTo(rOuter, -0.3);
    s.lineTo(rInner, -0.3);
    s.lineTo(rInner, springY);
    s.absarc(0, springY, rInner, 0, Math.PI, false);
    s.lineTo(-rInner, -0.3);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: length, bevelEnabled: false, curveSegments: 20 });
    g.rotateY(Math.PI / 2);
    g.translate(-length / 2, 0, 0);
    return track(g);
  };

  // Note: replace barrel helper cleanly using hollow arch extrusion (100% open over rails!)
  const mtTube = new THREE.Mesh(makeArchExtrude(archR + 0.9, archR, archSpringY, mt.len), concreteMat);
  mtTube.position.set(mtMid, 0, 0);
  mtTube.receiveShadow = true;
  group.add(mtTube);

  // Dark inner tunnel liner + ribbed steel rings + warm amber wall lamps every 20m
  const mtRibGeo = makeArchExtrude(archR + 0.05, archR - 0.16, archSpringY, 0.55);
  const lampGeo = track(new THREE.BoxGeometry(0.95, 0.18, 0.24));
  for (let rx = mt.xExit + 10; rx <= mt.xEntry - 10; rx += 20) {
    const rib = new THREE.Mesh(mtRibGeo, steelRibMat);
    rib.position.set(rx, 0, 0);
    group.add(rib);

    [-archR + 0.25, archR - 0.25].forEach((lz) => {
      const lm = new THREE.Mesh(lampGeo, amberBulbMat);
      lm.position.set(rx, 3.85, lz);
      group.add(lm);
    });
    const pt = new THREE.PointLight(0xffb74d, 10, 22, 1.5);
    pt.position.set(rx, 5.2, 0);
    group.add(pt);
  }

  // Sculpted giant snow-capped granite mountain ridge straddling OVER the tunnel (leaving mouths open!)
  const peakDefs = [
    { x: mtMid,      y: 23, z: -12, rx: 46, ry: 22, rz: 28 },
    { x: mtMid - 28, y: 19, z: 14,  rx: 34, ry: 17, rz: 24 },
    { x: mtMid + 28, y: 18, z: -18, rx: 32, ry: 16, rz: 24 },
    { x: mtMid + 14, y: 20, z: 18,  rx: 30, ry: 16, rz: 22 },
    { x: mtMid,      y: 20, z: 0,   rx: 42, ry: 11, rz: 14 }, // rock bridge straight over roof!
  ];
  const peakGeo = track(new THREE.DodecahedronGeometry(1.0, 1));
  peakDefs.forEach((pd, pi) => {
    const m = new THREE.Mesh(peakGeo, rockMat);
    m.scale.set(pd.rx, pd.ry, pd.rz);
    // Elevate center bridge rock strictly ABOVE tunnel crown (y = 7.7+) so interior stays clear!
    m.position.set(pd.x, pi === 4 ? 17.5 : pd.y * 0.45 + 3.0, pd.z);
    group.add(m);
    if (pi < 4) {
      const cap = new THREE.Mesh(peakGeo, snowPeakMat);
      cap.scale.set(pd.rx * 0.56, pd.ry * 0.34, pd.rz * 0.54);
      cap.position.set(pd.x, m.position.y + pd.ry * 0.62, pd.z);
      group.add(cap);
    }
  });

  // Grand Concrete Entry & Exit Portals w/ Yellow Clearance Arch, Sign & Green Signal Lamp
  const mtSignTex = track(makePortalSignTexture('TUNNEL 01 · HIMALAYA PASS', 'LENGTH 120m · SPEED 65 km/h', '#facc15', '#0f172a'));
  const mtSignMat = track(new THREE.MeshBasicMaterial({ map: mtSignTex }));
  const collarGeo = makeArchExtrude(archR + 1.25, archR, archSpringY, 1.3);
  const headWallGeo = track(new THREE.BoxGeometry(1.8, 3.8, 13.5));

  [{ x: mt.xEntry, dir: 1 }, { x: mt.xExit, dir: -1 }].forEach(({ x, dir }) => {
    const collar = new THREE.Mesh(collarGeo, yellowTrimMat);
    collar.position.set(x + dir * 0.4, 0, 0);
    group.add(collar);

    const lintel = new THREE.Mesh(headWallGeo, concreteMat);
    lintel.position.set(x + dir * 0.6, archSpringY + archR + 1.2, 0);
    group.add(lintel);

    const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 1.75)), mtSignMat);
    sign.position.set(x + dir * 1.56, archSpringY + archR + 1.05, 0);
    sign.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(sign);

    // Green approach signal right beside portal
    const sigPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 8)), steelRibMat);
    sigPost.position.set(x + dir * 3.8, 2.1, -3.5);
    group.add(sigPost);
    const sigBulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 10, 10)), greenSigMat);
    sigBulb.position.set(x + dir * 3.8, 4.2, -3.5);
    group.add(sigBulb);
  });

  // Flanking retaining wing walls guiding train into mountain rockface
  const wingGeo = track(new THREE.BoxGeometry(8.5, 5.2, 1.0));
  [{ x: mt.xEntry, dir: 1 }, { x: mt.xExit, dir: -1 }].forEach(({ x, dir }) => {
    [-archR - 1.1, archR + 1.1].forEach((wz) => {
      const w = new THREE.Mesh(wingGeo, concreteMat);
      w.position.set(x + dir * 4.2, 2.5, wz);
      group.add(w);
    });
  });

  /* ==================== 2. UNDERWATER GLASS TUNNEL (x: -465 to -605, 140m) ==================== */
  const uw = TUNNEL_ZONES.underwater;
  const uwMid = (uw.xEntry + uw.xExit) / 2;
  const uwR = 4.9;
  const uwSpring = 3.3;

  // Transparent panoramic aqua glass arch tube!
  const uwGlassMat = track(new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.24,
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 1.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const uwGlass = new THREE.Mesh(makeArchExtrude(uwR + 0.14, uwR, uwSpring, uw.len), uwGlassMat);
  uwGlass.position.set(uwMid, 0, 0);
  uwGlass.renderOrder = 5;
  group.add(uwGlass);

  // Steel watertight bulkhead ribs + glowing cyan LED edge strips along tunnel floor & ribs
  const uwRibGeo = makeArchExtrude(uwR + 0.42, uwR - 0.14, uwSpring, 0.72);
  for (let rx = uw.xExit + 8; rx <= uw.xEntry - 8; rx += 14) {
    const rib = new THREE.Mesh(uwRibGeo, steelRibMat);
    rib.position.set(rx, 0, 0);
    group.add(rib);

    const glowPt = new THREE.PointLight(0x38bdf8, 12, 24, 1.5);
    glowPt.position.set(rx, 5.4, 0);
    group.add(glowPt);
  }
  const ledRailGeo = track(new THREE.BoxGeometry(uw.len, 0.12, 0.14));
  [-uwR + 0.22, uwR - 0.22].forEach((lz) => {
    const lr = new THREE.Mesh(ledRailGeo, aquaLedMat);
    lr.position.set(uwMid, 0.42, lz);
    group.add(lr);
  });

  // Animated GLSL caustic ocean strait surface ABOVE the glass tunnel!
  const waterMat = track(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWp;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += sin(p.x * 0.08 + uTime * 1.6) * 0.26 + cos(p.z * 0.11 - uTime * 1.2) * 0.18;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWp = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWp;
      void main() {
        float c1 = sin(vWp.x * 0.25 + uTime * 1.4) * cos(vWp.z * 0.28 - uTime * 1.1);
        float c2 = sin(vWp.x * 0.45 - uTime * 1.9 + vWp.z * 0.22);
        float caustic = smoothstep(0.25, 0.95, 0.5 + 0.5 * (c1 * 0.6 + c2 * 0.4));
        vec3 deep = vec3(0.01, 0.10, 0.24);
        vec3 bright = vec3(0.08, 0.58, 0.85);
        vec3 col = mix(deep, bright, caustic * 0.65);
        gl_FragColor = vec4(col, 0.52);
      }
    `,
  }));
  const waterGeo = track(new THREE.PlaneGeometry(uw.len + 28, 120, 28, 20));
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(uwMid, 9.8, 0);
  waterMesh.renderOrder = 6;
  group.add(waterMesh);

  // Subtle submerged side ocean glass walls/volume giving unmistakable deep-sea blue backdrop
  const seaSideGeo = track(new THREE.PlaneGeometry(uw.len + 18, 10.6));
  const seaSideMat = track(new THREE.MeshBasicMaterial({ color: 0x062f4f, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }));
  [-18, 18].forEach((sz) => {
    const sw = new THREE.Mesh(seaSideGeo, seaSideMat);
    sw.position.set(uwMid, 4.8, sz);
    group.add(sw);
  });

  // Glowing coral/kelp pillars & animated swimming 3D fish outside the transparent tunnel!
  const kelpGeo = track(new THREE.CylinderGeometry(0.08, 0.22, 4.2, 6));
  const kelpMat = track(new THREE.MeshStandardMaterial({ color: 0x0f766e, emissive: 0x0d9488, emissiveIntensity: 0.35, roughness: 0.8 }));
  const fishGeo = track(new THREE.ConeGeometry(0.24, 0.92, 6));
  fishGeo.rotateZ(-Math.PI / 2);
  const fishColors = [0x38bdf8, 0xfacc15, 0xfb7185, 0x34d399, 0xe0f2fe];
  const fishList = [];

  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const fx = uw.xExit + 12 + (i / 23) * (uw.len - 24);
    const fz = side * (6.8 + (i % 5) * 1.45);
    if (i < 16) {
      const k = new THREE.Mesh(kelpGeo, kelpMat);
      k.position.set(fx, 2.0, fz);
      k.scale.y = 0.7 + (i % 3) * 0.35;
      group.add(k);
    }
    const fm = track(new THREE.MeshBasicMaterial({ color: fishColors[i % fishColors.length] }));
    const fish = new THREE.Mesh(fishGeo, fm);
    const fy = 2.0 + (i % 5) * 1.25;
    fish.position.set(fx, fy, fz);
    group.add(fish);
    fishList.push({ mesh: fish, baseX: fx, baseY: fy, dir: i % 2 === 0 ? 1 : -1, speed: 2.2 + (i % 4) * 0.8, phase: i * 0.9 });
  }

  // Watertight concrete sea-wall entry & exit portals w/ signs
  const uwSignTex = track(makePortalSignTexture('TUNNEL 02 · AQUA STRAIT', 'UNDERWATER 140m · GLASS ARCH', '#38bdf8', '#082f49'));
  const uwSignMat = track(new THREE.MeshBasicMaterial({ map: uwSignTex }));
  const uwCollarGeo = makeArchExtrude(uwR + 1.4, uwR, uwSpring, 1.8);
  const seaWallGeo = track(new THREE.BoxGeometry(2.2, 10.6, 52));

  [{ x: uw.xEntry, dir: 1 }, { x: uw.xExit, dir: -1 }].forEach(({ x, dir }) => {
    const collar = new THREE.Mesh(uwCollarGeo, concreteMat);
    collar.position.set(x + dir * 0.5, 0, 0);
    group.add(collar);

    // Side concrete sea-wall bulkheads holding back the water
    [-uwR - 14.2, uwR + 14.2].forEach((sz) => {
      const wall = new THREE.Mesh(track(new THREE.BoxGeometry(2.0, 10.8, 25.5)), concreteMat);
      wall.position.set(x + dir * 0.5, 5.1, sz);
      group.add(wall);
    });
    const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 2.8, 16.5)), concreteMat);
    lintel.position.set(x + dir * 0.5, uwSpring + uwR + 1.2, 0);
    group.add(lintel);

    const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(7.8, 1.9)), uwSignMat);
    sign.position.set(x + dir * 1.66, uwSpring + uwR + 1.05, 0);
    sign.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(sign);
  });

  // Unused vars silenced & exported clean update loop
  void darkInnerMat;
  void seaWallGeo;

  function update(elapsed) {
    waterMat.uniforms.uTime.value = elapsed;
    for (let i = 0; i < fishList.length; i++) {
      const f = fishList[i];
      const swing = Math.sin(elapsed * 0.6 + f.phase) * 9.5;
      f.mesh.position.x = f.baseX + swing;
      f.mesh.position.y = f.baseY + Math.sin(elapsed * 1.8 + f.phase) * 0.35;
      f.mesh.rotation.y = Math.cos(elapsed * 0.6 + f.phase) >= 0 ? 0 : Math.PI;
    }
  }

  function dispose() {
    disposables.forEach((d) => { try { d.dispose(); } catch {} });
    scene.remove(group);
  }

  return { group, update, dispose };
}
