import * as THREE from 'three';
import { makeBrushedMat, makeLaserEpoxyTex, makeCanvasTex } from '../textures.js';

/** Builds all 5 hyper-realistic PBR power semiconductor devices + toggleable internal PN/NPN/MOS layer cutaway! */
export function buildPowerDevice(kind = 'mosfet') {
  const g = new THREE.Group();
  const alum = makeBrushedMat('#e2e8f0', 0.18, 0.95);
  const copper = new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.22, metalness: 0.92, clearcoat: 0.6 });
  const epoxyMat = new THREE.MeshStandardMaterial({ color: 0x262b34, roughness: 0.44, metalness: 0.12, transparent: true, opacity: 1.0 });

  const makeLayerStack = (layers) => {
    const sg = new THREE.Group();
    const hTot = layers.length * 0.14;
    layers.forEach(([lbl, col], i) => {
      const lTex = makeCanvasTex(256, 64, (ctx, w, h) => {
        ctx.fillStyle = col; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#ffffff'; ctx.font = '800 32px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(lbl, w / 2, h / 2);
      });
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.12, 0.28),
        new THREE.MeshStandardMaterial({ map: lTex, roughness: 0.35 })
      );
      m.position.y = (layers.length - 1 - i) * 0.14 - hTot / 2 + 0.08;
      sg.add(m);
    });
    sg.visible = false;
    return sg;
  };

  let inner = null;
  const makeTo220 = (lines, sub, layers) => {
    const faceMat = new THREE.MeshStandardMaterial({ map: makeLaserEpoxyTex(lines, sub), roughness: 0.38, metalness: 0.14, transparent: true, opacity: 1.0 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.44, 0.62), [epoxyMat, epoxyMat, epoxyMat, epoxyMat, faceMat, epoxyMat]);
    body.position.y = 0.08; body.castShadow = true; g.add(body);
    // Beveled aluminum heatsink tab w/ punched mounting hole
    const ts = new THREE.Shape();
    ts.moveTo(-0.76, 0); ts.lineTo(0.76, 0); ts.lineTo(0.76, 0.88);
    ts.lineTo(0.62, 1.04); ts.lineTo(-0.62, 1.04); ts.lineTo(-0.76, 0.88); ts.closePath();
    const hole = new THREE.Path(); hole.absarc(0, 0.62, 0.26, 0, Math.PI * 2, true); ts.holes.push(hole);
    const tab = new THREE.Mesh(new THREE.ExtrudeGeometry(ts, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 2 }), alum);
    tab.position.set(0, 0.78, -0.30); tab.castShadow = true; g.add(tab);
    [-0.40, 0.0, 0.40].forEach((lx) => {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.08), alum); sh.position.set(lx, -0.78, 0.08);
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.08, 0.07), alum); pin.position.set(lx, -1.42, 0.08);
      g.add(sh, pin);
    });
    inner = makeLayerStack(layers); inner.position.set(0, 0.08, 0.02); g.add(inner);
    return faceMat;
  };

  let extraTrans = [];
  if (kind === 'diode') {
    // Axial DO-201AD Power Diode w/ silver cathode band!
    const dTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#1f232b'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#e5e7eb'; ctx.fillRect(0, 34, w, 34); // cathode band
      ctx.fillStyle = '#cbd5e1'; ctx.font = '800 32px monospace'; ctx.textAlign = 'center';
      ctx.fillText('1N5408', w / 2, 155);
    });
    const dMat = new THREE.MeshStandardMaterial({ map: dTex, roughness: 0.38, transparent: true, opacity: 1.0 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.72, 32), dMat);
    body.rotation.z = Math.PI / 2; body.position.y = 0.0; body.castShadow = true; g.add(body);
    [-1.42, 1.42].forEach((lx) => {
      const ld = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.15, 14), alum);
      ld.rotation.z = Math.PI / 2; ld.position.x = lx; g.add(ld);
    });
    inner = makeLayerStack([['P+ Anode', '#ef4444'], ['N- Drift', '#0ea5e9'], ['N+ Cathode', '#1d4ed8']]);
    inner.rotation.z = Math.PI / 2; g.add(inner);
    extraTrans = [dMat];
  } else if (kind === 'bjt') {
    extraTrans = [makeTo220(['TIP41C', 'POWER BJT'], 'B  ·  C  ·  E', [['N+ Emitter', '#38bdf8'], ['P Base', '#ef4444'], ['N Collector', '#1d4ed8']])];
  } else if (kind === 'mosfet') {
    extraTrans = [makeTo220(['IRLZ44N', 'MOSFET'], 'G  ·  D  ·  S', [['N+ Source', '#38bdf8'], ['P Body / Gate', '#f59e0b'], ['N- Drift', '#0284c7'], ['N+ Drain', '#1e3a8a']])];
  } else if (kind === 'igbt') {
    // Industrial Screw-Terminal Half-Bridge IGBT Power Module!
    const topTex = makeCanvasTex(512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#e5e7eb'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a'; ctx.font = '800 42px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText('IGBT 1200V · 100A', w / 2, 76);
      ctx.fillStyle = '#b91c1c'; ctx.font = '700 28px monospace';
      ctx.fillText('C1        E2        G1/E1', w / 2, 198);
    });
    const mMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.35, transparent: true, opacity: 1.0 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, 1.5), alum); base.position.y = -0.68; g.add(base);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.15, 1.38), [epoxyMat, epoxyMat, mMat, epoxyMat, epoxyMat, epoxyMat]);
    housing.position.y = 0.0; housing.castShadow = true; g.add(housing);
    [-0.75, 0, 0.75].forEach((tx) => {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 6), alum);
      bolt.position.set(tx, 0.68, 0); g.add(bolt);
    });
    inner = makeLayerStack([['N+ Emitter', '#38bdf8'], ['P Body', '#f59e0b'], ['N- Drift', '#0284c7'], ['P+ Collector', '#dc2626']]);
    inner.position.set(0, 0.02, 0.0); g.add(inner);
    extraTrans = [mMat];
  } else if (kind === 'scr') {
    // Classic Heavy-Duty Stud-Mount Copper SCR Thyristor w/ braided gate lead!
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.34, 6), copper);
    hex.position.y = -0.45; hex.castShadow = true; g.add(hex);
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.76, 20), copper);
    stud.position.y = -0.96; g.add(stud);
    const ceramic = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.92, 28), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, transparent: true, opacity: 1.0 }));
    ceramic.position.y = 0.18; ceramic.castShadow = true; g.add(ceramic);
    const anodeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.56, 18), alum);
    anodeTop.position.set(-0.14, 0.92, 0); g.add(anodeTop);
    const gatePin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.54, 14), alum);
    gatePin.position.set(0.24, 0.88, 0.14); gatePin.rotation.z = -0.25; g.add(gatePin);
    inner = makeLayerStack([['P+ Anode', '#ef4444'], ['N Base', '#38bdf8'], ['P Gate', '#f59e0b'], ['N+ Cathode', '#1d4ed8']]);
    inner.position.y = 0.18; g.add(inner);
    extraTrans = [ceramic.material];
  }

  let cutaway = false;
  return {
    group: g,
    setCutaway(on) {
      cutaway = on;
      if (inner) inner.visible = on;
    },
    tick(t, _dt, reduced) {
      const targetOp = cutaway ? 0.22 : 1.0;
      epoxyMat.opacity = THREE.MathUtils.lerp(epoxyMat.opacity, targetOp, 0.14);
      epoxyMat.depthWrite = !cutaway;
      extraTrans.forEach((m) => {
        m.opacity = THREE.MathUtils.lerp(m.opacity, targetOp, 0.14);
        m.depthWrite = !cutaway;
      });
      if (!reduced) g.rotation.y = Math.sin(t * 0.45) * 0.45;
    },
  };
}
