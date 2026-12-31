import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { BOARDS_CATALOG } from './boards.catalog.js';
import { buildBoard3D } from './board-builder.js';

/**
 * Singleton Three.js WebGL viewer for Raspberry Pi Pico family & ESP32-S3.
 * Reuses a single WebGL context across Slides 1, 2, 3, and 12.
 */
class PicoViewer {
  constructor() {
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.controls = null;
    this.container = null;
    this.resizeObserver = null;
    this.rafId = null;

    this.boardGroup = null;
    this.currentId = null;
    this.ledMesh = null;
    this.ledLight = null;
    this.ledOn = false;
    this.ledPulse = false;

    this.exploded = false;
    this.explodeProgress = 0;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  ensureInit() {
    if (this.renderer) return;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 16 / 10, 0.1, 80);
    this.camera.position.set(2.4, 5.2, 7.6);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = 'pico-three-canvas';

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x0f1f24, 1.05));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(8, 12, 10);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x06b6d4, 0.9);
    rim.position.set(-8, 6, -8);
    this.scene.add(rim);

    // Subtle glowing virtual onboard LED marker attached to Pico models
    this.ledMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x1e293b })
    );
    this.ledLight = new THREE.PointLight(0x22c55e, 0, 3.8, 1.6);
    this.ledLight.position.set(0, 0.28, 0);
    this.ledMesh.add(this.ledLight);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 16;
    this.controls.autoRotate = !this.reducedMotion;
    this.controls.autoRotateSpeed = 1.1;

    this.startLoop();
  }

  loadBoard(boardId) {
    this.ensureInit();
    const id = BOARDS_CATALOG[boardId] ? boardId : 'pico-2w';
    if (this.currentId === id && this.boardGroup) return;
    this.currentId = id;

    if (this.boardGroup) {
      this.scene.remove(this.boardGroup);
      this.boardGroup = null;
    }

    const spec = BOARDS_CATALOG[id];
    this.boardGroup = buildBoard3D(spec);
    this.scene.add(this.boardGroup);

    // Position virtual onboard status LED on Pico / ESP32 boards
    if (id.startsWith('pico')) {
      this.ledMesh.visible = true;
      this.ledMesh.position.set(-2.05, 0.22, -0.58);
      this.boardGroup.add(this.ledMesh);
    } else {
      this.ledMesh.visible = false;
    }

    this.setOnboardLed(this.ledOn);
  }

  setOnboardLed(on) {
    this.ledOn = Boolean(on);
    if (!this.ledMesh || !this.ledLight) return;
    if (this.ledOn) {
      this.ledMesh.material.color.setHex(0x4ade80);
      this.ledLight.intensity = 6;
    } else {
      this.ledMesh.material.color.setHex(0x1e293b);
      this.ledLight.intensity = 0;
    }
  }

  setLedPulse(enabled) {
    this.ledPulse = Boolean(enabled);
  }

  setExploded(val) {
    this.exploded = Boolean(val);
  }

  setAutoRotate(val) {
    if (this.controls) this.controls.autoRotate = Boolean(val) && !this.reducedMotion;
  }

  mount(container, boardId = 'pico-2w', { pulseLed = false, autoRotate = true, cam = [2.4, 5.0, 7.6] } = {}) {
    this.ensureInit();
    if (this.resizeObserver) this.resizeObserver.disconnect();
    this.container = container;
    this.exploded = false;
    this.explodeProgress = 0;
    this.ledPulse = pulseLed;

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    const hint = document.createElement('span');
    hint.className = 'pico-hint';
    hint.textContent = 'Drag 360° · Scroll zoom';
    container.appendChild(hint);

    this.loadBoard(boardId);
    this.camera.position.set(...cam);
    this.controls.target.set(0, 0.1, 0);
    this.controls.autoRotate = Boolean(autoRotate) && !this.reducedMotion;
    this.controls.update();

    this.resize();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
  }

  resize() {
    if (!this.container || !this.renderer || !this.camera) return;
    const r = this.container.getBoundingClientRect();
    const w = Math.max(200, Math.floor(r.width));
    const h = Math.max(180, Math.floor(r.height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  startLoop() {
    if (this.rafId) return;
    const tick = (now) => {
      this.rafId = requestAnimationFrame(tick);
      if (!this.container || !document.body.contains(this.container)) return;

      if (this.ledPulse) {
        const blink = Math.floor(now / 550) % 2 === 0;
        this.setOnboardLed(blink);
      }

      const target = this.exploded ? 1 : 0;
      this.explodeProgress += (target - this.explodeProgress) * 0.1;
      if (this.boardGroup?.userData?.layers) {
        const ly = this.boardGroup.userData.layers;
        const e = this.explodeProgress;
        ly.pcb.position.y = -0.3 * e;
        ly.chips.position.y = 0.55 * e;
        ly.shields.position.y = 1.2 * e;
        ly.gpio.position.y = 1.8 * e;
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}

export const picoViewer = new PicoViewer();
