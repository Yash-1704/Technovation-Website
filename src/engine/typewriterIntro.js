import '../styles/hero.css';
import '../styles/departments.css';
import '../styles/projects.css';
import '../styles/events.css';
import '../styles/team.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource-variable/manrope';
import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-600.css';
import '@fontsource/space-grotesk/latin-700.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { KEY_ROWS } from '../constants/keyboard';
import {
  isLowEndDevice,
  clamp,
  easeOutCubic,
  easeInOutCubic,
  easeInOutSine,
  smoothstep,
} from '../utils/device';
import { createAudioEngine } from './audioEngine';
import { createZipGeometryController } from './zipGeometry';

gsap.registerPlugin(ScrollTrigger);
window.gsap = gsap;
window.ScrollTrigger = ScrollTrigger;

/**
 * Coordinates the scroll-driven typewriter intro, paper tear, 3D origami flight,
 * progressive V-unzip reveal, hero runway landing, and section navigation.
 */
export function initTypewriterIntro(lenis, callbacks = {}) {
  const { onNeedOrigami, onNeedLegacyGallery } = callbacks;
  const lowEnd = isLowEndDevice();
  const audio = createAudioEngine();

  const track = document.getElementById('introTrack');
  const bgSpaceTech = document.getElementById('bgSpaceTech');
  const deskProps = document.getElementById('deskProps');
  const edgeNote = document.getElementById('edgeNote');
  const assembly = document.getElementById('assembly');
  const twBack = assembly ? assembly.querySelector('.tw-back') : null;
  const twFront = assembly ? assembly.querySelector('.tw-front') : null;
  const paperSlot = assembly ? assembly.querySelector('.paper-slot') : null;
  const paper = document.getElementById('paper');
  const paperBackdrop = document.getElementById('paperBackdrop');
  const bgSideLeft = document.getElementById('bgSideLeft');
  const bgSideRight = document.getElementById('bgSideRight');
  const paperCraftStage = document.getElementById('paperCraftStage');
  const zipCurvedSvg = document.getElementById('zipCurvedSvg');
  const zipSeamPath = document.getElementById('zipSeamPath');
  const zipHalfTop = document.getElementById('zipHalfTop');
  const zipHalfBottom = document.getElementById('zipHalfBottom');
  const zipShadowLeft = document.getElementById('zipShadowLeft');
  const zipShadowRight = document.getElementById('zipShadowRight');
  const zipTapeLeft = document.getElementById('zipTapeLeft');
  const zipTeethLeft = document.getElementById('zipTeethLeft');
  const zipTapeRight = document.getElementById('zipTapeRight');
  const zipTeethRight = document.getElementById('zipTeethRight');
  const launchTrailReveal = document.getElementById('launchTrailReveal');
  const launchTrailPath = document.getElementById('launchTrailPath');
  const zipCurvedTab = document.getElementById('zipCurvedTab');
  const tvRunwayPlane = document.getElementById('tvRunwayPlane');
  const paperBodyEl = document.getElementById('paperBody');
  const mainSiteEl = document.getElementById('mainSite');
  const stageEl = document.getElementById('stage');
  const siteHeaderEl = document.getElementById('siteHeader');
  const tvShellEl = mainSiteEl ? mainSiteEl.querySelector('.tv-shell') : null;
  const tvWorldBackdrop = mainSiteEl ? mainSiteEl.querySelector('.tv-world-backdrop') : null;
  const tvBannerWrap = mainSiteEl ? mainSiteEl.querySelector('.tv-banner-wrap') : null;
  const typedOutput = document.getElementById('typedOutput');
  const cursor = document.getElementById('cursor');
  const scrollCue = document.getElementById('scrollCue');
  const keyOverlay = document.getElementById('keyOverlay');
  const soundToggle = document.getElementById('soundToggle');

  const MANIFESTO = 'TECHNOVATION';

  const trailLen = launchTrailPath && typeof launchTrailPath.getTotalLength === 'function'
    ? launchTrailPath.getTotalLength()
    : 600;
  if (launchTrailReveal) {
    launchTrailReveal.style.strokeDasharray = `${trailLen.toFixed(1)}`;
    launchTrailReveal.style.strokeDashoffset = `${trailLen.toFixed(1)}`;
  }

  const zipGeom = createZipGeometryController({
    zipSeamPath,
    zipShadowLeft,
    zipCurtainLeft: document.getElementById('zipCurtainLeft'),
    zipGrainLeft: document.getElementById('zipGrainLeft'),
    zipTapeLeft,
    zipTeethLeft,
    zipShadowRight,
    zipCurtainRight: document.getElementById('zipCurtainRight'),
    zipGrainRight: document.getElementById('zipGrainRight'),
    zipTapeRight,
    zipTeethRight,
  }, lowEnd);

  const keyNodes = [];
  const charToKeyIndex = new Map();

  function pressVisualKey(char, duration = 105) {
    if (!keyNodes.length) return;
    const lower = (char || ' ').toLowerCase();
    const idx = charToKeyIndex.has(lower)
      ? charToKeyIndex.get(lower)
      : (lower.charCodeAt(0) % keyNodes.length);
    const keyEl = keyNodes[idx];
    keyEl.classList.add('is-pressed');
    clearTimeout(keyEl._releaseTimer);
    keyEl._releaseTimer = setTimeout(() => {
      keyEl.classList.remove('is-pressed');
    }, duration);
  }

  function bindKeyButton(btn, label) {
    const isClear = label === 'CLR' || btn.dataset.key === 'backspace';
    btn.addEventListener('pointerdown', () => {
      audio.wake();
      if (isClear) {
        pressVisualKey('backspace', 135);
        audio.playClack(false);
        handleInteractiveBackspace();
      } else {
        pressVisualKey(label);
        audio.playClack(false);
        handleInteractiveChar(label.toLowerCase());
      }
    });
    const idx = keyNodes.length;
    keyNodes.push(btn);
    charToKeyIndex.set(label.toLowerCase(), idx);
    if (isClear) {
      charToKeyIndex.set('backspace', idx);
      charToKeyIndex.set('/', idx);
    }
  }

  const existingKeys = keyOverlay ? Array.from(keyOverlay.querySelectorAll('.tw-key')) : [];
  if (existingKeys.length > 0) {
    existingKeys.forEach((btn) => bindKeyButton(btn, (btn.textContent || '').trim()));
  } else if (keyOverlay) {
    KEY_ROWS.forEach((row) => {
      const step = (row.leftEnd - row.leftStart) / (row.labels.length - 1);
      row.labels.forEach((label, i) => {
        const isClear = label === 'CLR';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isClear ? 'tw-key tw-key--clear' : 'tw-key';
        if (isClear) btn.dataset.key = 'backspace';
        btn.textContent = label;
        btn.style.left = `${(row.leftStart + step * i).toFixed(2)}%`;
        btn.style.top = `${row.top}%`;
        keyOverlay.appendChild(btn);
        bindKeyButton(btn, label);
      });
    });
  }

  scrollCue.addEventListener('click', () => {
    const targetY = Math.round((track.offsetHeight - window.innerHeight) * 0.36 * DIVE_START_P);
    if (lenis) {
      lenis.scrollTo(targetY, { duration: 1.15 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  });

  soundToggle.addEventListener('click', () => {
    const next = audio.setEnabled(!audio.isEnabled());
    soundToggle.setAttribute('aria-pressed', String(next));
  });

  let manualPaperOffset = 0;
  let userTypedText = null;

  function nudgePaper(deltaPct) {
    manualPaperOffset = clamp(manualPaperOffset + deltaPct, -60, 60);
    scheduleRender();
  }

  function handleInteractiveChar(ch) {
    if (userTypedText === null) userTypedText = typedOutput.textContent || '';
    userTypedText += ch;
    typedOutput.textContent = userTypedText;
    cursor.style.visibility = 'visible';
  }

  function handleInteractiveBackspace() {
    if (userTypedText === null) userTypedText = typedOutput.textContent || '';
    if (userTypedText.length > 0) {
      const removed = userTypedText[userTypedText.length - 1];
      userTypedText = userTypedText.slice(0, -1);
      typedOutput.textContent = userTypedText;
      if (removed === '\n') nudgePaper(4.5);
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      audio.wake();
      pressVisualKey('backspace', 135);
      audio.playClack(false);
      handleInteractiveBackspace();
      return;
    }

    if (e.key.length === 1 || e.key === 'Enter' || e.key === ' ') {
      if (e.key === ' ') e.preventDefault();
      audio.wake();
      pressVisualKey(e.key === 'Enter' ? '/' : e.key);
      audio.playClack(e.key === 'Enter');
      if (e.key === 'Enter') {
        handleInteractiveChar('\n');
        nudgePaper(-4.5);
      } else {
        handleInteractiveChar(e.key);
      }
    }
  });

  let lastCharCount = 0;
  let lastSoundAt = 0;
  let lastZipTickBucket = -1;
  let hasTorn = false;
  let currentProgress = 0;
  let rafId = 0;
  let cachedScrollable = Math.max(1, track.offsetHeight - window.innerHeight);
  let cachedTrackTop = track.offsetTop;
  let cachedPaperMatch = null;
  let lastPaperMatchP = -1;
  let lastShowCue = null;
  let lastZipVisible = false;
  let lastMainVisible = false;
  window.__origamiBridge = { update: null };

  function updateLayoutCache() {
    cachedScrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    cachedTrackTop = track.offsetTop;
    cachedPaperMatch = null;
    lastPaperMatchP = -1;
  }

  function renderFrame(forcedP) {
    rafId = 0;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const scrollable = cachedScrollable;
    const p = typeof forcedP === 'number'
      ? clamp(forcedP, 0, 1)
      : clamp((scrollY - cachedTrackTop) / scrollable, 0, 1);
    currentProgress = p;

    const showCue = p <= 0.025;
    if (showCue !== lastShowCue) {
      lastShowCue = showCue;
      scrollCue.style.opacity = showCue ? '1' : '0';
      scrollCue.style.pointerEvents = showCue ? 'auto' : 'none';
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isPhone = vw <= 640;
    const isTablet = vw > 640 && vw <= 900;
    const baseScale = isPhone ? 0.96 : (isTablet ? 0.88 : 0.86);
    const endScale = isPhone ? 1.08 : (isTablet ? 1.08 : 1.0);
    const baseY = isPhone ? 6 : (isTablet ? 7 : 6);
    const endY = isPhone ? 12 : (isTablet ? 12 : 14);

    // Phase 1 -> 3: Typewriter zoom, text typing, paper tear & chassis exit
    const swapped = p >= 0.355;
    const zoomT = easeOutCubic(clamp(p / 0.075, 0, 1));
    const preLiftT = easeOutCubic(clamp(p / 0.055, 0, 1));
    const feedT = clamp((p - 0.055) / 0.175, 0, 1);
    const detachRaw = clamp((p - 0.23) / 0.095, 0, 1);
    const detachT = easeInOutCubic(detachRaw);
    const paperCrossFade = 1 - smoothstep(0.32, 0.352, p);

    if (!swapped || assembly.style.opacity !== '0') {
      const scale = baseScale + zoomT * (endScale - baseScale);
      const startY = baseY + zoomT * (endY - baseY);
      if (deskProps) {
        deskProps.style.transform = `translate3d(-50%, -54%, 0) scale(${(baseScale + zoomT * 0.24).toFixed(4)})`;
        deskProps.style.opacity = (1 - zoomT).toFixed(3);
      }

      const preLiftY = 62 - preLiftT * 36;
      const typePaperY = preLiftY - feedT * 8;
      const paperY = clamp(typePaperY - detachT * 18 + manualPaperOffset, -40, 86);
      paper.style.transform = `translate3d(0, ${paperY.toFixed(3)}%, 0)`;
      paper.classList.toggle('is-torn', detachRaw > 0.16);

      const cursorFade = 1 - clamp(detachRaw * 4, 0, 1);
      const cursorActive = (p > 0.035 || userTypedText !== null) && cursorFade > 0.05;
      cursor.style.display = cursorActive ? 'inline-block' : 'none';
      cursor.style.visibility = cursorActive ? 'visible' : 'hidden';
      cursor.style.opacity = cursorFade.toFixed(3);

      const pageScale = scale * (1 + detachT * 0.04);
      const pageY = startY + detachT * 20;
      const chassisSlideT = easeInOutCubic(clamp((detachRaw - 0.06) / 0.80, 0, 1));
      const chassisSlideY = chassisSlideT * 98;
      const chassisOpacity = 1 - smoothstep(0.72, 0.94, detachRaw);
      const chassisTransform = `translate3d(0, ${chassisSlideY.toFixed(2)}vh, 0)`;

      if (twBack && (p > 0 || twBack.style.transform)) {
        twBack.style.transform = chassisTransform;
        twBack.style.opacity = chassisOpacity.toFixed(3);
      }
      if (twFront && (p > 0 || twFront.style.transform)) {
        twFront.style.transform = chassisTransform;
        twFront.style.opacity = chassisOpacity.toFixed(3);
      }
      if (keyOverlay && (p > 0 || keyOverlay.style.transform)) {
        keyOverlay.style.transform = chassisTransform;
        keyOverlay.style.opacity = chassisOpacity.toFixed(3);
      }
      if (paperSlot) {
        paperSlot.classList.toggle('is-detached', detachRaw > 0.16);
      }

      paperBackdrop.style.opacity = '0';
      assembly.style.transform = `translate3d(0, ${pageY.toFixed(3)}vh, 0) scale(${pageScale.toFixed(4)})`;
      paper.style.opacity = swapped ? '0' : paperCrossFade.toFixed(3);
      assembly.style.opacity = swapped ? '0' : paperCrossFade.toFixed(3);
      edgeNote.style.opacity = (1 - zoomT).toFixed(3);
    }

    if (userTypedText === null) {
      const targetChars = Math.floor(feedT * MANIFESTO.length);
      if (targetChars !== lastCharCount) {
        typedOutput.textContent = MANIFESTO.slice(0, targetChars);
        if (targetChars > lastCharCount) {
          const ch = MANIFESTO[targetChars - 1];
          pressVisualKey(ch);
          const now = performance.now();
          if (now - lastSoundAt > 28) {
            audio.playClack(ch === '\n');
            lastSoundAt = now;
          }
        } else {
          pressVisualKey('backspace', 135);
          const now = performance.now();
          if (now - lastSoundAt > 28) {
            audio.playClack(false);
            lastSoundAt = now;
          }
        }
        lastCharCount = targetChars;
      }
    }

    // Phase 4 -> 5: Seamless overlapping crossfade + unified rapid origami morph -> plane flight & V-unzip
    const craftIn = smoothstep(0.312, 0.342, p);
    const settleT = easeInOutCubic(clamp((p - 0.32) / 0.082, 0, 1));
    const morphT = clamp((p - 0.325) / 0.08, 0, 1);
    const fold1 = easeInOutCubic(clamp(morphT / 0.48, 0, 1));
    const fold2 = easeInOutCubic(clamp((morphT - 0.05) / 0.48, 0, 1));
    const fold3 = easeInOutCubic(clamp((morphT - 0.24) / 0.50, 0, 1));
    const fold4 = easeInOutCubic(clamp((morphT - 0.44) / 0.56, 0, 1));
    const flyT = clamp((p - 0.405) / 0.155, 0, 1);

    const curtainInT = smoothstep(0.525, 0.565, p);
    const teethInT = smoothstep(0.54, 0.59, p);
    const tabInT = smoothstep(0.56, 0.60, p);
    const unzipSweepT = easeInOutSine(clamp((p - 0.595) / 0.17, 0, 1));
    const partT = easeInOutCubic(clamp((p - 0.735) / 0.125, 0, 1));
    const heroRevealT = easeOutCubic(clamp((p - 0.61) / 0.23, 0, 1));
    const approachT = easeOutCubic(clamp((p - 0.855) / 0.06, 0, 1));
    const rollT = easeInOutCubic(clamp((p - 0.915) / 0.06, 0, 1));

    let paperMatch = cachedPaperMatch;
    if (paper && p >= 0.27 && p <= 0.35 && Math.abs(p - lastPaperMatchP) > 0.008) {
      const pr = paper.getBoundingClientRect();
      if (pr.width > 10) {
        let fontRatio = 0.0584;
        let trackingRatio = 0.00817;
        if (paperBodyEl) {
          const cs = window.getComputedStyle(paperBodyEl);
          const fPx = parseFloat(cs.fontSize);
          const lsPx = parseFloat(cs.letterSpacing);
          if (!Number.isNaN(fPx) && fPx > 0) fontRatio = fPx / pr.width;
          if (!Number.isNaN(lsPx)) trackingRatio = lsPx / pr.width;
        }
        paperMatch = {
          width: pr.width,
          height: pr.height,
          cx: pr.left + pr.width * 0.5,
          cy: pr.top + pr.height * 0.5,
          fontRatio,
          trackingRatio,
        };
        cachedPaperMatch = paperMatch;
        lastPaperMatchP = p;
      }
    }

    if (p >= 0.03 && typeof onNeedOrigami === 'function') onNeedOrigami();

    if (p >= 0.295 && !hasTorn) {
      hasTorn = true;
      audio.playPaperRip();
    } else if (p < 0.25) {
      hasTorn = false;
    }

    if (unzipSweepT > 0.02 && unzipSweepT < 0.98) {
      const zipBucket = Math.floor(unzipSweepT * 28);
      if (zipBucket !== lastZipTickBucket) {
        lastZipTickBucket = zipBucket;
        audio.playZipperTick();
      }
    } else {
      lastZipTickBucket = -1;
    }

    const isPortrait = vh > vw;
    const splitXSvg = partT * (isPortrait ? 840 : 900);
    const splitYSvg = partT * (isPortrait ? 90 : 140);
    const propShiftXSvg = unzipSweepT * (isPortrait ? 55 : 65) + splitXSvg;
    const propShiftYSvg = unzipSweepT * (isPortrait ? 14 : 20) + splitYSvg;
    const propShiftXPx = (propShiftXSvg / 1000) * vw;
    const propShiftYPx = (propShiftYSvg / 1000) * vh;

    if (bgSpaceTech) {
      const bgEndFade = 1 - smoothstep(0.84, 0.88, p);
      bgSpaceTech.style.opacity = bgEndFade.toFixed(3);
      bgSpaceTech.style.zIndex = curtainInT > 0.01 ? '9' : '1';
      bgSpaceTech.style.transform = (unzipSweepT > 0.001 || partT > 0.001)
        ? 'translate3d(0, 0, 0)'
        : `translate3d(0, ${(-p * 18).toFixed(3)}px, 0)`;
    }

    if (bgSideLeft && (propShiftXPx > 0 || bgSideLeft.style.transform)) {
      bgSideLeft.style.transform = `translate3d(-${propShiftXPx.toFixed(2)}px, -${propShiftYPx.toFixed(2)}px, 0)`;
    }
    if (bgSideRight && (propShiftXPx > 0 || bgSideRight.style.transform)) {
      bgSideRight.style.transform = `translate3d(${propShiftXPx.toFixed(2)}px, ${propShiftYPx.toFixed(2)}px, 0)`;
    }

    let flightPoint = null;
    if (launchTrailPath && flyT > 0.001 && typeof launchTrailPath.getPointAtLength === 'function') {
      const d = flyT * trailLen;
      const pt = launchTrailPath.getPointAtLength(d);
      const pA = launchTrailPath.getPointAtLength(Math.max(0, d - 6));
      const pB = launchTrailPath.getPointAtLength(Math.min(trailLen, d + 6));
      flightPoint = {
        x: (pt.x / 1000) * vw,
        y: (pt.y / 1000) * vh,
        angleRad: Math.atan2(-(pB.y - pA.y) * vh, (pB.x - pA.x) * vw),
      };
    }

    if (paperCraftStage) {
      const stageVisible = craftIn * (1 - smoothstep(0.545, 0.57, p));
      paperCraftStage.style.opacity = stageVisible.toFixed(3);
      if (window.__origamiBridge && typeof window.__origamiBridge.update === 'function') {
        window.__origamiBridge.update({
          visible: stageVisible > 0.005,
          settleT,
          fold1,
          fold2,
          fold3,
          fold4,
          flyT,
          paperMatch,
          flightPoint,
        });
      }
    }

    const svgVisible = smoothstep(0.39, 0.415, p) * (1 - smoothstep(0.85, 0.88, p));
    if (zipCurvedSvg && (svgVisible > 0.002 || lastZipVisible)) {
      lastZipVisible = svgVisible > 0.002;
      zipCurvedSvg.style.opacity = svgVisible.toFixed(3);

      if (lastZipVisible) {
        zipGeom.update(unzipSweepT, isPortrait);
        if (launchTrailReveal) launchTrailReveal.style.strokeDashoffset = (trailLen * (1 - flyT)).toFixed(2);
        if (launchTrailPath) launchTrailPath.style.opacity = (1 - smoothstep(0.555, 0.595, p)).toFixed(3);

        const shadowAlpha = smoothstep(0.02, 0.16, unzipSweepT) * (1 - smoothstep(0.75, 1.0, partT));
        if (zipShadowLeft) zipShadowLeft.style.opacity = shadowAlpha.toFixed(3);
        if (zipShadowRight) zipShadowRight.style.opacity = shadowAlpha.toFixed(3);

        const teethAlpha = teethInT * (1 - smoothstep(0.8, 1.0, partT));
        if (zipTapeLeft) zipTapeLeft.style.opacity = teethAlpha.toFixed(3);
        if (zipTeethLeft) zipTeethLeft.style.opacity = teethAlpha.toFixed(3);
        if (zipTapeRight) zipTapeRight.style.opacity = teethAlpha.toFixed(3);
        if (zipTeethRight) zipTeethRight.style.opacity = teethAlpha.toFixed(3);

        if (zipHalfTop) {
          zipHalfTop.style.opacity = curtainInT.toFixed(3);
          zipHalfTop.setAttribute('transform', `translate(-${splitXSvg.toFixed(2)} -${splitYSvg.toFixed(2)})`);
        }
        if (zipHalfBottom) {
          zipHalfBottom.style.opacity = curtainInT.toFixed(3);
          zipHalfBottom.setAttribute('transform', `translate(${splitXSvg.toFixed(2)} ${splitYSvg.toFixed(2)})`);
        }
      }
    }

    if (zipCurvedTab && zipSeamPath) {
      const tabExitT = smoothstep(0.755, 0.79, p);
      const tabOpacity = tabInT * (1 - tabExitT);
      if (tabOpacity > 0.01 || zipCurvedTab.style.opacity !== '0') {
        zipCurvedTab.style.opacity = tabOpacity > 0.01 ? tabOpacity.toFixed(3) : '0';
        if (tabOpacity > 0.01 && typeof zipSeamPath.getPointAtLength === 'function') {
          const d = clamp(unzipSweepT, 0, 1) * zipGeom.seamLen;
          const pA = zipSeamPath.getPointAtLength(Math.max(0, d - 6));
          const pB = zipSeamPath.getPointAtLength(Math.min(zipGeom.seamLen, d + 6));
          const pt = zipSeamPath.getPointAtLength(d);
          const px = (pt.x / 1000) * vw;
          const py = (pt.y / 1000) * vh;
          const entryOffsetY = (1 - tabInT) * -28;
          const exitOffsetY = tabExitT * 68;
          const tabScale = 0.72 + tabInT * 0.28;
          const ang = (Math.atan2((pB.y - pA.y) * vh, (pB.x - pA.x) * vw) * 180 / Math.PI) - 90;
          zipCurvedTab.style.transform = `translate3d(${px.toFixed(1)}px, ${(py + entryOffsetY + exitOffsetY).toFixed(1)}px, 0) translate(-50%, -21%) rotate(${ang.toFixed(1)}deg) scale(${tabScale.toFixed(3)})`;
        }
      }
    }

    const mainVisible = curtainInT > 0.15;
    if (!mainVisible && siteHeaderEl) {
      siteHeaderEl.classList.remove('is-visible');
      document.body.classList.remove('is-header-active');
    }
    if (mainSiteEl && (mainVisible || lastMainVisible)) {
      lastMainVisible = mainVisible;
      if (!mainVisible || currentExitT <= 0.001) {
        mainSiteEl.style.opacity = mainVisible ? '1' : '0';
      }
      mainSiteEl.style.clipPath = 'none';
      mainSiteEl.style.pointerEvents = partT > 0.45 ? 'auto' : 'none';
      mainSiteEl.classList.toggle('is-revealed', unzipSweepT > 0.08);
      if (siteHeaderEl) {
        const headerVisible = partT > 0.72;
        siteHeaderEl.classList.toggle('is-visible', headerVisible);
        document.body.classList.toggle('is-header-active', headerVisible && !siteHeaderEl.classList.contains('is-hidden'));
      }

      if (mainVisible) {
        if (tvShellEl && currentExitT <= 0.001) {
          const revealY = (1 - heroRevealT) * 16;
          const revealScale = 0.962 + heroRevealT * 0.038;
          tvShellEl.style.transform = `translate3d(0, ${revealY.toFixed(2)}px, 0) scale(${revealScale.toFixed(4)})`;
          tvShellEl.style.opacity = '1';
        }
        if (tvBannerWrap && currentExitT <= 0.001) {
          tvBannerWrap.style.transform = '';
        }

        // Paper airplane glides in from outer right and lands directly in the "." dot position above "i"
        const flyInT = easeInOutCubic(clamp((p - 0.835) / 0.115, 0, 1));
        if (tvRunwayPlane) {
          tvRunwayPlane.style.opacity = smoothstep(0.835, 0.865, p).toFixed(3);
          const outerDX = Math.max(240, vw * 0.34);
          const outerDY = -Math.max(100, vh * 0.16);
          const flyDX = outerDX * (1 - flyInT);
          const flyDY = outerDY * (1 - flyInT) - Math.sin(flyInT * Math.PI) * 26;
          const planeRot = -18 * (1 - flyInT) - 6 * flyInT;
          const planeScale = 1.24 - flyInT * 0.24;
          tvRunwayPlane.style.transform = `translate3d(${flyDX.toFixed(2)}px, ${flyDY.toFixed(2)}px, 0) rotate(${planeRot.toFixed(2)}deg) scale(${planeScale.toFixed(3)})`;
          tvRunwayPlane.classList.toggle('is-landed', flyInT >= 0.96);
        }
      }
    }
  }

  const DIVE_START_P = 0.84;
  const HERO_REST_P = 0.975 * DIVE_START_P;

  let currentExitT = 0;
  let lastHeaderScrollY = window.scrollY;
  let suppressHeaderNav = false;

  const DETAIL_OVERLAY_SELECTOR = [
    '.leg-section.is-project-open',
    '#deptPage',
    '#projectFolderModal',
    '#eventTicketModal',
    '#teamCandidatePage',
    '.proj-add-modal',
  ].join(', ');

  function updateHeaderScrollState() {
    if (!siteHeaderEl) return;
    const isBelowHero = currentExitT > 0.08 && currentProgress >= 0.96;
    siteHeaderEl.classList.toggle('is-below-hero', isBelowHero);
    const hasOpenOverlay = Boolean(document.querySelector(DETAIL_OVERLAY_SELECTOR));
    const y = window.scrollY;
    if (hasOpenOverlay) {
      siteHeaderEl.classList.add('is-hidden');
    } else if (!isBelowHero) {
      suppressHeaderNav = false;
      siteHeaderEl.classList.remove('is-hidden');
    } else if (suppressHeaderNav) {
      siteHeaderEl.classList.add('is-hidden');
    } else if (y - lastHeaderScrollY > 4) {
      siteHeaderEl.classList.add('is-hidden');
    } else if (lastHeaderScrollY - y > 24) {
      siteHeaderEl.classList.remove('is-hidden');
    }
    if (!hasOpenOverlay && !suppressHeaderNav) {
      lastHeaderScrollY = y;
    } else if (suppressHeaderNav && lastHeaderScrollY - y > 28) {
      suppressHeaderNav = false;
      siteHeaderEl.classList.remove('is-hidden');
      lastHeaderScrollY = y;
    }
    document.body.classList.toggle(
      'is-header-active',
      siteHeaderEl.classList.contains('is-visible') && !siteHeaderEl.classList.contains('is-hidden')
    );
  }

  window.addEventListener('scroll', updateHeaderScrollState, { passive: true });

  const headerOverlayObs = new MutationObserver(() => {
    updateHeaderScrollState();
  });
  headerOverlayObs.observe(document.body, { childList: true, subtree: false });
  const legacySecNode = document.getElementById('legacySection');
  if (legacySecNode) {
    headerOverlayObs.observe(legacySecNode, { attributes: true, attributeFilter: ['class'] });
  }

  function applyHeroExit(t) {
    currentExitT = clamp(t, 0, 1);
    updateHeaderScrollState();
    if (!mainSiteEl) return;

    if (currentExitT <= 0.001) {
      if (stageEl) {
        stageEl.style.opacity = '1';
        stageEl.style.visibility = '';
        stageEl.style.pointerEvents = '';
        stageEl.style.background = '';
      }
      if (tvWorldBackdrop) {
        tvWorldBackdrop.style.opacity = '';
        tvWorldBackdrop.style.transform = '';
      }
      if (tvShellEl) {
        tvShellEl.style.transform = 'translate3d(0, 0px, 0) scale(1)';
        tvShellEl.style.opacity = '1';
      }
      if (mainSiteEl && currentProgress >= 0.99) {
        mainSiteEl.style.opacity = '1';
        mainSiteEl.style.pointerEvents = 'auto';
      }
      return;
    }

    // Simple smooth recede & crossfade transition into the next section
    const exitEase = easeInOutCubic(currentExitT);

    if (tvShellEl) {
      tvShellEl.style.opacity = (1 - smoothstep(0.02, 0.70, currentExitT)).toFixed(3);
      tvShellEl.style.transform = `translate3d(0, ${(-exitEase * 48).toFixed(2)}px, 0) scale(${(1 - exitEase * 0.045).toFixed(4)})`;
    }

    if (tvWorldBackdrop) {
      tvWorldBackdrop.style.opacity = (1 - smoothstep(0.10, 0.78, currentExitT)).toFixed(3);
      tvWorldBackdrop.style.transform = `scale(${(1 + exitEase * 0.03).toFixed(4)})`;
    }

    if (stageEl) {
      const stageFade = 1 - smoothstep(0.32, 0.88, currentExitT);
      stageEl.style.opacity = stageFade.toFixed(3);
      stageEl.style.background = currentExitT > 0.35 ? 'transparent' : '';
      stageEl.style.visibility = currentExitT >= 0.96 ? 'hidden' : 'visible';
      stageEl.style.pointerEvents = currentExitT >= 0.55 ? 'none' : 'auto';
    }

    if (mainSiteEl) {
      mainSiteEl.style.pointerEvents = currentExitT >= 0.55 ? 'none' : 'auto';
    }
  }

  function scheduleRender() {
    if (!rafId) rafId = requestAnimationFrame(() => renderFrame(currentProgress));
  }

  let heroDwellArmed = true;
  let heroDwellUntil = 0;
  let heroBypassDwell = false;

  const scrollState = { p: 0 };
  gsap.to(scrollState, {
    p: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: lenis ? 0.35 : 0.75,
      invalidateOnRefresh: true,
    },
    onUpdate: () => {
      if (userTypedText === null) manualPaperOffset = 0;
      const introP = clamp(scrollState.p / DIVE_START_P, 0, 1);
      const diveT = clamp((scrollState.p - DIVE_START_P) / (1 - DIVE_START_P), 0, 1);

      renderFrame(introP);
      applyHeroExit(diveT);
    },
  });

  // Arrest downward momentum briefly when arriving at the Hero section so fast scrolling
  // from the typewriter intro plays the full Hero reveal instead of plunging directly through the Arc Reactor.
  window.addEventListener(
    'wheel',
    (e) => {
      if (heroBypassDwell || e.deltaY <= 0) return;
      const now = performance.now();
      const heroSettleY = Math.round(cachedTrackTop + cachedScrollable * HERO_REST_P);
      if (heroDwellArmed && currentProgress >= 0.93 && window.scrollY <= heroSettleY + window.innerHeight * 0.25) {
        heroDwellArmed = false;
        heroDwellUntil = now + 950;
        e.preventDefault();
        scrollToHomepage(true);
        return;
      }
      if (now < heroDwellUntil) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  window.addEventListener(
    'scroll',
    () => {
      if (currentProgress < 0.85) {
        heroDwellArmed = true;
        heroDwellUntil = 0;
      }
    },
    { passive: true }
  );

  window.addEventListener('resize', () => {
    const wasAtHero = (currentProgress >= 0.96 && currentExitT <= 0.05) || window.location.hash === '#mainSite';
    updateLayoutCache();
    ScrollTrigger.refresh();
    if (wasAtHero) {
      applyHeroExit(0);
      scrollToHomepage(false);
      renderFrame(0.975);
      requestAnimationFrame(() => {
        updateLayoutCache();
        scrollToHomepage(false);
        renderFrame(0.975);
      });
    } else {
      scheduleRender();
    }
  }, { passive: true });

  function scrollToTarget(target, smooth = true, hideNavOnArrival = false) {
    heroBypassDwell = true;
    suppressHeaderNav = hideNavOnArrival;
    if (hideNavOnArrival && siteHeaderEl) {
      siteHeaderEl.classList.add('is-hidden');
      document.body.classList.remove('is-header-active');
    }
    setTimeout(() => {
      heroBypassDwell = false;
      lastHeaderScrollY = window.scrollY;
    }, 900);
    if (lenis) {
      lenis.scrollTo(target, { immediate: !smooth });
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: smooth ? 'smooth' : 'auto' });
    } else if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    }
  }

  function scrollToHomepage(smooth = true) {
    scrollToTarget(Math.max(0, Math.round(cachedTrackTop + cachedScrollable * HERO_REST_P)), smooth);
  }

  document.querySelectorAll('a[href="#mainSite"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      scrollToHomepage(true);
      history.replaceState(null, '', '#mainSite');
    });
  });

  document.querySelectorAll('a[href="#introTrack"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      scrollToTarget(0, true);
      history.replaceState(null, '', '#introTrack');
    });
  });

  function getDeptTargetY() {
    const deptTrack = document.getElementById('deptTrack');
    const deptEl = document.getElementById('departmentsSection');
    if (deptTrack) {
      return Math.round(deptTrack.offsetTop + window.innerHeight * 1.15);
    }
    return deptEl || 0;
  }

  function getProjTargetY() {
    const projTrack = document.getElementById('projectsTrack');
    const projEl = document.getElementById('projectsSection');
    if (projTrack) {
      return Math.round(projTrack.offsetTop + window.innerHeight * 0.24);
    }
    return projEl || 0;
  }

  document.querySelectorAll('a[href="#departmentsSection"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      scrollToTarget(getDeptTargetY(), true, true);
      history.replaceState(null, '', '#departmentsSection');
    });
  });

  document.querySelectorAll('a[href="#projectsSection"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      scrollToTarget(getProjTargetY(), true, true);
      history.replaceState(null, '', '#projectsSection');
    });
  });

  function getEventsTargetY() {
    const evTrack = document.getElementById('eventsTrack');
    const evEl = document.getElementById('eventsSection');
    if (evTrack) {
      return Math.round(evTrack.offsetTop + window.innerHeight * 0.22);
    }
    return evEl || 0;
  }

  function getLegacyTargetY() {
    const legTrack = document.getElementById('legacyTrack');
    const legEl = document.getElementById('legacySection');
    if (legTrack) {
      return Math.round(legTrack.offsetTop + window.innerHeight * 0.24);
    }
    return legEl || 0;
  }

  document.querySelectorAll('a[href="#eventsSection"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      scrollToTarget(getEventsTargetY(), true, true);
      history.replaceState(null, '', '#eventsSection');
    });
  });

  document.querySelectorAll('a[href="#legacySection"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof onNeedLegacyGallery === 'function') onNeedLegacyGallery();
      scrollToTarget(getLegacyTargetY(), true, true);
      history.replaceState(null, '', '#legacySection');
    });
  });

  document.querySelectorAll('a[href="#teamSection"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof onNeedTeamGallery === 'function') onNeedTeamGallery();
      const teamEl = document.getElementById('teamSection');
      if (teamEl) {
        scrollToTarget(teamEl, true, true);
        history.replaceState(null, '', '#teamSection');
      }
    });
  });

  const deptTrackEl = document.getElementById('deptTrack');
  const deptObserverEl = document.getElementById('departmentsSection');
  const projTrackEl = document.getElementById('projectsTrack');
  const projObserverEl = document.getElementById('projectsSection');
  const evTrackEl = document.getElementById('eventsTrack');
  const evObserverEl = document.getElementById('eventsSection');
  const legacyTrackEl = document.getElementById('legacyTrack');
  const legacyObserverEl = document.getElementById('legacySection');
  const teamObserverEl = document.getElementById('teamSection');

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion) {
    if (deptTrackEl && deptObserverEl) {
      const deptShell = deptObserverEl.querySelector('.dept-shell');
      const deptHeading = deptObserverEl.querySelector('.dept-heading');
      const deptItems = deptObserverEl.querySelectorAll('.dept-item');
      const deptPlaques = deptObserverEl.querySelectorAll('.dept-name-box');
      const driftAmp = lowEnd ? 18 : 34;
      const headAmp = lowEnd ? 10 : 20;

      const deptTl = gsap.timeline({
        scrollTrigger: {
          trigger: deptTrackEl,
          start: 'top top',
          end: 'bottom bottom',
          scrub: lenis ? 0.45 : 0.85,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const centered = (self.progress - 0.56) * 1.25;
            const offset = centered * driftAmp;
            deptObserverEl.style.setProperty('--dept-head-y', `${(-centered * headAmp).toFixed(1)}px`);
            deptObserverEl.style.setProperty('--dept-drift-a', `${(-offset).toFixed(1)}px`);
            deptObserverEl.style.setProperty('--dept-drift-b', `${offset.toFixed(1)}px`);
          },
        },
      });

      deptTl.fromTo(deptObserverEl,
        { opacity: 0 },
        { opacity: 1, duration: 0.24, ease: 'power2.out' },
        0.12
      );

      if (deptShell) {
        deptTl.fromTo(deptShell,
          { y: 42, scale: 0.96, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.28, ease: 'power3.out' },
          0.14
        );
      }
      if (deptHeading) {
        deptTl.fromTo(deptHeading,
          { y: 22, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.22, ease: 'power3.out' },
          0.18
        );
      }
      if (deptItems.length) {
        deptTl.fromTo(deptItems,
          { y: lowEnd ? 34 : 52, opacity: 0 },
          { y: 0, opacity: 1, stagger: 0.045, duration: 0.24, ease: 'power3.out' },
          0.22
        );
      }
      if (deptPlaques.length) {
        deptTl.fromTo(deptPlaques,
          { y: 10, opacity: 0 },
          { y: 0, opacity: 1, stagger: 0.035, duration: 0.16, ease: 'power2.out' },
          0.30
        );
      }
      if (deptShell) {
        deptTl.to(deptShell,
          { y: -28, scale: 0.965, opacity: 0, duration: 0.16, ease: 'power2.in', immediateRender: false },
          0.84
        );
      }
    }

    if (projTrackEl && projObserverEl) {
      const projCabinet = projObserverEl.querySelector('.proj-cabinet');
      const projFolders = projObserverEl.querySelectorAll('.proj-folder');

      const projTl = gsap.timeline({
        scrollTrigger: {
          trigger: projTrackEl,
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: lenis ? 0.55 : 0.9,
          invalidateOnRefresh: true,
        },
      });

      if (projCabinet) {
        projTl.fromTo(projCabinet,
          { y: 36, scale: 0.96, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.24, ease: 'power2.out' },
          0.02
        );
      }
      if (projFolders.length) {
        projTl.fromTo(projFolders,
          { y: lowEnd ? 30 : 46, opacity: 0 },
          { y: 0, opacity: 1, stagger: 0.04, duration: 0.24, ease: 'power3.out' },
          0.08
        );
      }
      if (projCabinet) {
        projTl.to(projCabinet,
          { y: -24, scale: 0.965, opacity: 0, duration: 0.16, ease: 'power2.in', immediateRender: false },
          0.84
        );
      }
    }

    if (evTrackEl && evObserverEl) {
      const evTicketStack = evObserverEl.querySelector('.ev-ticket-stack');
      const evChrome = evObserverEl.querySelectorAll('.ev-header, .ev-footer, .ev-arrow-btn');

      const evTl = gsap.timeline({
        scrollTrigger: {
          trigger: evTrackEl,
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: lenis ? 0.55 : 0.9,
          invalidateOnRefresh: true,
        },
      });

      if (evTicketStack) {
        evTl.fromTo(evTicketStack,
          { y: lowEnd ? 30 : 48, scale: 0.94, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.30, ease: 'power3.out' },
          0.04
        );
      }
      if (evChrome.length) {
        evTl.fromTo(evChrome,
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, stagger: 0.04, duration: 0.22, ease: 'power2.out' },
          0.10
        );
      }
      if (evTicketStack) {
        evTl.to(evTicketStack,
          { y: -22, scale: 0.96, opacity: 0, duration: 0.16, ease: 'power2.in', immediateRender: false },
          0.84
        );
      }
      if (evChrome.length) {
        evTl.to(evChrome,
          { opacity: 0, duration: 0.14, ease: 'power2.in', immediateRender: false },
          0.84
        );
      }
    }

    if ((legacyTrackEl || legacyObserverEl) && legacyObserverEl) {
      const legVeil = legacyObserverEl.querySelector('.leg-veil');
      const legCanvasWrap = legacyObserverEl.querySelector('.leg-canvas-wrap');
      const legHudEls = legacyObserverEl.querySelectorAll('.leg-wordmark, .leg-controls, .leg-caption, .leg-numbers');

      const legTl = gsap.timeline({
        scrollTrigger: {
          trigger: legacyTrackEl || legacyObserverEl,
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: lenis ? 0.55 : 0.9,
          invalidateOnRefresh: true,
          onEnter: () => {
            if (typeof onNeedLegacyGallery === 'function') onNeedLegacyGallery();
          },
        },
      });

      if (legVeil) {
        legTl.fromTo(legVeil,
          { opacity: 1 },
          { opacity: 0, duration: 0.24, ease: 'power2.out' },
          0.04
        );
      }
      if (legCanvasWrap) {
        legTl.fromTo(legCanvasWrap,
          { scale: lowEnd ? 1.02 : 1.05, y: lowEnd ? 16 : 26, opacity: 0.18 },
          { scale: 1, y: 0, opacity: 1, duration: 0.30, ease: 'power3.out' },
          0.06
        );
      }
      if (legHudEls.length) {
        legTl.fromTo(legHudEls,
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, stagger: 0.05, duration: 0.22, ease: 'power2.out' },
          0.16
        );
      }
      if (legCanvasWrap) {
        legTl.to(legCanvasWrap,
          { scale: 0.97, opacity: 0, duration: 0.16, ease: 'power2.in', immediateRender: false },
          0.84
        );
      }
      if (legHudEls.length) {
        legTl.to(legHudEls,
          { opacity: 0, duration: 0.14, ease: 'power2.in', immediateRender: false },
          0.84
        );
      }
    }

    if (teamObserverEl) {
      const teamVeil = teamObserverEl.querySelector('.team-veil');
      const teamWireStage = teamObserverEl.querySelector('.team-wire-stage');
      const teamChromeEls = teamObserverEl.querySelectorAll('.team-header-bar, .team-footer-bar');

      const teamTl = gsap.timeline({
        scrollTrigger: {
          trigger: teamObserverEl,
          start: 'top bottom',
          end: 'top 14%',
          scrub: lenis ? 0.55 : 0.9,
          invalidateOnRefresh: true,
        },
      });

      if (teamVeil) {
        teamTl.fromTo(teamVeil,
          { opacity: 1 },
          { opacity: 0, duration: 0.65, ease: 'power2.out' },
          0
        );
      }
      if (teamWireStage) {
        teamTl.fromTo(teamWireStage,
          { scale: lowEnd ? 0.98 : 0.96, y: lowEnd ? 18 : 34, opacity: 0.15 },
          { scale: 1, y: 0, opacity: 1, duration: 0.78, ease: 'power3.out' },
          0.04
        );
      }
      if (teamChromeEls.length) {
        teamTl.fromTo(teamChromeEls,
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, stagger: 0.08, duration: 0.38, ease: 'power2.out' },
          0.14
        );
      }
    }
  }

  if (window.location.hash === '#mainSite') {
    updateLayoutCache();
    ScrollTrigger.refresh();
    applyHeroExit(0);
    scrollToHomepage(false);
    renderFrame(0.975);
    requestAnimationFrame(() => {
      updateLayoutCache();
      applyHeroExit(0);
      renderFrame(0.975);
    });
  } else if (window.location.hash === '#departmentsSection' && (deptTrackEl || deptObserverEl)) {
    updateLayoutCache();
    renderFrame(1);
    applyHeroExit(1);
    scrollToTarget(getDeptTargetY(), false);
  } else if (window.location.hash === '#projectsSection' && (projTrackEl || projObserverEl)) {
    updateLayoutCache();
    renderFrame(1);
    applyHeroExit(1);
    scrollToTarget(getProjTargetY(), false);
  } else if (window.location.hash === '#eventsSection' && (evTrackEl || evObserverEl)) {
    updateLayoutCache();
    renderFrame(1);
    applyHeroExit(1);
    scrollToTarget(getEventsTargetY(), false);
  } else if (window.location.hash === '#legacySection' && (legacyTrackEl || legacyObserverEl)) {
    if (typeof onNeedLegacyGallery === 'function') onNeedLegacyGallery();
    updateLayoutCache();
    renderFrame(1);
    applyHeroExit(1);
    scrollToTarget(getLegacyTargetY(), false);
  } else {
    renderFrame();
  }

  return {
    syncOrigami: () => renderFrame(currentProgress),
  };
}
