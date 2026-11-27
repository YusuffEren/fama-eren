import * as THREE from 'three';
import {
  createWoodTextures,
  createParquetTextures,
  createRugTexture,
  createWallTexture,
  createBrassPlaqueTexture,
  getSoftCircleTexture
} from './textures.js';
import { createBookMesh, createReservedSlotMesh } from './bookFactory.js';
import { LIBRARY_CATALOG, SECTIONS } from '../data/booksCatalog.js';

export const HALL_BOUNDS = {
  minX: -5.4,
  maxX: 5.4,
  minZ: -5.9,
  maxZ: 6.2
};

export const CAMERA_PRESETS = {
  overview: {
    label: 'Genel Bakış',
    pos: new THREE.Vector3(0, 2.35, 5.55),
    target: new THREE.Vector3(0, 1.85, -4.5)
  },
  goal: {
    label: 'Hedef Rafım',
    pos: new THREE.Vector3(0, 1.92, -3.95),
    target: new THREE.Vector3(0, 1.85, -7.3)
  },
  fama: {
    label: 'FAMA',
    pos: new THREE.Vector3(-3.05, 1.95, -4.05),
    target: new THREE.Vector3(-6.75, 1.92, -4.05)
  },
  turk: {
    label: 'Türk Edebiyatı',
    pos: new THREE.Vector3(-3.35, 1.88, 0.05),
    target: new THREE.Vector3(-6.6, 1.82, 0.05)
  },
  klasik: {
    label: 'Dünya Klasikleri',
    pos: new THREE.Vector3(-3.35, 1.88, 4.10),
    target: new THREE.Vector3(-6.6, 1.82, 4.10)
  },
  bilimkurgu: {
    label: 'Bilim Kurgu',
    pos: new THREE.Vector3(3.35, 1.88, -4.05),
    target: new THREE.Vector3(6.6, 1.82, -4.05)
  },
  felsefe: {
    label: 'Felsefe & Tarih',
    pos: new THREE.Vector3(3.35, 1.88, 0.05),
    target: new THREE.Vector3(6.6, 1.82, 0.05)
  },
  table: {
    label: 'Okuma Masası',
    pos: new THREE.Vector3(2.2, 1.65, 2.85),
    target: new THREE.Vector3(-0.35, 0.95, 1.05)
  }
};

function createSharedMaterials() {
  const darkWoodTex = createWoodTextures({
    base: '#3a2013',
    dark: '#1d0e07',
    light: '#5a3420',
    repeat: [2, 2]
  });
  const warmWoodTex = createWoodTextures({
    base: '#4d2b18',
    dark: '#2a150b',
    light: '#724428',
    repeat: [2, 2]
  });
  const parquetTex = createParquetTextures([7, 6]);
  const rugTex = createRugTexture();
  const wallTex = createWallTexture();

  return {
    mahogany: new THREE.MeshStandardMaterial({
      map: darkWoodTex.map,
      bumpMap: darkWoodTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.46,
      metalness: 0.06
    }),
    walnut: new THREE.MeshStandardMaterial({
      map: warmWoodTex.map,
      bumpMap: warmWoodTex.bumpMap,
      bumpScale: 0.014,
      roughness: 0.42,
      metalness: 0.08
    }),
    darkTrim: new THREE.MeshStandardMaterial({
      color: 0x201008,
      roughness: 0.5,
      metalness: 0.08
    }),
    floor: new THREE.MeshStandardMaterial({
      map: parquetTex.map,
      bumpMap: parquetTex.bumpMap,
      bumpScale: 0.01,
      roughnessMap: parquetTex.roughnessMap,
      roughness: 0.46,
      metalness: 0.08
    }),
    rug: new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.92,
      metalness: 0.02
    }),
    wall: new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.88,
      metalness: 0.03
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xd4a957,
      roughness: 0.28,
      metalness: 0.88
    }),
    antiqueBrass: new THREE.MeshStandardMaterial({
      color: 0xa67c37,
      roughness: 0.36,
      metalness: 0.82
    }),
    leather: new THREE.MeshStandardMaterial({
      color: 0x4b1d17,
      roughness: 0.52,
      metalness: 0.08
    }),
    emeraldGlass: new THREE.MeshStandardMaterial({
      color: 0x0f7548,
      emissive: 0x0c5935,
      emissiveIntensity: 0.65,
      roughness: 0.18,
      metalness: 0.12
    }),
    warmBulb: new THREE.MeshStandardMaterial({
      color: 0xfff1cf,
      emissive: 0xffc66e,
      emissiveIntensity: 2.2,
      roughness: 0.2
    }),
    creamPaper: new THREE.MeshStandardMaterial({
      color: 0xefe3c6,
      roughness: 0.86,
      metalness: 0.01
    })
  };
}

// Helper: decorative curio items (mini globe, brass vase, candle holder) tucked on shelves
function createShelfCurio(type, mats) {
  const g = new THREE.Group();
  if (type === 'globe') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.05, 0.02, 16), mats.antiqueBrass);
    base.position.y = 0.01;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.06, 10), mats.brass);
    stem.position.y = 0.05;
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.062, 18, 14),
      new THREE.MeshStandardMaterial({ color: 0x3b636b, roughness: 0.45, metalness: 0.12 })
    );
    sphere.position.y = 0.125;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.004, 8, 24), mats.brass);
    ring.position.y = 0.125;
    ring.rotation.z = 0.35;
    g.add(base, stem, sphere, ring);
  } else if (type === 'hourglass') {
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.01, 14), mats.brass);
    topCap.position.y = 0.165;
    const botCap = topCap.clone();
    botCap.position.y = 0.005;
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xfff2d6,
      transparent: true,
      opacity: 0.45,
      roughness: 0.15,
      metalness: 0.2
    });
    const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.075, 14), glassMat);
    cone1.position.y = 0.122;
    cone1.rotation.x = Math.PI;
    const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.075, 14), glassMat);
    cone2.position.y = 0.048;
    const sand = new THREE.Mesh(
      new THREE.ConeGeometry(0.024, 0.035, 12),
      new THREE.MeshStandardMaterial({ color: 0xd9b372, roughness: 0.9 })
    );
    sand.position.y = 0.025;
    g.add(topCap, botCap, cone1, cone2, sand);
  } else {
    // Brass candlestick
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.042, 0.018, 14), mats.brass);
    foot.position.y = 0.009;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.015, 0.08, 12), mats.brass);
    neck.position.y = 0.055;
    const wax = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.015, 0.09, 12),
      mats.creamPaper
    );
    wax.position.y = 0.135;
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 10), mats.warmBulb);
    flame.scale.set(0.75, 1.5, 0.75);
    flame.position.y = 0.19;
    g.add(foot, neck, wax, flame);
  }
  return g;
}

export function buildLibraryHall(scene) {
  const mats = createSharedMaterials();
  const root = new THREE.Group();
  scene.add(root);

  const interactables = []; // Raycastable book & empty-slot main meshes
  const bookMetas = [];     // All book metadata objects (for search & animation)
  const animatedObjects = {
    globes: [],
    ladders: [],
    candles: [],
    steamSprites: [],
    dustPoints: null,
    rainLines: null,
    skyMesh: null,
    moonMesh: null,
    starsPoints: null,
    lightShafts: []
  };

  const ROOM_W = 14.4;
  const ROOM_D = 15.6;
  const ROOM_H = 5.6;

  // -------------------------------------------------------------------------
  // 1. FLOOR, RUG, WALLS & COFFERED CEILING
  // -------------------------------------------------------------------------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), mats.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Ornate central woven rug
  const rug = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.012, 4.8), mats.rug);
  rug.position.set(0, 0.006, 0.9);
  rug.receiveShadow = true;
  root.add(rug);

  // Rug gold fringe trim
  const fringeGeom = new THREE.BoxGeometry(6.48, 0.005, 4.86);
  const fringe = new THREE.Mesh(
    fringeGeom,
    new THREE.MeshStandardMaterial({ color: 0xb99658, roughness: 0.95 })
  );
  fringe.position.set(0, 0.0025, 0.9);
  root.add(fringe);

  // Walls (North, West, East, and South split around grand arched window)
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, ROOM_H, 0.25), mats.wall);
  northWall.position.set(0, ROOM_H / 2, -ROOM_D / 2);
  northWall.receiveShadow = true;
  root.add(northWall);

  const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, ROOM_H, ROOM_D), mats.wall);
  westWall.position.set(-ROOM_W / 2, ROOM_H / 2, 0);
  westWall.receiveShadow = true;
  root.add(westWall);

  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, ROOM_H, ROOM_D), mats.wall);
  eastWall.position.set(ROOM_W / 2, ROOM_H / 2, 0);
  eastWall.receiveShadow = true;
  root.add(eastWall);

  // South wall with grand central window opening (window width = 4.2m, y = 0.95..4.65)
  const southLeft = new THREE.Mesh(new THREE.BoxGeometry(5.1, ROOM_H, 0.28), mats.wall);
  southLeft.position.set(-4.65, ROOM_H / 2, ROOM_D / 2);
  const southRight = new THREE.Mesh(new THREE.BoxGeometry(5.1, ROOM_H, 0.28), mats.wall);
  southRight.position.set(4.65, ROOM_H / 2, ROOM_D / 2);
  const southBottom = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.95, 0.28), mats.mahogany);
  southBottom.position.set(0, 0.475, ROOM_D / 2);
  const southTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.95, 0.28), mats.wall);
  southTop.position.set(0, ROOM_H - 0.475, ROOM_D / 2);
  root.add(southLeft, southRight, southBottom, southTop);

  // Mahogany Crown Molding & Baseboards around perimeter
  const addMolding = (w, h, d, x, y, z, mat = mats.mahogany) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    root.add(m);
  };
  addMolding(ROOM_W, 0.22, 0.22, 0, ROOM_H - 0.11, -ROOM_D / 2 + 0.15);
  addMolding(ROOM_W, 0.22, 0.22, 0, ROOM_H - 0.11, ROOM_D / 2 - 0.15);
  addMolding(0.22, 0.22, ROOM_D, -ROOM_W / 2 + 0.15, ROOM_H - 0.11, 0);
  addMolding(0.22, 0.22, ROOM_D, ROOM_W / 2 - 0.15, ROOM_H - 0.11, 0);

  // Coffered Wood Ceiling
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_W, ROOM_D),
    new THREE.MeshStandardMaterial({ color: 0x1a0e08, roughness: 0.72 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = ROOM_H;
  root.add(ceiling);

  for (let bx = -4.8; bx <= 4.8; bx += 2.4) {
    addMolding(0.24, 0.26, ROOM_D, bx, ROOM_H - 0.13, 0, mats.darkTrim);
  }
  for (let bz = -4.2; bz <= 4.2; bz += 2.8) {
    addMolding(ROOM_W, 0.22, 0.24, 0, ROOM_H - 0.11, bz, mats.darkTrim);
  }

  // Corner fluted architectural columns
  const colPositions = [
    [-ROOM_W / 2 + 0.3, -ROOM_D / 2 + 0.3],
    [ROOM_W / 2 - 0.3, -ROOM_D / 2 + 0.3],
    [-ROOM_W / 2 + 0.3, ROOM_D / 2 - 0.3],
    [ROOM_W / 2 - 0.3, ROOM_D / 2 - 0.3]
  ];
  for (const [cx, cz] of colPositions) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, ROOM_H, 0.45), mats.mahogany);
    col.position.set(cx, ROOM_H / 2, cz);
    const brassRing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.5), mats.antiqueBrass);
    brassRing.position.set(cx, ROOM_H - 0.42, cz);
    root.add(col, brassRing);
  }

  // -------------------------------------------------------------------------
  // 2. GRAND ARCHED WINDOW & EXTERIOR SKY / MOON / STARS / LIGHT SHAFTS
  // -------------------------------------------------------------------------
  const winGroup = new THREE.Group();
  winGroup.position.set(0, 0, ROOM_D / 2 - 0.05);
  root.add(winGroup);

  // Window mahogany surround frame & mullions
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.8, 0.32), mats.mahogany);
  frameL.position.set(-2.1, 2.8, 0);
  const frameR = frameL.clone();
  frameR.position.x = 2.1;
  const sill = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.14, 0.42), mats.walnut);
  sill.position.set(0, 0.96, -0.06);
  const header = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.2, 0.36), mats.mahogany);
  header.position.set(0, 4.68, 0);
  winGroup.add(frameL, frameR, sill, header);

  // Vertical and horizontal window mullions
  for (const mx of [-1.05, 0, 1.05]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.065, 3.7, 0.12), mats.darkTrim);
    mullion.position.set(mx, 2.8, 0);
    winGroup.add(mullion);
  }
  for (const my of [1.85, 2.8, 3.75]) {
    const transom = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.055, 0.12), mats.darkTrim);
    transom.position.set(0, my, 0);
    winGroup.add(transom);
  }

  // Decorative arched top tracery inside window
  const archRing = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.075, 10, 32, Math.PI), mats.mahogany);
  archRing.position.set(0, 3.75, 0);
  winGroup.add(archRing);

  // Exterior Sky Backdrop behind window
  const skyMat = new THREE.MeshBasicMaterial({ color: 0x0b162d });
  const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), skyMat);
  skyPlane.position.set(0, 3.4, 2.6);
  skyPlane.rotation.y = Math.PI;
  winGroup.add(skyPlane);
  animatedObjects.skyMesh = skyPlane;

  // Glowing Moon visible through window
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xfff5dc });
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.52, 32), moonMat);
  moon.position.set(-0.85, 3.55, 2.45);
  moon.rotation.y = Math.PI;
  winGroup.add(moon);
  animatedObjects.moonMesh = moon;

  // Starfield outside window
  const starCount = 120;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 10;
    starPos[i * 3 + 1] = 1.2 + Math.random() * 5.2;
    starPos[i * 3 + 2] = 2.4;
  }
  const starGeom = new THREE.BufferGeometry();
  starGeom.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xe6f0ff, size: 0.055, transparent: true, opacity: 0.85 });
  const stars = new THREE.Points(starGeom, starMat);
  winGroup.add(stars);
  animatedObjects.starsPoints = stars;

  // Rain streaks outside window (visible in 'rain' mood)
  const rainCount = 90;
  const rainPos = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 4.4;
    const ry = 1.0 + Math.random() * 3.8;
    const rz = 0.25 + Math.random() * 0.4;
    rainPos[i * 6] = rx;
    rainPos[i * 6 + 1] = ry;
    rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx - 0.06;
    rainPos[i * 6 + 4] = ry - 0.28;
    rainPos[i * 6 + 5] = rz;
  }
  const rainGeom = new THREE.BufferGeometry();
  rainGeom.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0x9ec5e8, transparent: true, opacity: 0.0 });
  const rainLines = new THREE.LineSegments(rainGeom, rainMat);
  winGroup.add(rainLines);
  animatedObjects.rainLines = rainLines;

  // Subtle volumetric light shafts angling inward from the arched window
  for (let i = -1; i <= 1; i++) {
    const shaftGeom = new THREE.PlaneGeometry(1.4, 5.2);
    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0x89a8df,
      transparent: true,
      opacity: 0.045,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const shaft = new THREE.Mesh(shaftGeom, shaftMat);
    shaft.position.set(i * 1.15, 2.25, -1.7);
    shaft.rotation.x = 0.52;
    winGroup.add(shaft);
    animatedObjects.lightShafts.push(shaft);
  }

  // -------------------------------------------------------------------------
  // 3. STANDARD BOOKCASE BUILDER (Grand Classical Shelving Units — ZERO DUPLICATES!)
  // -------------------------------------------------------------------------
  const placedLibraryBookIds = new Set(); // Global guard: every library book appears AT MOST ONCE!

  function buildBookcase({
    width = 3.5,
    height = 4.25,
    depth = 0.46,
    shelfYs = [0.78, 1.32, 1.86, 2.40, 2.94],
    plaqueTitle = '',
    plaqueSubtitle = '',
    position = [0, 0, 0],
    rotationY = 0,
    booksForCase = [],
    isGoalCase = false
  }) {
    const group = new THREE.Group();
    group.position.set(...position);
    group.rotation.y = rotationY;
    root.add(group);

    // Back panel
    const back = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, height - 0.1, 0.04), mats.darkTrim);
    back.position.set(0, height / 2, -depth / 2 + 0.02);
    back.receiveShadow = true;
    group.add(back);

    // Lower solid credenza cabinet base
    const baseHeight = isGoalCase ? 0.92 : 0.72;
    const base = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, baseHeight, depth + 0.04), mats.mahogany);
    base.position.set(0, baseHeight / 2, 0.01);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Base recessed walnut cabinet panels & brass knobs on all bookcases
    const panelCount = isGoalCase ? 3 : 2;
    const pw = (width - 0.46) / panelCount;
    for (let i = 0; i < panelCount; i++) {
      const px = -width / 2 + 0.23 + pw * (i + 0.5);
      const inset = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.12, baseHeight - 0.28, 0.025), mats.walnut);
      inset.position.set(px, baseHeight * 0.52, depth / 2 + 0.03);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 12), mats.brass);
      knob.position.set(px, baseHeight * 0.56, depth / 2 + 0.052);
      group.add(inset, knob);
    }

    // Side upright pilasters
    const sideW = 0.13;
    const leftSide = new THREE.Mesh(new THREE.BoxGeometry(sideW, height, depth + 0.03), mats.mahogany);
    leftSide.position.set(-width / 2 + sideW / 2, height / 2, 0);
    leftSide.castShadow = true;
    const rightSide = leftSide.clone();
    rightSide.position.x = width / 2 - sideW / 2;
    group.add(leftSide, rightSide);

    // Vertical mahogany bay divider splitting non-goal bookcases into 2 architectural bays
    const centerDivW = isGoalCase ? 0 : 0.10;
    if (!isGoalCase) {
      const divH = height - baseHeight - 0.72;
      const divider = new THREE.Mesh(new THREE.BoxGeometry(centerDivW, divH, depth - 0.02), mats.mahogany);
      divider.position.set(0, baseHeight + divH / 2, 0);
      group.add(divider);
    }

    // Fluted brass accent strips on pilasters for Goal Showcase
    if (isGoalCase) {
      for (const sx of [-width / 2 + sideW / 2, width / 2 - sideW / 2]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.024, height - 0.7, 0.015), mats.brass);
        strip.position.set(sx, height / 2, depth / 2 + 0.02);
        group.add(strip);
      }
    }

    // Ornate cornice crown top
    const crown = new THREE.Mesh(new THREE.BoxGeometry(width + 0.22, 0.24, depth + 0.16), mats.mahogany);
    crown.position.set(0, height - 0.12, 0.05);
    crown.castShadow = true;
    const crownBrass = new THREE.Mesh(new THREE.BoxGeometry(width + 0.16, 0.03, depth + 0.12), mats.antiqueBrass);
    crownBrass.position.set(0, height - 0.25, 0.04);
    group.add(crown, crownBrass);

    // Engraved Brass Plaque on upper frieze (satin brushed finish so spotlights never glare out lettering!)
    let plaqueMesh = null;
    if (plaqueTitle) {
      const plaqueTex = createBrassPlaqueTexture(plaqueTitle, plaqueSubtitle);
      const plaqueW = isGoalCase ? 2.15 : 1.55;
      const plaqueH = isGoalCase ? 0.42 : 0.30;
      const plaqueMat = new THREE.MeshStandardMaterial({
        map: plaqueTex,
        roughness: 0.64,
        metalness: 0.34,
        emissive: isGoalCase ? 0x3b2609 : 0x1c1104,
        emissiveIntensity: isGoalCase ? 0.18 : 0.10
      });
      plaqueMesh = new THREE.Mesh(new THREE.BoxGeometry(plaqueW, plaqueH, 0.03), plaqueMat);
      plaqueMesh.position.set(0, height - 0.46, depth / 2 + 0.03);
      group.add(plaqueMesh);
    }

    // Horizontal Shelves
    const innerW = width - sideW * 2 - 0.04;
    for (const sy of shelfYs) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(innerW + 0.04, 0.036, depth - 0.03), mats.walnut);
      plank.position.set(0, sy, 0.01);
      plank.castShadow = true;
      plank.receiveShadow = true;
      group.add(plank);

      if (isGoalCase) {
        const lip = new THREE.Mesh(new THREE.BoxGeometry(innerW, 0.012, 0.012), mats.brass);
        lip.position.set(0, sy, depth / 2 - 0.005);
        group.add(lip);
      }
    }

    // Populate non-goal bookcase bays using STRICTLY UNIQUE books (zero repetition!)
    if (!isGoalCase && booksForCase.length > 0) {
      // Filter out any book already placed elsewhere in the library
      const uniquePool = booksForCase.filter((b) => !placedLibraryBookIds.has(b.id));
      const bayCount = 2;
      const totalBays = shelfYs.length * bayCount; // 10 bays per bookcase
      const bayInnerW = (innerW - centerDivW) / 2 - 0.06;
      const bayCenters = [-(innerW / 4 + centerDivW / 4), innerW / 4 + centerDivW / 4];

      // Distribute unique books evenly across all 10 bays so every shelf is balanced & lush
      let cursor = 0;
      for (let sIdx = 0; sIdx < shelfYs.length; sIdx++) {
        const shelfTopY = shelfYs[sIdx] + 0.018;
        for (let bIdx = 0; bIdx < bayCount; bIdx++) {
          const remainingBays = totalBays - (sIdx * bayCount + bIdx);
          const remainingBooks = uniquePool.length - cursor;
          if (remainingBooks <= 0) break;

          const quota = Math.ceil(remainingBooks / remainingBays);
          const baySlice = [];
          let sliceWidth = 0;
          const gap = 0.005;
          // Reserve room for decorative curio on alternating bays ONLY when enough spare width exists
          const addCurio = (sIdx + bIdx) % 3 === 1 && quota <= 11;
          const maxBooksW = bayInnerW - (addCurio ? 0.22 : 0.06);

          while (baySlice.length < quota && cursor < uniquePool.length) {
            const candidate = uniquePool[cursor];
            const t = candidate.thickness || 0.052;
            if (sliceWidth + t + gap > maxBooksW) break;
            baySlice.push(candidate);
            placedLibraryBookIds.add(candidate.id);
            sliceWidth += t + gap;
            cursor++;
          }

          if (baySlice.length === 0) continue;

          const bayCenterX = bayCenters[bIdx];
          // Center cluster neatly inside the bay (with curio gracefully positioned at the open side!)
          const clusterTotalW = sliceWidth + (addCurio ? 0.19 : 0);
          let x = bayCenterX - clusterTotalW / 2;

          // Brass bookend on left edge of book cluster
          const leftEnd = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.18, 0.15), mats.antiqueBrass);
          leftEnd.position.set(x - 0.014, shelfTopY + 0.09, 0.05);
          group.add(leftEnd);

          for (let i = 0; i < baySlice.length; i++) {
            const bookData = baySlice[i];
            const thickness = bookData.thickness || 0.055;
            const depthBook = bookData.depth || 0.195;

            const { group: bGroup, mesh: bMesh, meta } = createBookMesh(bookData);
            const jitterZ = ((i * 29 + sIdx * 13) % 9 - 4) * 0.003;
            const posX = x + thickness / 2;
            const posZ = depth / 2 - depthBook / 2 - 0.03 + jitterZ;

            bGroup.position.set(posX, shelfTopY, posZ);
            meta.baseLocalPos.copy(bGroup.position);
            meta.baseLocalRot.copy(bGroup.rotation);

            group.add(bGroup);
            interactables.push(bMesh);
            bookMetas.push(meta);

            x += thickness + gap;
          }

          // Brass bookend on right edge of book cluster
          const rightEnd = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.18, 0.15), mats.antiqueBrass);
          rightEnd.position.set(x + 0.008, shelfTopY + 0.09, 0.05);
          group.add(rightEnd);

          if (addCurio) {
            const curioTypes = ['globe', 'hourglass', 'candle'];
            const curio = createShelfCurio(curioTypes[(sIdx + bIdx) % 3], mats);
            curio.position.set(x + 0.11, shelfTopY, 0.05);
            group.add(curio);
          }
        }
      }
    }

    return { group, innerW, depth, shelfYs, plaqueMesh };
  }

  // Group catalog books by genre
  const byGenre = {};
  for (const b of LIBRARY_CATALOG) {
    if (!byGenre[b.genre]) byGenre[b.genre] = [];
    byGenre[b.genre].push(b);
  }

  // -------------------------------------------------------------------------
  // 4. NORTH FOCAL SHOWCASE: "2026 OKUMA HEDEFİM" (Dynamic Goal Shelf!)
  // -------------------------------------------------------------------------
  const GOAL_SHELF_YS = [0.96, 1.44, 1.92, 2.40, 2.88];
  const goalCase = buildBookcase({
    width: 4.5,
    height: 4.35,
    depth: 0.50,
    shelfYs: [...GOAL_SHELF_YS, 3.36],
    plaqueTitle: '2026 OKUMA HEDEFİ',
    plaqueSubtitle: 'Kişisel Hedef Rafım',
    position: [0, 0, -ROOM_D / 2 + 0.42],
    rotationY: 0,
    isGoalCase: true
  });

  // Reserve 26 unique masterpieces from our largest genres for the Goal Showcase top cornice shelf (ZERO duplicates!)
  const topShowcaseBooks = [
    ...byGenre.turk.splice(-13, 13),
    ...byGenre.klasik.splice(-13, 13)
  ];

  // -------------------------------------------------------------------------
  // 5. SURROUNDING GRAND LIBRARY BOOKCASES — 10 DISTINCT WINGS (INCLUDING FAMA!), 100% UNIQUE BOOKS!
  // -------------------------------------------------------------------------
  // North-Left Wing: Modern Edebiyat & Psikoloji
  buildBookcase({
    width: 3.6,
    height: 4.25,
    depth: 0.46,
    plaqueTitle: 'MODERN & PSİKOLOJİ',
    plaqueSubtitle: SECTIONS.psikoloji.subtitle,
    position: [-4.55, 0, -ROOM_D / 2 + 0.42],
    rotationY: 0,
    booksForCase: byGenre.psikoloji
  });

  // North-Right Wing: Şiir, Sanat & Deneme
  buildBookcase({
    width: 3.6,
    height: 4.25,
    depth: 0.46,
    plaqueTitle: 'ŞİİR, SANAT & DENEME',
    plaqueSubtitle: SECTIONS.siir.subtitle,
    position: [4.55, 0, -ROOM_D / 2 + 0.42],
    rotationY: 0,
    booksForCase: byGenre.siir
  });

  // West Wall Bay 1 (Prime Front Showcase): FAMA — User's Real Bookshelf Collection (6 shelves, 12 bays, ALL 102+ books!)
  buildBookcase({
    width: 4.1,
    height: 4.35,
    depth: 0.48,
    shelfYs: [0.76, 1.24, 1.72, 2.20, 2.68, 3.16],
    plaqueTitle: 'FAMA',
    plaqueSubtitle: SECTIONS.fama.subtitle,
    position: [-ROOM_W / 2 + 0.42, 0, -4.05],
    rotationY: Math.PI / 2,
    booksForCase: byGenre.fama
  });

  // West Wall Bay 2: Türk Edebiyatı
  buildBookcase({
    width: 3.7,
    height: 4.25,
    depth: 0.46,
    plaqueTitle: 'TÜRK EDEBİYATI',
    plaqueSubtitle: SECTIONS.turk.subtitle,
    position: [-ROOM_W / 2 + 0.42, 0, 0.05],
    rotationY: Math.PI / 2,
    booksForCase: byGenre.turk
  });

  // West Wall Bay 3: Dünya Klasikleri
  buildBookcase({
    width: 3.7,
    height: 4.25,
    depth: 0.46,
    plaqueTitle: 'DÜNYA KLASİKLERİ',
    plaqueSubtitle: SECTIONS.klasik.subtitle,
    position: [-ROOM_W / 2 + 0.42, 0, 4.10],
    rotationY: Math.PI / 2,
    booksForCase: byGenre.klasik
  });

  // East Wall Bay 1: Bilim Kurgu & Fantastik
  buildBookcase({
    width: 3.7,
    height: 4.25,
    depth: 0.46,
    plaqueTitle: 'BİLİM KURGU & FANTASTİK',
    plaqueSubtitle: SECTIONS.bilimkurgu.subtitle,
    position: [ROOM_W / 2 - 0.42, 0, -4.05],
    rotationY: -Math.PI / 2,
    booksForCase: byGenre.bilimkurgu
  });

  // East Wall Bay 2: Felsefe, Tarih & Bilim
  buildBookcase({
    width: 3.7,
    height: 4.25,
    depth: 0.46,
    plaqueTitle: 'FELSEFE, TARİH & BİLİM',
    plaqueSubtitle: SECTIONS.felsefe.subtitle,
    position: [ROOM_W / 2 - 0.42, 0, 0.05],
    rotationY: -Math.PI / 2,
    booksForCase: byGenre.felsefe
  });

  // East Wall Bay 3: Polisiye, Gizem & Gerilim
  buildBookcase({
    width: 3.7,
    height: 4.25,
    depth: 0.46,
    plaqueTitle: 'POLİSİYE & GİZEM',
    plaqueSubtitle: SECTIONS.polisiye.subtitle,
    position: [ROOM_W / 2 - 0.42, 0, 4.10],
    rotationY: -Math.PI / 2,
    booksForCase: byGenre.polisiye
  });

  // South-Left Wing: Biyografi, Gezi & Gelişim
  buildBookcase({
    width: 3.4,
    height: 4.25,
    depth: 0.46,
    plaqueTitle: 'BİYOGRAFİ & GEZİ',
    plaqueSubtitle: SECTIONS.biyografi.subtitle,
    position: [-4.55, 0, ROOM_D / 2 - 0.42],
    rotationY: Math.PI,
    booksForCase: byGenre.biyografi
  });

  // South-Right Wing: Seçkin Eserler (any remaining unplaced unique books across catalog!)
  buildBookcase({
    width: 3.4,
    height: 4.25,
    depth: 0.46,
    plaqueTitle: 'KEŞİF RAFLARI',
    plaqueSubtitle: 'Seçkin Edebiyat & Düşünce',
    position: [4.55, 0, ROOM_D / 2 - 0.42],
    rotationY: Math.PI,
    booksForCase: LIBRARY_CATALOG.filter((b) => b.genre !== 'fama' && !placedLibraryBookIds.has(b.id))
  });

  // Top decorative cornice shelf (y = 3.36) on Goal Case — uses its dedicated 26 unique books + any remaining unplaced unique books!
  {
    const topY = 3.36 + 0.018;
    const remainingUnique = [
      ...topShowcaseBooks.filter((b) => !placedLibraryBookIds.has(b.id)),
      ...LIBRARY_CATALOG.filter((b) => !placedLibraryBookIds.has(b.id))
    ];
    const maxW = goalCase.innerW - 0.72;
    const chosen = [];
    let totalW = 0;
    for (const b of remainingUnique) {
      const t = b.thickness || 0.055;
      if (totalW + t + 0.007 > maxW) break;
      chosen.push(b);
      placedLibraryBookIds.add(b.id);
      totalW += t + 0.007;
    }

    let dx = -totalW / 2;
    for (const b of chosen) {
      const t = b.thickness || 0.055;
      const { group: bg, mesh: bm, meta } = createBookMesh(b);
      bg.position.set(dx + t / 2, topY, 0.09);
      meta.baseLocalPos.copy(bg.position);
      meta.baseLocalRot.copy(bg.rotation);
      goalCase.group.add(bg);
      interactables.push(bm);
      bookMetas.push(meta);
      dx += t + 0.007;
    }
    const leftCurio = createShelfCurio('globe', mats);
    leftCurio.position.set(-goalCase.innerW / 2 + 0.18, topY, 0.06);
    const rightCurio = createShelfCurio('hourglass', mats);
    rightCurio.position.set(goalCase.innerW / 2 - 0.18, topY, 0.06);
    goalCase.group.add(leftCurio, rightCurio);
  }

  // Brass gallery picture-light lamps mounted over Goal Showcase
  for (const lx of [-1.25, 1.25]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.45), mats.brass);
    arm.position.set(lx, 4.25, 0.42);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.55, 14), mats.brass);
    hood.rotation.z = Math.PI / 2;
    hood.position.set(lx, 4.22, 0.64);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 10), mats.warmBulb);
    bulb.rotation.z = Math.PI / 2;
    bulb.position.set(lx, 4.19, 0.63);
    goalCase.group.add(arm, hood, bulb);
  }

  // Dynamic container for the user's N reserved slots + placed goal books
  const goalSlotsContainer = new THREE.Group();
  goalCase.group.add(goalSlotsContainer);

  let currentGoalInteractables = [];
  let currentGoalBookMetas = [];

  function updateGoalPlaque(year, goalCount, ownerName) {
    if (!goalCase.plaqueMesh) return;
    const sub = `${ownerName || 'Kişisel Kütüphanem'}  •  ${goalCount} Kitap`;
    const newTex = createBrassPlaqueTexture(`${year} OKUMA HEDEFİ`, sub);
    if (goalCase.plaqueMesh.material.map) {
      goalCase.plaqueMesh.material.map.dispose();
    }
    goalCase.plaqueMesh.material.map = newTex;
    goalCase.plaqueMesh.material.needsUpdate = true;
  }

  function rebuildGoalShelf(goalCount, goalSlots, ownerName = 'Kişisel Kütüphanem', year = 2026) {
    // Remove previous goal meshes from interactables & scene
    for (const m of currentGoalInteractables) {
      const idx = interactables.indexOf(m);
      if (idx !== -1) interactables.splice(idx, 1);
    }
    for (const meta of currentGoalBookMetas) {
      const idx = bookMetas.indexOf(meta);
      if (idx !== -1) bookMetas.splice(idx, 1);
    }
    currentGoalInteractables = [];
    currentGoalBookMetas = [];

    while (goalSlotsContainer.children.length > 0) {
      goalSlotsContainer.remove(goalSlotsContainer.children[0]);
    }

    updateGoalPlaque(year, goalCount, ownerName);

    const usableW = goalCase.innerW - 0.32;
    let activeShelfIndices;
    if (goalCount <= 16) {
      activeShelfIndices = [2];
    } else if (goalCount <= 36) {
      activeShelfIndices = [2, 1];
    } else if (goalCount <= 66) {
      activeShelfIndices = [3, 2, 1];
    } else if (goalCount <= 96) {
      activeShelfIndices = [3, 2, 1, 0];
    } else {
      activeShelfIndices = [4, 3, 2, 1, 0];
    }

    const rowCount = activeShelfIndices.length;
    const perRowBase = Math.floor(goalCount / rowCount);
    const remainder = goalCount % rowCount;

    let slotIdx = 0;

    for (let r = 0; r < rowCount; r++) {
      const countInRow = perRowBase + (r < remainder ? 1 : 0);
      if (countInRow <= 0) continue;

      const shelfY = GOAL_SHELF_YS[activeShelfIndices[r]] + 0.018;
      const maxSlotPitch = 0.095;
      const slotPitch = Math.min(maxSlotPitch, usableW / Math.max(countInRow, 1));
      const rowTotalW = countInRow * slotPitch;
      const startX = -rowTotalW / 2 + slotPitch / 2;

      const bookendL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.22, 0.17), mats.brass);
      bookendL.position.set(-rowTotalW / 2 - 0.032, shelfY + 0.11, 0.07);
      const bookendR = bookendL.clone();
      bookendR.position.x = rowTotalW / 2 + 0.032;
      goalSlotsContainer.add(bookendL, bookendR);

      for (let c = 0; c < countInRow; c++) {
        const sx = startX + c * slotPitch;
        const placedBook = goalSlots[slotIdx];

        if (placedBook) {
          const fittedBook = {
            ...placedBook,
            thickness: Math.min(placedBook.thickness || 0.044, Math.max(0.026, slotPitch * 0.86))
          };
          const { group: bGroup, mesh: bMesh, meta } = createBookMesh(fittedBook, { immediateSpine: true });
          bGroup.position.set(sx, shelfY, goalCase.depth / 2 - (fittedBook.depth || 0.195) / 2 - 0.03);
          meta.baseLocalPos.copy(bGroup.position);
          meta.baseLocalRot.copy(bGroup.rotation);
          meta.slotIndex = slotIdx;

          goalSlotsContainer.add(bGroup);
          interactables.push(bMesh);
          currentGoalInteractables.push(bMesh);
          bookMetas.push(meta);
          currentGoalBookMetas.push(meta);
        } else {
          const { group: sGroup, mesh: sMesh, meta } = createReservedSlotMesh(
            slotIdx,
            slotPitch,
            0.28,
            0.185
          );
          sGroup.position.set(sx, shelfY, goalCase.depth / 2 - 0.185 / 2 - 0.03);
          meta.baseLocalPos.copy(sGroup.position);
          meta.baseLocalRot.copy(sGroup.rotation);

          goalSlotsContainer.add(sGroup);
          interactables.push(sMesh);
          currentGoalInteractables.push(sMesh);
        }
        slotIdx++;
      }
    }

    // Subtle decorative styling on unused outer shelves of Goal Showcase so it feels curated at any goal size
    const activeSet = new Set(activeShelfIndices);
    GOAL_SHELF_YS.forEach((sy, sIdx) => {
      if (activeSet.has(sIdx)) return;
      const yTop = sy + 0.018;
      const cLeft = createShelfCurio(sIdx % 2 === 0 ? 'candle' : 'hourglass', mats);
      cLeft.position.set(-goalCase.innerW / 2 + 0.35, yTop, 0.06);
      const cRight = createShelfCurio(sIdx % 2 === 0 ? 'globe' : 'candle', mats);
      cRight.position.set(goalCase.innerW / 2 - 0.35, yTop, 0.06);
      goalSlotsContainer.add(cLeft, cRight);
    });
  }

  // -------------------------------------------------------------------------
  // 6. BRASS RAILS & ROLLING WOODEN LIBRARY LADDERS (West & East Wings)
  // -------------------------------------------------------------------------
  function addRollingLadder(wallX, sideSign, startZ) {
    // Horizontal brass rail mounted along bookcases (spanning expanded 3-bay gallery)
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 11.8, 12), mats.brass);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(wallX - sideSign * 0.3, 3.65, 0);
    root.add(rail);

    // Ladder group
    const ladder = new THREE.Group();
    const ladderH = 3.7;
    const ladderW = 0.46;

    const railGeom = new THREE.BoxGeometry(0.04, ladderH, 0.06);
    const leftR = new THREE.Mesh(railGeom, mats.walnut);
    leftR.position.set(0, ladderH / 2, -ladderW / 2);
    const rightR = leftR.clone();
    rightR.position.z = ladderW / 2;
    ladder.add(leftR, rightR);

    for (let y = 0.32; y < ladderH - 0.25; y += 0.32) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.028, ladderW), mats.walnut);
      rung.position.set(0, y, 0);
      ladder.add(rung);
    }

    // Brass top hooks
    for (const hz of [-ladderW / 2, ladderW / 2]) {
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 16, Math.PI), mats.brass);
      hook.position.set(0, ladderH - 0.02, hz);
      ladder.add(hook);
    }

    ladder.position.set(wallX - sideSign * 0.62, 0, startZ);
    ladder.rotation.z = sideSign * 0.14;
    root.add(ladder);
    animatedObjects.ladders.push({ mesh: ladder, baseZ: startZ, phase: sideSign > 0 ? 0 : 2.1 });
  }

  addRollingLadder(-ROOM_W / 2 + 0.42, -1, -0.45);
  addRollingLadder(ROOM_W / 2 - 0.42, 1, 0.65);

  // -------------------------------------------------------------------------
  // 7. CENTER READING TABLE, BANKER'S LAMP, OPEN BOOK, GLOBE, COFFEE & CHAIRS
  // -------------------------------------------------------------------------
  const lounge = new THREE.Group();
  lounge.position.set(0, 0, 1.05);
  root.add(lounge);

  // Reading Table
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.075, 1.25), mats.walnut);
  tableTop.position.y = 0.78;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  lounge.add(tableTop);

  // Leather inlaid blotter pad on table center
  const blotter = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.01, 0.68),
    new THREE.MeshStandardMaterial({ color: 0x1a3829, roughness: 0.72 })
  );
  blotter.position.set(0, 0.822, 0);
  lounge.add(blotter);

  // Apron & turned legs
  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.14, 1.04), mats.mahogany);
  apron.position.y = 0.68;
  lounge.add(apron);

  for (const [lx, lz] of [[-1.08, -0.48], [1.08, -0.48], [-1.08, 0.48], [1.08, 0.48]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.76, 14), mats.mahogany);
    leg.position.set(lx, 0.38, lz);
    leg.castShadow = true;
    const brassFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.06, 14), mats.brass);
    brassFoot.position.set(lx, 0.03, lz);
    lounge.add(leg, brassFoot);
  }

  // Iconic Emerald-Glass Brass Banker's Lamp on Table
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.78, 0.82, -0.22);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.035, 20), mats.brass);
  lampBase.position.y = 0.018;
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.38, 12), mats.brass);
  lampStem.position.y = 0.21;
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.075, 0.24, 16, 1, false, 0, Math.PI),
    mats.emeraldGlass
  );
  lampShade.rotation.z = Math.PI / 2;
  lampShade.rotation.y = 0.35;
  lampShade.position.set(0.03, 0.41, 0.02);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), mats.warmBulb);
  lampBulb.position.set(0.03, 0.38, 0.02);
  lampGroup.add(lampBase, lampStem, lampShade, lampBulb);
  lounge.add(lampGroup);

  // Open Book resting on table blotter
  const openBook = new THREE.Group();
  openBook.position.set(0.02, 0.835, 0.04);
  openBook.rotation.y = -0.15;
  const coverOpen = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.012, 0.29),
    new THREE.MeshStandardMaterial({ color: 0x5c1a24, roughness: 0.6 })
  );
  const pageL = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.022, 0.265), mats.creamPaper);
  pageL.position.set(-0.10, 0.015, 0);
  pageL.rotation.z = 0.06;
  const pageR = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.022, 0.265), mats.creamPaper);
  pageR.position.set(0.10, 0.015, 0);
  pageR.rotation.z = -0.06;
  openBook.add(coverOpen, pageL, pageR);
  lounge.add(openBook);

  // Small stack of 3 cozy books on corner of table
  const stackColors = [0x1b3b2f, 0x1a2742, 0x7c3422];
  stackColors.forEach((col, i) => {
    const sb = new THREE.Mesh(
      new THREE.BoxGeometry(0.24 - i * 0.015, 0.038, 0.175),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })
    );
    sb.position.set(0.84, 0.838 + i * 0.039, -0.24);
    sb.rotation.y = 0.28 + i * 0.16;
    sb.castShadow = true;
    lounge.add(sb);
  });

  // Antique Rotating Brass Globe on Table
  const tableGlobe = new THREE.Group();
  tableGlobe.position.set(0.82, 0.82, 0.28);
  const gBase = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 0.035, 18), mats.mahogany);
  gBase.position.y = 0.018;
  const gArm = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.008, 10, 28, Math.PI * 1.15), mats.brass);
  gArm.position.y = 0.20;
  gArm.rotation.z = -0.25;
  const gSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 24, 18),
    new THREE.MeshStandardMaterial({ color: 0xb99a62, roughness: 0.42, metalness: 0.18 })
  );
  gSphere.position.y = 0.20;
  tableGlobe.add(gBase, gArm, gSphere);
  lounge.add(tableGlobe);
  animatedObjects.globes.push(gSphere);

  // Warm Ceramic Coffee Mug with rising steam wisps
  const mugGroup = new THREE.Group();
  mugGroup.position.set(-0.34, 0.82, 0.25);
  const mugBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.036, 0.095, 18),
    new THREE.MeshStandardMaterial({ color: 0xd9cbb1, roughness: 0.32 })
  );
  mugBody.position.y = 0.048;
  const coffeeSurface = new THREE.Mesh(
    new THREE.CircleGeometry(0.038, 16),
    new THREE.MeshStandardMaterial({ color: 0x2a1409, roughness: 0.15 })
  );
  coffeeSurface.rotation.x = -Math.PI / 2;
  coffeeSurface.position.y = 0.088;
  const mugHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.025, 0.006, 8, 14, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xd9cbb1, roughness: 0.32 })
  );
  mugHandle.position.set(0.04, 0.052, 0);
  mugHandle.rotation.z = -Math.PI / 2;
  mugGroup.add(mugBody, coffeeSurface, mugHandle);

  // Subtle soft ethereal steam wisps above coffee mug using radial glow sprites
  const softCircleTex = getSoftCircleTexture();
  for (let s = 0; s < 5; s++) {
    const puff = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: softCircleTex,
        color: 0xfff3de,
        transparent: true,
        opacity: 0.11,
        depthWrite: false
      })
    );
    puff.scale.set(0.055, 0.055, 1);
    puff.position.set(0, 0.11 + s * 0.045, 0);
    mugGroup.add(puff);
    animatedObjects.steamSprites.push({ mesh: puff, offset: s * 0.2 });
  }
  lounge.add(mugGroup);

  // Two Tufted Chesterfield Leather Reading Armchairs
  function createArmchair(x, z, rotY) {
    const chair = new THREE.Group();
    chair.position.set(x, 0, z);
    chair.rotation.y = rotY;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.18, 0.72), mats.leather);
    seat.position.y = 0.42;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.66, 0.18), mats.leather);
    back.position.set(0, 0.76, -0.29);
    back.rotation.x = -0.08;
    back.castShadow = true;

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.74), mats.leather);
    armL.position.set(-0.36, 0.56, -0.02);
    const armR = armL.clone();
    armR.position.x = 0.36;

    chair.add(seat, back, armL, armR);
    for (const [cx, cz] of [[-0.32, -0.28], [0.32, -0.28], [-0.32, 0.28], [0.32, 0.28]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.018, 0.34, 10), mats.darkTrim);
      leg.position.set(cx, 0.17, cz);
      chair.add(leg);
    }
    lounge.add(chair);
  }

  createArmchair(-1.55, 1.35, 0.55);
  createArmchair(1.55, 1.35, -0.55);

  // -------------------------------------------------------------------------
  // 8. GRAND WROUGHT-BRASS CHANDELIER & WALL SCONCES
  // -------------------------------------------------------------------------
  const chandelier = new THREE.Group();
  chandelier.position.set(0, ROOM_H, -0.35);
  root.add(chandelier);

  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.15, 10), mats.antiqueBrass);
  chain.position.y = -0.58;
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), mats.brass);
  hub.position.y = -1.22;
  const bigRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.028, 12, 42), mats.brass);
  bigRing.rotation.x = Math.PI / 2;
  bigRing.position.y = -1.28;
  chandelier.add(chain, hub, bigRing);

  const candleCount = 10;
  for (let i = 0; i < candleCount; i++) {
    const a = (i / candleCount) * Math.PI * 2;
    const rx = Math.cos(a) * 0.95;
    const rz = Math.sin(a) * 0.95;

    // Radial spoke
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.95, 8), mats.antiqueBrass);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = -a;
    spoke.position.set(rx * 0.5, -1.26, rz * 0.5);

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.028, 0.04, 12), mats.brass);
    cup.position.set(rx, -1.22, rz);

    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.14, 10), mats.creamPaper);
    candle.position.set(rx, -1.14, rz);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), mats.warmBulb);
    bulb.scale.set(0.85, 1.45, 0.85);
    bulb.position.set(rx, -1.04, rz);

    chandelier.add(spoke, cup, candle, bulb);
    animatedObjects.candles.push({ mesh: bulb, phase: i * 0.7 });
  }

  // -------------------------------------------------------------------------
  // 9. FLOATING GOLDEN ATMOSPHERIC DUST MOTES (Soft radial circular bokeh)
  // -------------------------------------------------------------------------
  const dustCount = 190;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 11.4;
    dustPos[i * 3 + 1] = 0.7 + Math.random() * 4.1;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 9.6;
  }
  const dustGeom = new THREE.BufferGeometry();
  dustGeom.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    map: softCircleTex,
    color: 0xf8d994,
    size: 0.052,
    transparent: true,
    opacity: 0.36,
    alphaTest: 0.01,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const dustPoints = new THREE.Points(dustGeom, dustMat);
  root.add(dustPoints);
  animatedObjects.dustPoints = dustPoints;

  return {
    root,
    interactables,
    bookMetas,
    animatedObjects,
    rebuildGoalShelf,
    goalCase
  };
}
