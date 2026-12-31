import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { BOARDS_CATALOG } from './boards.catalog.js';
import { buildBoard3D } from './board-builder.js';

/**
 * Singleton Three.js WebGL Stage Manager.
 * Reuses one GPU context across all slides to prevent WebGL context loss.
 */
class PiThreeViewer {
  constructor() {
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.controls = null;
    this.stageGroup = null;
    this.rimLight = null;
    this.particles = null;
    this.container = null;
    this.resizeObserver = null;
    this.rafId = null;

    this.activeModelId = null;
    this.secondaryModelId = null;
    this.compareMode = 'overlay'; // for Slide 5 dual-board scale view
    this.exploded = false;
    this.explodeProgress = 0;
    this.autoRotate = true;
    this.showLabels = true;
    this.labelsLayer = null;
    this.labelElements = [];
    this.popProgress = 1;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  ensureInit() {
    if (this.renderer) return;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(36, 16 / 10, 0.1, 100);
    this.camera.position.set(5.4, 7.6, 8.8);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'three-canvas';

    // Procedural studio reflection environment (metallic USB/GPIO sheen with zero external HDR files)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0c1412);
    const panelGeo = new THREE.PlaneGeometry(18, 10);
    const pTop = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    pTop.position.set(0, 10, 0);
    pTop.rotation.x = Math.PI / 2;
    envScene.add(pTop);
    const pSide = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xffe0a8 }));
    pSide.position.set(12, 4, 6);
    pSide.lookAt(0, 0, 0);
    envScene.add(pSide);
    const pCool = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0x67e8f9 }));
    pCool.position.set(-12, 5, -6);
    pCool.lookAt(0, 0, 0);
    envScene.add(pCool);
    this.scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();

    // Lighting rig
    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x0b1512, 0.85);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(7, 13, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 32;
    key.shadow.camera.left = -8;
    key.shadow.camera.right = 8;
    key.shadow.camera.top = 8;
    key.shadow.camera.bottom = -8;
    this.scene.add(key);

    this.rimLight = new THREE.PointLight(0xe31c58, 34, 24, 1.5);
    this.rimLight.position.set(-6.5, 4.2, -5.5);
    this.scene.add(this.rimLight);

    const warmFill = new THREE.DirectionalLight(0xfbbf24, 0.6);
    warmFill.position.set(-8, 3, 6);
    this.scene.add(warmFill);

    // Subtle floating silicon dust / signal particles
    const ptCount = 56;
    const positions = new Float32Array(ptCount * 3);
    for (let i = 0; i < ptCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6 + 1;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particles = new THREE.Points(
      ptGeo,
      new THREE.PointsMaterial({ color: 0xd4a359, size: 0.09, transparent: true, opacity: 0.42 })
    );
    this.scene.add(this.particles);

    // Subtle circular display shadow plinth
    const shadowPlane = new THREE.Mesh(
      new THREE.CircleGeometry(7.2, 48),
      new THREE.ShadowMaterial({ opacity: 0.34 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.6;
    shadowPlane.receiveShadow = true;
    this.scene.add(shadowPlane);

    this.stageGroup = new THREE.Group();
    this.scene.add(this.stageGroup);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.6;
    this.controls.maxDistance = 19;
    this.controls.autoRotate = !this.reducedMotion;
    this.controls.autoRotateSpeed = 1.45;
    this.controls.maxPolarAngle = Math.PI * 0.88;

    this.startLoop();
  }

  mount(container, { modelId, secondaryId = null, compareMode = 'overlay', accent = '#e31c58' }) {
    this.ensureInit();

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }

    this.container = container;
    this.exploded = false;
    this.explodeProgress = 0;
    this.compareMode = compareMode;

    // Move shared WebGL canvas into this slide's 3D viewport
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // Razor-sharp 3D-projected HTML component labels overlay
    this.labelsLayer = document.createElement('div');
    this.labelsLayer.className = 'v3d-labels-layer';
    this.labelsLayer.setAttribute('aria-hidden', 'true');
    container.appendChild(this.labelsLayer);

    const hint = document.createElement('span');
    hint.className = 'viewer-3d-hint';
    hint.textContent = 'Drag 360° · Scroll zoom';
    container.appendChild(hint);

    if (this.rimLight) {
      this.rimLight.color.set(accent);
    }

    this.resize();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);

    this.setModels(modelId, secondaryId);
    this.resetCamera();
  }

  setModels(modelId, secondaryId = null) {
    if (!this.stageGroup) return;
    this.activeModelId = modelId;
    this.secondaryModelId = secondaryId;

    // Clear previous meshes cleanly
    while (this.stageGroup.children.length > 0) {
      const child = this.stageGroup.children[0];
      this.stageGroup.remove(child);
    }

    const spec = BOARDS_CATALOG[modelId] || BOARDS_CATALOG['pi5'];
    const primary = buildBoard3D(spec);
    primary.userData.role = 'primary';
    this.stageGroup.add(primary);

    if (secondaryId && BOARDS_CATALOG[secondaryId]) {
      const secondary = buildBoard3D(BOARDS_CATALOG[secondaryId]);
      secondary.userData.role = 'secondary';
      this.stageGroup.add(secondary);
      this.applyCompareLayout();
    } else {
      primary.position.set(0, 0, 0);
    }

    // Trigger smooth pop/spin entrance
    this.popProgress = this.reducedMotion ? 1 : 0;
    this.rebuildCalloutElements();
  }

  rebuildCalloutElements() {
    if (!this.labelsLayer) return;
    this.labelsLayer.innerHTML = '';
    this.labelElements = [];

    const boards = this.stageGroup?.children || [];
    // Keep labels focused on the main hero/inspected board (secondary board on Slide 5 compare)
    const targetBoard = boards.length > 1 ? boards[1] : boards[0];
    if (!targetBoard) return;

    const callouts = targetBoard.userData?.callouts || [];
    callouts.forEach((c) => {
      const el = document.createElement('div');
      el.className = 'v3d-callout';
      el.innerHTML = `<span class="v3d-callout-dot"></span><span class="v3d-callout-box"><strong>${c.label}</strong>${c.detail ? `<small>${c.detail}</small>` : ''}</span>`;
      this.labelsLayer.appendChild(el);
      this.labelElements.push({ el, board: targetBoard, callout: c });
    });
  }

  setLabelsVisible(visible) {
    this.showLabels = Boolean(visible);
    if (this.labelsLayer) {
      this.labelsLayer.classList.toggle('is-hidden', !this.showLabels);
    }
  }

  setCompareMode(mode) {
    this.compareMode = mode;
    this.applyCompareLayout();
  }

  applyCompareLayout() {
    const primary = this.stageGroup?.children.find((c) => c.userData.role === 'primary');
    const secondary = this.stageGroup?.children.find((c) => c.userData.role === 'secondary');
    if (!primary || !secondary) return;

    if (this.compareMode === 'side') {
      primary.position.set(-4.3, 0, 0);
      secondary.position.set(3.9, 0, 0);
    } else {
      // Hover Pi Zero directly over full-size Model B+ in 3D depth!
      primary.position.set(0, -0.5, 0);
      secondary.position.set(-0.2, 1.45, 0.25);
    }
  }

  setExploded(exploded) {
    this.exploded = Boolean(exploded);
  }

  setAutoRotate(enabled) {
    this.autoRotate = Boolean(enabled);
    if (this.controls) {
      this.controls.autoRotate = this.autoRotate && !this.reducedMotion;
    }
  }

  setCameraPreset(preset) {
    if (!this.camera || !this.controls) return;
    if (preset === 'top') {
      this.camera.position.set(0, 12.2, 1.8);
    } else if (preset === 'side') {
      this.camera.position.set(10.5, 2.5, 4.2);
    } else {
      this.camera.position.set(4.8, 7.2, 9.2);
    }
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  resetCamera() {
    this.setCameraPreset('iso');
  }

  resize() {
    if (!this.container || !this.renderer || !this.camera) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(200, Math.floor(rect.height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  startLoop() {
    if (this.rafId) return;
    const clock = new THREE.Clock();

    const animate = () => {
      this.rafId = requestAnimationFrame(animate);
      if (!this.container || !document.body.contains(this.container)) return;

      const t = clock.getElapsedTime();

      // Smooth 3D entrance pop & subtle spin
      if (this.popProgress < 1) {
        this.popProgress = Math.min(1, this.popProgress + 0.045);
        const ease = 1 - Math.pow(1 - this.popProgress, 3);
        this.stageGroup.scale.setScalar(0.62 + 0.38 * ease);
        this.stageGroup.rotation.y = (1 - ease) * Math.PI * 0.65;
      } else {
        this.stageGroup.scale.setScalar(1);
      }

      // Smooth hover bob when not reduced motion
      if (!this.reducedMotion) {
        this.stageGroup.position.y = Math.sin(t * 1.35) * 0.14;
        if (this.particles) {
          this.particles.rotation.y = t * 0.03;
        }
      }

      // Smoothly interpolate Exploded View layer separation
      const targetExplode = this.exploded ? 1 : 0;
      this.explodeProgress += (targetExplode - this.explodeProgress) * 0.1;

      this.stageGroup.children.forEach((board) => {
        const layers = board.userData?.layers;
        if (!layers) return;
        const e = this.explodeProgress;
        const isKeyboard = board.userData?.spec?.form === 'keyboard';
        if (isKeyboard) {
          layers.pcb.position.y = -0.95 * e;     // Bottom tapered red/white tray
          layers.ports.position.y = 0.2 * e;     // Attached rear ports move WITH motherboard
          layers.chips.position.y = 0.2 * e;     // Complete green PCB + soldered ports + NVMe SSD
          layers.shields.position.y = 1.35 * e;  // Upper chassis plate
          layers.gpio.position.y = 2.25 * e;     // Floating white RGB keycaps on top
        } else {
          layers.pcb.position.y = -0.35 * e;
          layers.chips.position.y = 0.65 * e;
          layers.ports.position.y = 1.25 * e;
          layers.gpio.position.y = 1.8 * e;
          layers.shields.position.y = 2.15 * e;
        }

        // Live animated rainbow RGB backlight wave on Pi 500+
        if (board.userData?.rgbLeds && !this.reducedMotion) {
          const waveOffset = t * 0.24;
          board.userData.rgbLeds.forEach((led) => {
            const hue = (led.phase - waveOffset) % 1;
            const hWrapped = hue < 0 ? hue + 1 : hue;
            led.mat.color.setHSL(hWrapped, 1.0, 0.56);
          });
          if (board.userData.rgbLights) {
            board.userData.rgbLights.forEach((item) => {
              const hue = (item.phase - waveOffset) % 1;
              item.light.color.setHSL(hue < 0 ? hue + 1 : hue, 1.0, 0.56);
            });
          }
          if (board.userData.rgbTexture) {
            board.userData.rgbTexture.offset.x = waveOffset % 1;
          }
        }
      });

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.updateProjectedLabels();
    };

    animate();
  }

  updateProjectedLabels() {
    if (!this.labelsLayer || !this.showLabels || !this.labelElements.length) return;
    const rect = this.container.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const tmp = new THREE.Vector3();

    this.labelElements.forEach(({ el, board, callout }) => {
      const layerGroup = board.userData?.layers?.[callout.layer];
      const layerY = layerGroup ? layerGroup.position.y : 0;
      tmp.set(callout.pos.x, callout.pos.y + layerY, callout.pos.z);
      board.localToWorld(tmp);
      tmp.project(this.camera);

      // Hide callouts clipped behind camera or far off edge
      const visible = tmp.z < 1 && tmp.x >= -0.96 && tmp.x <= 0.96 && tmp.y >= -0.92 && tmp.y <= 0.92;
      if (!visible) {
        el.style.opacity = '0';
        return;
      }

      const sx = (tmp.x * 0.5 + 0.5) * w;
      const sy = (-tmp.y * 0.5 + 0.5) * h;
      el.style.opacity = this.popProgress > 0.6 ? '1' : '0';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
    });
  }
}

export const piViewer = new PiThreeViewer();
