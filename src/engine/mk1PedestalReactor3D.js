import * as THREE from 'three';
import { isLowEndDevice, clamp } from '../utils/device';

const SLOT_COUNT = 10;
const BEZEL_LUGS = 12;
const BARREL_FLUTES = 24;
const LOWER_FINS = 18;
const STATOR_VANES = 24;
const INNER_VANES = 18;

const COLOR_SLOT_OFF = new THREE.Color(0x252a32);
const COLOR_WHITE_COOL = new THREE.Color(0xf2f6ff);
const COLOR_WHITE_PURE = new THREE.Color(0xffffff);
const COLOR_BLACK = new THREE.Color(0x000000);

/**
 * Deterministic PRNG so brushed-aluminum micro-grain looks identical every load.
 */
function makeRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createLinearBrushedMaps(size = 512) {
  const rng = makeRng(1337);
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  cCtx.fillStyle = '#c4cad2';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#4c4c4c';
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 1) {
    const shade = 178 + Math.floor((rng() - 0.5) * 34);
    const rough = 66 + Math.floor((rng() - 0.5) * 34);
    cCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    cCtx.fillRect(0, y, size, 1);
    rCtx.fillStyle = `rgb(${rough},${rough},${rough})`;
    rCtx.fillRect(0, y, size, 1);
  }

  // Fine directional CNC satin micro-scratches
  const count = Math.round(size * 1.4);
  for (let i = 0; i < count; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const len = (0.08 + rng() * 0.28) * size;
    const light = rng() > 0.45;
    const a = 0.04 + rng() * 0.10;
    cCtx.fillStyle = light ? `rgba(255,255,255,${a})` : `rgba(22,26,32,${a})`;
    cCtx.fillRect(x, y, len, 1);
    rCtx.fillStyle = light ? `rgba(42,42,42,${a})` : `rgba(116,116,116,${a})`;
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

function createRadialLatheMaps(size = 512) {
  const rng = makeRng(2026);
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  const cx = size / 2;
  cCtx.fillStyle = '#c8ced6';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Anisotropic radial sheen bands (gives genuine lathe-turned metal reflection)
  const bands = 120;
  for (let i = 0; i < bands; i += 1) {
    const a0 = (i / bands) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2) / bands + 0.01;
    const spec = Math.pow(Math.abs(Math.sin(a0 * 2 + 0.4)), 2.2);
    const v = Math.round(176 + spec * 52);
    cCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    cCtx.beginPath();
    cCtx.moveTo(cx, cx);
    cCtx.arc(cx, cx, cx, a0, a1);
    cCtx.closePath();
    cCtx.fill();
  }

  // Concentric turning grooves
  for (let r = 8; r < cx; r += 1.5) {
    const light = rng() > 0.48;
    const a = 0.03 + rng() * 0.09;
    cCtx.strokeStyle = light ? `rgba(255,255,255,${a})` : `rgba(28,32,38,${a})`;
    cCtx.lineWidth = 1;
    cCtx.beginPath();
    cCtx.arc(cx, cx, r, 0, Math.PI * 2);
    cCtx.stroke();

    const bv = Math.round(108 + (rng() - 0.5) * 68);
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.beginPath();
    bCtx.arc(cx, cx, r, 0, Math.PI * 2);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  return { map, bumpMap };
}

function createClampGrooveBump(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#909090';
  ctx.fillRect(0, 0, size, size);

  // Crisp parallel longitudinal heatsink grooves visible on the 10 silver clamp caps
  const grooves = 7;
  const step = size / grooves;
  for (let i = 0; i < grooves; i += 1) {
    const x = i * step;
    const g = ctx.createLinearGradient(x, 0, x + step, 0);
    g.addColorStop(0.0, '#181818');
    g.addColorStop(0.24, '#e6e6e6');
    g.addColorStop(0.76, '#dadada');
    g.addColorStop(1.0, '#181818');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, step, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createKnurlBump(size = 256) {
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

function createWovenMeshMaps(size = 256) {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  cCtx.fillStyle = '#606670';
  cCtx.fillRect(0, 0, size, size);
  aCtx.fillStyle = '#000000';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, size, size);

  const step = 12;
  const lw = 3.2;
  for (let i = -size; i < size * 2; i += step) {
    cCtx.strokeStyle = '#d8dee8';
    cCtx.lineWidth = lw;
    cCtx.beginPath();
    cCtx.moveTo(i, 0);
    cCtx.lineTo(i + size, size);
    cCtx.stroke();

    aCtx.strokeStyle = '#ffffff';
    aCtx.lineWidth = lw;
    aCtx.beginPath();
    aCtx.moveTo(i, 0);
    aCtx.lineTo(i + size, size);
    aCtx.stroke();

    bCtx.strokeStyle = '#f0f0f0';
    bCtx.lineWidth = lw;
    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i + size, size);
    bCtx.stroke();
  }
  for (let i = -size; i < size * 2; i += step) {
    cCtx.strokeStyle = '#b9c1cc';
    cCtx.lineWidth = lw * 0.9;
    cCtx.beginPath();
    cCtx.moveTo(i, size);
    cCtx.lineTo(i + size, 0);
    cCtx.stroke();

    aCtx.strokeStyle = '#ffffff';
    aCtx.lineWidth = lw * 0.9;
    aCtx.beginPath();
    aCtx.moveTo(i, size);
    aCtx.lineTo(i + size, 0);
    aCtx.stroke();

    bCtx.strokeStyle = '#dcdcdc';
    bCtx.lineWidth = lw * 0.9;
    bCtx.beginPath();
    bCtx.moveTo(i, size);
    bCtx.lineTo(i + size, 0);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  const alphaMap = new THREE.CanvasTexture(aCanvas);
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  [map, alphaMap, bumpMap].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.6, 1.6);
  });
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, alphaMap, bumpMap };
}

/**
 * Baked radial crevice AO + subtle recessed flange detail so the lower plate
 * reads photographically without spending extra geometry triangles.
 */
function createFlangeDetailMap(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  ctx.fillStyle = '#bcc2ca';
  ctx.fillRect(0, 0, size, size);

  const g = ctx.createRadialGradient(cx, cx, size * 0.08, cx, cx, cx);
  g.addColorStop(0.0, 'rgba(18,22,28,0.68)');
  g.addColorStop(0.32, 'rgba(20,24,30,0.18)');
  g.addColorStop(0.72, 'rgba(255,255,255,0.08)');
  g.addColorStop(0.92, 'rgba(12,14,18,0.48)');
  g.addColorStop(1.0, 'rgba(4,6,8,0.82)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Subtle countersunk mounting recesses on the reactor underside plate
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI * 2) / 6;
    const bx = cx + Math.cos(a) * (size * 0.34);
    const by = cx + Math.sin(a) * (size * 0.34);
    const sg = ctx.createRadialGradient(bx, by, 1, bx, by, size * 0.05);
    sg.addColorStop(0, 'rgba(6,8,12,0.88)');
    sg.addColorStop(0.62, 'rgba(24,28,34,0.65)');
    sg.addColorStop(0.84, 'rgba(240,244,250,0.35)');
    sg.addColorStop(1, 'rgba(188,194,202,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(bx, by, size * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowSpriteTexture(size = 256, coreAlpha = 0.92) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
  g.addColorStop(0.0, `rgba(255,255,255,${coreAlpha})`);
  g.addColorStop(0.24, `rgba(238,245,255,${(coreAlpha * 0.65).toFixed(2)})`);
  g.addColorStop(0.54, `rgba(218,228,245,${(coreAlpha * 0.22).toFixed(2)})`);
  g.addColorStop(1.0, 'rgba(218,228,245,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(size = 256) {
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
 * Pure monochrome museum-studio PMREM environment:
 * sharp white vertical softbox strips + broad overhead key + dark negative fill.
 * Gives brushed aluminum crisp silver chiaroscuro reflections matching Reference #1.
 */
function buildMuseumMetalEnvironment(renderer) {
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

  // Sculpted overhead silver gallery softbox (restrained for rich metallic chiaroscuro)
  addPanel(1.65, [-1.4, 6.0, 2.2], [7.5, 2.4]);
  // Crisp narrow vertical left & right museum light strips (carve brushed aluminum edges)
  addPanel(2.3, [-6.5, 1.4, 1.8], [1.1, 6.8]);
  addPanel(1.9, [6.5, 0.8, 1.6], [1.0, 6.2]);
  // Rear halo ring bounce behind reactor (crisp silhouette rim without washing front!)
  addPanel(2.4, [0, 1.4, -6.2], [6.4, 6.4]);
  // Subtle cool-silver lower table kick so baseplate slots & gussets stay crisp
  addPanel(0.55, [0, -5.0, 3.4], [7.2, 2.0]);
  // Slight satin front-fill softbox so C-yoke, knobs & gussets read unmistakably as brushed aluminum
  const frontSatin = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.58, 0.60, 0.64), side: THREE.DoubleSide })
  );
  frontSatin.position.set(0.8, 0.6, 6.2);
  frontSatin.lookAt(0, 0, 0);
  frontSatin.scale.set(7.2, 4.4, 1);
  envScene.add(frontSatin);
  panels.push(frontSatin);
  // Dark side negative fill preserves rich sculptural chiaroscuro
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
 * Builds the precision machined Mark I Arc Reactor Head with:
 * - Stepped outer cylindrical bezel & 12 notched rim lugs
 * - 10 grooved radial brushed-metal clamp caps
 * - 10 individually addressable frosted-white emitter slots
 * - Perforated 24-slot inner stator ring + stator white backlight ring
 * - Central woven stainless-steel mesh grille over deep glowing core filament
 * - Fluted vertical barrel cooling ribs + matte-black O-ring gasket collar
 */
function buildReactorHead(mats, lowEnd) {
  const head = new THREE.Group();
  const segs = lowEnd ? 28 : 44;

  // 1) Stepped Outer CNC Housing Barrel (LatheGeometry silhouette matching Reference #2)
  const shellPts = [
    new THREE.Vector2(0.01, -0.56),
    new THREE.Vector2(0.68, -0.56),
    new THREE.Vector2(0.84, -0.44),
    new THREE.Vector2(0.94, -0.32),
    new THREE.Vector2(1.06, -0.24),
    new THREE.Vector2(1.04, -0.18), // O-ring groove inner seat
    new THREE.Vector2(1.13, -0.12),
    new THREE.Vector2(1.16, 0.16),
    new THREE.Vector2(1.24, 0.34),
    new THREE.Vector2(1.27, 0.44),
    new THREE.Vector2(1.27, 0.54),
    new THREE.Vector2(1.19, 0.57),
    new THREE.Vector2(1.09, 0.57),
    new THREE.Vector2(1.07, 0.43), // inner frosted quartz channel outer wall
    new THREE.Vector2(0.60, 0.43), // channel floor outer
    new THREE.Vector2(0.58, 0.49),
    new THREE.Vector2(0.28, 0.49),
    new THREE.Vector2(0.26, 0.33), // central deep core well wall
    new THREE.Vector2(0.01, 0.33),
  ];
  const shellGeo = new THREE.LatheGeometry(shellPts, segs);
  const shellMesh = new THREE.Mesh(shellGeo, mats.machinedSilver);
  head.add(shellMesh);

  // Clean outer top bevel rim lip catching razor-bright specular highlight
  const topLipRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.022, lowEnd ? 8 : 12, segs),
    mats.chromeEdge
  );
  topLipRing.rotation.x = Math.PI / 2;
  topLipRing.position.y = 0.565;
  head.add(topLipRing);

  // Brushed radial faceplate ring framing the outer quartz channel
  const faceOuterRing = new THREE.Mesh(
    new THREE.RingGeometry(1.065, 1.245, segs),
    mats.radialSilver
  );
  faceOuterRing.rotation.x = -Math.PI / 2;
  faceOuterRing.position.y = 0.572;
  head.add(faceOuterRing);

  // 2) 12 Perimeter Notched Rim Lugs (InstancedMesh -> 1 draw call!)
  const lugGeo = new THREE.BoxGeometry(0.16, 0.085, 0.14);
  const lugMesh = new THREE.InstancedMesh(lugGeo, mats.chromeEdge, BEZEL_LUGS);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < BEZEL_LUGS; i += 1) {
    const a = (i * Math.PI * 2) / BEZEL_LUGS;
    dummy.position.set(Math.cos(a) * 1.23, 0.545, Math.sin(a) * 1.23);
    dummy.rotation.set(0, -a + Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lugMesh.setMatrixAt(i, dummy.matrix);
  }
  lugMesh.instanceMatrix.needsUpdate = true;
  head.add(lugMesh);

  // 3) Translucent Frosted Milky Quartz Diffuser Channel Ring
  const channelGeo = new THREE.RingGeometry(0.605, 1.075, segs);
  const channelMesh = new THREE.Mesh(channelGeo, mats.frostedQuartz);
  channelMesh.rotation.x = -Math.PI / 2;
  channelMesh.position.y = 0.495;
  head.add(channelMesh);

  // 4) 10 Independently Addressable White Lighting Emitter Slots!
  // Wedged cleanly between the 10 brushed-metal clamp caps so turning on reads vividly!
  const slotMaterials = [];
  const slotGlowSprites = [];
  const arcSpan = (Math.PI * 2) / SLOT_COUNT;
  const slotArc = arcSpan * 0.52;
  const slotShape = new THREE.Shape();
  slotShape.absarc(0, 0, 1.035, -slotArc / 2, slotArc / 2, false);
  slotShape.absarc(0, 0, 0.645, slotArc / 2, -slotArc / 2, true);
  slotShape.closePath();

  const slotGeo = new THREE.ExtrudeGeometry(slotShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
    curveSegments: lowEnd ? 5 : 8,
  });
  slotGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < SLOT_COUNT; i += 1) {
    const a = i * arcSpan;
    const sMat = new THREE.MeshStandardMaterial({
      color: COLOR_SLOT_OFF.clone(),
      emissive: COLOR_WHITE_COOL.clone(),
      emissiveIntensity: 0,
      roughness: 0.30,
      metalness: 0.08,
    });
    slotMaterials.push(sMat);

    const slotMesh = new THREE.Mesh(slotGeo, sMat);
    slotMesh.position.y = 0.482;
    slotMesh.rotation.y = a;
    head.add(slotMesh);

    // Subtle crisp optical halo sprite per white slot (zero fullscreen blur cost!)
    const sprMat = new THREE.SpriteMaterial({
      map: mats.slotGlowTex,
      color: COLOR_WHITE_COOL,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const spr = new THREE.Sprite(sprMat);
    const rMid = 0.84;
    spr.position.set(Math.cos(-a) * rMid, 0.555, Math.sin(-a) * rMid);
    spr.scale.set(0.56, 0.56, 1);
    head.add(spr);
    slotGlowSprites.push(spr);
  }

  // 5) 10 Radial Brushed-Aluminum Clamp Caps with Parallel Heatsink Grooves (InstancedMesh)
  const capShape = new THREE.Shape();
  capShape.moveTo(-0.115, 0.62);
  capShape.lineTo(0.115, 0.62);
  capShape.lineTo(0.155, 1.07);
  capShape.lineTo(-0.155, 1.07);
  capShape.closePath();
  const capGeo = new THREE.ExtrudeGeometry(capShape, {
    depth: 0.072,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.009,
    bevelSegments: 1,
  });
  capGeo.rotateX(Math.PI / 2);

  const capMesh = new THREE.InstancedMesh(capGeo, mats.groovedSilver, SLOT_COUNT);
  for (let i = 0; i < SLOT_COUNT; i += 1) {
    // capGeo (+Z after +PI/2 X-rot) naturally bisects slots (oriented via -PI/2 X-rot) at i * arcSpan
    dummy.position.set(0, 0.576, 0);
    dummy.rotation.set(0, i * arcSpan, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    capMesh.setMatrixAt(i, dummy.matrix);
  }
  capMesh.instanceMatrix.needsUpdate = true;
  head.add(capMesh);

  // Small stepped retainer plate bridging the inner ring seam beneath each clamp
  const innerRetainer = new THREE.Mesh(
    new THREE.TorusGeometry(0.61, 0.024, lowEnd ? 8 : 12, segs),
    mats.chromeEdge
  );
  innerRetainer.rotation.x = Math.PI / 2;
  innerRetainer.position.y = 0.542;
  head.add(innerRetainer);

  // 6) Perforated Inner Stator Ring (Backlit white slot glow + radial machined vanes!)
  const statorGlowMat = new THREE.MeshStandardMaterial({
    color: 0x262b33,
    emissive: COLOR_WHITE_COOL.clone(),
    emissiveIntensity: 0,
    roughness: 0.36,
    metalness: 0.12,
  });
  const statorGlowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.59, segs),
    statorGlowMat
  );
  statorGlowRing.rotation.x = -Math.PI / 2;
  statorGlowRing.position.y = 0.498;
  head.add(statorGlowRing);

  // Outer circle of 24 crisp radial stator teeth
  const vaneGeo = new THREE.BoxGeometry(0.032, 0.042, 0.14);
  const statorVanes = new THREE.InstancedMesh(vaneGeo, mats.darkSilver, STATOR_VANES);
  for (let i = 0; i < STATOR_VANES; i += 1) {
    const a = (i * Math.PI * 2) / STATOR_VANES;
    dummy.position.set(Math.cos(a) * 0.515, 0.525, Math.sin(a) * 0.515);
    dummy.rotation.set(0, -a + Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    statorVanes.setMatrixAt(i, dummy.matrix);
  }
  statorVanes.instanceMatrix.needsUpdate = true;
  head.add(statorVanes);

  // Stepped mid ring separating stator outer & inner ventilation slots
  const midStatorRing = new THREE.Mesh(
    new THREE.RingGeometry(0.39, 0.45, segs),
    mats.radialSilver
  );
  midStatorRing.rotation.x = -Math.PI / 2;
  midStatorRing.position.y = 0.542;
  head.add(midStatorRing);

  // Inner circle of 18 radial spoke vanes
  const iVaneGeo = new THREE.BoxGeometry(0.026, 0.036, 0.105);
  const innerVanes = new THREE.InstancedMesh(iVaneGeo, mats.darkSilver, INNER_VANES);
  for (let i = 0; i < INNER_VANES; i += 1) {
    const a = (i * Math.PI * 2) / INNER_VANES;
    dummy.position.set(Math.cos(a) * 0.34, 0.522, Math.sin(a) * 0.34);
    dummy.rotation.set(0, -a + Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    innerVanes.setMatrixAt(i, dummy.matrix);
  }
  innerVanes.instanceMatrix.needsUpdate = true;
  head.add(innerVanes);

  // 7) Central Woven Stainless-Steel Mesh Grille over Deep Glowing White Core Filament
  const coreDiscMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    emissive: COLOR_WHITE_PURE.clone(),
    emissiveIntensity: 0,
    roughness: 0.28,
    metalness: 0.15,
  });
  const coreDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.275, lowEnd ? 24 : 40),
    coreDiscMat
  );
  coreDisc.rotation.x = -Math.PI / 2;
  coreDisc.position.y = 0.46;
  head.add(coreDisc);

  const meshGrille = new THREE.Mesh(
    new THREE.CircleGeometry(0.272, lowEnd ? 24 : 40),
    mats.wovenMesh
  );
  meshGrille.rotation.x = -Math.PI / 2;
  meshGrille.position.y = 0.525;
  head.add(meshGrille);

  const meshCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.275, 0.022, lowEnd ? 8 : 12, lowEnd ? 24 : 40),
    mats.chromeEdge
  );
  meshCollar.rotation.x = Math.PI / 2;
  meshCollar.position.y = 0.532;
  head.add(meshCollar);

  // Broad soft white center bloom sprite (ramps smoothly during ignition)
  const coreGlowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.coreGlowTex,
      color: COLOR_WHITE_COOL,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  coreGlowSprite.position.set(0, 0.62, 0);
  coreGlowSprite.scale.set(1.65, 1.65, 1);
  head.add(coreGlowSprite);

  // 8) Fluted Upper Drum Cooling Ribs (InstancedMesh -> 1 draw call!)
  const fluteGeo = new THREE.BoxGeometry(0.056, 0.34, 0.052);
  const flutes = new THREE.InstancedMesh(fluteGeo, mats.darkSilver, BARREL_FLUTES);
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

  // 9) Matte-Black Elastomeric O-Ring Gasket Collar (iconic Reference #2 contrast!)
  const oRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.135, 0.072, lowEnd ? 12 : 20, segs),
    mats.matteRubber
  );
  oRing.rotation.x = Math.PI / 2;
  oRing.position.y = -0.185;
  head.add(oRing);

  // Subtle metallic seat rings clamping the rubber gasket
  [-0.105, -0.265].forEach((ry) => {
    const seamRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.09, 0.018, 8, segs),
      mats.chromeEdge
    );
    seamRing.rotation.x = Math.PI / 2;
    seamRing.position.y = ry;
    head.add(seamRing);
  });

  // 10) Lower Turbine Basket & Recessed Mounting Flange (baked countersunk detail map)
  const finGeo = new THREE.BoxGeometry(0.036, 0.24, 0.12);
  const lowerFins = new THREE.InstancedMesh(finGeo, mats.darkSilver, LOWER_FINS);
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
    mats.flangeDetail
  );
  lowerPlate.position.y = -0.58;
  head.add(lowerPlate);

  // Twin side pivot trunnion bosses uniting the reactor drum cleanly with the C-yoke arms
  [-1.18, 1.18].forEach((sx) => {
    const boss = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.22, lowEnd ? 12 : 20),
      mats.chromeEdge
    );
    boss.rotation.z = Math.PI / 2;
    boss.position.set(sx, 0.02, 0);
    head.add(boss);
  });

  // Dynamic internal white PointLight riding directly on the reactor face (lights C-yoke & knobs!)
  const faceLight = new THREE.PointLight(0xf6f9ff, 0, 8.2, 1.7);
  faceLight.position.set(0, 0.85, 0.15);
  head.add(faceLight);

  return {
    head,
    slotMaterials,
    slotGlowSprites,
    statorGlowMat,
    coreDiscMat,
    coreGlowSprite,
    faceLight,
  };
}

/**
 * Builds the articulated machined aluminum pedestal stand/frame matching Reference #2:
 * - Heavy turned central column
 * - Twin curved C-yoke pivot brackets hugging the reactor drum
 * - Twin horizontal diamond-knurled tuning knobs
 * - 3 skeletal triangular-cutout truss gusset buttresses
 * - Matte-black rubber isolation pad ring
 * - Concentric multi-ring slotted circular baseplate + 4 rounded corner lugs
 */
function buildPedestalFrame(mats, lowEnd) {
  const frame = new THREE.Group();
  const segs = lowEnd ? 26 : 42;

  // 1) Central Stepped Vertical Column (y = -1.56 up to -0.10)
  const colPts = [
    new THREE.Vector2(0.01, -1.60),
    new THREE.Vector2(0.46, -1.60),
    new THREE.Vector2(0.42, -1.48),
    new THREE.Vector2(0.32, -1.40),
    new THREE.Vector2(0.30, -0.78),
    new THREE.Vector2(0.44, -0.70), // lower collar flange
    new THREE.Vector2(0.44, -0.58),
    new THREE.Vector2(0.36, -0.52),
    new THREE.Vector2(0.36, -0.22),
    new THREE.Vector2(0.56, -0.14), // upper yoke hub flange
    new THREE.Vector2(0.56, -0.02),
    new THREE.Vector2(0.48, 0.08),
    new THREE.Vector2(0.01, 0.08),
  ];
  const column = new THREE.Mesh(new THREE.LatheGeometry(colPts, segs), mats.machinedSilver);
  frame.add(column);

  // Subtle dark machined ring grooves on the column neck
  [-0.74, -0.38].forEach((gy) => {
    const groove = new THREE.Mesh(
      new THREE.TorusGeometry(0.37, 0.016, 8, segs),
      mats.darkSilver
    );
    groove.rotation.x = Math.PI / 2;
    groove.position.y = gy;
    frame.add(groove);
  });

  // 2) Twin Curved C-Yoke Pivot Brackets sweeping up left & right (x = ±1.28, top ear y = 0.88)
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

    // Side pivot ear collar & recessed pin cap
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

  // Curved under-belly U-cradle ribs visible flanking the column in Reference #2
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
    const rib = new THREE.Mesh(bellyGeo, mats.darkSilver);
    rib.scale.x = dir;
    rib.position.z = -0.02;
    frame.add(rib);
  });

  // 3) Twin Horizontal Diamond-Knurled Tuning/Tension Knobs (protruding left & right!)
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

  // Front-mounted angled twin suspension clevis loops under the neck (distinctive Reference #2 detail)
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

  // 4) 3 Skeletal Triangular-Cutout Truss Gusset Buttresses (exact Reference #2 cutout silhouette!)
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

  // Clean 3-point radial stance framing left, front-right, and rear cleanly
  [Math.PI * 0.08, Math.PI * 0.74, Math.PI * 1.42].forEach((angle) => {
    const gMesh = new THREE.Mesh(gussetGeo, mats.machinedSilver);
    gMesh.rotation.y = angle;
    frame.add(gMesh);
  });

  // 5) Matte-Black Elastomeric Isolation Ring (hollow ring reveals concentric baseplate slots!)
  const padGeo = new THREE.TorusGeometry(1.16, 0.048, lowEnd ? 10 : 14, segs);
  const padMesh = new THREE.Mesh(padGeo, mats.matteRubber);
  padMesh.rotation.x = Math.PI / 2;
  padMesh.position.y = -1.615;
  frame.add(padMesh);

  // 6) Multi-Ring Concentric Slotted Circular Baseplate + 4 Corner Mounting Lugs
  const baseShape = new THREE.Shape();
  baseShape.absarc(0, 0, 1.38, 0, Math.PI * 2, false);

  // Cut 2 concentric rings of arc slots cleanly out of the solid base disc!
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
  const baseMesh = new THREE.Mesh(baseGeo, mats.darkSilver);
  baseMesh.position.y = -1.65;
  frame.add(baseMesh);

  // 4 rounded perimeter mounting lugs hugging the baseplate lip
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

  // Soft baked radial contact AO disc grounding the stand into the dark metallic floor
  const shadowGeo = new THREE.PlaneGeometry(4.6, 4.6);
  const shadowPlane = new THREE.Mesh(shadowGeo, mats.contactAO);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -1.785;
  frame.add(shadowPlane);

  return frame;
}

/**
 * Initializes the ultra-realistic procedural PBR Mark I Arc Reactor + Pedestal Frame.
 *
 * Cold-boot power-on contract:
 * - Starts completely dark (slots = 0, core = 0, ringRim = 0) with only a faint gallery
 *   rim revealing the machined aluminum silhouette.
 * - `setPowerState({ slotLevels, coreP, statorP, ringRimP })` lights the 10 white slots,
 *   woven center grille, stator ring, and backlight rim in frame-exact sync with the DOM ring light.
 */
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
  renderer.toneMappingExposure = 0.98;
  renderer.domElement.className = 'mr-canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const envTarget = buildMuseumMetalEnvironment(renderer);
  scene.environment = envTarget.texture;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 45);
  camera.position.set(0, 0.42, 10.6);
  camera.lookAt(0, -0.05, 0);

  // Build shared procedural PBR texture suites
  const texSize = lowEnd ? 256 : 512;
  const linear = createLinearBrushedMaps(texSize);
  const radial = createRadialLatheMaps(texSize);
  const clampGroove = createClampGrooveBump(256);
  const knurlBump = createKnurlBump(256);
  const woven = createWovenMeshMaps(256);
  const flangeMap = createFlangeDetailMap(256);
  const slotGlowTex = createGlowSpriteTexture(128, 0.85);
  const coreGlowTex = createGlowSpriteTexture(256, 0.96);
  const contactAOTex = createContactShadowTexture(256);

  const textures = [
    linear.map,
    linear.bumpMap,
    radial.map,
    radial.bumpMap,
    clampGroove,
    knurlBump,
    woven.map,
    woven.alphaMap,
    woven.bumpMap,
    flangeMap,
    slotGlowTex,
    coreGlowTex,
    contactAOTex,
  ];

  const mats = {
    machinedSilver: new THREE.MeshStandardMaterial({
      color: 0x8e96a2,
      map: linear.map,
      roughnessMap: linear.roughnessMap,
      bumpMap: linear.bumpMap,
      bumpScale: 0.020,
      metalness: 0.90,
      roughness: 0.34,
      envMapIntensity: 0.56,
    }),
    darkSilver: new THREE.MeshStandardMaterial({
      color: 0x525a66,
      map: linear.map,
      roughnessMap: linear.roughnessMap,
      bumpMap: linear.bumpMap,
      bumpScale: 0.022,
      metalness: 0.88,
      roughness: 0.38,
      envMapIntensity: 0.48,
    }),
    chromeEdge: new THREE.MeshStandardMaterial({
      color: 0xbac2ce,
      metalness: 0.96,
      roughness: 0.20,
      envMapIntensity: 0.72,
    }),
    radialSilver: new THREE.MeshStandardMaterial({
      color: 0x7a828e,
      map: radial.map,
      bumpMap: radial.bumpMap,
      bumpScale: 0.022,
      metalness: 0.91,
      roughness: 0.30,
      envMapIntensity: 0.54,
    }),
    groovedSilver: new THREE.MeshStandardMaterial({
      color: 0x9098a4,
      bumpMap: clampGroove,
      bumpScale: 0.068,
      metalness: 0.92,
      roughness: 0.28,
      envMapIntensity: 0.58,
    }),
    knurledSilver: new THREE.MeshStandardMaterial({
      color: 0x858d99,
      bumpMap: knurlBump,
      bumpScale: 0.082,
      metalness: 0.90,
      roughness: 0.36,
      envMapIntensity: 0.62,
    }),
    flangeDetail: new THREE.MeshStandardMaterial({
      color: 0x5c626c,
      map: flangeMap,
      metalness: 0.88,
      roughness: 0.42,
      envMapIntensity: 0.38,
    }),
    wovenMesh: new THREE.MeshStandardMaterial({
      color: 0x666d78,
      map: woven.map,
      alphaMap: woven.alphaMap,
      bumpMap: woven.bumpMap,
      bumpScale: 0.032,
      transparent: true,
      alphaTest: 0.18,
      side: THREE.DoubleSide,
      metalness: 0.94,
      roughness: 0.30,
    }),
    matteRubber: new THREE.MeshStandardMaterial({
      color: 0x0e0f12,
      metalness: 0.05,
      roughness: 0.86,
      envMapIntensity: 0.18,
    }),
    // Single-pass frosted quartz (NO fullscreen transmission pass = 2x fewer draw calls & instant compile!)
    frostedQuartz: new THREE.MeshStandardMaterial({
      color: 0x2d323b,
      metalness: 0.10,
      roughness: 0.36,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
    contactAO: new THREE.MeshBasicMaterial({
      map: contactAOTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
    }),
    slotGlowTex,
    coreGlowTex,
  };

  // Museum chiaroscuro lighting rig
  const ambient = new THREE.AmbientLight(0x181c24, 0.38);
  scene.add(ambient);

  // Overhead cold grazing key (keeps brushed-aluminum stand & bevels sculpted during Phase 0 cold dark!)
  const overheadKey = new THREE.DirectionalLight(0xeef2f8, 0.62);
  overheadKey.position.set(-1.8, 6.4, 3.2);
  scene.add(overheadKey);

  // Cool studio fill revealing C-yoke curves, knurled knobs & slotted baseplate cleanly
  const sideFill = new THREE.DirectionalLight(0xc8d2e2, 0.42);
  sideFill.position.set(4.8, 1.8, 4.8);
  scene.add(sideFill);

  // Soft lower-front table bounce lifting the gusset cutouts & baseplate slots
  const lowFill = new THREE.DirectionalLight(0x9ca8bc, 0.34);
  lowFill.position.set(-2.2, -3.8, 5.4);
  scene.add(lowFill);

  // Backlight Ring Rim lights — driven 1:1 by #mrRingLight flicker curve!
  const backRimTop = new THREE.DirectionalLight(0xf8faff, 0);
  backRimTop.position.set(0.2, 2.8, -5.2);
  scene.add(backRimTop);

  const backRimLow = new THREE.PointLight(0xf2f6ff, 0, 14, 1.5);
  backRimLow.position.set(0, 0.35, -3.4);
  scene.add(backRimLow);

  // Assemble the full physical Mk-I Arc Reactor mounted in its C-yoke pedestal frame
  const rootGroup = new THREE.Group();
  const baseYaw = -0.34; // sculpted 3/4 view matching Reference #2 silhouette!
  const basePitch = 0.05;
  rootGroup.position.set(0.04, -0.22, 0);
  rootGroup.rotation.set(basePitch, baseYaw, 0);
  scene.add(rootGroup);

  const frameGroup = buildPedestalFrame(mats, lowEnd);
  rootGroup.add(frameGroup);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.90, 0); // matches C-yoke ear centers exactly!
  // Tilted ~41 deg forward so BOTH glowing white top slots AND sculpted barrel/O-ring/stand read heroically
  headPivot.rotation.x = 0.72;
  rootGroup.add(headPivot);

  const {
    head,
    slotMaterials,
    slotGlowSprites,
    statorGlowMat,
    coreDiscMat,
    coreGlowSprite,
    faceLight,
  } = buildReactorHead(mats, lowEnd);
  headPivot.add(head);

  // Subtle responsive sizing so the full pedestal + reactor sit heroically inside the white ring
  let width = 1;
  let height = 1;
  const resize = () => {
    const rect = container.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;

    // Fit cleanly on desktop, laptop, and narrow portrait mobile with full ring light visible behind!
    const aspect = width / height;
    if (aspect < 0.72) {
      camera.position.z = 13.4;
      rootGroup.position.set(0, 0.46, 0);
      rootGroup.scale.setScalar(0.92);
    } else if (aspect < 1.05) {
      camera.position.z = 11.4;
      rootGroup.position.set(0, -0.06, 0);
      rootGroup.scale.setScalar(0.95);
    } else if (height <= 740) {
      camera.position.z = 11.2;
      rootGroup.position.set(0.22, -0.14, 0);
      rootGroup.scale.setScalar(0.96);
    } else {
      camera.position.z = 10.6;
      rootGroup.position.set(0.24, -0.16, 0);
      rootGroup.scale.setScalar(1.0);
    }
    camera.updateProjectionMatrix();
    needsRender = true;
  };

  let isActive = true;
  let disposed = false;
  let rafId = 0;
  let needsRender = true;
  let targetPx = 0;
  let targetPy = 0;
  let curPx = 0;
  let curPy = 0;
  let scrollExitT = 0;

  const powerState = {
    slotLevels: new Array(SLOT_COUNT).fill(0),
    coreP: 0,
    statorP: 0,
    ringRimP: 0,
    breath: 0,
  };

  const applyPowerToScene = () => {
    let avgSlot = 0;
    for (let i = 0; i < SLOT_COUNT; i += 1) {
      const lvl = clamp(powerState.slotLevels[i] || 0, 0, 1.35);
      avgSlot += lvl;
      const mat = slotMaterials[i];
      mat.emissiveIntensity = lvl * 1.48;
      mat.color.lerpColors(COLOR_SLOT_OFF, COLOR_WHITE_PURE, clamp(lvl, 0, 1));
      slotGlowSprites[i].material.opacity = clamp(lvl * 0.24, 0, 0.34);
    }
    avgSlot /= SLOT_COUNT;

    const coreP = clamp(powerState.coreP, 0, 1.35);
    const statorP = clamp(powerState.statorP, 0, 1.25);
    const ringRimP = clamp(powerState.ringRimP, 0, 1.35);
    const breath = powerState.breath;

    coreDiscMat.emissiveIntensity = (coreP * 2.15) * (1 + breath * 0.08);
    coreGlowSprite.material.opacity = clamp(coreP * 0.42 * (1 + breath * 0.06), 0, 0.56);
    coreGlowSprite.scale.setScalar(1.05 + coreP * 0.45 + breath * 0.04);

    statorGlowMat.emissiveIntensity = statorP * 1.02;
    statorGlowMat.color.lerpColors(COLOR_SLOT_OFF, COLOR_WHITE_COOL, clamp(statorP, 0, 1));

    // Internal white face light gently kisses aluminum clamps, O-ring & pedestal without washing out
    const internalPower = avgSlot * 0.68 + coreP * 0.32;
    faceLight.intensity = internalPower * 4.8 * (1 + breath * 0.05);

    // Backlight ring flicker drives real-time metallic edge flashes across the reactor!
    backRimTop.intensity = ringRimP * 2.5;
    backRimLow.intensity = ringRimP * 8.2;
    overheadKey.intensity = 0.54 + ringRimP * 0.58 + internalPower * 0.18;
    sideFill.intensity = 0.34 + ringRimP * 0.36 + internalPower * 0.24;
    ambient.intensity = 0.34 + ringRimP * 0.22 + internalPower * 0.12;
    mats.chromeEdge.envMapIntensity = 0.56 + ringRimP * 0.54;
    mats.machinedSilver.envMapIntensity = 0.44 + ringRimP * 0.38 + internalPower * 0.16;
    mats.radialSilver.envMapIntensity = 0.46 + ringRimP * 0.38 + internalPower * 0.16;
    mats.groovedSilver.envMapIntensity = 0.48 + ringRimP * 0.42 + internalPower * 0.16;
    mats.darkSilver.envMapIntensity = 0.38 + ringRimP * 0.34;

    // Gentle scroll-exit depth sink into About
    const exit = clamp(scrollExitT, 0, 1);
    const baseY = height <= 740 ? -0.14 : width / Math.max(1, height) < 0.72 ? 0.46 : -0.16;
    rootGroup.position.y = baseY + exit * 0.48;
  };

  const renderLoop = () => {
    rafId = 0;
    if (disposed || !isActive) return;

    const dx = targetPx - curPx;
    const dy = targetPy - curPy;
    if (Math.abs(dx) > 0.0005 || Math.abs(dy) > 0.0005) {
      curPx += dx * 0.085;
      curPy += dy * 0.085;
      rootGroup.rotation.y = baseYaw + curPx * 0.16;
      rootGroup.rotation.x = basePitch + curPy * 0.065;
      headPivot.rotation.x = 0.72 + curPy * 0.045;
      needsRender = true;
    }

    if (needsRender) {
      applyPowerToScene();
      renderer.render(scene, camera);
      needsRender = false;
    }

    // Keep animating gently while pointer settles
    if (Math.abs(targetPx - curPx) > 0.0008 || Math.abs(targetPy - curPy) > 0.0008) {
      schedule();
    }
  };

  const schedule = () => {
    if (disposed || !isActive || rafId) return;
    rafId = requestAnimationFrame(renderLoop);
  };

  resize();
  applyPowerToScene();
  renderer.render(scene, camera);

  // Pre-compile shaders synchronously before signaling loader ready so frame 0 never stutters
  try {
    renderer.compile(scene, camera);
  } catch {
    // Ignore compile errors on older WebGL contexts
  }

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
    resize();
    schedule();
  }) : null;
  ro?.observe(container);

  if (typeof onReady === 'function') {
    onReady();
  }

  return {
    setPowerState(next = {}) {
      if (Array.isArray(next.slotLevels)) {
        for (let i = 0; i < SLOT_COUNT; i += 1) {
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
    setScrollExit(t) {
      const val = clamp(t, 0, 1);
      if (Math.abs(val - scrollExitT) > 0.001) {
        scrollExitT = val;
        needsRender = true;
        schedule();
      }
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
