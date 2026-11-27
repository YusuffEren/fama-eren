import * as THREE from 'three';
import {
  createBookSpineTexture,
  createBookCoverTexture,
  createEmptySlotTexture,
  getPageEdgeTexture
} from './textures.js';

const sharedPageMaterial = new THREE.MeshStandardMaterial({
  map: getPageEdgeTexture(),
  roughness: 0.88,
  metalness: 0.02
});

// Cache spine & cover textures and hydrate library book spines progressively for instant 60fps startup
const spineTextureCache = new Map();
const coverTextureCache = new Map();
const pendingSpineQueue = [];

function getCachedSpineTexture(book) {
  const key = book.isGoalBook
    ? `goal:${book.id}:${book.title}:${book.author}:${book.color}`
    : `cat:${book.id}`;
  if (!spineTextureCache.has(key)) {
    spineTextureCache.set(key, createBookSpineTexture(book));
  }
  return spineTextureCache.get(key);
}

export function ensureBookSpineTexture(meta) {
  if (!meta || meta.type !== 'book' || meta.spineLoaded || !meta.spineMat) return;
  const tex = getCachedSpineTexture(meta.book);
  meta.spineMat.color.setHex(0xffffff);
  meta.spineMat.map = tex;
  meta.spineMat.needsUpdate = true;
  meta.spineLoaded = true;
}

export function hydrateNextSpineBatch(batchSize = 26) {
  let processed = 0;
  while (pendingSpineQueue.length > 0 && processed < batchSize) {
    const meta = pendingSpineQueue.shift();
    if (!meta || meta.spineLoaded) continue;
    ensureBookSpineTexture(meta);
    processed++;
  }
}

// Lazy-load high-res front cover texture only when a book is pulled out & inspected
export function ensureBookCoverTexture(meta) {
  if (!meta || meta.type !== 'book' || meta.coverLoaded || !meta.coverMat) return;
  const book = meta.book;
  const key = book.isGoalBook
    ? `goal:${book.id}:${book.title}:${book.author}:${book.color}`
    : `cat:${book.id}`;
  let tex = coverTextureCache.get(key);
  if (!tex) {
    tex = createBookCoverTexture(book);
    coverTextureCache.set(key, tex);
  }
  meta.coverMat.color.setHex(0xffffff);
  meta.coverMat.map = tex;
  meta.coverMat.needsUpdate = true;
  meta.coverLoaded = true;
}

// Creates a detailed multi-material 3D hardcover book mesh
// Local orientation:
//   X = thickness (width along shelf)
//   Y = height (bottom sits at y = 0, top at y = height)
//   Z = depth (spine faces +Z towards viewer!)
export function createBookMesh(book, { immediateSpine = false } = {}) {
  const thickness = book.thickness || 0.05;
  const height = book.height || 0.29;
  const depth = book.depth || 0.20;

  const group = new THREE.Group();

  const baseColor = new THREE.Color(book.color || '#5c1a24');
  const roughness = book.style === 'leather' ? 0.54 : book.style === 'cloth' ? 0.82 : 0.66;

  const coverMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness,
    metalness: 0.08
  });

  const backMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness,
    metalness: 0.06
  });

  const shouldLoadNow = immediateSpine || book.isGoalBook;
  const spineMat = new THREE.MeshStandardMaterial({
    color: shouldLoadNow ? 0xffffff : baseColor,
    map: shouldLoadNow ? getCachedSpineTexture(book) : null,
    roughness: roughness - 0.06,
    metalness: 0.12
  });

  // BoxGeometry face order: +X (right/front cover), -X (left/back cover), +Y (top pages), -Y (bottom pages), +Z (SPINE facing viewer!), -Z (fore-edge pages)
  const materials = [
    coverMat,           // +X front cover
    backMat,            // -X back cover
    sharedPageMaterial, // +Y top pages
    sharedPageMaterial, // -Y bottom pages
    spineMat,           // +Z spine facing outward from shelf
    sharedPageMaterial  // -Z fore-edge pages facing back of shelf
  ];

  const geom = new THREE.BoxGeometry(thickness, height, depth);
  // Shift geometry so pivot is at bottom-center (y = 0)
  geom.translate(0, height / 2, 0);

  const mesh = new THREE.Mesh(geom, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  // Slightly recessed page block feel via subtle spine ridge / cover overhang detail on top & bottom
  const boardThick = 0.003;
  const overhang = 0.004;
  const capGeom = new THREE.BoxGeometry(thickness + 0.002, height + overhang, 0.012);
  capGeom.translate(0, (height + overhang) / 2, depth / 2 - 0.004);
  const spineLipMat = new THREE.MeshStandardMaterial({
    color: baseColor.clone().multiplyScalar(0.85),
    roughness: 0.6,
    metalness: 0.1
  });
  // Actually keep clean single mesh for raycast simplicity + razor sharp spine texture without z-fighting!
  capGeom.dispose();
  spineLipMat.dispose();

  // Optional subtle golden bookmark ribbon hanging slightly on "reading" or "read" goal books
  if (book.isGoalBook && (book.status === 'reading' || book.status === 'read')) {
    const ribbonColor = book.status === 'read' ? 0xdcb35c : 0xc94a3d;
    const ribbonGeom = new THREE.BoxGeometry(0.008, 0.036, 0.002);
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: ribbonColor,
      emissive: ribbonColor,
      emissiveIntensity: 0.18,
      roughness: 0.5
    });
    const ribbon = new THREE.Mesh(ribbonGeom, ribbonMat);
    ribbon.position.set(0, height + 0.002, depth / 2 + 0.003);
    ribbon.rotation.x = 0.25;
    group.add(ribbon);
  }

  group.add(mesh);

  // Store interactive metadata directly on mesh and group
  const meta = {
    type: 'book',
    book,
    root: group,
    mainMesh: mesh,
    spineMat,
    coverMat,
    spineLoaded: shouldLoadNow,
    coverLoaded: false,
    baseLocalPos: new THREE.Vector3(),
    baseLocalRot: new THREE.Euler(),
    hoverAmount: 0,
    selectedAmount: 0
  };

  if (!shouldLoadNow) {
    pendingSpineQueue.push(meta);
  }

  mesh.userData = meta;
  group.userData = meta;

  return { group, mesh, meta };
}

// Creates a glowing brass/crystalline reserved placeholder slot for the Yearly Goal Shelf
export function createReservedSlotMesh(slotIndex, slotWidth = 0.042, slotHeight = 0.285, slotDepth = 0.185) {
  const group = new THREE.Group();
  const displayWidth = Math.max(0.024, Math.min(0.052, slotWidth * 0.84));

  const spineTex = createEmptySlotTexture(slotIndex + 1);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xe6be68,
    emissive: 0xc9963a,
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.22,
    roughness: 0.25,
    metalness: 0.45,
    depthWrite: false
  });

  const spineMat = new THREE.MeshStandardMaterial({
    map: spineTex,
    emissive: 0xdca742,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.92,
    roughness: 0.3,
    metalness: 0.25,
    depthWrite: false
  });

  const geom = new THREE.BoxGeometry(displayWidth, slotHeight, slotDepth);
  geom.translate(0, slotHeight / 2, 0);

  const materials = [
    glassMat,
    glassMat,
    glassMat,
    glassMat,
    spineMat, // +Z facing outward
    glassMat
  ];

  const mesh = new THREE.Mesh(geom, materials);

  // Crisp glowing golden wireframe edges so every reserved slot reads clearly as an architectural placeholder
  const edgesGeom = new THREE.EdgesGeometry(geom);
  const edgesMat = new THREE.LineBasicMaterial({
    color: 0xf4cf78,
    transparent: true,
    opacity: 0.55
  });
  const wireframe = new THREE.LineSegments(edgesGeom, edgesMat);

  // Small brass base plate sitting directly on the shelf surface under the slot
  const basePlateGeom = new THREE.BoxGeometry(displayWidth + 0.004, 0.006, slotDepth + 0.01);
  basePlateGeom.translate(0, 0.003, 0);
  const basePlateMat = new THREE.MeshStandardMaterial({
    color: 0xc99d49,
    emissive: 0x6b4b12,
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.8
  });
  const basePlate = new THREE.Mesh(basePlateGeom, basePlateMat);

  group.add(mesh);
  group.add(wireframe);
  group.add(basePlate);

  const meta = {
    type: 'empty-slot',
    slotIndex,
    root: group,
    mainMesh: mesh,
    glassMat,
    spineMat,
    edgesMat,
    baseLocalPos: new THREE.Vector3(),
    baseLocalRot: new THREE.Euler(),
    hoverAmount: 0
  };

  mesh.userData = meta;
  group.userData = meta;

  return { group, mesh, meta };
}
