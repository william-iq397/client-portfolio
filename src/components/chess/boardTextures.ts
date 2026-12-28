import * as THREE from 'three';

/**
 * Generates high-resolution procedural textures for the matte dark stone/ceramic
 * chessboard (#1a1c22 & #252830), subtle engraved algebraic rim coordinates (A–H, 1–8),
 * and razor-sharp holographic base projection rings.
 */

export interface BoardTextureSet {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  rimFrameMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createBoardTextures(): BoardTextureSet {
  // 1. Matte ceramic/stone 8x8 playing grid albedo + subtle roughness grain
  const size = 1024;
  const sq = size / 8;
  const rand = seededRandom(4207);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const isLight = (row + col) % 2 === 1;
      const x = col * sq;
      const y = row * sq;

      // Matte dark stone alternating between #1a1c22 and #252830
      const baseR = isLight ? 38 : 26;
      const baseG = isLight ? 41 : 28;
      const baseB = isLight ? 49 : 34;

      const grad = actx.createLinearGradient(x, y, x + sq, y + sq);
      const jitter = (rand() - 0.5) * 4;
      grad.addColorStop(0, `rgb(${baseR + jitter + 2}, ${baseG + jitter + 2}, ${baseB + jitter + 3})`);
      grad.addColorStop(1, `rgb(${baseR + jitter - 2}, ${baseG + jitter - 2}, ${baseB + jitter - 2})`);
      actx.fillStyle = grad;
      actx.fillRect(x, y, sq, sq);

      // Subtle hairline stone grout groove around each square
      actx.strokeStyle = 'rgba(7, 8, 11, 0.52)';
      actx.lineWidth = 2;
      actx.strokeRect(x + 1, y + 1, sq - 2, sq - 2);

      // Soft inner bevel specular catch
      actx.strokeStyle = isLight ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.015)';
      actx.lineWidth = 1;
      actx.strokeRect(x + 2.5, y + 2.5, sq - 5, sq - 5);

      // Roughness base (~0.72 matte dark stone with slight variation)
      const rv = isLight ? 168 + Math.floor((rand() - 0.5) * 18) : 186 + Math.floor((rand() - 0.5) * 18);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x, y, sq, sq);

      // Grout seams slightly rougher
      rctx.strokeStyle = 'rgb(230,230,230)';
      rctx.lineWidth = 2;
      rctx.strokeRect(x + 1, y + 1, sq - 2, sq - 2);
    }
  }

  // Ultra-fine ceramic mineral speckles
  for (let i = 0; i < 6500; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const alpha = 0.015 + rand() * 0.03;
    const bright = rand() > 0.45 ? 255 : 0;
    actx.fillStyle = `rgba(${bright},${bright},${bright},${alpha.toFixed(3)})`;
    const r = rand() < 0.85 ? 1 : 1.7;
    actx.fillRect(px, py, r, r);
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 8;

  // 2. Outer beveled obsidian rim texture WITH crisp engraved coordinates (A-H, 1-8)
  const rimSize = 1024;
  const rimCanvas = document.createElement('canvas');
  rimCanvas.width = rimSize;
  rimCanvas.height = rimSize;
  const fctx = rimCanvas.getContext('2d')!;

  fctx.fillStyle = '#14161b';
  fctx.fillRect(0, 0, rimSize, rimSize);

  // Subtle metallic micro-grain across rim
  for (let i = 0; i < 4200; i++) {
    const px = rand() * rimSize;
    const py = rand() * rimSize;
    const bright = rand() > 0.5 ? 220 : 0;
    fctx.fillStyle = `rgba(${bright},${bright},${bright},${(0.012 + rand() * 0.022).toFixed(3)})`;
    fctx.fillRect(px, py, 1.4, 1.4);
  }

  // Playfield occupies middle 8 / 9.2 of the board width
  const innerRatio = 8 / 9.2;
  const innerPx = rimSize * innerRatio;
  const margin = (rimSize - innerPx) / 2;
  const cell = innerPx / 8;

  // Subtle engraved double rule bordering the 8x8 stone grid
  fctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  fctx.lineWidth = 1.6;
  fctx.strokeRect(margin - 3, margin - 3, innerPx + 6, innerPx + 6);

  fctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
  fctx.lineWidth = 2;
  fctx.strokeRect(margin - 5, margin - 5, innerPx + 10, innerPx + 10);

  // Engraved coordinates along all 4 sides matching the reference photo
  const files = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

  fctx.font = '500 26px "Cormorant Garamond", Georgia, serif';
  fctx.textAlign = 'center';
  fctx.textBaseline = 'middle';

  const labelOffset = margin * 0.48;

  // Bottom & Top files (A-H)
  files.forEach((letter, i) => {
    const cx = margin + cell * (i + 0.5);
    // Engraved shadow pass + subtle cool-silver top pass
    fctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    fctx.fillText(letter, cx + 0.8, rimSize - labelOffset + 0.8);
    fctx.fillStyle = 'rgba(220, 224, 232, 0.34)';
    fctx.fillText(letter, cx, rimSize - labelOffset);

    fctx.save();
    fctx.translate(cx, labelOffset);
    fctx.rotate(Math.PI);
    fctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    fctx.fillText(letter, 0.8, 0.8);
    fctx.fillStyle = 'rgba(220, 224, 232, 0.28)';
    fctx.fillText(letter, 0, 0);
    fctx.restore();
  });

  // Left & Right ranks (1-8)
  ranks.forEach((num, i) => {
    const cy = margin + cell * (i + 0.5);
    fctx.save();
    fctx.translate(labelOffset, cy);
    fctx.rotate(-Math.PI / 2);
    fctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    fctx.fillText(num, 0.8, 0.8);
    fctx.fillStyle = 'rgba(220, 224, 232, 0.30)';
    fctx.fillText(num, 0, 0);
    fctx.restore();

    fctx.save();
    fctx.translate(rimSize - labelOffset, cy);
    fctx.rotate(Math.PI / 2);
    fctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    fctx.fillText(num, 0.8, 0.8);
    fctx.fillStyle = 'rgba(220, 224, 232, 0.34)';
    fctx.fillText(num, 0, 0);
    fctx.restore();
  });

  const rimFrameMap = new THREE.CanvasTexture(rimCanvas);
  rimFrameMap.colorSpace = THREE.SRGBColorSpace;
  rimFrameMap.anisotropy = 8;

  return {
    albedoMap,
    roughnessMap,
    rimFrameMap,
    dispose: () => {
      albedoMap.dispose();
      roughnessMap.dispose();
      rimFrameMap.dispose();
    },
  };
}

/**
 * Generates crisp white additive holographic concentric ring + crosshair ray texture
 * tinted dynamically via material color to each piece's exact neon glow.
 */
export function createHoloRingTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Soft central radiant glow bloom under piece base
  const bloom = ctx.createRadialGradient(c, c, c * 0.08, c, c, c * 0.56);
  bloom.addColorStop(0, 'rgba(255,255,255,0.68)');
  bloom.addColorStop(0.45, 'rgba(255,255,255,0.22)');
  bloom.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, size, size);

  // Inner sharp solid neon base ring
  ctx.beginPath();
  ctx.arc(c, c, c * 0.25, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Soft outer halo ring around base
  ctx.beginPath();
  ctx.arc(c, c, c * 0.31, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Subtle dashed precision ring
  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(c, c, c * 0.41, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  // Four subtle cardinal crosshair rays fading outward
  const drawRay = (dx: number, dy: number) => {
    const startR = c * 0.29;
    const endR = c * 0.96;
    const g = ctx.createLinearGradient(
      c + dx * startR,
      c + dy * startR,
      c + dx * endR,
      c + dy * endR
    );
    g.addColorStop(0, 'rgba(255,255,255,0.88)');
    g.addColorStop(0.32, 'rgba(255,255,255,0.34)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(c + dx * startR, c + dy * startR);
    ctx.lineTo(c + dx * endR, c + dy * endR);
    ctx.stroke();
  };

  drawRay(1, 0);
  drawRay(-1, 0);
  drawRay(0, 1);
  drawRay(0, -1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

/** Soft circular floor shadow beneath each chess piece */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(c, c, 0, c, c, c * 0.92);
  grad.addColorStop(0, 'rgba(0,0,0,0.92)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0.52)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}
