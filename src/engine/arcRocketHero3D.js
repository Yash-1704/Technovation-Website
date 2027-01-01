import * as THREE from 'three';
import { isLowEndDevice, clamp, easeOutCubic } from '../utils/device';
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
 * Vertical Mk-I Arc Reactor Turbine Cage matching the user's vertical reactor reference:
 * - 10 matte-obsidian stepped structural ribs aligned with the 10 copper coils
 * - 10 glowing cyan-white side emitter arcs nestled between 10 outer copper coil wraps
 * - Inner titanium drum + 36 dense vertical heatsink cooling blades tapering cleanly
 *   into the S-II/S-IVB interstage socket so the reactor blends vertically into the rocket!
 * Strictly transparent/hidden at p=0.00 (pedestal) and during "O" touchdown.
 */
function buildVerticalReactorCage(cageMats, lowEnd) {
  const segs = lowEnd ? 24 : 40;
  const g = new THREE.Group();

  // Outer perimeter glowing ice-blue crystal plasma glass arcs & copper coil wraps positioned cleanly OUTSIDE head housing (r=1.24)
  const emitterArcGeo = new THREE.CylinderGeometry(1.258, 1.258, 0.175, 10, 1, true, 0.05, Math.PI * 0.135);
  const coilWrapGeo = new THREE.BoxGeometry(0.32, 0.22, 0.082);
  const sideGlows = new THREE.Group();
  for (let i = 0; i < COIL_COUNT; i += 1) {
    const ang = (i / COIL_COUNT) * Math.PI * 2;
    const wrap = new THREE.Mesh(coilWrapGeo, cageMats.copper);
    wrap.position.set(Math.sin(ang) * 1.268, 0.11, Math.cos(ang) * 1.268);
    wrap.rotation.y = ang;
    g.add(wrap);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.25, 0.105), cageMats.silver);
    const clipAng = ang + (Math.PI / COIL_COUNT) * 0.56;
    clip.position.set(Math.sin(clipAng) * 1.274, 0.11, Math.cos(clipAng) * 1.274);
    clip.rotation.y = clipAng;
    g.add(clip);
    const arc = new THREE.Mesh(emitterArcGeo, cageMats.glow);
    arc.rotation.y = ang + Math.PI / COIL_COUNT - 0.125;
    arc.position.y = 0.11;
    sideGlows.add(arc);
  }
  g.add(sideGlows);

  // Subtle top & bottom machined perimeter rings around vertical glowing crown
  [0.21, 0.00].forEach((ry) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.274, 0.022, 8, segs), cageMats.silver);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = ry;
    g.add(rim);
  });

  // Upper matte-obsidian chamfered cage housing skirt (y = -0.08 -> -0.30)
  const upperCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.23, 1.06, 0.22, segs), cageMats.obsidian);
  upperCollar.position.y = -0.19;
  g.add(upperCollar);

  // Inner cylindrical brushed gunmetal drum core (y = -0.30 -> -0.94)
  const midDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.86, 0.64, segs), cageMats.darkTitanium);
  midDrum.position.y = -0.62;
  const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.90, 0.032, 8, segs), cageMats.obsidian);
  waistRing.rotation.x = Math.PI / 2;
  waistRing.position.y = -0.92;
  g.add(midDrum, waistRing);

  // Lower tapered turbine heatsink shaft (y = -0.94 -> -1.56)
  const lowerCore = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.48, 0.64, segs), cageMats.obsidian);
  lowerCore.position.y = -1.25;
  const bottomCone = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.28, 0.24, segs), cageMats.darkTitanium);
  bottomCone.position.y = -1.68;
  g.add(lowerCore, bottomCone);

  // 36 dense vertical heatsink cooling blades ringing the lower drum (InstancedMesh)
  const finCount = lowEnd ? 24 : 36;
  const finGeo = new THREE.BoxGeometry(0.022, 0.54, 0.14);
  const finInst = new THREE.InstancedMesh(finGeo, cageMats.darkTitanium, finCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < finCount; i += 1) {
    const a = (i / finCount) * Math.PI * 2;
    dummy.position.set(Math.sin(a) * 0.58, -1.26, Math.cos(a) * 0.58);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    finInst.setMatrixAt(i, dummy.matrix);
  }
  finInst.instanceMatrix.needsUpdate = true;
  g.add(finInst);

  // 10 sculpted matte-obsidian stepped vertical structural cage ribs framing the reactor basket
  for (let i = 0; i < COIL_COUNT; i += 1) {
    const a = (i / COIL_COUNT) * Math.PI * 2;
    const p0 = new THREE.Vector3(Math.sin(a) * 1.18, -0.06, Math.cos(a) * 1.18);
    const p1 = new THREE.Vector3(Math.sin(a) * 1.04, -0.32, Math.cos(a) * 1.04);
    const p2 = new THREE.Vector3(Math.sin(a) * 1.00, -0.92, Math.cos(a) * 1.00);
    const p3 = new THREE.Vector3(Math.sin(a) * 0.72, -1.16, Math.cos(a) * 0.72);
    const p4 = new THREE.Vector3(Math.sin(a) * 0.68, -1.52, Math.cos(a) * 0.68);
    const p5 = new THREE.Vector3(Math.sin(a) * 0.44, -1.72, Math.cos(a) * 0.44);
    g.add(
      makeStrut(p0, p1, 0.048, 0.052, cageMats.obsidian, 6),
      makeStrut(p1, p2, 0.050, 0.050, cageMats.obsidian, 6),
      makeStrut(p2, p3, 0.046, 0.046, cageMats.obsidian, 6),
      makeStrut(p3, p4, 0.044, 0.042, cageMats.obsidian, 6),
      makeStrut(p4, p5, 0.036, 0.028, cageMats.obsidian, 6)
    );
  }

  return g;
}

/**
 * Full 360° Solid 9-Piece Saturn V Metallic Rocket Assembly inspired by the user's
 * orthographic reference diagram — blends the vertical Mk-I Arc Reactor cage directly
 * along the fuselage axis (ZERO side cutout hole, ZERO USA/NASA/flags!).
 */
function buildModularRocketStages(rMats, lowEnd) {
  const segs = lowEnd ? 28 : 48;

  // ── STAGE 3 (ABOVE REACTOR CROWN): S-IVB Third Stage (y = +0.18 -> +2.06) ──
  const s4Group = new THREE.Group();
  const s4CrownAdapter = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.24, 0.16, segs), rMats.carbonBlack);
  s4CrownAdapter.position.y = 0.26;
  const s4LowerCorr = new THREE.Mesh(new THREE.CylinderGeometry(0.966, 0.966, 0.28, segs, 1, true), rMats.corrugated);
  s4LowerCorr.position.y = 0.48;
  const s4Barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 1.08, segs, 1, true), rMats.rollS2);
  s4Barrel.position.y = 1.16;
  const s4UpperCorr = new THREE.Mesh(new THREE.CylinderGeometry(0.966, 0.966, 0.20, segs, 1, true), rMats.corrugated);
  s4UpperCorr.position.y = 1.80;
  const s4IuRing = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.18, segs), rMats.carbonBlack);
  s4IuRing.position.y = 1.98;
  s4Group.add(
    s4CrownAdapter,
    s4LowerCorr,
    s4Barrel,
    s4UpperCorr,
    s4IuRing,
    buildStageBulkhead(0.95, 0.34, segs, rMats)
  );
  [0.19, 0.34, 0.62, 1.70, 1.90, 2.06].forEach((ry) => {
    const r = ry < 0.25 ? 1.24 : 0.968;
    const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.020, 8, segs), rMats.chrome);
    band.rotation.x = Math.PI / 2;
    band.position.y = ry;
    s4Group.add(band);
  });
  // 2 sleek vertical APS thruster blisters flanking S-IVB
  [0, Math.PI].forEach((ang) => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 0.56, 12), rMats.darkMetal);
    pod.position.set(Math.sin(ang) * 0.985, 0.96, Math.cos(ang) * 0.985);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 12), rMats.chrome);
    nose.position.set(Math.sin(ang) * 0.985, 1.32, Math.cos(ang) * 0.985);
    s4Group.add(pod, nose);
  });

  // ── STAGE 4A: Interior Lunar Module (gold Kapton foil, revealed during SLA close!) ──
  const lmCore = new THREE.Group();
  const lmDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 8), rMats.darkMetal);
  lmDeck.position.y = 2.12;
  const lmDescent = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.32, 8), rMats.goldFoil);
  lmDescent.position.y = 2.32;
  const lmAscent = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.26, 6), rMats.titanium);
  lmAscent.position.y = 2.58;
  lmCore.add(lmDeck, lmDescent, lmAscent);
  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2) + Math.PI / 4;
    const pTop = new THREE.Vector3(Math.sin(ang) * 0.28, 2.50, Math.cos(ang) * 0.28);
    const pBot = new THREE.Vector3(Math.sin(ang) * 0.50, 2.10, Math.cos(ang) * 0.50);
    lmCore.add(makeStrut(pBot, pTop, 0.015, 0.018, rMats.chrome, 8));
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.022, 8), rMats.goldFoil);
    foot.position.set(Math.sin(ang) * 0.50, 2.09, Math.cos(ang) * 0.50);
    lmCore.add(foot);
  }

  // ── STAGE 4B: Full 360° Riveted Conical SLA Adapter Shroud (middle-right reference) ──
  const lmAdapterSub = new THREE.Group();
  const slaBotRing = new THREE.Mesh(new THREE.TorusGeometry(0.962, 0.030, 10, segs), rMats.darkMetal);
  slaBotRing.rotation.x = Math.PI / 2;
  slaBotRing.position.y = 2.06;
  const slaTopRing = new THREE.Mesh(new THREE.TorusGeometry(0.482, 0.026, 10, segs), rMats.chrome);
  slaTopRing.rotation.x = Math.PI / 2;
  slaTopRing.position.y = 3.04;
  const slaCone = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.96, 0.98, segs, 1, true), rMats.stainlessDouble);
  slaCone.position.y = 2.55;
  lmAdapterSub.add(slaBotRing, slaTopRing, slaCone);
  // 4 exact cone-slope petal seam ribs & lower hinge latches
  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2);
    const pBot = new THREE.Vector3(Math.sin(ang) * 0.968, 2.06, Math.cos(ang) * 0.968);
    const pTop = new THREE.Vector3(Math.sin(ang) * 0.486, 3.04, Math.cos(ang) * 0.486);
    lmAdapterSub.add(makeStrut(pBot, pTop, 0.011, 0.015, rMats.chrome, 6));
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.045), rMats.darkMetal);
    latch.position.set(Math.sin(ang + 0.4) * 0.89, 2.24, Math.cos(ang + 0.4) * 0.89);
    latch.rotation.y = ang + 0.4;
    lmAdapterSub.add(latch);
  }

  // ── STAGE 5: Service Module, Command Module & X-Braced Launch Escape Tower ──
  const cmLesSub = new THREE.Group();
  const spsBell = buildEngineBell(0.20, 0.085, 0.28, lowEnd ? 16 : 26, rMats.titaniumHeat, rMats.carbonBlack, rMats.chrome, 1);
  spsBell.position.y = 3.04;
  const smBody = new THREE.Mesh(new THREE.CylinderGeometry(0.475, 0.482, 0.62, segs), rMats.stainless);
  smBody.position.y = 3.35;
  cmLesSub.add(spsBell, smBody);
  [3.12, 3.56, 3.66].forEach((ry) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.484, 0.016, 8, segs), rMats.chrome);
    band.rotation.x = Math.PI / 2;
    band.position.y = ry;
    cmLesSub.add(band);
  });
  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2) + Math.PI / 4;
    const radPanel = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.30, 0.024), rMats.carbonBlack);
    radPanel.position.set(Math.sin(ang) * 0.475, 3.33, Math.cos(ang) * 0.475);
    radPanel.rotation.y = ang;
    const rcsPod = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.12, 0.072), rMats.darkMetal);
    rcsPod.position.set(Math.sin(ang) * 0.498, 3.54, Math.cos(ang) * 0.498);
    rcsPod.rotation.y = ang;
    cmLesSub.add(radPanel, rcsPod);
  }
  const cmCone = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.478, 0.40, segs), rMats.titanium);
  cmCone.position.y = 3.86;
  const cmDock = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.145, 0.09, 20), rMats.darkMetal);
  cmDock.position.y = 4.10;
  cmLesSub.add(cmCone, cmDock);

  // Launch Escape Tower with authentic X-bracing diagonals (top-right reference!)
  const ringR = [
    { y: 4.06, r: 0.155 },
    { y: 4.24, r: 0.122 },
    { y: 4.44, r: 0.092 },
  ];
  ringR.forEach((rr) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr.r, 0.012, 8, 22), rMats.chrome);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = rr.y;
    cmLesSub.add(ring);
  });
  for (let i = 0; i < 4; i += 1) {
    const a0 = i * (Math.PI / 2) + Math.PI / 4;
    const a1 = ((i + 1) % 4) * (Math.PI / 2) + Math.PI / 4;
    const pB0 = new THREE.Vector3(Math.sin(a0) * 0.155, 4.06, Math.cos(a0) * 0.155);
    const pM0 = new THREE.Vector3(Math.sin(a0) * 0.122, 4.24, Math.cos(a0) * 0.122);
    const pM1 = new THREE.Vector3(Math.sin(a1) * 0.122, 4.24, Math.cos(a1) * 0.122);
    const pT0 = new THREE.Vector3(Math.sin(a0) * 0.092, 4.44, Math.cos(a0) * 0.092);
    const pT1 = new THREE.Vector3(Math.sin(a1) * 0.092, 4.44, Math.cos(a1) * 0.092);
    // Main corner legs + X-bracing diagonals
    cmLesSub.add(
      makeStrut(pB0, pT0, 0.010, 0.013, rMats.chrome, 6),
      makeStrut(pB0, pM1, 0.007, 0.007, rMats.darkMetal, 6),
      makeStrut(pM0, pT1, 0.007, 0.007, rMats.darkMetal, 6)
    );
  }
  const abortMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.084, 0.30, 18), rMats.stainless);
  abortMotor.position.y = 4.59;
  const abortCone = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.072, 0.12, 18), rMats.darkMetal);
  abortCone.position.y = 4.80;
  const qBallSpike = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.020, 0.18, 12), rMats.chrome);
  qBallSpike.position.y = 4.94;
  cmLesSub.add(abortMotor, abortCone, qBallSpike);

  // ── STAGE 2B (BELOW REACTOR CAGE): S-II / S-IVB Black Corrugated Interstage Frustum ──
  const s2AdapterGroup = new THREE.Group();
  const frustum = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.24, 0.72, segs, 1, true), rMats.corrugatedDouble);
  frustum.position.y = -1.62;
  const frustumTop = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.036, 10, segs), rMats.carbonBlack);
  frustumTop.rotation.x = Math.PI / 2;
  frustumTop.position.y = -1.26;
  const frustumBot = new THREE.Mesh(new THREE.TorusGeometry(1.242, 0.032, 10, segs), rMats.chrome);
  frustumBot.rotation.x = Math.PI / 2;
  frustumBot.position.y = -1.98;
  s2AdapterGroup.add(frustum, frustumTop, frustumBot, buildStageBulkhead(0.88, -1.28, segs, rMats));
  // Small ullage pods perched on tapered interstage frustum
  [Math.PI * 0.5, Math.PI * 1.5].forEach((ang) => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.056, 0.34, 10), rMats.stainless);
    pod.position.set(Math.sin(ang) * 1.08, -1.64, Math.cos(ang) * 1.08);
    pod.rotation.z = Math.sin(ang) * 0.42;
    s2AdapterGroup.add(pod);
  });

  // ── STAGE 2A: S-II Second Stage (center reference + 4 pointed ullage pods + 5 J-2 bells) ──
  const s2Group = new THREE.Group();
  const s2UpperCorr = new THREE.Mesh(new THREE.CylinderGeometry(1.244, 1.244, 0.28, segs, 1, true), rMats.corrugated);
  s2UpperCorr.position.y = -2.12;
  const s2Barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.24, 1.18, segs, 1, true), rMats.rollS2);
  s2Barrel.position.y = -2.85;
  const s2Skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.242, 1.246, 0.34, segs, 1, true), rMats.carbonBlack);
  s2Skirt.position.y = -3.61;
  s2Group.add(
    s2UpperCorr,
    s2Barrel,
    s2Skirt,
    buildStageBulkhead(1.23, -2.00, segs, rMats),
    buildStageBulkhead(1.22, -3.78, segs, rMats)
  );
  [-1.99, -2.26, -3.44, -3.78].forEach((ry) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.248, 0.022, 8, segs), rMats.chrome);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    s2Group.add(ring);
  });
  // Full-length systems cable tunnel
  const s2Tunnel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.72, 0.14), rMats.darkMetal);
  s2Tunnel.position.set(0, -2.88, -1.25);
  s2Group.add(s2Tunnel);
  // 4 sleek bullet-nosed pointed solid-propellant ullage thruster pods (straight from center reference!)
  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2) + Math.PI * 0.25;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.62, 12), rMats.stainless);
    body.position.set(Math.sin(ang) * 1.275, -3.38, Math.cos(ang) * 1.275);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.24, 12), rMats.chrome);
    tip.position.set(Math.sin(ang) * 1.275, -2.95, Math.cos(ang) * 1.275);
    s2Group.add(body, tip);
  }
  // Conical dark thrust frame + 5 J-2 vacuum bells under S-II
  const s2Cone = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.88, 0.22, segs), rMats.darkMetal);
  s2Cone.position.y = -3.88;
  s2Group.add(s2Cone);
  const s2CenterBell = buildEngineBell(0.24, 0.10, 0.42, lowEnd ? 14 : 22, rMats.titaniumHeat, rMats.darkMetal, rMats.chrome, 1);
  s2CenterBell.position.y = -3.92;
  s2Group.add(s2CenterBell);
  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2) + Math.PI / 4;
    const j2 = buildEngineBell(0.22, 0.09, 0.40, lowEnd ? 12 : 20, rMats.titaniumHeat, rMats.darkMetal, rMats.chrome, 1);
    j2.position.set(Math.sin(ang) * 0.62, -3.92, Math.cos(ang) * 0.62);
    s2Group.add(j2);
  }

  // ── STAGE 1B: Detachable S-IC / S-II Black Corrugated Interstage Skirt (bottom-middle ref) ──
  const interstageGroup = new THREE.Group();
  const isSkirt = new THREE.Mesh(new THREE.CylinderGeometry(1.252, 1.254, 0.54, segs, 1, true), rMats.corrugatedDouble);
  isSkirt.position.y = -4.05;
  const isTop = new THREE.Mesh(new THREE.TorusGeometry(1.254, 0.024, 8, segs), rMats.carbonBlack);
  isTop.rotation.x = Math.PI / 2;
  isTop.position.y = -3.78;
  const isBot = new THREE.Mesh(new THREE.TorusGeometry(1.254, 0.024, 8, segs), rMats.chrome);
  isBot.rotation.x = Math.PI / 2;
  isBot.position.y = -4.32;
  interstageGroup.add(isSkirt, isTop, isBot);
  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2);
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.09), rMats.stainless);
    pod.position.set(Math.sin(ang) * 1.268, -4.06, Math.cos(ang) * 1.268);
    pod.rotation.y = ang;
    interstageGroup.add(pod);
  }

  // ── STAGE 1A: S-IC First Stage Booster (left reference — central corrugated intertank!) ──
  const s1Group = new THREE.Group();
  const s1TopCorr = new THREE.Mesh(new THREE.CylinderGeometry(1.254, 1.254, 0.36, segs, 1, true), rMats.corrugated);
  s1TopCorr.position.y = -4.50;
  const s1Lox = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 1.14, segs, 1, true), rMats.rollS1);
  s1Lox.position.y = -5.25;
  const s1MidCorr = new THREE.Mesh(new THREE.CylinderGeometry(1.256, 1.256, 0.42, segs, 1, true), rMats.corrugated);
  s1MidCorr.position.y = -6.03;
  const s1Rp1 = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 1.12, segs, 1, true), rMats.carbonBlack);
  s1Rp1.position.y = -6.80;
  const heatShield = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.20, 0.09, segs), rMats.carbonBlack);
  heatShield.position.y = -7.36;
  s1Group.add(
    s1TopCorr,
    s1Lox,
    s1MidCorr,
    s1Rp1,
    heatShield,
    buildStageBulkhead(1.23, -4.34, segs, rMats)
  );
  [-4.32, -4.68, -5.82, -6.24, -7.36].forEach((ry) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.258, 0.024, 8, segs), rMats.chrome);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    s1Group.add(ring);
  });

  // 2 full-length exterior cable raceway tunnels
  [Math.PI * 0.12, Math.PI * 1.12].forEach((ang) => {
    const tunnel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.98, 0.14), rMats.darkMetal);
    tunnel.position.set(Math.sin(ang) * 1.258, -5.84, Math.cos(ang) * 1.258);
    tunnel.rotation.y = ang;
    s1Group.add(tunnel);
  });

  // 4 corrugated conical F-1 engine fairing blisters around the lower black thrust skirt
  const fairingPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.20, -0.24),
    new THREE.Vector2(0.35, -0.66),
    new THREE.Vector2(0.42, -1.10),
  ];
  const fairingGeo = new THREE.LatheGeometry(fairingPts, 16, 0, Math.PI * 1.18);
  for (let i = 0; i < 4; i += 1) {
    const ang = i * (Math.PI / 2) + Math.PI / 4;
    const blister = new THREE.Mesh(fairingGeo, rMats.corrugated);
    blister.position.set(Math.sin(ang) * 1.04, -6.26, Math.cos(ang) * 1.04);
    blister.rotation.y = ang - Math.PI * 0.58;
    s1Group.add(blister);
  }

  // 4 swept beveled titanium Saturn V stabilizer fins with chrome leading edges + folding legs
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0.58);
  finShape.lineTo(0.92, -0.14);
  finShape.lineTo(0.88, -0.44);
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
    fInner.position.set(1.20, -6.92, 0);
    fInner.add(new THREE.Mesh(finGeo, rMats.titanium));
    const finEdge = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.028, 0.088), rMats.chrome);
    finEdge.position.set(0.44, 0.22, 0);
    finEdge.rotation.z = -0.66;
    const finTab = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.09), rMats.carbonBlack);
    finTab.position.set(0.82, -0.26, 0);
    fInner.add(finEdge, finTab);

    const legHost = new THREE.Group();
    legHost.rotation.y = angle;
    const legPivot = new THREE.Group();
    legPivot.position.set(1.22, -7.20, 0);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.44, 0.095), rMats.darkMetal);
    strut.position.set(0.04, 0.58, 0);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.06, 10), rMats.chrome);
    pad.position.set(0.06, -0.10, 0);
    legPivot.add(strut, pad);
    legPivots.push(legPivot);
    legHost.add(legPivot);
    // Attach landing leg host to s1Group so legs travel locked seamlessly with S-IC during assembly!
    s1Group.add(legHost);
    fWrap.add(fInner);
    finAssemblies.push({ wrap: fWrap, inner: fInner });
  }

  // ── 5 MASSIVE REGENERATIVE-COOLED F-1 ENGINE BELLS + EXPOSED TURBOPUMP PIPING ──
  const engineGroup = new THREE.Group();
  const centerF1 = buildEngineBell(0.35, 0.15, 0.96, lowEnd ? 20 : 32, rMats.titaniumHeat, rMats.carbonBlack, rMats.chrome, 3);
  centerF1.position.y = -7.36;
  engineGroup.add(centerF1);

    const f1ExitGlowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
      uniforms: { uPower: { value: 0 }, uHeatBlend: { value: 0 }, uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uPower;
        uniform float uHeatBlend;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          if (uPower < 0.01) discard;
          float d = length((vUv - 0.5) * 2.0);
          if (d > 1.0) discard;
          float flicker = 0.90 + 0.10 * sin(uTime * 42.0 + d * 6.0);
          float core = exp(-d * d * 4.2);
          float rim = exp(-d * d * 1.9) * 0.55;
          float a = (core + rim) * uPower * flicker;
          vec3 cBlue = mix(vec3(0.20, 0.62, 1.0), vec3(0.95, 0.99, 1.0), core);
          vec3 cOrange = mix(vec3(1.0, 0.36, 0.04), vec3(1.0, 0.95, 0.72), core);
          vec3 col = mix(cBlue, cOrange, uHeatBlend);
          gl_FragColor = vec4(col * a * 2.2, clamp(a, 0.0, 1.0));
        }
      `,
    });
    const centerGlowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.27, 24), f1ExitGlowMat);
    centerGlowDisc.rotation.x = Math.PI / 2;
    centerGlowDisc.position.y = -8.28;
    engineGroup.add(centerGlowDisc);

    for (let i = 0; i < 4; i += 1) {
      const ang = i * (Math.PI / 2) + Math.PI / 4;
      const outerF1 = buildEngineBell(0.32, 0.14, 0.90, lowEnd ? 18 : 28, rMats.titaniumHeat, rMats.carbonBlack, rMats.chrome, 3);
      outerF1.position.set(Math.sin(ang) * 0.72, -7.36, Math.cos(ang) * 0.72);
      outerF1.rotation.z = -Math.sin(ang) * 0.06;
      outerF1.rotation.x = Math.cos(ang) * 0.06;
      engineGroup.add(outerF1);
      const glowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20), f1ExitGlowMat);
      glowDisc.rotation.x = Math.PI / 2;
      glowDisc.position.set(Math.sin(ang) * 0.77, -8.23, Math.cos(ang) * 0.77);
      engineGroup.add(glowDisc);
      // Exposed turbopump manifold pipe connecting thrust deck -> bell collar
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.34, 10), rMats.chrome);
      pipe.position.set(Math.sin(ang + 0.18) * 0.94, -7.48, Math.cos(ang + 0.18) * 0.94);
      pipe.rotation.z = -Math.sin(ang) * 0.18;
      engineGroup.add(pipe);
    }

    const plumeRig = buildVolumetricPlume(lowEnd, f1ExitGlowMat);
    engineGroup.add(plumeRig.group);

  // ── STAGE 3B: Upper-stage J-2 Thruster Bell & Cryo-Blue Plume (ignites AFTER nose clears Arc Reactor!) ──
  const noseBell = buildEngineBell(0.32, 0.13, 0.56, lowEnd ? 16 : 26, rMats.titaniumHeat, rMats.carbonBlack, rMats.chrome, 2);
  noseBell.position.y = 0.20;
  noseBell.visible = false;
  s4Group.add(noseBell);

  const noseExitGlowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: { uPower: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uPower;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        if (uPower < 0.01) discard;
        float d = length((vUv - 0.5) * 2.0);
        if (d > 1.0) discard;
        float flicker = 0.90 + 0.10 * sin(uTime * 48.0 + d * 7.0);
        float core = exp(-d * d * 4.5);
        float rim = exp(-d * d * 1.9) * 0.62;
        float a = (core + rim) * uPower * flicker;
        vec3 col = mix(vec3(0.18, 0.62, 1.0), vec3(0.96, 0.99, 1.0), core);
        gl_FragColor = vec4(col * a * 2.6, clamp(a, 0.0, 1.0));
      }
    `,
  });
  const noseInnerMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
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
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      void main() {
        if (uPower < 0.01) discard;
        float edge = pow(abs(dot(normalize(vNormal), normalize(vView))), 1.15);
        float y = 1.0 - vUv.y;
        float turb = noise(vec2(vUv.x * 16.0, y * 10.0 - uTime * 28.0)) * 0.6 + noise(vec2(vUv.x * 30.0, y * 20.0 - uTime * 42.0)) * 0.4;
        float core = exp(-y * 1.85);
        float diamonds = pow(max(0.0, sin(y * 20.0 - uTime * 44.0 + turb * 1.6)), 4.0) * (1.0 - smoothstep(0.04, 0.78, y));
        float tailFade = 1.0 - smoothstep(0.28, 0.98, y + (turb - 0.5) * 0.22);
        float flicker = 0.86 + 0.26 * turb;
        float a = (core * 1.25 + diamonds * 0.95) * edge * tailFade * uPower * flicker;
        if (a < 0.004) discard;
        vec3 col = mix(vec3(0.14, 0.54, 1.0), vec3(0.96, 0.99, 1.0), clamp(core * 1.25 + diamonds * 0.8, 0.0, 1.0));
        gl_FragColor = vec4(col * a * 2.55, clamp(a, 0.0, 1.0));
      }
    `,
  });
  const noseSleeveMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: { uPower: { value: 0 }, uTime: { value: 0 } },
    vertexShader: noseInnerMat.vertexShader,
    fragmentShader: `
      uniform float uPower;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vView;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      void main() {
        if (uPower < 0.01) discard;
        float edge = pow(abs(dot(normalize(vNormal), normalize(vView))), 1.7);
        float y = 1.0 - vUv.y;
        float n = noise(vec2(vUv.x * 10.0 + 1.1, y * 7.0 - uTime * 18.0));
        float env = exp(-y * 1.35) * (1.0 - smoothstep(0.32, 0.98, y));
        float a = env * (0.48 + 0.52 * n) * edge * uPower * 0.72;
        if (a < 0.004) discard;
        vec3 col = mix(vec3(0.16, 0.52, 1.0), vec3(0.46, 0.84, 1.0), n * 0.7);
        gl_FragColor = vec4(col * a * 2.0, clamp(a, 0.0, 1.0));
      }
    `,
  });
  const nosePlumeGroup = new THREE.Group();
  const noseExitDisc = new THREE.Mesh(new THREE.CircleGeometry(0.28, 22), noseExitGlowMat);
  noseExitDisc.rotation.x = Math.PI / 2;
  noseExitDisc.position.y = -0.36;
  const noseInnerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.12, 4.1, lowEnd ? 18 : 30, 1, true), noseInnerMat);
  noseInnerMesh.position.y = -2.41;
  const noseSleeveMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.24, 3.5, lowEnd ? 18 : 30, 1, true), noseSleeveMat);
  noseSleeveMesh.position.y = -2.11;
  const noseLight = new THREE.PointLight(0x74ccff, 0, 11, 1.5);
  noseLight.position.set(0, -0.55, 0.45);
  nosePlumeGroup.add(noseExitDisc, noseSleeveMesh, noseInnerMesh, noseLight);
  nosePlumeGroup.visible = false;
  s4Group.add(nosePlumeGroup);
  const nosePlumeRig = { group: nosePlumeGroup, bell: noseBell, innerMat: noseInnerMat, sleeveMat: noseSleeveMat, exitGlowMat: noseExitGlowMat, light: noseLight };

  return {
    s4Group,
    nosePlumeRig,
    lmCore,
    lmAdapterSub,
    cmLesSub,
    s2AdapterGroup,
    s2Group,
    interstageGroup,
    s1Group,
    finAssemblies,
    legPivots,
    engineGroup,
    plumeRig,
  };
}

function buildStarfield(lowEnd) {
  const count = lowEnd ? 400 : 820;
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
      uTravelZ: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
    },
    vertexShader: `
      attribute float aSeed;
      attribute float aSize;
      attribute vec3 aTint;
      uniform float uOpacity;
      uniform float uTime;
      uniform float uTravelZ;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying vec3 vColor;
      void main() {
        vec3 p = position;
        // Forward-warp Z rush so stars fly cleanly past camera during the Milky Way journey!
        p.z = mod(p.z + uTravelZ + 45.0, 42.0) - 45.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float twinkle = 0.72 + 0.28 * sin(uTime * 1.9 + aSeed * 12.0);
        vAlpha = uOpacity * twinkle * smoothstep(-45.0, -28.0, p.z) * smoothstep(-3.0, -9.0, p.z);
        vColor = aTint;
        gl_PointSize = min(6.0 * uPixelRatio, aSize * uPixelRatio * (46.0 / max(4.0, -mv.z)));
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

/**
 * Exact Technovation navbar geometric "N" mark painted onto a transparent canvas
 * so it sits physically behind the curved sapphire glass lens inside the Arc Reactor!
 */
function createNLogoTexture(size = 512) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const s = size * 0.82 / 100;
  const off = size * 0.09;
  ctx.save();
  ctx.translate(off, off);
  ctx.scale(s, s);

  // High-contrast metallic silver-platinum fill so N reads razor-sharp over dark smoked obsidian behind curved glass
  const grad = ctx.createLinearGradient(10, 0, 90, 100);
  grad.addColorStop(0.0, '#ffffff');
  grad.addColorStop(0.28, '#dce7f5');
  grad.addColorStop(0.55, '#96a8be');
  grad.addColorStop(0.80, '#f2f7ff');
  grad.addColorStop(1.0, '#8194ac');

  const nMain = new Path2D(
    'M5 3.5 H23.5 Q26.5 3.5 28.4 5.9 L95.3 91.6 Q97.6 94.5 93.9 96.5 Q93.1 96.9 92 96.9 H71.5 Q68.4 96.9 66.5 94.4 L32.2 48.2 Q30 45.2 30 48.9 V93.2 Q30 96.9 26.3 96.9 H6.7 Q3 96.9 3 93.2 V7.2 Q3 3.5 5 3.5 Z'
  );
  const nWing = new Path2D(
    'M67.2 3.5 H93.2 Q96.9 3.5 96.9 7.2 V34.8 Q96.9 38.8 93.5 37.8 Q92.4 37.5 91.5 36.4 L64.8 7.9 Q62.3 5.2 65.5 3.7 Q66.3 3.5 67.2 3.5 Z'
  );

  // Subtle ambient backlight shadow + razor-crisp metallic bevel stroke
  ctx.shadowColor = 'rgba(84, 186, 255, 0.55)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = grad;
  ctx.fill(nMain);
  ctx.fill(nWing);

  ctx.shadowColor = 'rgba(0, 0, 0, 0)';
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.stroke(nMain);
  ctx.stroke(nWing);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Procedural banded gas giant texture for the deep-space Milky Way journey */
function createGasGiantTexture(size = 512) {
  const rng = makeRng(6101);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size / 2;
  const ctx = c.getContext('2d');
  const h = c.height;

  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0.0, '#1c2434');
  base.addColorStop(0.22, '#3a4a62');
  base.addColorStop(0.40, '#6a7588');
  base.addColorStop(0.55, '#8f8476');
  base.addColorStop(0.70, '#465268');
  base.addColorStop(1.0, '#182030');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, h);

  for (let i = 0; i < 42; i += 1) {
    const y = rng() * h;
    const bh = 2 + rng() * 14;
    const alpha = 0.06 + rng() * 0.14;
    ctx.fillStyle = rng() > 0.45 ? `rgba(210, 220, 236, ${alpha})` : `rgba(18, 26, 40, ${alpha * 1.4})`;
    ctx.fillRect(0, y, size, bh);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural cratered cool-slate exoplanet moon texture with crisp rims & maria */
function createCraterMoonTexture(size = 256) {
  const rng = makeRng(6102);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5e6878';
  ctx.fillRect(0, 0, size, size);

  // Subtle large basaltic maria patches
  for (let i = 0; i < 8; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const r = size * (0.12 + rng() * 0.16);
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0.0, 'rgba(38, 44, 54, 0.42)');
    g.addColorStop(1.0, 'rgba(38, 44, 54, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crisp micro-craters with sunlit rims
  for (let i = 0; i < 95; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 1.5 + rng() * 10;
    ctx.fillStyle = 'rgba(28, 34, 44, 0.34)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(176, 192, 212, 0.24)';
    ctx.lineWidth = Math.max(0.6, r * 0.12);
    ctx.beginPath();
    ctx.arc(x - r * 0.08, y - r * 0.08, r, -Math.PI * 0.9, Math.PI * 0.15);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the Milky Way nebula arch, twin undulating Aurora Borealis curtains,
 * ringed gas giant & cratered moon for the forward-into-screen space journey!
 */
function buildSpaceJourneyEnvironment(lowEnd) {
  const group = new THREE.Group();

  // 0 & 1) Pre-baked localized deep-space Nebula & slim Milky Way over PURE PITCH-BLACK obsidian (ZERO bluish background wash!)
  const bakeNebulaTexture = (w = 512, h = 256) => {
    const rng = makeRng(4099);
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'screen';
    // Restrained localized wisps flanking left/right so 80%+ stays pure black obsidian!
    const blobs = [
      { cx: 0.16, cy: 0.34, rx: 0.19, col: 'rgba(18,108,124,0.28)' },
      { cx: 0.84, cy: 0.62, rx: 0.18, col: 'rgba(92,42,118,0.24)' },
      { cx: 0.24, cy: 0.68, rx: 0.16, col: 'rgba(32,58,128,0.20)' },
      { cx: 0.78, cy: 0.28, rx: 0.17, col: 'rgba(20,104,116,0.22)' },
      { cx: 0.12, cy: 0.56, rx: 0.12, col: 'rgba(128,48,96,0.20)' },
      { cx: 0.88, cy: 0.44, rx: 0.12, col: 'rgba(148,76,52,0.16)' },
    ];
    blobs.forEach(({ cx, cy, rx, col }) => {
      const x = cx * w, y = cy * h, r = rx * w;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(0.50, col.replace(/[\d.]+\)$/, '0.08)'));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });
    for (let i = 0; i < 18; i += 1) {
      const side = i % 2 === 0 ? 0.08 + rng() * 0.26 : 0.66 + rng() * 0.26;
      const x = side * w;
      const y = (0.18 + rng() * 0.64) * h;
      const r = (0.03 + rng() * 0.07) * w;
      const pick = i % 3 === 0 ? 'rgba(22,124,136,0.14)' : i % 3 === 1 ? 'rgba(84,48,128,0.13)' : 'rgba(136,56,98,0.11)';
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, pick); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const bakeMilkyWayTexture = (w = 512, h = 256) => {
    const rng = makeRng(7331);
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(-0.34);
    ctx.globalCompositeOperation = 'screen';
    // Narrow delicate silver-white galactic dust ribbon (no blue flood!)
    const bg = ctx.createLinearGradient(0, -h * 0.14, 0, h * 0.14);
    bg.addColorStop(0, 'rgba(0,0,0,0)');
    bg.addColorStop(0.36, 'rgba(92,110,148,0.10)');
    bg.addColorStop(0.50, 'rgba(176,164,152,0.20)');
    bg.addColorStop(0.64, 'rgba(88,76,120,0.10)');
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg; ctx.fillRect(-w * 0.60, -h * 0.14, w * 1.2, h * 0.28);
    const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, w * 0.16);
    cg.addColorStop(0, 'rgba(218,200,180,0.26)');
    cg.addColorStop(0.55, 'rgba(116,124,156,0.09)');
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.18, h * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 24; i += 1) {
      const px = (rng() - 0.5) * w * 0.88;
      const py = (rng() - 0.5) * h * 0.10;
      const rr = (0.02 + rng() * 0.05) * w;
      const g = ctx.createRadialGradient(px, py, 1, px, py, rr);
      g.addColorStop(0, 'rgba(176,184,204,0.09)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.globalCompositeOperation = 'destination-in';
    const eg = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.06, w * 0.5, h * 0.5, w * 0.45);
    eg.addColorStop(0, 'rgba(255,255,255,1)');
    eg.addColorStop(0.75, 'rgba(255,255,255,0.62)');
    eg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = eg; ctx.fillRect(0, 0, w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const nebulaTex = bakeNebulaTexture(lowEnd ? 256 : 512, lowEnd ? 128 : 256);
  const milkyTex = bakeMilkyWayTexture(lowEnd ? 256 : 512, lowEnd ? 128 : 256);

  const nebulaMat = new THREE.MeshBasicMaterial({
    map: nebulaTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const milkyMat = new THREE.MeshBasicMaterial({
    map: milkyTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const nebulaMesh = new THREE.Mesh(new THREE.PlaneGeometry(136, 68), nebulaMat);
  nebulaMesh.position.set(0, 0.6, -50);
  group.add(nebulaMesh);

  const milkyMesh = new THREE.Mesh(new THREE.PlaneGeometry(114, 56), milkyMat);
  milkyMesh.position.set(0, 1.5, -46);
  milkyMesh.visible = false;
  group.add(milkyMesh);

  // 2) Twin undulating Aurora Borealis ribbon curtains flanking the forward flight corridor
  const auroraUniforms = { uOpacity: { value: 0 }, uTime: { value: 0 } };
  const auroraMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: auroraUniforms,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += sin(uv.x * 7.5 + uTime * 0.65) * 1.15;
        p.z += cos(uv.x * 5.2 - uTime * 0.48) * 1.6;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        if (uOpacity < 0.005) discard;
        float rays = 0.45 + 0.55 * sin(vUv.x * 46.0 + uTime * 1.4) * sin(vUv.x * 19.0 - uTime * 0.9);
        float vert = smoothstep(0.0, 0.28, vUv.y) * pow(1.0 - vUv.y, 1.75);
        float horiz = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        float a = vert * horiz * (0.35 + rays * 0.65) * uOpacity * 0.85;
        if (a < 0.003) discard;
        vec3 cEmerald = vec3(0.14, 0.92, 0.74);
        vec3 cIndigo = vec3(0.24, 0.56, 1.0);
        vec3 cViolet = vec3(0.54, 0.34, 0.98);
        vec3 col = mix(cEmerald, cIndigo, smoothstep(0.15, 0.65, vUv.y));
        col = mix(col, cViolet, smoothstep(0.58, 0.98, vUv.y));
        gl_FragColor = vec4(col * a, a);
      }
    `,
  });
  const segs = lowEnd ? 24 : 44;
  const auroraL = new THREE.Mesh(new THREE.PlaneGeometry(38, 13, segs, 1), auroraMat);
  auroraL.position.set(-12, 6.6, -34);
  auroraL.rotation.set(0.24, 0.38, -0.16);
  const auroraR = new THREE.Mesh(new THREE.PlaneGeometry(36, 12, segs, 1), auroraMat);
  auroraR.position.set(12.5, 1.8, -31);
  auroraR.rotation.set(-0.14, -0.36, 0.20);
  group.add(auroraL, auroraR);

  // 3) Photorealistic Ringed Gas Giant (upper-left, terminator shadow + Rayleigh limb + Cassini dust rings!)
  const gasTex = createGasGiantTexture(lowEnd ? 256 : 512);
  const moonTex = createCraterMoonTexture(lowEnd ? 128 : 256);
  const lightDir = new THREE.Vector3(0.76, 0.44, 0.48).normalize();
  const planetRadius = 3.8;

  const planetGroup = new THREE.Group();
  const planetMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uMap: { value: gasTex },
      uOpacity: { value: 0 },
      uLightDir: { value: lightDir },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uOpacity;
      uniform vec3 uLightDir;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        if (uOpacity < 0.005) discard;
        vec3 n = normalize(vNormalW);
        vec3 v = normalize(vViewDir);
        vec3 albedo = texture2D(uMap, vUv).rgb;
        float ndl = dot(n, normalize(uLightDir));
        float diffuse = smoothstep(-0.16, 0.72, ndl);
        float nightSide = 0.04;
        float fresnel = pow(1.0 - max(0.0, dot(n, v)), 3.2);
        vec3 atmos = vec3(0.36, 0.62, 0.96) * fresnel * (0.28 + diffuse * 0.95);
        vec3 col = albedo * (nightSide + diffuse * 0.92) + atmos;
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
  const planetBody = new THREE.Mesh(
    new THREE.SphereGeometry(planetRadius, lowEnd ? 28 : 44, lowEnd ? 20 : 32),
    planetMat
  );

  // Striated icy-silver Cassini-division ring shader with cast planet shadow across rear arc!
  const ringMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uOpacity: { value: 0 },
      uInner: { value: 4.8 },
      uOuter: { value: 7.9 },
      uPlanetRadius: { value: planetRadius },
      uLightDir: { value: lightDir },
    },
    vertexShader: `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      uniform float uInner;
      uniform float uOuter;
      uniform float uPlanetRadius;
      uniform vec3 uLightDir;
      varying vec3 vLocalPos;
      void main() {
        if (uOpacity < 0.005) discard;
        float r = length(vLocalPos.xy);
        float t = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
        float innerFade = smoothstep(0.0, 0.08, t);
        float outerFade = 1.0 - smoothstep(0.86, 1.0, t);
        float fine = 0.55 + 0.25 * sin(t * 95.0) + 0.20 * sin(t * 210.0 + 1.4);
        float cassini = 1.0 - 0.88 * exp(-pow((t - 0.62) * 26.0, 2.0));
        float encke = 1.0 - 0.68 * exp(-pow((t - 0.84) * 42.0, 2.0));
        float bandEnv = smoothstep(0.04, 0.24, t) * (1.0 - 0.42 * smoothstep(0.64, 0.92, t));
        float alpha = innerFade * outerFade * fine * cassini * encke * bandEnv * uOpacity * 0.62;
        if (alpha < 0.004) discard;
        // Soft shadow cast onto back half of ring plane away from key sun direction
        float behind = dot(vLocalPos.xy, -normalize(uLightDir.xy));
        float perp = length(vLocalPos.xy - (-normalize(uLightDir.xy)) * max(0.0, behind));
        float inShadow = smoothstep(0.2, 1.8, behind) * (1.0 - smoothstep(uPlanetRadius * 0.72, uPlanetRadius * 1.05, perp));
        vec3 colWarm = vec3(0.76, 0.72, 0.68);
        vec3 colIce = vec3(0.64, 0.74, 0.88);
        vec3 col = mix(colWarm, colIce, smoothstep(0.35, 0.78, t)) * (1.0 - inShadow * 0.82);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const planetRing = new THREE.Mesh(new THREE.RingGeometry(4.8, 7.9, lowEnd ? 48 : 84), ringMat);
  planetRing.rotation.set(Math.PI * 0.41, 0.24, -0.22);
  planetGroup.add(planetBody, planetRing);
  planetGroup.position.set(-16.8, 7.4, -42);
  group.add(planetGroup);

  // Directionally lit exoplanet moon with dramatic terminator shadow & cool slate rim
  const moonMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uMap: { value: moonTex },
      uOpacity: { value: 0 },
      uLightDir: { value: lightDir },
    },
    vertexShader: planetMat.vertexShader,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uOpacity;
      uniform vec3 uLightDir;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        if (uOpacity < 0.005) discard;
        vec3 n = normalize(vNormalW);
        vec3 v = normalize(vViewDir);
        vec3 albedo = texture2D(uMap, vUv).rgb;
        float ndl = dot(n, normalize(uLightDir));
        float diffuse = smoothstep(-0.10, 0.68, ndl);
        float rim = pow(1.0 - max(0.0, dot(n, v)), 3.8) * (0.18 + diffuse * 0.65);
        vec3 col = albedo * (0.03 + diffuse * 0.88) + vec3(0.42, 0.60, 0.84) * rim * 0.45;
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(1.42, lowEnd ? 22 : 32, lowEnd ? 16 : 22), moonMat);
  moonMesh.position.set(12.2, -4.0, -30);
  group.add(moonMesh);

  return {
    group,
    nebulaMesh,
    nebulaMat,
    milkyMesh,
    milkyMat,
    auroraL,
    auroraR,
    auroraUniforms,
    auroraMat,
    planetGroup,
    planetMat,
    ringMat,
    moonMesh,
    moonMat,
    textures: [gasTex, moonTex, nebulaTex, milkyTex],
  };
}

/**
 * 3D cylindrical radial Hyperdrive / Light-Year warp streaks rushing past the camera!
 * Continuous uWarpZ eliminates any sudden jump or jitter.
 */
function buildHyperdriveStreaks(lowEnd) {
  const count = lowEnd ? 130 : 280;
  const rng = makeRng(8842);
  const pos = new Float32Array(count * 2 * 3);
  const seeds = new Float32Array(count * 2 * 3); // x: baseZ, y: isTail (0/1), z: lenScale
  const colors = new Float32Array(count * 2 * 3);

  for (let i = 0; i < count; i += 1) {
    const ang = rng() * Math.PI * 2;
    const rad = 2.6 + Math.pow(rng(), 0.72) * 19.5;
    const x = Math.cos(ang) * rad;
    const y = Math.sin(ang) * rad;
    const baseZ = -48 + rng() * 52;
    const lenScale = 0.55 + rng() * 1.15;
    const blueTint = rng();

    for (let v = 0; v < 2; v += 1) {
      const idx = (i * 2 + v) * 3;
      pos[idx] = x;
      pos[idx + 1] = y;
      pos[idx + 2] = baseZ;
      seeds[idx] = baseZ;
      seeds[idx + 1] = v; // 0 = bright head toward viewer, 1 = stretched trailing tail
      seeds[idx + 2] = lenScale;
      if (v === 0) {
        colors[idx] = 0.94; colors[idx + 1] = 0.98; colors[idx + 2] = 1.0;
      } else {
        colors[idx] = 0.24 + blueTint * 0.28;
        colors[idx + 1] = 0.56 + blueTint * 0.22;
        colors[idx + 2] = 1.0;
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: { uOpacity: { value: 0 }, uWarpZ: { value: 0 }, uStretch: { value: 0.4 } },
    vertexShader: `
      attribute vec3 aSeed;
      attribute vec3 aColor;
      uniform float uWarpZ;
      uniform float uStretch;
      varying vec3 vColor;
      varying float vFade;
      void main() {
        vec3 p = position;
        float zWrapped = mod(aSeed.x + uWarpZ + 48.0, 52.0) - 48.0;
        p.z = zWrapped - aSeed.y * uStretch * aSeed.z;
        vColor = aColor;
        float nearFade = smoothstep(4.0, -3.5, zWrapped);
        float farFade = smoothstep(-48.0, -30.0, zWrapped);
        vFade = (1.0 - aSeed.y * 0.88) * nearFade * farFade;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vFade;
      void main() {
        float a = uOpacity * vFade;
        if (a < 0.004) discard;
        gl_FragColor = vec4(vColor * a * 1.45, clamp(a, 0.0, 1.0));
      }
    `,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.visible = false;
  return { lines, mat };
}

/**
 * Dual-mode ultra-realistic volumetric F-1 rocket flame:
 * - uHeatBlend = 0: Crisp cryo blue-white plasma during ascent into space
 * - uHeatBlend = 1: WOW-grade turbulent kerolox orange/gold/white-hot fire during retrograde landing!
 */
function buildVolumetricPlume(lowEnd, exitGlowMat) {
  const segs = lowEnd ? 20 : 36;
  const g = new THREE.Group();

  const innerMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: { uPower: { value: 0 }, uTime: { value: 0 }, uHeatBlend: { value: 0 } },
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
      uniform float uHeatBlend;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vView;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      void main() {
        if (uPower < 0.01) discard;
        float edge = pow(abs(dot(normalize(vNormal), normalize(vView))), 1.25);
        float y = 1.0 - vUv.y;
        float turb = noise(vec2(vUv.x * 14.0, y * 9.0 - uTime * 22.0)) * 0.6 + noise(vec2(vUv.x * 28.0, y * 18.0 - uTime * 34.0)) * 0.4;
        float core = exp(-y * 1.95);
        float diamonds = pow(max(0.0, sin(y * 17.0 - uTime * 38.0 + turb * 1.8)), 4.0) * (1.0 - smoothstep(0.05, 0.72, y));
        float tailFade = 1.0 - smoothstep(0.24, 0.96, y + (turb - 0.5) * 0.22);
        float flicker = 0.84 + 0.28 * turb;
        float a = (core * 1.15 + diamonds * 0.85) * edge * tailFade * uPower * flicker;
        if (a < 0.004) discard;
        // Blue-white cryo plasma vs roaring incandescent kerolox orange/gold fire
        vec3 colBlue = mix(vec3(0.14, 0.52, 1.0), vec3(0.95, 0.99, 1.0), clamp(core * 1.2 + diamonds * 0.75, 0.0, 1.0));
        vec3 colOrange = mix(vec3(0.86, 0.16, 0.02), vec3(1.0, 0.58, 0.10), clamp(core * 1.1 + turb * 0.35, 0.0, 1.0));
        colOrange = mix(colOrange, vec3(1.0, 0.96, 0.76), clamp(pow(core, 1.8) + diamonds * 0.85, 0.0, 1.0));
        vec3 col = mix(colBlue, colOrange, uHeatBlend);
        gl_FragColor = vec4(col * a * (2.2 + uHeatBlend * 0.6), clamp(a, 0.0, 1.0));
      }
    `,
  });
  const innerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.32, 5.2, segs, 1, true), innerMat);
  innerMesh.position.y = -10.75;

  const sleeveMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: { uPower: { value: 0 }, uTime: { value: 0 }, uHeatBlend: { value: 0 } },
    vertexShader: innerMat.vertexShader,
    fragmentShader: `
      uniform float uPower;
      uniform float uTime;
      uniform float uHeatBlend;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vView;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      void main() {
        if (uPower < 0.01) discard;
        float edge = pow(abs(dot(normalize(vNormal), normalize(vView))), 1.75);
        float y = 1.0 - vUv.y;
        float n = noise(vec2(vUv.x * 9.0 + 1.3, y * 6.0 - uTime * 15.0));
        float env = exp(-y * 1.45) * (1.0 - smoothstep(0.32, 0.98, y));
        float a = env * (0.45 + 0.55 * n) * edge * uPower * 0.68;
        if (a < 0.004) discard;
        vec3 cBlue = vec3(0.18, 0.56, 1.0);
        vec3 cOrange = mix(vec3(0.68, 0.12, 0.02), vec3(1.0, 0.44, 0.06), n);
        gl_FragColor = vec4(mix(cBlue, cOrange, uHeatBlend) * a * 1.85, clamp(a, 0.0, 1.0));
      }
    `,
  });
  const sleeveMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 0.58, 4.6, segs, 1, true), sleeveMat);
  sleeveMesh.position.y = -10.48;

  // Real dynamic firelight illuminating the 5 engine bells & lower S-IC fins! (Reverted to exact v13 flame)
  const plumeLight = new THREE.PointLight(0x6ac8ff, 0, 12, 1.5);
  plumeLight.position.set(0, -8.8, 0.4);

  g.add(sleeveMesh, innerMesh, plumeLight);
  return { group: g, innerMat, sleeveMat, exitGlowMat, plumeLight };
}

/**
 * Delicate concentric fine-particle dust shockwave displayed STRICTLY for ~2.6s after "O" touchdown,
 * then fades cleanly to 0 and hides completely!
 */
function buildLandingDustRipple() {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uProgress: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform float uOpacity;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0; float a = 0.5;
        for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.2; a *= 0.5; }
        return v;
      }
      void main() {
        if (uOpacity < 0.004) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float wispy = fbm(vec2(cos(ang) * 9.0 + 3.2, sin(ang) * 9.0 - uProgress * 2.6));
        float fine = noise(vec2(ang * 24.0, r * 26.0 - uProgress * 5.0));
        float front = 0.06 + uProgress * 0.88;
        // Razor-crisp thin concentric shockwave front + subtle secondary harmonic + delicate mist tail
        float wave1 = exp(-pow((r - front) * 34.0, 2.0)) * (0.68 + 0.52 * wispy);
        float wave2 = exp(-pow((r - front * 0.76) * 44.0, 2.0)) * 0.30 * (0.6 + 0.4 * wispy);
        float mist = smoothstep(front, front * 0.55, r) * (1.0 - smoothstep(front * 0.96, 1.0, r)) * wispy * fine * 0.16;
        float a = (wave1 + wave2 + mist) * uOpacity * (1.0 - smoothstep(0.86, 1.0, r)) * 0.48;
        if (a < 0.003) discard;
        // Sleek silver-lunar dust mist with only a whisper of warm ember on initial touchdown
        vec3 colCool = vec3(0.76, 0.85, 0.96);
        vec3 colWarm = vec3(0.98, 0.78, 0.58);
        vec3 col = mix(colWarm, colCool, smoothstep(0.02, 0.22, uProgress));
        gl_FragColor = vec4(col * a, clamp(a, 0.0, 1.0));
      }
    `,
  });
  // Tight focused silver-lunar dust ripple strictly around the "O" landing bezel!
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), mat);
  mesh.visible = false;
  return { mesh, mat };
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

export function initArcRocketHero3D(container, { onReady, getORect, onShockwave, onWake } = {}) {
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

  const maxDpr = lowEnd ? 1.2 : 1.5;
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
      metalness: 0.14,
      roughness: 0.06,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      envMapIntensity: 1.32,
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

  // Stand removed per user direction: FULL solid vertical Arc Reactor floats in space from Frame 0!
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

  const underGlowLight = new THREE.PointLight(0x3ba8ff, 0, 7.6, 1.7);
  underGlowLight.position.set(0, -1.0, 0.9);
  head.add(underGlowLight);

  // Subtle machined rear turbine cap underneath core (visible only when cage retracts for "O" landing)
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

  // 100% SOLID OPAQUE PBR materials for concrete, zero-ghosting vertical Arc Reactor turbine cage!
  const cageMats = {
    obsidian: new THREE.MeshStandardMaterial({
      color: 0x16191f,
      bumpMap: linear.bumpMap,
      bumpScale: 0.024,
      metalness: 0.62,
      roughness: 0.42,
      envMapIntensity: 0.82,
    }),
    darkTitanium: new THREE.MeshStandardMaterial({
      color: 0x3d4450,
      bumpMap: linear.bumpMap,
      bumpScale: 0.028,
      metalness: 0.84,
      roughness: 0.34,
      envMapIntensity: 0.96,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0x8f553c,
      bumpMap: braidBump,
      bumpScale: 0.042,
      metalness: 0.78,
      roughness: 0.36,
      envMapIntensity: 0.86,
    }),
    silver: new THREE.MeshStandardMaterial({
      color: 0xc2ccd9,
      metalness: 0.94,
      roughness: 0.22,
      envMapIntensity: 1.12,
    }),
    glow: new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
      uniforms: { uOpacity: { value: 0 } },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float vy = abs(vUv.y - 0.5) * 2.0;
          float coreBand = exp(-vy * vy * 6.5);
          float glassEdge = smoothstep(1.0, 0.55, vy);
          float vx = abs(vUv.x - 0.5) * 2.0;
          float sideFade = 1.0 - smoothstep(0.75, 1.0, vx);
          float a = (coreBand * 0.95 + glassEdge * 0.28) * sideFade * uOpacity;
          if (a < 0.005) discard;
          vec3 col = mix(vec3(0.18, 0.44, 0.96), vec3(0.88, 0.96, 1.0), coreBand);
          gl_FragColor = vec4(col * a * 1.45, clamp(a, 0.0, 1.0));
        }
      `,
    }),
  };

  const verticalCage = buildVerticalReactorCage(cageMats, lowEnd);
  verticalCage.visible = false;
  head.add(verticalCage);

  // Exact navbar silver geometric "N" mark sealed physically BEHIND the curved sapphire glass dome!
  // Mounted on headPivot (NOT rotating `head`) so the outer Arc Reactor revolves slowly while "N" stays locked upright!
  const nCenterGroup = new THREE.Group();
  headPivot.add(nCenterGroup);

  const nLogoTex = createNLogoTexture(512);
  textures.push(nLogoTex);
  const nGlassBack = new THREE.Mesh(
    new THREE.CircleGeometry(0.308, 48),
    new THREE.MeshBasicMaterial({
      color: 0x030812,
      transparent: true,
      opacity: 0.92,
      depthWrite: true,
    })
  );
  nGlassBack.rotation.x = -Math.PI / 2;
  nGlassBack.position.y = 0.563;
  nGlassBack.renderOrder = 2;

  const nInnerHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.258, 0.302, 48),
    new THREE.MeshBasicMaterial({
      color: 0x6fd0ff,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  nInnerHalo.rotation.x = -Math.PI / 2;
  nInnerHalo.position.y = 0.566;
  nInnerHalo.renderOrder = 3;

  const nLogoMat = new THREE.MeshBasicMaterial({
    map: nLogoTex,
    transparent: true,
    opacity: 0.98,
    depthWrite: false,
    toneMapped: false,
  });
  const nLogoMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.41), nLogoMat);
  nLogoMesh.rotation.x = -Math.PI / 2;
  nLogoMesh.position.y = 0.571;
  nLogoMesh.renderOrder = 4;

  // Delicate curved crystal glass specular reflection right above "N" so it visibly sits behind glass!
  const nCrystalSheenMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uOpacity: { value: 0.34 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float diag = exp(-pow((p.x * 0.72 + p.y * 0.72 - 0.38) * 3.8, 2.0)) * 0.55;
        float rim = smoothstep(0.68, 0.98, r) * 0.38;
        float spec = (diag + rim) * uOpacity;
        gl_FragColor = vec4(vec3(0.84, 0.94, 1.0), clamp(spec, 0.0, 0.42));
      }
    `,
  });
  const nCrystalSheen = new THREE.Mesh(new THREE.CircleGeometry(0.308, 48), nCrystalSheenMat);
  nCrystalSheen.rotation.x = -Math.PI / 2;
  nCrystalSheen.position.y = 0.576;
  nCrystalSheen.renderOrder = 5;

  coreGlowSprite.renderOrder = 1;
  nCenterGroup.add(nGlassBack, nInnerHalo, nLogoMesh, nCrystalSheen);

  // Cosmic Nebula + Milky Way + Aurora Borealis + Planets + Hyperdrive light-year streaks + Dust Ripple!
  const spaceJourney = buildSpaceJourneyEnvironment(lowEnd);
  scene.add(spaceJourney.group);
  textures.push(...spaceJourney.textures);

  const hyperdrive = buildHyperdriveStreaks(lowEnd);
  scene.add(hyperdrive.lines);

  const dustRipple = buildLandingDustRipple();
  scene.add(dustRipple.mesh);

  const stages = buildModularRocketStages(rMats, lowEnd);
  rocketVehicle.add(
    stages.s4Group,
    stages.lmCore,
    stages.lmAdapterSub,
    stages.cmLesSub,
    stages.s2AdapterGroup,
    stages.s2Group,
    stages.interstageGroup,
    stages.s1Group,
    stages.engineGroup
  );
  // Weld all 4 stabilizer fins directly onto S-IC booster so they roll & tumble flush with it during horizontal separation!
  stages.finAssemblies.forEach((f) => stages.s1Group.add(f.wrap));

  const detachedFrontSection = new THREE.Group();
  const detachedRearSection = new THREE.Group();
  scene.add(detachedFrontSection, detachedRearSection);
  const frontSectionGroups = [stages.s4Group, stages.lmCore, stages.lmAdapterSub, stages.cmLesSub];
  const rearSectionGroups = [
    stages.s2AdapterGroup,
    stages.s2Group,
    stages.interstageGroup,
    stages.s1Group,
    stages.engineGroup,
  ];
  const detachedRearRotations = rearSectionGroups.map((group, index) => ({
    group,
    initial: new THREE.Quaternion(),
    axis: new THREE.Vector3(0, 0, 1),
    delta: new THREE.Quaternion(),
    factor: [0.22, 0.30, 0.36, 0.44, 0.48][index],
  }));
  let sectionsDetached = false;
  let detachedDismantleT = 0;
  let detachedNoseOffset = 0;
  let detachedSepBack = 0;
  let detachedDropGravity = 0;
  let detachedScale = 1;

  const smokePool = buildSmokePool(smokeTex, lowEnd);
  scene.add(smokePool.group);

  let width = 1;
  let height = 1;
  let isActive = true;
  let disposed = false;
  let rafId = 0;
  let targetScrollP = 0;
  let curScrollP = 0;
  let targetPx = 0;
  let targetPy = 0;
  let curPx = 0;
  let curPy = 0;
  let simTime = 0;
  let lastFrameTs = performance.now();
  let starTravelZ = 0;
  let warpTravelZ = 0;
  let reactorSpinAngle = 0;
  let autoLandP = 0;
  let rippleP = 0;
  let lastHeatBlend = 0;
  let lastPitchIn = 0;
  let lastHyper = 0;
  let lastHorizRoll = 0;
  let lastDismantle = 0;

  const FINAL_O_SCALE_FACTOR = 0.84;
  const FINAL_O_VERTICAL_OFFSET_PX = 10;
  const oTarget = { cx: 0, cy: 0, size: 64, valid: false };
  const ndcVec = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();

  const projectScreenToWorld = (px, py, zPlane = 0) => {
    ndcVec.set((px / Math.max(1, width)) * 2 - 1, -(py / Math.max(1, height)) * 2 + 1, 0.5);
    ndcVec.unproject(camera);
    tmpDir.copy(ndcVec).sub(camera.position).normalize();
    const dist = (zPlane - camera.position.z) / (Math.abs(tmpDir.z) < 0.0001 ? -0.0001 : tmpDir.z);
    return new THREE.Vector3().copy(camera.position).addScaledVector(tmpDir, dist);
  };

  const powerState = {
    slotLevels: new Array(COIL_COUNT).fill(0),
    coreP: 0,
    statorP: 0,
    ringRimP: 0,
    breath: 0,
  };

  const resize = () => {
    const rect = container.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, lowEnd ? 1.2 : 1.5);
    if (renderer.getPixelRatio() !== nextDpr) renderer.setPixelRatio(nextDpr);
    starfield.mat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (typeof getORect === 'function' && rect.width > 0 && rect.height > 0) {
      const liveRect = getORect();
      if (liveRect && liveRect.width > 0 && liveRect.height > 0) {
        oTarget.cx = liveRect.left - rect.left + liveRect.width * 0.5;
        oTarget.cy = liveRect.top - rect.top + liveRect.height * 0.5;
        oTarget.size = Math.min(liveRect.width, liveRect.height);
        oTarget.valid = true;
      }
    }
  };

  const rMatList = Object.values(rMats);
  const updateRocketOpacity = (op) => {
    const a = clamp(op, 0, 1);
    const vis = a > 0.01;
    for (let i = 0; i < rMatList.length; i += 1) {
      rMatList[i].opacity = a;
    }
    stages.s4Group.visible = vis;
    stages.lmCore.visible = vis;
    stages.lmAdapterSub.visible = vis;
    stages.cmLesSub.visible = vis;
    stages.s2AdapterGroup.visible = vis;
    stages.s2Group.visible = vis;
    stages.interstageGroup.visible = vis;
    stages.s1Group.visible = vis;
    stages.engineGroup.visible = vis;
    stages.finAssemblies.forEach((f) => { f.wrap.visible = vis; });
  };

  const applyFrame = (nowSec) => {
    // Use cached width/height & oTarget updated by resize() / setTargetORect() — ZERO per-frame layout reflow!
    const aspect = width / Math.max(1, height);
    const isPortrait = aspect < 0.72;
    const p = curScrollP;

    // Auto-complete reactor placement into "O" once scrolled into final approach (p >= 0.875)
    // so if a visitor stops scrolling early, the reactor STILL glides flush into "O" before rippling!
    const effP = Math.max(p, autoLandP > 0.001 ? 0.875 + autoLandP * 0.075 : 0);

    // ── 1020vh CINEMATIC CHOREOGRAPHY (Slower pacing + Auto-Land + Reversible Ripple!) ──
    const tiltUpT = easeInOutCubic((p - 0.06) / 0.12);
    const assembleCamT = smoothstep01((p - 0.12) / 0.22);
    const pitchIntoScreenT = easeInOutCubic((p - 0.42) / 0.12);
    const journeyT = smoothstep01((p - 0.44) / 0.24);
    const hyperFactor = smoothstep01((p - 0.43) / 0.07) * (1 - smoothstep01((p - 0.61) / 0.06));
    lastHyper = hyperFactor;
    const standBackUpT = easeInOutCubic((p - 0.65) / 0.09);
    // Stage separation starts after the return flight, and follows timeline progress in both directions.
    const dismantleT = smoothstep01((p - 0.85) / 0.085);
    const horizRollT = easeInOutCubic((p - 0.74) / 0.07);
    lastHorizRoll = horizRollT;
    lastDismantle = dismantleT;
    const frontReturnT = easeInOutCubic((effP - 0.85) / 0.075);
    const landT = easeInOutCubic((effP - 0.86) / 0.085);
    const pitchInto = pitchIntoScreenT * (1 - standBackUpT);
    lastPitchIn = pitchInto;
    const straightLock = 1 - pitchInto;

    // 1. Camera choreography + Hyperdrive FOV punch (34° -> 43° -> 34°!)
    const targetFov = 34 + hyperFactor * 9.0;
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }
    // Aspect-ratio horizontal compensation: preserves identical framing across Mac 16:10, Windows/Linux 16:9, Chromebook 1280x600 & Linux 4:3/5:4!
    const aspectComp = isPortrait ? 1 : clamp(1.60 / Math.max(0.72, aspect), 1.0, 1.55);
    const baseCamZ = (isPortrait ? 10.6 : 8.2) * aspectComp;
    const flightZoom = (isPortrait ? 14.8 : 11.4) * aspectComp;
    const burnFrame = standBackUpT * (1 - horizRollT);
    const camZ =
      baseCamZ +
      assembleCamT * flightZoom -
      Math.sin(journeyT * Math.PI) * 2.2 +
      burnFrame * (isPortrait ? 3.0 : 2.6) -
      frontReturnT * (flightZoom - 1.8) -
      landT * 0.2;
    const camX = curPx * 0.10 * (1 - pitchInto) * (1 - landT);
    const camY = 0.04 + curPy * 0.06 * (1 - pitchInto) * (1 - landT);

    camera.position.set(camX, camY, camZ);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);

    // 2. Minimal single white glowing halo ring frames front reactor at Beat 0, expands & fades on tilt-up
    const ringFade = 1 - smoothstep01((p - 0.06) / 0.12);
    studioRing.ringGroup.position.set(0, 0.0, -1.75 - tiltUpT * 2.6);
    studioRing.ringGroup.scale.setScalar((isPortrait ? 0.78 : 0.98) * (1 + tiltUpT * 0.38));
    studioRing.setOpacity(powerState.ringRimP * ringFade);

    // 3. Stars, Nebula, Milky Way & Aurora Borealis LIVE throughout entire hero (ZERO jitter via continuous accumulators!)
    const spaceEnvIn = 0.28 + smoothstep01((p - 0.08) / 0.28) * 0.72;
    const planetsVis = smoothstep01((p - 0.36) / 0.14) * (1 - smoothstep01((p - 0.64) / 0.11));
    // Aurora & Nebula stay gracefully luminous behind TECHNOVATION!
    const auroraVis = smoothstep01((p - 0.10) / 0.28) * (1 - 0.38 * smoothstep01((p - 0.68) / 0.16));
    const nebulaVis = spaceEnvIn * (1 - 0.42 * smoothstep01((p - 0.68) / 0.16));
    const milkyVis = smoothstep01((p - 0.28) / 0.18) * (1 - 0.48 * smoothstep01((p - 0.68) / 0.16));

    starfield.mat.uniforms.uOpacity.value = 0.86 + hyperFactor * 0.14;
    starfield.mat.uniforms.uTime.value = nowSec;
    starfield.mat.uniforms.uTravelZ.value = starTravelZ;
    horizonPlane.visible = planetsVis > 0.01;
    horizonMat.uniforms.uOpacity.value = planetsVis * 0.24;

    // Hyperdrive radial light-year streak tunnel rushing past rocket & camera!
    hyperdrive.lines.visible = hyperFactor > 0.01;
    hyperdrive.mat.uniforms.uOpacity.value = hyperFactor * 0.82;
    hyperdrive.mat.uniforms.uWarpZ.value = warpTravelZ;
    hyperdrive.mat.uniforms.uStretch.value = 0.35 + hyperFactor * 16.0;

    // Pure pitch-black obsidian background + faint side aurora & nebula wisps (center Milky Way band removed for clean dark vibe!)
    spaceJourney.group.visible = true;
    spaceJourney.nebulaMesh.visible = nebulaVis > 0.01;
    spaceJourney.nebulaMat.opacity = nebulaVis * 0.56;
    spaceJourney.nebulaMesh.position.x = Math.sin(nowSec * 0.06) * 1.4;
    spaceJourney.milkyMesh.visible = false;
    spaceJourney.milkyMat.opacity = 0;
    const auroraShow = auroraVis > 0.01;
    spaceJourney.auroraL.visible = auroraShow;
    spaceJourney.auroraR.visible = auroraShow;
    spaceJourney.auroraUniforms.uOpacity.value = auroraVis * 0.68;
    spaceJourney.auroraUniforms.uTime.value = nowSec;
    spaceJourney.planetGroup.visible = planetsVis > 0.01;
    spaceJourney.moonMesh.visible = planetsVis > 0.01;
    spaceJourney.planetMat.uniforms.uOpacity.value = planetsVis * 0.96;
    spaceJourney.ringMat.uniforms.uOpacity.value = planetsVis * 0.92;
    // Hyperdrive planet flyby: BOTH ringed gas giant & cratered moon rush past camera & flare outward radially!
    const flybyT = smoothstep01((p - 0.42) / 0.24);
    const flybyBoost = flybyT * flybyT;
    spaceJourney.planetGroup.position.set(
      -14.2 - flybyBoost * 15.5,
      6.4 + flybyBoost * 5.2,
      -44 + flybyT * 36
    );
    spaceJourney.planetGroup.rotation.y = nowSec * 0.04 + flybyT * 0.35;
    spaceJourney.moonMat.uniforms.uOpacity.value = planetsVis * 0.96;
    spaceJourney.moonMesh.position.set(
      10.6 + flybyBoost * 12.8,
      -3.2 - flybyBoost * 4.8,
      -32 + flybyT * 30
    );
    spaceJourney.moonMesh.rotation.y = nowSec * 0.08 + flybyT * 0.45;

    // 4. Exact pixel-projected "O" landing coordinates inside enlarged brushed-titanium Space Grotesk TECHN[◎]VATION
    let worldOX = 0;
    let worldOY = 0;
    let dockedWorldOY = 0;
    let worldOScale = 0.3;
    if (oTarget.valid) {
      const wp = projectScreenToWorld(oTarget.cx, oTarget.cy, 0);
      worldOX = wp.x;
      worldOY = wp.y;
      dockedWorldOY = projectScreenToWorld(
        oTarget.cx,
        oTarget.cy - FINAL_O_VERTICAL_OFFSET_PX,
        0
      ).y;
      const wpEdge = projectScreenToWorld(oTarget.cx + oTarget.size * 0.5, oTarget.cy, 0);
      const targetRadius = Math.max(0.08, Math.abs(wpEdge.x - wp.x));
      worldOScale = (targetRadius / 1.22) * (isPortrait ? 0.96 : 0.98) * FINAL_O_SCALE_FACTOR;
    }

    // Weightless zero-G magnetic float damped smoothly to 0 on landing
    const floatWeight = 1 - landT;
    const floatBob = Math.sin(nowSec * 1.15) * 0.09 * floatWeight;
    const floatRoll = Math.sin(nowSec * 0.72) * 0.018 * floatWeight;

    const startScale = isPortrait ? 0.84 : 1.02;
    const buildScale = isPortrait ? 0.56 : 0.72;
    const hoverScale = startScale * (1 - assembleCamT) + buildScale * assembleCamT;
    const finalScale = hoverScale * (1 - landT) + worldOScale * landT;

    // Continuous tangent-aligned fly-by (p = 0.54..0.80):
    // Local +Y is the rocket nosecone! Using a quaternion derived from the curve's velocity tangent
    // guarantees the nose ALWAYS leads the motion (no sideways strafing, no upright vertical flip).
    const evalFlyByPos = (pp) => {
      const jt = smoothstep01((pp - 0.44) / 0.24);
      const cr = smoothstep01((pp - 0.54) / 0.13);
      const sl = smoothstep01((pp - 0.67) / 0.13);
      const zVal = -Math.sin(jt * Math.PI) * (isPortrait ? 4.8 : 7.8);
      const rightX = (isPortrait ? 2.6 : 4.6) * cr * (1 - sl);
      const leftX = -(isPortrait ? 0.5 : 0.8) * Math.sin(sl * Math.PI);
      return { x: rightX + leftX, y: 0, z: zVal };
    };

    // Three-phase cinematic fly-by with tilt-first exit & ~1s off-screen dwell (14s auto-scroll -> 0.075 ≈ 1.05s):
    //  Phase A (0.52..0.64): Bank/tilt RIGHT first, then accelerate X-translation off the right edge.
    //  Phase B (0.64..0.715): ~1.05s off-screen dwell outside right edge, pre-oriented for leftward flight.
    //  Phase C (0.715..0.85): Re-enter briskly from right pointing LEFT (-X), decelerating smoothly into #arOSlot.
    const bankT = smoothstep01((p - 0.52) / 0.065);
    const moveRightT = easeInOutCubic((p - 0.555) / 0.085);
    const reenterLinear = clamp((p - 0.715) / 0.135, 0, 1);
    const reenterT = easeOutQuart(reenterLinear);
    const inExitPhase = p >= 0.52 && p < 0.64;
    const inDwellPhase = p >= 0.64 && p < 0.715;
    const inReenterPhase = p >= 0.715 && dismantleT < 0.99;

    const buildYaw = easeInOutCubic((p - 0.14) / 0.28) * Math.PI;
    const offscreenRightX = isPortrait ? 12.0 : 17.5;
    const exitTargetX = offscreenRightX + Math.max(3.5, aspect * 2.2);

    let vx;
    let vy;
    let vz;

    if (inExitPhase) {
      vz = -Math.sin(journeyT * Math.PI) * (isPortrait ? 4.8 : 7.8);
      // Tilt/bank visibly establishes heading FIRST before significant X-translation begins
      vx = Math.pow(moveRightT, 1.5) * exitTargetX;
      vy = floatBob * straightLock;
      rocketVehicle.position.set(vx, vy, vz);
      rocketVehicle.scale.setScalar(finalScale);

      const qFwd = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(-pitchIntoScreenT * (Math.PI * 0.44), buildYaw, floatRoll * straightLock)
      );
      const qExitDir = new THREE.Vector3(0.92 * bankT, 0, -Math.max(0.24, 1 - bankT * 0.74)).normalize();
      const qExit = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), qExitDir);
      qFwd.slerp(qExit, bankT);
      rocketVehicle.quaternion.copy(qFwd);
    } else if (inDwellPhase) {
      // Hold completely outside right camera bounds, pre-oriented for seamless horizontal re-entry
      vz = 0;
      vx = offscreenRightX;
      vy = worldOY;
      rocketVehicle.position.set(vx, vy, vz);
      rocketVehicle.scale.setScalar(finalScale);
      rocketVehicle.rotation.set(0, 0, Math.PI * 0.5);
    } else if (inReenterPhase) {
      vz = 0;
      vx = offscreenRightX * (1 - reenterT) + worldOX * reenterT;
      vy = worldOY;
      rocketVehicle.position.set(vx, vy, vz);
      rocketVehicle.scale.setScalar(finalScale);
      // Single deterministic shortest-path quaternion slerp from detached horizontal to upright "O"
      const dockT = easeOutCubic(frontReturnT);
      const qDetach = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI * 0.5));
      const qFinal = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0));
      if (qDetach.dot(qFinal) < 0) qFinal.set(-qFinal.x, -qFinal.y, -qFinal.z, -qFinal.w);
      rocketVehicle.quaternion.copy(qDetach).slerp(qFinal, dockT);
    } else {
      vz = -Math.sin(journeyT * Math.PI) * (isPortrait ? 4.8 : 7.8) * (1 - landT);
      vx = worldOX * landT;
      const centerLift = buildScale * 1.48 * assembleCamT * (1 - pitchIntoScreenT) * (1 - frontReturnT);
      vy = (centerLift + floatBob * straightLock) * (1 - landT) + dockedWorldOY * landT;
      rocketVehicle.position.set(vx, vy, vz);
      rocketVehicle.scale.setScalar(finalScale);
      if (frontReturnT > 0.001) {
        // Exact same shortest-path slerp target as inReenterPhase -> zero branch-switch jump
        const dockT = easeOutCubic(frontReturnT);
        const qDetach = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI * 0.5));
        const qFinal = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0));
        if (qDetach.dot(qFinal) < 0) qFinal.set(-qFinal.x, -qFinal.y, -qFinal.z, -qFinal.w);
        rocketVehicle.quaternion.copy(qDetach).slerp(qFinal, dockT);
      } else {
        const pitch = -pitchIntoScreenT * (Math.PI * 0.44) + curPy * 0.025 * straightLock * (1 - landT);
        const yaw = buildYaw + curPx * 0.08 * straightLock * (1 - landT);
        const roll = floatRoll * straightLock;
        rocketVehicle.rotation.set(pitch, yaw, roll);
      }
    }

    if (typeof onWake === 'function') {
      const hostRect = container.getBoundingClientRect();
      if (inReenterPhase && p >= 0.72 && dismantleT < 0.08) {
        // Phase A: right-to-left entry across VATION
        const wakeWorld = rocketVehicle.position.clone().project(camera);
        const wx = hostRect.left + (wakeWorld.x * 0.5 + 0.5) * width;
        const wy = hostRect.top + (-wakeWorld.y * 0.5 + 0.5) * height;
        onWake({ active: true, target: 'VATION', x: wx, y: wy });
      } else if (dismantleT >= 0.08 && dismantleT < 0.98 && stages.s4Group) {
        // Phase B: track live world position of departing front nosecone across TECHN
        const noseWorld = new THREE.Vector3();
        stages.s4Group.getWorldPosition(noseWorld);
        noseWorld.project(camera);
        const wx = hostRect.left + (noseWorld.x * 0.5 + 0.5) * width;
        const wy = hostRect.top + (-noseWorld.y * 0.5 + 0.5) * height;
        if (wx > hostRect.left - 120) {
          onWake({ active: true, target: 'TECHN', x: wx, y: wy });
        } else {
          onWake({ active: false, target: 'ALL' });
        }
      } else {
        onWake({ active: false, target: 'ALL' });
      }
    }

    // Beat 0: Front face straight at us (PI/2)! Beat 1..6: Vertical along rocket spine (0)! Beat 7: Front face into "O" (PI/2)!
    const baseHeadTilt = (Math.PI / 2) * (1 - tiltUpT);
    headPivot.rotation.x = baseHeadTilt + frontReturnT * (Math.PI / 2) + curPy * 0.025 * (1 - tiltUpT);

    // Arc Reactor rotates ONLY when showing its face standalone (p < 0.07 OR landed p >= 0.89), 100% LOCKED RIGID inside rocket!
    head.rotation.y = reactorSpinAngle;

    // Solid concrete vertical turbine cage deploys as reactor tilts vertical (0.09..0.17), retracts cleanly after horizontal separation (0.83..0.88)
    const cageDeploy = easeOutQuart((p - 0.09) / 0.08);
    const cageRetract = easeInOutCubic((p - 0.83) / 0.05);
    const cageFactor = clamp(cageDeploy * (1 - cageRetract), 0, 1);
    const cageVis = cageFactor > 0.04;
    verticalCage.visible = cageVis;
    verticalCage.scale.set(1, Math.max(0.04, cageFactor), 1);
    verticalCage.position.y = (1 - cageFactor) * 0.18;
    cageMats.glow.uniforms.uOpacity.value = cageVis ? clamp(powerState.coreP * 0.98, 0, 1.0) : 0;

    // 6. STAGGERED 9-PIECE ASSEMBLY (0.14..0.44) + WORLD-SPACE SECTION SEPARATION (0.85..0.935)!
    const s2AdIn = easeInOutCubic((p - 0.14) / 0.10);
    const s4In = easeInOutCubic((p - 0.17) / 0.10);
    const s2In = easeInOutCubic((p - 0.20) / 0.10);
    const isIn = easeInOutCubic((p - 0.23) / 0.10);
    const s1In = easeInOutCubic((p - 0.26) / 0.10);
    const lmIn = easeInOutCubic((p - 0.28) / 0.09);
    const finIn = easeOutQuart((p - 0.31) / 0.09);
    const engIn = easeInOutCubic((p - 0.32) / 0.10);
    const slaIn = easeInOutCubic((p - 0.34) / 0.09);
    const cmIn = easeInOutCubic((p - 0.36) / 0.08);

    const partsVis = p > 0.12 && dismantleT < 0.99;
    // Two-phase intact nose exit:
    //  1) Cold detach (0.00 -> 0.22): intact nose slides cleanly clear of Arc Reactor with ZERO flame.
    //  2) J-2 Ignition & boost (0.18 -> 1.00): cryo-blue upper-stage plume fires & rockets nose straight off LEFT!
    const coldDrift = easeOutQuart(Math.min(1, dismantleT / 0.26)) * 2.2;
    const burnU = Math.max(0, (dismantleT - 0.18) / 0.82);
    const burnDist = Math.pow(burnU, 2.05) * 30.0;
    const noseFlyOffset = coldDrift + burnDist;
    const noseIgnite = smoothstep01((dismantleT - 0.16) / 0.08) * (1 - smoothstep01((dismantleT - 0.94) / 0.06));
    const sepBack = dismantleT * 20.5;
    const dropGravity = dismantleT * dismantleT * 18.0;

    if (sectionsDetached && dismantleT <= 0) {
      frontSectionGroups.forEach((group) => rocketVehicle.attach(group));
      rearSectionGroups.forEach((group) => rocketVehicle.attach(group));
      detachedFrontSection.position.set(0, 0, 0);
      detachedRearSection.position.set(0, 0, 0);
      sectionsDetached = false;
    }

    if (!sectionsDetached) {
      stages.s4Group.position.set(0, (1 - s4In) * 4.4 + noseFlyOffset, 0);
      stages.s4Group.rotation.z = 0;
      stages.lmCore.position.set(0, (1 - lmIn) * 3.6 + noseFlyOffset, 0);
      stages.lmCore.rotation.z = 0;
      stages.lmAdapterSub.position.set(0, (1 - slaIn) * 5.2 + noseFlyOffset, 0);
      stages.lmAdapterSub.rotation.z = 0;
      stages.cmLesSub.position.set(0, (1 - cmIn) * 6.6 + noseFlyOffset, 0);
      stages.cmLesSub.rotation.z = 0;
    } else {
      detachedFrontSection.position.x = -(noseFlyOffset - detachedNoseOffset) * detachedScale;
      detachedRearSection.position.set(
        (sepBack - detachedSepBack) * detachedScale,
        -(dropGravity - detachedDropGravity) * detachedScale,
        0
      );
      const dismantleDelta = dismantleT - detachedDismantleT;
      detachedRearRotations.forEach(({ group, initial, axis, delta, factor }) => {
        delta.setFromAxisAngle(axis, -dismantleDelta * factor);
        group.quaternion.copy(initial).multiply(delta);
      });
    }

    // Reveal J-2 nozzle cleanly once clear of Arc Reactor, then blast cryo-blue Mach-diamond thrust!
    stages.nosePlumeRig.bell.visible = partsVis && dismantleT > 0.04;
    stages.nosePlumeRig.group.visible = partsVis && noseIgnite > 0.01;
    stages.nosePlumeRig.innerMat.uniforms.uPower.value = noseIgnite;
    stages.nosePlumeRig.innerMat.uniforms.uTime.value = nowSec;
    stages.nosePlumeRig.sleeveMat.uniforms.uPower.value = noseIgnite;
    stages.nosePlumeRig.sleeveMat.uniforms.uTime.value = nowSec;
    stages.nosePlumeRig.exitGlowMat.uniforms.uPower.value = noseIgnite;
    stages.nosePlumeRig.exitGlowMat.uniforms.uTime.value = nowSec;
    stages.nosePlumeRig.light.intensity = noseIgnite * (7.2 + 1.4 * Math.sin(nowSec * 40.0));

    if (!sectionsDetached) {
      stages.s2AdapterGroup.position.set(-dropGravity * 0.72, -(1 - s2AdIn) * 3.8 - sepBack * 0.68, 0);
      stages.s2AdapterGroup.rotation.z = -dismantleT * 0.22;
      stages.s2Group.position.set(-dropGravity * 0.84, -(1 - s2In) * 5.6 - sepBack * 0.88, 0);
      stages.s2Group.rotation.z = -dismantleT * 0.30;
      stages.interstageGroup.position.set(-dropGravity * 0.94, -(1 - isIn) * 6.4 - sepBack * 1.02, 0);
      stages.interstageGroup.rotation.z = -dismantleT * 0.36;
      stages.s1Group.position.set(-dropGravity * 1.08, -(1 - s1In) * 7.8 - sepBack * 1.24, 0);
      stages.s1Group.rotation.z = -dismantleT * 0.44;
      stages.engineGroup.position.set(-dropGravity * 1.16, -(1 - engIn) * 6.2 - sepBack * 1.38, 0);
      stages.engineGroup.rotation.z = -dismantleT * 0.48;
    }

    if (!sectionsDetached && dismantleT > 0) {
      detachedDismantleT = dismantleT;
      detachedNoseOffset = noseFlyOffset;
      detachedSepBack = sepBack;
      detachedDropGravity = dropGravity;
      detachedScale = finalScale;
      frontSectionGroups.forEach((group) => detachedFrontSection.attach(group));
      rearSectionGroups.forEach((group) => detachedRearSection.attach(group));
      detachedRearRotations.forEach(({ group, initial }) => initial.copy(group.quaternion));
      sectionsDetached = true;
    }
    stages.finAssemblies.forEach((f) => {
      f.wrap.position.set(0, 0, 0);
      f.wrap.rotation.z = 0;
      f.inner.position.set(1.20 + (1 - finIn) * 3.2, -6.92 - (1 - finIn) * 1.4, 0);
    });
    const legsDeploy = easeInOutCubic((p - 0.68) / 0.06) * (1 - horizRollT);
    stages.legPivots.forEach((lp) => { lp.rotation.z = -legsDeploy * 1.02; });

    const bodyAlpha = partsVis ? smoothstep01((p - 0.13) / 0.06) : 0;
    updateRocketOpacity(bodyAlpha);

    // ULTRA-REALISTIC DUAL-MODE FLAME (exact v13 flame — cuts out cleanly before horizontal roll!)
    const plumePower = smoothstep01((p - 0.40) / 0.06) * (1 - smoothstep01((p - 0.74) / 0.04));
    const heatBlend = smoothstep01((p - 0.62) / 0.09);
    lastHeatBlend = heatBlend;
    stages.plumeRig.innerMat.uniforms.uPower.value = plumePower;
    stages.plumeRig.innerMat.uniforms.uTime.value = nowSec;
    stages.plumeRig.innerMat.uniforms.uHeatBlend.value = heatBlend;
    stages.plumeRig.sleeveMat.uniforms.uPower.value = plumePower;
    stages.plumeRig.sleeveMat.uniforms.uTime.value = nowSec;
    stages.plumeRig.sleeveMat.uniforms.uHeatBlend.value = heatBlend;
    if (stages.plumeRig.exitGlowMat) {
      stages.plumeRig.exitGlowMat.uniforms.uPower.value = plumePower;
      stages.plumeRig.exitGlowMat.uniforms.uTime.value = nowSec;
      stages.plumeRig.exitGlowMat.uniforms.uHeatBlend.value = heatBlend;
    }
    stages.plumeRig.group.visible = plumePower > 0.01 && partsVis;
    const plumeFlicker = 0.88 + 0.12 * Math.sin(nowSec * 38.0);
    stages.plumeRig.plumeLight.intensity = plumePower * (5.2 + heatBlend * 4.0) * plumeFlicker;
    stages.plumeRig.plumeLight.color.setHex(heatBlend > 0.45 ? 0xff7b1f : 0x6ac8ff);

    // 7. Subtle exhaust wake strictly during active rocket burn (exact v13 wake, zero lingering smoke!)
    const smokeAscent = smoothstep01((p - 0.44) / 0.07) * (1 - smoothstep01((p - 0.74) / 0.04));
    smokePool.group.visible = smokeAscent > 0.01;
    if (smokeAscent > 0.01) {
      smokePool.puffs.forEach((pf) => {
        const cycle = (pf.phase + nowSec * 0.48) % 1;
        const x = vx + pf.side * cycle * 0.38 * pf.spread;
        const y = vy - 7.8 * finalScale * (1 - pitchInto * 0.6) - cycle * 3.4;
        const z = vz + pitchInto * (2.6 + cycle * 4.2);
        const sc = pf.baseScale * 0.48 * (0.5 + cycle * 1.25);
        pf.sprite.position.set(x, y, z);
        pf.sprite.scale.set(sc, sc, 1);
        pf.mat.color.setHex(heatBlend > 0.45 ? 0xffb380 : 0x9cd0ff);
        pf.mat.opacity = (1 - cycle) * smokeAscent * 0.18;
      });
    }

    // 8. BI-DIRECTIONAL AUTO-COMPLETING SHOCKWAVE DUST RIPPLE!
    // Forward (p >= 0.875): reactor auto-places flush into "O", ripple expands (0 -> 1) unmasking TECHNOVATION strictly inside ring.
    // Backward (p < 0.865): ripple REWINDS smoothly (1 -> 0), contracting the circular boundary back into the "O" (zero snap pop!).
    const dustScale = isPortrait ? 0.62 : 1.0;
    const dp = clamp(rippleP, 0, 1);
    const waveCompleted = dp >= 0.999 && p >= 0.865;
    const dustOp = waveCompleted || dp <= 0.004
      ? 0
      : Math.sin(Math.min(1, dp / 0.14) * Math.PI * 0.5) * (1 - smoothstep01((dp - 0.42) / 0.58));

    const frontNorm = 0.06 + dp * 0.88;
    const worldRippleR = 2.8 * dustScale * frontNorm;

    if (dustOp > 0.004) {
      dustRipple.mesh.visible = true;
      dustRipple.mesh.position.set(worldOX, worldOY, -0.15);
      dustRipple.mesh.scale.setScalar(dustScale);
      dustRipple.mat.uniforms.uProgress.value = dp;
      dustRipple.mat.uniforms.uOpacity.value = dustOp;
    } else {
      dustRipple.mesh.visible = false;
      dustRipple.mat.uniforms.uOpacity.value = 0;
    }

    if (typeof onShockwave === 'function') {
      if (waveCompleted) {
        onShockwave({ active: false, completed: true, cx: oTarget.cx, cy: oTarget.cy, radiusPx: 9999, dp: 1 });
      } else if (dp > 0.004) {
        // Project exact 3D shockwave circle crest -> CSS px so letters appear/retract STRICTLY inside the dust ripple ring!
        const pCenter = new THREE.Vector3(worldOX, worldOY, -0.15).project(camera);
        const pEdge = new THREE.Vector3(worldOX + worldRippleR, worldOY, -0.15).project(camera);
        const cxPx = ((pCenter.x + 1) * 0.5) * width;
        const cyPx = ((-pCenter.y + 1) * 0.5) * height;
        const rPx = Math.max(0, Math.abs((((pEdge.x + 1) * 0.5) * width) - cxPx));
        onShockwave({ active: true, completed: false, cx: cxPx, cy: cyPx, radiusPx: rPx, dp });
      } else {
        onShockwave({ active: false, completed: false, cx: oTarget.cx, cy: oTarget.cy, radiusPx: 0, dp: 0 });
      }
    }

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

    coreGlowSprite.material.opacity = clamp(coreP * 0.14 * (1 + breath * 0.05), 0, 0.16);
    coreGlowSprite.scale.setScalar(1.25 + coreP * 0.40 + breath * 0.03);
    nLogoMat.opacity = clamp(0.22 + coreP * 0.76, 0.22, 0.98);
    nInnerHalo.material.opacity = clamp(coreP * 0.68 * (1 + breath * 0.06), 0, 0.76);

    const internalPower = avgSlot * 0.65 + coreP * 0.35;
    faceLight.intensity = internalPower * 7.2 * (1 + breath * 0.05);
    underGlowLight.intensity = internalPower * (1 - tiltUpT) * 3.2 * (1 + breath * 0.04);
    rearGlowRing.material.opacity = internalPower * (cageVis ? 0 : 0.25);

    const activeRim = Math.max(ringRimP * ringFade, smoothstep01((p - 0.10) / 0.24) * 0.30);
    const rocketLit = smoothstep01((p - 0.08) / 0.16) * (1 - smoothstep01((p - 0.84) / 0.05));
    rocketRimRight.intensity = rocketLit * 1.48;
    rocketRimLeft.intensity = rocketLit * 1.02;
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

  const renderLoop = (now) => {
    rafId = 0;
    if (disposed || !isActive) return;
    const dt = Math.min(0.05, Math.max(0.004, (now - lastFrameTs) * 0.001));
    lastFrameTs = now;
    simTime += dt;

    curPx += (targetPx - curPx) * 0.085;
    curPy += (targetPy - curPy) * 0.085;
    // Slew-capped damping governor: prevents wild flicks from blinking past the rocket while staying responsive!
    const rawStep = (targetScrollP - curScrollP) * 0.11;
    const maxStep = dt * 0.58;
    curScrollP += clamp(rawStep, -maxStep, maxStep);
    if (Math.abs(targetScrollP - curScrollP) < 0.0004) curScrollP = targetScrollP;

    // Auto-place Arc Reactor flush into "O" once visitor enters landing zone (p >= 0.875) & reversibly rewind on scroll-back (< 0.865)!
    if (curScrollP >= 0.875) {
      autoLandP = Math.min(1, autoLandP + dt / 0.58);
      if (autoLandP >= 0.86 || curScrollP >= 0.91) {
        rippleP = Math.min(1, rippleP + dt / 2.40);
      }
    } else if (curScrollP < 0.865) {
      rippleP = Math.max(0, rippleP - dt * 1.45);
      // Wait for ripple to mostly close before pulling the Arc Reactor back out of the "O"!
      if (rippleP < 0.25) {
        autoLandP = Math.max(0, autoLandP - dt * 2.2);
      }
    }

    // Continuous velocity-integrated star & hyperdrive drift (zero jump, zero jitter across entire scroll!)
    const hVel = smoothstep01((curScrollP - 0.43) / 0.07) * (1 - smoothstep01((curScrollP - 0.61) / 0.06));
    starTravelZ += dt * (0.55 + hVel * 38.0);
    warpTravelZ += dt * (2.0 + hVel * 68.0);

    // Rotate Arc Reactor face ONLY once placed inside the "O" slot (autoLandP >= 0.95); strictly locked everywhere else!
    const isPlacedInO = autoLandP >= 0.95 && curScrollP >= 0.87;
    if (isPlacedInO) {
      reactorSpinAngle += dt * ((Math.PI * 2) / 16.0);
    } else {
      const stepSym = (Math.PI * 2) / COIL_COUNT;
      const snapped = Math.round(reactorSpinAngle / stepSym) * stepSym;
      reactorSpinAngle += (snapped - reactorSpinAngle) * Math.min(1, dt * 8.0);
    }

    applyFrame(simTime);
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(renderLoop);
  };

  const startLoop = () => {
    if (disposed || !isActive || rafId) return;
    lastFrameTs = performance.now();
    rafId = requestAnimationFrame(renderLoop);
  };

  resize();
  applyFrame(0);
  renderer.render(scene, camera);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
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
    startLoop();
    if (typeof onReady === 'function') onReady();
  });

  return {
    setPowerState(next = {}) {
      if (Array.isArray(next.slotLevels)) {
        for (let i = 0; i < COIL_COUNT; i += 1) {
          powerState.slotLevels[i] = next.slotLevels[i] ?? 0;
        }
      }
      if (typeof next.coreP === 'number') powerState.coreP = next.coreP;
      if (typeof next.statorP === 'number') powerState.statorP = next.statorP;
      if (typeof next.ringRimP === 'number') powerState.ringRimP = next.ringRimP;
      if (typeof next.breath === 'number') powerState.breath = next.breath;
    },
    setPointer(nx, ny) {
      if (lowEnd) return;
      targetPx = clamp(nx, -1, 1);
      targetPy = clamp(ny, -1, 1);
    },
    setScrollProgress(p, immediate = false) {
      targetScrollP = clamp(p, 0, 1);
      if (immediate) curScrollP = targetScrollP;
    },
    setTargetORect(rect) {
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const hostRect = container.getBoundingClientRect();
      oTarget.cx = rect.left - hostRect.left + rect.width * 0.5;
      oTarget.cy = rect.top - hostRect.top + rect.height * 0.5;
      oTarget.size = Math.min(rect.width, rect.height);
      oTarget.valid = true;
    },
    setActive(active) {
      const next = Boolean(active);
      if (next === isActive) return;
      isActive = next;
      if (isActive) startLoop();
      else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    getMetrics() {
      const pCheck = rocketVehicle.position.clone().project(camera);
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
        dustActive: dustRipple.mesh.visible,
        dustProgress: Number(rippleP.toFixed(3)),
        autoLandP: Number(autoLandP.toFixed(3)),
        heatBlend: Number(lastHeatBlend.toFixed(2)),
        pitchInto: Number(lastPitchIn.toFixed(2)),
        reactorSpinDeg: Number(((head.rotation.y * 180) / Math.PI % 360).toFixed(1)),
        nLogoRotDeg: Number(((nCenterGroup.rotation.y * 180) / Math.PI).toFixed(1)),
        auroraOpacity: Number(spaceJourney.auroraUniforms.uOpacity.value.toFixed(2)),
        nebulaOpacity: Number(spaceJourney.nebulaMat.opacity.toFixed(2)),
        starsOpacity: Number(starfield.mat.uniforms.uOpacity.value.toFixed(2)),
        hyperFactor: Number(lastHyper.toFixed(2)),
        horizRoll: Number(lastHorizRoll.toFixed(2)),
        dismantle: Number(lastDismantle.toFixed(2)),
        fov: Number(camera.fov.toFixed(1)),
        lowEnd,
      };
    },
    dispose() {
      disposed = true;
      isActive = false;
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      textures.forEach((t) => t.dispose());
      horizonMat.dispose();
      starfield.mat.dispose();
      spaceJourney.nebulaMat.dispose();
      spaceJourney.milkyMat.dispose();
      spaceJourney.auroraMat.dispose();
      spaceJourney.planetMat.dispose();
      spaceJourney.ringMat.dispose();
      spaceJourney.moonMat.dispose();
      hyperdrive.mat.dispose();
      nCrystalSheenMat.dispose();
      stages.plumeRig.exitGlowMat?.dispose();
      dustRipple.mat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
