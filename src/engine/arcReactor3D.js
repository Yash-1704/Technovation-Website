import * as THREE from 'three';
import { isLowEndDevice, clamp, easeOutCubic, easeInOutCubic, smoothstep } from '../utils/device';

const COIL_COUNT = 10;
const HEATSINK_FINS = 28;
const COLOR_OFF = new THREE.Color(0x0b0e16);
const COLOR_BLUE = new THREE.Color(0x3b82f6);
const COLOR_BLUE_GLASS = new THREE.Color(0x6da4ff);
const COLOR_ORANGE = new THREE.Color(0xe8602e);
const COLOR_ORANGE_HOT = new THREE.Color(0xffae5e);
const COLOR_WHITE_HOT = new THREE.Color(0xfff5e6);

/** Procedural brushed dark titanium/gunmetal roughness & bump texture. */
function createBrushedMetalMap() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#525660';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 1) {
    const v = 64 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
    ctx.fillRect(0, y, size, 1);
  }
  for (let i = 0; i < 360; i += 1) {
    const y = Math.random() * size;
    const x = Math.random() * size;
    const w = 16 + Math.random() * 88;
    const a = 0.05 + Math.random() * 0.13;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(x, y, w, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/** Fine vertical wound-wire copper texture matching the Mark I spool blocks! */
function createCopperWireMaps() {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  const wires = 26;
  const wireW = size / wires;
  for (let i = 0; i < wires; i += 1) {
    const x = i * wireW;
    const cg = cCtx.createLinearGradient(x, 0, x + wireW, 0);
    cg.addColorStop(0.0, '#46150b');
    cg.addColorStop(0.28, '#9d381e');
    cg.addColorStop(0.5, '#c95632');
    cg.addColorStop(0.75, '#8f3018');
    cg.addColorStop(1.0, '#360f08');
    cCtx.fillStyle = cg;
    cCtx.fillRect(x, 0, wireW + 0.5, size);

    const bg = bCtx.createLinearGradient(x, 0, x + wireW, 0);
    bg.addColorStop(0.0, '#101010');
    bg.addColorStop(0.5, '#f0f0f0');
    bg.addColorStop(1.0, '#101010');
    bCtx.fillStyle = bg;
    bCtx.fillRect(x, 0, wireW + 0.5, size);
  }

  // Subtle vertical sheen gradient for realism
  const sheen = cCtx.createLinearGradient(0, 0, 0, size);
  sheen.addColorStop(0.0, 'rgba(255,215,180,0.16)');
  sheen.addColorStop(0.5, 'rgba(0,0,0,0)');
  sheen.addColorStop(1.0, 'rgba(0,0,0,0.28)');
  cCtx.fillStyle = sheen;
  cCtx.fillRect(0, 0, size, size);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  return { map, bumpMap };
}

/** Dark carbon weave texture for cyberpunk robotic palm armor plates. */
function createCarbonMap() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0d0f15';
  ctx.fillRect(0, 0, size, size);
  const step = 16;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const even = ((x + y) / step) % 2 === 0;
      const g = ctx.createLinearGradient(x, y, x + step, y + step);
      if (even) {
        g.addColorStop(0, '#13161e');
        g.addColorStop(0.5, '#252a36');
        g.addColorStop(1, '#0b0d12');
      } else {
        g.addColorStop(0, '#0b0d12');
        g.addColorStop(0.5, '#1d212c');
        g.addColorStop(1, '#11141c');
      }
      ctx.fillStyle = g;
      ctx.fillRect(x, y, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createGlowSpriteTexture(inner, mid, outer) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.28, mid);
  g.addColorStop(0.62, outer);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural obsidian studio environment (80% orange / 20% cobalt blue reflections). */
function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x05060a);

  const panelGeo = new THREE.PlaneGeometry(1, 1);

  const topStrip = new THREE.Mesh(
    panelGeo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.5, 2.4), side: THREE.DoubleSide })
  );
  topStrip.position.set(0, 6.2, 2.2);
  topStrip.rotation.x = Math.PI * 0.48;
  topStrip.scale.set(10, 1.6, 1);
  envScene.add(topStrip);

  // Dominant warm orange key bounce (80%)
  const orangeKey = new THREE.Mesh(
    panelGeo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.2, 0.45), side: THREE.DoubleSide })
  );
  orangeKey.position.set(6.5, 2.0, 4.0);
  orangeKey.lookAt(0, 0, 0);
  orangeKey.scale.set(5.5, 4.5, 1);
  envScene.add(orangeKey);

  // Cool cobalt-blue rear-left rim softbox (20%)
  const blueRim = new THREE.Mesh(
    panelGeo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 1.35, 2.8), side: THREE.DoubleSide })
  );
  blueRim.position.set(-6.5, 2.8, -2.5);
  blueRim.lookAt(0, 0, 0);
  blueRim.scale.set(4.5, 4.5, 1);
  envScene.add(blueRim);

  const target = pmrem.fromScene(envScene, 0.035);
  panelGeo.dispose();
  topStrip.material.dispose();
  orangeKey.material.dispose();
  blueRim.material.dispose();
  pmrem.dispose();
  return target;
}

/** Build the sweeping Mark I external chassis cage rib profile (exact photo silhouette). */
function createCageRibGeo() {
  const s = new THREE.Shape();
  // Cross-section in XY (X = radial distance from Y axis, Y = vertical)
  s.moveTo(1.06, 0.34);
  s.lineTo(1.13, 0.24);
  s.lineTo(1.11, -0.06);
  s.lineTo(0.95, -0.26);
  s.lineTo(0.95, -0.66);
  s.lineTo(0.68, -0.92);
  s.lineTo(0.64, -1.16);
  s.lineTo(0.46, -1.24);
  s.lineTo(0.38, -1.14);
  s.lineTo(0.54, -1.04);
  s.lineTo(0.56, -0.84);
  s.lineTo(0.83, -0.58);
  s.lineTo(0.83, -0.20);
  s.lineTo(0.99, 0.00);
  s.lineTo(1.00, 0.24);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.055);
  return geo;
}

/**
 * Builds an articulated dark cyberpunk robotic hand / palm cradle in Three.js.
 * Palm faces UP (+Y) waiting for the Mark I Arc Reactor to descend into its circular magnetic socket.
 */
function buildCyberpunkHand(mats) {
  const handGroup = new THREE.Group();

  // Broad, chunky armored cyberpunk palm base (~26% wider so the Mark I reactor fully integrates!)
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-1.14, -1.08);
  palmShape.lineTo(1.14, -1.08);
  palmShape.quadraticCurveTo(1.56, -0.78, 1.66, 0.14);
  palmShape.quadraticCurveTo(1.70, 0.84, 1.32, 1.12);
  palmShape.lineTo(-1.32, 1.12);
  palmShape.quadraticCurveTo(-1.70, 0.84, -1.66, 0.14);
  palmShape.quadraticCurveTo(-1.56, -0.78, -1.14, -1.08);

  const palmGeo = new THREE.ExtrudeGeometry(palmShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.085,
    bevelSize: 0.085,
    bevelSegments: 3,
    curveSegments: 18,
  });
  palmGeo.rotateX(Math.PI / 2);
  palmGeo.translate(0, 0.22, 0);
  const palmBase = new THREE.Mesh(palmGeo, mats.carbonArmor);
  handGroup.add(palmBase);

  // Side armored flank shoulder plates wrapping the integrated core socket
  const flankGeo = new THREE.BoxGeometry(0.28, 0.34, 1.34);
  [-1.44, 1.44].forEach((x) => {
    const flank = new THREE.Mesh(flankGeo, mats.gunmetal);
    flank.position.set(x, 0.12, 0.04);
    handGroup.add(flank);
  });

  // Heavy recessed armored socket bezel flange encapsulating the Mark I middle drum
  const socketRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.06, 0.14, 16, 48),
    mats.darkGunmetal
  );
  socketRing.rotation.x = Math.PI / 2;
  socketRing.position.y = 0.28;
  handGroup.add(socketRing);

  const socketInnerTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.036, 12, 48),
    mats.chrome
  );
  socketInnerTrim.rotation.x = Math.PI / 2;
  socketInnerTrim.position.y = 0.35;
  handGroup.add(socketInnerTrim);

  const socketWell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.94, 0.80, 0.26, 40),
    mats.darkMatte
  );
  socketWell.position.y = 0.14;
  handGroup.add(socketWell);

  // Armored under-palm turbine housing cradle concealing the sunken Mark I heatsink cleanly
  const underHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.08, 0.78, 0.68, 28),
    mats.darkGunmetal
  );
  underHousing.position.y = -0.32;
  handGroup.add(underHousing);

  const underCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.64, 0.18, 24),
    mats.darkMatte
  );
  underCap.position.y = -0.68;
  handGroup.add(underCap);

  // Glowing circular palm magnetic lock ring (blue standby -> blazing orange lock!)
  const palmLedRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.01, 0.032, 12, 48),
    mats.palmLedMat
  );
  palmLedRing.rotation.x = Math.PI / 2;
  palmLedRing.position.y = 0.36;
  handGroup.add(palmLedRing);

  // 4 Articulated Hydraulic Locking Clamps that swing inward & grip the integrated reactor drum!
  const clampPivots = [];
  const clampArmGeo = new THREE.BoxGeometry(0.20, 0.44, 0.10);
  const clampPadGeo = new THREE.BoxGeometry(0.25, 0.12, 0.16);
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const base = new THREE.Group();
    base.position.set(Math.cos(a) * 1.15, 0.28, Math.sin(a) * 1.15);
    base.rotation.y = -a + Math.PI / 2;
    handGroup.add(base);

    const hinge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.26, 12),
      mats.chrome
    );
    hinge.rotation.z = Math.PI / 2;
    base.add(hinge);

    const piv = new THREE.Group();
    const arm = new THREE.Mesh(clampArmGeo, mats.gunmetal);
    arm.position.set(0, 0.22, 0);
    const pad = new THREE.Mesh(clampPadGeo, mats.darkGunmetal);
    pad.position.set(0, 0.42, -0.04);
    const tipLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.028, 0.042),
      mats.palmLedMat
    );
    tipLed.position.set(0, 0.42, -0.11);
    piv.add(arm, pad, tipLed);
    base.add(piv);
    clampPivots.push(piv);
  }

  // Heavy Armored Wrist Cuff & Twin Chrome Hydraulic Pistons sloping back-down
  const wristGroup = new THREE.Group();
  wristGroup.position.set(0, -0.06, 1.48);
  wristGroup.rotation.x = 0.26;
  handGroup.add(wristGroup);

  const cuffGeo = new THREE.BoxGeometry(1.94, 0.46, 1.24);
  const cuff = new THREE.Mesh(cuffGeo, mats.carbonArmor);
  wristGroup.add(cuff);

  const cuffPlate = new THREE.Mesh(
    new THREE.BoxGeometry(1.60, 0.13, 1.02),
    mats.gunmetal
  );
  cuffPlate.position.set(0, 0.26, 0.05);
  wristGroup.add(cuffPlate);

  // Twin exposed chrome hydraulic pistons flanking the wider wrist
  const pistonGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.94, 12);
  pistonGeo.rotateX(Math.PI / 2);
  [-0.78, 0.78].forEach((x) => {
    const p = new THREE.Mesh(pistonGeo, mats.chrome);
    p.position.set(x, 0.22, -0.34);
    wristGroup.add(p);

    const vein = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.028, 0.86),
      mats.palmLedMat
    );
    vein.position.set(x * 0.44, 0.335, 0.02);
    wristGroup.add(vein);
  });

  // 5 Chunky Articulated Robotic Fingers scaled for the wider gauntlet palm
  const fingerDefs = [
    { name: 'thumb', pos: [-1.52, 0.18, 0.28], yaw: 1.12, basePitch: 0.64, segs: [0.72, 0.56, 0.42], w: 0.29 },
    { name: 'index', pos: [-1.08, 0.18, -1.06], yaw: 0.22, basePitch: 0.70, segs: [0.80, 0.64, 0.46], w: 0.26 },
    { name: 'middle', pos: [-0.32, 0.20, -1.16], yaw: 0.05, basePitch: 0.66, segs: [0.88, 0.68, 0.48], w: 0.27 },
    { name: 'ring', pos: [0.44, 0.18, -1.12], yaw: -0.10, basePitch: 0.70, segs: [0.82, 0.64, 0.44], w: 0.26 },
    { name: 'pinky', pos: [1.14, 0.16, -0.94], yaw: -0.32, basePitch: 0.74, segs: [0.66, 0.50, 0.36], w: 0.22 },
  ];

  const fingerPivots = [];
  const jointGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.25, 14);
  jointGeo.rotateZ(Math.PI / 2);

  fingerDefs.forEach((def) => {
    const baseRoot = new THREE.Group();
    baseRoot.position.set(def.pos[0], def.pos[1], def.pos[2]);
    baseRoot.rotation.y = def.yaw;
    handGroup.add(baseRoot);

    const knuckle = new THREE.Mesh(jointGeo, mats.chrome);
    knuckle.scale.set(def.w / 0.21, 0.9, 0.9);
    baseRoot.add(knuckle);

    const segPivots = [];
    let parent = baseRoot;
    def.segs.forEach((len, sIdx) => {
      const piv = new THREE.Group();
      if (sIdx > 0) {
        piv.position.set(0, 0, -def.segs[sIdx - 1]);
        const j = new THREE.Mesh(jointGeo, mats.chrome);
        j.scale.set((def.w / 0.21) * (1 - sIdx * 0.12), 0.78 - sIdx * 0.12, 0.78 - sIdx * 0.12);
        piv.add(j);
      }
      const wScale = def.w * (1 - sIdx * 0.11);
      const hScale = 0.19 - sIdx * 0.025;
      const armor = new THREE.Mesh(
        new THREE.BoxGeometry(wScale, hScale, len * 0.92),
        sIdx === 2 ? mats.gunmetal : mats.carbonArmor
      );
      armor.position.set(0, 0.02, -len * 0.5);
      piv.add(armor);

      // Tiny inner LED strip along the proximal/middle fingertip pads
      if (sIdx < 2) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(wScale * 0.24, 0.018, len * 0.56),
          mats.palmLedMat
        );
        strip.position.set(0, hScale * 0.52 + 0.015, -len * 0.5);
        piv.add(strip);
      }

      parent.add(piv);
      segPivots.push(piv);
      parent = piv;
    });

    fingerPivots.push({ segPivots, basePitch: def.basePitch });
  });

  // Wider back knuckle guard plate matching expanded gauntlet width
  const knuckleGuard = new THREE.Mesh(
    new THREE.BoxGeometry(2.68, 0.19, 0.26),
    mats.gunmetal
  );
  knuckleGuard.position.set(0, 0.24, -0.94);
  handGroup.add(knuckleGuard);

  return { handGroup, fingerPivots, clampPivots };
}

/**
 * Builds the exact Iron Man Mark I Arc Reactor matching the user's reference photo:
 * - Translucent blue glowing glass torus ring
 * - 10 wound rust-copper wire coil blocks framed by brushed steel U-clamps
 * - Recessed inner perforated top ring + 3 radial bridge struts with raised hex bolts
 * - Dark anodized cylindrical drum + 10 sweeping vertical cage ribs
 * - Lower ribbed heatsink core (28 vertical machined fins)
 */
function buildMark1Reactor(mats) {
  const reactor = new THREE.Group();

  // 1) Translucent Glowing Glass Ring (20% cobalt blue signature from reference photo!)
  const glassTorusGeo = new THREE.TorusGeometry(0.95, 0.135, 22, 64);
  glassTorusGeo.rotateX(Math.PI / 2);
  const glassCore = new THREE.Mesh(glassTorusGeo, mats.blueGlassMat);
  glassCore.position.y = 0.44;
  reactor.add(glassCore);

  // Outer clear protective quartz sleeve cylinder
  const sleeveGeo = new THREE.CylinderGeometry(1.11, 1.11, 0.30, 56, 1, true);
  const outerSleeve = new THREE.Mesh(sleeveGeo, mats.quartzGlass);
  outerSleeve.position.y = 0.44;
  reactor.add(outerSleeve);

  // Top & bottom thin brushed steel retaining rims framing the glass ring
  [0.59, 0.29].forEach((y) => {
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(1.06, 0.022, 10, 64),
      mats.chrome
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = y;
    reactor.add(rim);
  });

  // 2) 10 Wound Copper-Wire Coil Spools + Chrome U-Frame Clamps
  const coilGlowMats = [];
  const coilSpoolGeo = new THREE.BoxGeometry(0.28, 0.30, 0.24);
  const clampBarGeo = new THREE.BoxGeometry(0.026, 0.33, 0.27);
  const clampTopGeo = new THREE.BoxGeometry(0.32, 0.024, 0.26);
  const coilEmissiveGeo = new THREE.BoxGeometry(0.22, 0.06, 0.05);

  for (let i = 0; i < COIL_COUNT; i += 1) {
    const a = (i * Math.PI * 2) / COIL_COUNT;
    const grp = new THREE.Group();
    grp.rotation.y = a;

    // Thick copper-wire spool block straddling the glowing glass ring
    const spool = new THREE.Mesh(coilSpoolGeo, mats.copperWire);
    spool.position.set(0, 0.44, 0.99);
    grp.add(spool);

    // Chrome side U-frame bars clearly framing each red-copper block in the photo
    [-0.145, 0.145].forEach((dx) => {
      const bar = new THREE.Mesh(clampBarGeo, mats.chrome);
      bar.position.set(dx, 0.44, 0.99);
      grp.add(bar);
    });
    const topCap = new THREE.Mesh(clampTopGeo, mats.chrome);
    topCap.position.set(0, 0.60, 0.99);
    grp.add(topCap);

    // Inner glowing plasma seam under each coil (lights up sequentially 0 -> 9!)
    const gMat = new THREE.MeshStandardMaterial({
      color: 0x10131a,
      emissive: COLOR_BLUE.clone(),
      emissiveIntensity: 0.08,
      roughness: 0.2,
    });
    coilGlowMats.push(gMat);
    const glow = new THREE.Mesh(coilEmissiveGeo, gMat);
    glow.position.set(0, 0.32, 0.87);
    grp.add(glow);

    reactor.add(grp);
  }

  // 3) Inner Top Perforated Ring + 3 Bolted Radial Y-Bridge Struts + Central Glowing Core
  const innerGearGroup = new THREE.Group();
  innerGearGroup.position.y = 0.44;
  reactor.add(innerGearGroup);

  const innerBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.068, 12, 48),
    mats.darkGunmetal
  );
  innerBezel.rotation.x = Math.PI / 2;
  innerGearGroup.add(innerBezel);

  // Subtle slotted ticks around inner ring
  const slotGeo = new THREE.BoxGeometry(0.036, 0.06, 0.09);
  for (let i = 0; i < 24; i += 1) {
    const a = (i * Math.PI * 2) / 24;
    const tick = new THREE.Mesh(slotGeo, mats.darkMatte);
    tick.position.set(Math.cos(a) * 0.66, 0.04, Math.sin(a) * 0.66);
    tick.rotation.y = -a + Math.PI / 2;
    innerGearGroup.add(tick);
  }

  // 3 thick dark-metal radial bridge arms with chrome dome bolts (exact photo match!)
  const armGeo = new THREE.BoxGeometry(0.14, 0.08, 0.56);
  const boltGeo = new THREE.CylinderGeometry(0.052, 0.056, 0.075, 12);
  for (let i = 0; i < 3; i += 1) {
    const a = (i * Math.PI * 2) / 3 + 0.35;
    const grp = new THREE.Group();
    grp.rotation.y = a;

    const arm = new THREE.Mesh(armGeo, mats.darkGunmetal);
    arm.position.set(0, 0.09, 0.48);
    grp.add(arm);

    const bolt = new THREE.Mesh(boltGeo, mats.chrome);
    bolt.position.set(0, 0.14, 0.68);
    grp.add(bolt);

    reactor.add(grp);
    grp.position.y = 0.44;
  }

  // Recessed central glowing well & core ring
  const centerFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 0.12, 36),
    mats.darkMatte
  );
  centerFloor.position.y = 0.28;
  reactor.add(centerFloor);

  const coreWellRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.27, 0.042, 14, 36),
    mats.coreGlowMat
  );
  coreWellRing.rotation.x = Math.PI / 2;
  coreWellRing.position.y = 0.44;
  reactor.add(coreWellRing);

  const coreCenterDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.23, 0.06, 28),
    mats.coreCenterMat
  );
  coreCenterDisc.position.y = 0.43;
  reactor.add(coreCenterDisc);

  // Inner copper accent collar visible deep inside the core
  const innerCopperRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.025, 10, 36),
    mats.copperWire
  );
  innerCopperRing.rotation.x = Math.PI / 2;
  innerCopperRing.position.y = 0.38;
  reactor.add(innerCopperRing);

  // 4) Heavy Dark-Steel Middle Cylindrical Drum & Collar Flange
  const upperFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(1.13, 1.00, 0.14, 48),
    mats.darkGunmetal
  );
  upperFlange.position.y = 0.22;
  reactor.add(upperFlange);

  const midDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.86, 0.56, 48),
    mats.gunmetal
  );
  midDrum.position.y = -0.14;
  reactor.add(midDrum);

  const drumStep = new THREE.Mesh(
    new THREE.CylinderGeometry(0.90, 0.62, 0.18, 40),
    mats.darkMatte
  );
  drumStep.position.y = -0.50;
  reactor.add(drumStep);

  // 5) 10 Sweeping External Steel Chassis Cage Ribs (the signature Mark I profile!)
  const ribGeo = createCageRibGeo();
  for (let i = 0; i < COIL_COUNT; i += 1) {
    const a = (i * Math.PI * 2) / COIL_COUNT;
    const rib = new THREE.Mesh(ribGeo, mats.darkGunmetal);
    rib.rotation.y = a;
    reactor.add(rib);
  }

  // 6) Lower Ribbed Cylindrical Heatsink Core (28 vertical machined fins!)
  const lowerCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.50, 0.44, 0.66, 36),
    mats.darkMatte
  );
  lowerCore.position.y = -0.84;
  reactor.add(lowerCore);

  const finGeo = new THREE.BoxGeometry(0.025, 0.54, 0.12);
  for (let i = 0; i < HEATSINK_FINS; i += 1) {
    const a = (i * Math.PI * 2) / HEATSINK_FINS;
    const fin = new THREE.Mesh(finGeo, mats.gunmetal);
    fin.position.set(Math.cos(a) * 0.51, -0.84, Math.sin(a) * 0.51);
    fin.rotation.y = -a + Math.PI / 2;
    reactor.add(fin);
  }

  // Subtle glowing bottom thruster / energy plug facing into the palm magnetic socket
  const bottomGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.22, 0.08, 24),
    mats.coreGlowMat
  );
  bottomGlow.position.y = -1.16;
  reactor.add(bottomGlow);

  return { reactor, innerGearGroup, coilGlowMats, glassCore };
}

/**
 * Scroll-driven 3D Hero Engine:
 * 1) Dark cyberpunk robotic palm rises up
 * 2) Exact Mark I Arc Reactor descends & locks into the center of the palm
 * 3) Blue glass ring pre-charges -> 10 copper coils ignite blazing orange -> seismic beam unveils Technovation
 */
export function initArcReactor3D(container, { onAnchors, onReady } = {}) {
  if (!container || typeof window === 'undefined') return null;
  const lowEnd = isLowEndDevice();
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  renderer.toneMappingExposure = 1.26;
  renderer.domElement.className = 'rh-canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const envTarget = buildStudioEnvironment(renderer);
  scene.environment = envTarget.texture;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 45);
  camera.position.set(0, 1.35, 7.2);
  camera.lookAt(0, -0.1, 0);

  // Subtle ambient + dramatic rim lights so dark cyberpunk armor & knuckles read sharply!
  scene.add(new THREE.AmbientLight(0x161b28, 0.52));

  const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.05);
  keyLight.position.set(4.5, 6.2, 4.8);
  scene.add(keyLight);

  const blueRimLight = new THREE.DirectionalLight(0x60a5fa, 2.75);
  blueRimLight.position.set(-5.8, 3.2, -1.8);
  scene.add(blueRimLight);

  const orangeRimLight = new THREE.DirectionalLight(0xff8438, 1.55);
  orangeRimLight.position.set(4.6, -2.0, 3.2);
  scene.add(orangeRimLight);

  // Real dynamic reactor point lights illuminating BOTH the copper coils and robotic fingers!
  const coreLight = new THREE.PointLight(0x60a5fa, 0.25, 9.5, 1.5);
  coreLight.position.set(0, 0.9, 0.4);
  scene.add(coreLight);

  const palmGlowLight = new THREE.PointLight(0x3b82f6, 0.18, 6.5, 1.7);
  palmGlowLight.position.set(0, -0.7, 0.2);
  scene.add(palmGlowLight);

  // Procedural PBR Textures
  const brushedMap = createBrushedMetalMap();
  const copperMaps = createCopperWireMaps();
  const carbonMap = createCarbonMap();
  const orangeGlowTex = createGlowSpriteTexture('rgba(255,248,236,1)', 'rgba(255,154,69,0.58)', 'rgba(232,96,46,0.16)');
  const blueGlowTex = createGlowSpriteTexture('rgba(190,224,255,0.95)', 'rgba(72,138,255,0.48)', 'rgba(37,99,235,0.10)');

  // Shared High-Detail PBR Materials
  const mats = {
    carbonArmor: new THREE.MeshPhysicalMaterial({
      color: 0x161922,
      map: carbonMap,
      metalness: 0.72,
      roughness: 0.42,
      bumpMap: brushedMap,
      bumpScale: 0.008,
      clearcoat: 0.24,
      clearcoatRoughness: 0.36,
    }),
    darkGunmetal: new THREE.MeshPhysicalMaterial({
      color: 0x22262f,
      metalness: 0.88,
      roughness: 0.36,
      roughnessMap: brushedMap,
      bumpMap: brushedMap,
      bumpScale: 0.012,
      clearcoat: 0.25,
    }),
    gunmetal: new THREE.MeshPhysicalMaterial({
      color: 0x353b46,
      metalness: 0.9,
      roughness: 0.3,
      roughnessMap: brushedMap,
      bumpMap: brushedMap,
      bumpScale: 0.012,
      clearcoat: 0.32,
    }),
    darkMatte: new THREE.MeshStandardMaterial({
      color: 0x12141a,
      metalness: 0.7,
      roughness: 0.56,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xc8d0de,
      metalness: 0.97,
      roughness: 0.16,
    }),
    copperWire: new THREE.MeshStandardMaterial({
      color: 0xd4623a,
      map: copperMaps.map,
      bumpMap: copperMaps.bumpMap,
      bumpScale: 0.032,
      metalness: 0.82,
      roughness: 0.34,
    }),
    blueGlassMat: new THREE.MeshPhysicalMaterial({
      color: 0x3b82f6,
      emissive: COLOR_BLUE_GLASS.clone(),
      emissiveIntensity: 0.28,
      metalness: 0.14,
      roughness: 0.12,
      transparent: true,
      opacity: 0.90,
      clearcoat: 1.0,
    }),
    quartzGlass: new THREE.MeshPhysicalMaterial({
      color: 0xe6f0ff,
      metalness: 0.05,
      roughness: 0.05,
      transparent: true,
      opacity: 0.22,
      clearcoat: 1.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    coreGlowMat: new THREE.MeshStandardMaterial({
      color: 0x141a26,
      emissive: COLOR_BLUE_GLASS.clone(),
      emissiveIntensity: 0.18,
      roughness: 0.14,
    }),
    coreCenterMat: new THREE.MeshBasicMaterial({
      color: COLOR_BLUE_GLASS.clone(),
      transparent: true,
      opacity: 0.45,
    }),
    palmLedMat: new THREE.MeshStandardMaterial({
      color: 0x0b0f18,
      emissive: COLOR_BLUE.clone(),
      emissiveIntensity: 0.16,
      roughness: 0.22,
    }),
  };

  // Master Stage Group (slides left on hero reveal + tilts softly with pointer!)
  const stageGroup = new THREE.Group();
  scene.add(stageGroup);

  const { handGroup, fingerPivots, clampPivots } = buildCyberpunkHand(mats);
  stageGroup.add(handGroup);

  const { reactor, innerGearGroup, coilGlowMats } = buildMark1Reactor(mats);
  stageGroup.add(reactor);

  // Additive Glow Sprites hovering right at the Mark I reactor core & glass ring
  const blueAuraMat = new THREE.SpriteMaterial({
    map: blueGlowTex,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const blueAura = new THREE.Sprite(blueAuraMat);
  blueAura.position.set(0, 0.48, 0);
  blueAura.scale.set(2.8, 2.8, 1);
  reactor.add(blueAura);

  const orangeAuraMat = new THREE.SpriteMaterial({
    map: orangeGlowTex,
    transparent: true,
    opacity: 0.02,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const orangeAura = new THREE.Sprite(orangeAuraMat);
  orangeAura.position.set(0, 0.56, 0);
  orangeAura.scale.set(2.6, 2.6, 1);
  reactor.add(orangeAura);

  // Orbiting subtle micro-sparks (80% orange / 20% blue)
  const moteCount = lowEnd ? 22 : 48;
  const motePos = new Float32Array(moteCount * 3);
  const moteCol = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i += 1) {
    const r = 1.45 + Math.random() * 1.9;
    const a = Math.random() * Math.PI * 2;
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = (Math.random() - 0.35) * 2.1;
    motePos[i * 3 + 2] = Math.sin(a) * r;
    const c = i % 5 === 0 ? COLOR_BLUE_GLASS : COLOR_ORANGE_HOT;
    moteCol[i * 3] = c.r;
    moteCol[i * 3 + 1] = c.g;
    moteCol[i * 3 + 2] = c.b;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('color', new THREE.BufferAttribute(moteCol, 3));
  const moteMat = new THREE.PointsMaterial({
    size: 0.044,
    vertexColors: true,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  stageGroup.add(motes);

  // Pre-allocated anchor projection vectors (zero GC per frame)
  // After rotateZ(-85deg), reactor local +Y points RIGHT (+X), local -X points UP (+Y), local +X points DOWN (-Y)!
  const vCenter = new THREE.Vector3();
  const vTop = new THREE.Vector3();
  const vBot = new THREE.Vector3();
  const locCenter = new THREE.Vector3(0, 0.56, 0);
  const locTopDesk = new THREE.Vector3(-1.02, 0.56, 0);
  const locBotDesk = new THREE.Vector3(1.02, 0.56, 0);
  const locTopMob = new THREE.Vector3(-0.96, 0.56, 0);
  const locBotMob = new THREE.Vector3(0.96, 0.56, 0);
  const tmpColor = new THREE.Color();

  let width = Math.max(1, container.clientWidth || window.innerWidth);
  let height = Math.max(1, container.clientHeight || window.innerHeight);

  function resize() {
    width = Math.max(1, container.clientWidth || window.innerWidth);
    height = Math.max(1, container.clientHeight || window.innerHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = width <= 640 ? 9.2 : (width <= 900 ? 8.2 : 7.0);
    camera.position.y = width <= 900 ? 1.55 : 1.38;
    camera.lookAt(0, -0.05, 0);
    camera.updateProjectionMatrix();
  }
  resize();

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);
  window.addEventListener('resize', resize, { passive: true });

  let state = { p: 0, pointerX: 0, pointerY: 0, active: true };
  let smoothPX = 0;
  let smoothPY = 0;
  let spinAngle = 0;
  let lastTime = performance.now();
  let disposed = false;
  let rafId = 0;

  function projectToScreen(localPt, outVec) {
    outVec.copy(localPt);
    reactor.localToWorld(outVec);
    outVec.project(camera);
    return {
      x: (outVec.x * 0.5 + 0.5) * width,
      y: (-outVec.y * 0.5 + 0.5) * height,
    };
  }

  function renderOnce(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
    lastTime = now;
    const t = now * 0.001;
    const p = state.p;
    const isMobile = width <= 900;

    smoothPX += (state.pointerX - smoothPX) * 0.08;
    smoothPY += (state.pointerY - smoothPY) * 0.08;

    // -------------------------------------------------------------
    // STRICT SEQUENTIAL BEATS (ZERO early Technovation leak!):
    //   0.00 - 0.14 : Cyberpunk robotic palm rises from bottom
    //   0.12 - 0.28 : Mark I Arc Reactor descends & sinks DEEP into wider palm socket + clamps lock
    //   0.26 - 0.42 : Docked gauntlet glides LEFT & rotates RIGHT (-84deg Z!) BEFORE firing
    //   0.40 - 0.56 : AGGRESSIVE IGNITION BLAST (blue surge -> blinding white/orange flash + recoil + rays!)
    //   0.55 - 0.70 : Blast shockwave sweeps RIGHT & ONLY NOW unmasks Technovation!
    // -------------------------------------------------------------
    const handRiseT = easeOutCubic(clamp(p / 0.14, 0, 1));
    const dropT = easeInOutCubic(clamp((p - 0.12) / 0.16, 0, 1));
    const seatBounce = smoothstep(0.26, 0.30, p) * (1 - smoothstep(0.30, 0.36, p)) * 0.08;
    const fingerLockT = smoothstep(0.24, 0.33, p);
    const aimT = easeInOutCubic(clamp((p - 0.26) / 0.16, 0, 1));
    const bluePreT = smoothstep(0.30, 0.42, p) * (1 - smoothstep(0.45, 0.54, p) * 0.35);
    const coilChargeT = clamp((p - 0.32) / 0.14, 0, 1);
    const igniteT = smoothstep(0.41, 0.49, p);
    const flashUp = smoothstep(0.46, 0.505, p);
    const flashDown = 1 - smoothstep(0.505, 0.61, p);
    const flashPeak = flashUp * flashDown;
    const breath = reducedMotion ? 0 : Math.sin(t * 2.2) * 0.06;

    // Master gauntlet glide & REPULSOR AIM ROTATION! (Fully aimed left BEFORE blast fires!)
    const stageX = isMobile ? 0 : -2.42 * aimT;
    const stageY = isMobile ? 0.96 * aimT : -0.10 + 0.12 * aimT;
    const floatY = reducedMotion ? 0 : Math.sin(t * 1.15) * 0.045;
    const recoilX = isMobile ? 0 : -flashPeak * 0.38 * aimT;
    const recoilShakeY = reducedMotion ? 0 : Math.sin(t * 62) * flashPeak * 0.08;
    stageGroup.position.set(stageX + recoilX, stageY + floatY + recoilShakeY, 0);

    // YXZ order: Z-roll (-84deg) aims the Mark I reactor STRAIGHT RIGHT (+X), then Y-yaw (-0.54) turns
    // the glowing copper-coil aperture ~30deg toward the camera so the beam blasts RIGHT across Technovation!
    const aimYaw = isMobile ? 0 : -0.18 - aimT * 0.36;
    const aimPitch = isMobile ? 0.12 + aimT * 1.04 : 0.08 - aimT * 0.04;
    const aimRoll = isMobile ? 0 : -aimT * 1.46; // -83.6deg Z -> points RIGHT at Technovation!
    stageGroup.rotation.order = 'YXZ';
    stageGroup.rotation.z = aimRoll;
    stageGroup.rotation.y = aimYaw + smoothPX * 0.10;
    stageGroup.rotation.x = aimPitch + smoothPY * 0.07;

    const baseScale = isMobile ? 0.72 : (width < 1200 ? 0.80 : 0.94);
    stageGroup.scale.setScalar(baseScale * (1 - aimT * (isMobile ? 0.12 : 0.06) + flashPeak * 0.07));

    // Step 1: Robotic Hand rises up cleanly into view
    const handLocalY = -0.64 - (1 - handRiseT) * 1.25 - seatBounce;
    handGroup.position.set(0, handLocalY, 0);
    handGroup.rotation.x = 0.24 - handRiseT * 0.24;

    // 4 Hydraulic Locking Clamps open wide (+0.38) -> snap tightly INWARD (-0.26) gripping the reactor drum!
    for (let i = 0; i < clampPivots.length; i += 1) {
      clampPivots[i].rotation.x = 0.38 - fingerLockT * 0.64;
    }

    // Articulated finger cradle -> tight mechanical grip lock when reactor sinks in!
    for (let i = 0; i < fingerPivots.length; i += 1) {
      const f = fingerPivots[i];
      const idleWave = reducedMotion ? 0 : Math.sin(t * 1.2 + i * 0.45) * 0.02;
      const openTilt = (1 - handRiseT) * -0.22 + fingerLockT * 0.24 + idleWave;
      f.segPivots[0].rotation.x = f.basePitch + openTilt;
      f.segPivots[1].rotation.x = 0.60 + fingerLockT * 0.28;
      f.segPivots[2].rotation.x = 0.42 + fingerLockT * 0.22;
    }

    // Step 2: Mark I Arc Reactor descends & SINKS EVEN DEEPER into the wider palm socket!
    const seatedReactorY = handLocalY + 0.56;
    const reactorY = THREE.MathUtils.lerp(4.4, seatedReactorY, dropT);
    reactor.position.set(0, reactorY, 0);
    reactor.rotation.x = (1 - dropT) * 0.12;
    reactor.visible = p > 0.06;

    // Rotation: spins during descent & charge, decelerates cleanly to STATIONARY once ignited & aimed!
    const spinSpeed = (1 - smoothstep(0.42, 0.58, p)) * (0.48 + coilChargeT * 2.8);
    if (!reducedMotion) {
      spinAngle += dt * spinSpeed;
      innerGearGroup.rotation.y = spinAngle * 0.72;
      motes.rotation.y = t * 0.16 * (1 + flashPeak * 4.5);
    }

    // Step 3: Electric blue glass ring -> explosive molten orange plasma surge!
    mats.blueGlassMat.emissive.copy(COLOR_BLUE_GLASS).lerp(COLOR_ORANGE_HOT, igniteT * 0.22).lerp(COLOR_WHITE_HOT, flashPeak * 0.35);
    mats.blueGlassMat.emissiveIntensity = 0.34 + bluePreT * 2.2 + igniteT * (0.95 + breath) + flashPeak * 3.4;

    mats.palmLedMat.emissive.copy(COLOR_BLUE).lerp(COLOR_ORANGE_HOT, igniteT);
    mats.palmLedMat.emissiveIntensity = 0.16 + handRiseT * 0.5 + fingerLockT * 1.6 + igniteT * 1.6 + flashPeak * 3.0;

    for (let i = 0; i < coilGlowMats.length; i += 1) {
      const localCharge = clamp(coilChargeT * COIL_COUNT - i, 0, 1);
      const localIgnite = smoothstep(0.37 + i * 0.008, 0.44 + i * 0.008, p);
      tmpColor.copy(COLOR_OFF).lerp(COLOR_BLUE_GLASS, localCharge).lerp(COLOR_ORANGE_HOT, localIgnite);
      coilGlowMats[i].emissive.copy(tmpColor);
      coilGlowMats[i].emissiveIntensity =
        0.08 + localCharge * 1.3 + localIgnite * (2.1 + breath) + flashPeak * 4.8;
    }

    tmpColor.copy(COLOR_BLUE_GLASS).lerp(COLOR_ORANGE_HOT, igniteT).lerp(COLOR_WHITE_HOT, flashPeak * 0.85);
    mats.coreGlowMat.emissive.copy(tmpColor);
    mats.coreGlowMat.emissiveIntensity = 0.22 + bluePreT * 2.4 + igniteT * (3.2 + breath) + flashPeak * 7.5;
    mats.coreCenterMat.color.copy(tmpColor);
    mats.coreCenterMat.opacity = clamp(0.45 + bluePreT * 0.45 + igniteT * 0.55, 0, 1);

    // AGGRESSIVE glow halos & dynamic internal point lights!
    blueAuraMat.opacity = clamp(0.08 + bluePreT * 0.65 + igniteT * 0.14 + flashPeak * 0.45, 0, 1);
    blueAura.scale.setScalar(2.4 + bluePreT * 1.1 + flashPeak * 2.4);

    orangeAuraMat.opacity = clamp(0.04 + igniteT * (0.72 + breath * 0.4) + flashPeak * 0.85, 0, 1);
    orangeAura.scale.setScalar(2.3 + igniteT * 1.45 + flashPeak * 3.8);

    stageGroup.updateMatrixWorld(true);
    const coreWorld = vCenter.copy(locCenter);
    reactor.localToWorld(coreWorld);
    coreLight.color.copy(COLOR_BLUE_GLASS).lerp(COLOR_ORANGE_HOT, igniteT).lerp(COLOR_WHITE_HOT, flashPeak * 0.65);
    coreLight.position.set(coreWorld.x + 0.35 * aimT, coreWorld.y + 0.35 * (1 - aimT), coreWorld.z + 0.65);
    coreLight.intensity = 0.25 + bluePreT * 5.8 + igniteT * (12.0 + breath * 2.6) + flashPeak * 28.0;

    palmGlowLight.color.copy(COLOR_BLUE).lerp(COLOR_ORANGE, igniteT);
    palmGlowLight.position.set(stageX, stageY, 0.55);
    palmGlowLight.intensity = 0.25 + fingerLockT * 3.0 + igniteT * 6.0 + flashPeak * 12.0;

    moteMat.opacity = clamp(0.18 + bluePreT * 0.3 + igniteT * 0.52 + flashPeak * 0.45, 0, 1);

    renderer.render(scene, camera);

    if (typeof onAnchors === 'function') {
      const center = projectToScreen(locCenter, vCenter);
      const top = projectToScreen(isMobile ? locTopMob : locTopDesk, vTop);
      const bot = projectToScreen(isMobile ? locBotMob : locBotDesk, vBot);
      onAnchors({
        cx: center.x,
        cy: center.y,
        topX: top.x,
        topY: top.y,
        botX: bot.x,
        botY: bot.y,
        isMobile,
        width,
        height,
      });
    }
  }

  function loop(now) {
    if (disposed) return;
    if (state.active) renderOnce(now);
    rafId = requestAnimationFrame(loop);
  }

  renderOnce(performance.now());
  if (typeof onReady === 'function') onReady();
  rafId = requestAnimationFrame(loop);

  return {
    update(next) {
      state = { ...state, ...next };
    },
    setActive(flag) {
      state.active = Boolean(flag);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
      envTarget.dispose();
      brushedMap.dispose();
      copperMaps.map.dispose();
      copperMaps.bumpMap.dispose();
      carbonMap.dispose();
      orangeGlowTex.dispose();
      blueGlowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
