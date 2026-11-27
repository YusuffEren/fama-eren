import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildLibraryHall, CAMERA_PRESETS, HALL_BOUNDS } from './libraryHall.js';
import { ensureBookCoverTexture, ensureBookSpineTexture, hydrateNextSpineBatch } from './bookFactory.js';

const LIGHTING_MOODS = {
  candlelight: {
    bg: 0x0b0807,
    fogColor: 0x100b09,
    fogDensity: 0.022,
    hemiSky: 0x52638a,
    hemiGround: 0x452917,
    hemiInt: 0.95,
    chandelierColor: 0xffc070,
    chandelierInt: 3.4,
    goalSpotColor: 0xffd796,
    goalSpotInt: 3.1,
    bankerColor: 0xffc975,
    bankerInt: 2.5,
    windowColor: 0x7aa0e0,
    windowInt: 1.55,
    wingInt: 2.15,
    skyColor: 0x0a1428,
    moonVisible: true,
    starsOpacity: 0.85,
    rainOpacity: 0.0,
    shaftColor: 0x7d9fd9,
    shaftOpacity: 0.042
  },
  morning: {
    bg: 0x1e1812,
    fogColor: 0x261d15,
    fogDensity: 0.015,
    hemiSky: 0xffe8c6,
    hemiGround: 0x573722,
    hemiInt: 1.25,
    chandelierColor: 0xffd9a2,
    chandelierInt: 1.65,
    goalSpotColor: 0xffe4b8,
    goalSpotInt: 2.1,
    bankerColor: 0xffd28c,
    bankerInt: 1.3,
    windowColor: 0xffd596,
    windowInt: 3.6,
    wingInt: 1.85,
    skyColor: 0x89a9cc,
    moonVisible: false,
    starsOpacity: 0.0,
    rainOpacity: 0.0,
    shaftColor: 0xffdf9e,
    shaftOpacity: 0.065
  },
  rain: {
    bg: 0x070a0f,
    fogColor: 0x0b1018,
    fogDensity: 0.028,
    hemiSky: 0x384d6b,
    hemiGround: 0x351f11,
    hemiInt: 0.78,
    chandelierColor: 0xffb45c,
    chandelierInt: 3.7,
    goalSpotColor: 0xffcc7e,
    goalSpotInt: 3.3,
    bankerColor: 0xffbc62,
    bankerInt: 3.1,
    windowColor: 0x5d82b0,
    windowInt: 1.35,
    wingInt: 2.0,
    skyColor: 0x101c2c,
    moonVisible: false,
    starsOpacity: 0.1,
    rainOpacity: 0.55,
    shaftColor: 0x6889b8,
    shaftOpacity: 0.032
  }
};

export class LibrarySceneController {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(LIGHTING_MOODS.candlelight.bg);
    this.scene.fog = new THREE.FogExp2(LIGHTING_MOODS.candlelight.fogColor, LIGHTING_MOODS.candlelight.fogDensity);

    this.camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.08, 60);
    this.camera.position.copy(CAMERA_PRESETS.overview.pos);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;

    // Subtle cinematic post-processing bloom only for bright lamp filaments & candle glow (never washes out plaques)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.24, // strength
      0.48, // radius
      0.94  // threshold
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // Build lighting rig
    this.setupLights();

    // Build 3D library hall
    this.hall = buildLibraryHall(this.scene);

    // Camera navigation state (smooth damped orbit + WASD stroll + fly-to animations)
    this.camTarget = CAMERA_PRESETS.overview.target.clone();
    this.desiredCamPos = CAMERA_PRESETS.overview.pos.clone();
    this.desiredCamTarget = CAMERA_PRESETS.overview.target.clone();
    this.flyToActive = false;
    this.introOrbitMode = true; // Gentle slow orbit while welcome modal is open

    this.isDragging = false;
    this.dragMoved = false;
    this.pointerDownPos = { x: 0, y: 0 };
    this.lastPointer = { x: 0, y: 0 };
    this.keys = new Set();

    // Raycasting state
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2(-99, -99);
    this.hoveredMeta = null;
    this.selectedMeta = null;

    this.clock = new THREE.Clock();
    this.tempVec = new THREE.Vector3();
    this.tempForward = new THREE.Vector3();
    this.tempRight = new THREE.Vector3();

    this.bindEvents();
    this.applyMood('candlelight');
    this.animate();
  }

  setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0x3b486b, 0x2e1b0f, 0.65);
    this.scene.add(this.hemiLight);

    // Main Chandelier warm radiance
    this.chandelierLight = new THREE.PointLight(0xffba63, 3.1, 18, 1.35);
    this.chandelierLight.position.set(0, 4.15, -0.35);
    this.chandelierLight.castShadow = true;
    this.chandelierLight.shadow.mapSize.set(1024, 1024);
    this.chandelierLight.shadow.bias = -0.0005;
    this.scene.add(this.chandelierLight);

    // Dedicated warm gallery lighting aimed directly at the 2026 Goal Showcase shelves (below plaque to prevent glare!)
    this.goalLight = new THREE.SpotLight(0xffd796, 3.1, 11, Math.PI / 2.4, 0.72, 1.15);
    this.goalLight.position.set(0, 3.35, -4.5);
    this.goalLight.target.position.set(0, 1.75, -7.35);
    this.scene.add(this.goalLight, this.goalLight.target);

    // Banker's lamp warm pool on reading table
    this.bankerLight = new THREE.PointLight(0xffc975, 2.5, 6.5, 1.45);
    this.bankerLight.position.set(-0.75, 1.24, 0.85);
    this.scene.add(this.bankerLight);

    // Wing warm fill lights so FAMA shelf and every bookshelf spine are warmly illuminated & legible
    const wingCoords = [
      [-4.6, 2.5, -4.05], // Dedicated warm fill for FAMA showcase
      [-4.6, 2.5, 0.05],
      [-4.6, 2.5, 4.10],
      [4.6, 2.5, -4.05],
      [4.6, 2.5, 0.05],
      [4.6, 2.5, 4.10],
      [0, 2.2, -5.2]
    ];
    this.wingLights = wingCoords.map(([x, y, z]) => {
      const l = new THREE.PointLight(0xffcf8b, 2.15, 8.8, 1.4);
      l.position.set(x, y, z);
      this.scene.add(l);
      return l;
    });

    // Arched Window exterior moonlight / sunlight directional beam
    this.windowLight = new THREE.DirectionalLight(0x6f94d8, 1.45);
    this.windowLight.position.set(0, 4.6, 8.0);
    this.windowLight.target.position.set(0, 0.4, -1.0);
    this.scene.add(this.windowLight, this.windowLight.target);
  }

  applyMood(moodKey) {
    const m = LIGHTING_MOODS[moodKey] || LIGHTING_MOODS.candlelight;
    this.currentMood = moodKey;

    this.scene.background.setHex(m.bg);
    this.scene.fog.color.setHex(m.fogColor);
    this.scene.fog.density = m.fogDensity;

    this.hemiLight.color.setHex(m.hemiSky);
    this.hemiLight.groundColor.setHex(m.hemiGround);
    this.hemiLight.intensity = m.hemiInt;

    this.chandelierLight.color.setHex(m.chandelierColor);
    this.chandelierLight.intensity = m.chandelierInt;

    this.goalLight.color.setHex(m.goalSpotColor);
    this.goalLight.intensity = m.goalSpotInt;

    this.bankerLight.color.setHex(m.bankerColor);
    this.bankerLight.intensity = m.bankerInt;

    this.windowLight.color.setHex(m.windowColor);
    this.windowLight.intensity = m.windowInt;

    if (this.wingLights && m.wingInt) {
      for (const wl of this.wingLights) wl.intensity = m.wingInt;
    }

    const anim = this.hall.animatedObjects;
    if (anim.skyMesh) anim.skyMesh.material.color.setHex(m.skyColor);
    if (anim.moonMesh) anim.moonMesh.visible = m.moonVisible;
    if (anim.starsPoints) anim.starsPoints.material.opacity = m.starsOpacity;
    if (anim.rainLines) anim.rainLines.material.opacity = m.rainOpacity;
    for (const shaft of anim.lightShafts) {
      shaft.material.color.setHex(m.shaftColor);
      shaft.material.opacity = m.shaftOpacity;
    }
  }

  setIntroOrbit(active) {
    this.introOrbitMode = active;
  }

  rebuildGoalShelf(goalCount, goalSlots, ownerName, year) {
    // Clear selection if selected item was on goal shelf
    if (this.selectedMeta && (this.selectedMeta.type === 'empty-slot' || this.selectedMeta.book?.isGoalBook)) {
      this.selectedMeta = null;
    }
    this.hoveredMeta = null;
    this.hall.rebuildGoalShelf(goalCount, goalSlots, ownerName, year);
  }

  flyToPreset(presetKey) {
    const preset = CAMERA_PRESETS[presetKey];
    if (!preset) return;
    this.introOrbitMode = false;
    this.desiredCamPos.copy(preset.pos);
    this.desiredCamTarget.copy(preset.target);
    this.flyToActive = true;
  }

  flyToBookMeta(meta) {
    if (!meta || !meta.root) return;
    this.introOrbitMode = false;

    const worldPos = new THREE.Vector3();
    meta.root.getWorldPosition(worldPos);
    worldPos.y += (meta.book?.height || 0.28) * 0.5;

    // Book spine faces +Z in its local space -> transform (0,0,1) to world space to stand right in front of it!
    const worldQuat = new THREE.Quaternion();
    meta.root.getWorldQuaternion(worldQuat);
    const frontDir = new THREE.Vector3(0, 0, 1).applyQuaternion(worldQuat).normalize();

    const standPos = worldPos.clone().addScaledVector(frontDir, 1.35);
    standPos.y = Math.max(1.1, Math.min(3.5, worldPos.y + 0.05));
    standPos.x = THREE.MathUtils.clamp(standPos.x, HALL_BOUNDS.minX, HALL_BOUNDS.maxX);
    standPos.z = THREE.MathUtils.clamp(standPos.z, HALL_BOUNDS.minZ, HALL_BOUNDS.maxZ);

    this.desiredCamPos.copy(standPos);
    this.desiredCamTarget.copy(worldPos);
    this.flyToActive = true;
    this.selectMeta(meta);
  }

  selectMeta(meta) {
    if (this.selectedMeta === meta) return;
    if (meta && meta.type === 'book') {
      ensureBookSpineTexture(meta);
      ensureBookCoverTexture(meta);
    }
    this.selectedMeta = meta;
    if (this.callbacks.onSelect) {
      this.callbacks.onSelect(meta);
    }
  }

  clearSelection() {
    this.selectedMeta = null;
    if (this.callbacks.onSelect) {
      this.callbacks.onSelect(null);
    }
  }

  getAllBookMetas() {
    return this.hall.bookMetas;
  }

  bindEvents() {
    const dom = this.canvas;

    dom.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.isDragging = true;
      this.dragMoved = false;
      this.introOrbitMode = false;
      this.flyToActive = false;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.lastPointer = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('pointermove', (e) => {
      const rect = dom.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (this.callbacks.onPointerMove) {
        this.callbacks.onPointerMove(e.clientX, e.clientY);
      }

      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 5) {
        this.dragMoved = true;
      }
      this.lastPointer = { x: e.clientX, y: e.clientY };

      // Smooth first-person / stroll look rotation around camera position
      const offset = this.desiredCamTarget.clone().sub(this.desiredCamPos);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      spherical.theta -= dx * 0.0042;
      spherical.phi = THREE.MathUtils.clamp(spherical.phi - dy * 0.0036, 0.35, Math.PI - 0.35);
      offset.setFromSpherical(spherical);
      this.desiredCamTarget.copy(this.desiredCamPos).add(offset);
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;

      if (!this.dragMoved && e.target === dom) {
        this.handleClick();
      }
    });

    dom.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.introOrbitMode = false;
        this.flyToActive = false;

        // Smooth glide forward/backward along look direction
        const dir = this.desiredCamTarget.clone().sub(this.desiredCamPos).normalize();
        const step = -Math.sign(e.deltaY) * 0.55;
        const nextPos = this.desiredCamPos.clone().addScaledVector(dir, step);

        // Clamp within library room walls
        nextPos.x = THREE.MathUtils.clamp(nextPos.x, HALL_BOUNDS.minX, HALL_BOUNDS.maxX);
        nextPos.z = THREE.MathUtils.clamp(nextPos.z, HALL_BOUNDS.minZ, HALL_BOUNDS.maxZ);
        nextPos.y = THREE.MathUtils.clamp(nextPos.y, 1.05, 3.85);

        const delta = nextPos.sub(this.desiredCamPos);
        this.desiredCamPos.add(delta);
        this.desiredCamTarget.add(delta);
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      // Ignore keyboard walking when typing in inputs
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        this.keys.add(k);
        this.introOrbitMode = false;
        this.flyToActive = false;
      } else if (k === 'escape') {
        this.clearSelection();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
    });
  }

  handleClick() {
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hall.interactables, false);
    if (hits.length > 0) {
      const meta = hits[0].object.userData;
      if (meta && (meta.type === 'book' || meta.type === 'empty-slot')) {
        this.selectMeta(meta);
        return;
      }
    }
    this.clearSelection();
  }

  updateWalking(dt) {
    if (this.keys.size === 0) return;

    this.tempForward.copy(this.desiredCamTarget).sub(this.desiredCamPos);
    this.tempForward.y = 0;
    if (this.tempForward.lengthSq() < 0.0001) return;
    this.tempForward.normalize();

    this.tempRight.crossVectors(this.tempForward, THREE.Object3D.DEFAULT_UP).normalize();

    const move = this.tempVec.set(0, 0, 0);
    if (this.keys.has('w') || this.keys.has('arrowup')) move.add(this.tempForward);
    if (this.keys.has('s') || this.keys.has('arrowdown')) move.sub(this.tempForward);
    if (this.keys.has('d') || this.keys.has('arrowright')) move.add(this.tempRight);
    if (this.keys.has('a') || this.keys.has('arrowleft')) move.sub(this.tempRight);

    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(3.3 * dt);
      const nextX = THREE.MathUtils.clamp(this.desiredCamPos.x + move.x, HALL_BOUNDS.minX, HALL_BOUNDS.maxX);
      const nextZ = THREE.MathUtils.clamp(this.desiredCamPos.z + move.z, HALL_BOUNDS.minZ, HALL_BOUNDS.maxZ);

      // Gentle collision box around central reading table (x: -1.65..1.65, z: 0.1..2.0)
      let dx = nextX - this.desiredCamPos.x;
      let dz = nextZ - this.desiredCamPos.z;
      if (Math.abs(nextX) < 1.65 && nextZ > 0.15 && nextZ < 2.0) {
        if (Math.abs(this.desiredCamPos.x) >= 1.65) dx = 0;
        else dz = 0;
      }

      this.desiredCamPos.x += dx;
      this.desiredCamPos.z += dz;
      this.desiredCamTarget.x += dx;
      this.desiredCamTarget.z += dz;
    }
  }

  updateHoverRaycast() {
    if (this.isDragging || this.introOrbitMode) {
      if (this.hoveredMeta) {
        this.hoveredMeta = null;
        this.canvas.style.cursor = 'grab';
        if (this.callbacks.onHover) this.callbacks.onHover(null);
      }
      return;
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hall.interactables, false);
    const hitMeta = hits.length > 0 ? hits[0].object.userData : null;

    if (hitMeta !== this.hoveredMeta) {
      this.hoveredMeta = hitMeta;
      if (hitMeta && hitMeta.type === 'book') {
        ensureBookSpineTexture(hitMeta);
      }
      this.canvas.style.cursor = hitMeta ? 'pointer' : 'grab';
      if (this.callbacks.onHover) {
        this.callbacks.onHover(hitMeta);
      }
    }
  }

  animate = () => {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    // Progressively paint unique book spine textures in smooth batches (zero startup lag!)
    hydrateNextSpineBatch(26);

    // 1. Camera movement
    if (this.introOrbitMode) {
      const angle = elapsed * 0.12;
      this.camera.position.set(Math.sin(angle) * 4.3, 2.25 + Math.sin(elapsed * 0.35) * 0.12, Math.cos(angle) * 4.2);
      this.camTarget.set(0, 1.85, -1.6);
      this.camera.lookAt(this.camTarget);
    } else {
      this.updateWalking(dt);
      const damp = this.flyToActive ? 4.2 : 8.5;
      const factor = 1 - Math.exp(-damp * dt);
      this.camera.position.lerp(this.desiredCamPos, factor);
      this.camTarget.lerp(this.desiredCamTarget, factor);
      this.camera.lookAt(this.camTarget);

      if (this.flyToActive && this.camera.position.distanceTo(this.desiredCamPos) < 0.04) {
        this.flyToActive = false;
      }
    }

    // 2. Raycast hover & smooth book pull-out spring animations
    this.updateHoverRaycast();

    for (const mesh of this.hall.interactables) {
      const meta = mesh.userData;
      if (!meta) continue;

      const isHovered = this.hoveredMeta === meta;
      const isSelected = this.selectedMeta === meta;

      if (meta.type === 'book') {
        const targetPull = isSelected ? 0.24 : isHovered ? 0.085 : 0;
        const targetRotY = isSelected ? -0.48 : 0;
        const targetLift = isSelected ? 0.03 : isHovered ? 0.008 : 0;

        meta.root.position.z = THREE.MathUtils.lerp(meta.root.position.z, meta.baseLocalPos.z + targetPull, dt * 10);
        meta.root.position.y = THREE.MathUtils.lerp(meta.root.position.y, meta.baseLocalPos.y + targetLift, dt * 10);
        meta.root.rotation.y = THREE.MathUtils.lerp(meta.root.rotation.y, meta.baseLocalRot.y + targetRotY, dt * 8);

        if (meta.spineMat) {
          const targetEmissive = isSelected ? 0.28 : isHovered ? 0.14 : 0;
          meta.spineMat.emissive.setHex(0xd4a44a);
          meta.spineMat.emissiveIntensity = THREE.MathUtils.lerp(meta.spineMat.emissiveIntensity, targetEmissive, dt * 10);
        }
      } else if (meta.type === 'empty-slot') {
        const pulse = 0.26 + Math.sin(elapsed * 2.2 + meta.slotIndex * 0.4) * 0.1;
        const targetPull = isSelected ? 0.11 : isHovered ? 0.065 : 0;
        meta.root.position.z = THREE.MathUtils.lerp(meta.root.position.z, meta.baseLocalPos.z + targetPull, dt * 10);
        meta.spineMat.emissiveIntensity = isSelected ? 0.85 : isHovered ? 0.72 : pulse;
        meta.glassMat.opacity = isSelected ? 0.42 : isHovered ? 0.35 : 0.18;
        meta.edgesMat.opacity = isHovered || isSelected ? 0.95 : 0.5;
      }
    }

    // 3. Living ambient details (globe rotation, chandelier flicker, coffee steam, dust motes, rain)
    const anim = this.hall.animatedObjects;

    for (const g of anim.globes) {
      g.rotation.y += dt * 0.18;
    }

    // Gentle candle & chandelier warm organic flicker
    const flicker = 1 + Math.sin(elapsed * 5.2) * 0.025 + Math.cos(elapsed * 11.7) * 0.015;
    if (this.currentMood) {
      this.chandelierLight.intensity = LIGHTING_MOODS[this.currentMood].chandelierInt * flicker;
    }

    // Rising coffee mug steam sprites
    for (const s of anim.steamSprites) {
      const t = (elapsed * 0.28 + s.offset) % 1;
      s.mesh.position.y = 0.10 + t * 0.24;
      s.mesh.position.x = Math.sin(elapsed * 1.3 + s.offset * 8) * 0.016;
      const sc = 0.042 + t * 0.065;
      s.mesh.scale.set(sc, sc, 1);
      s.mesh.material.opacity = Math.sin(t * Math.PI) * 0.12;
    }

    // Drifting golden dust motes
    if (anim.dustPoints) {
      const posAttr = anim.dustPoints.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) + Math.sin(elapsed * 0.4 + i) * 0.0006;
        let x = posAttr.getX(i) + Math.cos(elapsed * 0.3 + i * 0.7) * 0.0005;
        if (y > 4.9) y = 0.6;
        posAttr.setXYZ(i, x, y, posAttr.getZ(i));
      }
      posAttr.needsUpdate = true;
    }

    // Animated rain outside window when in rain mood
    if (anim.rainLines && this.currentMood === 'rain') {
      const rPos = anim.rainLines.geometry.attributes.position;
      for (let i = 0; i < rPos.count; i += 2) {
        let y1 = rPos.getY(i) - dt * 5.8;
        let y2 = rPos.getY(i + 1) - dt * 5.8;
        if (y1 < 0.9) {
          y1 = 4.7;
          y2 = 4.42;
        }
        rPos.setY(i, y1);
        rPos.setY(i + 1, y2);
      }
      rPos.needsUpdate = true;
    }

    this.composer.render();
  };
}
