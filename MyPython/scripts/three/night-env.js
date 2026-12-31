import * as THREE from 'three';

/**
 * Generates an offline procedural Night HDRI-style equirectangular environment
 * texture processed through PMREMGenerator for crisp wet-metal & glass IBL.
 */
export function buildNightHDRI(renderer) {
  const w = 512;
  const h = 256;
  const data = new Float32Array(w * h * 4);

  // Soft studio/station light lobes in equirectangular UV space
  const lobes = [
    { u: 0.18, v: 0.62, ru: 0.09, rv: 0.07, r: 6.5, g: 4.3, b: 2.1 },  // Warm sodium station lamp
    { u: 0.44, v: 0.66, ru: 0.11, rv: 0.06, r: 3.2, g: 5.1, b: 7.4 },  // Cool LED canopy wash
    { u: 0.72, v: 0.61, ru: 0.09, rv: 0.07, r: 7.2, g: 4.8, b: 2.4 },  // Warm distant mast
    { u: 0.88, v: 0.74, ru: 0.12, rv: 0.08, r: 2.1, g: 4.4, b: 6.8 },  // Cool moonlight scatter
    { u: 0.30, v: 0.86, ru: 0.04, rv: 0.04, r: 5.5, g: 6.4, b: 9.0 },  // Crisp moon core
    { u: 0.55, v: 0.52, ru: 0.32, rv: 0.06, r: 1.4, g: 2.0, b: 3.1 }   // Horizon rain haze glow
  ];

  for (let y = 0; y < h; y++) {
    const v = y / (h - 1); // 0 = nadir, 1 = zenith
    const skyT = Math.max(0, (v - 0.48) / 0.52);
    const groundT = Math.max(0, (0.48 - v) / 0.48);

    // Base cool indigo night gradient + dark wet ground bounce
    let baseR = 0.04 + 0.12 * Math.exp(-Math.pow((v - 0.5) / 0.14, 2));
    let baseG = 0.07 + 0.17 * Math.exp(-Math.pow((v - 0.5) / 0.14, 2));
    let baseB = 0.15 + 0.28 * Math.exp(-Math.pow((v - 0.5) / 0.14, 2));

    baseR = baseR * (1 - skyT * 0.55) * (1 - groundT * 0.72);
    baseG = baseG * (1 - skyT * 0.52) * (1 - groundT * 0.7);
    baseB = baseB * (1 - skyT * 0.40) * (1 - groundT * 0.65);

    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      let r = baseR;
      let g = baseG;
      let b = baseB;

      for (const l of lobes) {
        let du = Math.abs(u - l.u);
        if (du > 0.5) du = 1 - du;
        const dv = v - l.v;
        const d2 = (du * du) / (l.ru * l.ru) + (dv * dv) / (l.rv * l.rv);
        if (d2 < 8.0) {
          const wgt = Math.exp(-d2);
          r += l.r * wgt;
          g += l.g * wgt;
          b += l.b * wgt;
        }
      }

      // Subtle horizon wet-city shimmer band
      const band = Math.exp(-Math.pow((v - 0.49) / 0.035, 2));
      const twinkle = 0.65 + 0.35 * Math.sin(u * 42.0) * Math.cos(u * 17.0);
      r += 0.28 * band * twinkle;
      g += 0.34 * band * twinkle;
      b += 0.46 * band * twinkle;

      const idx = (y * w + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 1.0;
    }
  }

  const equirect = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.magFilter = THREE.LinearFilter;
  equirect.minFilter = THREE.LinearFilter;
  equirect.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(equirect);

  equirect.dispose();
  pmrem.dispose();

  return {
    texture: envRT.texture,
    dispose() {
      envRT.dispose();
    }
  };
}
