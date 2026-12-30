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

function normDeg(rad) {
  let d = ((deg(rad) % 360) + 360) % 360;
  if (d === 360) d = 0;
  return d.toFixed(1);
}

/** Analytical 2-bone 2D IK solver. */
export function solveIK(bx, by, tx, ty, L1, L2, bendDir = 1) {
  const dx = tx - bx;
  const dy = ty - by;
  const maxR = Math.max(12, L1 + L2 - 3);
  const minR = Math.max(10, Math.abs(L1 - L2) + 4);
  const dist = Math.min(maxR, Math.max(minR, Math.hypot(dx, dy)));
  const baseAng = Math.atan2(dy, dx);
  const cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const shoulder = baseAng + bendDir * Math.acos(cosA);
  const ex = bx + Math.cos(shoulder) * L1;
  const ey = by + Math.sin(shoulder) * L1;
  const elbow = Math.atan2(ty - ey, tx - ex);
  return { bx, by, ex, ey, tx, ty, shoulder, elbow };
}

export function getAboutPhaseMeta(p) {
  if (p < 0.24) return { code: '01', label: 'Writing Headline', slide: 0 };
  if (p < 0.34) return { code: '02', label: 'Opening Laptop Frame', slide: 0 };
  if (p < 0.72) return { code: '03', label: 'Who We Are', slide: 1 };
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
    baseHudGroup,
    elbowHudGroup,
    wristHudGroup,
    baseAngleText,
    elbowAngleText,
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
  const MAX_SPARKS = isLowEnd ? 36 : 84;

  let width = 1;
  let height = 1;
  let isMobile = false;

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
  let pointerNX = 0;
  let pointerNY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let lastNib = { x: 0, y: 0 };
  let lastMetaKey = '';
  let lastTime = performance.now();
  let rafId = 0;
  let disposed = false;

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
    };
  });
  let maxActiveHeat = 0;
  let lastMoveTime = 0;

  function mixRgb(a, b, t) {
    const k = clamp01(t);
    return [
      Math.round(a[0] + (b[0] - a[0]) * k),
      Math.round(a[1] + (b[1] - a[1]) * k),
      Math.round(a[2] + (b[2] - a[2]) * k),
    ];
  }

  function applyMoltenStyle(meta) {
    const h = meta.heat;
    const baseRgb = meta.isAccent ? [255, 154, 69] : [255, 255, 255];
    if (h <= 0.015) {
      meta.el.style.color = '';
      meta.el.style.textShadow = '';
      return;
    }
    let rgb;
    let shadow;
    if (h > 0.78) {
      // Incandescent white-yellow core scorching right behind the laser stylus
      const k = (h - 0.78) / 0.22;
      rgb = mixRgb([255, 58, 18], [255, 246, 212], k);
      shadow = `0 0 8px rgba(255,244,200,${(0.75 + k * 0.25).toFixed(2)}), 0 0 22px rgba(255,42,10,0.92), 0 0 42px rgba(220,24,0,0.72)`;
    } else if (h > 0.42) {
      // Fiery molten crimson-red cooling trail
      const k = (h - 0.42) / 0.36;
      rgb = mixRgb([255, 76, 22], [255, 32, 10], k);
      const a1 = (0.45 + k * 0.44).toFixed(2);
      const a2 = (0.25 + k * 0.34).toFixed(2);
      shadow = `0 0 14px rgba(255,34,8,${a1}), 0 0 30px rgba(210,16,0,${a2})`;
    } else {
      // Cooling ember fading back into crisp white / burnt-orange titanium
      const k = h / 0.42;
      rgb = mixRgb(baseRgb, [255, 78, 22], k);
      shadow = `0 0 ${(k * 16).toFixed(1)}px rgba(255,62,18,${(k * 0.62).toFixed(2)})`;
    }
    meta.el.style.color = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    meta.el.style.textShadow = shadow;
  }

  function measure() {
    const sRect = section.getBoundingClientRect();
    width = Math.max(1, sRect.width || window.innerWidth);
    height = Math.max(1, sRect.height || window.innerHeight);
    isMobile = width <= 768;

    // Temporarily reset laptop transform while measuring exact flat heading lines for stylus tracking!
    const prevTransform = laptopStage.style.transform;
    const prevP = section.style.getPropertyValue('--about-open-t');
    laptopStage.style.transform = 'none';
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

    laptopStage.style.transform = prevTransform;
    if (prevP) section.style.setProperty('--about-open-t', prevP);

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

    // Base pedestal positioned bottom-right-of-center (exact Kinova silhouette!)
    m.baseX = isMobile ? width * 0.66 : width * 0.62;
    m.baseY = isMobile ? height + 10 : height - 6;
    m.wristLen = isMobile ? 64 : 92;

    const diag = Math.hypot(width, height);
    m.L1 = isMobile ? clamp(width * 0.62, 220, 320) : clamp(diag * 0.25, 290, 420);
    m.L2 = isMobile ? clamp(width * 0.54, 195, 290) : clamp(diag * 0.21, 240, 355);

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
    }
  }

  function spawnSparks(x, y, count, vxBias = 0) {
    if (!ctx) return;
    for (let i = 0; i < count; i += 1) {
      if (sparks.length >= MAX_SPARKS) sparks.shift();
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.2;
      const spd = 70 + Math.random() * 210;
      const roll = Math.random();
      sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd + vxBias * 0.28,
        vy: Math.sin(ang) * spd * 0.72 - 38,
        life: 1.0,
        decay: 1.7 + Math.random() * 1.9,
        size: 1.2 + Math.random() * 2.1,
        color: roll > 0.62 ? '#fff0c8' : roll > 0.3 ? '#ff3a14' : '#ff7a28',
      });
    }
  }

  function drawSparks(dt) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    if (!sparks.length) return;
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.life -= s.decay * dt;
      if (s.life <= 0) {
        sparks.splice(i, 1);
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

  function renderFrame(p, dt) {
    const dp = Math.abs(p - prevP);
    const pMult = isMobile ? 0 : 1;
    smoothPX += (pointerNX * pMult - smoothPX) * Math.min(1, dt * 6.5);
    smoothPY += (pointerNY * pMult - smoothPY) * Math.min(1, dt * 6.5);

    // Core normalized phase transitions (440vh desktop):
    // 0.00-0.28: Kinova writes headline | 0.28-0.38: Laptop unfolds
    // 0.38-0.49: Slide 1 glides in -> 0.49-0.57: ZOOM IN -> 0.57-0.70: Story 1 hold -> 0.70-0.77: ZOOM OUT
    // 0.77-0.98: Keyboard slides DOWN & flattens into #deptDriveSlot (tray CLOSED!)
    // THEN #deptTrack scrolls UP Our Departments elements, opens tray (trayT), inserts Technical disc & PLAYS (discT)!
    const openT = easeInOutCubic(smooth(0.26, 0.36, p));
    const armExitT = easeInOutCubic(smooth(0.24, 0.33, p));
    const queuePos = smooth(0.36, 0.46, p);

    const story1Z = easeInOutCubic(smooth(0.46, 0.54, p)) * (1 - easeInOutCubic(smooth(0.68, 0.75, p)));
    const bayT = easeInOutCubic(smooth(0.76, 0.98, p));
    const trayT = easeInOutCubic(trayLinT);
    const discInsertT = easeInOutCubic(discLinT);
    const isDiscPlaying = deptReady && discInsertT >= 0.96 && swapT <= 0.05;
    const zoomWeights = [story1Z];
    const maxZoomT = story1Z;

    section.style.setProperty('--about-p', p.toFixed(4));
    section.style.setProperty('--about-open-t', openT.toFixed(4));
    section.style.setProperty('--about-zoom-t', maxZoomT.toFixed(4));
    section.style.setProperty('--about-bay-t', bayT.toFixed(4));
    section.style.setProperty('--about-tray-t', trayT.toFixed(4));
    section.style.setProperty('--about-disc-t', discInsertT.toFixed(4));
    section.style.setProperty('--about-par-x', smoothPX.toFixed(4));
    section.style.setProperty('--about-par-y', smoothPY.toFixed(4));
    section.classList.toggle('is-disc-playing', isDiscPlaying);

    // Opposing Ghost Parallax Wordmarks
    ghostRows.forEach((row, idx) => {
      if (!row) return;
      const dir = idx % 2 === 0 ? -1 : 1;
      const drift = (p - 0.5) * dir * (isMobile ? 95 : 220);
      row.style.transform = `translate3d(${(drift + smoothPX * dir * 18).toFixed(1)}px, ${(smoothPY * 8).toFixed(1)}px, 0)`;
    });

    // ---- Phase 1: ONLY Heading Written by Sculpted Kinova Arm (Hot Red Molten -> Cooled!) ----
    const headCount = Math.max(1, m.head.length);
    const lineTs = [];
    let activeIdx = 0;
    let activeLineT = 0;
    m.head.forEach((_, idx) => {
      const el = headlineLines[idx];
      if (!el) {
        lineTs.push(0);
        return;
      }
      const s0 = 0.025 + (idx / headCount) * 0.19;
      const s1 = s0 + 0.19 / headCount + 0.02;
      const lt = easeInOutCubic(smooth(s0, s1, p));
      lineTs.push(lt);
      el.style.setProperty('--line-t', lt.toFixed(4));
      if (lt > 0 && lt <= 1) {
        activeIdx = idx;
        activeLineT = lt;
      }
    });
    if (sparkWord) {
      sparkWord.style.setProperty('--spark-t', smooth(0.08, 0.19, p).toFixed(4));
      sparkWord.classList.toggle('is-cooled', openT > 0.2 || (p > 0.22 && maxActiveHeat < 0.05));
    }

    // Update per-character molten red reveal + real wall-clock thermal cooling!
    maxActiveHeat = 0;
    const nowMs = performance.now();
    if (dp > 0.00025 || Math.abs(targetP - curP) > 0.0004) {
      lastMoveTime = nowMs;
    }
    const isWritingActive = p > 0.02 && p < 0.24 && (nowMs - lastMoveTime) < 180;
    charMeta.forEach((meta) => {
      const lt = lineTs[meta.lineIdx] ?? 0;
      const revealAlpha = lt <= 0.001 ? 0 : clamp01((lt - (meta.normPos - 0.045)) / 0.065);
      meta.el.style.opacity = revealAlpha > 0.995 ? '1' : revealAlpha.toFixed(3);
      if (revealAlpha <= 0.01) {
        meta.heat = 0;
        applyMoltenStyle(meta);
        return;
      }
      const trail = Math.max(0, lt - meta.normPos);
      // Scroll-synced molten wake injected ONLY while actively writing (pausing cools down to white!)
      let wakeHeat = 0;
      if (isWritingActive) {
        if (trail < 0.07) {
          wakeHeat = 1.0;
        } else if (trail < 0.30) {
          wakeHeat = lerp(0.95, 0.42, (trail - 0.07) / 0.23);
        } else if (trail < 0.56) {
          wakeHeat = lerp(0.42, 0, (trail - 0.30) / 0.26);
        }
      }
      const coolRate = isWritingActive ? 0.72 : 1.05;
      const nextHeat = Math.max(wakeHeat, meta.heat - dt * coolRate);
      meta.heat = nextHeat > 0.015 ? nextHeat : 0;
      if (meta.heat > maxActiveHeat) maxActiveHeat = meta.heat;
      applyMoltenStyle(meta);
    });

    // Position Kinova Arm stylus directly onto active headline letter edge!
    const hBox = m.head[activeIdx] || m.head[0] || { x: width * 0.22, y: height * 0.42, w: width * 0.45, h: 60 };
    const tWrite = p < 0.025 ? 0 : activeLineT > 0 ? activeLineT : smooth(0.025, 0.23, p);
    const enterT = easeOutCubic(smooth(0.0, 0.035, p));
    const idleX = width * 0.24;
    const idleY = height * 0.62;

    const nibTargetX = lerp(idleX, hBox.x + hBox.w * tWrite, enterT);
    const nibTargetY = lerp(idleY, hBox.y + hBox.h * 0.62 + Math.sin(tWrite * Math.PI * 8) * 3, enterT) + armExitT * 180;

    // Wrist anchor offset slightly down-right from stylus tip so angled 2-jaw gripper points delicately at the letters!
    const gripAngle = -2.35; // points up-left gracefully toward heading like Kinova reference!
    const wristX = nibTargetX - Math.cos(gripAngle) * m.wristLen;
    const wristY = nibTargetY - Math.sin(gripAngle) * m.wristLen;

    // Base smoothly sinks downward off bottom screen during laptop opening
    const baseYCur = m.baseY + armExitT * 260;
    const ik = solveIK(m.baseX, baseYCur, wristX, wristY, m.L1, m.L2, 1);

    if (armGroup) {
      armGroup.style.opacity = (1 - armExitT).toFixed(3);
      armGroup.style.visibility = armExitT > 0.99 ? 'hidden' : 'visible';
    }
    baseGroup?.setAttribute('transform', `translate(${ik.bx.toFixed(1)}, ${ik.by.toFixed(1)})`);
    upperGroup?.setAttribute('transform', `translate(${ik.bx.toFixed(1)}, ${ik.by.toFixed(1)}) rotate(${deg(ik.shoulder).toFixed(2)})`);
    foreGroup?.setAttribute('transform', `translate(${ik.ex.toFixed(1)}, ${ik.ey.toFixed(1)}) rotate(${deg(ik.elbow).toFixed(2)})`);
    elbowJoint?.setAttribute('transform', `translate(${ik.ex.toFixed(1)}, ${ik.ey.toFixed(1)})`);
    wristGroup?.setAttribute('transform', `translate(${ik.tx.toFixed(1)}, ${ik.ty.toFixed(1)}) rotate(${deg(gripAngle).toFixed(2)})`);

    // Hair-thin circular CAD tracking HUD rings + live degree readouts centered on joints!
    baseHudGroup?.setAttribute('transform', `translate(${ik.bx.toFixed(1)}, ${(ik.by - 58).toFixed(1)})`);
    elbowHudGroup?.setAttribute('transform', `translate(${ik.ex.toFixed(1)}, ${ik.ey.toFixed(1)})`);
    wristHudGroup?.setAttribute('transform', `translate(${ik.tx.toFixed(1)}, ${ik.ty.toFixed(1)})`);
    if (baseAngleText) baseAngleText.textContent = normDeg(ik.shoulder);
    if (elbowAngleText) elbowAngleText.textContent = normDeg(ik.elbow - ik.shoulder);

    const isWriting = p > 0.02 && p < 0.235 && dp > 0.0003;
    if (nibGlow) {
      nibGlow.style.opacity = isWriting ? '1' : armExitT > 0.2 ? '0' : '0.68';
    }
    if (isWriting && active) {
      const vx = (nibTargetX - lastNib.x) / Math.max(0.016, dt);
      spawnSparks(nibTargetX, nibTargetY, isLowEnd ? 2 : 4, vx);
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

    // Camera zooms onto the TOP-RIGHT overhead angle of the keyboard matching DepartmentsSection's optic-bay slot!
    const restScale = lerp(1.0, 0.90, openT);
    const zoomTargetScale = isMobile ? 2.15 : 2.65;
    const bayScale = m.bayScale;
    const scaleAfterZoom = lerp(restScale, zoomTargetScale, maxZoomT);
    const scaleLap = lerp(scaleAfterZoom, bayScale, bayT);

    // Zero-thrash cached exact target matching DepartmentsSection's TNV OPTIC-BAY seam!
    const baseNaturalCenterY = height * 0.5 + (m.lidH * 0.5 + 12 + m.baseH * 0.5);
    const bayShiftX = m.targetRightEdgeX - width * 0.5 - m.baseW * 0.5 * bayScale;
    const bayShiftY = m.targetBaseCenterY - (height * 0.5 + (baseNaturalCenterY - height * 0.5) * bayScale);
    const shiftX = lerp(0, bayShiftX, bayT) + smoothPX * (isMobile ? 0 : -4) * bayT;
    const shiftY = lerp(0, bayShiftY, bayT) + smoothPY * (isMobile ? 0 : -2) * bayT;

    const floatY = Math.sin(performance.now() * 0.0014) * 4.5 * openT * (1 - maxZoomT) * (1 - bayT);
    const laptopOpacity = 1 - smooth(0.42, 0.88, maxZoomT);
    laptopStage.style.opacity = laptopOpacity.toFixed(3);
    laptopStage.style.visibility = laptopOpacity <= 0.01 ? 'hidden' : 'visible';
    laptopStage.style.transform = `perspective(1550px) translate3d(${shiftX.toFixed(1)}px, ${(shiftY + floatY).toFixed(1)}px, 0) scale(${scaleLap.toFixed(3)}) rotateY(${tiltY.toFixed(2)}deg) rotateX(${tiltX.toFixed(2)}deg) rotateZ(${tiltZ.toFixed(2)}deg)`;

    // Keep display lid PHYSICALLY ATTACHED to the hinge & keyboard (never detached!)
    // while showing its dark glossy lower glass + bottom-right "Our Departments." title.
    if (laptopLid) {
      laptopLid.style.opacity = '1';
      laptopLid.style.transform = 'translate3d(0, 0, 0)';
    }

    if (lidDeptTitle) {
      const titleOp = smooth(0.45, 0.92, bayT);
      const titleY = lerp(12, 0, easeOutCubic(titleOp));
      lidDeptTitle.style.opacity = titleOp.toFixed(3);
      lidDeptTitle.style.transform = `translate3d(0, ${titleY.toFixed(1)}px, 0)`;
    }

    // Flatten keyboard deck smoothly from 62deg tilted laptop angle -> 0deg crisp overhead TNV OPTIC-BAY plane!
    if (laptopBase) {
      const baseRotX = lerp(90 - openT * 28, 0, bayT);
      laptopBase.style.transform = `rotateX(${baseRotX.toFixed(2)}deg)`;
      laptopBase.style.pointerEvents = openT > 0.4 ? 'auto' : 'none';
    }

    // Stage 1 (inside #deptTrack AFTER Our Departments rises!): Slide EMPTY Optical Disc Tray cleanly rightward!
    if (opticTray) {
      const txPct = lerp(-100, 0, trayT);
      opticTray.style.opacity = smooth(0.01, 0.14, trayT).toFixed(3);
      opticTray.style.transform = `translate3d(${txPct.toFixed(2)}%, 0, 0)`;
      opticTray.style.visibility = trayT <= 0.005 ? 'hidden' : 'visible';
      opticTray.style.pointerEvents = trayT > 0.7 ? 'auto' : 'none';
    }

    // Stage 2: Drop & seat the active department disc cleanly from above, then PLAY (with quick pop on swap!)
    if (trayDisc) {
      const swapDip = swapT > 0 ? Math.sin(swapT * Math.PI) : 0;
      const dOp = smooth(0.04, 0.30, discInsertT) * (1 - swapDip * 0.45);
      const dY = lerp(-128, 0, discInsertT) - swapDip * 26;
      const dRot = lerp(-28, 0, discInsertT) - swapDip * 75;
      const dSc = lerp(0.84, 1.0, discInsertT) * (1 - swapDip * 0.12);
      trayDisc.style.opacity = dOp.toFixed(3);
      trayDisc.style.transform = `translate3d(0, ${dY.toFixed(1)}%, 0) rotate(${dRot.toFixed(1)}deg) scale(${dSc.toFixed(3)})`;
      trayDisc.classList.toggle('is-playing', isDiscPlaying);
      trayDisc.style.pointerEvents = discInsertT > 0.7 ? 'auto' : 'none';
    }

    // ---- Phase 3: Floating Card Queue Flowing RIGHT -> Screen Center -> LEFT (parting softly on zoom!) ----
    queueCards.forEach((card, k) => {
      if (!card) return;
      const delta = k - queuePos;
      if (openT < 0.05) {
        // Hide queued cards until the laptop frame opens!
        card.style.opacity = k === 0 ? '1' : '0';
        card.style.transform = k === 0 ? 'translate3d(0, 0, 2px) scale(1)' : 'translate3d(120%, 0, 0px) scale(0.84)';
        card.style.pointerEvents = k === 0 ? 'auto' : 'none';
        card.style.zIndex = k === 0 ? '20' : '1';
        return;
      }

      const ad = Math.abs(delta);
      const sideFade = ad < 0.08 ? 1 : (1 - smooth(0.05, 0.5, maxZoomT)) * (1 - smooth(0.02, 0.35, bayT));
      if (ad < 0.001) {
        const cardFade = (1 - smooth(0.4, 0.82, maxZoomT)) * (1 - smooth(0.05, 0.55, bayT));
        card.style.opacity = cardFade.toFixed(3);
        card.style.transform = 'translate3d(0%, 0px, 6px) scale(1)';
        card.style.zIndex = '30';
        card.style.pointerEvents = maxZoomT > 0.3 || bayT > 0.2 ? 'none' : 'auto';
        card.style.filter = 'none';
        return;
      }

      if (isMobile) {
        const tx = delta * (110 + maxZoomT * 45);
        const sc = clamp(1 - ad * 0.12, 0.78, 1);
        const op = clamp01(1 - ad * 0.74) * sideFade;
        card.style.transform = `translate3d(${tx.toFixed(1)}%, 0px, 0px) scale(${sc.toFixed(3)})`;
        card.style.opacity = (op * openT).toFixed(3);
      } else {
        const txPct = delta * (98 + maxZoomT * 52);
        const tyPx = -delta * 14;
        const tzPx = Math.max(0, 6 - ad * 2);
        const sc = clamp(1 - ad * 0.14, 0.68, 1);
        const op = (delta > 0 ? clamp01(1 - ad * 0.28) : clamp01(1 - ad * 0.68)) * sideFade;
        card.style.transform = `translate3d(${txPct.toFixed(1)}%, ${tyPx.toFixed(1)}px, ${tzPx.toFixed(1)}px) scale(${sc.toFixed(3)})`;
        card.style.opacity = (op * openT).toFixed(3);
      }
      card.style.zIndex = String(Math.max(1, 30 - Math.round(ad * 8)));
      card.style.pointerEvents = ad < 0.45 && maxZoomT < 0.25 ? 'auto' : 'none';
      card.style.filter = ad > 0.25 ? `brightness(${clamp(1 - ad * 0.22, 0.56, 1).toFixed(2)})` : 'none';
    });

    // ---- Phase 4: Crisp Native-Res Full-Viewport Story Visuals Inside Each Zoomed Screen! ----
    storyLayers.forEach((layer, idx) => {
      if (!layer) return;
      const w = zoomWeights[idx] ?? 0;
      const visOp = smooth(0.32, 0.88, w);
      const lScale = lerp(0.84, 1.0, easeOutCubic(smooth(0.18, 0.95, w)));
      const parX = smoothPX * (isMobile ? 0 : 10) * visOp;
      const parY = smoothPY * (isMobile ? 0 : 8) * visOp;
      layer.style.setProperty('--story-t', visOp.toFixed(4));
      layer.style.opacity = visOp.toFixed(3);
      layer.style.visibility = visOp <= 0.01 ? 'hidden' : 'visible';
      layer.style.pointerEvents = visOp > 0.55 ? 'auto' : 'none';
      layer.style.transform = `translate3d(${parX.toFixed(1)}px, ${parY.toFixed(1)}px, 0) scale(${lScale.toFixed(3)})`;
    });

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
    if (disposed || !active) return;
    const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
    lastTime = now;

    curP += (targetP - curP) * Math.min(1, dt * 11.5);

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

    renderFrame(curP, dt);

    const bayMoving = deptReady
      ? trayLinT < 0.999 || discLinT < 0.999
      : trayLinT > 0.001 || discLinT > 0.001;
    const keepRunning =
      Math.abs(targetP - curP) > 0.0002 ||
      bayMoving ||
      swapT > 0 ||
      sparks.length > 0 ||
      maxActiveHeat > 0.015 ||
      Math.abs(pointerNX - smoothPX) > 0.005 ||
      Math.abs(pointerNY - smoothPY) > 0.005 ||
      curP > 0.22; // Gentle laptop float + story orbital motion
    if (keepRunning) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function wake() {
    if (disposed || !active || rafId) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  measure();
  renderFrame(0, 0.016);

  const ro = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(() => {
        measure();
        renderFrame(curP, 0.016);
      })
    : null;
  if (ro) ro.observe(section);
  window.addEventListener('resize', measure, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!disposed) {
        measure();
        renderFrame(curP, 0.016);
      }
    });
  }

  return {
    update({ p, deptReady: nextReady, pointerX, pointerY, isActive } = {}) {
      if (typeof p === 'number') targetP = clamp01(p);
      if (typeof nextReady === 'boolean') deptReady = nextReady;
      if (typeof pointerX === 'number') pointerNX = clamp(pointerX, -1, 1);
      if (typeof pointerY === 'number') pointerNY = clamp(pointerY, -1, 1);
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
      if (ro) ro.disconnect();
      window.removeEventListener('resize', measure);
    },
  };
}
