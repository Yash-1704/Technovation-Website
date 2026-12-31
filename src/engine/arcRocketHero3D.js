import * as THREE from 'three';
import { isLowEndDevice, clamp } from '../utils/device';
import {
  COIL_COUNT,
  splitMark1PhotoMaps,
  buildMutedCopperMaps,
  createLinearBrushedMaps,
  createKnurlBump,
  createBraidedWireBump,
  createProceduralFallbackFace,
  createGlowSpriteTexture,
  createContactShadowTexture,
  createMark1PlasmaShaderMaterial,
  buildMuseumMetalEnvironment,
  buildMark1PhotorealHead,
  buildPedestalFrame,
  buildStudioRing3D,
} from './mk1PedestalReactor3D';

function makeRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function smoothstep01(x) {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
}

function easeOutQuart(x) {
  const t = clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 4);
}

function easeInOutCubic(x) {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Heavy dark brushed stainless steel panel texture suite matched to the
 * dark gunmetal museum environment (recessed panel seams, micro-rivets,
 * faint heat-affected weld lines & subtle handling smudges).
 */
function createAerospaceStainlessMaps(size = 1024) {
  const rng = makeRng(2026);
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  ctx.fillStyle = '#7b838f';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#565656';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const ringRows = 6;
  const ringH = size / ringRows;
  for (let row = 0; row < ringRows; row += 1) {
    const shade = 114 + Math.round((rng() - 0.5) * 26);
    const rough = 78 + Math.round((rng() - 0.5) * 32);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    ctx.fillRect(0, row * ringH, size, ringH);
    rCtx.fillStyle = `rgb(${rough},${rough},${rough})`;
    rCtx.fillRect(0, row * ringH, size, ringH);
  }

  const brushCount = Math.round(size * 2.6);
  for (let i = 0; i < brushCount; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const len = (0.06 + rng() * 0.34) * size;
    const bright = rng() > 0.44;
    const alpha = 0.03 + rng() * 0.085;
    ctx.fillStyle = bright ? `rgba(255,255,255,${alpha})` : `rgba(14,18,24,${alpha})`;
    ctx.fillRect(x, y, len, 1);
    rCtx.fillStyle = bright ? `rgba(42,42,42,${alpha})` : `rgba(128,128,128,${alpha})`;
    rCtx.fillRect(x, y, len, 1);
    bCtx.fillStyle = bright ? `rgba(155,155,155,${alpha * 0.8})` : `rgba(98,98,98,${alpha * 0.8})`;
    bCtx.fillRect(x, y, len, 1);
  }

  // Subtle oil smudges & oxidation patches
  const smudgeCount = Math.round(size * 0.04);
  for (let i = 0; i < smudgeCount; i += 1) {
    const sx = rng() * size;
    const sy = rng() * size;
    const rad = size * (0.04 + rng() * 0.09);
    const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, rad);
    grad.addColorStop(0, 'rgba(36, 40, 48, 0.16)');
    grad.addColorStop(1, 'rgba(36, 40, 48, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const seamW = Math.max(1.5, size * 0.0028);
  const rivetStep = Math.max(16, Math.round(size / 40));
  const rivetR = Math.max(1.2, size * 0.0025);

  const drawRivet = (rx, ry) => {
    ctx.fillStyle = 'rgba(18, 22, 28, 0.78)';
    ctx.beginPath();
    ctx.arc(rx, ry, rivetR * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(218, 224, 232, 0.76)';
    ctx.beginPath();
    ctx.arc(rx - rivetR * 0.25, ry - rivetR * 0.25, rivetR * 0.72, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = '#383838';
    bCtx.beginPath();
    bCtx.arc(rx, ry, rivetR * 1.4, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.fillStyle = '#dcdcdc';
    bCtx.beginPath();
    bCtx.arc(rx, ry, rivetR * 0.82, 0, Math.PI * 2);
    bCtx.fill();
  };

  for (let row = 0; row < ringRows; row += 1) {
    const sy = Math.round(row * ringH);
    const heatGrad = ctx.createLinearGradient(0, sy - 12, 0, sy + 12);
    heatGrad.addColorStop(0.0, 'rgba(90, 108, 134, 0)');
    heatGrad.addColorStop(0.45, 'rgba(138, 118, 92, 0.14)');
    heatGrad.addColorStop(0.55, 'rgba(96, 110, 132, 0.14)');
    heatGrad.addColorStop(1.0, 'rgba(90, 108, 134, 0)');
    ctx.fillStyle = heatGrad;
    ctx.fillRect(0, sy - 12, size, 24);

    ctx.fillStyle = 'rgba(14, 18, 22, 0.78)';
    ctx.fillRect(0, sy, size, seamW);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, sy, size, seamW * 1.4);

    for (let rx = Math.round(rivetStep * 0.5); rx < size; rx += rivetStep) {
      drawRivet(rx, sy - Math.round(size * 0.011));
      drawRivet(rx, sy + Math.round(size * 0.014));
    }

    const cols = 4;
    const colW = size / cols;
    const offset = (row % 2) * (colW * 0.5);
    for (let col = 0; col < cols; col += 1) {
      const sx = Math.round((col * colW + offset) % size);
      ctx.fillStyle = 'rgba(14, 18, 22, 0.65)';
      ctx.fillRect(sx, sy, seamW * 0.9, ringH);
      bCtx.fillStyle = '#2e2e2e';
      bCtx.fillRect(sx, sy, seamW * 1.2, ringH);
      for (let ry = sy + rivetStep; ry < sy + ringH - rivetStep * 0.5; ry += rivetStep * 1.35) {
        drawRivet(sx - Math.round(size * 0.009), ry);
        drawRivet(sx + Math.round(size * 0.011), ry);
      }
    }
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, bumpMap };
}

function createTitaniumHeatMaps(size = 512) {
  const rng = makeRng(8088);
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  const heat = ctx.createLinearGradient(0, 0, 0, size);
  heat.addColorStop(0.0, '#4a5059');
  heat.addColorStop(0.55, '#3a3f48');
  heat.addColorStop(0.78, '#463f44');
  heat.addColorStop(1.0, '#222328');
  ctx.fillStyle = heat;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const ribs = 48;
  for (let i = 0; i < ribs; i += 1) {
    const x = (i / ribs) * size;
    const w = size / ribs;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(x, 0, w * 0.55, size);
    bCtx.fillStyle = '#b4b4b4';
    bCtx.fillRect(x, 0, w * 0.45, size);
    bCtx.fillStyle = '#444444';
    bCtx.fillRect(x + w * 0.45, 0, w * 0.55, size);
  }
  for (let i = 0; i < 480; i += 1) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(rng() * size, rng() * size, 16 + rng() * 64, 1);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Shared rivet & panel-seam helper for Saturn V metallic skin textures.
 */
function drawAerospaceRivet(ctx, bCtx, rx, ry, r) {
  ctx.fillStyle = 'rgba(12, 16, 22, 0.80)';
  ctx.beginPath();
  ctx.arc(rx, ry, r * 1.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(224, 232, 242, 0.72)';
  ctx.beginPath();
  ctx.arc(rx - r * 0.25, ry - r * 0.25, r * 0.72, 0, Math.PI * 2);
  ctx.fill();

  bCtx.fillStyle = '#363636';
  bCtx.beginPath();
  bCtx.arc(rx, ry, r * 1.38, 0, Math.PI * 2);
  bCtx.fill();
  bCtx.fillStyle = '#e2e2e2';
  bCtx.beginPath();
  bCtx.arc(rx, ry, r * 0.80, 0, Math.PI * 2);
  bCtx.fill();
}

/**
 * S-IC First Stage PBR roll-pattern skin (alternating dark obsidian-black
 * & brushed machined-silver aerospace bands, micro-rivets, weld heat-tint,
 * subtle oil smudges & monochrome TV-26 stencil — zero USA/flags).
 */
function createSaturnS1Maps(size = 1024) {
  const rng = makeRng(2601);
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  ctx.fillStyle = '#9aa3b0';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#525252';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle horizontal ring shade variation across brushed aluminum barrel
  const rows = 8;
  const rowH = size / rows;
  for (let row = 0; row < rows; row += 1) {
    const base = 148 + Math.round((rng() - 0.5) * 24);
    ctx.fillStyle = `rgb(${base},${base + 3},${base + 8})`;
    ctx.fillRect(0, row * rowH, size, rowH);
    const rr = 76 + Math.round((rng() - 0.5) * 24);
    rCtx.fillStyle = `rgb(${rr},${rr},${rr})`;
    rCtx.fillRect(0, row * rowH, size, rowH);
  }

  // Alternating obsidian-black Saturn V roll-pattern bands (top checkerboard + bottom skirt)
  const paintBlackBlock = (x, y, w, h) => {
    ctx.fillStyle = '#151920';
    ctx.fillRect(x, y, w, h);
    rCtx.fillStyle = '#6c6c6c';
    rCtx.fillRect(x, y, w, h);
    // Subtle vertical scuff streaks inside satin black paint
    for (let i = 0; i < Math.round(w * 0.25); i += 1) {
      ctx.fillStyle = `rgba(180,194,214,${0.02 + rng() * 0.045})`;
      ctx.fillRect(x + rng() * w, y + rng() * h, 1, (0.08 + rng() * 0.28) * h);
    }
  };

  // Top roll-pattern ring (2 quadrant blocks across cylinder circumference)
  paintBlackBlock(0, 0, size * 0.19, size * 0.23);
  paintBlackBlock(size * 0.50, 0, size * 0.19, size * 0.23);
  paintBlackBlock(size * 0.26, size * 0.06, size * 0.10, size * 0.17);
  paintBlackBlock(size * 0.76, size * 0.06, size * 0.10, size * 0.17);
  // Crisp thin black belt stripe below top checkerboard
  paintBlackBlock(0, size * 0.23, size, size * 0.018);

  // Bottom booster thrust skirt alternating obsidian-black panels
  paintBlackBlock(size * 0.06, size * 0.76, size * 0.13, size * 0.24);
  paintBlackBlock(size * 0.31, size * 0.76, size * 0.13, size * 0.24);
  paintBlackBlock(size * 0.56, size * 0.76, size * 0.13, size * 0.24);
  paintBlackBlock(size * 0.81, size * 0.76, size * 0.13, size * 0.24);

  // Anisotropic horizontal brush lines across the entire skin
  const brushCount = Math.round(size * 3.0);
  for (let i = 0; i < brushCount; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const len = (0.05 + rng() * 0.28) * size;
    const bright = rng() > 0.45;
    const a = 0.025 + rng() * 0.075;
    ctx.fillStyle = bright ? `rgba(255,255,255,${a})` : `rgba(10,14,18,${a})`;
    ctx.fillRect(x, y, len, 1);
    rCtx.fillStyle = bright ? `rgba(40,40,40,${a})` : `rgba(140,140,140,${a})`;
    rCtx.fillRect(x, y, len, 1);
    bCtx.fillStyle = bright ? `rgba(160,160,160,${a * 0.7})` : `rgba(96,96,96,${a * 0.7})`;
    bCtx.fillRect(x, y, len, 1);
  }

  // Subtle grime / heat-smudge patches near bottom engine skirt & weld joints
  for (let i = 0; i < 42; i += 1) {
    const sx = rng() * size;
    const sy = rng() * size;
    const rad = size * (0.03 + rng() * 0.08);
    const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, rad);
    grad.addColorStop(0, 'rgba(28, 32, 40, 0.18)');
    grad.addColorStop(1, 'rgba(28, 32, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle monochrome stencil TV-26 (NO USA / NO flag decals!)
  ctx.save();
  ctx.fillStyle = 'rgba(22, 26, 34, 0.88)';
  ctx.font = `700 ${Math.round(size * 0.052)}px "SFMono-Regular", Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [0.24, 0.49, 0.74, 0.96].forEach((fx) => {
    const cx = size * fx;
    const cy = size * 0.56;
    ctx.fillStyle = 'rgba(18, 22, 28, 0.84)';
    ctx.fillRect(cx - size * 0.036, cy - size * 0.10, size * 0.072, size * 0.008);
    ctx.fillRect(cx - size * 0.036, cy + size * 0.10, size * 0.072, size * 0.008);
    const letters = ['T', 'V', '-', '2', '6'];
    letters.forEach((ch, idx) => {
      ctx.fillText(ch, cx, cy - size * 0.068 + idx * size * 0.034);
    });
  });
  ctx.restore();

  // Horizontal ring weld seams + rivets + vertical panel seams
  const seamW = Math.max(1.5, size * 0.0026);
  const rivetStep = Math.max(16, Math.round(size / 44));
  const rivetR = Math.max(1.2, size * 0.0024);

  for (let row = 0; row < rows; row += 1) {
    const sy = Math.round(row * rowH);
    const heat = ctx.createLinearGradient(0, sy - 10, 0, sy + 10);
    heat.addColorStop(0, 'rgba(92,106,128,0)');
    heat.addColorStop(0.5, 'rgba(130,114,90,0.14)');
    heat.addColorStop(1, 'rgba(92,106,128,0)');
    ctx.fillStyle = heat;
    ctx.fillRect(0, sy - 10, size, 20);

    ctx.fillStyle = 'rgba(10, 14, 18, 0.80)';
    ctx.fillRect(0, sy, size, seamW);
    bCtx.fillStyle = '#202020';
    bCtx.fillRect(0, sy, size, seamW * 1.4);

    for (let rx = Math.round(rivetStep * 0.5); rx < size; rx += rivetStep) {
      drawAerospaceRivet(ctx, bCtx, rx, sy - size * 0.010, rivetR);
      drawAerospaceRivet(ctx, bCtx, rx, sy + size * 0.013, rivetR);
    }

    const cols = 8;
    const colW = size / cols;
    for (let col = 0; col < cols; col += 1) {
      const sx = Math.round(col * colW);
      ctx.fillStyle = 'rgba(10, 14, 18, 0.55)';
      ctx.fillRect(sx, sy, seamW * 0.9, rowH);
      bCtx.fillStyle = '#2b2b2b';
      bCtx.fillRect(sx, sy, seamW * 1.2, rowH);
    }
  }

  // Subtle horizontal bottom soot tint above the 5 F-1 bells
  const soot = ctx.createLinearGradient(0, size * 0.86, 0, size);
  soot.addColorStop(0, 'rgba(8,10,14,0)');
  soot.addColorStop(1, 'rgba(8,10,14,0.44)');
  ctx.fillStyle = soot;
  ctx.fillRect(0, size * 0.86, size, size * 0.14);

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, bumpMap };
}

/**
 * S-II Second Stage multi-panel brushed stainless steel skin with monochrome
 * vertical TECHNOVATION stencil, recessed vertical seams & weld heat lines.
 */
function createSaturnS2Maps(size = 1024) {
  const rng = makeRng(2602);
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  ctx.fillStyle = '#a0a9b6';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#4e4e4e';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const cols = 12;
  const colW = size / cols;
  for (let c = 0; c < cols; c += 1) {
    const shade = 152 + Math.round((rng() - 0.5) * 20);
    ctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 8})`;
    ctx.fillRect(c * colW, 0, colW, size);
  }

  for (let i = 0; i < Math.round(size * 2.4); i += 1) {
    const a = 0.02 + rng() * 0.06;
    ctx.fillStyle = rng() > 0.48 ? `rgba(255,255,255,${a})` : `rgba(12,16,22,${a})`;
    ctx.fillRect(rng() * size, rng() * size, (0.04 + rng() * 0.24) * size, 1);
  }

  // Lower obsidian roll-pattern band
  ctx.fillStyle = '#151920';
  ctx.fillRect(0, size * 0.78, size, size * 0.14);
  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, size * 0.78, size, size * 0.14);

  // Subtle vertical dark-graphite TECHNOVATION stencil centered below corrugated band
  ctx.save();
  ctx.font = `700 ${Math.round(size * 0.030)}px "SFMono-Regular", Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const word = 'TECHNOVATION';
  [0.14, 0.39, 0.61, 0.86].forEach((fx) => {
    const cx = size * fx;
    for (let i = 0; i < word.length; i += 1) {
      ctx.fillStyle = 'rgba(20, 24, 30, 0.92)';
      ctx.fillText(word[i], cx, size * 0.21 + i * size * 0.044);
    }
  });
  ctx.restore();

  // Horizontal seams & vertical panel seams + rivets
  const seamW = Math.max(1.5, size * 0.0024);
  const rivetStep = Math.max(18, Math.round(size / 40));
  const rivetR = Math.max(1.2, size * 0.0022);
  [0.22, 0.48, 0.78, 0.92].forEach((fy) => {
    const sy = Math.round(size * fy);
    ctx.fillStyle = 'rgba(10, 14, 18, 0.76)';
    ctx.fillRect(0, sy, size, seamW);
    bCtx.fillStyle = '#202020';
    bCtx.fillRect(0, sy, size, seamW * 1.4);
    for (let rx = Math.round(rivetStep * 0.5); rx < size; rx += rivetStep) {
      drawAerospaceRivet(ctx, bCtx, rx, sy - size * 0.010, rivetR);
      drawAerospaceRivet(ctx, bCtx, rx, sy + size * 0.012, rivetR);
    }
  });

  for (let c = 0; c < cols; c += 1) {
    const sx = Math.round(c * colW);
    ctx.fillStyle = 'rgba(10, 14, 18, 0.56)';
    ctx.fillRect(sx, 0, seamW * 0.85, size);
    bCtx.fillStyle = '#282828';
    bCtx.fillRect(sx, 0, seamW * 1.2, size);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, bumpMap };
}

/**
 * Dense vertical fluted interstage stringer texture (iconic Saturn V black-and-silver
 * corrugated rings between stages so crisp directional rim light catches every rib).
 */
function createCorrugatedStringerMaps(size = 512) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  const flutes = 72;
  const step = size / flutes;
  for (let i = 0; i < flutes; i += 1) {
    const x = i * step;
    const isBand = i % 2 === 0;
    ctx.fillStyle = isBand ? '#9aa4b2' : '#181c23';
    ctx.fillRect(x, 0, step * 0.56, size);
    ctx.fillStyle = '#12151b';
    ctx.fillRect(x + step * 0.56, 0, step * 0.44, size);

    bCtx.fillStyle = '#d4d4d4';
    bCtx.fillRect(x, 0, step * 0.50, size);
    bCtx.fillStyle = '#262626';
    bCtx.fillRect(x + step * 0.50, 0, step * 0.50, size);
  }

  // Thin machined retaining bands top & bottom
  ctx.fillStyle = '#687280';
  ctx.fillRect(0, 0, size, size * 0.08);
  ctx.fillRect(0, size * 0.92, size, size * 0.08);
  bCtx.fillStyle = '#b8b8b8';
  bCtx.fillRect(0, 0, size, size * 0.08);
  bCtx.fillRect(0, size * 0.92, size, size * 0.08);

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Restrained muted antique-gold crinkled Kapton foil strictly for the LM cutaway bay
 * inside Stage 4 (echoing the Mk-I Arc Reactor's muted bronze coils — zero garish yellow).
 */
function createKaptonGoldFoilMaps(size = 256) {
  const rng = makeRng(2604);
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  ctx.fillStyle = '#a48244';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const s = 6 + rng() * 20;
    const a = rng() * Math.PI * 2;
    const bright = rng() > 0.45;
    ctx.fillStyle = bright ? 'rgba(222,190,118,0.28)' : 'rgba(66,48,22,0.34)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
    ctx.lineTo(x + Math.cos(a + 1.1) * s * 0.72, y + Math.sin(a + 1.1) * s * 0.72);
    ctx.closePath();
    ctx.fill();

    bCtx.fillStyle = bright ? '#d8d8d8' : '#2c2c2c';
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
    bCtx.lineTo(x + Math.cos(a + 1.1) * s * 0.72, y + Math.sin(a + 1.1) * s * 0.72);
    bCtx.closePath();
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function createSmokePuffTexture(size = 256) {
  const rng = makeRng(9123);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const half = size * 0.5;
  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < 14; i += 1) {
    const a = rng() * Math.PI * 2;
    const dist = rng() * size * 0.16;
    const lx = half + Math.cos(a) * dist;
    const ly = half + Math.sin(a) * dist;
    const lr = size * (0.20 + rng() * 0.18);
    const g = ctx.createRadialGradient(lx, ly, lr * 0.08, lx, ly, lr);
    g.addColorStop(0.0, 'rgba(220, 228, 240, 0.24)');
    g.addColorStop(0.45, 'rgba(182, 196, 216, 0.12)');
    g.addColorStop(1.0, 'rgba(140, 156, 178, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Exact endpoint-to-endpoint cylindrical or box strut helper — eliminates Euler-order
 * bugs on conical SLA ribs, petal seams, LM landing legs & Launch Escape Tower lattice.
 */
function makeStrut(pA, pB, radiusTop, radiusBot, mat, segs = 8) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = dir.length();
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBot, len, segs),
    mat
  );
  mesh.position.copy(pA).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

/**
 * Helper building a recessed dark aerospace stage bulkhead (prevents bright white flat
 * cylinder caps when stages separate during the exploded view).
 */
function buildStageBulkhead(outerR, y, segs, rMats) {
  const g = new THREE.Group();
  g.position.y = y;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(outerR * 0.96, outerR * 0.96, 0.05, segs), rMats.carbonBlack);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(outerR * 0.72, segs, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
    rMats.darkMetal
  );
  dome.scale.set(1, 0.34, 1);
  dome.position.y = 0.01;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(outerR * 0.98, 0.026, 8, segs), rMats.darkMetal);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.02;
  g.add(deck, dome, rim);
  return g;
}

/**
 * Helper building a regenerative-cooled rocket engine bell (F-1 / J-2 / SPS profiles)
 * with machined manifold bands, dark graphite inner liner & chrome exit lip.
 */
function buildEngineBell(outerR, throatR, height, segs, bellMat, collarMat, rimMat, manifoldCount = 2) {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(throatR * 0.85, 0.0),
    new THREE.Vector2(throatR * 1.18, -height * 0.14),
    new THREE.Vector2(throatR * 0.96, -height * 0.24),
    new THREE.Vector2(throatR + (outerR - throatR) * 0.42, -height * 0.50),
    new THREE.Vector2(throatR + (outerR - throatR) * 0.80, -height * 0.78),
    new THREE.Vector2(outerR, -height),
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, segs), bellMat));
  // Darkened inner nozzle cone so the bell reads hollow from below
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(throatR * 0.82, outerR * 0.94, height * 0.92, segs, 1, true),
    collarMat
  );
  inner.position.y = -height * 0.52;
  g.add(inner);

  for (let m = 0; m < manifoldCount; m += 1) {
    const f = 0.34 + m * 0.32;
    const mr = throatR + (outerR - throatR) * (f * 0.92);
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(mr, Math.max(0.012, outerR * 0.068), 8, segs),
      collarMat
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = -height * f;
    g.add(band);
  }

  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(outerR, Math.max(0.014, outerR * 0.062), 8, segs),
    rimMat
  );
  lip.rotation.x = Math.PI / 2;
  lip.position.y = -height;
  g.add(lip);
  return g;
}

/**
 * Exploded 5-Stage Saturn V PBR Metallic Rocket Assembly sized cleanly around
 * the real circular Mk-I Arc Reactor head (r = 1.24).
 * ZERO USA/NASA/flag decals — monochrome TECHNOVATION & TV-26 stencils only.
 */
function buildModularRocketStages(rMats, lowEnd) {
  const segs = lowEnd ? 28 : 48;

  // ── STAGE 4 & 5: noseGroup (contains LM Adapter cutaway + separable CM/SM & LET) ──
  const noseGroup = new THREE.Group();

  // Stage 4 — Conical Spacecraft-LM Adapter Shroud (base y = +1.18 -> top y = +2.26)
  const lmAdapterSub = new THREE.Group();
  noseGroup.add(lmAdapterSub);

  const slaBotRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.24, 0.044, 10, segs),
    rMats.carbonBlack
  );
  slaBotRing.rotation.x = Math.PI / 2;
  slaBotRing.position.y = 1.18;
  lmAdapterSub.add(slaBotRing);

  const slaTopRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.032, 10, segs),
    rMats.darkMetal
  );
  slaTopRing.rotation.x = Math.PI / 2;
  slaTopRing.position.y = 2.26;
  lmAdapterSub.add(slaTopRing);

  // Tapered SLA conical petals with engineered rear (-Z) cutaway bay revealing the LM gold foil!
  // Open bay centered around theta = PI (-Z) spanning ~0.46*PI radians so front (+Z) stays solid
  const slaGeoOuter = new THREE.CylinderGeometry(0.56, 1.24, 1.08, segs, 1, true, Math.PI * 1.23, Math.PI * 1.54);
  const slaOuter = new THREE.Mesh(slaGeoOuter, rMats.stainlessDouble);
  slaOuter.position.y = 1.72;
  lmAdapterSub.add(slaOuter);

  // Vertical beveled titanium frame ribs bounding the cutaway window (exact cone slope!)
  [Math.PI * 0.77, Math.PI * 1.23].forEach((ang) => {
    const pBot = new THREE.Vector3(Math.sin(ang) * 1.235, 1.18, Math.cos(ang) * 1.235);
    const pTop = new THREE.Vector3(Math.sin(ang) * 0.562, 2.26, Math.cos(ang) * 0.562);
    lmAdapterSub.add(makeStrut(pBot, pTop, 0.028, 0.036, rMats.darkMetal, 6));
  });

  // Thin metallic petal seam lines flush along the conical shroud
  [Math.PI * 0.25, Math.PI * 1.75, 0].forEach((ang) => {
    const pBot = new THREE.Vector3(Math.sin(ang) * 1.244, 1.18, Math.cos(ang) * 1.244);
    const pTop = new THREE.Vector3(Math.sin(ang) * 0.564, 2.26, Math.cos(ang) * 0.564);
    lmAdapterSub.add(makeStrut(pBot, pTop, 0.011, 0.013, rMats.chrome, 6));
  });

  // Interior Lunar Module assembly wrapped in muted antique-gold Kapton foil
  const lmCore = new THREE.Group();
  lmCore.position.set(0, 1.48, -0.06);
  const lmDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.50, 0.10, 8), rMats.darkMetal);
  lmDeck.position.y = -0.24;
  const lmDescent = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.36, 8), rMats.goldFoil);
  lmDescent.position.y = -0.02;
  const lmAscent = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.28, 6), rMats.titanium);
  lmAscent.position.y = 0.26;
  const lmTankL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), rMats.goldFoil);
  lmTankL.position.set(-0.34, 0.12, -0.18);
  const lmTankR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), rMats.goldFoil);
  lmTankR.position.set(0.34, 0.12, -0.18);
  lmCore.add(lmDeck, lmDescent, lmAscent, lmTankL, lmTankR);
  // 4 diagonal titanium LM landing struts (exact endpoint-to-endpoint!)
  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2) + Math.PI / 4;
    const pTop = new THREE.Vector3(Math.sin(ang) * 0.30, 0.18, Math.cos(ang) * 0.30);
    const pBot = new THREE.Vector3(Math.sin(ang) * 0.56, -0.26, Math.cos(ang) * 0.56);
    lmCore.add(makeStrut(pBot, pTop, 0.018, 0.022, rMats.chrome, 8));
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.026, 8), rMats.goldFoil);
    foot.position.set(Math.sin(ang) * 0.56, -0.27, Math.cos(ang) * 0.56);
    lmCore.add(foot);
  }
  lmAdapterSub.add(lmCore);

  // Stage 5 — Apollo-inspired Service Module, Command Module & Launch Escape Tower
  const cmLesSub = new THREE.Group();
  noseGroup.add(cmLesSub);

  // SPS blackened titanium engine bell extending below Service Module
  const spsBell = buildEngineBell(0.22, 0.09, 0.30, lowEnd ? 18 : 28, rMats.titaniumHeat, rMats.carbonBlack, rMats.chrome, 1);
  spsBell.position.y = 2.26;
  cmLesSub.add(spsBell);

  // Service Module cylinder
  const smBody = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.56, 0.70, segs), rMats.stainless);
  smBody.position.y = 2.61;
  cmLesSub.add(smBody);

  // Recessed dark radiator panels & machined trim collars on Service Module
  [-0.08, 0.24].forEach((dy) => {
    const rBand = new THREE.Mesh(new THREE.TorusGeometry(0.562, 0.018, 8, segs), rMats.chrome);
    rBand.rotation.x = Math.PI / 2;
    rBand.position.y = 2.61 + dy;
    cmLesSub.add(rBand);
  });
  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2) + Math.PI / 4;
    const radPanel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.028), rMats.carbonBlack);
    radPanel.position.set(Math.sin(ang) * 0.552, 2.58, Math.cos(ang) * 0.552);
    radPanel.rotation.y = ang;
    cmLesSub.add(radPanel);
    const rcsPod = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), rMats.darkMetal);
    rcsPod.position.set(Math.sin(ang) * 0.575, 2.82, Math.cos(ang) * 0.575);
    rcsPod.rotation.y = ang;
    cmLesSub.add(rcsPod);
  }

  // Conical Command Module capsule
  const cmCone = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.55, 0.46, segs), rMats.titanium);
  cmCone.position.y = 3.19;
  cmLesSub.add(cmCone);
  const cmRing = new THREE.Mesh(new THREE.TorusGeometry(0.555, 0.022, 8, segs), rMats.chrome);
  cmRing.rotation.x = Math.PI / 2;
  cmRing.position.y = 2.96;
  cmLesSub.add(cmRing);
  const cmDock = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.10, 20), rMats.darkMetal);
  cmDock.position.y = 3.45;
  cmLesSub.add(cmDock);

  // Launch Escape Tower (4-leg titanium lattice cage + abort motor + Q-ball spike)
  const letBaseRing = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.015, 8, 24), rMats.chrome);
  letBaseRing.rotation.x = Math.PI / 2;
  letBaseRing.position.y = 3.44;
  const letMidRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.012, 8, 24), rMats.darkMetal);
  letMidRing.rotation.x = Math.PI / 2;
  letMidRing.position.y = 3.60;
  const letTopRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 8, 24), rMats.chrome);
  letTopRing.rotation.x = Math.PI / 2;
  letTopRing.position.y = 3.74;
  cmLesSub.add(letBaseRing, letMidRing, letTopRing);

  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2) + Math.PI / 4;
    const pBot = new THREE.Vector3(Math.sin(ang) * 0.165, 3.44, Math.cos(ang) * 0.165);
    const pTop = new THREE.Vector3(Math.sin(ang) * 0.095, 3.74, Math.cos(ang) * 0.095);
    cmLesSub.add(makeStrut(pBot, pTop, 0.011, 0.014, rMats.chrome, 8));
  }
  const abortMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.092, 0.32, 20), rMats.stainless);
  abortMotor.position.y = 3.90;
  const abortCone = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.082, 0.14, 20), rMats.darkMetal);
  abortCone.position.y = 4.13;
  const qBallSpike = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.022, 0.22, 12), rMats.chrome);
  qBallSpike.position.y = 4.28;
  cmLesSub.add(abortMotor, abortCone, qBallSpike);

  // ── STAGE 3 (Core): S-IVB Third Stage Reactor-Core Collar ──
  // Wraps the back (-Z) & flanks tightly as a solid Saturn V stage cylinder,
  // leaving a precision circular bezel opening on +Z for the glowing Mk-I head!
  const collarGroup = new THREE.Group();
  const s4Shell = new THREE.Mesh(
    new THREE.CylinderGeometry(1.26, 1.26, 2.38, segs, 1, true, Math.PI * 0.30, Math.PI * 1.40),
    rMats.rollS2Double
  );
  s4Shell.position.y = -0.03;
  collarGroup.add(s4Shell);

  // Corrugated top interstage band hugging the Mk-I rim
  const s4Corrugated = new THREE.Mesh(
    new THREE.CylinderGeometry(1.268, 1.268, 0.34, segs, 1, true, Math.PI * 0.30, Math.PI * 1.40),
    rMats.corrugatedDouble
  );
  s4Corrugated.position.y = 0.99;
  collarGroup.add(s4Corrugated);

  // Top & bottom satin-black flanged collar rings
  const s4TopBand = new THREE.Mesh(new THREE.TorusGeometry(1.255, 0.052, 10, segs), rMats.carbonBlack);
  s4TopBand.rotation.x = Math.PI / 2;
  s4TopBand.position.y = 1.16;
  const s4BotBand = new THREE.Mesh(new THREE.TorusGeometry(1.255, 0.056, 10, segs), rMats.carbonBlack);
  s4BotBand.rotation.x = Math.PI / 2;
  s4BotBand.position.y = -1.22;
  collarGroup.add(s4TopBand, s4BotBand);

  // Clean machined vertical edge trim ribs along S-IVB front opening (no floating crescent ring!)
  [Math.PI * 0.30, Math.PI * 1.70].forEach((ang) => {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.044, 2.38, 0.068), rMats.darkMetal);
    trim.position.set(Math.sin(ang) * 1.258, -0.03, Math.cos(ang) * 1.258);
    trim.rotation.y = ang;
    collarGroup.add(trim);
  });

  // Rear auxiliary propulsion / cable tunnel raceways flanking the -Z spine
  [Math.PI * 0.80, Math.PI * 1.20].forEach((ang) => {
    const tunnel = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.02, 0.14), rMats.darkMetal);
    tunnel.position.set(Math.sin(ang) * 1.265, -0.02, Math.cos(ang) * 1.265);
    tunnel.rotation.y = ang;
    collarGroup.add(tunnel);
    const aps = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.16), rMats.carbonBlack);
    aps.position.set(Math.sin(ang) * 1.285, -0.92, Math.cos(ang) * 1.285);
    aps.rotation.y = ang;
    collarGroup.add(aps);
  });

  // Single gimbaled S-IVB J-2 engine bell underneath core (exposed cleanly when S-II drops!)
  const s4Bell = buildEngineBell(0.32, 0.12, 0.42, lowEnd ? 18 : 30, rMats.titaniumHeat, rMats.darkMetal, rMats.chrome, 2);
  s4Bell.position.y = -1.24;
  collarGroup.add(s4Bell);

  // ── STAGE 2: S-II Second Stage (separable from S-IC & S-IVB!) ──
  const s2Group = new THREE.Group();
  // Upper corrugated ring locking flush against S-IVB (-1.24) — openEnded so no bright white cap!
  const s2UpperCorr = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.24, 0.24, segs, 1, true), rMats.corrugated);
  s2UpperCorr.position.y = -1.36;
  const s2Barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.23, 1.23, 1.18, segs, 1, true), rMats.rollS2);
  s2Barrel.position.y = -2.07;
  const s2Skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.235, 1.24, 0.20, segs, 1, true), rMats.carbonBlack);
  s2Skirt.position.y = -2.76;
  s2Group.add(
    s2UpperCorr,
    s2Barrel,
    s2Skirt,
    buildStageBulkhead(1.23, -1.26, segs, rMats),
    buildStageBulkhead(1.22, -2.86, segs, rMats)
  );

  [-1.25, -1.48, -2.66, -2.86].forEach((ry) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.242, 0.024, 8, segs), rMats.chrome);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    s2Group.add(ring);
  });

  // Rear cable raceway tunnel on S-II
  const s2Tunnel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.56, 0.14), rMats.darkMetal);
  s2Tunnel.position.set(0, -2.05, -1.235);
  s2Group.add(s2Tunnel);

  // 5 J-2 vacuum engine bells underneath S-II (revealed dramatically during stage separation!)
  const s2CenterBell = buildEngineBell(0.24, 0.10, 0.42, lowEnd ? 14 : 22, rMats.titaniumHeat, rMats.darkMetal, rMats.chrome, 1);
  s2CenterBell.position.y = -2.86;
  s2Group.add(s2CenterBell);
  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2) + Math.PI / 4;
    const j2 = buildEngineBell(0.22, 0.09, 0.40, lowEnd ? 12 : 20, rMats.titaniumHeat, rMats.darkMetal, rMats.chrome, 1);
    j2.position.set(Math.sin(ang) * 0.64, -2.86, Math.cos(ang) * 0.64);
    s2Group.add(j2);
  }

  // ── STAGE 1: S-IC First Stage Booster (alternating black/silver roll pattern + fairings) ──
  const s1Group = new THREE.Group();
  const s1Barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.24, 2.24, segs, 1, true), rMats.rollS1);
  s1Barrel.position.y = -4.30;
  const s1Corr = new THREE.Mesh(new THREE.CylinderGeometry(1.246, 1.246, 0.32, segs, 1, true), rMats.corrugated);
  s1Corr.position.y = -3.02;
  const s1ThrustRing = new THREE.Mesh(new THREE.TorusGeometry(1.252, 0.044, 10, segs), rMats.darkMetal);
  s1ThrustRing.rotation.x = Math.PI / 2;
  s1ThrustRing.position.y = -5.42;
  const s1TopRing = new THREE.Mesh(new THREE.TorusGeometry(1.250, 0.028, 8, segs), rMats.chrome);
  s1TopRing.rotation.x = Math.PI / 2;
  s1TopRing.position.y = -2.86;
  const s1MidRing = new THREE.Mesh(new THREE.TorusGeometry(1.252, 0.022, 8, segs), rMats.chrome);
  s1MidRing.rotation.x = Math.PI / 2;
  s1MidRing.position.y = -3.18;
  s1Group.add(
    s1Corr,
    s1Barrel,
    s1ThrustRing,
    s1TopRing,
    s1MidRing,
    buildStageBulkhead(1.23, -2.88, segs, rMats)
  );

  // Dark metallic heatshield bulkhead plate closing base of S-IC above the 5 F-1 bells
  const heatShield = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.18, 0.08, segs), rMats.carbonBlack);
  heatShield.position.y = -5.42;
  s1Group.add(heatShield);

  // 4 sculpted conical F-1 engine fairing blisters around the lower S-IC skirt
  const fairingPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.18, -0.22),
    new THREE.Vector2(0.32, -0.62),
    new THREE.Vector2(0.38, -1.08),
  ];
  const fairingGeo = new THREE.LatheGeometry(fairingPts, 16, 0, Math.PI * 1.15);
  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2) + Math.PI / 4;
    const blister = new THREE.Mesh(fairingGeo, rMats.carbonBlack);
    blister.position.set(Math.sin(ang) * 1.06, -4.34, Math.cos(ang) * 1.06);
    blister.rotation.y = ang - Math.PI * 0.56;
    s1Group.add(blister);
  }

  // Vertical LOX/fuel feedline tunnels along the exterior flanks
  [0, Math.PI].forEach((ang) => {
    const tunnel = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.28, 0.14), rMats.darkMetal);
    tunnel.position.set(Math.sin(ang) * 1.245, -4.22, Math.cos(ang) * 1.245);
    tunnel.rotation.y = ang;
    s1Group.add(tunnel);
  });

  // 4 swept beveled titanium Saturn V stabilizer fins + tucked folding landing legs
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0.54);
  finShape.lineTo(0.88, -0.14);
  finShape.lineTo(0.82, -0.44);
  finShape.lineTo(0, -0.22);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.072,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 1,
  });
  finGeo.translate(0, 0, -0.036);

  const finAssemblies = [];
  const legPivots = [];
  for (let i = 0; i < 4; i += 1) {
    const angle = i * (Math.PI / 2) + Math.PI / 4;
    const fWrap = new THREE.Group();
    fWrap.rotation.y = angle;
    const fInner = new THREE.Group();
    fInner.position.set(1.20, -4.96, 0);
    fInner.add(new THREE.Mesh(finGeo, rMats.titanium));
    const finEdge = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.028, 0.088), rMats.chrome);
    finEdge.position.set(0.42, 0.20, 0);
    finEdge.rotation.z = -0.66;
    fInner.add(finEdge);

    const legPivot = new THREE.Group();
    legPivot.position.set(1.22, -5.24, 0);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.44, 0.095), rMats.darkMetal);
    strut.position.set(0.04, 0.58, 0);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.06, 10), rMats.chrome);
    pad.position.set(0.06, -0.10, 0);
    legPivot.add(strut, pad);
    legPivots.push(legPivot);
    fWrap.add(fInner, legPivot);
    finAssemblies.push({ wrap: fWrap, inner: fInner });
  }

  // ── 5 MASSIVE REGENERATIVE-COOLED F-1 ENGINE BELLS (1 center + 4 outer splayed 4°) ──
  const engineGroup = new THREE.Group();
  const centerF1 = buildEngineBell(0.35, 0.15, 0.94, lowEnd ? 20 : 32, rMats.titaniumHeat, rMats.carbonBlack, rMats.chrome, 3);
  centerF1.position.y = -5.42;
  engineGroup.add(centerF1);

  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2) + Math.PI / 4;
    const outerF1 = buildEngineBell(0.31, 0.135, 0.88, lowEnd ? 18 : 28, rMats.titaniumHeat, rMats.carbonBlack, rMats.chrome, 2);
    outerF1.position.set(Math.sin(ang) * 0.72, -5.42, Math.cos(ang) * 0.72);
    outerF1.rotation.z = -Math.sin(ang) * 0.06;
    outerF1.rotation.x = Math.cos(ang) * 0.06;
    engineGroup.add(outerF1);
  }

  const plumeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    toneMapped: false,
    uniforms: { uPower: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uPower;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        if (uPower < 0.01) discard;
        float edge = pow(abs(dot(normalize(vNormal), normalize(vView))), 1.15);
        float y = 1.0 - vUv.y;
        float core = exp(-y * 1.80);
        float flicker = 0.88 + 0.12 * sin(uTime * 48.0 - y * 24.0);
        float diamonds = pow(max(0.0, sin(y * 19.0 - uTime * 34.0)), 4.5) * (1.0 - smoothstep(0.05, 0.82, y));
        float tailFade = 1.0 - smoothstep(0.48, 0.99, y);
        float a = (core * 1.05 + diamonds * 0.95) * edge * tailFade * uPower * flicker;
        if (a < 0.004) discard;
        vec3 col = mix(vec3(0.20, 0.68, 1.0), vec3(0.96, 0.99, 1.0), clamp(core * 1.2 + diamonds * 0.85, 0.0, 1.0));
        gl_FragColor = vec4(col * a * 2.5, clamp(a, 0.0, 1.0));
      }
    `,
  });
  const plumeCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.02, 4.4, lowEnd ? 18 : 32, 1, true),
    plumeMat
  );
  plumeCone.rotation.x = Math.PI;
  plumeCone.position.y = -8.42;
  engineGroup.add(plumeCone);

  return {
    noseGroup,
    lmAdapterSub,
    cmLesSub,
    collarGroup,
    s2Group,
    s1Group,
    finAssemblies,
    legPivots,
    engineGroup,
    plumeMat,
    plumeCone,
  };
}

function buildStarfield(lowEnd) {
  const count = lowEnd ? 560 : 1350;
  const rng = makeRng(4411);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const tints = new Float32Array(count * 3);

  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (rng() - 0.5) * 44;
    positions[i * 3 + 1] = (rng() - 0.5) * 34;
    positions[i * 3 + 2] = -7 - rng() * 38;
    seeds[i] = rng() * Math.PI * 2;
    sizes[i] = 0.9 + Math.pow(rng(), 2.6) * 2.8;
    const temp = rng();
    if (temp < 0.25) {
      tints[i * 3] = 0.72; tints[i * 3 + 1] = 0.86; tints[i * 3 + 2] = 1.0;
    } else if (temp > 0.82) {
      tints[i * 3] = 1.0; tints[i * 3 + 1] = 0.92; tints[i * 3 + 2] = 0.80;
    } else {
      tints[i * 3] = 0.94; tints[i * 3 + 1] = 0.96; tints[i * 3 + 2] = 1.0;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aTint', new THREE.BufferAttribute(tints, 3));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 0 },
      uTime: { value: 0 },
      uTravelY: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 1.75) },
    },
    vertexShader: `
      attribute float aSeed;
      attribute float aSize;
      attribute vec3 aTint;
      uniform float uOpacity;
      uniform float uTime;
      uniform float uTravelY;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying vec3 vColor;
      void main() {
        vec3 p = position;
        p.y = mod(p.y - uTravelY + 17.0, 34.0) - 17.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float twinkle = 0.72 + 0.28 * sin(uTime * 1.9 + aSeed * 12.0);
        vAlpha = uOpacity * twinkle * smoothstep(-45.0, -8.0, p.z);
        vColor = aTint;
        gl_PointSize = aSize * uPixelRatio * (42.0 / max(4.0, -mv.z));
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      varying vec3 vColor;
      void main() {
        vec2 c = gl_PointCoord * 2.0 - 1.0;
        float d = length(c);
        if (d > 1.0) discard;
        float glow = exp(-d * d * 3.6);
        gl_FragColor = vec4(vColor * glow * vAlpha * 1.45, glow * vAlpha);
      }
    `,
  });
  return { points: new THREE.Points(geo, mat), mat };
}

function buildSmokePool(smokeTex, lowEnd) {
  const count = lowEnd ? 24 : 46;
  const rng = makeRng(777);
  const group = new THREE.Group();
  const puffs = [];
  for (let i = 0; i < count; i += 1) {
    const mat = new THREE.SpriteMaterial({
      map: smokeTex,
      color: i % 3 === 0 ? 0x9cd0ff : 0xc8d4e4,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    group.add(sprite);
    puffs.push({
      sprite,
      mat,
      phase: rng(),
      side: i % 2 === 0 ? 1 : -1,
      spread: 0.4 + rng() * 1.25,
      lift: 0.08 + rng() * 0.42,
      baseScale: 0.8 + rng() * 1.5,
    });
  }
  return { group, puffs };
}

export function initArcRocketHero3D(container, { onReady, getORect } = {}) {
  if (!container || typeof window === 'undefined') return null;
  const lowEnd = isLowEndDevice();

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !lowEnd,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  const maxDpr = lowEnd ? 1.25 : 1.75;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.domElement.className = 'ar-canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // EXACT photoreal dark museum studio environment from mk1PedestalReactor3D.js!
  const envTarget = buildMuseumMetalEnvironment(renderer);
  scene.environment = envTarget.texture;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 140);
  camera.position.set(0, 0.56, 10.0);
  camera.lookAt(0, -0.04, 0);

  // EXACT textures & PBR materials from mk1PedestalReactor3D.js!
  const texSize = lowEnd ? 256 : 512;
  const linear = createLinearBrushedMaps(texSize);
  const knurlBump = createKnurlBump(256);
  const braidBump = createBraidedWireBump(256);
  const coreGlowTex = createGlowSpriteTexture(256, 0.92);
  const contactAOTex = createContactShadowTexture(256);
  const fallbackFace = createProceduralFallbackFace(256);
  const ssMaps = createAerospaceStainlessMaps(lowEnd ? 512 : 1024);
  const tiMaps = createTitaniumHeatMaps(lowEnd ? 256 : 512);
  const s1Maps = createSaturnS1Maps(lowEnd ? 512 : 1024);
  const s2Maps = createSaturnS2Maps(lowEnd ? 512 : 1024);
  const corrMaps = createCorrugatedStringerMaps(lowEnd ? 256 : 512);
  const goldMaps = createKaptonGoldFoilMaps(256);
  const smokeTex = createSmokePuffTexture(256);
  const mark1Plasma = createMark1PlasmaShaderMaterial(fallbackFace.glowTex);

  const textures = [
    linear.map,
    linear.bumpMap,
    knurlBump,
    braidBump,
    coreGlowTex,
    contactAOTex,
    fallbackFace.baseTex,
    fallbackFace.glowTex,
    fallbackFace.bumpTex,
    ssMaps.map,
    ssMaps.roughnessMap,
    ssMaps.bumpMap,
    tiMaps.map,
    tiMaps.bumpMap,
    s1Maps.map,
    s1Maps.roughnessMap,
    s1Maps.bumpMap,
    s2Maps.map,
    s2Maps.roughnessMap,
    s2Maps.bumpMap,
    corrMaps.map,
    corrMaps.bumpMap,
    goldMaps.map,
    goldMaps.bumpMap,
    smokeTex,
  ];

  const mats = {
    machinedSilver: new THREE.MeshStandardMaterial({
      color: 0x9aa4b2,
      map: linear.map,
      roughnessMap: linear.roughnessMap,
      bumpMap: linear.bumpMap,
      bumpScale: 0.024,
      metalness: 0.90,
      roughness: 0.33,
      envMapIntensity: 0.72,
    }),
    gunmetalDark: new THREE.MeshStandardMaterial({
      color: 0x5c6675,
      map: linear.map,
      roughnessMap: linear.roughnessMap,
      bumpMap: linear.bumpMap,
      bumpScale: 0.026,
      metalness: 0.86,
      roughness: 0.37,
      envMapIntensity: 0.62,
    }),
    chromeEdge: new THREE.MeshStandardMaterial({
      color: 0xcad3e0,
      metalness: 0.96,
      roughness: 0.20,
      envMapIntensity: 0.86,
    }),
    knurledSilver: new THREE.MeshStandardMaterial({
      color: 0x8d97a6,
      bumpMap: knurlBump,
      bumpScale: 0.088,
      metalness: 0.90,
      roughness: 0.34,
      envMapIntensity: 0.70,
    }),
    braidedCable: new THREE.MeshStandardMaterial({
      color: 0x2a2f38,
      bumpMap: braidBump,
      bumpScale: 0.068,
      metalness: 0.56,
      roughness: 0.50,
      envMapIntensity: 0.46,
    }),
    copperWire: new THREE.MeshStandardMaterial({
      color: 0xa4734d,
      bumpMap: braidBump,
      bumpScale: 0.028,
      metalness: 0.86,
      roughness: 0.30,
      envMapIntensity: 0.64,
    }),
    blueAccentWire: new THREE.MeshStandardMaterial({
      color: 0x2a5f96,
      metalness: 0.26,
      roughness: 0.46,
      envMapIntensity: 0.44,
    }),
    blueLedStrip: new THREE.MeshBasicMaterial({
      color: 0x4fb4ff,
      toneMapped: false,
    }),
    matteRubber: new THREE.MeshStandardMaterial({
      color: 0x101216,
      metalness: 0.06,
      roughness: 0.84,
      envMapIntensity: 0.20,
    }),
    mark1Base: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: fallbackFace.baseTex,
      bumpMap: fallbackFace.bumpTex,
      bumpScale: 0.032,
      metalness: 0.82,
      roughness: 0.36,
      envMapIntensity: 0.62,
    }),
    copperCoil3D: new THREE.MeshStandardMaterial({
      color: 0x9b6e52,
      metalness: 0.84,
      roughness: 0.34,
      bumpScale: 0.045,
      envMapIntensity: 0.58,
    }),
    sapphireLens: new THREE.MeshStandardMaterial({
      color: 0xcfe8ff,
      metalness: 0.12,
      roughness: 0.08,
      transparent: true,
      opacity: 0.10,
      depthWrite: false,
      envMapIntensity: 1.18,
    }),
    mark1Plasma,
    contactAO: new THREE.MeshBasicMaterial({
      map: contactAOTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
    }),
    coreGlowTex,
  };

  // Dedicated transparent PBR materials strictly for detachable 5-stage Saturn V parts
  const rMats = {
    stainless: new THREE.MeshStandardMaterial({
      color: 0xaab4c2,
      map: ssMaps.map,
      roughnessMap: ssMaps.roughnessMap,
      bumpMap: ssMaps.bumpMap,
      bumpScale: 0.036,
      metalness: 0.88,
      roughness: 0.30,
      envMapIntensity: 0.98,
      transparent: true,
      opacity: 0,
    }),
    stainlessDouble: new THREE.MeshStandardMaterial({
      color: 0xaab4c2,
      map: ssMaps.map,
      roughnessMap: ssMaps.roughnessMap,
      bumpMap: ssMaps.bumpMap,
      bumpScale: 0.036,
      metalness: 0.88,
      roughness: 0.30,
      envMapIntensity: 0.98,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    }),
    rollS1: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: s1Maps.map,
      roughnessMap: s1Maps.roughnessMap,
      bumpMap: s1Maps.bumpMap,
      bumpScale: 0.042,
      metalness: 0.86,
      roughness: 0.32,
      envMapIntensity: 1.04,
      transparent: true,
      opacity: 0,
    }),
    rollS2: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: s2Maps.map,
      roughnessMap: s2Maps.roughnessMap,
      bumpMap: s2Maps.bumpMap,
      bumpScale: 0.038,
      metalness: 0.88,
      roughness: 0.30,
      envMapIntensity: 1.04,
      transparent: true,
      opacity: 0,
    }),
    rollS2Double: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: s2Maps.map,
      roughnessMap: s2Maps.roughnessMap,
      bumpMap: s2Maps.bumpMap,
      bumpScale: 0.038,
      metalness: 0.88,
      roughness: 0.30,
      envMapIntensity: 1.04,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    }),
    corrugated: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: corrMaps.map,
      bumpMap: corrMaps.bumpMap,
      bumpScale: 0.068,
      metalness: 0.86,
      roughness: 0.32,
      envMapIntensity: 1.08,
      transparent: true,
      opacity: 0,
    }),
    corrugatedDouble: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: corrMaps.map,
      bumpMap: corrMaps.bumpMap,
      bumpScale: 0.068,
      metalness: 0.86,
      roughness: 0.32,
      envMapIntensity: 1.08,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    }),
    carbonBlack: new THREE.MeshStandardMaterial({
      color: 0x1c2129,
      bumpMap: linear.bumpMap,
      bumpScale: 0.022,
      metalness: 0.56,
      roughness: 0.44,
      envMapIntensity: 0.72,
      transparent: true,
      opacity: 0,
    }),
    goldFoil: new THREE.MeshStandardMaterial({
      color: 0xc29c54,
      map: goldMaps.map,
      bumpMap: goldMaps.bumpMap,
      bumpScale: 0.062,
      metalness: 0.90,
      roughness: 0.30,
      envMapIntensity: 1.15,
      transparent: true,
      opacity: 0,
    }),
    titanium: new THREE.MeshStandardMaterial({
      color: 0x9aa3b0,
      map: tiMaps.map,
      bumpMap: tiMaps.bumpMap,
      bumpScale: 0.036,
      metalness: 0.88,
      roughness: 0.34,
      envMapIntensity: 0.96,
      transparent: true,
      opacity: 0,
    }),
    titaniumHeat: new THREE.MeshStandardMaterial({
      color: 0x6f747e,
      map: tiMaps.map,
      bumpMap: tiMaps.bumpMap,
      bumpScale: 0.056,
      metalness: 0.90,
      roughness: 0.30,
      envMapIntensity: 1.12,
      transparent: true,
      opacity: 0,
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x454e5a,
      bumpMap: linear.bumpMap,
      bumpScale: 0.024,
      metalness: 0.84,
      roughness: 0.38,
      envMapIntensity: 0.76,
      transparent: true,
      opacity: 0,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xd8e0ec,
      metalness: 0.96,
      roughness: 0.18,
      envMapIntensity: 1.14,
      transparent: true,
      opacity: 0,
    }),
  };

  // EXACT museum chiaroscuro + cool readable metal lighting rig from mk1PedestalReactor3D.js!
  const ambient = new THREE.AmbientLight(0x202736, 0.56);
  scene.add(ambient);

  const overheadKey = new THREE.DirectionalLight(0xeef4ff, 0.88);
  overheadKey.position.set(-1.6, 6.6, 3.6);
  scene.add(overheadKey);

  const sideFill = new THREE.DirectionalLight(0xcbd9ec, 0.72);
  sideFill.position.set(5.4, 2.0, 4.4);
  scene.add(sideFill);

  const sideFillLeft = new THREE.DirectionalLight(0xb2c8e6, 0.68);
  sideFillLeft.position.set(-5.6, 2.2, 3.8);
  scene.add(sideFillLeft);

  const lowFill = new THREE.DirectionalLight(0x9fb0c8, 0.54);
  lowFill.position.set(-1.8, -3.4, 5.6);
  scene.add(lowFill);

  const backRimTop = new THREE.DirectionalLight(0xf6f9ff, 0);
  backRimTop.position.set(0.2, 2.8, -5.2);
  scene.add(backRimTop);

  const backRimLow = new THREE.PointLight(0xe4efff, 0, 14, 1.45);
  backRimLow.position.set(0, 0.35, -3.4);
  scene.add(backRimLow);

  // Rocket-only grazing studio rim lights (strictly 0 at Beat 0 & after landing so pedestal stays untouched!)
  const rocketRimRight = new THREE.DirectionalLight(0xeaf2ff, 0);
  rocketRimRight.position.set(7.2, 3.8, 3.2);
  scene.add(rocketRimRight);

  const rocketRimLeft = new THREE.DirectionalLight(0x9dc6f4, 0);
  rocketRimLeft.position.set(-7.2, -1.8, 3.8);
  scene.add(rocketRimLeft);

  const horizonMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uOpacity: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float arc = length(vec2(p.x * 0.72, p.y + 1.45));
        float band = exp(-pow((arc - 1.32) * 14.0, 2.0));
        float fade = 1.0 - smoothstep(0.65, 1.0, abs(p.x));
        float a = band * fade * uOpacity * 0.44;
        if (a < 0.002) discard;
        vec3 col = mix(vec3(0.08, 0.28, 0.62), vec3(0.55, 0.80, 1.0), band);
        gl_FragColor = vec4(col * a, a);
      }
    `,
  });
  const horizonPlane = new THREE.Mesh(new THREE.PlaneGeometry(38, 16), horizonMat);
  horizonPlane.position.set(0, -2.8, -16);
  scene.add(horizonPlane);

  const starfield = buildStarfield(lowEnd);
  scene.add(starfield.points);

  // EXACT crisp tight 3D white ring light behind the reactor & pedestal!
  const studioRing = buildStudioRing3D(lowEnd);
  studioRing.ringGroup.position.set(0, 0.14, -1.70);
  scene.add(studioRing.ringGroup);

  // Stand root holding the exact photoreal C-yoke pedestal frame + underGlowLight
  const standRoot = new THREE.Group();
  standRoot.position.set(0, -0.10, 0);
  standRoot.rotation.set(0.03, -0.08, 0);
  scene.add(standRoot);

  const underGlowLight = new THREE.PointLight(0x3ba8ff, 0, 7.6, 1.7);
  underGlowLight.position.set(0, -0.02, 0.52);
  standRoot.add(underGlowLight);

  const frameGroup = buildPedestalFrame(mats, lowEnd);
  standRoot.add(frameGroup);

  // Rocket vehicle carrying the EXACT photoreal Mark I Arc Reactor head!
  const rocketVehicle = new THREE.Group();
  scene.add(rocketVehicle);

  const headPivot = new THREE.Group();
  rocketVehicle.add(headPivot);

  const {
    head,
    plasmaMat,
    coreGlowSprite,
    faceLight,
  } = buildMark1PhotorealHead(mats, lowEnd);
  headPivot.add(head);

  // Subtle machined rear turbine exhaust collar underneath head so turning 180° back looks engineered
  const rearCap = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.048, 10, lowEnd ? 24 : 40),
    mats.chromeEdge
  );
  rearCap.rotation.x = Math.PI / 2;
  rearCap.position.y = -0.58;
  head.add(rearCap);

  const rearGlowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.44, lowEnd ? 24 : 40),
    new THREE.MeshBasicMaterial({
      color: 0x5cc4ff,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthWrite: false,
    })
  );
  rearGlowRing.rotation.x = Math.PI / 2;
  rearGlowRing.position.y = -0.60;
  head.add(rearGlowRing);

  const stages = buildModularRocketStages(rMats, lowEnd);
  rocketVehicle.add(
    stages.noseGroup,
    stages.collarGroup,
    stages.s2Group,
    stages.s1Group,
    stages.engineGroup
  );
  stages.finAssemblies.forEach((f) => rocketVehicle.add(f.wrap));

  const smokePool = buildSmokePool(smokeTex, lowEnd);
  scene.add(smokePool.group);

  let width = 1;
  let height = 1;
  let currentDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  let hostLeft = 0;
  let hostTop = 0;
  let isActive = true;
  let isTabVisible = document.visibilityState !== 'hidden';
  let disposed = false;
  let rafId = 0;
  let resizeRaf = 0;
  let targetScrollP = 0;
  let curScrollP = 0;
  let targetPx = 0;
  let targetPy = 0;
  let curPx = 0;
  let curPy = 0;
  let simTime = 0;
  let lastFrameTs = performance.now();
  let lastIdleBreathRenderTs = 0;
  let needsRender = true;
  let powerDirty = true;
  let breathOnlyDirty = false;
  let hasTimeAnim = false;
  let lastBodyAlpha = -1;

  const oTarget = { cx: 0, cy: 0, size: 64, valid: false };
  const ndcVec = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();
  const tmpWorldO = new THREE.Vector3();
  const tmpWorldOEdge = new THREE.Vector3();
  const tmpMetricsVec = new THREE.Vector3();

  const projectScreenToWorld = (px, py, zPlane, out) => {
    ndcVec.set((px / Math.max(1, width)) * 2 - 1, -(py / Math.max(1, height)) * 2 + 1, 0.5);
    ndcVec.unproject(camera);
    tmpDir.copy(ndcVec).sub(camera.position).normalize();
    const dist = (zPlane - camera.position.z) / (Math.abs(tmpDir.z) < 0.0001 ? -0.0001 : tmpDir.z);
    return out.copy(camera.position).addScaledVector(tmpDir, dist);
  };

  const powerState = {
    slotLevels: new Array(COIL_COUNT).fill(0),
    coreP: 0,
    statorP: 0,
    ringRimP: 0,
    breath: 0,
  };

  const updateHostRect = (rect) => {
    if (!rect || rect.width <= 0 || rect.height <= 0) return false;
    hostLeft = rect.left;
    hostTop = rect.top;
    return true;
  };

  const syncORectFromGetter = () => {
    if (typeof getORect !== 'function') return false;
    const liveRect = getORect();
    if (!liveRect || liveRect.width <= 0 || liveRect.height <= 0 || width <= 0) return false;
    const cx = liveRect.left - hostLeft + liveRect.width * 0.5;
    const cy = liveRect.top - hostTop + liveRect.height * 0.5;
    const size = Math.min(liveRect.width, liveRect.height);
    if (
      oTarget.valid &&
      Math.abs(cx - oTarget.cx) < 0.25 &&
      Math.abs(cy - oTarget.cy) < 0.25 &&
      Math.abs(size - oTarget.size) < 0.25
    ) {
      return false;
    }
    oTarget.cx = cx;
    oTarget.cy = cy;
    oTarget.size = size;
    oTarget.valid = true;
    return true;
  };

  const resize = () => {
    const rect = container.getBoundingClientRect();
    updateHostRect(rect);
    const nextW = Math.max(1, Math.round(rect.width));
    const nextH = Math.max(1, Math.round(rect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    if (nextW === width && nextH === height && nextDpr === currentDpr) {
      syncORectFromGetter();
      return;
    }
    width = nextW;
    height = nextH;
    currentDpr = nextDpr;
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(width, height, false);
    starfield.mat.uniforms.uPixelRatio.value = currentDpr;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    syncORectFromGetter();
    needsRender = true;
  };

  const rMatList = Object.values(rMats);
  const finAssemblyList = stages.finAssemblies;
  const legPivotList = stages.legPivots;
  const smokePuffList = smokePool.puffs;
  const updateRocketOpacity = (op) => {
    const a = clamp(op, 0, 1);
    if (Math.abs(a - lastBodyAlpha) < 0.0002 && !((a === 0 || a === 1) && a !== lastBodyAlpha)) {
      return;
    }
    lastBodyAlpha = a;
    const vis = a > 0.01;
    for (let i = 0; i < rMatList.length; i += 1) {
      rMatList[i].opacity = a;
    }
    stages.noseGroup.visible = vis;
    stages.collarGroup.visible = vis;
    stages.s2Group.visible = vis;
    stages.s1Group.visible = vis;
    stages.engineGroup.visible = vis;
    for (let i = 0; i < finAssemblyList.length; i += 1) {
      finAssemblyList[i].wrap.visible = vis;
    }
  };

  const applyFrame = (nowSec) => {
    if (!oTarget.valid) {
      syncORectFromGetter();
    }

    const aspect = width / Math.max(1, height);
    const isPortrait = aspect < 0.72;
    const p = curScrollP;

    const detachT = easeInOutCubic((p - 0.03) / 0.19);
    const assembleT = smoothstep01((p - 0.18) / 0.24);
    const flightT = smoothstep01((p - 0.36) / 0.26);
    const frontFaceT = easeInOutCubic((p - 0.56) / 0.18);
    const landT = easeInOutCubic((p - 0.70) / 0.19);
    const shellExitT = smoothstep01((p - 0.76) / 0.12);

    // 1. Camera starts at EXACT mk1PedestalReactor3D Beat 0 framing (fov 34°, z = 10.0 desktop / 12.6 portrait)
    const baseCamZ = isPortrait ? 12.6 : 10.0;
    const camZ =
      baseCamZ +
      assembleT * 6.8 +
      Math.sin(flightT * Math.PI) * 2.2 -
      frontFaceT * 5.0 -
      landT * 1.4;
    const camX = Math.sin(flightT * Math.PI) * (isPortrait ? 0.5 : 1.4) * (1 - landT) + curPx * 0.18 * (1 - landT);
    const camY =
      0.56 -
      detachT * 0.52 +
      flightT * 0.6 * (1 - landT) -
      landT * 0.04 +
      curPy * 0.10 * (1 - landT);

    camera.position.set(camX, camY, camZ);
    camera.lookAt(camX * 0.25, (1 - detachT) * -0.04 + detachT * (1 - landT) * 0.10, 0);
    camera.updateMatrixWorld(true);

    // 2. Exact photoreal C-yoke pedestal drops away smoothly into darkness on scroll
    const standDrop = easeInOutCubic((p - 0.02) / 0.18);
    standRoot.position.set(0, -0.10 - standDrop * 5.2, -standDrop * 1.6);
    standRoot.rotation.set(0.03, -0.08 + curPx * 0.06 * (1 - detachT), 0);
    standRoot.scale.setScalar(isPortrait ? 0.86 : 1.02);
    standRoot.visible = standDrop < 0.99;

    // 3. Exact tight 3D white halo ring fades cleanly as reactor detaches into space
    const ringFade = 1 - smoothstep01((p - 0.08) / 0.18);
    studioRing.ringGroup.position.set(0, 0.14 + standDrop * 0.35, -1.70 - standDrop * 2.2);
    studioRing.ringGroup.scale.setScalar((isPortrait ? 0.82 : 1.02) * (1 + standDrop * 0.32));
    studioRing.setOpacity(powerState.ringRimP * ringFade);

    // 4. Stars & subtle orbital Earth-limb glow
    const starsIn = smoothstep01((p - 0.10) / 0.18);
    const starsOut = 1 - smoothstep01((p - 0.72) / 0.18);
    const starsOpacity = starsIn * starsOut * 0.92;
    starfield.mat.uniforms.uOpacity.value = starsOpacity;
    starfield.mat.uniforms.uTime.value = nowSec;
    starfield.mat.uniforms.uTravelY.value = Math.max(0, p - 0.22) * 32.0;
    starfield.points.visible = starsOpacity > 0.002;
    const horizonOpacity = smoothstep01((p - 0.34) / 0.14) * (1 - smoothstep01((p - 0.64) / 0.14));
    horizonMat.uniforms.uOpacity.value = horizonOpacity;
    horizonPlane.visible = horizonOpacity > 0.002;

    // 5. Exact pixel-projected "O" landing coordinates inside TECHN[◎]VATION
    let worldOX = 0;
    let worldOY = 0;
    let worldOScale = 0.3;
    if (oTarget.valid) {
      const wp = projectScreenToWorld(oTarget.cx, oTarget.cy, 0, tmpWorldO);
      worldOX = wp.x;
      worldOY = wp.y;
      const wpEdge = projectScreenToWorld(oTarget.cx + oTarget.size * 0.5, oTarget.cy, 0, tmpWorldOEdge);
      const targetRadius = Math.max(0.08, Math.abs(wpEdge.x - wp.x));
      // Outer Mk-I rim radius is 1.24 -> snug jewel fit inside the circular "O" slot
      worldOScale = (targetRadius / 1.22) * (isPortrait ? 0.94 : 0.96);
    }

    // At p=0.00 head sits dead-center on stand trunnions (y = -0.10 + 0.90*s = 0.818 desk / 0.674 mob, tilt = 0.60)
    const startScale = isPortrait ? 0.86 : 1.02;
    const startY = -0.10 + 0.90 * startScale;

    const yawBack = easeInOutCubic((p - 0.05) / 0.18) * Math.PI;
    const yawReturn = easeInOutCubic((p - 0.52) / 0.22) * Math.PI;
    const yaw = -0.08 * (1 - detachT) + yawBack + yawReturn + curPx * 0.10 * (1 - landT);

    const pitch = Math.sin(flightT * Math.PI) * -0.18 * (1 - landT) + curPy * 0.04 * (1 - landT);
    const roll = Math.sin(flightT * Math.PI) * -0.22 * (1 - landT);

    const hoverScale = startScale * (1 - assembleT * 0.16 + Math.sin(flightT * Math.PI) * 0.06);
    const finalScale = startScale * (1 - detachT) + hoverScale * detachT * (1 - landT) + worldOScale * landT;

    const flightX = Math.sin(flightT * Math.PI) * (isPortrait ? -0.4 : -1.0) * (1 - frontFaceT);
    const hoverY = startY - detachT * 0.24 + Math.sin(flightT * Math.PI) * 0.85 - frontFaceT * 0.12;
    const vx = flightX * (1 - landT) + worldOX * landT;
    const vy = (startY * (1 - detachT) + hoverY * detachT) * (1 - landT) + worldOY * landT;

    rocketVehicle.position.set(vx, vy, 0);
    rocketVehicle.rotation.set(pitch, yaw, roll);
    rocketVehicle.scale.setScalar(finalScale);

    // Tilt head upright (local +Y face -> world +Z) smoothly as it lifts off the C-yoke!
    headPivot.rotation.x = 0.60 + detachT * (Math.PI / 2 - 0.60) + curPy * 0.03 * (1 - detachT);

    // 6. Modular dark steel rocket stages assemble around spine then retract cleanly leaving pure Mk-I head inside "O"
    const partIn = easeOutQuart((p - 0.16) / 0.24);
    const partInAlt = easeOutQuart((p - 0.20) / 0.22);
    const partInFins = easeOutQuart((p - 0.24) / 0.20);
    const partsVis = p > 0.11 && shellExitT < 0.99;

    const sepSpread = 1 - partIn + shellExitT * 0.45;
    const sepAlt = 1 - partInAlt + shellExitT * 0.55;
    const sepFins = 1 - partInFins + shellExitT * 0.65;

    // 5-stage exploded vertical stack locks 100% flush at sep = 0!
    stages.noseGroup.position.set(0, 0, 0);
    stages.lmAdapterSub.position.set(0, sepSpread * 2.1, sepSpread * 0.35);
    stages.cmLesSub.position.set(0, sepSpread * 4.4, sepSpread * 0.75);
    stages.collarGroup.position.set(0, 0, -sepAlt * 2.2);
    stages.s2Group.position.set(0, -sepAlt * 1.65, -sepAlt * 0.6);
    stages.s1Group.position.set(0, -sepAlt * 3.85, -sepAlt * 1.2);
    stages.engineGroup.position.set(0, -sepSpread * 5.25 - sepAlt * 1.4, 0);
    for (let i = 0; i < finAssemblyList.length; i += 1) {
      finAssemblyList[i].inner.position.set(1.20 + sepFins * 3.1, -4.96 - sepFins * 1.2, 0);
    }
    const legsDeploy = easeInOutCubic((p - 0.68) / 0.14);
    for (let i = 0; i < legPivotList.length; i += 1) {
      legPivotList[i].rotation.z = -legsDeploy * 1.02;
    }

    const bodyAlpha = partsVis ? smoothstep01((p - 0.13) / 0.08) * (1 - shellExitT) : 0;
    updateRocketOpacity(bodyAlpha);

    const ascentPlume = smoothstep01((p - 0.34) / 0.08) * (1 - smoothstep01((p - 0.58) / 0.08));
    const landPlume = smoothstep01((p - 0.68) / 0.06) * (1 - smoothstep01((p - 0.86) / 0.08));
    const plumePower = Math.max(ascentPlume, landPlume * 0.92);
    const plumeVis = plumePower > 0.01 && partsVis;
    stages.plumeMat.uniforms.uPower.value = plumePower;
    stages.plumeMat.uniforms.uTime.value = nowSec;
    stages.plumeCone.scale.set(0.88 + plumePower * 0.2, 0.68 + plumePower * 0.52, 0.88 + plumePower * 0.2);
    stages.plumeCone.visible = plumeVis;

    // 7. Subtle low exhaust wisps below TECHNOVATION + ascent vapor wake
    const smokeLandBillow = smoothstep01((p - 0.72) / 0.08) * (1 - smoothstep01((p - 0.95) / 0.06));
    const smokeAscent = smoothstep01((p - 0.36) / 0.10) * (1 - smoothstep01((p - 0.62) / 0.10));
    const anySmoke = smokeLandBillow > 0.01 || smokeAscent > 0.01;
    smokePool.group.visible = anySmoke;

    if (anySmoke) {
      const landDominant = smokeLandBillow >= smokeAscent;
      const landSpread = isPortrait ? 1.7 : 2.8;
      const landYOffset = isPortrait ? 0.56 : 0.82;
      const landScaleBase = isPortrait ? 0.34 : 0.48;
      for (let i = 0; i < smokePuffList.length; i += 1) {
        const pf = smokePuffList[i];
        const cycle = (pf.phase + nowSec * 0.44) % 1;
        if (landDominant) {
          const x = worldOX + pf.side * (0.20 + cycle * landSpread * pf.spread);
          const y = worldOY - landYOffset + Math.sin(cycle * Math.PI) * pf.lift * 0.42 - cycle * 0.35;
          const sc = pf.baseScale * landScaleBase * (0.55 + cycle * 1.35);
          pf.sprite.position.set(x, y, -0.5 - cycle * 0.6);
          pf.sprite.scale.set(sc, sc * 0.56, 1);
          pf.mat.opacity = Math.sin(cycle * Math.PI) * smokeLandBillow * 0.22;
        } else {
          const x = vx + pf.side * cycle * 0.38 * pf.spread;
          const y = vy - 4.8 - cycle * 4.2;
          const sc = pf.baseScale * 0.48 * (0.5 + cycle * 1.25);
          pf.sprite.position.set(x, y, -0.55);
          pf.sprite.scale.set(sc, sc, 1);
          pf.mat.opacity = (1 - cycle) * smokeAscent * 0.22;
        }
      }
    }

    hasTimeAnim = starsOpacity > 0.002 || plumeVis || anySmoke;

    // 8. EXACT photoreal Mk-I ignition & lighting curve from mk1PedestalReactor3D.js!
    let avgSlot = 0;
    const uSlots = plasmaMat.uniforms.uSlots.value;
    for (let i = 0; i < COIL_COUNT; i += 1) {
      const lvl = clamp(powerState.slotLevels[i] || 0, 0, 1.35);
      uSlots[i] = lvl;
      avgSlot += lvl;
    }
    avgSlot /= COIL_COUNT;
    const coreP = clamp(powerState.coreP, 0, 1.35);
    const statorP = clamp(powerState.statorP, 0, 1.25);
    const ringRimP = clamp(powerState.ringRimP, 0, 1.35);
    const breath = powerState.breath;

    plasmaMat.uniforms.uCoreP.value = coreP;
    plasmaMat.uniforms.uStatorP.value = statorP;
    plasmaMat.uniforms.uBreath.value = breath;

    const coreGlowOp = clamp(coreP * 0.42 * (1 + breath * 0.06), 0, 0.48);
    coreGlowSprite.material.opacity = coreGlowOp;
    coreGlowSprite.visible = coreGlowOp > 0.002;
    coreGlowSprite.scale.setScalar(1.16 + coreP * 0.48 + breath * 0.04);

    const internalPower = avgSlot * 0.65 + coreP * 0.35;
    faceLight.intensity = internalPower * 7.2 * (1 + breath * 0.05);
    underGlowLight.intensity = internalPower * (1 - detachT) * 3.8 * (1 + breath * 0.04);
    const rearGlowOp = internalPower * (0.30 + plumePower * 0.55);
    rearGlowRing.material.opacity = rearGlowOp;
    rearGlowRing.visible = rearGlowOp > 0.002;

    const activeRim = Math.max(ringRimP * ringFade, smoothstep01((p - 0.14) / 0.30) * 0.28);
    const rocketLit = smoothstep01((p - 0.12) / 0.18) * (1 - shellExitT);
    rocketRimRight.intensity = rocketLit * 1.42;
    rocketRimLeft.intensity = rocketLit * 0.94;
    backRimTop.intensity = activeRim * 2.4;
    backRimLow.intensity = ringRimP * ringFade * 4.4 + activeRim * 2.0;
    overheadKey.intensity = 0.82 + activeRim * 0.52 + internalPower * 0.18;
    sideFill.intensity = 0.64 + activeRim * 0.34 + internalPower * 0.24;
    sideFillLeft.intensity = 0.62 + activeRim * 0.30 + internalPower * 0.18;
    ambient.intensity = 0.52 + activeRim * 0.18 + internalPower * 0.14;
    mats.chromeEdge.envMapIntensity = 0.72 + activeRim * 0.56;
    mats.machinedSilver.envMapIntensity = 0.60 + activeRim * 0.44 + internalPower * 0.18;
    mats.gunmetalDark.envMapIntensity = 0.52 + activeRim * 0.36;
    mats.mark1Base.envMapIntensity = 0.56 + activeRim * 0.38 + internalPower * 0.22;
  };

  let initialized = false;
  const shouldRunLoop = () => initialized && !disposed && isActive && isTabVisible;

  const renderLoop = (now) => {
    rafId = 0;
    if (!shouldRunLoop()) return;

    const dt = Math.min(0.05, Math.max(0.004, (now - lastFrameTs) * 0.001));
    lastFrameTs = now;
    simTime += dt;

    curPx += (targetPx - curPx) * 0.085;
    curPy += (targetPy - curPy) * 0.085;
    if (Math.abs(targetPx - curPx) < 0.0005) curPx = targetPx;
    if (Math.abs(targetPy - curPy) < 0.0005) curPy = targetPy;

    curScrollP += (targetScrollP - curScrollP) * 0.125;
    if (Math.abs(targetScrollP - curScrollP) < 0.0004) curScrollP = targetScrollP;

    const scrollMoving = curScrollP !== targetScrollP;
    const pointerMoving = curPx !== targetPx || curPy !== targetPy;
    const isPureBreathIdle = !needsRender && !scrollMoving && !pointerMoving && !hasTimeAnim && breathOnlyDirty && !powerDirty;

    // Gentle 4.2s breathing glow needs only ~30fps when nothing else is moving; full 60fps for boot/flicker/motion
    if (isPureBreathIdle && now - lastIdleBreathRenderTs < 32) {
      rafId = requestAnimationFrame(renderLoop);
      return;
    }

    if (needsRender || scrollMoving || pointerMoving || hasTimeAnim || powerDirty || breathOnlyDirty) {
      needsRender = false;
      powerDirty = false;
      breathOnlyDirty = false;
      if (isPureBreathIdle) lastIdleBreathRenderTs = now;
      applyFrame(simTime);
      renderer.render(scene, camera);
    }

    if (scrollMoving || pointerMoving || hasTimeAnim || needsRender || powerDirty || breathOnlyDirty) {
      rafId = requestAnimationFrame(renderLoop);
    }
  };

  const wake = () => {
    if (!shouldRunLoop() || rafId) return;
    lastFrameTs = performance.now();
    rafId = requestAnimationFrame(renderLoop);
  };

  const scheduleResize = () => {
    if (resizeRaf || disposed) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      if (disposed) return;
      resize();
      if (initialized) {
        if (shouldRunLoop()) wake();
        else {
          applyFrame(simTime);
          renderer.render(scene, camera);
        }
      }
    });
  };

  const onVisibilityChange = () => {
    isTabVisible = document.visibilityState !== 'hidden';
    if (shouldRunLoop()) {
      needsRender = true;
      wake();
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  resize();
  applyFrame(0);
  renderer.render(scene, camera);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleResize) : null;
  ro?.observe(container);

  Promise.all([
    loadImage('/assets/hero-reactor-mark1.jpg'),
    loadImage('/assets/hero-copper-coil.jpg'),
  ]).then(([mark1Img, copperImg]) => {
    if (disposed) return;
    if (mark1Img) {
      const split = splitMark1PhotoMaps(mark1Img, lowEnd ? 512 : 1024);
      mats.mark1Base.map = split.baseTex;
      mats.mark1Base.bumpMap = split.bumpTex;
      mats.mark1Base.needsUpdate = true;
      plasmaMat.uniforms.uGlowMap.value = split.glowTex;
      textures.push(split.baseTex, split.glowTex, split.bumpTex);
    }
    if (copperImg) {
      const muted = buildMutedCopperMaps(copperImg, lowEnd ? 256 : 512);
      mats.copperCoil3D.color.set(0xffffff);
      mats.copperCoil3D.map = muted.map;
      mats.copperCoil3D.bumpMap = muted.bumpMap;
      mats.copperCoil3D.needsUpdate = true;
      textures.push(muted.map, muted.bumpMap);
    }
    applyFrame(simTime);
    renderer.render(scene, camera);
    try { renderer.compile(scene, camera); } catch {}
    initialized = true;
    needsRender = true;
    wake();
    if (typeof onReady === 'function') onReady();
  });

  return {
    setPowerState(next = {}) {
      let powerChanged = false;
      let breathChanged = false;
      if (Array.isArray(next.slotLevels)) {
        for (let i = 0; i < COIL_COUNT; i += 1) {
          const val = next.slotLevels[i] ?? 0;
          if (Math.abs(val - powerState.slotLevels[i]) > 0.0005) {
            powerState.slotLevels[i] = val;
            powerChanged = true;
          }
        }
      }
      if (typeof next.coreP === 'number' && Math.abs(next.coreP - powerState.coreP) > 0.0005) {
        powerState.coreP = next.coreP;
        powerChanged = true;
      }
      if (typeof next.statorP === 'number' && Math.abs(next.statorP - powerState.statorP) > 0.0005) {
        powerState.statorP = next.statorP;
        powerChanged = true;
      }
      if (typeof next.ringRimP === 'number' && Math.abs(next.ringRimP - powerState.ringRimP) > 0.0005) {
        powerState.ringRimP = next.ringRimP;
        powerChanged = true;
      }
      if (typeof next.breath === 'number' && Math.abs(next.breath - powerState.breath) > 0.001) {
        powerState.breath = next.breath;
        breathChanged = true;
      }
      if (powerChanged) {
        powerDirty = true;
        wake();
      } else if (breathChanged) {
        breathOnlyDirty = true;
        wake();
      }
    },
    setPointer(nx, ny) {
      if (lowEnd) return;
      const cx = clamp(nx, -1, 1);
      const cy = clamp(ny, -1, 1);
      if (Math.abs(cx - targetPx) < 0.0005 && Math.abs(cy - targetPy) < 0.0005) return;
      targetPx = cx;
      targetPy = cy;
      wake();
    },
    setScrollProgress(p, immediate = false) {
      const next = clamp(p, 0, 1);
      if (!immediate && Math.abs(next - targetScrollP) < 0.0001) return;
      targetScrollP = next;
      if (immediate) curScrollP = targetScrollP;
      needsRender = true;
      wake();
    },
    setTargetORect(rect) {
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const cx = rect.left - hostLeft + rect.width * 0.5;
      const cy = rect.top - hostTop + rect.height * 0.5;
      const size = Math.min(rect.width, rect.height);
      if (
        oTarget.valid &&
        Math.abs(cx - oTarget.cx) < 0.25 &&
        Math.abs(cy - oTarget.cy) < 0.25 &&
        Math.abs(size - oTarget.size) < 0.25
      ) {
        return;
      }
      oTarget.cx = cx;
      oTarget.cy = cy;
      oTarget.size = size;
      oTarget.valid = true;
      needsRender = true;
      wake();
    },
    setActive(active) {
      const next = Boolean(active);
      if (next === isActive) return;
      isActive = next;
      if (shouldRunLoop()) {
        needsRender = true;
        wake();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    getMetrics() {
      const pCheck = tmpMetricsVec.copy(rocketVehicle.position).project(camera);
      return {
        triangles: renderer.info.render.triangles,
        calls: renderer.info.render.calls,
        textures: renderer.info.memory.textures,
        geometries: renderer.info.memory.geometries,
        scrollP: Number(curScrollP.toFixed(4)),
        targetScrollP: Number(targetScrollP.toFixed(4)),
        oValid: oTarget.valid,
        oSize: Number(oTarget.size.toFixed(1)),
        oCx: Number(oTarget.cx.toFixed(1)),
        oCy: Number(oTarget.cy.toFixed(1)),
        projX: Number((((pCheck.x + 1) * 0.5) * width).toFixed(1)),
        projY: Number((((-pCheck.y + 1) * 0.5) * height).toFixed(1)),
        cw: width,
        ch: height,
        lowEnd,
      };
    },
    dispose() {
      disposed = true;
      isActive = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      ro?.disconnect();
      const disposedGeos = new Set();
      const disposedMats = new Set();
      scene.traverse((obj) => {
        if (obj.geometry && !disposedGeos.has(obj.geometry)) {
          disposedGeos.add(obj.geometry);
          obj.geometry.dispose();
        }
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            for (let i = 0; i < obj.material.length; i += 1) {
              const m = obj.material[i];
              if (m && !disposedMats.has(m)) {
                disposedMats.add(m);
                m.dispose();
              }
            }
          } else if (!disposedMats.has(obj.material)) {
            disposedMats.add(obj.material);
            obj.material.dispose();
          }
        }
      });
      const disposedTex = new Set();
      for (let i = 0; i < textures.length; i += 1) {
        const t = textures[i];
        if (t && !disposedTex.has(t)) {
          disposedTex.add(t);
          t.dispose();
        }
      }
      horizonMat.dispose();
      starfield.mat.dispose();
      scene.environment = null;
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
