import * as THREE from 'three';
import { isLowEndDevice, clamp, easeInOutCubic, smoothstep } from '../utils/device';

const DOOR_SECTORS = 8;
const GATE_W = 10.6667; // exact 16:9 matching hero-bulkhead-gate.jpg (1344x756)
const GATE_H = 6.0;
const REACTOR_RADIUS_UV = 0.431; // measured outer coil circle on 1024x1024 hero-reactor-mark1.jpg
const REACTOR_CENTER_U = 0.5;
const REACTOR_CENTER_V = 0.5;

function createSoftGlowTex(stops, size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx * 0.94);
  stops.forEach(([off, col]) => g.addColorStop(off, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Alpha-safe soft circular feather mask for the photographed Mark 1 reactor silhouette. */
function createCircularEdgeAlphaMap() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  const g = ctx.createRadialGradient(cx, cx, size * 0.478, cx, cx, size * 0.50);
  g.addColorStop(0.0, '#fff');
  g.addColorStop(0.65, '#fff');
  g.addColorStop(1.0, '#000');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cx, size * 0.50, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(canvas);
}

/** Sculpted studio reflection environment: rich directional copper & gunmetal glints, zero center glare dot. */
function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x090b10);

  const geo = new THREE.PlaneGeometry(1, 1);
  const panels = [];
  const addPanel = (color, pos, scale) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 0, 0);
    m.scale.set(scale[0], scale[1], 1);
    envScene.add(m);
    panels.push(m);
  };

  // Wide angled top-left silver key softbox (gives crisp copper/steel gradients across the dish, no center spot)
  addPanel(new THREE.Color(2.4, 2.5, 2.8), [-2.2, 4.8, 3.8], [9.0, 2.8]);
  // Saturated sapphire-blue side strip (left)
  addPanel(new THREE.Color(0.24, 1.05, 2.65), [-6.0, 1.4, 2.6], [3.6, 5.6]);
  // Saturated molten orange-amber side strip (right)
  addPanel(new THREE.Color(2.8, 0.96, 0.22), [6.0, -0.8, 2.6], [3.6, 5.6]);
  // Soft cool-steel lower kick so bottom rivets, bevels & copper coils remain legible
  addPanel(new THREE.Color(1.05, 1.18, 1.38), [0, -4.8, 3.2], [8.0, 2.0]);

  const target = pmrem.fromScene(envScene, 0.03);
  geo.dispose();
  panels.forEach((m) => m.material.dispose());
  pmrem.dispose();
  return target;
}

/**
 * Baked crevice Ambient Occlusion + subtle directional chiaroscuro dish mask
 * overlaid strictly on the metal layer (below plasma glow!) to turn flat photographic metal
 * into deeply sculpted 3D machined gunmetal with crisp recessed shadow grooves.
 */
function createReactorDepthAOMap() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle concentric machined groove shadows (outer rim lip, coil seat, perf bezel seam, bore depth)
  const ao = ctx.createRadialGradient(cx, cy, 0, cx, cy, cx);
  ao.addColorStop(0.00, 'rgba(2, 5, 10, 0.58)');
  ao.addColorStop(0.09, 'rgba(2, 5, 10, 0.24)');
  ao.addColorStop(0.22, 'rgba(0, 0, 0, 0.0)');
  ao.addColorStop(0.36, 'rgba(2, 4, 8, 0.34)');
  ao.addColorStop(0.42, 'rgba(0, 0, 0, 0.04)');
  ao.addColorStop(0.60, 'rgba(2, 4, 8, 0.28)');
  ao.addColorStop(0.68, 'rgba(0, 0, 0, 0.0)');
  ao.addColorStop(0.86, 'rgba(2, 4, 8, 0.16)');
  ao.addColorStop(0.97, 'rgba(2, 3, 6, 0.62)');
  ao.addColorStop(1.00, 'rgba(0, 0, 0, 0.88)');
  ctx.fillStyle = ao;
  ctx.beginPath();
  ctx.arc(cx, cy, cx, 0, Math.PI * 2);
  ctx.fill();

  // Gentle diagonal top-left key -> bottom-right cinema shadow falloff across the reactor dish
  const keyGrad = ctx.createLinearGradient(0, 0, size, size);
  keyGrad.addColorStop(0.00, 'rgba(0, 0, 0, 0.00)');
  keyGrad.addColorStop(0.46, 'rgba(0, 0, 0, 0.06)');
  keyGrad.addColorStop(0.76, 'rgba(2, 4, 9, 0.36)');
  keyGrad.addColorStop(1.00, 'rgba(2, 4, 9, 0.62)');
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = keyGrad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function smoothstepJS(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Splits hero-reactor-mark1.jpg into:
 * - baseTex: unpowered physical Mark 1 hardware (blue plasma crushed to dark smoked sapphire glass,
 *   while 100% of copper wire strands, titanium scratches, hex bolts & chrome bezel stay untouched!)
 * - glowTex: pure blue/cyan emissive plasma mask ONLY (zero gray metal, zero copper blowout!)
 * - bumpTex: crisp luminance relief map for real-time grazing specular highlights
 */
function splitReactorPowerMaps(image) {
  const w = image.width || 1024;
  const h = image.height || 1024;
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = w;
  baseCanvas.height = h;
  const bCtx = baseCanvas.getContext('2d');
  bCtx.drawImage(image, 0, 0, w, h);
  const src = bCtx.getImageData(0, 0, w, h);
  const bd = src.data;

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = w;
  glowCanvas.height = h;
  const gCtx = glowCanvas.getContext('2d');
  const gImg = gCtx.createImageData(w, h);
  const gd = gImg.data;

  const bw = Math.min(512, w);
  const bh = Math.min(512, h);
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = bw;
  bumpCanvas.height = bh;
  const buCtx = bumpCanvas.getContext('2d');
  buCtx.drawImage(image, 0, 0, bw, bh);
  const buImg = buCtx.getImageData(0, 0, bw, bh);
  const bud = buImg.data;
  for (let i = 0; i < bud.length; i += 4) {
    const lum = 0.299 * bud[i] + 0.587 * bud[i + 1] + 0.114 * bud[i + 2];
    const v = clamp(128 + (lum - 108) * 2.15, 0, 255);
    bud[i] = v;
    bud[i + 1] = v;
    bud[i + 2] = v;
  }
  buCtx.putImageData(buImg, 0, 0);

  // Material-aware per-pixel PBR roughnessMap (chrome gleams crisp, copper silky, steel satin, recesses matte)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = bw;
  roughCanvas.height = bh;
  const roCtx = roughCanvas.getContext('2d');
  roCtx.drawImage(image, 0, 0, bw, bh);
  const roImg = roCtx.getImageData(0, 0, bw, bh);
  const rod = roImg.data;
  for (let i = 0; i < rod.length; i += 4) {
    const r = rod[i];
    const g = rod[i + 1];
    const b = rod[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const isCopper = r - b > 20 && r > 42;
    let rough;
    if (isCopper) {
      rough = clamp(0.36 - (lum / 255) * 0.14, 0.20, 0.40);
    } else if (lum > 160 && Math.abs(r - b) < 18) {
      rough = clamp(0.24 - ((lum - 160) / 95) * 0.10, 0.13, 0.26);
    } else if (lum < 48) {
      rough = 0.90;
    } else {
      rough = clamp(0.60 - ((lum - 48) / 140) * 0.24, 0.34, 0.68);
    }
    const rv = Math.round(rough * 255);
    rod[i] = rv;
    rod[i + 1] = rv;
    rod[i + 2] = rv;
  }
  roCtx.putImageData(roImg, 0, 0);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const radScale = 1 / (w * REACTOR_RADIUS_UV);

  for (let y = 0; y < h; y += 1) {
    const dy = (y - cy) * radScale;
    for (let x = 0; x < w; x += 1) {
      const dx = (x - cx) * radScale;
      const rNorm = Math.hypot(dx, dy);
      const idx = (y * w + x) * 4;
      const r = bd[idx];
      const g = bd[idx + 1];
      const b = bd[idx + 2];

      const blueExcess = b - r;
      // Preserve the tiny dark inner bore shadow (rNorm < 0.055) while cleanly catching inner turbine ring,
      // 21 perforated holes, and outer sapphire glass segments (never copper coils or neutral chrome!)
      const boreProtect = smoothstepJS(0.04, 0.085, rNorm);
      const outerMask = smoothstepJS(1.01, 0.94, rNorm);
      let glow = smoothstepJS(14, 42, blueExcess) * smoothstepJS(32, 96, b);
      if (rNorm < 0.28) {
        const innerRingMask = smoothstepJS(10, 34, b - r * 0.88) * smoothstepJS(42, 118, b);
        glow = Math.max(glow, innerRingMask * boreProtect);
      }
      glow *= outerMask;

      if (glow > 0.004) {
        // Crush glowing plasma pixels on unpowered base map down into deep smoked sapphire glass
        const dim = 1 - glow * 0.86;
        bd[idx] = Math.round(r * dim * (1 - glow * 0.18));
        bd[idx + 1] = Math.round(g * dim * (1 - glow * 0.06));
        bd[idx + 2] = Math.round(b * (1 - glow * 0.76));

        // Gently shoulder only hot white center pixels while keeping sapphire glass rich & luminous
        const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const shoulder = luma > 0.78 ? (0.78 + (luma - 0.78) * 0.32) / Math.max(0.01, luma) : 1.0;
        gd[idx] = Math.min(255, Math.round(r * glow * shoulder * 0.82));
        gd[idx + 1] = Math.min(255, Math.round(g * glow * shoulder * 1.04));
        gd[idx + 2] = Math.min(255, Math.round(b * glow * shoulder * 1.24));
        gd[idx + 3] = 255;
      } else {
        // Gentle sculpted contrast: deep brushed gunmetal & warm burnished metallic copper (never crushed black!)
        const isCopper = r - b > 20 && r > 42;
        if (isCopper) {
          bd[idx] = Math.min(255, Math.round(Math.pow(r / 255, 1.08) * 255 * 1.24));
          bd[idx + 1] = Math.min(255, Math.round(Math.pow(g / 255, 1.15) * 255 * 1.02));
          bd[idx + 2] = Math.min(255, Math.round(Math.pow(b / 255, 1.25) * 255 * 0.80));
        } else {
          bd[idx] = Math.round(Math.pow(r / 255, 1.16) * 255);
          bd[idx + 1] = Math.round(Math.pow(g / 255, 1.16) * 255);
          bd[idx + 2] = Math.round(Math.pow(b / 255, 1.15) * 255);
        }
        gd[idx + 3] = 0;
      }
    }
  }

  bCtx.putImageData(src, 0, 0);
  gCtx.putImageData(gImg, 0, 0);

  const baseTex = new THREE.CanvasTexture(baseCanvas);
  baseTex.colorSpace = THREE.SRGBColorSpace;
  baseTex.anisotropy = 4;

  const glowTex = new THREE.CanvasTexture(glowCanvas);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  glowTex.anisotropy = 4;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.anisotropy = 4;

  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.anisotropy = 4;

  return { baseTex, glowTex, bumpTex, roughTex };
}

/**
 * Splits hero-bulkhead-gate.jpg into:
 * - baseTex: unpowered dark titanium vault gate (the 4 orange & 4 blue glass tubes dimmed to smoked glass!)
 * - glowTex: exact photographed orange & blue glass conduit pixels (zero steel bleed!)
 * - bumpTex: luminance relief map for brushed steel bevels, rivets & hinges
 */
function splitGatePowerMaps(image) {
  const w = image.width || 1344;
  const h = image.height || 756;
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = w;
  baseCanvas.height = h;
  const bCtx = baseCanvas.getContext('2d');
  bCtx.drawImage(image, 0, 0, w, h);
  const src = bCtx.getImageData(0, 0, w, h);
  const bd = src.data;

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = w;
  glowCanvas.height = h;
  const gCtx = glowCanvas.getContext('2d');
  const gImg = gCtx.createImageData(w, h);
  const gd = gImg.data;

  const bw = Math.min(512, w);
  const bh = Math.min(512, h);
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = bw;
  bumpCanvas.height = bh;
  const buCtx = bumpCanvas.getContext('2d');
  buCtx.drawImage(image, 0, 0, bw, bh);
  const buImg = buCtx.getImageData(0, 0, bw, bh);
  const bud = buImg.data;
  for (let i = 0; i < bud.length; i += 4) {
    const lum = 0.299 * bud[i] + 0.587 * bud[i + 1] + 0.114 * bud[i + 2];
    const v = clamp(128 + (lum - 108) * 1.85, 0, 255);
    bud[i] = v;
    bud[i + 1] = v;
    bud[i + 2] = v;
  }
  buCtx.putImageData(buImg, 0, 0);

  // Per-pixel PBR roughnessMap for vault steel (seams/rivets trap shadow matte, brushed bevels gleam)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = bw;
  roughCanvas.height = bh;
  const roCtx = roughCanvas.getContext('2d');
  roCtx.drawImage(image, 0, 0, bw, bh);
  const roImg = roCtx.getImageData(0, 0, bw, bh);
  const rod = roImg.data;
  for (let i = 0; i < rod.length; i += 4) {
    const lum = 0.299 * rod[i] + 0.587 * rod[i + 1] + 0.114 * rod[i + 2];
    const rough = lum < 36 ? 0.92 : clamp(0.68 - ((lum - 36) / 145) * 0.36, 0.26, 0.78);
    const rv = Math.round(rough * 255);
    rod[i] = rv;
    rod[i + 1] = rv;
    rod[i + 2] = rv;
  }
  roCtx.putImageData(roImg, 0, 0);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const step = Math.PI / 4; // 8 conduits at 0°, 45°, 90°, ...

  for (let y = 0; y < h; y += 1) {
    const dy = y - cy;
    for (let x = 0; x < w; x += 1) {
      const dx = x - cx;
      const rad = Math.hypot(dx, dy);
      const idx = (y * w + x) * 4;
      if (rad < 218 || rad > 556) {
        gd[idx + 3] = 0;
        continue;
      }

      const ang = Math.atan2(dy, dx);
      const sector = Math.round(ang / step);
      const snapAng = sector * step;
      const diff = ang - snapAng;
      const perp = Math.abs(Math.sin(diff) * rad);
      if (perp > 20) {
        gd[idx + 3] = 0;
        continue;
      }

      const r = bd[idx];
      const g = bd[idx + 1];
      const b = bd[idx + 2];
      const isOrangeSector = Math.abs(sector) % 2 === 0;
      const perpFade = smoothstepJS(20, 11, perp);
      const radFade = isOrangeSector
        ? smoothstepJS(244, 256, rad) * smoothstepJS(534, 514, rad)
        : smoothstepJS(224, 238, rad) * smoothstepJS(542, 520, rad);

      let mask = 0;
      if (isOrangeSector) {
        mask = smoothstepJS(22, 58, r - b) * smoothstepJS(52, 112, r) * perpFade * radFade;
      } else {
        mask = smoothstepJS(12, 36, b - r) * smoothstepJS(46, 102, b) * perpFade * radFade;
      }

      if (mask > 0.004) {
        const dim = 1 - mask * 0.85;
        bd[idx] = Math.round(r * dim);
        bd[idx + 1] = Math.round(g * dim);
        bd[idx + 2] = Math.round(b * dim);

        gd[idx] = Math.round(r * mask);
        gd[idx + 1] = Math.round(g * mask);
        gd[idx + 2] = Math.round(b * mask);
        gd[idx + 3] = 255;
      } else {
        gd[idx + 3] = 0;
      }
    }
  }

  bCtx.putImageData(src, 0, 0);
  gCtx.putImageData(gImg, 0, 0);

  const baseTex = new THREE.CanvasTexture(baseCanvas);
  baseTex.colorSpace = THREE.SRGBColorSpace;
  baseTex.anisotropy = 4;

  const glowTex = new THREE.CanvasTexture(glowCanvas);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  glowTex.anisotropy = 4;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.anisotropy = 4;

  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.anisotropy = 4;

  return { baseTex, glowTex, bumpTex, roughTex };
}

/** Soft multi-layered procedural FBM-like smoke cloud texture (zero hard circles). */
function createSmokeCloudTex(size = 384) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Deterministic pseudo-random layered cloud puffs softened into realistic wispy smoke
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 40; i += 1) {
    const ang = rand() * Math.PI * 2;
    const dist = rand() * size * 0.28;
    const x = size * 0.5 + Math.cos(ang) * dist;
    const y = size * 0.5 + Math.sin(ang) * dist;
    const r = size * (0.09 + rand() * 0.19);
    const alpha = 0.065 + rand() * 0.095;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0.0, `rgba(226, 236, 250, ${alpha.toFixed(3)})`);
    g.addColorStop(0.42, `rgba(176, 194, 222, ${(alpha * 0.42).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(110, 128, 158, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft outer circular fade so sprites never clip square edges
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.14, size * 0.5, size * 0.5, size * 0.49);
  mask.addColorStop(0.0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.65, 'rgba(255,255,255,0.68)');
  mask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Builds dark moody atmospheric volumetric smoke plumes swirling in the void around the reactor. */
function createVolumetricSmoke(count = 22) {
  const tex = createSmokeCloudTex(384);
  const group = new THREE.Group();
  const wisps = [];

  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const cCharcoalMid = new THREE.Color(0x232428);
  const cCharcoalDark = new THREE.Color(0x141518);
  const cCharcoalDeep = new THREE.Color(0x0c0d0f);
  const cAsh = new THREE.Color(0x2e3035);

  for (let i = 0; i < count; i += 1) {
    const isFore = i >= Math.floor(count * 0.64);
    const tintPick = i % 5 === 0 ? cAsh : i % 3 === 0 ? cCharcoalDeep : i % 2 === 0 ? cCharcoalMid : cCharcoalDark;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: tintPick,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      rotation: rand() * Math.PI * 2,
    });
    const sprite = new THREE.Sprite(mat);
    const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.55;
    const baseDist = isFore ? 1.55 + rand() * 3.1 : 0.6 + rand() * 4.2;
    const baseX = Math.cos(angle) * baseDist * 1.25;
    const baseY = Math.sin(angle) * baseDist * 0.78;
    const baseZ = isFore ? 0.16 + rand() * 0.58 : -0.35 - rand() * 0.95;
    const baseScale = isFore ? 3.4 + rand() * 2.6 : 4.2 + rand() * 3.8;
    sprite.position.set(baseX, baseY, baseZ);
    sprite.scale.set(baseScale, baseScale * (0.72 + rand() * 0.34), 1);
    group.add(sprite);
    wisps.push({
      sprite,
      mat,
      baseX,
      baseY,
      baseZ,
      baseScale,
      driftX: (rand() - 0.5) * 0.35,
      driftY: 0.08 + rand() * 0.16,
      spin: (rand() - 0.5) * 0.12,
      weight: isFore ? 0.34 : 0.72 + rand() * 0.28,
      phase: rand() * Math.PI * 2,
      isFore,
    });
  }

  // Dedicated wispy cool-white cryo-steam halo clinging & swirling seamlessly around the Arc Reactor!
  const whiteGroup = new THREE.Group();
  const whiteWisps = [];
  const whiteCount = Math.max(8, Math.round(count * 0.72));
  const cWhite = new THREE.Color(0xf0f3f7);
  const cSilver = new THREE.Color(0xd2d8e0);
  const cCoolGrey = new THREE.Color(0xb8bec8);

  for (let i = 0; i < whiteCount; i += 1) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: i % 3 === 0 ? cWhite : i % 2 === 0 ? cSilver : cCoolGrey,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      rotation: rand() * Math.PI * 2,
    });
    const sprite = new THREE.Sprite(mat);
    const baseAngle = (i / whiteCount) * Math.PI * 2 + (rand() - 0.5) * 0.45;
    const ringDist = 0.76 + rand() * 1.15;
    const baseScale = 2.8 + rand() * 2.1;
    sprite.position.set(
      Math.cos(baseAngle) * ringDist,
      Math.sin(baseAngle) * ringDist,
      -0.16 - rand() * 0.34
    );
    sprite.scale.set(baseScale, baseScale * (0.78 + rand() * 0.28), 1);
    whiteGroup.add(sprite);
    whiteWisps.push({
      sprite,
      mat,
      baseAngle,
      ringDist,
      baseZ: -0.16 - rand() * 0.34,
      baseScale,
      orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.08 + rand() * 0.08),
      spin: (rand() - 0.5) * 0.16,
      weight: 0.28 + rand() * 0.22,
      phase: rand() * Math.PI * 2,
    });
  }

  return { group, wisps, whiteGroup, whiteWisps, tex };
}

/**
 * Single-pass GLSL shader driving orange (0°,90°,180°,270°) & blue (45°,135°,225°,315°) energy surges
 * racing INWARD along the exact photographed glass conduits on one intact bulkhead plane!
 */
function createGateConduitShader() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uGlowTex: { value: null },
      uTime: { value: 0 },
      uFlow: { value: 0 }, // 0 = all dark, 1 = surge reached reactor inner bay
      uOpacity: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec2 vPos;
      void main() {
        vUv = uv;
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uGlowTex;
      uniform float uTime;
      uniform float uFlow;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec2 vPos;
      void main() {
        vec3 gTex = texture2D(uGlowTex, vUv).rgb;
        float texLum = max(gTex.r, max(gTex.g, gTex.b));
        if (texLum < 0.01) discard;

        float vRadial = length(vPos);
        float ang = atan(vPos.y, vPos.x);
        float sectorIdx = floor(ang / 0.78539816 + 0.5);
        float isOrange = 1.0 - mod(abs(sectorIdx), 2.0);
        float phase = mod(abs(sectorIdx), 4.0) * 0.05;

        // Normalize conduit radial position: 1.0 = outer wall edge, 0.0 = reactor bay intake collar
        float rNorm = clamp((vRadial - 1.88) / 2.28, 0.0, 1.0);
        float localFlow = clamp((uFlow - phase) / max(0.01, 1.0 - phase), 0.0, 1.0);
        float front = 1.0 - localFlow; // travels 1.0 (outer edge) -> 0.0 (reactor collar)

        // Energized glass wake behind the inward-racing pulse front
        float wake = smoothstep(front - 0.04, front + 0.14, rNorm) * step(0.002, localFlow);
        // Hot crisp traveling leading pulse head during boot inflow
        float headEnv = smoothstep(0.0, 0.08, localFlow) * (1.0 - smoothstep(0.88, 1.0, localFlow));
        float head = exp(-pow((rNorm - front) * 8.0, 2.0)) * headEnv * 2.15;
        // Continuous gentle inward micro-current pulses feeding the reactor once active
        float streamWave = pow(max(0.0, sin(rNorm * 13.0 + uTime * 3.8 + phase * 9.0)), 5.0);
        float trickle = (0.58 + 0.64 * streamWave) * wake;
        // Extra brief surge flare as energy slams into the inner collar
        float collarKiss = exp(-pow(rNorm / 0.14, 2.0)) * smoothstep(0.74, 0.96, localFlow) * 0.72;

        float intensity = clamp(trickle + head + collarKiss, 0.0, 2.2);
        vec3 accent = isOrange > 0.5 ? vec3(1.0, 0.48, 0.12) : vec3(0.20, 0.72, 1.0);
        vec3 col = mix(gTex, accent * (0.55 + texLum * 1.15), 0.36) * intensity;
        col += mix(accent, vec3(1.0, 0.95, 0.90), 0.45) * texLum * head * 0.85;

        gl_FragColor = vec4(col * uOpacity, clamp(intensity * texLum * uOpacity, 0.0, 1.0));
      }
    `,
  });
}

/**
 * GLSL shader illuminating ONLY the photographed Mark 1 blue plasma/sapphire mask
 * strictly from the OUTSIDE IN as the 8 gate conduits feed power into the reactor!
 * Zero white blowout — preserves dark center bore, turbine blades, holes & copper crispness!
 */
function createReactorGlowShader() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uGlowTex: { value: null },
      uTime: { value: 0 },
      uIgnite: { value: 0 }, // 0 = dead cold prop, 1 = crisp powered Mark 1 glow
      uPulse: { value: 0.3 },
      uGlowGain: { value: 0.88 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying float vR;
      varying float vAng;
      void main() {
        vUv = uv;
        vR = length(position.xy);
        vAng = atan(position.y, position.x);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uGlowTex;
      uniform float uTime;
      uniform float uIgnite;
      uniform float uPulse;
      uniform float uGlowGain;
      varying vec2 vUv;
      varying float vR;
      varying float vAng;
      void main() {
        vec3 gTex = texture2D(uGlowTex, vUv).rgb;
        float texLum = max(gTex.r, max(gTex.g, gTex.b));
        if (texLum < 0.008 && uIgnite < 0.02) discard;

        // Outside-in radial charge front: 1.02 (outer rim) -> 0.02 (inner turbine core)
        float front = 1.06 - uIgnite * 1.12;
        float charged = smoothstep(front - 0.14, front + 0.14, vR) * step(0.005, uIgnite);

        // Crisp subtle charging wave ring rippling inward during ignition
        float sparkEnv = smoothstep(0.02, 0.14, uIgnite) * (1.0 - smoothstep(0.84, 1.0, uIgnite));
        float chargeWave = exp(-pow((vR - front) * 14.0, 2.0)) * sparkEnv;

        // Ambient orange (0°,90°,180°,270°) & blue (45°,135°,225°,315°) conduit wrap on outer steel lugs
        float wrapZone = exp(-pow((vR - 0.92) * 9.5, 2.0));
        float lugCos = cos(vAng * 4.0);
        float orangeLugs = pow(max(0.0, lugCos), 6.0);
        float blueLugs = pow(max(0.0, -lugCos), 6.0);
        float wrapStrength = sparkEnv * 0.78 + smoothstep(0.15, 0.95, uIgnite) * 0.24;
        vec3 intakeCol = (vec3(1.0, 0.44, 0.08) * orangeLugs + vec3(0.14, 0.62, 1.0) * blueLugs) * wrapZone * wrapStrength;

        // Rich luminous cobalt sapphire glow (vivid holes & sapphire glass without chalky center glare)
        float breathe = 0.88 + 0.18 * uPulse;
        float microSpin = 0.94 + 0.06 * sin(vAng * 10.0 - uTime * 1.8);
        vec3 deepCobalt = mix(gTex, vec3(0.08, 0.56, 1.0) * texLum * 1.32, 0.24);
        // Slightly lift outer sapphire glass & 21 holes relative to the center bore for balanced depth
        float outerLift = mix(0.95, 1.38, smoothstep(0.24, 0.78, vR));
        vec3 plasmaCol = deepCobalt * charged * uGlowGain * outerLift * breathe * microSpin;
        plasmaCol = plasmaCol / (1.0 + plasmaCol * 0.26);

        vec3 waveCol = vec3(0.12, 0.60, 1.0) * texLum * chargeWave * 0.72;
        vec3 total = plasmaCol + waveCol + intakeCol;
        float alpha = clamp(max(total.r, max(total.g, total.b)), 0.0, 1.0);
        gl_FragColor = vec4(total, alpha);
      }
    `,
  });
}

/** Whisper-subtle inner cobalt plasma ring overlay — leaves central bore & turbine fins clear! */
function createCorePulseShader() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0.4 },
      uIgnite: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPulse;
      uniform float uIgnite;
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float r = length(c);
        if (r > 1.0 || uIgnite < 0.15) discard;
        float a = atan(c.y, c.x);
        float ripple = 0.80 + 0.20 * sin(a * 8.0 - uTime * 2.4);
        // Tight ring ONLY along the turbine lens edge (r ≈ 0.52) — center bore stays dark & sharp!
        float ring = exp(-pow((r - 0.52) * 10.5, 2.0)) * (0.14 + 0.12 * uPulse) * ripple;
        float coreLock = smoothstep(0.60, 1.0, uIgnite);
        float lum = ring * coreLock * smoothstep(1.0, 0.76, r);
        vec3 col = vec3(0.14, 0.68, 1.0) * lum * 0.95;
        gl_FragColor = vec4(col, lum);
      }
    `,
  });
}

/** Subtle alpha-safe horizontal anamorphic optical flare streak across the glowing core. */
function createAnamorphicFlareMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 0.28 },
      uPulse: { value: 0.5 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float coreH = exp(-abs(c.y) * 34.0) * exp(-c.x * c.x * 2.8);
        float wideH = exp(-abs(c.y) * 11.0) * exp(-c.x * c.x * 1.8) * 0.28;
        float rShift = exp(-abs(c.y) * 24.0) * exp(-pow(abs(c.x) - 0.20, 2.0) * 10.0) * 0.14;
        float bShift = exp(-abs(c.y) * 24.0) * exp(-pow(abs(c.x) - 0.12, 2.0) * 12.0) * 0.26;
        float boost = (0.85 + 0.30 * uPulse) * uOpacity;
        vec3 col = vec3(
          rShift * 0.92 + coreH * 0.32 + wideH * 0.12,
          coreH * 0.86 + wideH * 0.52,
          bShift * 1.0 + coreH * 1.0 + wideH * 0.90
        );
        float alpha = clamp((coreH + wideH + rShift + bShift) * boost, 0.0, 1.0);
        gl_FragColor = vec4(col * boost, alpha);
      }
    `,
  });
}

/** Suspended volumetric dust motes gently drifting in the studio air. */
function createDustMotes(count = 160) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const speeds = new Float32Array(count);

  const cBlue = new THREE.Color(0x78dcff);
  const cOrange = new THREE.Color(0xffa45a);
  const cWhite = new THREE.Color(0xdce8f8);

  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 13.0;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 8.0;
    positions[i * 3 + 2] = -0.1 + Math.random() * 2.6;
    speeds[i] = 0.05 + Math.random() * 0.14;

    const pick = i % 5 === 0 ? cOrange : i % 2 === 0 ? cBlue : cWhite;
    colors[i * 3] = pick.r;
    colors[i * 3 + 1] = pick.g;
    colors[i * 3 + 2] = pick.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const tex = createSoftGlowTex([
    [0.0, 'rgba(255,255,255,0.92)'],
    [0.35, 'rgba(255,255,255,0.40)'],
    [1.0, 'rgba(255,255,255,0)'],
  ], 64);

  const mat = new THREE.PointsMaterial({
    size: 0.065,
    map: tex,
    vertexColors: true,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  points.userData = { speeds, baseTex: tex, basePos: positions.slice() };
  return points;
}

/**
 * Builds heavy 2-piece (Left / Right) armored titanium blast doors with smooth blunt semicircular jaws
 * (ZERO sharp pointed pie-slice triangles!), thick extruded beveled steel edges, recessed glowing
 * amber hydraulic lock seams, and unclamping locking pins!
 */
function buildBlastGateDoors(gateFrontMat, gateEdgeMat, chromeMat, seamGlowMat, conduitMat) {
  const portal = new THREE.Group();
  portal.position.z = -0.46;

  const halfW = GATE_W * 0.5 + 0.02;
  const halfH = GATE_H * 0.5 + 0.02;
  const rCut = 0.96; // smooth blunt semicircular C-jaw hidden completely behind reactor when closed
  const seamH = halfH - rCut;

  const clampGeo = new THREE.BoxGeometry(0.14, 0.26, 0.042);
  const lockPinGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.068, 6);
  lockPinGeo.rotateX(Math.PI / 2);
  const seamBarGeo = new THREE.BoxGeometry(0.042, seamH, 0.24);
  const seamArcGeo = new THREE.TorusGeometry(rCut + 0.018, 0.020, 10, 32, Math.PI);

  const lockClamps = [];
  const disposeGeos = [clampGeo, lockPinGeo, seamBarGeo, seamArcGeo];

  function makeDoorHalf(side) {
    const door = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, halfH);
    shape.lineTo(side * halfW, halfH);
    shape.lineTo(side * halfW, -halfH);
    shape.lineTo(0, -halfH);
    shape.lineTo(0, -rCut);
    shape.absarc(0, 0, rCut, -Math.PI / 2, Math.PI / 2, side < 0);
    shape.lineTo(0, halfH);

    // Thick heavy beveled steel blast-door body strictly BEHIND z=0 (front bevel ends at -0.01)
    const slabGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.30,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    slabGeo.translate(0, 0, -0.34);

    // Exact closed-gate planar UV face matching hero-bulkhead-gate.jpg 1:1
    const faceGeo = new THREE.ShapeGeometry(shape, 36);
    const pos = faceGeo.attributes.position;
    const uv = faceGeo.attributes.uv;
    for (let k = 0; k < pos.count; k += 1) {
      uv.setXY(k, pos.getX(k) / GATE_W + 0.5, pos.getY(k) / GATE_H + 0.5);
    }
    uv.needsUpdate = true;
    disposeGeos.push(slabGeo, faceGeo);

    door.add(new THREE.Mesh(slabGeo, gateEdgeMat));

    const faceMesh = new THREE.Mesh(faceGeo, gateFrontMat);
    faceMesh.position.z = 0.008;
    door.add(faceMesh);

    const conduitMesh = new THREE.Mesh(faceGeo, conduitMat);
    conduitMesh.position.z = 0.024;
    conduitMesh.renderOrder = 3;
    door.add(conduitMesh);

    // Glowing hydraulic blast-seal strips along the vertical cut edges & blunt semicircular C-jaw
    const topBar = new THREE.Mesh(seamBarGeo, seamGlowMat);
    topBar.position.set(side * 0.012, rCut + seamH * 0.5, -0.06);
    topBar.renderOrder = 4;
    door.add(topBar);

    const botBar = new THREE.Mesh(seamBarGeo, seamGlowMat);
    botBar.position.set(side * 0.012, -(rCut + seamH * 0.5), -0.06);
    botBar.renderOrder = 4;
    door.add(botBar);

    const jawArc = new THREE.Mesh(seamArcGeo, seamGlowMat);
    jawArc.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    jawArc.position.z = -0.01;
    jawArc.renderOrder = 4;
    door.add(jawArc);

    return door;
  }

  const leftDoor = makeDoorHalf(-1);
  const rightDoor = makeDoorHalf(1);
  portal.add(leftDoor);
  portal.add(rightDoor);

  // Attach the 6 side locking clamps cleanly off the center vertical parting seam
  for (let i = 0; i < DOOR_SECTORS; i += 1) {
    const ang = (i * Math.PI * 2) / DOOR_SECTORS;
    const dx = Math.cos(ang);
    if (Math.abs(dx) < 0.25) continue; // keep top/bottom center amber blast seam razor-clean
    const parentDoor = dx < 0 ? leftDoor : rightDoor;
    const grp = new THREE.Group();
    grp.rotation.z = ang;
    const slider = new THREE.Group();
    const collarClamp = new THREE.Mesh(clampGeo, gateEdgeMat);
    collarClamp.position.set(1.94, 0, 0.022);
    slider.add(collarClamp);
    const lockPinL = new THREE.Mesh(lockPinGeo, chromeMat);
    lockPinL.position.set(1.94, 0.088, 0.036);
    slider.add(lockPinL);
    const lockPinR = new THREE.Mesh(lockPinGeo, chromeMat);
    lockPinR.position.set(1.94, -0.088, 0.036);
    slider.add(lockPinR);
    grp.add(slider);
    parentDoor.add(grp);
    lockClamps.push(slider);
  }

  return { portal, leftDoor, rightDoor, lockClamps, disposeGeos };
}

/**
 * Builds the photorealistic Mark 1 Arc Reactor hero prop:
 * - Front orthographic hero plate (hero-reactor-mark1.jpg) with half-pixel exact circular alpha mask
 * - Real 3D extruded cylindrical copper-wire-wrapped rear barrel (hero-copper-coil.jpg) + 10 blue glass slits
 * - Live pulsing GLSL plasma lens core & dynamic specular clearcoat sheen
 * - Wide heavy contact shadow & soft cobalt light spill seating it into the vault gate gear bay
 */
function buildPhotorealMark1Reactor(
  reactorFrontMat,
  reactorAOMat,
  reactorGlowMat,
  copperBarrelMat,
  darkSteelMat,
  chromeMat,
  shadowTex,
  blueHaloTex,
  corePulseMat
) {
  const reactorGroup = new THREE.Group();

  // Heavy physical contact shadow seating the reactor cleanly inside the vault bay cavity
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 4.4),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    })
  );
  contactShadow.position.z = -0.42;
  reactorGroup.add(contactShadow);

  // Soft cobalt-blue light spill illuminating the machined steel gear bay right behind the prop
  const doorBounceBlue = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 3.5),
    new THREE.MeshBasicMaterial({
      map: blueHaloTex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  doorBounceBlue.position.z = -0.34;
  reactorGroup.add(doorBounceBlue);

  const outerHousing = new THREE.Group();
  reactorGroup.add(outerHousing);

  // 1) Upper Mark 1 translucent cobalt-blue crystal glass ring + 10 wide dark copper coil blocks
  const sideGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x16449a,
    emissive: 0x1054e8,
    emissiveIntensity: 0.0,
    metalness: 0.12,
    roughness: 0.14,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  const sideGlassDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.945, 0.945, 0.24, 48, 1, true),
    sideGlassMat
  );
  sideGlassDrum.rotation.x = Math.PI / 2;
  sideGlassDrum.position.z = -0.125;
  outerHousing.add(sideGlassDrum);

  const sideCoilGeo = new THREE.BoxGeometry(0.285, 0.068, 0.25);
  const sideStrutGeo = new THREE.BoxGeometry(0.032, 0.052, 0.27);
  for (let i = 0; i < 10; i += 1) {
    const a = (i * Math.PI * 2) / 10;
    const cg = new THREE.Group();
    cg.rotation.z = a;
    const coil = new THREE.Mesh(sideCoilGeo, copperBarrelMat);
    coil.position.set(0, 0.955, -0.125);
    cg.add(coil);

    [-0.155, 0.155].forEach((dx) => {
      const strut = new THREE.Mesh(sideStrutGeo, darkSteelMat);
      strut.position.set(dx, 0.968, -0.125);
      cg.add(strut);
    });
    outerHousing.add(cg);
  }

  // Stepped dark anodized steel collar flange directly beneath the copper/glass ring
  const flangeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.995, 0.935, 0.085, 48), darkSteelMat);
  flangeRing.rotation.x = Math.PI / 2;
  flangeRing.position.z = -0.275;
  outerHousing.add(flangeRing);

  // 2) Deep Mark 1 Mid Drum, Tapered Heatsink Cone & 28 Vertical Cooling Fins (matching reference!)
  const midDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.80, 0.34, 42), darkSteelMat);
  midDrum.rotation.x = Math.PI / 2;
  midDrum.position.z = -0.47;
  outerHousing.add(midDrum);

  const taperCone = new THREE.Mesh(new THREE.CylinderGeometry(0.80, 0.56, 0.24, 36), darkSteelMat);
  taperCone.rotation.x = Math.PI / 2;
  taperCone.position.z = -0.74;
  outerHousing.add(taperCone);

  const lowerCore = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.44, 0.34, 32), darkSteelMat);
  lowerCore.rotation.x = Math.PI / 2;
  lowerCore.position.z = -0.99;
  outerHousing.add(lowerCore);

  const finGeo = new THREE.BoxGeometry(0.022, 0.10, 0.36);
  for (let f = 0; f < 28; f += 1) {
    const fa = (f * Math.PI * 2) / 28;
    const fin = new THREE.Mesh(finGeo, darkSteelMat);
    fin.position.set(Math.cos(fa) * 0.535, Math.sin(fa) * 0.535, -0.95);
    fin.rotation.z = fa + Math.PI / 2;
    outerHousing.add(fin);
  }

  // 3) 10 Iconic Sculpted Black Exoskeleton Cage Legs tapering cleanly down the rear housing!
  const legShape = new THREE.Shape();
  legShape.moveTo(0.99, -0.25);
  legShape.lineTo(1.03, -0.34);
  legShape.lineTo(0.91, -0.46);
  legShape.lineTo(0.90, -0.76);
  legShape.lineTo(0.64, -1.04);
  legShape.lineTo(0.56, -1.16);
  legShape.lineTo(0.45, -1.16);
  legShape.lineTo(0.52, -0.99);
  legShape.lineTo(0.77, -0.73);
  legShape.lineTo(0.78, -0.44);
  legShape.lineTo(0.89, -0.31);
  legShape.lineTo(0.88, -0.25);
  legShape.closePath();

  const legGeo = new THREE.ExtrudeGeometry(legShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  legGeo.translate(0, 0, -0.034);
  legGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < 10; i += 1) {
    const a = (i * Math.PI * 2) / 10;
    const leg = new THREE.Mesh(legGeo, darkSteelMat);
    leg.rotation.z = a;
    outerHousing.add(leg);
  }

  // Bottom chamfered cap sealing the heatsink core
  const rearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.34, 0.08, 32), darkSteelMat);
  rearCap.rotation.x = Math.PI / 2;
  rearCap.position.z = -1.18;
  outerHousing.add(rearCap);

  // Outer beveled gunmetal steel rim framing the crisp photographed Mark 1 circular perimeter
  const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(0.992, 0.024, 16, 72), darkSteelMat);
  rimTorus.position.z = 0.004;
  outerHousing.add(rimTorus);

  // Soft feathered radial bay-lip crevice AO (zero hard outer edge!)
  const bayRimCanvas = document.createElement('canvas');
  bayRimCanvas.width = 256;
  bayRimCanvas.height = 256;
  const brCtx = bayRimCanvas.getContext('2d');
  const brGrad = brCtx.createRadialGradient(128, 128, 72, 128, 128, 128);
  brGrad.addColorStop(0.00, 'rgba(0,0,0,0)');
  brGrad.addColorStop(0.18, 'rgba(2,3,6,0.72)');
  brGrad.addColorStop(0.45, 'rgba(2,3,6,0.34)');
  brGrad.addColorStop(0.78, 'rgba(2,3,6,0.08)');
  brGrad.addColorStop(1.00, 'rgba(0,0,0,0)');
  brCtx.fillStyle = brGrad;
  brCtx.fillRect(0, 0, 256, 256);
  const bayRimTex = new THREE.CanvasTexture(bayRimCanvas);
  const bayShadowRing = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: bayRimTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  );
  bayShadowRing.position.z = -0.02;
  reactorGroup.add(bayShadowRing);

  // High-resolution photographed Mark 1 Arc Reactor front plate (UVs locked to exact 0.431 radius!)
  const faceGeo = new THREE.CircleGeometry(1.0, 96);
  const fPos = faceGeo.attributes.position;
  const fUv = faceGeo.attributes.uv;
  for (let i = 0; i < fPos.count; i += 1) {
    const x = fPos.getX(i);
    const y = fPos.getY(i);
    fUv.setXY(
      i,
      REACTOR_CENTER_U + x * REACTOR_RADIUS_UV,
      REACTOR_CENTER_V + y * REACTOR_RADIUS_UV
    );
  }
  fUv.needsUpdate = true;
  const faceMesh = new THREE.Mesh(faceGeo, reactorFrontMat);
  faceMesh.position.z = 0.016;
  outerHousing.add(faceMesh);

  // Baked crevice AO + directional shadow falloff strictly ON the metal/copper (BELOW plasma glow!)
  const aoGeo = new THREE.CircleGeometry(1.0, 72);
  const aoMesh = new THREE.Mesh(aoGeo, reactorAOMat);
  aoMesh.position.z = 0.019;
  reactorGroup.add(aoMesh); // stays world-aligned with top-left key light as inner ring spins!

  // Exact pixel-registered outside-in glowing plasma layer (BELOW 3D chrome bevels & clamps for true depth!)
  const glowMesh = new THREE.Mesh(faceGeo, reactorGlowMat);
  glowMesh.position.z = 0.021;
  outerHousing.add(glowMesh);

  // Precision-machined concentric 3D titanium & chrome bezels matched to measured pixel radii!
  const innerChromeRing = new THREE.Mesh(new THREE.TorusGeometry(0.362, 0.013, 16, 72), chromeMat);
  innerChromeRing.position.z = 0.025;
  outerHousing.add(innerChromeRing);

  const boreLipRing = new THREE.Mesh(new THREE.TorusGeometry(0.272, 0.009, 12, 56), darkSteelMat);
  boreLipRing.position.z = 0.023;
  outerHousing.add(boreLipRing);

  const perfLipRing = new THREE.Mesh(new THREE.TorusGeometry(0.556, 0.009, 12, 64), darkSteelMat);
  perfLipRing.position.z = 0.022;
  outerHousing.add(perfLipRing);

  const coilSeatRing = new THREE.Mesh(new THREE.TorusGeometry(0.648, 0.008, 12, 72), darkSteelMat);
  coilSeatRing.position.z = 0.022;
  outerHousing.add(coilSeatRing);

  const outerChamferRing = new THREE.Mesh(new THREE.TorusGeometry(0.958, 0.008, 10, 72), chromeMat);
  outerChamferRing.position.z = 0.023;
  outerHousing.add(outerChamferRing);

  // 10 real 3D radial gunmetal clamps + 20 chrome hex bolts seated between the 10 copper coils (108° + i * 36°)
  const strapGeo = new THREE.BoxGeometry(0.27, 0.042, 0.026);
  const boltGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.024, 6);
  boltGeo.rotateX(Math.PI / 2);
  const coilClipGeo = new THREE.BoxGeometry(0.052, 0.145, 0.022);

  for (let i = 0; i < 10; i += 1) {
    // Between coils: exact pixel angles 108°, 144°, 180°, ...
    const strutAng = ((108 + i * 36) * Math.PI) / 180;
    const sg = new THREE.Group();
    sg.rotation.z = strutAng;
    const strap = new THREE.Mesh(strapGeo, darkSteelMat);
    strap.position.set(0.835, 0, 0.028);
    sg.add(strap);
    [0.715, 0.958].forEach((bx) => {
      const bolt = new THREE.Mesh(boltGeo, chromeMat);
      bolt.position.set(bx, 0, 0.036);
      sg.add(bolt);
    });
    outerHousing.add(sg);

    // Outer coil retention lug clips on coil centers: 90°, 126°, 162°, ...
    const coilAng = ((90 + i * 36) * Math.PI) / 180;
    const cg = new THREE.Group();
    cg.rotation.z = coilAng;
    const clip = new THREE.Mesh(coilClipGeo, darkSteelMat);
    clip.position.set(0.962, 0, 0.024);
    cg.add(clip);
    outerHousing.add(cg);
  }

  // Whisper-subtle outer ring shimmer (leaves dark center bore & inner turbine blades razor-sharp!)
  const corePulseMesh = new THREE.Mesh(new THREE.CircleGeometry(0.245, 48), corePulseMat);
  corePulseMesh.position.z = 0.032;
  reactorGroup.add(corePulseMesh);

  // Tight, soft sapphire atmosphere — zero pinpoint glare or white fog across chrome bezel
  const coreBlueHaloMat = new THREE.SpriteMaterial({
    map: blueHaloTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreBlueHalo = new THREE.Sprite(coreBlueHaloMat);
  coreBlueHalo.scale.set(0.86, 0.86, 1);
  coreBlueHalo.position.z = 0.04;
  reactorGroup.add(coreBlueHalo);

  return {
    reactorGroup,
    outerHousing,
    contactShadow,
    doorBounceBlue,
    sideGlassMat,
    bayShadowRing,
    aoMesh,
    coreBlueHalo,
    coreBlueHaloMat,
    faceGeo,
    aoGeo,
    strapGeo,
    boltGeo,
    coilClipGeo,
  };
}

/**
 * Movie-Grade Photorealistic Titanium Vault Iris Gate & Mark 1 Arc Reactor Hero Stage.
 * Uses real high-resolution photographic prop & bulkhead textures mounted on live 3D geometry
 * for authentic metallic reflections, enamel copper wire sheen, oil patina, and 60 FPS performance!
 */
export function initSuitHero3D(container, { getSocketRect, onReady } = {}) {
  if (!container || typeof window === 'undefined') return null;
  const lowEnd = isLowEndDevice();
  const reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.domElement.className = 'rh-canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const envTarget = buildStudioEnvironment(renderer);
  scene.environment = envTarget.texture;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  camera.position.set(0, 0, 7.5);
  camera.lookAt(0, 0, 0);

  // Balanced chiaroscuro cinema lighting: crisp top-left key + warm/cool rims, zero center glare dot
  scene.add(new THREE.AmbientLight(0x1f2838, 0.26));
  const keyLight = new THREE.DirectionalLight(0xeef4ff, 1.45);
  keyLight.position.set(-3.4, 4.8, 4.0);
  scene.add(keyLight);

  const blueRim = new THREE.DirectionalLight(0x2ea0ff, 2.35);
  blueRim.position.set(-6.5, 2.4, 2.2);
  scene.add(blueRim);

  const orangeRim = new THREE.DirectionalLight(0xff721f, 2.55);
  orangeRim.position.set(6.5, -2.0, 2.2);
  scene.add(orangeRim);

  // Localized perimeter conduit bounce lights casting real warm orange & cool blue glints onto rivets,
  // vault hinges, 3D clamps & copper coils — strictly outside r=2.0 so center lens never gets a white dot!
  const orangeBayL = new THREE.PointLight(0xff6814, 0.0, 3.8, 2.0);
  orangeBayL.position.set(-2.15, 0, 0.44);
  scene.add(orangeBayL);
  const orangeBayR = new THREE.PointLight(0xff6814, 0.0, 3.8, 2.0);
  orangeBayR.position.set(2.15, 0, 0.44);
  scene.add(orangeBayR);
  const blueBayTL = new THREE.PointLight(0x1e86ff, 0.0, 3.8, 2.0);
  blueBayTL.position.set(-1.55, 1.55, 0.42);
  scene.add(blueBayTL);
  const blueBayBR = new THREE.PointLight(0x1e86ff, 0.0, 3.8, 2.0);
  blueBayBR.position.set(1.55, -1.55, 0.42);
  scene.add(blueBayBR);

  // Placed strictly BEHIND the reactor plane so it lights the vault gear bay & 3D cage walls
  // — NEVER casting an artificial pinpoint white flashlight dot dead-center on the lens!
  const corePointLight = new THREE.PointLight(0x1674ff, 0.0, 4.8, 2.0);
  corePointLight.position.set(0, 0, -0.36);
  scene.add(corePointLight);

  const loader = new THREE.TextureLoader();
  let disposed = false;
  let readyFired = false;
  let bootElapsed = 0;
  let lastFrameMs = 0;
  let loadedCount = 0;
  let gateBaseTex = null;
  let gateGlowTex = null;
  let gateBump = null;
  let gateRoughTex = null;
  let reactorBaseTex = null;
  let reactorGlowTex = null;
  let reactorBump = null;
  let reactorRoughTex = null;
  let coilBump = null;

  function fireReadyOnce() {
    if (readyFired || disposed) return;
    readyFired = true;
    lastFrameMs = performance.now();
    if (typeof onReady === 'function') onReady();
  }

  // Soft procedural textures
  const shadowTex = createSoftGlowTex([
    [0.0, 'rgba(0,0,0,0.96)'],
    [0.44, 'rgba(0,0,0,0.80)'],
    [0.72, 'rgba(0,0,0,0.30)'],
    [1.0, 'rgba(0,0,0,0)'],
  ]);
  const blueHaloTex = createSoftGlowTex([
    [0.0, 'rgba(24,132,255,0.52)'],
    [0.36, 'rgba(10,82,218,0.28)'],
    [0.68, 'rgba(4,34,132,0.08)'],
    [1.0, 'rgba(0,0,0,0)'],
  ]);
  const edgeAlphaMap = createCircularEdgeAlphaMap();
  const reactorAOTex = createReactorDepthAOMap();

  const gateFrontMat = new THREE.MeshStandardMaterial({
    color: 0x4b5360,
    metalness: 0.72,
    roughness: 1.0,
    envMapIntensity: 0.50,
    transparent: true,
    opacity: 1,
  });

  const gateEdgeMat = new THREE.MeshPhysicalMaterial({
    color: 0x101319,
    metalness: 0.90,
    roughness: 0.28,
    envMapIntensity: 0.92,
    transparent: true,
    opacity: 1,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0x9aa4b4,
    metalness: 0.96,
    roughness: 0.16,
    envMapIntensity: 1.24,
  });

  const reactorFrontMat = new THREE.MeshPhysicalMaterial({
    color: 0xb2bccb,
    alphaMap: edgeAlphaMap,
    alphaTest: 0.08,
    metalness: 0.70,
    roughness: 1.0,
    clearcoat: 0.18,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.88,
    transparent: true,
  });

  const reactorAOMat = new THREE.MeshBasicMaterial({
    map: reactorAOTex,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  });

  const reactorGlowMat = createReactorGlowShader();

  const copperBarrelMat = new THREE.MeshPhysicalMaterial({
    color: 0xbe7850,
    metalness: 0.90,
    roughness: 0.24,
    clearcoat: 0.88,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.32,
    side: THREE.DoubleSide,
  });

  const darkSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0x12151c,
    metalness: 0.92,
    roughness: 0.26,
    envMapIntensity: 1.04,
  });

  const corePulseMat = createCorePulseShader();
  const anamorphicMat = createAnamorphicFlareMaterial();

  const conduitMat = createGateConduitShader();
  const seamGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff7a24,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const { portal, leftDoor, rightDoor, lockClamps, disposeGeos } = buildBlastGateDoors(
    gateFrontMat,
    gateEdgeMat,
    chromeMat,
    seamGlowMat,
    conduitMat
  );
  scene.add(portal);

  // Deep brooding radial vignette so chamber opens genuinely dark while glowing conduits cut cleanly through
  const vignetteTex = createSoftGlowTex([
    [0.0, 'rgba(0,0,0,0)'],
    [0.34, 'rgba(0,0,0,0.12)'],
    [0.62, 'rgba(0,0,0,0.52)'],
    [0.84, 'rgba(0,0,0,0.84)'],
    [1.0, 'rgba(0,0,0,0.97)'],
  ], 512);
  const portalVignetteMat = new THREE.MeshBasicMaterial({
    map: vignetteTex,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  });
  const portalVignette = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 9.5), portalVignetteMat);
  // Placed BETWEEN the dark bulkhead (z=0.008) and the self-luminous conduit tubes (z=0.024)
  portalVignette.position.z = 0.012;
  portalVignette.renderOrder = 2;
  portal.add(portalVignette);

  // Billowing dark charcoal-black smoke plumes + dedicated white steam ring swirling around the reactor
  const smoke = createVolumetricSmoke(lowEnd ? 9 : 22);
  scene.add(smoke.group);
  scene.add(smoke.whiteGroup);

  const {
    reactorGroup,
    outerHousing,
    contactShadow,
    doorBounceBlue,
    sideGlassMat,
    bayShadowRing,
    aoMesh,
    coreBlueHalo,
    coreBlueHaloMat,
    aoGeo,
    strapGeo,
    boltGeo,
    coilClipGeo,
  } = buildPhotorealMark1Reactor(
    reactorFrontMat,
    reactorAOMat,
    reactorGlowMat,
    copperBarrelMat,
    darkSteelMat,
    chromeMat,
    shadowTex,
    blueHaloTex,
    corePulseMat
  );
  scene.add(reactorGroup);

  const anamorphicFlare = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.56), anamorphicMat);
  anamorphicFlare.position.z = 0.06;
  reactorGroup.add(anamorphicFlare);

  const dustMotes = lowEnd ? null : createDustMotes(140);
  if (dustMotes) scene.add(dustMotes);

  function markLoaded() {
    loadedCount += 1;
    if (loadedCount >= 3) {
      fireReadyOnce();
      renderOnce(performance.now());
    }
  }

  const gateTex = loader.load(
    '/assets/hero-bulkhead-gate.jpg',
    (tex) => {
      if (disposed) { tex.dispose(); return; }
      const maps = splitGatePowerMaps(tex.image);
      gateBaseTex = maps.baseTex;
      gateGlowTex = maps.glowTex;
      gateBump = maps.bumpTex;
      gateRoughTex = maps.roughTex;
      tex.dispose();
      gateFrontMat.map = gateBaseTex;
      gateFrontMat.bumpMap = gateBump;
      gateFrontMat.roughnessMap = gateRoughTex;
      gateFrontMat.bumpScale = 0.068;
      gateFrontMat.needsUpdate = true;
      conduitMat.uniforms.uGlowTex.value = gateGlowTex;
      markLoaded();
    },
    undefined,
    () => markLoaded()
  );

  const reactorTex = loader.load(
    '/assets/hero-reactor-mark1.jpg',
    (tex) => {
      if (disposed) { tex.dispose(); return; }
      const maps = splitReactorPowerMaps(tex.image);
      reactorBaseTex = maps.baseTex;
      reactorGlowTex = maps.glowTex;
      reactorBump = maps.bumpTex;
      reactorRoughTex = maps.roughTex;
      tex.dispose();
      reactorFrontMat.map = reactorBaseTex;
      reactorFrontMat.bumpMap = reactorBump;
      reactorFrontMat.roughnessMap = reactorRoughTex;
      reactorFrontMat.bumpScale = 0.072;
      reactorFrontMat.needsUpdate = true;
      reactorGlowMat.uniforms.uGlowTex.value = reactorGlowTex;
      markLoaded();
    },
    undefined,
    () => markLoaded()
  );

  const coilTex = loader.load(
    '/assets/hero-copper-coil.jpg',
    (tex) => {
      if (disposed) { tex.dispose(); return; }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(4, 1);
      tex.anisotropy = 4;
      const tmpBumpCanvas = document.createElement('canvas');
      const bw = Math.min(512, tex.image.width || 512);
      const bh = Math.min(512, tex.image.height || 512);
      tmpBumpCanvas.width = bw;
      tmpBumpCanvas.height = bh;
      const bctx = tmpBumpCanvas.getContext('2d');
      bctx.drawImage(tex.image, 0, 0, bw, bh);
      const bd = bctx.getImageData(0, 0, bw, bh);
      for (let i = 0; i < bd.data.length; i += 4) {
        const lum = 0.299 * bd.data[i] + 0.587 * bd.data[i + 1] + 0.114 * bd.data[i + 2];
        const v = clamp(128 + (lum - 108) * 2.0, 0, 255);
        bd.data[i] = v;
        bd.data[i + 1] = v;
        bd.data[i + 2] = v;
      }
      bctx.putImageData(bd, 0, 0);
      coilBump = new THREE.CanvasTexture(tmpBumpCanvas);
      coilBump.wrapS = THREE.RepeatWrapping;
      coilBump.wrapT = THREE.RepeatWrapping;
      coilBump.repeat.set(4, 1);
      coilBump.anisotropy = 4;
      copperBarrelMat.map = tex;
      copperBarrelMat.bumpMap = coilBump;
      copperBarrelMat.bumpScale = 0.04;
      copperBarrelMat.needsUpdate = true;
      markLoaded();
    },
    undefined,
    () => markLoaded()
  );

  // Safety fallback so loader never stalls if network/asset hiccups
  const readyTimer = window.setTimeout(fireReadyOnce, 2500);

  let width = Math.max(1, container.clientWidth || window.innerWidth);
  let height = Math.max(1, container.clientHeight || window.innerHeight);
  let cachedDockAnchor = { x: -0.25, y: 0.0, scale: 0.29 };
  let gateBaseScale = 1.0;

  function projectRectToWorld(rect, diameterFrac = 0.86) {
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const ndcX = (cx / Math.max(1, width)) * 2 - 1;
    const ndcY = -(cy / Math.max(1, height)) * 2 + 1;
    const dist = Math.abs(camera.position.z);
    const vH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
    const vW = vH * camera.aspect;
    const desiredDia = (rect.width / Math.max(1, width)) * vW * diameterFrac;
    return {
      x: ndcX * vW * 0.5,
      y: ndcY * vH * 0.5,
      scale: clamp(desiredDia / 1.98, 0.08, 1.85),
    };
  }

  function refreshDockAnchor() {
    if (typeof getSocketRect !== 'function') return;
    const sockRect = getSocketRect();
    if (sockRect && sockRect.width > 8) {
      cachedDockAnchor = projectRectToWorld(sockRect, 0.86);
    }
  }

  function resize() {
    width = Math.max(1, container.clientWidth || window.innerWidth);
    height = Math.max(1, container.clientHeight || window.innerHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const isMob = width <= 768;
    camera.position.z = isMob ? 9.4 : width <= 1100 ? 8.2 : 7.5;
    camera.updateProjectionMatrix();

    // Exact 3D "cover" scaling so the 16:9 photorealistic gate fills 100% of EVERY screen ratio!
    const distGate = camera.position.z - (-0.46);
    const vHGate = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * distGate;
    const vWGate = vHGate * camera.aspect;
    gateBaseScale = Math.max(vWGate / GATE_W, vHGate / GATE_H) * 1.04;

    refreshDockAnchor();
  }
  resize();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(refreshDockAnchor);
  }

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);
  window.addEventListener('resize', resize, { passive: true });

  let state = { p: 0, pointerX: 0, pointerY: 0, active: true };
  let smoothPX = 0;
  let smoothPY = 0;
  let rafId = 0;
  let anchorRefreshedAfterReveal = false;
  const tmpVec = new THREE.Vector3();

  function renderOnce(now) {
    const t = now * 0.001;
    const p = state.p;
    const isMob = width <= 768;

    smoothPX += (state.pointerX - smoothPX) * 0.06;
    smoothPY += (state.pointerY - smoothPY) * 0.06;

    if (p >= 0.45 && !anchorRefreshedAfterReveal) {
      refreshDockAnchor();
      anchorRefreshedAfterReveal = true;
    } else if (p < 0.25 && anchorRefreshedAfterReveal) {
      anchorRefreshedAfterReveal = false;
    }

    const dockAnchor = cachedDockAnchor;
    const unlockT = easeInOutCubic(clamp((p - 0.02) / 0.10, 0, 1));
    const doorOpenT = easeInOutCubic(clamp((p - 0.08) / 0.44, 0, 1));
    const gateFadeT = smoothstep(0.36, 0.62, p);
    const travelT = easeInOutCubic(clamp((p - 0.22) / 0.56, 0, 1));
    const rotT = easeInOutCubic(clamp(p / 0.80, 0, 1));
    const snapBumpT = smoothstep(0.78, 0.84, p);

    const heartbeat = reducedMotion
      ? 0.35
      : Math.pow(0.5 + 0.5 * Math.sin(t * 2.0), 3.0) * 0.42 +
        Math.pow(0.5 + 0.5 * Math.sin(t * 2.0 - 0.52), 5.0) * 0.20;

    // Choreographed cold -> conduit inflow -> outside-in reactor ignition sequence!
    // Uses clamped per-frame delta so slow shader compilation never skips the cold unpowered start.
    // 0.00–0.35s: cold unpowered dark steel chamber (zero glow!)
    // 0.35–2.05s: sideways orange & blue energy races INWARD down all 8 glass conduits
    // 1.55–3.25s: reactor ignites strictly outside-in (sapphire ring -> 21 holes -> inner turbine core)
    if (readyFired) {
      const dt = lastFrameMs > 0 ? clamp((now - lastFrameMs) * 0.001, 0, 0.05) : 0;
      lastFrameMs = now;
      bootElapsed = Math.min(4.0, bootElapsed + dt);
    }
    const scrollPower = smoothstep(0.02, 0.22, p);
    const conduitFlowT = reducedMotion
      ? 1.0
      : Math.max(easeInOutCubic(clamp((bootElapsed - 0.35) / 1.70, 0, 1)), scrollPower);
    const reactorIgniteT = reducedMotion
      ? 1.0
      : Math.max(easeInOutCubic(clamp((bootElapsed - 1.55) / 1.70, 0, 1)), scrollPower);

    // 1) Heavy 2-piece armored titanium blast doors unlock & slide straight LEFT/RIGHT
    //    with blunt semicircular C-jaws, glowing amber hydraulic seams & pressurized smoke venting!
    portal.visible = gateFadeT < 0.99;
    if (portal.visible) {
      portal.scale.setScalar(gateBaseScale * (1 + doorOpenT * 0.08));
      portal.position.z = -0.46 - doorOpenT * 1.10;
      portal.rotation.z = 0;

      leftDoor.position.x = -doorOpenT * 6.4;
      rightDoor.position.x = doorOpenT * 6.4;
      for (let i = 0; i < lockClamps.length; i += 1) {
        lockClamps[i].position.x = unlockT * 0.22;
      }

      const gOp = 1 - gateFadeT;
      gateFrontMat.opacity = gOp;
      gateEdgeMat.opacity = gOp;
      portalVignetteMat.opacity = gOp * 0.84;

      // Amber hydraulic lock seam flares brightly as doors unlock & part, then fades cleanly
      const seamPulse = smoothstep(0.03, 0.14, p) * (1 - smoothstep(0.32, 0.56, p));
      seamGlowMat.opacity = seamPulse * 0.88 * gOp;

      const bayGlow = conduitFlowT * gOp;
      orangeBayL.intensity = bayGlow * 1.45;
      orangeBayR.intensity = bayGlow * 1.45;
      blueBayTL.intensity = bayGlow * 1.15;
      blueBayBR.intensity = bayGlow * 1.15;

      conduitMat.uniforms.uTime.value = reducedMotion ? 0 : t;
      conduitMat.uniforms.uFlow.value = conduitFlowT;
      conduitMat.uniforms.uOpacity.value = gOp;
    } else {
      seamGlowMat.opacity = 0;
      orangeBayL.intensity = 0;
      orangeBayR.intensity = 0;
      blueBayTL.intensity = 0;
      blueBayBR.intensity = 0;
    }

    // Billowing pressurized smoke bursts straight out between the parting doors & fills the dark void,
    // clearing completely off the front of TECHNOVATION once the reactor plugs into the circuit!
    const smokeBuild = smoothstep(0.05, 0.30, p);
    const smokePart = smoothstep(0.72, 0.88, p);
    const smokeEnv = (0.10 + smokeBuild * 0.86) * (1 - smokePart * 0.88);
    const smokeSpread = 1.0 + doorOpenT * 0.28 - smokePart * 0.10;
    for (let i = 0; i < smoke.wisps.length; i += 1) {
      const w = smoke.wisps[i];
      const wobble = reducedMotion ? 0 : t;
      const sx = w.baseX * smokeSpread + Math.sin(wobble * 0.22 + w.phase) * 0.42 + w.driftX * (wobble % 18) * 0.12;
      const sy = w.baseY * smokeSpread + Math.cos(wobble * 0.18 + w.phase) * 0.28 + Math.sin(wobble * 0.14 + i) * 0.20;
      w.sprite.position.set(sx, sy, w.baseZ + (w.isFore ? doorOpenT * 0.32 : 0));
      const sc = w.baseScale * (0.94 + smokeBuild * 0.26);
      w.sprite.scale.set(sc, sc * 0.84, 1);
      w.mat.rotation = w.phase + wobble * w.spin * 0.45;
      const foreClear = w.isFore ? (1 - smokePart) : 1.0;
      w.mat.opacity = clamp(smokeEnv * w.weight * foreClear * (reducedMotion ? 0.5 : 1.0), 0, 0.80);
    }

    // 2) Photorealistic Mark 1 Arc Reactor glides straight into TECHNOVATION's O-socket!
    const startScale = isMob ? 1.02 : 1.24;
    const snapZ = snapBumpT > 0 && snapBumpT < 1 ? -Math.sin(snapBumpT * Math.PI) * 0.12 : 0;

    // Keep hero reactor rich, crisp & restrained (zero blown-out white!); lift gently when shrunk into O-socket
    reactorGlowMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    reactorGlowMat.uniforms.uIgnite.value = reactorIgniteT;
    reactorGlowMat.uniforms.uPulse.value = heartbeat;
    reactorGlowMat.uniforms.uGlowGain.value = THREE.MathUtils.lerp(1.28, 1.82, travelT);
    sideGlassMat.emissiveIntensity = reactorIgniteT * (0.52 + heartbeat * 0.16);
    aoMesh.visible = true;
    reactorAOMat.opacity = THREE.MathUtils.lerp(0.48, 0.18, travelT);
    bayShadowRing.material.opacity = clamp((1 - gateFadeT) * 0.85, 0, 0.90);

    const zPos =
      THREE.MathUtils.lerp(0.28, 0.0, travelT) +
      Math.sin(travelT * Math.PI) * (isMob ? 0.52 : 0.72) +
      snapZ;
    const rX = THREE.MathUtils.lerp(0, dockAnchor.x, travelT);
    const rY = THREE.MathUtils.lerp(0, dockAnchor.y, travelT);
    const rScale = THREE.MathUtils.lerp(startScale, dockAnchor.scale, Math.pow(travelT, 0.88));

    reactorGroup.position.set(rX, rY, zPos);
    reactorGroup.scale.setScalar(rScale);

    // Wispy white cryo-smoke clinging around & trailing the Arc Reactor against charcoal black!
    smoke.whiteGroup.position.set(rX, rY, zPos);
    smoke.whiteGroup.scale.setScalar(rScale);
    const whiteBuild = Math.max(smoothstep(0.04, 0.24, p), smoothstep(0.55, 1.0, reactorIgniteT) * 0.42);
    const whiteClear = smoothstep(0.74, 0.90, p);
    const whiteEnv = whiteBuild * (1 - whiteClear * 0.92);
    for (let i = 0; i < smoke.whiteWisps.length; i += 1) {
      const ww = smoke.whiteWisps[i];
      const wobble = reducedMotion ? 0 : t;
      const a = ww.baseAngle + wobble * ww.orbitSpeed;
      const dist = ww.ringDist * (0.94 + smokeBuild * 0.26 + Math.sin(wobble * 0.35 + ww.phase) * 0.08);
      ww.sprite.position.set(Math.cos(a) * dist, Math.sin(a) * dist, ww.baseZ);
      const sc = ww.baseScale * (0.88 + smokeBuild * 0.30);
      ww.sprite.scale.set(sc, sc * 0.86, 1);
      ww.mat.rotation = ww.phase + wobble * ww.spin;
      ww.mat.opacity = clamp(whiteEnv * ww.weight * (reducedMotion ? 0.55 : 1.0), 0, 0.44);
    }

    // 3D tilt mid-flight reveals the deep Mark 1 exoskeleton cage, fins & glowing blue crystal ring!
    const tiltEnv = Math.sin(travelT * Math.PI);
    reactorGroup.rotation.y = tiltEnv * 0.48 + smoothPX * (0.09 * (1 - travelT * 0.72));
    reactorGroup.rotation.x = tiltEnv * -0.18 + smoothPY * (0.06 * (1 - travelT * 0.72));

    // Full smooth -360° scroll rotation landing cleanly upright on dock!
    const idleSpin = reducedMotion ? 0 : t * 0.12;
    outerHousing.rotation.z = -rotT * Math.PI * 2 + (1 - travelT) * idleSpin * 0.25;

    // Ground reactor smoothly into the vault bay cavity while doors are closed
    const fxEnv = 1 - smoothstep(0.30, 0.76, travelT);
    const coreLit = smoothstep(0.60, 1.0, reactorIgniteT);
    contactShadow.material.opacity = clamp((1 - gateFadeT) * 0.96, 0, 1);
    doorBounceBlue.material.opacity = clamp((1 - gateFadeT) * reactorIgniteT * (0.22 + heartbeat * 0.10), 0, 0.36);

    corePulseMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    corePulseMat.uniforms.uPulse.value = heartbeat;
    corePulseMat.uniforms.uIgnite.value = reactorIgniteT;

    // Tight soft sapphire atmosphere (no pinpoint white dot or foggy wash over chrome bezel)
    coreBlueHaloMat.opacity = clamp(coreLit * (0.14 + heartbeat * 0.06) * (0.65 + 0.35 * fxEnv), 0, 0.24);
    coreBlueHalo.scale.setScalar(0.94 + heartbeat * 0.06);

    anamorphicMat.uniforms.uPulse.value = heartbeat;
    anamorphicMat.uniforms.uOpacity.value = coreLit * (0.10 + heartbeat * 0.04) * fxEnv;

    if (dustMotes) {
      dustMotes.material.opacity = clamp((0.12 + 0.20 * reactorIgniteT) * fxEnv, 0, 0.36);
      if (!reducedMotion) {
        const pos = dustMotes.geometry.attributes.position.array;
        const basePos = dustMotes.userData.basePos;
        const speeds = dustMotes.userData.speeds;
        for (let i = 0; i < speeds.length; i += 1) {
          pos[i * 3 + 1] = ((basePos[i * 3 + 1] + t * speeds[i] + 4.0) % 8.0) - 4.0;
          pos[i * 3] = basePos[i * 3] + Math.sin(t * 0.35 + i) * 0.16;
        }
        dustMotes.geometry.attributes.position.needsUpdate = true;
      }
    }

    // Angled top-left key sweep + recessed rear cavity bounce (zero center pinpoint flashlight dot!)
    keyLight.position.set(-3.2 + smoothPX * 3.4, 4.6 - smoothPY * 2.2, 4.2);
    corePointLight.position.set(rX, rY, zPos - 0.36);
    corePointLight.intensity = coreLit * (4.2 + heartbeat * 1.0);

    camera.position.x = smoothPX * 0.06 * (1 - travelT);
    camera.position.y = -smoothPY * 0.04 * (1 - travelT);
    camera.lookAt(tmpVec.set(0, 0, 0));

    renderer.render(scene, camera);
  }

  function loop(now) {
    if (disposed) return;
    if (state.active) renderOnce(now);
    rafId = requestAnimationFrame(loop);
  }

  renderOnce(performance.now());
  rafId = requestAnimationFrame(loop);

  return {
    update(next) {
      state = { ...state, ...next };
    },
    setActive(flag) {
      state.active = Boolean(flag);
    },
    refreshAnchor: refreshDockAnchor,
    dispose() {
      disposed = true;
      window.clearTimeout(readyTimer);
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
      envTarget.dispose();
      gateTex.dispose();
      reactorTex.dispose();
      coilTex.dispose();
      gateBaseTex?.dispose();
      gateGlowTex?.dispose();
      reactorBaseTex?.dispose();
      reactorGlowTex?.dispose();
      gateBump?.dispose();
      gateRoughTex?.dispose();
      reactorBump?.dispose();
      reactorRoughTex?.dispose();
      coilBump?.dispose();
      edgeAlphaMap.dispose();
      shadowTex.dispose();
      blueHaloTex.dispose();
      reactorAOTex.dispose();
      reactorAOMat.dispose();
      aoGeo.dispose();
      disposeGeos.forEach((g) => g.dispose());
      seamGlowMat.dispose();
      strapGeo.dispose();
      boltGeo.dispose();
      coilClipGeo.dispose();
      bayShadowRing.geometry.dispose();
      bayShadowRing.material.map?.dispose();
      bayShadowRing.material.dispose();
      chromeMat.dispose();
      smoke.tex.dispose();
      smoke.wisps.forEach((w) => w.mat.dispose());
      smoke.whiteWisps.forEach((w) => w.mat.dispose());
      vignetteTex.dispose();
      portalVignetteMat.dispose();
      gateFrontMat.dispose();
      gateEdgeMat.dispose();
      reactorFrontMat.dispose();
      reactorGlowMat.dispose();
      sideGlassMat.dispose();
      conduitMat.dispose();
      copperBarrelMat.dispose();
      darkSteelMat.dispose();
      corePulseMat.dispose();
      anamorphicMat.dispose();
      contactShadow.material.dispose();
      doorBounceBlue.material.dispose();
      if (dustMotes) {
        dustMotes.geometry.dispose();
        dustMotes.material.dispose();
        dustMotes.userData.baseTex?.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
