import * as THREE from 'three';

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function makeTexture(canvas, { repeat = [1, 1], srgb = true, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

// Rich walnut / mahogany wood diffuse + bump
export function createWoodTextures({
  base = '#3a2114',
  dark = '#211109',
  light = '#593420',
  repeat = [1, 1]
} = {}) {
  const size = 512;
  const { canvas, ctx } = createCanvas(size, size);
  const { canvas: bumpCanvas, ctx: bCtx } = createCanvas(size, size);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Layered flowing wood fibers
  for (let i = 0; i < 420; i++) {
    const x = (i / 420) * size;
    const wave = Math.sin(i * 0.14) * 14 + Math.cos(i * 0.05) * 9;
    const isLight = i % 3 === 0;
    ctx.strokeStyle = isLight ? light : dark;
    ctx.globalAlpha = 0.08 + (i % 7) * 0.025;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + wave, size * 0.33, x - wave * 0.7, size * 0.66, x, size);
    ctx.stroke();

    bCtx.strokeStyle = isLight ? '#9c9c9c' : '#646464';
    bCtx.globalAlpha = 0.15;
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.bezierCurveTo(x + wave, size * 0.33, x - wave * 0.7, size * 0.66, x, size);
    bCtx.stroke();
  }

  // Subtle pores
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = dark;
  for (let p = 0; p < 1200; p++) {
    const px = (p * 173) % size;
    const py = (p * 311) % size;
    ctx.fillRect(px, py, 1.5, 5 + (p % 8));
  }

  ctx.globalAlpha = 1;
  bCtx.globalAlpha = 1;

  return {
    map: makeTexture(canvas, { repeat, srgb: true }),
    bumpMap: makeTexture(bumpCanvas, { repeat, srgb: false })
  };
}

// Herringbone dark oak parquet floor textures
export function createParquetTextures(repeat = [6, 6]) {
  const size = 512;
  const { canvas, ctx } = createCanvas(size, size);
  const { canvas: bumpCanvas, ctx: bCtx } = createCanvas(size, size);
  const { canvas: roughCanvas, ctx: rCtx } = createCanvas(size, size);

  ctx.fillStyle = '#24150c';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#909090';
  rCtx.fillRect(0, 0, size, size);

  const plankColors = ['#3b2214', '#462a18', '#331c10', '#4f301c', '#2e1a0f', '#412616'];
  const cols = 8;
  const rows = 16;
  const pw = size / cols;
  const ph = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = (r * 7 + c * 13) % plankColors.length;
      const offsetX = (r % 2) * (pw * 0.5);
      const x = (c * pw + offsetX) % size;
      const y = r * ph;

      const drawPlank = (px) => {
        ctx.fillStyle = plankColors[idx];
        ctx.fillRect(px + 1, y + 1, pw - 2, ph - 2);

        // Subtle grain inside plank
        ctx.strokeStyle = 'rgba(18, 9, 4, 0.25)';
        ctx.lineWidth = 1;
        for (let g = 3; g < ph - 3; g += 4) {
          ctx.beginPath();
          ctx.moveTo(px + 2, y + g);
          ctx.lineTo(px + pw - 2, y + g + Math.sin(c + g) * 1.2);
          ctx.stroke();
        }

        // Subtle highlight edge
        ctx.strokeStyle = 'rgba(255, 210, 160, 0.06)';
        ctx.strokeRect(px + 1.5, y + 1.5, pw - 3, ph - 3);

        // Bump & roughness
        bCtx.fillStyle = '#b4b4b4';
        bCtx.fillRect(px + 2, y + 2, pw - 4, ph - 4);
        const rv = 70 + ((r * 19 + c * 11) % 38);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(px + 1, y + 1, pw - 2, ph - 2);
      };

      drawPlank(x);
      if (x + pw > size) drawPlank(x - size);
    }
  }

  return {
    map: makeTexture(canvas, { repeat, srgb: true }),
    bumpMap: makeTexture(bumpCanvas, { repeat, srgb: false }),
    roughnessMap: makeTexture(roughCanvas, { repeat, srgb: false })
  };
}

// Ornate woven Persian / Anatolian library rug
export function createRugTexture() {
  const w = 1024;
  const h = 768;
  const { canvas, ctx } = createCanvas(w, h);

  // Rich crimson-burgundy base
  ctx.fillStyle = '#4e151c';
  ctx.fillRect(0, 0, w, h);

  // Outer navy border
  ctx.strokeStyle = '#182135';
  ctx.lineWidth = 68;
  ctx.strokeRect(34, 34, w - 68, h - 68);

  // Gold filigree guard borders
  ctx.strokeStyle = '#c99b4e';
  ctx.lineWidth = 6;
  ctx.strokeRect(72, 72, w - 144, h - 144);
  ctx.strokeRect(92, 92, w - 184, h - 184);

  // Inner dark cream ornamental band
  ctx.strokeStyle = '#a98552';
  ctx.lineWidth = 14;
  ctx.setLineDash([12, 10]);
  ctx.strokeRect(82, 82, w - 164, h - 164);
  ctx.setLineDash([]);

  // Corner motifs
  const corners = [
    [135, 135],
    [w - 135, 135],
    [135, h - 135],
    [w - 135, h - 135]
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#1a253a';
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4aa5f';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#9c6c34';
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Central Anatolian medallion
  ctx.save();
  ctx.translate(w / 2, h / 2);

  // Outer diamond
  ctx.fillStyle = '#182135';
  ctx.beginPath();
  ctx.moveTo(0, -190);
  ctx.lineTo(240, 0);
  ctx.lineTo(0, 190);
  ctx.lineTo(-240, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d8b062';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Middle warm crimson star
  ctx.fillStyle = '#6b1d25';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rad = i % 2 === 0 ? 125 : 75;
    const px = Math.cos(a) * rad * 1.2;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e0bf7a';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Core gold rosette
  ctx.fillStyle = '#c89b4f';
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b161a';
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle woven fabric thread overlay
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < h; y += 3) {
    ctx.fillRect(0, y, w, 1);
  }
  ctx.fillStyle = 'rgba(255,235,200,0.04)';
  for (let x = 0; x < w; x += 4) {
    ctx.fillRect(x, 0, 1, h);
  }

  return makeTexture(canvas, { repeat: [1, 1], srgb: true });
}

// Heritage paneled plaster / damask wall texture
export function createWallTexture() {
  const size = 512;
  const { canvas, ctx } = createCanvas(size, size);
  ctx.fillStyle = '#1b2421'; // deep heritage library green-slate
  ctx.fillRect(0, 0, size, size);

  // Subtle vertical damask stripes
  for (let x = 0; x < size; x += 64) {
    ctx.fillStyle = 'rgba(255, 232, 188, 0.025)';
    ctx.fillRect(x, 0, 26, size);
  }
  // Fine plaster grain
  for (let i = 0; i < 4500; i++) {
    const x = (i * 197) % size;
    const y = (i * 353) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(x, y, 2, 2);
  }

  return makeTexture(canvas, { repeat: [4, 2], srgb: true });
}

// Shared ivory page-block edges texture
let cachedPageTexture = null;
export function getPageEdgeTexture() {
  if (cachedPageTexture) return cachedPageTexture;
  const { canvas, ctx } = createCanvas(256, 256);

  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#c9b793');
  grad.addColorStop(0.15, '#e7dcc2');
  grad.addColorStop(0.85, '#e3d5b7');
  grad.addColorStop(1, '#c3b08a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp page lines
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(90, 68, 38, 0.22)' : 'rgba(255, 250, 235, 0.25)';
    ctx.fillRect(0, y, 256, 1);
  }

  cachedPageTexture = makeTexture(canvas, { repeat: [1, 1], srgb: true, anisotropy: 4 });
  return cachedPageTexture;
}

// Engraved brass plaque texture for library wing headers
export function createBrassPlaqueTexture(title, subtitle = '') {
  const w = 1024;
  const h = 256;
  const { canvas, ctx } = createCanvas(w, h);

  // Brushed antique brass background
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#8a6933');
  grad.addColorStop(0.28, '#cfa75d');
  grad.addColorStop(0.5, '#e5c47c');
  grad.addColorStop(0.75, '#b68c44');
  grad.addColorStop(1, '#7a5a26');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Horizontal brushed metallic lines
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(30,20,5,0.06)';
    ctx.fillRect(0, y, w, 1);
  }

  // Dark bevel frame
  ctx.strokeStyle = '#3d280d';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(255, 240, 195, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Corner brass rivets
  const rivets = [[42, 42], [w - 42, 42], [42, h - 42], [w - 42, h - 42]];
  for (const [rx, ry] of rivets) {
    ctx.fillStyle = '#472f10';
    ctx.beginPath();
    ctx.arc(rx, ry, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3d997';
    ctx.beginPath();
    ctx.arc(rx - 2, ry - 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Engraved lettering
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#251607';
  ctx.shadowColor = 'rgba(255, 236, 180, 0.45)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 2;

  const mainFontSize = title.length > 22 ? 48 : 58;
  ctx.font = `700 ${mainFontSize}px Georgia, "Times New Roman", serif`;
  ctx.fillText(title.toUpperCase(), w / 2, subtitle ? h * 0.42 : h * 0.52);

  if (subtitle) {
    ctx.font = `italic 500 28px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = '#3b240c';
    ctx.fillText(subtitle, w / 2, h * 0.74);
  }

  return makeTexture(canvas, { repeat: [1, 1], srgb: true, anisotropy: 8 });
}

// High-craft procedural book spine texture with real title + author + leather/gold accents
export function createBookSpineTexture(book) {
  const w = 128;
  const h = 384;
  const { canvas, ctx } = createCanvas(w, h);

  // Base binding color
  ctx.fillStyle = book.color || '#5c1a24';
  ctx.fillRect(0, 0, w, h);

  // Cylindrical spine curvature shading (gives realistic rounded 3D spine feel)
  const curveGrad = ctx.createLinearGradient(0, 0, w, 0);
  curveGrad.addColorStop(0, 'rgba(0,0,0,0.48)');
  curveGrad.addColorStop(0.14, 'rgba(0,0,0,0.12)');
  curveGrad.addColorStop(0.35, 'rgba(255,245,220,0.16)');
  curveGrad.addColorStop(0.62, 'rgba(255,245,220,0.03)');
  curveGrad.addColorStop(0.86, 'rgba(0,0,0,0.18)');
  curveGrad.addColorStop(1, 'rgba(0,0,0,0.52)');
  ctx.fillStyle = curveGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle leather/cloth micro-grain
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 320; i++) {
    const gx = (i * 47 + book.title.length * 13) % w;
    const gy = (i * 89) % h;
    ctx.fillRect(gx, gy, 2, 2);
  }

  const accent = book.accent || '#d8b268';
  const style = book.style || 'classic';

  // Top & bottom decorative gold bands
  const drawBand = (y, thick = 3) => {
    ctx.fillStyle = accent;
    ctx.fillRect(8, y, w - 16, thick);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(8, y + thick, w - 16, 2);
  };

  if (style === 'leather' || style === 'ornate') {
    drawBand(20, 4);
    drawBand(30, 2);
    drawBand(62, 3);
    drawBand(h - 68, 3);
    drawBand(h - 34, 2);
    drawBand(h - 24, 4);

    // Ornate diamond emblem near bottom
    ctx.save();
    ctx.translate(w / 2, h - 48);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (style === 'classic') {
    drawBand(22, 3);
    drawBand(h - 24, 3);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 42, w - 28, h - 84);
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(12, 18, w - 24, 3);
    ctx.fillRect(12, h - 22, w - 24, 3);
    ctx.globalAlpha = 1;
  }

  // Goal book badge star on top of spine
  if (book.isGoalBook) {
    ctx.fillStyle = '#f3d17c';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', w / 2, 46);
  }

  // Rotated crisp title & author along spine length
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.PI / 2);

  const maxTextW = h - 146;
  const titleText = book.title.length > 28 ? book.title.slice(0, 26) + '…' : book.title;
  let fontSize = 20;
  ctx.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
  while (ctx.measureText(titleText).width > maxTextW && fontSize > 12) {
    fontSize -= 1;
    ctx.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillText(titleText, 1, -10);
  ctx.fillStyle = accent;
  ctx.fillText(titleText, 0, -11);

  const authorText = book.author.length > 24 ? book.author.slice(0, 22) + '…' : book.author;
  ctx.font = `400 13px Georgia, "Times New Roman", serif`;
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.84;
  ctx.fillText(authorText, 0, 14);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Front hardcover texture (visible when book is pulled out & rotated for inspection!)
export function createBookCoverTexture(book) {
  const w = 256;
  const h = 360;
  const { canvas, ctx } = createCanvas(w, h);

  ctx.fillStyle = book.color || '#5c1a24';
  ctx.fillRect(0, 0, w, h);

  // Soft vignette & spine hinge shadow
  const hinge = ctx.createLinearGradient(0, 0, w, 0);
  hinge.addColorStop(0, 'rgba(0,0,0,0.42)');
  hinge.addColorStop(0.08, 'rgba(255,255,255,0.08)');
  hinge.addColorStop(0.14, 'rgba(0,0,0,0.16)');
  hinge.addColorStop(0.22, 'rgba(255,255,255,0.03)');
  hinge.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = hinge;
  ctx.fillRect(0, 0, w, h);

  const accent = book.accent || '#d8b268';

  // Gold double frame
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, w - 44, h - 44);
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.65;
  ctx.strokeRect(30, 30, w - 60, h - 60);
  ctx.globalAlpha = 1;

  // Decorative emblem at top
  ctx.fillStyle = accent;
  ctx.font = '20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(book.isGoalBook ? '✦  2026 HEDEF  ✦' : '✦', w / 2, 62);

  // Word-wrapped title
  ctx.fillStyle = accent;
  ctx.font = '700 23px Georgia, "Times New Roman", serif';
  const words = book.title.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > w - 82 && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const startY = 148 - (lines.length - 1) * 14;
  lines.slice(0, 4).forEach((line, idx) => {
    ctx.fillText(line, w / 2, startY + idx * 30);
  });

  // Divider line
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 42, 248);
  ctx.lineTo(w / 2 + 42, 248);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Author
  ctx.font = 'italic 16px Georgia, "Times New Roman", serif';
  ctx.fillStyle = accent;
  ctx.fillText(book.author, w / 2, 286);

  if (book.year) {
    ctx.font = '12px Georgia, serif';
    ctx.globalAlpha = 0.65;
    ctx.fillText(String(book.year), w / 2, 316);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Reserved empty goal-slot spine texture (#01, #02, ...)
export function createEmptySlotTexture(slotNumber) {
  const w = 128;
  const h = 384;
  const { canvas, ctx } = createCanvas(w, h);

  ctx.clearRect(0, 0, w, h);

  // Soft golden translucent glass body
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, 'rgba(235, 194, 108, 0.22)');
  grad.addColorStop(0.5, 'rgba(210, 162, 74, 0.10)');
  grad.addColorStop(1, 'rgba(235, 194, 108, 0.24)');
  ctx.fillStyle = grad;
  ctx.fillRect(6, 6, w - 12, h - 12);

  // Dashed gold frame
  ctx.strokeStyle = 'rgba(246, 211, 128, 0.85)';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.setLineDash([]);

  // Slot number badge
  const label = `#${String(slotNumber).padStart(2, '0')}`;
  ctx.fillStyle = '#fbe3a4';
  ctx.font = '700 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h * 0.42);

  // Plus icon
  ctx.font = '400 32px Georgia, serif';
  ctx.fillStyle = 'rgba(251, 227, 164, 0.75)';
  ctx.fillText('+', w / 2, h * 0.62);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Soft radial circular glow texture for dust motes & subtle coffee steam (no harsh square particles!)
let cachedSoftCircleTex = null;
export function getSoftCircleTexture() {
  if (cachedSoftCircleTex) return cachedSoftCircleTex;
  const { canvas, ctx } = createCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 246, 224, 1)');
  grad.addColorStop(0.35, 'rgba(255, 228, 170, 0.55)');
  grad.addColorStop(1, 'rgba(255, 210, 140, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  cachedSoftCircleTex = new THREE.CanvasTexture(canvas);
  cachedSoftCircleTex.colorSpace = THREE.SRGBColorSpace;
  cachedSoftCircleTex.needsUpdate = true;
  return cachedSoftCircleTex;
}

