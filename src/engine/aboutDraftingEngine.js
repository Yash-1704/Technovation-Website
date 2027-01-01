/* ============================================================================
 * ABOUT KINOVA DRAFTING & LAPTOP QUEUE ENGINE (Zero-3D)
 * - Analytical 2D IK driving ONE sculpted brushed-titanium & matte-carbon
 *   Kinova-inspired robotic arm with CAD joint circles, center crosshairs,
 *   live degree readouts, cobalt LED rings, and articulated 2-jaw gripper
 *   etching ONLY the headline onto the screen frame.
 * - Micro-spark 2D canvas synced to the stylus nib while etching.
 * - Smooth frame-to-opened-laptop morph (tilted ~75 deg from left axis) +
 *   continuous floating 3D card queue flowing right -> laptop screen -> left!
 * ============================================================================ */

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smooth(e0, e1, x) {
  const t = clamp01((x - e0) / Math.max(0.0001, e1 - e0));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  const inv = 1 - clamp01(t);
  return 1 - inv * inv * inv;
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function deg(rad) {
  return (rad * 180) / Math.PI;
}

/** Analytical 2-bone 2D IK solver — reserves headroom so arm never locks straight like a stick. */
export function solveIK(bx, by, tx, ty, L1, L2, bendDir = 1) {
  const dx = tx - bx;
  const dy = ty - by;
  const maxR = Math.max(12, (L1 + L2) * 0.92);
  const minR = Math.max(10, Math.abs(L1 - L2) + 12);
  const dist = Math.min(maxR, Math.max(minR, Math.hypot(dx, dy)));
  const baseAng = Math.atan2(dy, dx);
  const cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -0.96, 0.96);
  const shoulder = baseAng + bendDir * Math.acos(cosA);
  const ex = bx + Math.cos(shoulder) * L1;
  const ey = by + Math.sin(shoulder) * L1;
  const elbow = Math.atan2(ty - ey, tx - ex);
  return { bx, by, ex, ey, tx, ty, shoulder, elbow };
}

export function getAboutPhaseMeta(p) {
  if (p < 0.27) return { code: '01', label: 'Writing Headline', slide: 0 };
  if (p < 0.40) return { code: '02', label: 'Opening Laptop Frame', slide: 0 };
  if (p < 0.86) return { code: '03', label: 'Who We Are', slide: 1 };
  return { code: '04', label: 'Opening Optical Bay', slide: 1 };
}

export function initAboutLaptopEngine(refs, callbacks = {}) {
  const {
    section,
    laptopStage,
    laptopLid,
    lidDeptTitle,
    laptopBase,
    opticTray,
    trayDisc,
    armSvg,
    armGroup,
    baseGroup,
    upperGroup,
    foreGroup,
    wristGroup,
    elbowJoint,
    upperLenEls,
    foreLenEls,
    nibGlow,
    sparkCanvas,
    headlineLines,
    moltenChars = [],
    sparkWord,
    queueCards,
    storyLayers = [],
    ghostRows,
  } = refs;

  if (!section || !laptopStage) return null;

  const isLowEnd =
    typeof navigator !== 'undefined' &&
    ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || window.innerWidth <= 768);

  const ctx = sparkCanvas ? sparkCanvas.getContext('2d') : null;
  const sparks = [];
  const sparkPool = [];
  const MAX_SPARKS = isLowEnd ? 36 : 84;
  let sparksCleared = true;

  let width = 1;
  let height = 1;
  let isMobile = false;
  let lastMeasW = -1;
  let lastMeasH = -1;

  const m = {
    head: [],
    baseX: 820,
    baseY: 790,
    L1: 310,
    L2: 290,
    wristLen: 92,
    lidH: 490,
    baseH: 270,
    baseW: 820,
    targetRightEdgeX: 439,
    targetBaseCenterY: 275,
    bayScale: 1.0,
  };

  let targetP = 0;
  let curP = 0;
  let prevP = 0;
  let deptReady = false;
  let trayLinT = 0;
  let discLinT = 0;
  let swapT = 0;
  let active = false;
  let tabHidden = typeof document !== 'undefined' ? Boolean(document.hidden) : false;
  let pointerNX = 0;
  let pointerNY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let lastNib = { x: 0, y: 0 };
  let lastMetaKey = '';
  let lastTime = performance.now();
  let rafId = 0;
  let measureRafId = 0;
  let disposed = false;

  // Zero-allocation dirty-check caches to skip unchanged style/CSS-var/SVG attribute writes
  const secCache = Object.create(null);
  const lidCache = Object.create(null);
  const lidTitleCache = Object.create(null);
  const baseCache = Object.create(null);
  const stageCache = Object.create(null);
  const trayCache = Object.create(null);
  const discCache = Object.create(null);
  const armCache = Object.create(null);
  const nibCache = Object.create(null);
  const sparkWordCache = Object.create(null);
  const ghostCaches = ghostRows.map(() => Object.create(null));
  const lineCaches = headlineLines.map(() => Object.create(null));
  const cardCaches = queueCards.map(() => Object.create(null));
  const storyCaches = storyLayers.map(() => Object.create(null));
  const armAttrCache = { base: '', upper: '', fore: '', elbow: '', wrist: '' };
  const classCache = { discPlaying: false, trayPlaying: false, sparkCooled: false, bayDocked: false };
  const rgbScratch = [0, 0, 0];
  const ikScratch = { bx: 0, by: 0, ex: 0, ey: 0, tx: 0, ty: 0, shoulder: 0, elbow: 0 };

  function setCssVar(el, cache, key, val) {
    if (!el || cache[key] === val) return;
    cache[key] = val;
    el.style.setProperty(key, val);
  }

  function setStyleProp(el, cache, key, val) {
    if (!el || cache[key] === val) return;
    cache[key] = val;
    el.style[key] = val;
  }

  function setAttrIfChanged(el, key, val) {
    if (!el || armAttrCache[key] === val) return;
    armAttrCache[key] = val;
    el.setAttribute('transform', val);
  }

  function solveIKInto(out, bx, by, tx, ty, L1, L2, bendDir = 1) {
    const dx = tx - bx;
    const dy = ty - by;
    const maxR = Math.max(12, (L1 + L2) * 0.92);
    const minR = Math.max(10, Math.abs(L1 - L2) + 12);
    const dist = Math.min(maxR, Math.max(minR, Math.hypot(dx, dy)));
    const baseAng = Math.atan2(dy, dx);
    const cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -0.96, 0.96);
    const shoulder = baseAng + bendDir * Math.acos(cosA);
    const ex = bx + Math.cos(shoulder) * L1;
    const ey = by + Math.sin(shoulder) * L1;
    const elbow = Math.atan2(ty - ey, tx - ex);
    out.bx = bx;
    out.by = by;
    out.ex = ex;
    out.ey = ey;
    out.tx = tx;
    out.ty = ty;
    out.shoulder = shoulder;
    out.elbow = elbow;
    return out;
  }

  // Group per-character molten spans by line index for crisp thermal cooling trails
  const lineBuckets = new Map();
  moltenChars.forEach((el) => {
    const lIdx = Number(el.dataset.line || '0');
    if (!lineBuckets.has(lIdx)) lineBuckets.set(lIdx, []);
    lineBuckets.get(lIdx).push(el);
  });
  const charMeta = moltenChars.map((el) => {
    const lIdx = Number(el.dataset.line || '0');
    const bucket = lineBuckets.get(lIdx) || [el];
    const idxInLine = bucket.indexOf(el);
    return {
      el,
      lineIdx: lIdx,
      isAccent: el.dataset.accent === '1',
      normPos: (idxInLine + 0.5) / Math.max(1, bucket.length),
      heat: 0,
      cx: NaN,
      cy: NaN,
      leftX: 0,
      rightX: 0,
      lastOp: '',
      lastColor: '',
      lastShadow: '',
    };
  });
  const lineCharMetaBuckets = new Map();
  charMeta.forEach((meta) => {
    if (!lineCharMetaBuckets.has(meta.lineIdx)) lineCharMetaBuckets.set(meta.lineIdx, []);
    lineCharMetaBuckets.get(meta.lineIdx).push(meta);
  });
  let maxActiveHeat = 0;
  let lastMoveTime = 0;

  function mixRgbInto(out, a0, a1, a2, b0, b1, b2, t) {
    const k = clamp01(t);
    out[0] = Math.round(a0 + (b0 - a0) * k);
    out[1] = Math.round(a1 + (b1 - a1) * k);
    out[2] = Math.round(a2 + (b2 - a2) * k);
    return out;
  }

  function applyMoltenStyle(meta) {
    const h = meta.heat;
    let color;
    let shadow;
    if (h <= 0.015) {
      color = '';
      shadow = '';
    } else if (h > 0.78) {
      // Incandescent white-gold core scorching directly behind the laser stylus
      const k = (h - 0.78) / 0.22;
      mixRgbInto(rgbScratch, 255, 68, 16, 255, 232, 168, k);
      color = `rgb(${rgbScratch[0]},${rgbScratch[1]},${rgbScratch[2]})`;
      shadow = `0 0 8px rgba(255, 198, 92, ${(0.78 + k * 0.22).toFixed(2)}), 0 0 18px rgba(255, 52, 10, 0.90), 0 0 36px rgba(215, 28, 0, 0.68)`;
    } else if (h > 0.42) {
      // Fiery molten crimson-orange cooling trail
      const k = (h - 0.42) / 0.36;
      mixRgbInto(rgbScratch, 224, 58, 12, 255, 38, 8, k);
      const a1 = (0.48 + k * 0.40).toFixed(2);
      const a2 = (0.24 + k * 0.32).toFixed(2);
      color = `rgb(${rgbScratch[0]},${rgbScratch[1]},${rgbScratch[2]})`;
      shadow = `0 0 12px rgba(255, 42, 8, ${a1}), 0 0 26px rgba(205, 24, 0, ${a2})`;
    } else {
      // Cooling ember fading cleanly into solid deep black (#141518)
      const k = h / 0.42;
      mixRgbInto(rgbScratch, 20, 21, 24, 216, 62, 16, k);
      color = `rgb(${rgbScratch[0]},${rgbScratch[1]},${rgbScratch[2]})`;
      shadow = `0 0 ${(k * 14).toFixed(1)}px rgba(255, 62, 16, ${(k * 0.56).toFixed(2)})`;
    }
    if (meta.lastColor !== color) {
      meta.lastColor = color;
      meta.el.style.color = color;
    }
    if (meta.lastShadow !== shadow) {
      meta.lastShadow = shadow;
      meta.el.style.textShadow = shadow;
    }
  }

  function measure() {
    const sRect = section.getBoundingClientRect();
    width = Math.max(1, sRect.width || window.innerWidth);
    height = Math.max(1, sRect.height || window.innerHeight);
    isMobile = width <= 768;

    // Temporarily reset ALL ancestor transforms (laptopStage, laptopLid AND queueCards[0])
    // while measuring exact flat heading lines so resize/fonts.ready at p > 0.39 NEVER poisons
    // cached character coordinates off the top of the screen!
    const prevTransform = laptopStage.style.transform;
    const prevLidTransform = laptopLid ? laptopLid.style.transform : '';
    const prevCard0 = queueCards[0] ? queueCards[0].style.transform : '';
    const prevP = section.style.getPropertyValue('--about-open-t');
    const prevSecTransform = section.style.transform;
    laptopStage.style.transform = 'none';
    if (laptopLid) laptopLid.style.transform = 'none';
    if (queueCards[0]) queueCards[0].style.transform = 'none';
    section.style.transform = 'none';
    section.style.setProperty('--about-open-t', '0');

    const freshSec = section.getBoundingClientRect();
    m.head = headlineLines
      .map((el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
          x: r.left - freshSec.left,
          y: r.top - freshSec.top,
          w: Math.max(1, r.width),
          h: Math.max(1, r.height),
        };
      })
      .filter(Boolean);

    // Cache exact flat (cx, cy) per-character coordinates so the robotic arm nib ALWAYS
    // tracks every single glyph accurately even if lines wrap on any viewport!
    charMeta.forEach((meta) => {
      const cr = meta.el.getBoundingClientRect();
      meta.cx = cr.left - freshSec.left + cr.width * 0.55;
      meta.cy = cr.top - freshSec.top + cr.height * 0.58;
      meta.leftX = cr.left - freshSec.left;
      meta.rightX = cr.right - freshSec.left;
    });

    laptopStage.style.transform = prevTransform;
    if (laptopLid) laptopLid.style.transform = prevLidTransform;
    if (queueCards[0]) queueCards[0].style.transform = prevCard0;
    section.style.transform = prevSecTransform;
    if (prevP) section.style.setProperty('--about-open-t', prevP);
    // Invalidate dirty-check keys for restored inline properties
    stageCache.transform = '';
    lidCache.transform = '';
    if (cardCaches[0]) cardCaches[0].transform = '';
    secCache['--about-open-t'] = '';
    lastMeasW = Math.round(width);
    lastMeasH = Math.round(height);

    if (laptopLid) m.lidH = Math.max(120, laptopLid.offsetHeight || 490);
    if (laptopBase) {
      m.baseH = Math.max(110, laptopBase.offsetHeight || 270);
      m.baseW = Math.max(200, laptopBase.offsetWidth || 820);
    }

    // Cache DepartmentsSection's real #deptDriveSlot coordinates once on resize (zero rAF layout thrash!)
    m.targetRightEdgeX = isMobile ? width * 0.44 : width * 0.305;
    m.targetBaseCenterY = isMobile ? height * 0.48 : height * 0.335;
    m.bayScale = isMobile ? 0.90 : 1.0;
    const driveSlot = !isMobile ? document.getElementById('deptDriveSlot') : null;
    const dSec = !isMobile ? document.getElementById('departmentsSection') : null;
    if (driveSlot && dSec) {
      const dr = driveSlot.getBoundingClientRect();
      const ds = dSec.getBoundingClientRect();
      if (dr.width > 120 && dr.height > 100) {
        m.targetRightEdgeX = (dr.left - ds.left) + dr.width * 0.435;
        m.targetBaseCenterY = (dr.top - ds.top) + dr.height * 0.5;
        m.bayScale = clamp(dr.height / Math.max(1, m.baseH), 0.78, 1.12);
      }
    }

    // Base pedestal positioned bottom-center-right with generous arm reach so elbow stays gracefully bent
    m.baseX = isMobile ? width * 0.64 : width * 0.58;
    m.baseY = isMobile ? height + 10 : height - 6;
    m.wristLen = isMobile ? 64 : 92;

    const diag = Math.hypot(width, height);
    m.L1 = isMobile ? clamp(width * 0.64, 230, 340) : clamp(diag * 0.285, 320, 480);
    m.L2 = isMobile ? clamp(width * 0.56, 205, 305) : clamp(diag * 0.245, 270, 410);

    if (armSvg) {
      armSvg.setAttribute('viewBox', `0 0 ${Math.round(width)} ${Math.round(height)}`);
    }

    // Apply exact lengths to sculpted cylindrical arm sleeves
    upperLenEls.forEach((el) => {
      if (!el) return;
      const role = el.dataset.role;
      if (role === 'body') el.setAttribute('width', String(m.L1));
      if (role === 'carbon') {
        el.setAttribute('x', String(m.L1 * 0.48));
        el.setAttribute('width', String(m.L1 * 0.44));
      }
      if (role === 'shine') el.setAttribute('width', String(m.L1 - 18));
      if (role === 'collar') el.setAttribute('x', String(m.L1 * 0.46));
      if (role === 'label') el.setAttribute('x', String(m.L1 * 0.20));
    });
    foreLenEls.forEach((el) => {
      if (!el) return;
      const role = el.dataset.role;
      if (role === 'body') el.setAttribute('width', String(m.L2));
      if (role === 'carbon') {
        el.setAttribute('x', String(m.L2 * 0.42));
        el.setAttribute('width', String(m.L2 * 0.52));
      }
      if (role === 'shine') el.setAttribute('width', String(m.L2 - 14));
      if (role === 'collar') el.setAttribute('x', String(m.L2 * 0.39));
    });

    if (sparkCanvas && ctx) {
      const dpr = Math.min(window.devicePixelRatio || 1, isLowEnd ? 1.25 : 1.75);
      sparkCanvas.width = Math.round(width * dpr);
      sparkCanvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sparksCleared = true;
    }
  }

  function spawnSparks(x, y, count, vxBias = 0) {
    if (!ctx) return;
    for (let i = 0; i < count; i += 1) {
      let s;
      if (sparks.length >= MAX_SPARKS) {
        s = sparks.shift();
      } else {
        s = sparkPool.length > 0 ? sparkPool.pop() : {};
      }
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.2;
      const spd = 70 + Math.random() * 210;
      const roll = Math.random();
      s.x = x;
      s.y = y;
      s.vx = Math.cos(ang) * spd + vxBias * 0.28;
      s.vy = Math.sin(ang) * spd * 0.72 - 38;
      s.life = 1.0;
      s.decay = 1.7 + Math.random() * 1.9;
      s.size = 1.2 + Math.random() * 2.1;
      s.color = roll > 0.62 ? '#fff0c8' : roll > 0.3 ? '#ff3a14' : '#ff7a28';
      sparks.push(s);
    }
  }

  function drawSparks(dt) {
    if (!ctx) return;
    if (!sparks.length) {
      if (!sparksCleared) {
        ctx.clearRect(0, 0, width, height);
        sparksCleared = true;
      }
      return;
    }
    ctx.clearRect(0, 0, width, height);
    sparksCleared = false;
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.life -= s.decay * dt;
      if (s.life <= 0) {
        const lastIdx = sparks.length - 1;
        if (i !== lastIdx) sparks[i] = sparks[lastIdx];
        sparks.pop();
        sparkPool.push(s);
        continue;
      }
      s.vy += 420 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.025, s.y - s.vy * 0.025);
      ctx.stroke();
      ctx.fillStyle = '#fff5e4';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function renderFrame(p, dt, nowMs = performance.now()) {
    const dp = Math.abs(p - prevP);
    const pMult = isMobile ? 0 : 1;
    smoothPX += (pointerNX * pMult - smoothPX) * Math.min(1, dt * 6.5);
    smoothPY += (pointerNY * pMult - smoothPY) * Math.min(1, dt * 6.5);

    // Core normalized phase transitions (460vh desktop — crisp, smooth zoom-in/hold/zoom-out with fewer scrolls):
    // 0.00-0.24: Kinova writes headline | 0.24-0.27: Arm lingers while letters cool
    // 0.27-0.34: Arm exits cleanly | 0.31-0.40: Laptop unfolds around SOLID headline
    // 0.39-0.46: Slide 1 scrolls smoothly up | 0.46-0.47: Brief read beat
    // 0.47-0.56: Smooth ZOOM IN (~32vh) -> 0.56-0.62: Hold (~22vh) -> 0.62-0.72: Smooth ZOOM OUT (~36vh)
    // 0.72-0.74: Calm beat on restored laptop | 0.74-0.96: Slide smoothly into #deptDriveSlot (~79vh)
    const armExitT = easeInOutCubic(smooth(0.27, 0.34, p));
    const openT = easeInOutCubic(smooth(0.31, 0.40, p));
    const queuePos = smooth(0.39, 0.46, p);

    const story1Z = easeInOutCubic(smooth(0.47, 0.56, p)) * (1 - easeInOutCubic(smooth(0.62, 0.72, p)));
    const bayT = easeInOutCubic(smooth(0.74, 0.96, p));
    const trayT = easeInOutCubic(trayLinT);
    const discInsertT = easeInOutCubic(discLinT);
    const isDiscPlaying = deptReady && discInsertT >= 0.96 && swapT <= 0.05;
    const isBayDocked = bayT >= 0.999;
    const maxZoomT = story1Z;

    setCssVar(section, secCache, '--about-p', p.toFixed(4));
    setCssVar(section, secCache, '--about-open-t', openT.toFixed(4));
    setCssVar(section, secCache, '--about-zoom-t', maxZoomT.toFixed(4));
    setCssVar(section, secCache, '--about-bay-t', bayT.toFixed(4));
    setCssVar(section, secCache, '--about-tray-t', trayT.toFixed(4));
    setCssVar(section, secCache, '--about-disc-t', discInsertT.toFixed(4));
    setCssVar(section, secCache, '--about-par-x', smoothPX.toFixed(4));
    setCssVar(section, secCache, '--about-par-y', smoothPY.toFixed(4));
    if (classCache.discPlaying !== isDiscPlaying) {
      classCache.discPlaying = isDiscPlaying;
      section.classList.toggle('is-disc-playing', isDiscPlaying);
    }
    if (classCache.bayDocked !== isBayDocked) {
      classCache.bayDocked = isBayDocked;
      section.classList.toggle('is-bay-docked', isBayDocked);
    }

    // Keep ghost marquee rows full-bleed; inner CSS tracks handle seamless infinite loop
    if (!isBayDocked) {
      const ghostTx = `translate3d(0, ${(smoothPY * 6).toFixed(1)}px, 0)`;
      for (let i = 0; i < ghostRows.length; i += 1) {
        const row = ghostRows[i];
        if (row) setStyleProp(row, ghostCaches[i], 'transform', ghostTx);
      }
    }

    // ---- Phase 1: ONLY Heading Written by Sculpted Kinova Arm (Hot Red Molten -> Cooled Black!) ----
    const headCount = Math.max(1, m.head.length);
    const lineTs = [];
    let activeIdx = 0;
    let activeLineT = 0;
    const writeStart = 0.025;
    const writeEnd = 0.24;
    const totalSpan = writeEnd - writeStart;
    const segSpan = totalSpan / headCount;
    const gapSpan = headCount > 1 ? 0.012 : 0;

    for (let idx = 0; idx < m.head.length; idx += 1) {
      const el = headlineLines[idx];
      if (!el) {
        lineTs.push(0);
        continue;
      }
      const s0 = writeStart + idx * segSpan;
      const s1 = s0 + segSpan - (idx < headCount - 1 ? gapSpan : 0);
      const lt = easeInOutCubic(smooth(s0, s1, p));
      lineTs.push(lt);
      setCssVar(el, lineCaches[idx], '--line-t', lt.toFixed(4));
      if (p >= s0 && p <= s1) {
        activeIdx = idx;
        activeLineT = lt;
      } else if (p > s1) {
        activeIdx = idx;
        activeLineT = 1;
      }
    }
    if (sparkWord) {
      setCssVar(sparkWord, sparkWordCache, '--spark-t', smooth(0.137, 0.214, p).toFixed(4));
      const cooled = openT > 0.15 || (p > 0.25 && maxActiveHeat < 0.05);
      if (classCache.sparkCooled !== cooled) {
        classCache.sparkCooled = cooled;
        sparkWord.classList.toggle('is-cooled', cooled);
      }
    }

    // Update per-character molten red reveal + real wall-clock thermal cooling to black!
    maxActiveHeat = 0;
    if (dp > 0.00018 || Math.abs(targetP - curP) > 0.0004) {
      lastMoveTime = nowMs;
    }
    const isWritingActive = p > writeStart && p < writeEnd + 0.015 && (nowMs - lastMoveTime) < 320;
    for (let i = 0; i < charMeta.length; i += 1) {
      const meta = charMeta[i];
      const lt = lineTs[meta.lineIdx] ?? 0;
      const revealAlpha = lt <= 0.001 ? 0 : clamp01((lt - (meta.normPos - 0.045)) / 0.065);
      const opStr = revealAlpha > 0.995 ? '1' : revealAlpha <= 0.001 ? '0' : revealAlpha.toFixed(3);
      if (meta.lastOp !== opStr) {
        meta.lastOp = opStr;
        meta.el.style.opacity = opStr;
      }
      if (revealAlpha <= 0.01) {
        meta.heat = 0;
        applyMoltenStyle(meta);
        continue;
      }
      const trail = Math.max(0, lt - meta.normPos);
      // Scroll-synced molten wake injected while writing; cools smoothly to crisp #141518 black!
      let wakeHeat = 0;
      if (isWritingActive) {
        if (trail < 0.08) {
          wakeHeat = 1.0;
        } else if (trail < 0.34) {
          wakeHeat = lerp(0.96, 0.42, (trail - 0.08) / 0.26);
        } else if (trail < 0.62) {
          wakeHeat = lerp(0.42, 0, (trail - 0.34) / 0.28);
        }
      }
      const coolRate = isWritingActive ? 0.55 : 0.85;
      const nextHeat = Math.max(wakeHeat, meta.heat - dt * coolRate);
      meta.heat = nextHeat > 0.015 ? nextHeat : 0;
      if (meta.heat > maxActiveHeat) maxActiveHeat = meta.heat;
      applyMoltenStyle(meta);
    }

    // Position Kinova Arm stylus directly onto the EXACT cached (cx, cy) of the currently-writing glyph!
    let nibTargetX = lastNib.x;
    let nibTargetY = lastNib.y;
    const armHidden = armExitT > 0.99;

    if (armGroup) {
      setStyleProp(armGroup, armCache, 'opacity', armHidden ? '0' : (1 - armExitT).toFixed(3));
      setStyleProp(armGroup, armCache, 'visibility', armHidden ? 'hidden' : 'visible');
    }

    if (!armHidden) {
      const activeChars = lineCharMetaBuckets.get(activeIdx) || [];
      const enterT = easeOutCubic(smooth(0.0, writeStart, p));
      const idlePulse = nowMs * 0.0018;
      const idleX = (m.head[0] ? m.head[0].x - 18 : width * 0.24) + Math.sin(idlePulse) * 6;
      const idleY = (m.head[0] ? m.head[0].y + m.head[0].h * 0.62 : height * 0.50) + Math.cos(idlePulse * 0.85) * 5;

      let targetGlyphX = m.head[0] ? m.head[0].x : width * 0.24;
      let targetGlyphY = m.head[0] ? m.head[0].y + m.head[0].h * 0.5 : height * 0.48;

      if (activeChars.length > 0 && Number.isFinite(activeChars[0].cx)) {
        const fIdx = clamp(activeLineT * (activeChars.length - 1), 0, activeChars.length - 1);
        const i0 = Math.floor(fIdx);
        const i1 = Math.min(activeChars.length - 1, i0 + 1);
        const frac = fIdx - i0;
        const c0 = activeChars[i0];
        const c1 = activeChars[i1];
        // During the brief line-switch gap (between line 0 end and line 1 start), arc cleanly!
        if (activeIdx < headCount - 1 && p > writeStart + (activeIdx + 1) * segSpan - gapSpan && p < writeStart + (activeIdx + 1) * segSpan) {
          const nextChars = lineCharMetaBuckets.get(activeIdx + 1) || [];
          const jt = easeInOutCubic(smooth(writeStart + (activeIdx + 1) * segSpan - gapSpan, writeStart + (activeIdx + 1) * segSpan, p));
          const endC = activeChars[activeChars.length - 1];
          const startNext = (nextChars[0] && Number.isFinite(nextChars[0].cx)) ? nextChars[0] : endC;
          targetGlyphX = lerp(endC.cx, startNext.cx, jt);
          targetGlyphY = lerp(endC.cy, startNext.cy, jt) - Math.sin(jt * Math.PI) * 18;
        } else {
          targetGlyphX = lerp(c0.cx, c1.cx, frac);
          targetGlyphY = lerp(c0.cy, c1.cy, frac);
        }
      }

      // Clamp glyph tracking strictly inside the visible headline viewport so arm never aims offscreen
      targetGlyphX = clamp(targetGlyphX, width * 0.04, width * 0.96);
      targetGlyphY = clamp(targetGlyphY, height * 0.08, height * 0.88);

      // During entry/exit, fold wrist comfortably toward the pedestal so fast scroll-up never pulls arm straight
      const rawNibX = lerp(idleX, targetGlyphX, enterT);
      const rawNibY = lerp(idleY, targetGlyphY, enterT);
      nibTargetX = lerp(rawNibX, m.baseX - 180, armExitT * 0.65);
      nibTargetY = rawNibY + armExitT * 210;

      // Wrist anchor offset slightly down-right from stylus tip so angled 2-jaw gripper points delicately at the letters!
      const gripAngle = -2.35; // points up-left gracefully toward heading like Kinova reference!
      const wristX = nibTargetX - Math.cos(gripAngle) * m.wristLen;
      const wristY = nibTargetY - Math.sin(gripAngle) * m.wristLen;

      // Base smoothly sinks downward together with folded wrist off bottom screen during laptop opening
      const baseYCur = m.baseY + armExitT * 260;
      const ik = solveIKInto(ikScratch, m.baseX, baseYCur, wristX, wristY, m.L1, m.L2, 1);

      setAttrIfChanged(baseGroup, 'base', `translate(${ik.bx.toFixed(1)}, ${ik.by.toFixed(1)})`);
      setAttrIfChanged(upperGroup, 'upper', `translate(${ik.bx.toFixed(1)}, ${ik.by.toFixed(1)}) rotate(${deg(ik.shoulder).toFixed(2)})`);
      setAttrIfChanged(foreGroup, 'fore', `translate(${ik.ex.toFixed(1)}, ${ik.ey.toFixed(1)}) rotate(${deg(ik.elbow).toFixed(2)})`);
      setAttrIfChanged(elbowJoint, 'elbow', `translate(${ik.ex.toFixed(1)}, ${ik.ey.toFixed(1)})`);
      setAttrIfChanged(wristGroup, 'wrist', `translate(${ik.tx.toFixed(1)}, ${ik.ty.toFixed(1)}) rotate(${deg(gripAngle).toFixed(2)})`);

      const isWriting = p > writeStart && p < writeEnd && dp > 0.00018;
      if (nibGlow) {
        setStyleProp(nibGlow, nibCache, 'opacity', isWriting ? '1' : armExitT > 0.2 ? '0' : '0.68');
      }
      if (isWriting && active) {
        const vx = (nibTargetX - lastNib.x) / Math.max(0.016, dt);
        spawnSparks(nibTargetX, nibTargetY, isLowEnd ? 2 : 4, vx);
      }
    } else if (nibGlow) {
      setStyleProp(nibGlow, nibCache, 'opacity', '0');
    }
    drawSparks(dt);

    // ---- Phase 2: Opened Laptop Morph -> Zoom INSIDE Story 1 -> Zoom Out -> Slide To Right Keyboard Edge! ----
    const baseTiltY = lerp(0, isMobile ? -4 : -13.5, openT) + smoothPX * (isMobile ? 0 : 2.6) * openT * (1 - maxZoomT) * (1 - bayT);
    const baseTiltX = lerp(0, isMobile ? 4.5 : 5.5, openT) - smoothPY * (isMobile ? 0 : 2.0) * openT * (1 - maxZoomT) * (1 - bayT);
    const baseTiltZ = lerp(0, isMobile ? 0 : -0.8, openT);
    const flatFactor = Math.max(maxZoomT, bayT);
    const tiltY = lerp(baseTiltY, 0, flatFactor);
    const tiltX = lerp(baseTiltX, 0, flatFactor);
    const tiltZ = lerp(baseTiltZ, 0, flatFactor);

    // Camera zooms smoothly onto the screen without oversizing the GPU layer!
    const restScale = lerp(1.0, 0.90, openT);
    const zoomTargetScale = isMobile ? 1.95 : 2.35;
    const bayScale = m.bayScale;
    const scaleAfterZoom = lerp(restScale, zoomTargetScale, maxZoomT);
    const scaleLap = lerp(scaleAfterZoom, bayScale, bayT);

    // Zero-thrash cached exact target matching DepartmentsSection's TNV OPTIC-BAY seam!
    const baseNaturalCenterY = height * 0.5 + (m.lidH * 0.5 + 12 + m.baseH * 0.5);
    const bayShiftX = m.targetRightEdgeX - width * 0.5 - m.baseW * 0.5 * bayScale;
    const bayShiftY = m.targetBaseCenterY - (height * 0.5 + (baseNaturalCenterY - height * 0.5) * bayScale);
    const shiftX = lerp(0, bayShiftX, bayT) + smoothPX * (isMobile ? 0 : -4) * bayT;
    const shiftY = lerp(0, bayShiftY, bayT) + smoothPY * (isMobile ? 0 : -2) * bayT;

    // Dampen ambient float cleanly to 0 before zoom begins so zoom-out never bobs erratically
    const floatWeight = openT * (1 - smooth(0.0, 0.25, maxZoomT)) * (1 - smooth(0.0, 0.25, bayT));
    const floatY = floatWeight > 0.004 ? Math.sin(nowMs * 0.0014) * 3.8 * floatWeight : 0;
    // Crossfade laptop bezel, card & full-screen story cleanly (no blank gap, no wide double-ghost!)
    const laptopOpacity = 1 - smooth(0.24, 0.56, maxZoomT);
    // Clear inline opacity at 1 so transform-style: preserve-3d never flattens the 3D keyboard deck
    setStyleProp(laptopStage, stageCache, 'opacity', laptopOpacity >= 0.999 ? '' : laptopOpacity.toFixed(4));
    setStyleProp(laptopStage, stageCache, 'visibility', laptopOpacity <= 0.005 ? 'hidden' : 'visible');
    setStyleProp(laptopStage, stageCache, 'transform', `perspective(1550px) translate3d(${shiftX.toFixed(2)}px, ${(shiftY + floatY).toFixed(2)}px, 0) scale(${scaleLap.toFixed(4)}) rotateY(${tiltY.toFixed(3)}deg) rotateX(${tiltX.toFixed(3)}deg) rotateZ(${tiltZ.toFixed(3)}deg)`);

    // Keep display lid PHYSICALLY ATTACHED to the hinge & keyboard (never detached!)
    // while showing its dark glossy lower glass + bottom-right "Our Departments." title.
    if (laptopLid) {
      setStyleProp(laptopLid, lidCache, 'opacity', '1');
      setStyleProp(laptopLid, lidCache, 'transform', 'translate3d(0, 0, 0)');
    }

    if (lidDeptTitle) {
      const titleOp = smooth(0.45, 0.92, bayT);
      const titleY = lerp(12, 0, easeOutCubic(titleOp));
      setStyleProp(lidDeptTitle, lidTitleCache, 'opacity', titleOp.toFixed(3));
      setStyleProp(lidDeptTitle, lidTitleCache, 'transform', `translate3d(0, ${titleY.toFixed(1)}px, 0)`);
    }

    // Flatten keyboard deck smoothly from 46deg comfortable tilted laptop angle -> 0deg crisp overhead TNV OPTIC-BAY plane!
    if (laptopBase) {
      const baseRotX = lerp(90 - openT * 44, 0, bayT);
      setStyleProp(laptopBase, baseCache, 'transform', `rotateX(${baseRotX.toFixed(2)}deg)`);
      setStyleProp(laptopBase, baseCache, 'pointerEvents', openT > 0.4 ? 'auto' : 'none');
    }

    // Stage 1 (inside #deptTrack AFTER Our Departments rises!): Slide EMPTY Optical Disc Tray cleanly rightward!
    if (opticTray) {
      const txPct = lerp(-100, 0, trayT);
      setStyleProp(opticTray, trayCache, 'opacity', smooth(0.01, 0.14, trayT).toFixed(3));
      setStyleProp(opticTray, trayCache, 'transform', `translate3d(${txPct.toFixed(2)}%, 0, 0)`);
      setStyleProp(opticTray, trayCache, 'visibility', trayT <= 0.005 ? 'hidden' : 'visible');
      setStyleProp(opticTray, trayCache, 'pointerEvents', trayT > 0.7 ? 'auto' : 'none');
    }

    // Stage 2: Drop & seat the active department disc cleanly from above, then PLAY (with quick pop on swap!)
    if (trayDisc) {
      const swapDip = swapT > 0 ? Math.sin(swapT * Math.PI) : 0;
      const dOp = smooth(0.04, 0.30, discInsertT) * (1 - swapDip * 0.45);
      const dY = lerp(-128, 0, discInsertT) - swapDip * 26;
      const dRot = lerp(-28, 0, discInsertT) - swapDip * 75;
      const dSc = lerp(0.84, 1.0, discInsertT) * (1 - swapDip * 0.12);
      setStyleProp(trayDisc, discCache, 'opacity', dOp.toFixed(3));
      setStyleProp(trayDisc, discCache, 'transform', `translate3d(0, ${dY.toFixed(1)}%, 0) rotate(${dRot.toFixed(1)}deg) scale(${dSc.toFixed(3)})`);
      if (classCache.trayPlaying !== isDiscPlaying) {
        classCache.trayPlaying = isDiscPlaying;
        trayDisc.classList.toggle('is-playing', isDiscPlaying);
      }
      setStyleProp(trayDisc, discCache, 'pointerEvents', discInsertT > 0.7 ? 'auto' : 'none');
    }

    // ---- Phase 3: Continuous vertical page scroll inside the laptop display ----
    for (let k = 0; k < queueCards.length; k += 1) {
      const card = queueCards[k];
      if (!card) continue;
      const cCache = cardCaches[k];
      const delta = k - queuePos;
      if (openT < 0.05) {
        // Hide queued cards until the laptop frame opens!
        setStyleProp(card, cCache, 'opacity', k === 0 ? '1' : '0');
        setStyleProp(card, cCache, 'visibility', k === 0 ? 'visible' : 'hidden');
        setStyleProp(card, cCache, 'transform', k === 0 ? 'translate3d(0, 0, 2px) scale(1)' : 'translate3d(0, 100%, 0px) scale(1)');
        setStyleProp(card, cCache, 'pointerEvents', k === 0 ? 'auto' : 'none');
        setStyleProp(card, cCache, 'zIndex', k === 0 ? '20' : '1');
        continue;
      }

      const ad = Math.abs(delta);
      const storyFade = 1 - smooth(0.18, 0.50, maxZoomT);
      const bayFade = 1 - smooth(0.05, 0.55, bayT);
      // Keep the headline card (k === 0) SOLID continuously during laptop unfold (no grey 1.0 -> 0.05 cliff flash!)
      const cardReveal = k === 0 ? 1 : smooth(0.28, 0.82, openT);
      const cardOp = storyFade * bayFade * cardReveal;
      setStyleProp(card, cCache, 'transform', `translate3d(0, ${(delta * 100).toFixed(3)}%, 0px)`);
      setStyleProp(card, cCache, 'opacity', cardOp <= 0.002 ? '0' : cardOp >= 0.998 ? '1' : cardOp.toFixed(4));
      setStyleProp(card, cCache, 'visibility', cardOp <= 0.004 ? 'hidden' : 'visible');
      setStyleProp(card, cCache, 'zIndex', String(20 - k));
      setStyleProp(card, cCache, 'pointerEvents', ad < 0.5 && maxZoomT < 0.3 && bayT < 0.2 ? 'auto' : 'none');
      setStyleProp(card, cCache, 'filter', 'none');
    }

    // ---- Phase 4: Crisp Native-Res Full-Viewport Story Visuals (sequenced AFTER card fade — zero double text!) ----
    for (let idx = 0; idx < storyLayers.length; idx += 1) {
      const layer = storyLayers[idx];
      if (!layer) continue;
      const sCache = storyCaches[idx];
      const w = idx === 0 ? story1Z : 0;
      const visOp = smooth(0.32, 0.66, w);
      const lScale = lerp(0.92, 1.0, easeInOutCubic(smooth(0.26, 0.90, w)));
      const parX = smoothPX * (isMobile ? 0 : 10) * visOp;
      const parY = smoothPY * (isMobile ? 0 : 8) * visOp;
      setCssVar(layer, sCache, '--story-t', visOp.toFixed(4));
      setStyleProp(layer, sCache, 'opacity', visOp <= 0.002 ? '0' : visOp >= 0.998 ? '1' : visOp.toFixed(4));
      setStyleProp(layer, sCache, 'visibility', visOp <= 0.005 ? 'hidden' : 'visible');
      setStyleProp(layer, sCache, 'pointerEvents', visOp > 0.55 ? 'auto' : 'none');
      setStyleProp(layer, sCache, 'transform', `translate3d(${parX.toFixed(2)}px, ${parY.toFixed(2)}px, 0) scale(${lScale.toFixed(4)})`);
    }

    const meta = getAboutPhaseMeta(p);
    const metaKey = `${meta.code}-${meta.label}-${meta.slide}`;
    if (metaKey !== lastMetaKey) {
      lastMetaKey = metaKey;
      if (typeof callbacks.onPhaseChange === 'function') callbacks.onPhaseChange(meta);
    }

    lastNib.x = nibTargetX;
    lastNib.y = nibTargetY;
    prevP = p;
  }

  function loop(now) {
    rafId = 0;
    if (disposed || !active || tabHidden) return;
    const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
    lastTime = now;

    // Plush weighted scroll interpolation tightly coupled to Lenis smooth wheel
    const deltaP = targetP - curP;
    if (Math.abs(deltaP) > 0.42) {
      curP = targetP;
    } else if (Math.abs(deltaP) > 0.0001) {
      curP += deltaP * Math.min(1, dt * 8.0);
    } else {
      curP = targetP;
    }

    // Automatic mechanical open -> disc drop -> play sequence (never stuck half-open!)
    if (deptReady) {
      trayLinT = Math.min(1, trayLinT + dt / 0.50);
      if (trayLinT > 0.72) {
        discLinT = Math.min(1, discLinT + dt / 0.50);
      }
    } else {
      discLinT = Math.max(0, discLinT - dt / 0.24);
      if (discLinT < 0.55) {
        trayLinT = Math.max(0, trayLinT - dt / 0.34);
      }
    }
    if (swapT > 0) {
      swapT = Math.max(0, swapT - dt / 0.42);
    }

    renderFrame(curP, dt, now);

    const pMult = isMobile ? 0 : 1;
    const scrollMoving = Math.abs(targetP - curP) > 0.00015;
    const pointerMoving =
      Math.abs(pointerNX * pMult - smoothPX) > 0.0012 ||
      Math.abs(pointerNY * pMult - smoothPY) > 0.0012;
    const bayMoving = (deptReady
      ? trayLinT < 0.999 || discLinT < 0.999
      : trayLinT > 0.001 || discLinT > 0.001) || swapT > 0.001;
    const sparksAlive = sparks.length > 0;
    const heatAlive = maxActiveHeat > 0.015;
    const isArmIdleBreathing = curP < 0.025;
    const isLaptopFloating = curP > 0.31 && curP < 0.50;
    // Keep rAF running strictly when motion, sparks, thermal cooling, or active hover float are alive!
    if (
      active &&
      !tabHidden &&
      (scrollMoving || pointerMoving || bayMoving || sparksAlive || heatAlive || isArmIdleBreathing || isLaptopFloating)
    ) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function wake() {
    if (disposed || !active || tabHidden || rafId) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function scheduleMeasure(force = false) {
    if (disposed || measureRafId) return;
    measureRafId = requestAnimationFrame(() => {
      measureRafId = 0;
      if (disposed) return;
      if (!force) {
        const sRect = section.getBoundingClientRect();
        if (Math.round(sRect.width) === lastMeasW && Math.round(sRect.height) === lastMeasH) {
          return;
        }
      }
      measure();
      renderFrame(curP, 0.016, performance.now());
    });
  }

  const onWindowResize = () => scheduleMeasure(true);

  measure();
  renderFrame(0, 0.016, performance.now());

  const ro = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(() => scheduleMeasure(false))
    : null;
  if (ro) ro.observe(section);
  window.addEventListener('resize', onWindowResize, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!disposed) {
        scheduleMeasure(true);
      }
    });
  }

  return {
    update({ p, deptReady: nextReady, pointerX, pointerY, isActive, isTabHidden } = {}) {
      if (typeof p === 'number') targetP = clamp01(p);
      if (typeof nextReady === 'boolean') deptReady = nextReady;
      if (typeof pointerX === 'number') pointerNX = clamp(pointerX, -1, 1);
      if (typeof pointerY === 'number') pointerNY = clamp(pointerY, -1, 1);
      if (typeof isTabHidden === 'boolean') {
        tabHidden = isTabHidden;
        if (tabHidden && rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }
      if (typeof isActive === 'boolean') {
        active = isActive;
        if (!active && rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }
      wake();
    },
    triggerDiscSwap() {
      if (!deptReady) return;
      swapT = 1;
      wake();
    },
    dispose() {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (measureRafId) cancelAnimationFrame(measureRafId);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', onWindowResize);
      sparks.length = 0;
      sparkPool.length = 0;
    },
  };
}
