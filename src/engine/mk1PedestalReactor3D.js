import * as THREE from 'three';
import { isLowEndDevice, clamp } from '../utils/device';

export const COIL_COUNT = 10;
const BARREL_FLUTES = 24;
const LOWER_FINS = 18;
const OUTER_BOLTS = 20;
const INNER_BOLTS = 10;

const COLOR_BLACK = new THREE.Color(0x000000);

function makeRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Splits public/assets/hero-reactor-mark1.jpg into:
 * - baseTex: authentic photographed Mark I hardware with loud blue plasma drained
 *   to dark smoked glass and copper saturation restrained to muted antique bronze
 *   so it matches the monochrome dark-metallic editorial palette.
 * - glowTex: pure plasma aperture mask (10 outer quartz slots, 20 perforated vent holes,
 *   concentric inner turbine core) with zero metal blowout.
 * - bumpTex: crisp micro-relief height map (braided wires, hex bolts, winding grooves).
 */
export function splitMark1PhotoMaps(image, maxSize = 1024) {
  const srcW = image.naturalWidth || image.width || 1024;
  const srcH = image.naturalHeight || image.height || 1024;
  const size = Math.min(maxSize, srcW, srcH);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');
  bCtx.drawImage(image, 0, 0, size, size);
  const src = bCtx.getImageData(0, 0, size, size);
  const bd = src.data;

  const gCanvas = document.createElement('canvas');
  gCanvas.width = size;
  gCanvas.height = size;
  const gCtx = gCanvas.getContext('2d');
  const gImg = gCtx.createImageData(size, size);
  const gd = gImg.data;

  const rSize = Math.min(512, size);
  const bmpCanvas = document.createElement('canvas');
  bmpCanvas.width = rSize;
  bmpCanvas.height = rSize;
  const bmpCtx = bmpCanvas.getContext('2d');
  bmpCtx.drawImage(image, 0, 0, rSize, rSize);
  const bmpData = bmpCtx.getImageData(0, 0, rSize, rSize);
  const md = bmpData.data;

  const cx = size * 0.5;
  const cy = size * 0.5;

  for (let y = 0; y < size; y += 1) {
    const dy = (y - cy) / (size * 0.5);
    for (let x = 0; x < size; x += 1) {
      const dx = (x - cx) / (size * 0.5);
      const rNorm = Math.sqrt(dx * dx + dy * dy);
      const i = (y * size + x) * 4;

      const r = bd[i];
      const g = bd[i + 1];
      const b = bd[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Detect glowing blue/cyan plasma pixels inside the photographed quartz slots, holes & core
      const blueExcess = Math.max(0, b - r * 0.88 - 10);
      const cyanScore = Math.max(0, b + g * 0.45 - r * 1.35 - 16);
      const isCoreWhiteHot = rNorm < 0.30 && b > 145 && lum > 135;
      let plasma = Math.min(1, Math.max(blueExcess / 92, cyanScore / 130));
      if (isCoreWhiteHot) {
        plasma = Math.max(plasma, Math.min(1, (lum - 120) / 115));
      }
      if (rNorm > 0.88) plasma = 0; // never let outer black ring rim bleed glow

      // Pure white + very faint icy slate-blue glow mask
      const gw = Math.round(Math.pow(plasma, 0.92) * 255);
      gd[i] = gw;
      gd[i + 1] = gw;
      gd[i + 2] = gw;
      gd[i + 3] = 255;

      // Restrained base color:
      // - Drain plasma pixels down to cold dark smoked quartz glass (looks truly OFF at Phase 0!)
      // - Desaturate copper coils ~42% toward muted antique bronze-copper ("only some color")
      if (plasma > 0.14) {
        const drain = Math.min(1, (plasma - 0.14) / 0.52);
        const darkGlass = Math.round(14 + lum * 0.08);
        bd[i] = Math.round(r * (1 - drain) + darkGlass * drain);
        bd[i + 1] = Math.round(g * (1 - drain) + (darkGlass + 2) * drain);
        bd[i + 2] = Math.round(b * (1 - drain) + (darkGlass + 6) * drain);
      } else {
        // Slightly reduce overall color saturation so steel reads ultra-clean gunmetal
        // and copper coils stay refined dark burnished bronze instead of loud orange.
        const isCopper = r > b + 24 && r > 45;
        const satKeep = isCopper ? 0.56 : 0.34;
        bd[i] = Math.round(lum + (r - lum) * satKeep);
        bd[i + 1] = Math.round(lum + (g - lum) * satKeep);
        bd[i + 2] = Math.round(lum + (b - lum) * satKeep);
        // Subtle crisp studio contrast lift on dark metal edges
        const contrast = 1.08;
        bd[i] = Math.max(0, Math.min(255, Math.round((bd[i] - 128) * contrast + 122)));
        bd[i + 1] = Math.max(0, Math.min(255, Math.round((bd[i + 1] - 128) * contrast + 122)));
        bd[i + 2] = Math.max(0, Math.min(255, Math.round((bd[i + 2] - 128) * contrast + 124)));
      }
    }
  }

  bCtx.putImageData(src, 0, 0);
  gCtx.putImageData(gImg, 0, 0);

  for (let i = 0; i < md.length; i += 4) {
    const lum = Math.round(0.299 * md[i] + 0.587 * md[i + 1] + 0.114 * md[i + 2]);
    md[i] = lum;
    md[i + 1] = lum;
    md[i + 2] = lum;
    md[i + 3] = 255;
  }
  bmpCtx.putImageData(bmpData, 0, 0);

  const baseTex = new THREE.CanvasTexture(bCanvas);
  baseTex.colorSpace = THREE.SRGBColorSpace;
  baseTex.anisotropy = 4;

  const glowTex = new THREE.CanvasTexture(gCanvas);
  glowTex.colorSpace = THREE.NoColorSpace;

  const bumpTex = new THREE.CanvasTexture(bmpCanvas);
  bumpTex.colorSpace = THREE.NoColorSpace;

  return { baseTex, glowTex, bumpTex };
}

/**
 * Desaturates public/assets/hero-copper-coil.jpg ~44% into refined dark burnished bronze-copper
 * winding texture for the real 3D raised spool bobbins wrapped around the reactor head.
 */
export function buildMutedCopperMaps(image, maxSize = 512) {
  const srcW = image.naturalWidth || image.width || 512;
  const srcH = image.naturalHeight || image.height || 512;
  const size = Math.min(maxSize, srcW, srcH);

  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');
  cCtx.drawImage(image, 0, 0, size, size);
  const img = cCtx.getImageData(0, 0, size, size);
  const d = img.data;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');
  const bImg = bCtx.createImageData(size, size);
  const bd = bImg.data;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    // Muted antique bronze-copper: refined warmth without clashing with monochrome steel
    d[i] = Math.max(0, Math.min(255, Math.round((lum + (r - lum) * 0.56) * 0.90)));
    d[i + 1] = Math.max(0, Math.min(255, Math.round((lum + (g - lum) * 0.54) * 0.88)));
    d[i + 2] = Math.max(0, Math.min(255, Math.round((lum + (b - lum) * 0.52) * 0.86)));
    const bv = Math.round(lum);
    bd[i] = bv;
    bd[i + 1] = bv;
    bd[i + 2] = bv;
    bd[i + 3] = 255;
  }
  cCtx.putImageData(img, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.center.set(0.5, 0.5);
  map.rotation = Math.PI / 2; // align copper wire strands radially matching hero-reactor-mark1.jpg
  map.repeat.set(0.65, 1.0);

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.center.set(0.5, 0.5);
  bumpMap.rotation = Math.PI / 2;
  bumpMap.repeat.set(0.65, 1.0);

  return { map, bumpMap };
}

export function createLinearBrushedMaps(size = 512) {
  const rng = makeRng(1337);
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  cCtx.fillStyle = '#aeb5be';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#5a5a5a';
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 1) {
    const shade = 158 + Math.floor((rng() - 0.5) * 34);
    const rough = 78 + Math.floor((rng() - 0.5) * 38);
    cCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    cCtx.fillRect(0, y, size, 1);
    rCtx.fillStyle = `rgb(${rough},${rough},${rough})`;
    rCtx.fillRect(0, y, size, 1);
  }

  const count = Math.round(size * 1.4);
  for (let i = 0; i < count; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const len = (0.08 + rng() * 0.28) * size;
    const light = rng() > 0.45;
    const a = 0.04 + rng() * 0.11;
    cCtx.fillStyle = light ? `rgba(255,255,255,${a})` : `rgba(18,22,28,${a})`;
    cCtx.fillRect(x, y, len, 1);
    rCtx.fillStyle = light ? `rgba(40,40,40,${a})` : `rgba(128,128,128,${a})`;
    rCtx.fillRect(x, y, len, 1);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(rCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { map, roughnessMap: bumpMap, bumpMap };
}

export function createKnurlBump(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#202020';
  ctx.fillRect(0, 0, size, size);

  const step = 16;
  ctx.strokeStyle = '#ececec';
  ctx.lineWidth = 4.2;
  for (let i = -size; i < size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.2);
  return tex;
}

export function createBraidedWireBump(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1d2026';
  ctx.fillRect(0, 0, size, size);

  const step = 16;
  ctx.lineWidth = 5.5;
  for (let i = -size; i < size * 2; i += step) {
    ctx.strokeStyle = '#d4dae4';
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
    ctx.strokeStyle = '#8b93a0';
    ctx.beginPath();
    ctx.moveTo(i + step * 0.5, size);
    ctx.lineTo(i + size + step * 0.5, 0);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 2.2);
  return tex;
}

export function createProceduralFallbackFace(size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#5a6270';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cx, cx * 0.85, 0, Math.PI * 2);
  ctx.stroke();
  const baseTex = new THREE.CanvasTexture(c);
  baseTex.colorSpace = THREE.SRGBColorSpace;
  return { baseTex, glowTex: baseTex, bumpTex: baseTex };
}

export function createGlowSpriteTexture(size = 256, coreAlpha = 0.92) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
  g.addColorStop(0.0, `rgba(255,255,255,${coreAlpha})`);
  g.addColorStop(0.24, `rgba(230,240,255,${(coreAlpha * 0.62).toFixed(2)})`);
  g.addColorStop(0.56, `rgba(182,206,240,${(coreAlpha * 0.18).toFixed(2)})`);
  g.addColorStop(1.0, 'rgba(182,206,240,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const g = ctx.createRadialGradient(cx, cx, size * 0.05, cx, cx, cx);
  g.addColorStop(0.0, 'rgba(0,0,0,0.92)');
  g.addColorStop(0.38, 'rgba(0,0,0,0.68)');
  g.addColorStop(0.72, 'rgba(0,0,0,0.22)');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Custom GLSL shader driving sequential radial ignition across the real photographed
 * hero-reactor-mark1.jpg plasma apertures:
 * - Center turbine core (r < 0.34) -> uCoreP
 * - 20 perforated circular holes (0.34..0.64) -> uStatorP
 * - 10 recessed quartz arc slots between the copper coils (r >= 0.64) -> uSlots[0..9]
 * Color palette stays restrained: pure crisp white with only a whisper of cool ice-blue fringe.
 */
export function createMark1PlasmaShaderMaterial(glowTex) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uGlowMap: { value: glowTex },
      uCoreP: { value: 0 },
      uStatorP: { value: 0 },
      uSlots: { value: new Array(10).fill(0) },
      uBreath: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uGlowMap;
      uniform float uCoreP;
      uniform float uStatorP;
      uniform float uSlots[10];
      uniform float uBreath;
      varying vec2 vUv;

      void main() {
        float mask = texture2D(uGlowMap, vUv).r;
        if (mask < 0.01) discard;

        vec2 p = vUv - vec2(0.5);
        float rNorm = length(p) / 0.468;

        // Angle starting straight up (12 o'clock) clockwise 0..2PI
        // Coils sit at 0, 36, 72... so the 10 glowing quartz slots sit centered at 18, 54, 90...
        float ang = atan(p.x, p.y);
        if (ang < 0.0) ang += 6.2831853;
        float sectorWidth = 0.62831853;
        int sIdx = int(clamp(floor(ang / sectorWidth), 0.0, 9.0));

        float slotLevel = 0.0;
        for (int i = 0; i < 10; i++) {
          if (i == sIdx) slotLevel = uSlots[i];
        }

        // Smooth radial zone blend (eliminates hard seams!)
        float coreZone = 1.0 - smoothstep(0.28, 0.36, rNorm);
        float holeZone = smoothstep(0.28, 0.36, rNorm) * (1.0 - smoothstep(0.58, 0.68, rNorm));
        float slotZone = smoothstep(0.58, 0.68, rNorm);

        float power = coreZone * uCoreP * 1.62
                    + holeZone * uStatorP * 1.32
                    + slotZone * slotLevel * 1.36;
        power *= (1.0 + uBreath * 0.08);

        float intensity = mask * power;
        // Authentic Stark Arc Reactor crisp cyan-ice blue outer glow fading to white-hot filament core
        vec3 outerBlue = vec3(0.14, 0.58, 1.00);
        vec3 midIce = vec3(0.38, 0.80, 1.00);
        vec3 coreWhite = vec3(0.90, 0.96, 1.00);
        vec3 col = mix(outerBlue, midIce, smoothstep(0.08, 0.52, mask));
        col = mix(col, coreWhite, smoothstep(0.60, 0.96, mask) * (0.48 + coreZone * 0.52));

        gl_FragColor = vec4(col * intensity, clamp(intensity, 0.0, 1.0));
      }
    `,
  });
}

export function buildMuseumMetalEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x090b0f);

  const geo = new THREE.PlaneGeometry(1, 1);
  const panels = [];
  const addPanel = (intensity, pos, scale) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(intensity, intensity * 1.01, intensity * 1.03),
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 0, 0);
    m.scale.set(scale[0], scale[1], 1);
    envScene.add(m);
    panels.push(m);
  };

  addPanel(1.75, [-1.4, 6.0, 2.2], [7.5, 2.4]);
  addPanel(2.35, [-6.5, 1.4, 1.8], [1.1, 6.8]);
  addPanel(1.95, [6.5, 0.8, 1.6], [1.0, 6.2]);
  addPanel(2.45, [0, 1.4, -6.2], [6.4, 6.4]);
  addPanel(0.58, [0, -5.0, 3.4], [7.2, 2.0]);
  addPanel(0.62, [0.8, 0.6, 6.2], [7.2, 4.4]);

  const darkMat = new THREE.MeshBasicMaterial({ color: 0x020204, side: THREE.DoubleSide });
  const negL = new THREE.Mesh(geo, darkMat);
  negL.position.set(-4.8, -1.2, 4.2);
  negL.lookAt(0, 0, 0);
  negL.scale.set(4.0, 5.8, 1);
  envScene.add(negL);

  const target = pmrem.fromScene(envScene, 0.032);
  geo.dispose();
  darkMat.dispose();
  panels.forEach((m) => m.material.dispose());
  pmrem.dispose();
  return target;
}

/**
 * Builds the ultra-realistic Mark I Arc Reactor head fusing the authentic photographed
 * `hero-reactor-mark1.jpg` face (split into dark base + radial white plasma mask + bump)
 * with REAL 3D extruded relief:
 * - 10 raised muted bronze-copper wire-wound coil bobbins (`hero-copper-coil.jpg`)
 * - 20 steel U-clamp side straps + 30 hex socket fasteners (InstancedMesh)
 * - Raised machined inner titanium core bezel + domed sapphire anti-reflective glass lens
 * - 24 fluted barrel ribs + matte-black elastomeric O-ring collar + lower turbine fins
 */
export function buildMark1PhotorealHead(mats, lowEnd) {
  const head = new THREE.Group();
  const segs = lowEnd ? 32 : 56;
  const dummy = new THREE.Object3D();

  // 1) Heavy Machined Gunmetal Cylindrical Barrel Housing
  const shellPts = [
    new THREE.Vector2(0.01, -0.56),
    new THREE.Vector2(0.68, -0.56),
    new THREE.Vector2(0.84, -0.44),
    new THREE.Vector2(0.94, -0.32),
    new THREE.Vector2(1.06, -0.24),
    new THREE.Vector2(1.04, -0.18), // O-ring seat groove
    new THREE.Vector2(1.13, -0.12),
    new THREE.Vector2(1.16, 0.16),
    new THREE.Vector2(1.25, 0.34),
    new THREE.Vector2(1.28, 0.44),
    new THREE.Vector2(1.28, 0.55),
    new THREE.Vector2(1.19, 0.585),
    new THREE.Vector2(1.13, 0.585),
    new THREE.Vector2(1.13, 0.49),
    new THREE.Vector2(0.01, 0.49),
  ];
  const shellMesh = new THREE.Mesh(new THREE.LatheGeometry(shellPts, segs), mats.gunmetalDark);
  head.add(shellMesh);

  // Outer machined steel bevel bezel framing the photographed Mark I face
  const outerRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.185, 0.042, lowEnd ? 10 : 14, segs),
    mats.chromeEdge
  );
  outerRim.rotation.x = Math.PI / 2;
  outerRim.position.y = 0.575;
  head.add(outerRim);

  // 2) Authentic Photographed Mark I Face Plate (baseTex + bumpTex relief!)
  // CircleGeometry faces +Z; rotating -PI/2 around X makes UV (0.5, 1.0) point toward -Z (12 o'clock top!)
  const facePlateGeo = new THREE.CircleGeometry(1.18, segs);
  const facePlate = new THREE.Mesh(facePlateGeo, mats.mark1Base);
  facePlate.rotation.x = -Math.PI / 2;
  facePlate.position.y = 0.548;
  head.add(facePlate);

  // 3) Sequential Radial White/Ice Plasma Glow Layer (custom GLSL ShaderMaterial!)
  const glowOverlayGeo = new THREE.CircleGeometry(1.18, segs);
  const glowOverlay = new THREE.Mesh(glowOverlayGeo, mats.mark1Plasma);
  glowOverlay.rotation.x = -Math.PI / 2;
  glowOverlay.position.y = 0.556;
  head.add(glowOverlay);

  // 4) Real 3D Raised Wound Bronze-Copper Coil Bobbins + Steel U-Clamp Straps!
  // Measured pixel-aligned to hero-reactor-mark1.jpg coil stations (0°, 36°, 72°...)
  const spoolGeo = new THREE.BoxGeometry(0.265, 0.115, 0.215);
  const spoolMesh = new THREE.InstancedMesh(spoolGeo, mats.copperCoil3D, COIL_COUNT);
  const strapGeo = new THREE.BoxGeometry(0.026, 0.138, 0.242);
  const strapMesh = new THREE.InstancedMesh(strapGeo, mats.chromeEdge, COIL_COUNT * 2);
  const capStripGeo = new THREE.BoxGeometry(0.302, 0.022, 0.036);
  const capStripMesh = new THREE.InstancedMesh(capStripGeo, mats.gunmetalDark, COIL_COUNT * 2);

  for (let i = 0; i < COIL_COUNT; i += 1) {
    // 12 o'clock (-Z) clockwise around Y: x = sin(a)*r, z = -cos(a)*r
    const a = (i * Math.PI * 2) / COIL_COUNT;
    const rCoil = 0.925;
    const cx = Math.sin(a) * rCoil;
    const cz = -Math.cos(a) * rCoil;
    const rotY = -a;

    dummy.position.set(cx, 0.568, cz);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    spoolMesh.setMatrixAt(i, dummy.matrix);

    // Side steel U-clamp straps hugging each wound bobbin
    [-0.138, 0.138].forEach((sideOffset, sIdx) => {
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      dummy.position.set(
        cx + cosR * sideOffset,
        0.576,
        cz - sinR * sideOffset
      );
      dummy.rotation.set(0, rotY, 0);
      dummy.updateMatrix();
      strapMesh.setMatrixAt(i * 2 + sIdx, dummy.matrix);
    });

    // Inner & outer retaining bracket bars
    [-0.106, 0.106].forEach((radOff, rIdx) => {
      dummy.position.set(
        Math.sin(a) * (rCoil + radOff),
        0.628,
        -Math.cos(a) * (rCoil + radOff)
      );
      dummy.rotation.set(0, rotY, 0);
      dummy.updateMatrix();
      capStripMesh.setMatrixAt(i * 2 + rIdx, dummy.matrix);
    });
  }
  spoolMesh.instanceMatrix.needsUpdate = true;
  strapMesh.instanceMatrix.needsUpdate = true;
  capStripMesh.instanceMatrix.needsUpdate = true;
  head.add(spoolMesh, strapMesh, capStripMesh);

  // 5) Real 3D Socket-Head Hex Fasteners (20 outer rim + 10 inner flange = just 2 draw calls!)
  const boltGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.028, 6);
  const outerBolts = new THREE.InstancedMesh(boltGeo, mats.chromeEdge, OUTER_BOLTS);
  for (let i = 0; i < OUTER_BOLTS; i += 1) {
    const a = (i * Math.PI * 2) / OUTER_BOLTS + Math.PI / 20;
    dummy.position.set(Math.sin(a) * 1.095, 0.580, -Math.cos(a) * 1.095);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    outerBolts.setMatrixAt(i, dummy.matrix);
  }
  outerBolts.instanceMatrix.needsUpdate = true;
  head.add(outerBolts);

  const innerBolts = new THREE.InstancedMesh(boltGeo, mats.chromeEdge, INNER_BOLTS);
  for (let i = 0; i < INNER_BOLTS; i += 1) {
    const a = (i * Math.PI * 2) / INNER_BOLTS;
    dummy.position.set(Math.sin(a) * 0.725, 0.568, -Math.cos(a) * 0.725);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(1.12, 1.0, 1.12);
    dummy.updateMatrix();
    innerBolts.setMatrixAt(i, dummy.matrix);
  }
  innerBolts.instanceMatrix.needsUpdate = true;
  head.add(innerBolts);

  // 6) Raised Machined Brushed-Titanium Inner Turbine Collar (real 3D step catching rim light!)
  const innerCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.455, 0.044, lowEnd ? 10 : 14, segs),
    mats.chromeEdge
  );
  innerCollar.rotation.x = Math.PI / 2;
  innerCollar.position.y = 0.568;
  head.add(innerCollar);

  const coreTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.022, lowEnd ? 8 : 12, segs),
    mats.machinedSilver
  );
  coreTrim.rotation.x = Math.PI / 2;
  coreTrim.position.y = 0.564;
  head.add(coreTrim);

  // Subtle curved sapphire lens cap catching sleek gallery speculars (single pass, zero transmission)
  const glassCap = new THREE.Mesh(
    new THREE.SphereGeometry(2.15, lowEnd ? 24 : 36, 12, 0, Math.PI * 2, 0, 0.52),
    mats.sapphireLens
  );
  glassCap.position.y = -1.55;
  head.add(glassCap);

  // Soft bluish-white central optical halo sprite (no fullscreen blur pass cost)
  const coreGlowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.coreGlowTex,
      color: 0x6ac8ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  coreGlowSprite.position.set(0, 0.64, 0);
  coreGlowSprite.scale.set(1.75, 1.75, 1);
  head.add(coreGlowSprite);

  // 7) Fluted Vertical Barrel Cooling Ribs (InstancedMesh)
  const fluteGeo = new THREE.BoxGeometry(0.056, 0.34, 0.052);
  const flutes = new THREE.InstancedMesh(fluteGeo, mats.gunmetalDark, BARREL_FLUTES);
  for (let i = 0; i < BARREL_FLUTES; i += 1) {
    const a = (i * Math.PI * 2) / BARREL_FLUTES;
    dummy.position.set(Math.cos(a) * 1.155, 0.08, Math.sin(a) * 1.155);
    dummy.rotation.set(0, -a + Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    flutes.setMatrixAt(i, dummy.matrix);
  }
  flutes.instanceMatrix.needsUpdate = true;
  head.add(flutes);

  // 8) Signature Matte-Black Elastomeric O-Ring Gasket Collar
  const oRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.135, 0.072, lowEnd ? 12 : 20, segs),
    mats.matteRubber
  );
  oRing.rotation.x = Math.PI / 2;
  oRing.position.y = -0.185;
  head.add(oRing);

  [-0.105, -0.265].forEach((ry) => {
    const seamRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.09, 0.018, 8, segs),
      mats.chromeEdge
    );
    seamRing.rotation.x = Math.PI / 2;
    seamRing.position.y = ry;
    head.add(seamRing);
  });

  // 9) Lower Turbine Basket & Pivot Trunnion Bosses
  const finGeo = new THREE.BoxGeometry(0.036, 0.24, 0.12);
  const lowerFins = new THREE.InstancedMesh(finGeo, mats.gunmetalDark, LOWER_FINS);
  for (let i = 0; i < LOWER_FINS; i += 1) {
    const a = (i * Math.PI * 2) / LOWER_FINS;
    dummy.position.set(Math.cos(a) * 0.90, -0.37, Math.sin(a) * 0.90);
    dummy.rotation.set(0, -a + Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lowerFins.setMatrixAt(i, dummy.matrix);
  }
  lowerFins.instanceMatrix.needsUpdate = true;
  head.add(lowerFins);

  const lowerPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.72, 0.14, segs),
    mats.gunmetalDark
  );
  lowerPlate.position.y = -0.58;
  head.add(lowerPlate);

  [-1.18, 1.18].forEach((sx) => {
    const boss = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.22, lowEnd ? 12 : 20),
      mats.chromeEdge
    );
    boss.rotation.z = Math.PI / 2;
    boss.position.set(sx, 0.02, 0);
    head.add(boss);
  });

  // Dynamic internal cool arc-blue PointLight spilling across coils, C-yoke, bolts & wires
  const faceLight = new THREE.PointLight(0x64c2ff, 0, 10.0, 1.65);
  faceLight.position.set(0, 0.94, 0.14);
  head.add(faceLight);

  return {
    head,
    plasmaMat: mats.mark1Plasma,
    coreGlowSprite,
    faceLight,
  };
}

export function buildPedestalFrame(mats, lowEnd) {
  const frame = new THREE.Group();
  const segs = lowEnd ? 26 : 42;

  const colPts = [
    new THREE.Vector2(0.01, -1.60),
    new THREE.Vector2(0.46, -1.60),
    new THREE.Vector2(0.42, -1.48),
    new THREE.Vector2(0.32, -1.40),
    new THREE.Vector2(0.30, -0.78),
    new THREE.Vector2(0.44, -0.70),
    new THREE.Vector2(0.44, -0.58),
    new THREE.Vector2(0.36, -0.52),
    new THREE.Vector2(0.36, -0.22),
    new THREE.Vector2(0.56, -0.14),
    new THREE.Vector2(0.56, -0.02),
    new THREE.Vector2(0.48, 0.08),
    new THREE.Vector2(0.01, 0.08),
  ];
  const column = new THREE.Mesh(new THREE.LatheGeometry(colPts, segs), mats.machinedSilver);
  frame.add(column);

  [-0.74, -0.38].forEach((gy) => {
    const groove = new THREE.Mesh(
      new THREE.TorusGeometry(0.37, 0.016, 8, segs),
      mats.gunmetalDark
    );
    groove.rotation.x = Math.PI / 2;
    groove.position.y = gy;
    frame.add(groove);
  });

  const armShape = new THREE.Shape();
  armShape.moveTo(0.34, -0.18);
  armShape.lineTo(0.86, -0.12);
  armShape.quadraticCurveTo(1.36, -0.02, 1.40, 0.56);
  armShape.lineTo(1.38, 1.00);
  armShape.quadraticCurveTo(1.37, 1.15, 1.24, 1.15);
  armShape.quadraticCurveTo(1.13, 1.15, 1.13, 1.00);
  armShape.lineTo(1.15, 0.58);
  armShape.quadraticCurveTo(1.12, 0.16, 0.72, 0.08);
  armShape.lineTo(0.34, 0.04);
  armShape.closePath();

  const armGeo = new THREE.ExtrudeGeometry(armShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.020,
    bevelSize: 0.018,
    bevelSegments: 1,
    curveSegments: lowEnd ? 8 : 14,
  });
  armGeo.translate(0, 0, -0.12);

  [-1, 1].forEach((dir) => {
    const arm = new THREE.Mesh(armGeo, mats.machinedSilver);
    arm.scale.x = dir;
    frame.add(arm);

    const ear = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.145, 0.30, lowEnd ? 14 : 22),
      mats.chromeEdge
    );
    ear.rotation.z = Math.PI / 2;
    ear.position.set(dir * 1.27, 0.90, 0);
    frame.add(ear);

    const earPin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.34, lowEnd ? 10 : 16),
      mats.matteRubber
    );
    earPin.rotation.z = Math.PI / 2;
    earPin.position.set(dir * 1.27, 0.90, 0);
    frame.add(earPin);
  });

  const bellyShape = new THREE.Shape();
  bellyShape.moveTo(0.30, -0.58);
  bellyShape.quadraticCurveTo(0.84, -0.52, 0.96, -0.02);
  bellyShape.lineTo(0.82, 0.02);
  bellyShape.quadraticCurveTo(0.70, -0.34, 0.30, -0.40);
  bellyShape.closePath();

  const bellyGeo = new THREE.ExtrudeGeometry(bellyShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 1,
    curveSegments: lowEnd ? 8 : 14,
  });
  bellyGeo.translate(0, 0, -0.08);
  [-1, 1].forEach((dir) => {
    const rib = new THREE.Mesh(bellyGeo, mats.gunmetalDark);
    rib.scale.x = dir;
    rib.position.z = -0.02;
    frame.add(rib);
  });

  const knobGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.34, lowEnd ? 20 : 32);
  knobGeo.rotateZ(Math.PI / 2);
  const knobCapGeo = new THREE.CylinderGeometry(0.145, 0.175, 0.06, lowEnd ? 16 : 24);
  knobCapGeo.rotateZ(Math.PI / 2);
  const knobNeckGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.26, lowEnd ? 14 : 20);
  knobNeckGeo.rotateZ(Math.PI / 2);

  [-1, 1].forEach((dir) => {
    const neck = new THREE.Mesh(knobNeckGeo, mats.chromeEdge);
    neck.position.set(dir * 0.48, -0.38, 0);
    frame.add(neck);

    const knob = new THREE.Mesh(knobGeo, mats.knurledSilver);
    knob.position.set(dir * 0.72, -0.38, 0);
    frame.add(knob);

    const cap = new THREE.Mesh(knobCapGeo, mats.chromeEdge);
    cap.position.set(dir * 0.91, -0.38, 0);
    frame.add(cap);
  });

  const loopShape = new THREE.Shape();
  loopShape.moveTo(-0.14, 0);
  loopShape.lineTo(0.14, 0);
  loopShape.lineTo(0.12, -0.44);
  loopShape.absarc(0, -0.44, 0.12, 0, Math.PI, true);
  loopShape.closePath();
  const loopHole = new THREE.Path();
  loopHole.absarc(0, -0.44, 0.055, 0, Math.PI * 2, false);
  loopShape.holes.push(loopHole);
  const loopGeo = new THREE.ExtrudeGeometry(loopShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 1,
    curveSegments: lowEnd ? 8 : 12,
  });
  loopGeo.translate(0, 0, -0.045);

  [-0.36, 0.36].forEach((lx) => {
    const loop = new THREE.Mesh(loopGeo, mats.machinedSilver);
    loop.position.set(lx, -0.44, 0.40);
    loop.rotation.x = -0.32;
    frame.add(loop);
  });

  const gussetShape = new THREE.Shape();
  gussetShape.moveTo(0.28, -1.56);
  gussetShape.lineTo(1.16, -1.56);
  gussetShape.lineTo(1.12, -1.36);
  gussetShape.lineTo(0.46, -0.78);
  gussetShape.lineTo(0.28, -0.78);
  gussetShape.closePath();

  const cutTri = new THREE.Path();
  cutTri.moveTo(0.42, -1.42);
  cutTri.lineTo(0.88, -1.42);
  cutTri.lineTo(0.42, -1.00);
  cutTri.closePath();
  gussetShape.holes.push(cutTri);

  const gussetGeo = new THREE.ExtrudeGeometry(gussetShape, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 1,
  });
  gussetGeo.translate(0, 0, -0.05);

  [Math.PI * 0.08, Math.PI * 0.74, Math.PI * 1.42].forEach((angle) => {
    const gMesh = new THREE.Mesh(gussetGeo, mats.machinedSilver);
    gMesh.rotation.y = angle;
    frame.add(gMesh);
  });

  // Hollow matte-black rubber isolation ring revealing the concentric slotted baseplate!
  const padGeo = new THREE.TorusGeometry(1.16, 0.048, lowEnd ? 10 : 14, segs);
  const padMesh = new THREE.Mesh(padGeo, mats.matteRubber);
  padMesh.rotation.x = Math.PI / 2;
  padMesh.position.y = -1.615;
  frame.add(padMesh);

  const baseShape = new THREE.Shape();
  baseShape.absarc(0, 0, 1.38, 0, Math.PI * 2, false);
  for (let i = 0; i < 3; i += 1) {
    const a0 = i * ((Math.PI * 2) / 3) + 0.18;
    const a1 = a0 + ((Math.PI * 2) / 3) - 0.36;
    const outerSlot = new THREE.Path();
    outerSlot.absarc(0, 0, 1.12, a0, a1, false);
    outerSlot.absarc(0, 0, 0.90, a1, a0, true);
    outerSlot.closePath();
    baseShape.holes.push(outerSlot);

    const innerSlot = new THREE.Path();
    innerSlot.absarc(0, 0, 0.74, a0 + 0.08, a1 - 0.08, false);
    innerSlot.absarc(0, 0, 0.56, a1 - 0.08, a0 + 0.08, true);
    innerSlot.closePath();
    baseShape.holes.push(innerSlot);
  }

  const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 1,
    curveSegments: lowEnd ? 12 : 20,
  });
  baseGeo.rotateX(Math.PI / 2);
  const baseMesh = new THREE.Mesh(baseGeo, mats.gunmetalDark);
  baseMesh.position.y = -1.65;
  frame.add(baseMesh);

  const bLugGeo = new THREE.CylinderGeometry(0.18, 0.19, 0.125, lowEnd ? 12 : 18);
  const bLugMesh = new THREE.InstancedMesh(bLugGeo, mats.machinedSilver, 4);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 4; i += 1) {
    const a = i * (Math.PI / 2) + Math.PI / 4;
    dummy.position.set(Math.cos(a) * 1.40, -1.71, Math.sin(a) * 1.40);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bLugMesh.setMatrixAt(i, dummy.matrix);
  }
  bLugMesh.instanceMatrix.needsUpdate = true;
  frame.add(bLugMesh);

  const shadowGeo = new THREE.PlaneGeometry(4.8, 4.8);
  const shadowPlane = new THREE.Mesh(shadowGeo, mats.contactAO);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -1.785;
  frame.add(shadowPlane);

  // ============================================================
  // TECHNICAL STAND HARDWARE (wires, conduits, manifold, pistons,
  // heatsink fins, degree gauges, grounding arcs & hex fasteners)
  // ============================================================
  const addCables = (points, radius, mat, radialSegs = lowEnd ? 6 : 10, tubularSegs = lowEnd ? 18 : 28) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false), mat);
    frame.add(tube);
    return curve;
  };

  // 1) Rear machined power junction manifold block + cooling fins + bulkhead plugs
  const junctionBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.30), mats.gunmetalDark);
  junctionBox.position.set(0, -1.04, -0.44);
  frame.add(junctionBox);

  const junctionTrim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.34), mats.chromeEdge);
  junctionTrim.position.set(0, -0.82, -0.44);
  frame.add(junctionTrim);

  const jFinGeo = new THREE.BoxGeometry(0.036, 0.36, 0.09);
  for (let i = -2; i <= 2; i += 1) {
    const jFin = new THREE.Mesh(jFinGeo, mats.machinedSilver);
    jFin.position.set(i * 0.125, -1.05, -0.61);
    frame.add(jFin);
  }

  // Subtle recessed cool-blue telemetry status slit on rear manifold
  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.022, 0.02),
    mats.blueLedStrip
  );
  ledStrip.position.set(0, -0.89, -0.60);
  frame.add(ledStrip);

  // Bulkhead aviation plugs flanking the manifold
  [-0.22, 0.22].forEach((px) => {
    const plug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.072, 0.14, lowEnd ? 10 : 16),
      mats.chromeEdge
    );
    plug.position.set(px, -0.78, -0.44);
    frame.add(plug);
    const grommet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.056, 0.08, lowEnd ? 10 : 14),
      mats.matteRubber
    );
    grommet.position.set(px, -0.70, -0.44);
    frame.add(grommet);
  });

  // 2) Axial heatsink fins wrapping lower central shaft + split clamp collars
  const hFinGeo = new THREE.BoxGeometry(0.032, 0.56, 0.095);
  const hFinCount = 12;
  const hFins = new THREE.InstancedMesh(hFinGeo, mats.gunmetalDark, hFinCount);
  for (let i = 0; i < hFinCount; i += 1) {
    const a = (i * Math.PI * 2) / hFinCount;
    dummy.position.set(Math.cos(a) * 0.34, -1.08, Math.sin(a) * 0.34);
    dummy.rotation.set(0, -a + Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    hFins.setMatrixAt(i, dummy.matrix);
  }
  hFins.instanceMatrix.needsUpdate = true;
  frame.add(hFins);

  [-0.86, -1.28].forEach((cy) => {
    const clampRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.39, 0.028, 8, segs),
      mats.chromeEdge
    );
    clampRing.rotation.x = Math.PI / 2;
    clampRing.position.y = cy;
    frame.add(clampRing);
  });

  // 3) Dual Heavy Braided Armored Power Conduits (lower turbine collar -> C-yoke -> rear manifold)
  const clampBandGeo = new THREE.TorusGeometry(0.056, 0.014, 6, 12);
  [-1, 1].forEach((dir) => {
    const conduitPts = [
      [dir * 0.56, 0.34, -0.18],
      [dir * 0.88, 0.14, -0.24],
      [dir * 0.96, -0.16, -0.32],
      [dir * 0.68, -0.46, -0.44],
      [dir * 0.38, -0.58, -0.48],
      [dir * 0.22, -0.72, -0.44],
    ];
    addCables(conduitPts, 0.044, mats.braidedCable);

    // Steel P-clamp retaining collars along each thick braided conduit
    [
      [dir * 0.88, 0.14, -0.24, 0.65],
      [dir * 0.68, -0.46, -0.44, -0.55],
    ].forEach(([cx, cy, cz, rz]) => {
      const band = new THREE.Mesh(clampBandGeo, mats.chromeEdge);
      band.position.set(cx, cy, cz);
      band.rotation.set(0.3, 0, rz * dir);
      frame.add(band);
    });

    // Secondary muted antique-copper braided sensor jumper tucked snugly along outer yoke cheek
    addCables([
      [dir * 1.18, 0.78, -0.10],
      [dir * 1.38, 0.56, -0.14],
      [dir * 1.36, 0.22, -0.15],
      [dir * 1.12, -0.02, -0.17],
      [dir * 0.74, -0.16, -0.20],
      [dir * 0.44, -0.30, -0.22],
    ], 0.019, mats.copperWire);

    // Tertiary dark slate-blue shielded telemetry lead routed tightly along front yoke edge
    addCables([
      [dir * 1.18, 0.76, 0.10],
      [dir * 1.34, 0.52, 0.13],
      [dir * 1.30, 0.20, 0.14],
      [dir * 1.00, 0.00, 0.16],
      [dir * 0.62, -0.14, 0.19],
      [dir * 0.36, -0.30, 0.22],
    ], 0.015, mats.blueAccentWire);

    // Mini chrome cable-tie clamps pinning jumper leads cleanly to C-yoke cheek
    [
      [dir * 1.33, 0.36, 0.135],
      [dir * 1.37, 0.36, -0.145],
      [dir * 0.96, -0.02, 0.16],
      [dir * 1.06, -0.05, -0.175],
    ].forEach(([mx, my, mz]) => {
      const miniClamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.052, 0.036, 0.048),
        mats.chromeEdge
      );
      miniClamp.position.set(mx, my, mz);
      frame.add(miniClamp);
    });

    // Chrome crimp ferrules at trunnion sensor sockets
    [-0.12, 0.12].forEach((fz) => {
      const ferrule = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.08, 10),
        mats.chromeEdge
      );
      ferrule.rotation.z = Math.PI / 2;
      ferrule.position.set(dir * 1.24, 0.79, fz);
      frame.add(ferrule);
    });

    // 4) Twin Telescoping Hydraulic Pitch Struts / Damper Pistons
    const pStart = new THREE.Vector3(dir * 0.54, -1.32, -0.16);
    const pEnd = new THREE.Vector3(dir * 0.80, -0.16, -0.16);
    const pDir = new THREE.Vector3().subVectors(pEnd, pStart);
    const pLen = pDir.length();
    const pMid = new THREE.Vector3().addVectors(pStart, pEnd).multiplyScalar(0.5);
    const pQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      pDir.clone().normalize()
    );

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.056, pLen * 0.54, lowEnd ? 10 : 16),
      mats.gunmetalDark
    );
    barrel.position.copy(pStart).addScaledVector(pDir, 0.27);
    barrel.quaternion.copy(pQuat);
    frame.add(barrel);

    const glandNut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.070, 0.070, 0.07, 6),
      mats.chromeEdge
    );
    glandNut.position.copy(pMid);
    glandNut.quaternion.copy(pQuat);
    frame.add(glandNut);

    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, pLen * 0.50, lowEnd ? 8 : 12),
      mats.chromeEdge
    );
    rod.position.copy(pStart).addScaledVector(pDir, 0.75);
    rod.quaternion.copy(pQuat);
    frame.add(rod);

    [pStart, pEnd].forEach((endPt) => {
      const joint = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.068, 0.14, 12),
        mats.machinedSilver
      );
      joint.rotation.x = Math.PI / 2;
      joint.position.copy(endPt);
      frame.add(joint);
    });

    // Side C-yoke cheek stiffening plates with pivot retaining caps
    const cheek = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.56, 0.30),
      mats.gunmetalDark
    );
    cheek.position.set(dir * 1.40, 0.64, 0);
    frame.add(cheek);
  });

  // 5) Rear Baseplate Umbilical Feed sweeping into bolted anchor flange
  addCables([
    [0.0, -1.28, -0.46],
    [0.0, -1.50, -0.62],
    [0.0, -1.60, -0.94],
    [0.14, -1.62, -1.24],
    [0.24, -1.66, -1.36],
  ], 0.052, mats.braidedCable);

  const anchorBlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.22), mats.machinedSilver);
  anchorBlock.position.set(0.24, -1.64, -1.32);
  frame.add(anchorBlock);

  // 6) Muted Copper Grounding Bus-Bar Arcs nestled in concentric baseplate slots
  for (let i = 0; i < 3; i += 1) {
    const aStart = i * ((Math.PI * 2) / 3) + 0.36;
    const busArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.016, 6, lowEnd ? 10 : 18, Math.PI * 0.42),
      mats.copperWire
    );
    busArc.rotation.x = Math.PI / 2;
    busArc.rotation.z = aStart;
    busArc.position.y = -1.665;
    frame.add(busArc);
  }

  // 7) Machined Knurled Leveling Feet underneath the 4 baseplate lugs
  const footGeo = new THREE.CylinderGeometry(0.11, 0.135, 0.09, lowEnd ? 12 : 18);
  const footMesh = new THREE.InstancedMesh(footGeo, mats.knurledSilver, 4);
  for (let i = 0; i < 4; i += 1) {
    const a = i * (Math.PI / 2) + Math.PI / 4;
    dummy.position.set(Math.cos(a) * 1.40, -1.78, Math.sin(a) * 1.40);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    footMesh.setMatrixAt(i, dummy.matrix);
  }
  footMesh.instanceMatrix.needsUpdate = true;
  frame.add(footMesh);

  // 8) Instanced Socket-Head Hex Fasteners across entire stand (1 draw call!)
  const standBoltPositions = [
    // Junction block corners
    [-0.28, -0.86, -0.59, Math.PI / 2, 0],
    [0.28, -0.86, -0.59, Math.PI / 2, 0],
    [-0.28, -1.22, -0.59, Math.PI / 2, 0],
    [0.28, -1.22, -0.59, Math.PI / 2, 0],
    // C-yoke cheek plates
    [-1.425, 0.84, 0.10, 0, Math.PI / 2],
    [-1.425, 0.84, -0.10, 0, Math.PI / 2],
    [-1.425, 0.44, 0.10, 0, Math.PI / 2],
    [-1.425, 0.44, -0.10, 0, Math.PI / 2],
    [1.425, 0.84, 0.10, 0, Math.PI / 2],
    [1.425, 0.84, -0.10, 0, Math.PI / 2],
    [1.425, 0.44, 0.10, 0, Math.PI / 2],
    [1.425, 0.44, -0.10, 0, Math.PI / 2],
    // Column collar ring fasteners (front/side/back)
    [0.42, -0.86, 0.12, 0, Math.PI / 2],
    [-0.42, -0.86, 0.12, 0, Math.PI / 2],
    [0.42, -1.28, 0.12, 0, Math.PI / 2],
    [-0.42, -1.28, 0.12, 0, Math.PI / 2],
    [0.0, -0.12, 0.56, Math.PI / 2, 0],
    [0.26, -0.12, 0.49, Math.PI / 2, 0],
    [-0.26, -0.12, 0.49, Math.PI / 2, 0],
    [0.0, -0.12, -0.56, Math.PI / 2, 0],
    // Outer baseplate flange lugs (2 bolts per lug + perimeter rivets)
    ...Array.from({ length: 12 }, (_, idx) => {
      const a = (idx * Math.PI * 2) / 12;
      return [Math.cos(a) * 1.28, -1.64, Math.sin(a) * 1.28, 0, 0];
    }),
    // Front loop bracket pins
    [-0.36, -0.44, 0.45, Math.PI / 2, 0],
    [0.36, -0.44, 0.45, Math.PI / 2, 0],
  ];
  const sBoltGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.032, 6);
  const sBolts = new THREE.InstancedMesh(sBoltGeo, mats.chromeEdge, standBoltPositions.length);
  standBoltPositions.forEach(([bx, by, bz, rx, rz], idx) => {
    dummy.position.set(bx, by, bz);
    dummy.rotation.set(rx, 0, rz);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    sBolts.setMatrixAt(idx, dummy.matrix);
  });
  sBolts.instanceMatrix.needsUpdate = true;
  frame.add(sBolts);

  return frame;
}

/**
 * True 3D studio white LED/quartz ring light placed inside Three.js so it
 * tracks seamlessly along the reactor's sweeping trajectory.
 * Tightened exponential falloff — crisp physical tube glow with zero fake
 * wide fog cloud or interior chamber wash.
 */
export function buildStudioRing3D(lowEnd) {
  const ringGroup = new THREE.Group();
  const tubSegs = lowEnd ? 10 : 18;
  const radSegs = lowEnd ? 64 : 112;
<<<<<<< Updated upstream
  const R = 2.42;
=======
  const R = 2.46;
>>>>>>> Stashed changes

  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xf8fbff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });

  const haloMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: {
      uOpacity: { value: 0 },
      uRingR: { value: 0.62 },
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
      uniform float uRingR;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float dist = length(p);
        float d = abs(dist - uRingR);

        // Tight physical optical tube halo — crisp falloff, zero broad fake fog cloud
        float tightGlow = exp(-d * 52.0) * 0.62;
        float softRim = exp(-d * 20.0) * 0.16;

<<<<<<< Updated upstream
        // Whisper-faint precision optical dial ticks etched just outside the halo core
        float ang = atan(p.y, p.x);
        float minorTick = smoothstep(0.965, 0.995, abs(sin(ang * 24.0))) * (1.0 - smoothstep(0.0, 0.012, abs(dist - uRingR * 1.12)));
        float majorTick = smoothstep(0.988, 0.999, abs(sin(ang * 6.0))) * (1.0 - smoothstep(0.0, 0.022, abs(dist - uRingR * 1.132)));
        float dialTicks = (minorTick * 0.16 + majorTick * 0.26);

        // Clean edge feather so glow never clips the quad boundary
        float edgeMask = 1.0 - smoothstep(0.76, 1.0, dist);
        float glow = (tightGlow + midHalo + broadBloom + chamberFill + dialTicks) * edgeMask * uOpacity;
        if (glow < 0.002) discard;
=======
        // Clean outer mask keeping all glow closely hugging the ring circumference
        float edgeMask = 1.0 - smoothstep(0.76, 0.98, dist);
        float glow = (tightGlow + softRim) * edgeMask * uOpacity;
        if (glow < 0.003) discard;
>>>>>>> Stashed changes

        vec3 tint = mix(vec3(0.84, 0.90, 1.0), vec3(1.0, 1.0, 1.0), clamp(tightGlow * 1.5, 0.0, 1.0));
        gl_FragColor = vec4(tint * glow, clamp(glow, 0.0, 1.0));
      }
    `,
  });

  const planeHalf = R / 0.62;
  const haloPlane = new THREE.Mesh(new THREE.PlaneGeometry(planeHalf * 2, planeHalf * 2), haloMat);
  haloPlane.position.z = -0.015;

  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(R, 0.044, tubSegs, radSegs), coreMat);

  // Subtle concentric metallic hairline ring & segmented outer calibration arcs
  const outerHairMat = new THREE.MeshBasicMaterial({
    color: 0xd8e4f6,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });
  const outerHairRing = new THREE.Mesh(new THREE.TorusGeometry(R * 1.12, 0.0085, 6, radSegs), outerHairMat);
  outerHairRing.position.z = -0.01;

  const arcMat = new THREE.MeshBasicMaterial({
    color: 0xc2d4f0,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });
  const arcGeo = new THREE.TorusGeometry(R * 1.18, 0.011, 6, lowEnd ? 20 : 32, Math.PI * 0.34);
  const arcs = [0.22, 2.32, 4.42].map((rotZ) => {
    const m = new THREE.Mesh(arcGeo, arcMat);
    m.rotation.z = rotZ;
    m.position.z = -0.01;
    return m;
  });

  ringGroup.add(haloPlane, coreRing, outerHairRing, ...arcs);

  return {
    ringGroup,
    setOpacity(op) {
      const a = clamp(op, 0, 1);
      coreMat.opacity = a;
      outerHairMat.opacity = a * 0.24;
      arcMat.opacity = a * 0.22;
      haloMat.uniforms.uOpacity.value = a;
      ringGroup.visible = a > 0.004;
    },
  };
}

/**
 * Loads an image cleanly with fallback tolerance.
 */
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

export function initMk1PedestalReactor3D(container, { onReady } = {}) {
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
  renderer.domElement.className = 'mr-canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const envTarget = buildMuseumMetalEnvironment(renderer);
  scene.environment = envTarget.texture;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 45);
  camera.position.set(0, 0.42, 10.6);
  camera.lookAt(0, -0.05, 0);

  const texSize = lowEnd ? 256 : 512;
  const linear = createLinearBrushedMaps(texSize);
  const knurlBump = createKnurlBump(256);
  const braidBump = createBraidedWireBump(256);
  const coreGlowTex = createGlowSpriteTexture(256, 0.92);
  const contactAOTex = createContactShadowTexture(256);
  const fallbackFace = createProceduralFallbackFace(256);

  const textures = [
    linear.map,
    linear.bumpMap,
    knurlBump,
    braidBump,
    coreGlowTex,
    contactAOTex,
    fallbackFace.baseTex,
  ];

  const mark1Plasma = createMark1PlasmaShaderMaterial(fallbackFace.glowTex);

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

  // Museum chiaroscuro + cool readable technical metal lighting rig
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

  const rootGroup = new THREE.Group();
  const baseYaw = -0.18;
  const basePitch = 0.03;
  rootGroup.position.set(0.0, -0.10, 0);
  rootGroup.rotation.set(basePitch, baseYaw, 0);
  scene.add(rootGroup);

  const studioRing = buildStudioRing3D(lowEnd);
  studioRing.ringGroup.position.set(0, 0.12, -1.75);
  scene.add(studioRing.ringGroup);

  // Secondary blue glow tucked underneath the reactor casting icy reflections onto wires & pistons
  const underGlowLight = new THREE.PointLight(0x3ba8ff, 0, 7.6, 1.7);
  underGlowLight.position.set(0, -0.02, 0.52);
  rootGroup.add(underGlowLight);

  const frameGroup = buildPedestalFrame(mats, lowEnd);
  rootGroup.add(frameGroup);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.90, 0);
  headPivot.rotation.x = 0.68;
  rootGroup.add(headPivot);

  const {
    head,
    plasmaMat,
    coreGlowSprite,
    faceLight,
  } = buildMark1PhotorealHead(mats, lowEnd);
  headPivot.add(head);

  let width = 1;
  let height = 1;
  let isActive = true;
  let disposed = false;
  let rafId = 0;
  let needsRender = true;
  let targetPx = 0;
  let targetPy = 0;
  let curPx = 0;
  let curPy = 0;
  let targetScrollP = 0;
  let curScrollP = 0;

  const powerState = {
    slotLevels: new Array(COIL_COUNT).fill(0),
    coreP: 0,
    statorP: 0,
    ringRimP: 0,
    breath: 0,
  };

  // Refined non-revolving industrial-luxury choreography (Apple / Polestar / Nothing inspired):
  // - p=0.00..0.08: Pure dead-center anchor, zero text, full focus on the bluish Mk-I reactor & tight ring.
  // - p=0.08..0.44: Weighted center-to-right glide with only a poised ~24° 3/4 turn (money face ALWAYS legible, NO 360° spin!).
  // - p=0.44..0.64: Calm reading plateau holding balanced Golden Ratio asymmetry beside the unmasked typography.
  // - p=0.64..1.00: Stratified optical depth exit — rear ring recedes slower & expands softly while reactor gently pulls back & dims.
  const KF_DESKTOP = [
<<<<<<< Updated upstream
    { p: 0.00, cx:  0.00, cy: 0.56, cz: 9.80, lx: 0.00, ly: -0.02, gx: 0.00, gy: -0.08, gyaw: -0.22, gpitch:  0.04, htilt: 0.66, scale: 1.02, rimX: 0.4, rimY: 2.8, rimZ: -5.2, rx: 1.48, ry: -0.18, rz: -1.78, rYaw: 0.00, rPitch:  0.00, rOp: 1.00 },
    { p: 0.14, cx: -0.35, cy: 0.48, cz: 9.15, lx: 0.08, ly: -0.02, gx: 0.72, gy: -0.05, gyaw: -0.52, gpitch:  0.02, htilt: 0.52, scale: 1.05, rimX: 3.0, rimY: 2.6, rimZ: -4.6, rx: 3.10, ry: 0.36, rz: -1.72, rYaw: 0.14, rPitch:  0.00, rOp: 1.00 },
    { p: 0.24, cx: -0.68, cy: 0.40, cz: 8.55, lx: 0.16, ly: -0.05, gx: 1.55, gy: -0.06, gyaw: -0.82, gpitch:  0.00, htilt: 0.44, scale: 1.06, rimX: 5.2, rimY: 2.2, rimZ: -3.6, rx: 6.10, ry: 0.42, rz: -1.75, rYaw: 0.26, rPitch:  0.00, rOp: 0.85 },
    { p: 0.34, cx: -0.82, cy: 0.42, cz: 8.80, lx: 0.20, ly: -0.08, gx: 2.22, gy: -0.10, gyaw: -1.10, gpitch: -0.01, htilt: 0.34, scale: 1.00, rimX: 5.6, rimY: 2.0, rimZ: -3.2, rx: 8.80, ry: 0.50, rz: -1.80, rYaw: 0.32, rPitch:  0.00, rOp: 0.00 },
    { p: 0.52, cx: -0.82, cy: 0.44, cz: 8.80, lx: 0.20, ly: -0.08, gx: 2.22, gy: -0.10, gyaw: -1.06, gpitch: -0.01, htilt: 0.36, scale: 1.00, rimX: 5.6, rimY: 2.0, rimZ: -3.2, rx: 8.80, ry: 0.50, rz: -1.80, rYaw: 0.32, rPitch:  0.00, rOp: 0.00 },
    { p: 0.64, cx: -0.35, cy: 1.48, cz: 7.45, lx: 0.22, ly:  0.08, gx: 1.32, gy:  0.02, gyaw: -0.58, gpitch:  0.08, htilt: 0.56, scale: 1.08, rimX: 3.4, rimY: 3.4, rimZ: -4.2, rx: 5.20, ry: 0.62, rz: -1.85, rYaw: 0.16, rPitch: -0.06, rOp: 0.90 },
    { p: 0.78, cx: -0.22, cy: 0.88, cz: 7.95, lx: 0.16, ly:  0.02, gx: 1.56, gy:  0.00, gyaw: -0.36, gpitch:  0.04, htilt: 0.62, scale: 1.05, rimX: 1.9, rimY: 3.0, rimZ: -4.8, rx: 1.92, ry: 0.54, rz: -1.85, rYaw: 0.06, rPitch: -0.04, rOp: 1.00 },
    { p: 0.92, cx: -0.22, cy: 0.88, cz: 7.95, lx: 0.16, ly:  0.02, gx: 1.56, gy:  0.00, gyaw: -0.36, gpitch:  0.04, htilt: 0.62, scale: 1.05, rimX: 1.9, rimY: 3.0, rimZ: -4.8, rx: 1.92, ry: 0.54, rz: -1.85, rYaw: 0.06, rPitch: -0.04, rOp: 1.00 },
    { p: 1.00, cx: -0.22, cy: 0.88, cz: 8.15, lx: 0.16, ly:  0.02, gx: 1.56, gy:  0.22, gyaw: -0.36, gpitch:  0.04, htilt: 0.62, scale: 1.02, rimX: 1.9, rimY: 3.0, rimZ: -4.8, rx: 1.92, ry: 0.76, rz: -1.85, rYaw: 0.06, rPitch: -0.04, rOp: 0.85 },
=======
    { p: 0.00, cx: 0.00, cy: 0.56, cz: 10.0, lx: 0.00, ly: -0.04, gx: 0.00, gy: -0.06, gyaw: -0.08, gpitch:  0.03, htilt: 0.60, scale: 1.02, rimX: 0.4, rimY: 2.8, rimZ: -5.2, rx: 0.00, ry:  0.14, rz: -1.70, rYaw:  0.00, rPitch: 0.00, rScale: 1.02, rOp: 1.00 },
    { p: 0.24, cx: 0.06, cy: 0.58, cz: 10.1, lx: 0.06, ly: -0.04, gx: 1.18, gy: -0.06, gyaw: -0.34, gpitch:  0.02, htilt: 0.56, scale: 0.99, rimX: 1.4, rimY: 2.7, rimZ: -5.1, rx: 1.24, ry:  0.14, rz: -1.80, rYaw: -0.08, rPitch: 0.02, rScale: 1.00, rOp: 1.00 },
    { p: 0.44, cx: 0.10, cy: 0.59, cz: 10.2, lx: 0.10, ly: -0.05, gx: 1.66, gy: -0.06, gyaw: -0.50, gpitch:  0.02, htilt: 0.54, scale: 0.96, rimX: 2.0, rimY: 2.6, rimZ: -5.0, rx: 1.78, ry:  0.14, rz: -1.90, rYaw: -0.14, rPitch: 0.03, rScale: 0.97, rOp: 1.00 },
    { p: 0.64, cx: 0.12, cy: 0.60, cz: 10.3, lx: 0.12, ly: -0.06, gx: 1.74, gy: -0.07, gyaw: -0.56, gpitch:  0.01, htilt: 0.53, scale: 0.95, rimX: 2.2, rimY: 2.5, rimZ: -4.9, rx: 1.88, ry:  0.13, rz: -1.96, rYaw: -0.17, rPitch: 0.04, rScale: 0.96, rOp: 0.96 },
    { p: 0.84, cx: 0.16, cy: 0.64, cz: 11.1, lx: 0.14, ly: -0.14, gx: 2.08, gy: -0.44, gyaw: -0.68, gpitch: -0.01, htilt: 0.46, scale: 0.86, rimX: 2.6, rimY: 2.2, rimZ: -4.8, rx: 2.18, ry: -0.06, rz: -2.42, rYaw: -0.22, rPitch: 0.06, rScale: 1.06, rOp: 0.24 },
    { p: 1.00, cx: 0.18, cy: 0.68, cz: 11.7, lx: 0.16, ly: -0.20, gx: 2.26, gy: -0.78, gyaw: -0.76, gpitch: -0.02, htilt: 0.40, scale: 0.78, rimX: 2.9, rimY: 2.0, rimZ: -4.7, rx: 2.38, ry: -0.20, rz: -2.85, rYaw: -0.26, rPitch: 0.08, rScale: 1.12, rOp: 0.00 },
>>>>>>> Stashed changes
  ];

  // Portrait mobile: vertical center-to-top glide clearing generous space below for centered masked lockup
  const KF_MOBILE = [
    { p: 0.00, cx: 0.00, cy: 0.56, cz: 12.6, lx: 0.00, ly: -0.02, gx: 0.00, gy:  0.18, gyaw: -0.08, gpitch:  0.03, htilt: 0.60, scale: 0.86, rimX: 0.2, rimY: 2.8, rimZ: -5.2, rx: 0.00, ry:  0.44, rz: -1.90, rYaw:  0.00, rPitch: 0.00, rScale: 0.82, rOp: 1.00 },
    { p: 0.24, cx: 0.00, cy: 0.58, cz: 12.8, lx: 0.00, ly: -0.02, gx: 0.00, gy:  0.66, gyaw: -0.26, gpitch:  0.02, htilt: 0.56, scale: 0.81, rimX: 0.6, rimY: 2.7, rimZ: -5.1, rx: 0.00, ry:  0.94, rz: -1.98, rYaw: -0.06, rPitch: 0.02, rScale: 0.80, rOp: 1.00 },
    { p: 0.44, cx: 0.00, cy: 0.60, cz: 13.0, lx: 0.00, ly: -0.03, gx: 0.00, gy:  0.84, gyaw: -0.36, gpitch:  0.02, htilt: 0.54, scale: 0.78, rimX: 0.8, rimY: 2.6, rimZ: -5.0, rx: 0.00, ry:  1.12, rz: -2.06, rYaw: -0.10, rPitch: 0.03, rScale: 0.78, rOp: 1.00 },
    { p: 0.64, cx: 0.00, cy: 0.60, cz: 13.1, lx: 0.00, ly: -0.04, gx: 0.00, gy:  0.86, gyaw: -0.40, gpitch:  0.01, htilt: 0.53, scale: 0.77, rimX: 0.9, rimY: 2.5, rimZ: -4.9, rx: 0.00, ry:  1.14, rz: -2.10, rYaw: -0.12, rPitch: 0.04, rScale: 0.77, rOp: 0.96 },
    { p: 0.84, cx: 0.00, cy: 0.64, cz: 13.8, lx: 0.00, ly: -0.10, gx: 0.00, gy:  0.54, gyaw: -0.48, gpitch: -0.01, htilt: 0.46, scale: 0.70, rimX: 1.1, rimY: 2.2, rimZ: -4.8, rx: 0.00, ry:  0.96, rz: -2.55, rYaw: -0.16, rPitch: 0.06, rScale: 0.86, rOp: 0.24 },
    { p: 1.00, cx: 0.00, cy: 0.68, cz: 14.4, lx: 0.00, ly: -0.16, gx: 0.00, gy:  0.32, gyaw: -0.54, gpitch: -0.02, htilt: 0.40, scale: 0.64, rimX: 1.2, rimY: 2.0, rimZ: -4.7, rx: 0.00, ry:  0.80, rz: -2.95, rYaw: -0.20, rPitch: 0.08, rScale: 0.92, rOp: 0.00 },
  ];

  const smoothstep01 = (x) => {
    const t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  };

  const sampleKeyframes = (kfs, p) => {
    const cp = clamp(p, 0, 1);
    for (let i = 0; i < kfs.length - 1; i += 1) {
      const a = kfs[i];
      const b = kfs[i + 1];
      if (cp >= a.p && cp <= b.p) {
        const u = smoothstep01((cp - a.p) / Math.max(0.0001, b.p - a.p));
        const res = {};
        Object.keys(a).forEach((k) => {
          if (k !== 'p') res[k] = a[k] + (b[k] - a[k]) * u;
        });
        return res;
      }
    }
    return kfs[kfs.length - 1];
  };

  const resize = () => {
    const rect = container.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    needsRender = true;
  };

  const applyCameraAndPower = () => {
    const aspect = width / Math.max(1, height);
    const isPortrait = aspect < 0.72;
    const isCompactLaptop = !isPortrait && height <= 740;
    const isTablet = !isPortrait && aspect < 1.05;

    const kf = sampleKeyframes(isPortrait ? KF_MOBILE : KF_DESKTOP, curScrollP);
    const zScale = isTablet ? 1.12 : isCompactLaptop ? 1.06 : 1.0;
    const gxScale = isTablet ? 0.72 : isCompactLaptop ? 0.90 : 1.0;

    camera.position.set(kf.cx, kf.cy, kf.cz * zScale);
    camera.lookAt(kf.lx, kf.ly, 0);

    rootGroup.position.set(kf.gx * gxScale, kf.gy, 0);
    rootGroup.scale.setScalar(kf.scale * (isTablet ? 0.92 : isCompactLaptop ? 0.95 : 1.0));
    rootGroup.rotation.y = kf.gyaw;
    rootGroup.rotation.x = kf.gpitch;
    headPivot.rotation.x = kf.htilt;

    backRimTop.position.set(kf.rimX, kf.rimY, kf.rimZ);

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

    // Position and subtly parallax the true 3D white halo ring with the weighted camera glide
    studioRing.ringGroup.position.set(kf.rx * gxScale, kf.ry, kf.rz);
<<<<<<< Updated upstream
    studioRing.ringGroup.rotation.set(kf.rPitch, kf.rYaw, 0);
    studioRing.ringGroup.scale.setScalar(isPortrait ? 0.78 : (isTablet ? 0.88 : 1.0));
=======
    studioRing.ringGroup.rotation.set(kf.rPitch + curPy * 0.03, kf.rYaw + curPx * 0.05, 0);
    studioRing.ringGroup.scale.setScalar((isPortrait ? 0.80 : (isTablet ? 0.88 : 1.0)) * (kf.rScale ?? 1.0));
>>>>>>> Stashed changes
    studioRing.setOpacity(ringRimP * kf.rOp);

    // Smoothly exhale internal plasma & light intensity as the reactor recedes during exit (p = 0.68 -> 0.96)
    const exitDim = 1 - smoothstep01((curScrollP - 0.68) / 0.28) * 0.78;
    const effCoreP = coreP * exitDim;
    const effInternal = (avgSlot * 0.65 + coreP * 0.35) * exitDim;

    plasmaMat.uniforms.uCoreP.value = effCoreP;
    plasmaMat.uniforms.uStatorP.value = statorP * exitDim;
    plasmaMat.uniforms.uBreath.value = breath;

    coreGlowSprite.material.opacity = clamp(effCoreP * 0.42 * (1 + breath * 0.06), 0, 0.48);
    coreGlowSprite.scale.setScalar(1.16 + effCoreP * 0.48 + breath * 0.04);

    faceLight.intensity = effInternal * 7.2 * (1 + breath * 0.05);
    underGlowLight.intensity = effInternal * 3.8 * (1 + breath * 0.04);

    // Restrained studio rim illumination hugging brushed steel — fades gently during optical exit
    const rimExit = 1 - smoothstep01((curScrollP - 0.70) / 0.28) * 0.65;
    const profileRimBoost = smoothstep01((curScrollP - 0.14) / 0.30) * 0.28 * rimExit;
    const activeRim = Math.max(ringRimP * rimExit, profileRimBoost);
    backRimTop.intensity = activeRim * 2.4;
    backRimLow.intensity = ringRimP * rimExit * 4.4 + profileRimBoost * 2.8;
    overheadKey.intensity = 0.82 + activeRim * 0.50 + effInternal * 0.18;
    sideFill.intensity = 0.64 + activeRim * 0.34 + effInternal * 0.24;
    sideFillLeft.intensity = 0.62 + activeRim * 0.30 + effInternal * 0.18;
    ambient.intensity = 0.52 + activeRim * 0.18 + effInternal * 0.14;
    mats.chromeEdge.envMapIntensity = 0.72 + activeRim * 0.56;
    mats.machinedSilver.envMapIntensity = 0.60 + activeRim * 0.44 + effInternal * 0.18;
    mats.gunmetalDark.envMapIntensity = 0.52 + activeRim * 0.36;
    mats.mark1Base.envMapIntensity = 0.56 + activeRim * 0.38 + effInternal * 0.22;
  };

  const renderLoop = () => {
    rafId = 0;
    if (disposed || !isActive) return;

    const dx = targetPx - curPx;
    const dy = targetPy - curPy;
    const dp = targetScrollP - curScrollP;
    let moving = false;

    if (Math.abs(dx) > 0.0005 || Math.abs(dy) > 0.0005) {
      curPx += dx * 0.085;
      curPy += dy * 0.085;
      needsRender = true;
      moving = true;
    }
    if (Math.abs(dp) > 0.0003) {
<<<<<<< Updated upstream
      curScrollP += dp * 0.095;
=======
      curScrollP += dp * 0.11;
>>>>>>> Stashed changes
      needsRender = true;
      moving = true;
    } else if (curScrollP !== targetScrollP) {
      curScrollP = targetScrollP;
      needsRender = true;
    }

    if (needsRender) {
      applyCameraAndPower();
      renderer.render(scene, camera);
      needsRender = false;
    }

    if (moving) {
      schedule();
    }
  };

  const schedule = () => {
    if (disposed || !isActive || rafId) return;
    rafId = requestAnimationFrame(renderLoop);
  };

  resize();
  applyCameraAndPower();
  renderer.render(scene, camera);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
    resize();
    schedule();
  }) : null;
  ro?.observe(container);

  // Load real photographed Mark I face & copper wire texture in parallel, then unveil cleanly!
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
      const mutedCopper = buildMutedCopperMaps(copperImg, lowEnd ? 256 : 512);
      mats.copperCoil3D.color.set(0xffffff);
      mats.copperCoil3D.map = mutedCopper.map;
      mats.copperCoil3D.bumpMap = mutedCopper.bumpMap;
      mats.copperCoil3D.needsUpdate = true;
      textures.push(mutedCopper.map, mutedCopper.bumpMap);
    }

    needsRender = true;
    applyCameraAndPower();
    renderer.render(scene, camera);
    try {
      renderer.compile(scene, camera);
    } catch {
      // Ignore compile errors on older contexts
    }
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
      needsRender = true;
      schedule();
    },
    setPointer(nx, ny) {
      if (lowEnd) return;
      targetPx = clamp(nx, -1, 1);
      targetPy = clamp(ny, -1, 1);
      schedule();
    },
    setScrollProgress(p, immediate = false) {
      targetScrollP = clamp(p, 0, 1);
      if (immediate) curScrollP = targetScrollP;
      needsRender = true;
      schedule();
    },
    setActive(active) {
      const next = Boolean(active);
      if (next === isActive) return;
      isActive = next;
      if (isActive) {
        needsRender = true;
        schedule();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    getMetrics() {
      return {
        triangles: renderer.info.render.triangles,
        calls: renderer.info.render.calls,
        textures: renderer.info.memory.textures,
        geometries: renderer.info.memory.geometries,
        scrollP: Number(curScrollP.toFixed(4)),
        targetScrollP: Number(targetScrollP.toFixed(4)),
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
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      COLOR_BLACK.set(0x000000);
    },
  };
}
