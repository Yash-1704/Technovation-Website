import * as THREE from 'three';
import { isLowEndDevice, clamp, easeOutCubic, easeInOutCubic, smoothstep } from '../utils/device';

const CHAMBER_COUNT = 9;
const DOOR_SECTORS = 8;
const FIN_COUNT = 24;
const BOLT_COUNT = 18;

const COLOR_ORANGE = new THREE.Color(0xe85d22);
const COLOR_AMBER = new THREE.Color(0xff8c2a);
const COLOR_HOT_CORE = new THREE.Color(0xfff1dc);

/**
 * Movie-grade neutral dark brushed graphite/titanium hull maps:
 * Low-saturation cinema spacecraft steel (NO royal-blue toy tint!),
 * fine film micro-grain, subtle oil grime variation, crisp machined panel seams & rivets.
 */
function createGraphiteHullMaps(baseRgb = [46, 50, 56], variation = 20) {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  const [br, bg, bb] = baseRgb;
  ctx.fillStyle = `rgb(${br},${bg},${bb})`;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle brushed machining directionality
  for (let y = 0; y < size; y += 1) {
    const d = Math.floor((Math.random() - 0.5) * variation);
    ctx.fillStyle = `rgb(${clamp(br + d, 10, 210)},${clamp(bg + d, 10, 212)},${clamp(bb + d, 12, 218)})`;
    ctx.fillRect(0, y, size, 1);
    const bv = clamp(128 + d * 2.0, 64, 192);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 1);
  }

  // Soft uneven metallic oxidation / tonal patches for real lived-in metal feel
  for (let i = 0; i < 42; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rad = 28 + Math.random() * 88;
    const dark = Math.random() > 0.42;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, dark ? 'rgba(6,7,9,0.20)' : 'rgba(180,190,205,0.06)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine cinema surface grain (fast startup, crisp tactile finish)
  for (let i = 0; i < 950; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(215,222,232,0.055)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp machined recessed panel seams & tiny flush rivets
  const panels = [
    [16, 16, 228, 224],
    [260, 16, 236, 148],
    [260, 180, 236, 316],
    [16, 256, 228, 240],
  ];
  panels.forEach(([x, y, w, h], idx) => {
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(200,210,224,0.035)';
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = 'rgba(4,5,7,0.88)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(195,204,218,0.18)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

    bCtx.strokeStyle = '#181818';
    bCtx.lineWidth = 5;
    bCtx.strokeRect(x, y, w, h);

    [
      [x + 11, y + 11],
      [x + w - 11, y + 11],
      [x + 11, y + h - 11],
      [x + w - 11, y + h - 11],
    ].forEach(([px, py]) => {
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.beginPath();
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(180,190,202,0.34)';
      ctx.beginPath();
      ctx.arc(px - 0.5, py - 0.5, 1.1, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.28, 0.28);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(0.28, 0.28);

  return { map, bumpMap };
}

/** Realistic wound oxidized dark copper induction coil map. */
function createCoilMap() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const wires = 22;
  const w = size / wires;
  for (let i = 0; i < wires; i += 1) {
    const x = i * w;
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0.0, '#050201');
    g.addColorStop(0.24, '#361306');
    g.addColorStop(0.46, '#bd521e');
    g.addColorStop(0.56, '#f29b58');
    g.addColorStop(0.76, '#4d1a08');
    g.addColorStop(1.0, '#040100');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, w + 0.5, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * True brushed SILVER-ALUMINUM machined bezel ring with matching physical bumpMap:
 * Deeply laser-engraved dark-inked "PROOF THAT TECHNOVATION HAS A HEART"
 * catches specular light as if physically milled into solid silver metal!
 */
function createEngravedSilverBezelMaps() {
  const size = 1024;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);
  bCtx.fillStyle = '#d0d0d0';
  bCtx.fillRect(0, 0, size, size);

  // Real brushed lathe silver-metallic surface gradient
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.496, 0, Math.PI * 2);
  ctx.arc(cx, cy, size * 0.400, 0, Math.PI * 2, true);
  const bg = ctx.createRadialGradient(cx, cy, size * 0.400, cx, cy, size * 0.496);
  bg.addColorStop(0.0, '#4f5763');
  bg.addColorStop(0.10, '#a3adb9');
  bg.addColorStop(0.32, '#cdd4de');
  bg.addColorStop(0.55, '#dee4ec');
  bg.addColorStop(0.80, '#a8b0bc');
  bg.addColorStop(0.94, '#666e7a');
  bg.addColorStop(1.0, '#2e333a');
  ctx.fillStyle = bg;
  ctx.fill();

  // Cool neutral silver studio sweep (prevents peach/pink tint on the silver bezel!)
  ctx.clip();
  const sweep = ctx.createLinearGradient(0, 0, size, size);
  sweep.addColorStop(0.0, 'rgba(240,246,255,0.22)');
  sweep.addColorStop(0.28, 'rgba(16,20,26,0.20)');
  sweep.addColorStop(0.52, 'rgba(242,247,255,0.24)');
  sweep.addColorStop(0.76, 'rgba(16,20,26,0.24)');
  sweep.addColorStop(1.0, 'rgba(240,246,255,0.18)');
  ctx.fillStyle = sweep;
  ctx.fillRect(0, 0, size, size);

  // Fine concentric CNC lathe turning marks + micro grain (fast 1024px sharp finish!)
  for (let i = 0; i < 650; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const r = size * (0.402 + Math.random() * 0.092);
    const light = Math.random() > 0.48;
    ctx.strokeStyle = light ? 'rgba(255,255,255,0.16)' : 'rgba(20,26,34,0.18)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a, a + 0.08 + Math.random() * 0.22);
    ctx.stroke();

    bCtx.strokeStyle = light ? '#ececec' : '#a8a8a8';
    bCtx.lineWidth = 1.0;
    bCtx.beginPath();
    bCtx.arc(cx, cy, r, a, a + 0.08 + Math.random() * 0.22);
    bCtx.stroke();
  }
  ctx.restore();

  // Precision machined recessed groove rings (dark trough + silver lip highlight)
  const drawGroove = (r, color, bumpCol, lw) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.stroke();

    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.strokeStyle = bumpCol;
    bCtx.lineWidth = lw + 1;
    bCtx.stroke();
  };
  drawGroove(size * 0.491, 'rgba(255,255,255,0.72)', '#ffffff', 1.8);
  drawGroove(size * 0.482, 'rgba(18,22,28,0.88)', '#222222', 2.2);
  drawGroove(size * 0.422, 'rgba(18,22,28,0.82)', '#222222', 2.0);
  drawGroove(size * 0.413, 'rgba(255,255,255,0.78)', '#ffffff', 1.6);

  // 72 precision laser-etched degree vernier ticks along inner ring lip
  for (let i = 0; i < 72; i += 1) {
    const ang = (i * Math.PI * 2) / 72;
    const isMajor = i % 6 === 0;
    const r1 = size * 0.402;
    const r2 = size * (isMajor ? 0.412 : 0.408);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
    ctx.strokeStyle = isMajor ? 'rgba(16,20,26,0.92)' : 'rgba(24,30,38,0.58)';
    ctx.lineWidth = isMajor ? 1.6 : 1.0;
    ctx.stroke();
  }

  // TRUE DEBOSSED LASER-ENGRAVED TEXT (crisp dark charcoal groove + sharp silver bottom lip!)
  const radius = size * 0.453;
  ctx.font = '800 22px "IBM Plex Mono", "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  bCtx.font = '800 22px "IBM Plex Mono", "Courier New", monospace';
  bCtx.textAlign = 'center';
  bCtx.textBaseline = 'middle';

  const drawEngravedArcText = (str, startAngle, totalArc, flipBottom = false) => {
    const step = totalArc / Math.max(1, str.length - 1);
    for (let i = 0; i < str.length; i += 1) {
      const ch = str[i];
      const ang = startAngle + (flipBottom ? -i * step : i * step);
      const x = cx + Math.cos(ang) * radius;
      const y = cy + Math.sin(ang) * radius;
      const rot = ang + (flipBottom ? -Math.PI / 2 : Math.PI / 2);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(255,255,255,0.84)';
      ctx.fillText(ch, 0.9, 1.2);
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.fillText(ch, -0.6, -0.7);
      ctx.fillStyle = '#0e1217';
      ctx.fillText(ch, 0, 0);
      ctx.restore();

      bCtx.save();
      bCtx.translate(x, y);
      bCtx.rotate(rot);
      bCtx.fillStyle = '#121212';
      bCtx.fillText(ch, 0, 0);
      bCtx.restore();
    }
  };

  drawEngravedArcText('PROOF THAT TECHNOVATION HAS A HEART', -Math.PI * 0.92, Math.PI * 0.84, false);
  [0, Math.PI].forEach((a) => {
    const px = cx + Math.cos(a) * radius;
    const py = cy + Math.sin(a) * radius;
    ctx.beginPath();
    ctx.arc(px, py, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = '#d44810';
    ctx.fill();
    ctx.strokeStyle = 'rgba(18,22,28,0.72)';
    ctx.lineWidth = 1;
    ctx.stroke();

    bCtx.beginPath();
    bCtx.arc(px, py, 4.4, 0, Math.PI * 2);
    bCtx.fillStyle = '#141414';
    bCtx.fill();
  });
  drawEngravedArcText('TECHNOVATION · HEART CORE', Math.PI * 0.78, Math.PI * 0.56, true);

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

/**
 * Baked deep-shadow optical cavity floor inside the arc reactor:
 * Fiery molten orange furnace glow radiating outward from the central core,
 * transitioning realistically into icy-blue chamber bounce pools & deep black AO slots!
 */
function createInteriorWellTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#040507';
  ctx.fillRect(0, 0, size, size);

  // Deep central ELECTRIC BLUE plasma bounce inside the inner turbine well (framing the bold orange T!)
  const coreBlue = ctx.createRadialGradient(cx, cy, size * 0.02, cx, cy, size * 0.44);
  coreBlue.addColorStop(0.0, 'rgba(64,196,255,0.98)');
  coreBlue.addColorStop(0.28, 'rgba(18,128,255,0.92)');
  coreBlue.addColorStop(0.56, 'rgba(8,72,204,0.82)');
  coreBlue.addColorStop(0.80, 'rgba(4,28,88,0.92)');
  coreBlue.addColorStop(1.0, '#020916');
  ctx.fillStyle = coreBlue;
  ctx.fillRect(0, 0, size, size);

  // Cool cyan-blue bounce pools underneath each of the 9 outer emitter chambers
  for (let i = 0; i < CHAMBER_COUNT; i += 1) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / CHAMBER_COUNT;
    const px = cx + Math.cos(a) * size * 0.345;
    const py = cy - Math.sin(a) * size * 0.345;
    const cg = ctx.createRadialGradient(px, py, 0, px, py, size * 0.14);
    cg.addColorStop(0.0, 'rgba(190,236,255,0.84)');
    cg.addColorStop(0.40, 'rgba(28,142,255,0.42)');
    cg.addColorStop(0.78, 'rgba(8,52,115,0.10)');
    cg.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(px, py, size * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep black radial shadow divider trenches
  for (let i = 0; i < CHAMBER_COUNT; i += 1) {
    const a = Math.PI / 2 + ((i + 0.5) * Math.PI * 2) / CHAMBER_COUNT;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-a);
    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.fillRect(size * 0.24, -size * 0.036, size * 0.22, size * 0.072);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Realistic optical feathered emitter lens window with micro-cell optical diffuser grid (256x256!). */
function createEmitterWindowMap() {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#052c6e';
  ctx.fillRect(0, 0, w, h);

  const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 6, w * 0.5, h * 0.5, w * 0.62);
  g.addColorStop(0.0, '#f4fcff');
  g.addColorStop(0.32, '#c2ebff');
  g.addColorStop(0.62, '#2aa0ff');
  g.addColorStop(0.88, '#0852b8');
  g.addColorStop(1.0, '#021638');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Fine crisp optical horizontal + vertical micro-diffuser lattice lines
  ctx.fillStyle = 'rgba(6,44,108,0.22)';
  for (let y = 12; y < h; y += 12) ctx.fillRect(0, y, w, 1.8);
  ctx.fillStyle = 'rgba(6,44,108,0.10)';
  for (let x = 24; x < w; x += 24) ctx.fillRect(x, 0, 1.4, h);

  // Crisp subtle edge vignette inside glass bezel
  ctx.strokeStyle = 'rgba(0,12,38,0.75)';
  ctx.lineWidth = 10;
  ctx.strokeRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSoftGlowTex(stops) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx * 0.90);
  stops.forEach(([off, col]) => g.addColorStop(off, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft linear glowing beam reflection texture cast by each power conduit onto the brushed steel panel. */
function createConduitGlowTex(rgbCore, rgbMid) {
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Vertical soft Gaussian falloff across the conduit strip (zero harsh edge!)
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, 'rgba(0,0,0,0)');
  g.addColorStop(0.24, `rgba(${rgbMid},0.16)`);
  g.addColorStop(0.44, `rgba(${rgbMid},0.52)`);
  g.addColorStop(0.50, `rgba(${rgbCore},0.92)`);
  g.addColorStop(0.56, `rgba(${rgbMid},0.52)`);
  g.addColorStop(0.76, `rgba(${rgbMid},0.16)`);
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createChamberGeo(rInner, rOuter, halfAngInner, halfAngOuter) {
  const shape = new THREE.Shape();
  const steps = 4;
  for (let i = 0; i <= steps; i += 1) {
    const a = -halfAngInner + (2 * halfAngInner * i) / steps;
    const x = Math.cos(a) * rInner;
    const y = Math.sin(a) * rInner;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i -= 1) {
    const a = -halfAngOuter + (2 * halfAngOuter * i) / steps;
    shape.lineTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter);
  }
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y);
    const ang = Math.atan2(y, x);
    uv.setXY(
      i,
      clamp((ang / halfAngOuter) * 0.5 + 0.5, 0, 1),
      clamp((r - rInner) / Math.max(0.001, rOuter - rInner), 0, 1)
    );
  }
  uv.needsUpdate = true;
  return geo;
}

/** Realistic movie-lighting environment: crisp neutral softbox + cool slate sky + molten burnt-orange rim! */
function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0d0f13);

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

  // Rich dark charcoal studio environment with strong colored specular reflection ribbons
  // on ALL sides (top, left, right, AND bottom) so shiny brushed metal catches orange & blue!
  addPanel(new THREE.Color(2.2, 2.35, 2.6), [0, 5.8, 3.6], [11.0, 1.6]);
  // Strong left electric-blue + lower-left blue specular strips
  addPanel(new THREE.Color(0.32, 1.15, 2.45), [-6.2, 1.8, 3.0], [2.8, 6.0]);
  addPanel(new THREE.Color(0.28, 1.05, 2.25), [-3.6, -5.2, 3.4], [5.8, 1.9]);
  // Strong right burnt-orange + lower-right orange specular strips
  addPanel(new THREE.Color(2.45, 0.92, 0.24), [6.2, -0.4, 3.0], [2.8, 6.0]);
  addPanel(new THREE.Color(2.30, 0.86, 0.22), [3.6, -5.2, 3.4], [5.8, 1.9]);
  // Crisp lower cool-silver key bounce illuminating bottom blast-door bevels & collars
  addPanel(new THREE.Color(1.55, 1.68, 1.95), [0, -5.8, 3.6], [10.5, 1.4]);
  // Front neutral ring highlight for machined chamfer glints
  addPanel(new THREE.Color(0.95, 1.02, 1.14), [0, 0, 5.4], [2.6, 2.6]);
  // Upper-left/upper-right cross-tint fills for balanced color reflection across every sector
  addPanel(new THREE.Color(1.65, 0.68, 0.18), [-3.2, 5.2, 3.2], [4.4, 1.4]);
  addPanel(new THREE.Color(0.24, 0.88, 1.95), [3.2, 5.2, 3.2], [4.4, 1.4]);

  const target = pmrem.fromScene(envScene, 0.025);
  geo.dispose();
  panels.forEach((m) => m.material.dispose());
  pmrem.dispose();
  return target;
}

/**
 * Electric Icy-BLUE Inner Circle Plasma Shader!
 * Fully fills the circle behind the bold glowing orange Technovation "T" emblem
 * with vibrant cobalt/cyan energy — zero muddy gray trough or additive bleed!
 */
function createBlueCorePlasmaMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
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
      uniform float uTime;
      uniform float uPulse;
      varying vec2 vUv;

      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float r = length(c);
        if (r > 1.0) discard;
        float a = atan(c.y, c.x);

        // Subtle animated radial energy ripples inside the plasma chamber
        float ripple = 0.90 + 0.10 * sin(a * 4.0 - uTime * 1.6) + 0.04 * cos(a * 8.0 + uTime * 2.2);
        float swirl = 0.5 + 0.5 * sin(a * 6.0 + r * 5.0 - uTime * 1.4);

        // Rich full-disc glowing blue base (eliminates dark/gray trough behind the orange T!)
        float discFill = mix(0.86, 0.54, smoothstep(0.0, 0.92, r));
        float innerCore = exp(-r * r * 2.2) * (0.48 + 0.18 * uPulse);
        float midPulseRing = exp(-pow((r - 0.52) * 8.5, 2.0)) * 0.22 * (0.85 + 0.15 * swirl);
        float outerRing = exp(-pow((r - 0.81) * 14.0, 2.0)) * 0.72 * ripple;
        float outerBezelShade = smoothstep(1.0, 0.86, r);

        float energy = clamp((discFill + innerCore + midPulseRing + outerRing) * (0.94 + 0.10 * uPulse), 0.0, 1.38);

        vec3 deepSapphire = vec3(0.01, 0.16, 0.56);
        vec3 cobaltBlue = vec3(0.02, 0.42, 0.96);
        vec3 electricCyan = vec3(0.16, 0.76, 1.0);
        vec3 iceHighlight = vec3(0.68, 0.94, 1.0);

        vec3 col = mix(deepSapphire, cobaltBlue, smoothstep(0.28, 0.72, energy));
        col = mix(col, electricCyan, smoothstep(0.72, 1.08, energy));
        col = mix(col, iceHighlight, smoothstep(1.08, 1.36, energy));

        // Slight rich sapphire edge vignette right against the steel bezel for depth
        col *= mix(0.62, 1.0, smoothstep(0.99, 0.85, r));

        gl_FragColor = vec4(col, outerBezelShade);
      }
    `,
  });
}

/** Builds a bold beveled aerospace-cut Technovation "T" emblem shape. */
function createBoldTShape(scale = 1.0) {
  const s = new THREE.Shape();
  const topY = 0.245 * scale;
  const barBotY = 0.125 * scale;
  const botY = -0.255 * scale;
  const halfTopW = 0.275 * scale;
  const halfInnerBarW = 0.245 * scale;
  const halfStemW = 0.072 * scale;
  const chamfer = 0.028 * scale;

  // Bold geometric monogram T with precision-angled aerospace ends
  s.moveTo(-halfTopW + chamfer, topY);
  s.lineTo(halfTopW - chamfer, topY);
  s.lineTo(halfTopW, topY - chamfer);
  s.lineTo(halfInnerBarW, barBotY);
  s.lineTo(halfStemW, barBotY);
  s.lineTo(halfStemW, botY + chamfer);
  s.lineTo(halfStemW - chamfer, botY);
  s.lineTo(-halfStemW + chamfer, botY);
  s.lineTo(-halfStemW, botY + chamfer);
  s.lineTo(-halfStemW, barBotY);
  s.lineTo(-halfInnerBarW, barBotY);
  s.lineTo(-halfTopW, topY - chamfer);
  s.closePath();
  return s;
}

/**
 * Bold Glowing Orange Technovation "T" Emblem seated inside the electric-blue inner circle!
 * Multi-layer machined steel drop-shadow bezel + fiery glowing orange face + hot amber core line!
 */
function buildTechnovationTEmblem(mats, orangeGlowTex, shadowTex) {
  const group = new THREE.Group();

  // Tight T-silhouette sapphire-dark drop shadow (never greys out the glowing blue circle!)
  const tCastShadowMat = new THREE.MeshBasicMaterial({
    color: 0x020f2e,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const tCastShadow = new THREE.Mesh(
    new THREE.ShapeGeometry(createBoldTShape(1.22)),
    tCastShadowMat
  );
  tCastShadow.position.set(0.012, -0.018, -0.036);
  group.add(tCastShadow);

  // Heavy stepped milled steel rear shadow casing (deep 3D extrusion lifting the T cleanly!)
  const housingGeo = new THREE.ExtrudeGeometry(createBoldTShape(1.14), {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  housingGeo.translate(0, 0, -0.034);
  const housingMesh = new THREE.Mesh(housingGeo, mats.cavityBlack);
  housingMesh.position.z = -0.016;
  group.add(housingMesh);

  // Subtle brushed dark-titanium outer stepped bevel hugging the glowing orange face
  const rimGeo = new THREE.ExtrudeGeometry(createBoldTShape(1.06), {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.009,
    bevelSegments: 2,
  });
  rimGeo.translate(0, 0, -0.022);
  const rimMesh = new THREE.Mesh(rimGeo, mats.darkTitanium);
  rimMesh.position.z = 0.010;
  group.add(rimMesh);

  // Precision micro hex mounting fasteners on the dark collar corners (realistic machined prop detail!)
  const rivetGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.018, 6);
  rivetGeo.rotateX(Math.PI / 2);
  [
    [-0.265, 0.20],
    [0.265, 0.20],
    [0.0, -0.255],
  ].forEach(([rx, ry]) => {
    const rv = new THREE.Mesh(rivetGeo, mats.chrome);
    rv.position.set(rx, ry, 0.034);
    group.add(rv);
  });

  // Bold, clean, solid glowing DARK-ORANGE "T" front face (no inner sticks or cutout!)
  const glowGeo = new THREE.ExtrudeGeometry(createBoldTShape(0.95), {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  glowGeo.translate(0, 0, -0.017);
  // Normalize UVs across the T silhouette so the internal glowing orange gradient fills evenly
  const gp = glowGeo.attributes.position;
  const gu = glowGeo.attributes.uv;
  for (let i = 0; i < gp.count; i += 1) {
    const x = gp.getX(i);
    const y = gp.getY(i);
    gu.setXY(i, clamp((x + 0.28) / 0.56, 0, 1), clamp((y + 0.26) / 0.52, 0, 1));
  }
  gu.needsUpdate = true;
  const glowMesh = new THREE.Mesh(glowGeo, mats.tEmblemGlow);
  glowMesh.position.z = 0.032;
  group.add(glowMesh);

  // Tight rich orange optical rim glow hugging the bold T without graying out the blue well
  const tHaloMat = new THREE.SpriteMaterial({
    map: orangeGlowTex,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const tHalo = new THREE.Sprite(tHaloMat);
  tHalo.scale.set(0.84, 0.84, 1);
  tHalo.position.set(0, 0.01, 0.014);
  group.add(tHalo);

  return { group, tHalo, tHaloMat, tShadowMat: tCastShadow.material };
}

/**
 * Clean, Realistic Hard-Surface Brushed-Graphite Spaceship Iris Doors.
 * NO chunky rubber torus donuts, NO boxy cartoon blocks!
 * Heavy overlapping beveled graphite steel plates seal the full screen cleanly at p = 0
 * and slide straight apart to reveal TECHNOVATION directly behind them!
 */
function buildSpaceshipIrisDoors(mats) {
  const portal = new THREE.Group();
  portal.position.z = -0.56;

  // Shared sculpted heavy bevel blast-door plate extending seamlessly past ALL 4 corners
  const doorShape = new THREE.Shape();
  doorShape.moveTo(0.88, -0.44);
  doorShape.lineTo(8.30, -3.76);
  doorShape.lineTo(8.65, 0.0);
  doorShape.lineTo(8.30, 3.76);
  doorShape.lineTo(0.88, 0.44);
  doorShape.closePath();

  const doorGeo = new THREE.ExtrudeGeometry(doorShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.032,
    bevelSegments: 1,
  });
  doorGeo.translate(0, 0, -0.11);

  // Extended conduit strips reach all the way inward (x=0.86) to plug directly into the arc reactor rim!
  const railGeo = new THREE.BoxGeometry(7.6, 0.042, 0.040);
  const railCoreGeo = new THREE.BoxGeometry(7.6, 0.016, 0.048);
  const glowPlaneGeo = new THREE.PlaneGeometry(7.6, 1.18);
  const collarPlateGeo = new THREE.BoxGeometry(1.12, 0.46, 0.068);
  const clampBarGeo = new THREE.BoxGeometry(0.082, 0.52, 0.084);
  const doorSectors = [];

  for (let i = 0; i < DOOR_SECTORS; i += 1) {
    const a = (i * Math.PI * 2) / DOOR_SECTORS + Math.PI / 8;
    const isOrange = i % 2 === 0;
    const pivot = new THREE.Group();
    pivot.rotation.z = a;
    portal.add(pivot);

    const door = new THREE.Group();
    door.position.z = isOrange ? -0.12 : -0.20;
    pivot.add(door);

    const slab = new THREE.Mesh(doorGeo, isOrange ? mats.doorGraphite : mats.doorGraphiteDark);
    door.add(slab);

    // Brushed charcoal-silver power-feed collar plugging tightly into the arc reactor silver rim
    const collar = new THREE.Mesh(collarPlateGeo, mats.doorCollarSilver);
    collar.position.set(1.42, 0, 0.132);
    door.add(collar);

    // Twin machined silver clamp brackets on each power-feed collar
    [1.16, 1.78].forEach((cx) => {
      const clampBar = new THREE.Mesh(clampBarGeo, mats.doorClampSilver);
      clampBar.position.set(cx, 0, 0.14);
      door.add(clampBar);
    });

    // Soft additive orange/blue light reflection spilled directly across the brushed steel door panel!
    const reflectionPlane = new THREE.Mesh(
      glowPlaneGeo,
      isOrange ? mats.doorGlowOrange : mats.doorGlowBlue
    );
    reflectionPlane.position.set(4.66, 0, 0.160);
    door.add(reflectionPlane);

    // Bright energized conduit strip physically connected right into the arc reactor at p = 0!
    const seam = new THREE.Mesh(railGeo, isOrange ? mats.seamSubtleOrange : mats.seamSubtleSteel);
    seam.position.set(4.66, 0, 0.164);
    door.add(seam);

    const seamHot = new THREE.Mesh(railCoreGeo, isOrange ? mats.seamCoreOrange : mats.seamCoreBlue);
    seamHot.position.set(4.66, 0, 0.172);
    door.add(seamHot);

    doorSectors.push(door);
  }

  return { portal, doorSectors };
}

/**
 * Photorealistic Counter-Rotating Arc Reactor Core:
 * - Heavy cast AO drop shadow disc grounding it physically onto the closed doors behind it
 * - Brushed neutral graphite bezel with laser engraving
 * - Deep recessed shadow well with 18 radial turbine vanes
 * - 9 soft-optical icy-blue emitter chambers + oxidized copper coil bridges
 * - Blazing molten ORANGE-WHITE central triangular core creating unforgettable contrast!
 */
function buildArcReactorCore(mats, nucleusMat, bezelMaps, wellTex, shadowTex, orangeGlowTex, blueHaloTex) {
  const reactorGroup = new THREE.Group();

  // Real physical contact drop shadow cast directly onto the blast doors behind the reactor
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    })
  );
  contactShadow.position.z = -0.34;
  reactorGroup.add(contactShadow);

  const outerHousing = new THREE.Group();
  reactorGroup.add(outerHousing);

  // Gleaming brushed SILVER lining around the very outer circumference of the arc reactor
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(1.005, 0.056, 16, 56), mats.silverLining);
  outerHousing.add(outerRim);

  const engravedPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(2.04, 2.04),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bezelMaps.map,
      bumpMap: bezelMaps.bumpMap,
      bumpScale: 0.026,
      transparent: true,
      metalness: 0.86,
      roughness: 0.22,
      envMapIntensity: 1.42,
      depthWrite: false,
    })
  );
  engravedPlate.position.z = 0.092;
  outerHousing.add(engravedPlate);

  const boltGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.044, 6);
  boltGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < BOLT_COUNT; i += 1) {
    const a = (i * Math.PI * 2) / BOLT_COUNT;
    const b = new THREE.Mesh(boltGeo, i % 3 === 0 ? mats.copperMuted : mats.chrome);
    b.position.set(Math.cos(a) * 0.995, Math.sin(a) * 0.995, 0.052);
    outerHousing.add(b);
  }

  // Deep rear cylindrical stator drum & 24 brushed titanium cooling fins
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.72, 0.56, 36), mats.cavityBlack);
  drum.rotation.x = Math.PI / 2;
  drum.position.z = -0.28;
  outerHousing.add(drum);

  const backTrim = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.042, 12, 42), mats.copperMuted);
  backTrim.position.z = -0.44;
  outerHousing.add(backTrim);

  const finGeo = new THREE.BoxGeometry(0.025, 0.24, 0.28);
  for (let i = 0; i < FIN_COUNT; i += 1) {
    const a = (i * Math.PI * 2) / FIN_COUNT;
    const fin = new THREE.Mesh(finGeo, i % 3 === 0 ? mats.chrome : mats.darkTitanium);
    fin.position.set(Math.cos(a) * 0.66, Math.sin(a) * 0.66, -0.34);
    fin.rotation.z = a + Math.PI / 2;
    outerHousing.add(fin);
  }

  const wellFloor = new THREE.Mesh(
    new THREE.CircleGeometry(0.86, 48),
    new THREE.MeshBasicMaterial({ map: wellTex })
  );
  wellFloor.position.z = -0.012;
  outerHousing.add(wellFloor);

  // Heavy deep shadow AO trench around the outer chamber wall
  const shadowWellRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.058, 12, 48), mats.cavityBlack);
  shadowWellRing.position.z = 0.022;
  outerHousing.add(shadowWellRing);

  // 18 radial turbine vanes visibly recessed inside the deep dark cavity
  const vaneGeo = new THREE.BoxGeometry(0.020, 0.22, 0.028);
  for (let v = 0; v < 18; v += 1) {
    const va = (v * Math.PI * 2) / 18;
    const vane = new THREE.Mesh(vaneGeo, mats.darkTitanium);
    vane.position.set(Math.cos(va) * 0.67, Math.sin(va) * 0.67, 0.008);
    vane.rotation.z = va + Math.PI / 2 + 0.35;
    outerHousing.add(vane);
  }

  // Rotating 9-Chamber Emitter & Real 3D Wound Copper Wire Coil Rotor!
  const chamberRotor = new THREE.Group();
  reactorGroup.add(chamberRotor);

  const chamberGeo = createChamberGeo(0.545, 0.795, 0.165, 0.175);
  const frameGeo = new THREE.BoxGeometry(0.285, 0.095, 0.112);
  const wireTurnGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.017, 10);
  wireTurnGeo.rotateZ(Math.PI / 2);
  const clampGeo = new THREE.BoxGeometry(0.026, 0.148, 0.126);
  const rivetGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.142, 6);
  rivetGeo.rotateX(Math.PI / 2);
  const lugGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.036, 8);
  lugGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < CHAMBER_COUNT; i += 1) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / CHAMBER_COUNT;
    const g = new THREE.Group();
    g.rotation.z = a;

    const win = new THREE.Mesh(chamberGeo, mats.chamberGlow);
    win.position.z = 0.036;
    g.add(win);

    const bg = new THREE.Group();
    bg.rotation.z = Math.PI / CHAMBER_COUNT;

    const housing = new THREE.Mesh(frameGeo, mats.cavityBlack);
    housing.position.set(0.675, 0, 0.044);
    bg.add(housing);

    // Real 3D bundle of 9 individually rounded wound copper wire turns per coil spool!
    for (let w = -4; w <= 4; w += 1) {
      const matWire = w % 2 === 0 ? mats.copperMuted : mats.copperCoil;
      const turn = new THREE.Mesh(wireTurnGeo, matWire);
      turn.scale.set(1, 1, 0.85);
      turn.position.set(0.675 + w * 0.022, 0, 0.058);
      bg.add(turn);
    }

    // Precision dark steel end clamps + micro hex rivets anchoring each wire spool
    [-0.104, 0.104].forEach((dx) => {
      const cl = new THREE.Mesh(clampGeo, mats.darkTitanium);
      cl.position.set(0.675 + dx, 0, 0.066);
      bg.add(cl);

      [-0.046, 0.046].forEach((dy) => {
        const rv = new THREE.Mesh(rivetGeo, mats.chrome);
        rv.position.set(0.675 + dx, dy, 0.068);
        bg.add(rv);
      });
    });

    // Twin arched 3D braided jumper wires linking each outer spool into the inner wire ring!
    [-0.028, 0.028].forEach((offY, idx) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.57, offY, 0.062),
        new THREE.Vector3(0.535, offY * 1.15, 0.092),
        new THREE.Vector3(0.495, offY * 0.65, 0.080),
      ]);
      const jGeo = new THREE.TubeGeometry(curve, 6, 0.0085, 5, false);
      const jumper = new THREE.Mesh(jGeo, idx === 0 ? mats.copperMuted : mats.reactorRim);
      bg.add(jumper);

      const lug = new THREE.Mesh(lugGeo, mats.chrome);
      lug.position.set(0.495, offY * 0.65, 0.072);
      bg.add(lug);
    });

    g.add(bg);
    chamberRotor.add(g);
  }

  // Counter-Rotating Inner Ring Wrapped in 36 REAL 3D Toroidal Copper & Steel Wire Coils!
  // (Replaces flat floating rectangles with crisp hand-wound electromagnet wiring!)
  const statorRotor = new THREE.Group();
  reactorGroup.add(statorRotor);

  const coreCableRing = new THREE.Mesh(new THREE.TorusGeometry(0.470, 0.022, 12, 56), mats.cavityBlack);
  coreCableRing.position.z = 0.064;
  statorRotor.add(coreCableRing);

  const sOuterGuide = new THREE.Mesh(new THREE.TorusGeometry(0.515, 0.015, 10, 56), mats.reactorRim);
  sOuterGuide.position.z = 0.074;
  statorRotor.add(sOuterGuide);

  const coilLoopGeo = new THREE.TorusGeometry(0.036, 0.0082, 6, 10);
  for (let i = 0; i < 36; i += 1) {
    const a = (i * Math.PI * 2) / 36;
    const wireMat =
      i % 3 === 0 ? mats.copperMuted : i % 3 === 1 ? mats.reactorRim : mats.copperCoil;
    const loop = new THREE.Mesh(coilLoopGeo, wireMat);
    loop.position.set(Math.cos(a) * 0.470, Math.sin(a) * 0.470, 0.066);
    // Wrap loop cleanly perpendicular around the circular stator core cable!
    loop.rotation.set(Math.PI / 2, 0, a + Math.PI / 2);
    loop.rotateY(0.18); // Subtle helical wind pitch like real copper coil wire!
    statorRotor.add(loop);
  }

  // 18 recessed wire-tie crimp collars spaced cleanly around the inner wound ring
  const crimpGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.028, 8);
  crimpGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 18; i += 1) {
    const a = (i * Math.PI * 2) / 18;
    const crimp = new THREE.Mesh(crimpGeo, i % 2 === 0 ? mats.chrome : mats.darkTitanium);
    crimp.position.set(Math.cos(a) * 0.470, Math.sin(a) * 0.470, 0.094);
    statorRotor.add(crimp);
  }

  // Delicate secondary braided inner conductor wire running continuously along r = 0.440
  const innerWireRing = new THREE.Mesh(new THREE.TorusGeometry(0.440, 0.010, 8, 56), mats.copperMuted);
  innerWireRing.position.z = 0.082;
  statorRotor.add(innerWireRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.422, 0.022, 14, 56), mats.chrome);
  innerRing.position.z = 0.074;
  reactorGroup.add(innerRing);

  const outerChamberRing = new THREE.Mesh(new THREE.TorusGeometry(0.822, 0.026, 14, 56), mats.reactorRim);
  outerChamberRing.position.z = 0.074;
  reactorGroup.add(outerChamberRing);

  // Subtle crisp sapphire optical bevel ring catching specular glare over the plasma chamber
  const quartzRim = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.008, 10, 56), mats.chrome);
  quartzRim.position.z = 0.118;
  reactorGroup.add(quartzRim);

  // Electric icy-BLUE inner circle plasma + bold glowing ORANGE Technovation "T" emblem!
  const nucleusDisc = new THREE.Mesh(new THREE.CircleGeometry(0.43, 48), nucleusMat);
  nucleusDisc.position.z = 0.048;
  reactorGroup.add(nucleusDisc);

  const coreBlueHaloMat = new THREE.SpriteMaterial({
    map: blueHaloTex,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreBlueHalo = new THREE.Sprite(coreBlueHaloMat);
  coreBlueHalo.scale.set(1.56, 1.56, 1);
  coreBlueHalo.position.z = 0.062;
  reactorGroup.add(coreBlueHalo);

  const { group: tRotor, tHalo, tHaloMat, tShadowMat } = buildTechnovationTEmblem(mats, orangeGlowTex, shadowTex);
  tRotor.position.z = 0.098;
  reactorGroup.add(tRotor);

  return {
    reactorGroup,
    outerHousing,
    chamberRotor,
    statorRotor,
    tRotor,
    tHalo,
    tHaloMat,
    tShadowMat,
    contactShadow,
    coreBlueHalo,
    coreBlueHaloMat,
    engravedMat: engravedPlate.material,
    wellMat: wellFloor.material,
  };
}

/**
 * Movie-Grade Graphite Spaceship Iris Portal & Rotating Orange-Core Arc Reactor.
 * No chunky torus donuts, no Lego blocks — heavy cast shadows, crisp brushed steel, 60 FPS!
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

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowEnd ? 1.15 : 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.domElement.className = 'rh-canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const envTarget = buildStudioEnvironment(renderer);
  scene.environment = envTarget.texture;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  camera.position.set(0, 0, 7.6);
  camera.lookAt(0, 0, 0);

  // Focused dark cinema lighting: shiny charcoal-black brushed steel + vivid blue & orange reflections on ALL sides!
  scene.add(new THREE.AmbientLight(0x464e5c, 1.05));
  scene.add(new THREE.HemisphereLight(0xc8d4e6, 0x3b4454, 1.05));

  const keyLight = new THREE.DirectionalLight(0xf2f4f8, 1.95);
  keyLight.position.set(1.2, 5.2, 6.4);
  scene.add(keyLight);

  const rimLeft = new THREE.DirectionalLight(0x42a4ff, 1.45);
  rimLeft.position.set(-5.8, 2.0, 4.0);
  scene.add(rimLeft);

  const rimRight = new THREE.DirectionalLight(0xf07222, 1.50);
  rimRight.position.set(5.8, -0.6, 4.0);
  scene.add(rimRight);

  // Lower bounce lights so bottom blast-door panels, collars & clamps catch vivid colored reflections!
  const bottomBlueFill = new THREE.DirectionalLight(0x38a2ff, 1.25);
  bottomBlueFill.position.set(-3.8, -5.4, 4.4);
  scene.add(bottomBlueFill);

  const bottomOrangeFill = new THREE.DirectionalLight(0xf27624, 1.28);
  bottomOrangeFill.position.set(3.8, -5.4, 4.4);
  scene.add(bottomOrangeFill);

  const coreBlueLight = new THREE.PointLight(0x2ea8ff, 4.0, 4.8, 2.0);
  coreBlueLight.position.set(0, 0, 1.15);
  scene.add(coreBlueLight);

  // Brushed charcoal-black-silverish hull maps (every diagonal panel & seam clearly visible!)
  const graphiteMaps = createGraphiteHullMaps([112, 118, 128], 32);
  const darkGraphiteMaps = createGraphiteHullMaps([92, 98, 108], 28);
  const coilMap = createCoilMap();
  const bezelMaps = createEngravedSilverBezelMaps();
  const wellTex = createInteriorWellTexture();
  const windowMap = createEmitterWindowMap();
  const shadowTex = createSoftGlowTex([
    [0.0, 'rgba(0,0,0,0.94)'],
    [0.54, 'rgba(0,0,0,0.78)'],
    [0.74, 'rgba(0,0,0,0.34)'],
    [0.92, 'rgba(0,0,0,0.06)'],
    [1.0, 'rgba(0,0,0,0)'],
  ]);
  // TRUE rich dark glowy ORANGE (NO red squaring, NO pale yellow blowout!)
  const tFaceTex = createSoftGlowTex([
    [0.0, 'rgba(255,148,38,1.0)'],
    [0.42, 'rgba(242,108,16,1.0)'],
    [0.78, 'rgba(204,80,8,1.0)'],
    [1.0, 'rgba(156,54,4,1.0)'],
  ]);
  const orangeGlowTex = createSoftGlowTex([
    [0.0, 'rgba(255,146,34,0.90)'],
    [0.24, 'rgba(232,96,14,0.70)'],
    [0.52, 'rgba(170,60,4,0.34)'],
    [0.80, 'rgba(92,28,2,0.08)'],
    [1.0, 'rgba(0,0,0,0)'],
  ]);
  const blueHaloTex = createSoftGlowTex([
    [0.0, 'rgba(32,172,255,0.88)'],
    [0.34, 'rgba(12,118,255,0.62)'],
    [0.64, 'rgba(6,58,196,0.28)'],
    [0.88, 'rgba(2,22,96,0.06)'],
    [1.0, 'rgba(0,0,0,0)'],
  ]);
  const coreOuterGlowTex = createSoftGlowTex([
    [0.0, 'rgba(232,96,46,0.22)'],
    [0.42, 'rgba(120,42,16,0.08)'],
    [0.80, 'rgba(24,10,6,0.02)'],
    [1.0, 'rgba(0,0,0,0)'],
  ]);

  const conduitOrangeGlowTex = createConduitGlowTex('255,156,64', '232,88,20');
  const conduitBlueGlowTex = createConduitGlowTex('184,236,255', '36,148,255');
  const mats = {
    doorGraphite: new THREE.MeshStandardMaterial({
      color: 0x7e8694,
      map: graphiteMaps.map,
      bumpMap: graphiteMaps.bumpMap,
      bumpScale: 0.068,
      metalness: 0.88,
      roughness: 0.22,
      envMapIntensity: 1.55,
      transparent: true,
      opacity: 1,
    }),
    doorGraphiteDark: new THREE.MeshStandardMaterial({
      color: 0x6c7482,
      map: darkGraphiteMaps.map,
      bumpMap: darkGraphiteMaps.bumpMap,
      bumpScale: 0.068,
      metalness: 0.88,
      roughness: 0.24,
      envMapIntensity: 1.48,
      transparent: true,
      opacity: 1,
    }),
    doorGlowOrange: new THREE.MeshBasicMaterial({
      map: conduitOrangeGlowTex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    doorGlowBlue: new THREE.MeshBasicMaterial({
      map: conduitBlueGlowTex,
      transparent: true,
      opacity: 0.70,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    doorCollarSilver: new THREE.MeshStandardMaterial({
      color: 0x8e96a6,
      map: darkGraphiteMaps.map,
      bumpMap: darkGraphiteMaps.bumpMap,
      bumpScale: 0.052,
      metalness: 0.92,
      roughness: 0.20,
      envMapIntensity: 1.65,
      transparent: true,
      opacity: 1,
    }),
    doorClampSilver: new THREE.MeshStandardMaterial({
      color: 0xa4aebc,
      map: darkGraphiteMaps.map,
      bumpMap: darkGraphiteMaps.bumpMap,
      bumpScale: 0.044,
      metalness: 0.94,
      roughness: 0.17,
      envMapIntensity: 1.70,
      transparent: true,
      opacity: 1,
    }),
    seamSubtleOrange: new THREE.MeshBasicMaterial({ color: 0xff6a1c, transparent: true, opacity: 0.96 }),
    seamSubtleSteel: new THREE.MeshBasicMaterial({ color: 0x38a8ff, transparent: true, opacity: 0.94 }),
    seamCoreOrange: new THREE.MeshBasicMaterial({ color: 0xffe0b2, transparent: true, opacity: 1.0 }),
    seamCoreBlue: new THREE.MeshBasicMaterial({ color: 0xe6f7ff, transparent: true, opacity: 1.0 }),

    // Reactor dedicated SOLID materials (never fade!)
    silverLining: new THREE.MeshStandardMaterial({
      color: 0xe8eef5,
      metalness: 0.95,
      roughness: 0.12,
      envMapIntensity: 1.60,
    }),
    cavityBlack: new THREE.MeshStandardMaterial({
      color: 0x101318,
      metalness: 0.72,
      roughness: 0.36,
      envMapIntensity: 1.25,
    }),
    darkTitanium: new THREE.MeshStandardMaterial({
      color: 0x565e6b,
      metalness: 0.90,
      roughness: 0.21,
      envMapIntensity: 1.58,
    }),
    reactorRim: new THREE.MeshStandardMaterial({
      color: 0x848e9c,
      metalness: 0.92,
      roughness: 0.18,
      envMapIntensity: 1.62,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xe4e9f0,
      metalness: 0.96,
      roughness: 0.12,
      envMapIntensity: 1.60,
    }),
    copperMuted: new THREE.MeshStandardMaterial({
      color: 0xd47438,
      metalness: 0.90,
      roughness: 0.20,
      envMapIntensity: 1.52,
    }),
    copperCoil: new THREE.MeshStandardMaterial({
      color: 0xd07034,
      map: coilMap,
      metalness: 0.90,
      roughness: 0.19,
      envMapIntensity: 1.52,
    }),
    chamberGlow: new THREE.MeshBasicMaterial({
      map: windowMap,
      color: new THREE.Color(0.95, 0.98, 1.0),
    }),
    tEmblemGlow: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tFaceTex,
      // Use white emissive multiplier so emissiveMap's green channel is NOT squared into red!
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tFaceTex,
      emissiveIntensity: 0.96,
      metalness: 0.14,
      roughness: 0.24,
    }),
  };

  const { portal, doorSectors } = buildSpaceshipIrisDoors(mats);
  scene.add(portal);

  const nucleusMat = createBlueCorePlasmaMaterial();
  const {
    reactorGroup,
    outerHousing,
    chamberRotor,
    statorRotor,
    tRotor,
    tHalo,
    tHaloMat,
    tShadowMat,
    contactShadow,
    coreBlueHalo,
    coreBlueHaloMat,
    engravedMat,
    wellMat,
  } = buildArcReactorCore(mats, nucleusMat, bezelMaps, wellTex, shadowTex, orangeGlowTex, blueHaloTex);
  scene.add(reactorGroup);

  const outerAmbientHaloMat = new THREE.SpriteMaterial({
    map: coreOuterGlowTex,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const outerAmbientHalo = new THREE.Sprite(outerAmbientHaloMat);
  outerAmbientHalo.scale.set(3.1, 3.1, 1);
  outerAmbientHalo.position.z = -0.02;
  reactorGroup.add(outerAmbientHalo);

  let width = Math.max(1, container.clientWidth || window.innerWidth);
  let height = Math.max(1, container.clientHeight || window.innerHeight);
  let cachedDockAnchor = { x: -0.25, y: 0.0, scale: 0.29 };

  function projectRectToWorld(rect, diameterFrac = 0.78) {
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
      cachedDockAnchor = projectRectToWorld(sockRect, 0.78);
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
  let disposed = false;
  let rafId = 0;
  let readyFired = false;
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

    const gateOpenT = easeInOutCubic(clamp((p - 0.04) / 0.44, 0, 1));
    const gateFadeT = smoothstep(0.46, 0.70, p);
    const travelT = easeInOutCubic(clamp((p - 0.24) / 0.56, 0, 1));
    const rotT = easeInOutCubic(clamp(p / 0.80, 0, 1));
    const snapBumpT = smoothstep(0.79, 0.84, p);

    const heartbeat = reducedMotion
      ? 0.45
      : Math.pow(0.5 + 0.5 * Math.sin(t * 2.0), 3.0) * 0.44 +
        Math.pow(0.5 + 0.5 * Math.sin(t * 2.0 - 0.50), 5.0) * 0.24;

    // 1) Heavy brushed-graphite blast doors part wide open directly revealing TECHNOVATION behind!
    portal.visible = gateFadeT < 0.99;
    if (portal.visible) {
      const ps = isMob ? 0.98 : 1.18;
      portal.scale.setScalar(ps * (1 + gateOpenT * 0.16));
      portal.position.z = -0.56 - gateOpenT * 1.4;
      portal.rotation.z = -gateOpenT * 0.22;

      const gOp = 1 - gateFadeT;
      const pulsePower = 0.82 + heartbeat * 0.38;
      mats.doorGraphite.opacity = gOp;
      mats.doorGraphiteDark.opacity = gOp;
      mats.doorCollarSilver.opacity = gOp;
      mats.doorClampSilver.opacity = gOp;
      mats.doorGlowOrange.opacity = gOp * clamp(0.68 * pulsePower, 0, 0.95);
      mats.doorGlowBlue.opacity = gOp * clamp(0.66 * pulsePower, 0, 0.94);
      mats.seamSubtleOrange.opacity = gOp * clamp(0.92 * pulsePower, 0, 1);
      mats.seamSubtleSteel.opacity = gOp * clamp(0.88 * pulsePower, 0, 1);
      mats.seamCoreOrange.opacity = gOp * clamp(0.98 * pulsePower, 0, 1);
      mats.seamCoreBlue.opacity = gOp * clamp(0.96 * pulsePower, 0, 1);

      for (let i = 0; i < doorSectors.length; i += 1) {
        doorSectors[i].position.x = gateOpenT * 4.8;
      }
    }

    // 2) Rotating Orange-Core Arc Reactor glides straight into TECHNOVATION's 12-segment O-socket
    const startScale = isMob ? 1.02 : 1.32;
    const snapZ = snapBumpT > 0 && snapBumpT < 1 ? -Math.sin(snapBumpT * Math.PI) * 0.12 : 0;

    const zPos =
      THREE.MathUtils.lerp(0.24, 0.0, travelT) +
      Math.sin(travelT * Math.PI) * (isMob ? 0.50 : 0.72) +
      snapZ;
    const rX = THREE.MathUtils.lerp(0, dockAnchor.x, travelT);
    const rY = THREE.MathUtils.lerp(0, dockAnchor.y, travelT);
    const rScale = THREE.MathUtils.lerp(startScale, dockAnchor.scale, Math.pow(travelT, 0.88));

    reactorGroup.position.set(rX, rY, zPos);
    reactorGroup.scale.setScalar(rScale);

    // Fade contact shadow softly as the blast doors open behind it
    contactShadow.material.opacity = clamp((1 - gateFadeT) * 0.76, 0, 1);

    // Heroic 3D tilt mid-flight (zero clipping against doors at z <= -0.56!)
    const tiltEnv = Math.sin(travelT * Math.PI);
    reactorGroup.rotation.y = tiltEnv * 0.22 + smoothPX * (0.06 * (1 - travelT * 0.75));
    reactorGroup.rotation.x = tiltEnv * -0.06 + smoothPY * (0.04 * (1 - travelT * 0.75));

    // Dynamic 4-layer mechanical counter-rotation: OUTER engraved bezel now rotates a FULL -360°!
    // Every layer lands razor-upright ("PROOF THAT TECHNOVATION HAS A HEART" & bold "T" upright) on dock!
    const idleSpin = reducedMotion ? 0 : t * 0.16;
    const outerRotT = easeInOutCubic(clamp(p / 0.82, 0, 1));
    outerHousing.rotation.z = -outerRotT * Math.PI * 2;
    chamberRotor.rotation.z = rotT * (Math.PI * 2 * (4 / CHAMBER_COUNT)) + idleSpin * 0.35;
    statorRotor.rotation.z = -rotT * Math.PI * 2 - idleSpin * 1.1;
    // Full 360° scroll rotation on bold "T" emblem so it ALWAYS lands razor-upright inside TECHNOVATION!
    tRotor.rotation.z = rotT * Math.PI * 2;

    nucleusMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    nucleusMat.uniforms.uPulse.value = heartbeat;
    const glowBright = 0.94 + heartbeat * 0.20;
    mats.chamberGlow.color.setRGB(glowBright * 0.94, glowBright * 0.99, Math.min(1.14, glowBright * 1.05));

    // Pulse the true dark glowy orange T emblem against the cool icy-blue inner circle!
    mats.tEmblemGlow.emissiveIntensity = 0.92 + heartbeat * 0.34;
    tHaloMat.opacity = clamp(0.38 + heartbeat * 0.14, 0, 0.56);
    tHalo.scale.setScalar(0.82 + heartbeat * 0.12);

    coreBlueHaloMat.opacity = clamp(0.58 + heartbeat * 0.18, 0, 0.82);
    coreBlueHalo.scale.setScalar(1.48 + heartbeat * 0.14);
    // Fade outer ambient halo cleanly out before docking so NO cloudy blotch sits behind TECHNOVATION!
    outerAmbientHaloMat.opacity = clamp((0.36 + heartbeat * 0.10) * (1 - travelT), 0, 1);
    coreBlueLight.position.set(rX, rY, zPos + 1.1);
    coreBlueLight.intensity = 3.6 + heartbeat * 0.9;

    camera.position.x = smoothPX * 0.07 * (1 - travelT);
    camera.position.y = -smoothPY * 0.05 * (1 - travelT);
    camera.lookAt(tmpVec.set(0, 0, 0));

    renderer.render(scene, camera);

    if (!readyFired) {
      readyFired = true;
      if (typeof onReady === 'function') onReady();
    }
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
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
      envTarget.dispose();
      graphiteMaps.map.dispose();
      graphiteMaps.bumpMap.dispose();
      darkGraphiteMaps.map.dispose();
      darkGraphiteMaps.bumpMap.dispose();
      coilMap.dispose();
      bezelMaps.map.dispose();
      bezelMaps.bumpMap.dispose();
      wellTex.dispose();
      windowMap.dispose();
      shadowTex.dispose();
      orangeGlowTex.dispose();
      tFaceTex.dispose();
      blueHaloTex.dispose();
      conduitOrangeGlowTex.dispose();
      conduitBlueGlowTex.dispose();
      coreOuterGlowTex.dispose();
      contactShadow.material.dispose();
      tShadowMat.dispose();
      engravedMat.dispose();
      wellMat.dispose();
      nucleusMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
