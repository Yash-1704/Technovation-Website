import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource-variable/manrope';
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
ScrollTrigger.config({ limitCallbacks: true, ignoreMobileResize: true });

/**
 * Coordinates the scroll-driven typewriter intro, paper tear, 3D origami flight,
 * progressive V-unzip reveal, hero runway landing, and section navigation.
 */
export function initTypewriterIntro(lenis, callbacks = {}) {
  const { onNeedOrigami, onNeedLegacyGallery } = callbacks;
  const lowEnd = isLowEndDevice();
  const scrubMode = (lowEnd || !lenis) ? true : 0.16;
  if (lowEnd && typeof document !== 'undefined') {
    document.documentElement.classList.add('is-low-end');
  }
  const audio = createAudioEngine();

  const track = document.getElementById('introTrack');
  const bgSpaceTech = document.getElementById('bgSpaceTech');
  const deskProps = document.getElementById('deskProps');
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

  // Unified 3D Product-Launch Arc Reactor Hero refs
  const rhStage = document.getElementById('reactorHeroStage');
  const rhCanvasWrap = document.getElementById('reactor3DCanvas');
  const rhAmbientWash = document.getElementById('rhAmbientWash');
  const rhBlastRays = document.getElementById('rhBlastRays');
  const rhBlastRing = document.getElementById('rhBlastRing');
  const rhFlash = document.getElementById('rhFlash');
  const rhBeamFan = document.getElementById('rhBeamFan');
  const rhBeamTop = document.getElementById('rhBeamTop');
  const rhBeamBot = document.getElementById('rhBeamBot');
  const rhWave1 = document.getElementById('rhWave1');
  const rhWave2 = document.getElementById('rhWave2');
  const rhWave3 = document.getElementById('rhWave3');
  const rhAmbientPulse1 = document.getElementById('rhAmbientPulse1');
  const rhAmbientPulse2 = document.getElementById('rhAmbientPulse2');
  const rhCopyInner = rhStage ? rhStage.querySelector('.rh-copy-inner') : null;
  const rhHoloStudio = document.getElementById('rhHoloStudio');
  const rhStudioLight = document.getElementById('rhStudioLight');
  const rhGantryPortal = document.getElementById('rhGantryPortal');
  const rhPortalGlow = document.getElementById('rhPortalGlow');
  const rhHoloGuide = document.getElementById('rhHoloGuide');
  const rhStandbyMeta = document.getElementById('rhStandbyMeta');
  const rhPowerReadout = document.getElementById('rhPowerReadout');
  if (rhStage) {
    document.body.classList.add('has-reactor-hero');
  }
  let reactor3D = null;
  let lastReactorP = 0;
  let lastBeamReveal = 0;
  let rhAnchors = { cx: window.innerWidth * 0.28, cy: window.innerHeight * 0.5, topX: window.innerWidth * 0.34, topY: window.innerHeight * 0.3, botX: window.innerWidth * 0.34, botY: window.innerHeight * 0.7, isMobile: window.innerWidth <= 900, width: window.innerWidth, height: window.innerHeight };

  function updateSeismicBeamSvg(a, p) {
    if (!rhStage) return;
    rhStage.style.setProperty('--rh-cx', `${a.cx.toFixed(1)}px`);
    rhStage.style.setProperty('--rh-cy', `${a.cy.toFixed(1)}px`);
    if (rhAmbientPulse1) {
      rhAmbientPulse1.setAttribute('cx', a.cx.toFixed(1));
      rhAmbientPulse1.setAttribute('cy', a.cy.toFixed(1));
    }
    if (rhAmbientPulse2) {
      rhAmbientPulse2.setAttribute('cx', a.cx.toFixed(1));
      rhAmbientPulse2.setAttribute('cy', a.cy.toFixed(1));
    }

    const coneT = easeOutCubic(clamp((p - 0.52) / 0.17, 0, 1));
    const fanOp = coneT > 0.005 ? clamp(coneT * 0.96, 0, 1) : 0;
    const w = a.width || window.innerWidth;
    const h = a.height || window.innerHeight;

    if (a.isMobile) {
      // Vertical top -> bottom projection cone for phones/tablets
      const reachY = a.topY + (h - a.topY + 40) * coneT;
      const spreadX = Math.max(w * 0.58, 220) * coneT;
      const farLeft = a.cx - spreadX;
      const farRight = a.cx + spreadX;
      if (rhBeamFan) {
        rhBeamFan.setAttribute('fill', 'url(#rhBeamFillMob)');
        rhBeamFan.setAttribute('points', `${a.topX.toFixed(1)},${a.topY.toFixed(1)} ${a.botX.toFixed(1)},${a.botY.toFixed(1)} ${farRight.toFixed(1)},${reachY.toFixed(1)} ${farLeft.toFixed(1)},${reachY.toFixed(1)}`);
        rhBeamFan.setAttribute('opacity', (fanOp * 0.85).toFixed(3));
      }
      if (rhBeamTop) {
        rhBeamTop.setAttribute('x1', a.topX.toFixed(1));
        rhBeamTop.setAttribute('y1', a.topY.toFixed(1));
        rhBeamTop.setAttribute('x2', farLeft.toFixed(1));
        rhBeamTop.setAttribute('y2', reachY.toFixed(1));
        rhBeamTop.setAttribute('opacity', fanOp.toFixed(3));
      }
      if (rhBeamBot) {
        rhBeamBot.setAttribute('x1', a.botX.toFixed(1));
        rhBeamBot.setAttribute('y1', a.botY.toFixed(1));
        rhBeamBot.setAttribute('x2', farRight.toFixed(1));
        rhBeamBot.setAttribute('y2', reachY.toFixed(1));
        rhBeamBot.setAttribute('opacity', fanOp.toFixed(3));
      }
      [rhWave1, rhWave2, rhWave3].forEach((el, i) => {
        if (!el) return;
        const wt = clamp((p - (0.50 + i * 0.036)) / 0.20, 0, 1);
        const we = easeOutCubic(wt);
        const wy = a.cy + we * (h - a.cy + 20);
        const hw = 48 + we * (w * 0.58);
        el.setAttribute('d', `M ${(a.cx - hw).toFixed(1)} ${(wy - 14).toFixed(1)} Q ${a.cx.toFixed(1)} ${(wy + 28).toFixed(1)} ${(a.cx + hw).toFixed(1)} ${(wy - 14).toFixed(1)}`);
        el.setAttribute('stroke-width', (5.0 - i * 1.1).toFixed(1));
        el.setAttribute('opacity', (wt > 0 && wt < 1 ? (1 - we) * 1.0 : 0).toFixed(3));
      });
      return;
    }

    // Desktop left -> right diverging projection cone matching user sketch!
    const reachX = a.topX + (w - a.topX + 80) * coneT;
    const farTopY = a.topY - Math.max(h * 0.34, 210) * coneT;
    const farBotY = a.botY + Math.max(h * 0.34, 210) * coneT;
    if (rhBeamFan) {
      rhBeamFan.setAttribute('fill', 'url(#rhBeamFill)');
      rhBeamFan.setAttribute('points', `${a.topX.toFixed(1)},${a.topY.toFixed(1)} ${reachX.toFixed(1)},${farTopY.toFixed(1)} ${reachX.toFixed(1)},${farBotY.toFixed(1)} ${a.botX.toFixed(1)},${a.botY.toFixed(1)}`);
      rhBeamFan.setAttribute('opacity', fanOp.toFixed(3));
    }
    if (rhBeamTop) {
      rhBeamTop.setAttribute('x1', a.topX.toFixed(1));
      rhBeamTop.setAttribute('y1', a.topY.toFixed(1));
      rhBeamTop.setAttribute('x2', reachX.toFixed(1));
      rhBeamTop.setAttribute('y2', farTopY.toFixed(1));
      rhBeamTop.setAttribute('opacity', fanOp.toFixed(3));
    }
    if (rhBeamBot) {
      rhBeamBot.setAttribute('x1', a.botX.toFixed(1));
      rhBeamBot.setAttribute('y1', a.botY.toFixed(1));
      rhBeamBot.setAttribute('x2', reachX.toFixed(1));
      rhBeamBot.setAttribute('y2', farBotY.toFixed(1));
      rhBeamBot.setAttribute('opacity', fanOp.toFixed(3));
    }
    // Thick aggressive sweeping curved seismic wavefront arcs riding inside the projection cone
    [rhWave1, rhWave2, rhWave3].forEach((el, i) => {
      if (!el) return;
      const wt = clamp((p - (0.50 + i * 0.036)) / 0.20, 0, 1);
      const we = easeOutCubic(wt);
      const wx = a.cx + 32 + we * (w - a.cx);
      const hh = 82 + we * (h * 0.48);
      const bulge = 32 + we * 98;
      el.setAttribute('d', `M ${(wx - bulge * 0.28).toFixed(1)} ${(a.cy - hh).toFixed(1)} Q ${(wx + bulge).toFixed(1)} ${a.cy.toFixed(1)} ${(wx - bulge * 0.28).toFixed(1)} ${(a.cy + hh).toFixed(1)}`);
      el.setAttribute('stroke-width', (5.4 - i * 1.3).toFixed(1));
      el.setAttribute('opacity', (wt > 0 && wt < 1 ? (1 - we) * 1.0 : 0).toFixed(3));
    });
  }

  if (rhStage && rhCanvasWrap) {
    import('./arcReactor3D')
      .then(({ initArcReactor3D }) => {
        reactor3D = initArcReactor3D(rhCanvasWrap, {
          onAnchors: (a) => {
            rhAnchors = a;
            updateSeismicBeamSvg(a, lastReactorP);
          },
          onReady: () => {
            rhStage.classList.add('has-webgl');
          },
        });
        if (reactor3D) {
          reactor3D.update({ p: lastReactorP, active: currentExitT < 0.92 });
        }
      })
      .catch(() => {});

    window.addEventListener('pointermove', (e) => {
      if (!reactor3D || currentExitT >= 0.92) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      reactor3D.update({ pointerX: nx, pointerY: ny });
    }, { passive: true });
  }

  // Scroll-driven Arc Reactor home stage refs
  const hrStage = document.getElementById('homeReactorStage');
  const hrAssembly = document.getElementById('hrAssembly');
  const hrCoreWrap = document.getElementById('hrCoreWrap');
  const hrRipples = hrStage ? hrStage.querySelector('.hr-ripples') : null;
  const hrBezelRing = document.getElementById('hrBezelRing');
  const hrBloomCircle = document.getElementById('hrBloomCircle');
  const hrPlasma = document.getElementById('hrPlasma');
  const hrCoilGlows = hrStage ? hrStage.querySelectorAll('.hr-coil-glow') : [];
  const hrPowerPct = document.getElementById('hrPowerPct');
  const hrPowerFill = document.getElementById('hrPowerFill');
  const hrStatusLabel = document.getElementById('hrStatusLabel');
  const hrRipple1 = document.getElementById('hrRipple1');
  const hrRipple2 = document.getElementById('hrRipple2');
  const hrRipple3 = document.getElementById('hrRipple3');
  const hrFlash = document.getElementById('hrFlash');
  const hrRays = document.getElementById('hrRays');
  const hrCherenkovRing = document.getElementById('hrCherenkovRing');
  const hrChamberWash = document.getElementById('hrChamberWash');
  const hrBlueprintBg = document.getElementById('hrBlueprintBg');
  const hrConsole = document.getElementById('hrConsole');
  const hrConduit = document.getElementById('hrConduit');
  const hrCoreTemp = document.getElementById('hrCoreTemp');
  const hrContainLabel = document.getElementById('hrContainLabel');
  const hrSegs = hrStage ? Array.from(hrStage.querySelectorAll('.hr-seg')) : [];
  let lastLitSegs = -1;
  const tvReactorO = document.getElementById('tvReactorO');
  if (hrStage && mainSiteEl) {
    mainSiteEl.classList.add('has-home-reactor');
  }

  // Measure #tvReactorO's exact resting (cx, cy, svgWidth) so the home reactor sits ALREADY aligned
  // and shrinks straight in place on the sonic boom instead of moving up!
  let reactorTarget = { cx: window.innerWidth * 0.5, cy: window.innerHeight * 0.40, scale: 0.36 };
  function measureHomeReactorTarget() {
    if (!hrStage || !tvReactorO || !hrCoreWrap) return;
    const prevShellTransform = tvShellEl ? tvShellEl.style.transform : '';
    const prevReactorTransform = tvReactorO.style.transform;
    const prevMainVis = mainSiteEl ? mainSiteEl.style.visibility : '';
    const prevCoreTransform = hrCoreWrap.style.transform;

    if (tvShellEl) tvShellEl.style.transform = 'none';
    tvReactorO.style.transform = 'scale(1) rotate(0deg)';
    if (mainSiteEl) mainSiteEl.style.visibility = 'hidden';
    hrCoreWrap.style.transform = 'none';

    const tr = tvReactorO.getBoundingClientRect();
    const cr = hrCoreWrap.getBoundingClientRect();

    if (tvShellEl) tvShellEl.style.transform = prevShellTransform;
    tvReactorO.style.transform = prevReactorTransform;
    if (mainSiteEl) mainSiteEl.style.visibility = prevMainVis;
    hrCoreWrap.style.transform = prevCoreTransform;

    if (tr.width > 12 && cr.width > 12) {
      const cx = tr.left + tr.width * 0.5;
      const cy = tr.top + tr.height * 0.5;
      // .tv-reactor-svg inside #tvReactorO is width: 114%
      const targetSvgW = tr.width * 1.14;
      reactorTarget = { cx, cy, scale: targetSvgW / cr.width };
      if (hrAssembly) {
        hrAssembly.style.left = `${cx.toFixed(1)}px`;
        hrAssembly.style.top = `${cy.toFixed(1)}px`;
      }
      if (hrRipples) {
        hrRipples.style.left = `${cx.toFixed(1)}px`;
        hrRipples.style.top = `${cy.toFixed(1)}px`;
      }
      if (hrFlash) {
        hrFlash.style.setProperty('--hr-cx', `${cx.toFixed(1)}px`);
        hrFlash.style.setProperty('--hr-cy', `${cy.toFixed(1)}px`);
      }
      if (hrChamberWash) {
        hrChamberWash.style.setProperty('--hr-cx', `${cx.toFixed(1)}px`);
        hrChamberWash.style.setProperty('--hr-cy', `${cy.toFixed(1)}px`);
      }
    }
  }
  measureHomeReactorTarget();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      measureHomeReactorTarget();
      scheduleRender();
    });
  }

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

  if (scrollCue) {
    scrollCue.addEventListener('click', () => {
      const targetRatio = rhStage ? 0.68 : 0.36 * DIVE_START_P;
      const targetY = Math.round((track.offsetHeight - window.innerHeight) * targetRatio);
      if (lenis) {
        lenis.scrollTo(targetY, { duration: 1.25 });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    });
  }

  if (soundToggle) {
    soundToggle.addEventListener('click', () => {
      const next = audio.setEnabled(!audio.isEnabled());
      soundToggle.setAttribute('aria-pressed', String(next));
    });
  }

  let manualPaperOffset = 0;
  let userTypedText = null;

  function nudgePaper(deltaPct) {
    manualPaperOffset = clamp(manualPaperOffset + deltaPct, -60, 60);
    scheduleRender();
  }

  function handleInteractiveChar(ch) {
    if (!typedOutput || !cursor) return;
    if (userTypedText === null) userTypedText = typedOutput.textContent || '';
    userTypedText += ch;
    typedOutput.textContent = userTypedText;
    cursor.style.visibility = 'visible';
  }

  function handleInteractiveBackspace() {
    if (!typedOutput) return;
    if (userTypedText === null) userTypedText = typedOutput.textContent || '';
    if (userTypedText.length > 0) {
      const removed = userTypedText[userTypedText.length - 1];
      userTypedText = userTypedText.slice(0, -1);
      typedOutput.textContent = userTypedText;
      if (removed === '\n') nudgePaper(4.5);
    }
  }

  window.addEventListener('keydown', (e) => {
    if (hrStage || rhStage) return;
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
  let lastIsTorn = false;
  window.__origamiBridge = { update: null };

  function updateLayoutCache() {
    cachedScrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    cachedTrackTop = track.offsetTop;
    cachedPaperMatch = null;
    lastPaperMatchP = -1;
    measureHomeReactorTarget();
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
    if (!rhStage && scrollCue && showCue !== lastShowCue) {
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

    // Unified 3D Product-Launch Arc Reactor Hero (Ra.One x Iron Man inspired)
    if (rhStage) {
      lastReactorP = p;
      const chargeT = clamp((p - 0.32) / 0.18, 0, 1);
      const zoomStudioT = easeInOutCubic(clamp((p - 0.26) / 0.18, 0, 1));
      const flashUp = smoothstep(0.49, 0.535, p);
      const flashDown = 1 - smoothstep(0.535, 0.63, p);
      const flashPeak = flashUp * flashDown;
      const blastT = clamp((p - 0.495) / 0.19, 0, 1);
      const blastEase = easeOutCubic(blastT);
      const washGlow = smoothstep(0.45, 0.535, p) * (1 - smoothstep(0.62, 0.78, p));
      // STRICTLY gated AFTER zoom + left repulsor aim + ignition blast peak!
      const revealT = easeOutCubic(clamp((p - 0.575) / 0.145, 0, 1));
      const copyOp = smoothstep(0.575, 0.62, p);
      const standbyFade = 1 - smoothstep(0.32, 0.42, p);
      lastBeamReveal = revealT;

      if (reactor3D) {
        reactor3D.update({ p });
      }
      updateSeismicBeamSvg(rhAnchors, p);

      // Violent screen-shake punch strictly during aggressive blast!
      const shakeX = Math.sin(p * 340) * flashPeak * 11;
      const shakeY = Math.cos(p * 290) * flashPeak * 8;
      rhStage.style.transform = flashPeak > 0.01
        ? `translate3d(${shakeX.toFixed(1)}px, ${shakeY.toFixed(1)}px, 0)`
        : '';

      if (rhBlastRays) {
        rhBlastRays.style.opacity = clamp(flashPeak * 1.15, 0, 1).toFixed(3);
        rhBlastRays.style.transform = `scale(${(0.28 + blastEase * 1.35).toFixed(3)}) rotate(${(blastT * 18).toFixed(2)}deg)`;
      }
      if (rhBlastRing) {
        rhBlastRing.style.opacity = (blastT > 0 && blastT < 1 ? (1 - blastEase) * 1.0 : 0).toFixed(3);
        rhBlastRing.style.transform = `scale(${(0.25 + blastEase * 7.8).toFixed(3)})`;
      }
      if (rhFlash) {
        rhFlash.style.opacity = clamp(flashPeak * 1.0, 0, 1).toFixed(3);
      }
      if (rhAmbientWash) {
        rhAmbientWash.style.opacity = clamp(washGlow * 0.96, 0, 1).toFixed(3);
      }
      if (rhHoloStudio) {
        // Rack-focus blur & fade down as camera zooms into the gauntlet, then vaporize on reactor blast band!
        const blastClear = 1 - smoothstep(0.49, 0.60, p);
        const studioOp = (1 - zoomStudioT * 0.56) * blastClear;
        const studioBlur = lowEnd ? 0 : (zoomStudioT * 9 + flashPeak * 5);
        const studioScale = 1 + zoomStudioT * 0.16 + flashPeak * 0.05;
        rhHoloStudio.style.opacity = studioOp.toFixed(3);
        rhHoloStudio.style.visibility = studioOp <= 0.005 ? 'hidden' : 'visible';
        rhHoloStudio.style.transform = `scale(${studioScale.toFixed(3)})`;
        rhHoloStudio.style.filter = studioBlur > 0.15 ? `blur(${studioBlur.toFixed(1)}px)` : 'none';

        if (rhStudioLight) {
          // Shift physical bounce light from cool blue gantry glow -> blazing orange core scatter!
          const warmMix = smoothstep(0.36, 0.50, p);
          const r = Math.round(96 + warmMix * (255 - 96));
          const g = Math.round(165 + warmMix * (154 - 165));
          const b = Math.round(250 + warmMix * (69 - 250));
          const alpha = 0.14 + smoothstep(0.10, 0.34, p) * 0.24 + flashPeak * 0.42;
          rhStudioLight.style.setProperty('--rh-light-rgb', `${r}, ${g}, ${b}`);
          rhStudioLight.style.setProperty('--rh-light-a', alpha.toFixed(3));
        }
        // Keep foreground gantry portal lip synchronized with studio & dissolve early during camera zoom!
        if (rhGantryPortal) {
          const lipOp = (1 - smoothstep(0.24, 0.34, p)) * blastClear;
          rhGantryPortal.style.opacity = lipOp.toFixed(3);
          rhGantryPortal.style.visibility = lipOp <= 0.005 ? 'hidden' : 'visible';
          rhGantryPortal.style.transform = `scale(${studioScale.toFixed(3)})`;
        }
        if (rhPortalGlow) {
          const pGlow = smoothstep(0.03, 0.13, p) * (1 - smoothstep(0.22, 0.32, p));
          rhPortalGlow.style.opacity = (0.14 + pGlow * 0.86).toFixed(3);
          rhPortalGlow.style.transform = `translate(-50%, -50%) scale(${(0.88 + pGlow * 0.42).toFixed(3)})`;
        }
      }
      if (rhCopyInner) {
        rhCopyInner.style.setProperty('--rh-reveal', revealT.toFixed(4));
        rhCopyInner.style.setProperty('--rh-copy-op', copyOp.toFixed(3));
      }
      if (rhStandbyMeta) {
        rhStandbyMeta.style.opacity = standbyFade.toFixed(3);
      }
      if (rhHoloGuide) {
        // Hologram interference peaks while Mark I reactor drops through the top guide toward the hand!
        const disturbT = smoothstep(0.08, 0.20, p) * (1 - smoothstep(0.26, 0.34, p));
        const guideFade = 1 - smoothstep(0.26, 0.34, p);
        rhHoloGuide.style.setProperty('--holo-disturb', disturbT.toFixed(3));
        rhHoloGuide.classList.toggle('is-disturbed', disturbT > 0.06);
        rhHoloGuide.style.opacity = guideFade.toFixed(3);
        rhHoloGuide.style.pointerEvents = guideFade > 0.1 ? 'auto' : 'none';
      }
      if (rhPowerReadout) {
        rhPowerReadout.textContent = `${String(Math.round(chargeT * 400)).padStart(3, '0')}%`;
      }
      const isSettled = p >= 0.70;
      rhStage.classList.toggle('is-settled', isSettled);
      if (siteHeaderEl) {
        const headerVisible = p >= 0.70;
        siteHeaderEl.classList.toggle('is-visible', headerVisible);
        document.body.classList.toggle('is-header-active', headerVisible && !siteHeaderEl.classList.contains('is-hidden'));
      }
      return;
    }

    // Scroll-driven Cherenkov-inspired Arc Reactor startup pulse!
    // 1) 0.00-0.14: quiet dark standby  2) 0.14-0.28: coil charge  3) 0.28-0.34: blinding white-hot flash + radial rays
    // 4) 0.33-0.44: collapse into blazing ring + saturated chamber wash  5) 0.36-0.56: in-place dock into Hero #tvReactorO
    if (hrStage) {
      const chargeT = clamp((p - 0.02) / 0.26, 0, 1);
      const flashUp = smoothstep(0.265, 0.305, p);
      const flashDown = 1 - smoothstep(0.305, 0.365, p);
      const flashPeak = flashUp * flashDown;
      const ringIn = smoothstep(0.30, 0.34, p);
      const ringFade = 1 - smoothstep(0.41, 0.49, p);
      const ringGlow = ringIn * ringFade;
      const washGlow = smoothstep(0.28, 0.335, p) * (1 - smoothstep(0.42, 0.50, p));
      const boomT = clamp((p - 0.28) / 0.22, 0, 1);
      const shrinkT = easeInOutCubic(clamp((p - 0.33) / 0.19, 0, 1));
      const heroRevealT = easeOutCubic(clamp((p - 0.34) / 0.18, 0, 1));

      // Loading screen bezel stays upright & clears before Hero; coils/lugs/aperture rotate via CSS!
      if (hrBezelRing) {
        const bezelFade = 1 - smoothstep(0.24, 0.33, p);
        hrBezelRing.style.opacity = bezelFade.toFixed(3);
        hrBezelRing.style.transform = `scale(${(1 + boomT * 0.14).toFixed(3)})`;
      }

      // Sequential pinpoint coil ignition (0 -> 10 coils, bright flare at flash)
      if (hrCoilGlows.length) {
        const litCount = chargeT * hrCoilGlows.length;
        for (let i = 0; i < hrCoilGlows.length; i++) {
          const base = 0.16 + clamp(litCount - i, 0, 1) * 0.84;
          hrCoilGlows[i].style.opacity = clamp(base + flashPeak * 0.35, 0, 1).toFixed(3);
        }
      }

      // Core plasma & bloom stay ominous in standby, explode white-hot at pulse, then match #tvReactorO
      if (hrBloomCircle) {
        const bloomOp = 0.16 + chargeT * 0.76 + flashPeak * 0.36 + ringGlow * 0.22;
        hrBloomCircle.style.opacity = clamp(bloomOp, 0, 1).toFixed(3);
        hrBloomCircle.style.transform = `scale(${(0.86 + chargeT * 0.16 + flashPeak * 0.5).toFixed(3)})`;
      }
      if (hrPlasma) {
        hrPlasma.style.opacity = clamp(0.34 + chargeT * 0.66 + flashPeak * 0.35, 0, 1).toFixed(3);
        hrPlasma.style.transform = `scale(${(0.90 + chargeT * 0.10 + flashPeak * 0.30).toFixed(3)})`;
      }

      // Live power output readout (000% -> 400%)
      const pctVal = Math.round(chargeT * 400);
      if (hrPowerPct) {
        hrPowerPct.textContent = `${String(pctVal).padStart(3, '0')}%`;
      }
      if (hrPowerFill) {
        hrPowerFill.style.transform = `scaleX(${chargeT.toFixed(4)})`;
      }
      if (hrStatusLabel) {
        if (pctVal >= 380) hrStatusLabel.textContent = '400% CAPACITY';
        else if (pctVal >= 20) hrStatusLabel.textContent = 'ENERGIZING';
        else hrStatusLabel.textContent = 'STANDBY';
      }

      // Lower Stark-lab diagnostic console clears BEFORE Hero enters (zero overlap!)
      const litSegs = Math.round(chargeT * hrSegs.length);
      if (litSegs !== lastLitSegs) {
        lastLitSegs = litSegs;
        for (let i = 0; i < hrSegs.length; i++) {
          hrSegs[i].classList.toggle('is-lit', i < litSegs);
        }
      }
      if (hrCoreTemp) {
        const kelvin = Math.round(294 + chargeT * 3126);
        hrCoreTemp.textContent = `${kelvin.toLocaleString('en-US')} K`;
      }
      if (hrContainLabel) {
        hrContainLabel.textContent = pctVal >= 360 ? 'CRITICAL' : (pctVal >= 20 ? 'HOLDING' : 'LOCKED');
      }
      if (hrConduit) {
        hrConduit.style.opacity = (0.24 + chargeT * 0.76).toFixed(3);
      }
      const hudClear = 1 - smoothstep(0.24, 0.33, p);
      if (hrConsole) {
        hrConsole.style.opacity = hudClear.toFixed(3);
        hrConsole.style.transform = `translate3d(-50%, ${(boomT * 64).toFixed(1)}px, 0)`;
      }
      if (hrBlueprintBg) {
        hrBlueprintBg.style.opacity = hudClear.toFixed(3);
      }

      // 1) Sharp blinding white-hot flash burst
      if (hrFlash) {
        hrFlash.style.opacity = clamp(flashPeak * 0.96, 0, 1).toFixed(3);
      }
      // 2) Radial Cherenkov light streaks behind silhouetted HUD cards (clear cleanly before handoff)
      if (hrRays) {
        const rayFade = 1 - smoothstep(0.36, 0.46, p);
        hrRays.style.opacity = clamp((flashPeak * 0.85 + ringGlow * 0.28) * rayFade, 0, 1).toFixed(3);
        hrRays.style.transform = `scale(${(0.32 + boomT * 1.15).toFixed(3)})`;
      }
      // 3) Snappy collapse into intense circular glowing ring hugging the exact reactor bezel
      if (hrCherenkovRing) {
        hrCherenkovRing.style.opacity = ringGlow.toFixed(3);
        const rScale = 1.28 - smoothstep(0.30, 0.355, p) * 0.34 - shrinkT * (1 - reactorTarget.scale);
        hrCherenkovRing.style.transform = `scale(${Math.max(reactorTarget.scale * 0.94, rScale).toFixed(3)})`;
      }
      // 4) Saturated glowing wash flooding the dark chamber (slow decay into Hero!)
      if (hrChamberWash) {
        hrChamberWash.style.opacity = (washGlow * 0.92).toFixed(3);
      }
      // 5) Clean subtle outer shockwave rings
      [hrRipple1, hrRipple2, hrRipple3].forEach((el, i) => {
        if (!el) return;
        const rT = clamp((boomT - i * 0.14) / 0.72, 0, 1);
        const rEase = easeOutCubic(rT);
        el.style.opacity = (rT > 0 && rT < 1 ? (1 - rEase) * 0.78 : 0).toFixed(3);
        el.style.transform = `scale(${(0.5 + rEase * (6.4 + i * 1.15)).toFixed(3)})`;
      });

      // Pure IN-PLACE scale down + subtle recoil punch (ZERO rotation, ZERO X/Y drift!)
      if (hrCoreWrap) {
        const recoil = flashPeak * 0.06;
        const curScale = 1 + chargeT * 0.04 + recoil - shrinkT * (1 - reactorTarget.scale);
        const shakeX = Math.sin(boomT * Math.PI * 10) * flashPeak * 3.0;
        const shakeY = Math.cos(boomT * Math.PI * 8) * flashPeak * 2.0;
        hrCoreWrap.style.transform = `translate3d(${shakeX.toFixed(2)}px, ${shakeY.toFixed(2)}px, 0) scale(${Math.max(reactorTarget.scale, curScale).toFixed(4)})`;
      }

      // ATOMIC SINGLE-REACTOR HANDOFF at p = 0.525 (ZERO frame ever shows both reactors!)
      const handedOff = p >= 0.525;
      hrStage.style.opacity = handedOff ? '0' : '1';
      hrStage.style.visibility = handedOff ? 'hidden' : 'visible';

      // Clear ambient techy cards completely BEFORE Hero elements appear (zero text overlap!)
      if (bgSpaceTech) {
        bgSpaceTech.style.opacity = hudClear.toFixed(3);
        bgSpaceTech.style.zIndex = '3';
      }
      if (bgSideLeft) {
        bgSideLeft.style.transform = `translate3d(${(-boomT * 110).toFixed(1)}px, 0, 0)`;
      }
      if (bgSideRight) {
        bgSideRight.style.transform = `translate3d(${(boomT * 110).toFixed(1)}px, 0, 0)`;
      }
      if (paperBackdrop) paperBackdrop.style.opacity = '0';
      if (zipCurvedSvg) zipCurvedSvg.style.opacity = '0';
      if (zipCurvedTab) zipCurvedTab.style.opacity = '0';
      if (paperCraftStage) paperCraftStage.style.opacity = '0';

      // Hero elements emerge cleanly AFTER intro HUD clears, orbiting the SINGLE reactor!
      const mainVisible = p >= 0.34;
      if (mainSiteEl && (mainVisible || lastMainVisible)) {
        lastMainVisible = mainVisible;
        if (!mainVisible || currentExitT <= 0.001) {
          mainSiteEl.style.opacity = mainVisible ? heroRevealT.toFixed(3) : '0';
        }
        mainSiteEl.style.clipPath = 'none';
        mainSiteEl.style.pointerEvents = p >= 0.525 ? 'auto' : 'none';
        mainSiteEl.classList.toggle('is-revealed', p >= 0.36);
        mainSiteEl.classList.toggle('is-reactor-aligned', handedOff);
        if (siteHeaderEl) {
          const headerVisible = p >= 0.53;
          siteHeaderEl.classList.toggle('is-visible', headerVisible);
          document.body.classList.toggle('is-header-active', headerVisible && !siteHeaderEl.classList.contains('is-hidden'));
        }
        if (tvShellEl && currentExitT <= 0.001) {
          const boomPop = 0.94 + heroRevealT * 0.06;
          tvShellEl.style.transform = `translate3d(0, 0, 0) scale(${boomPop.toFixed(4)})`;
          tvShellEl.style.opacity = '1';
        }
        if (tvRunwayPlane) {
          const flyInT = easeInOutCubic(clamp((p - 0.525) / 0.14, 0, 1));
          tvRunwayPlane.style.opacity = smoothstep(0.525, 0.56, p).toFixed(3);
          const outerDX = Math.max(220, vw * 0.30);
          const outerDY = -Math.max(90, vh * 0.14);
          tvRunwayPlane.style.transform = `translate3d(${(outerDX * (1 - flyInT)).toFixed(2)}px, ${(outerDY * (1 - flyInT) - Math.sin(flyInT * Math.PI) * 20).toFixed(2)}px, 0) rotate(${(-16 * (1 - flyInT) - 6 * flyInT).toFixed(2)}deg) scale(${(1.2 - flyInT * 0.2).toFixed(3)})`;
          tvRunwayPlane.classList.toggle('is-landed', flyInT >= 0.96);
        }
      }
      return;
    }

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
      const isTornNow = detachRaw > 0.16;
      if (isTornNow !== lastIsTorn) {
        lastIsTorn = isTornNow;
        paper.classList.toggle('is-torn', isTornNow);
        if (paperSlot) paperSlot.classList.toggle('is-detached', isTornNow);
      }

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

      paperBackdrop.style.opacity = '0';
      assembly.style.transform = `translate3d(0, ${pageY.toFixed(3)}vh, 0) scale(${pageScale.toFixed(4)})`;
      paper.style.opacity = swapped ? '0' : paperCrossFade.toFixed(3);
      assembly.style.opacity = swapped ? '0' : paperCrossFade.toFixed(3);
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
    if (!paperMatch && paper && p >= 0.25 && p <= 0.35) {
      const pr = paper.getBoundingClientRect();
      if (pr.width > 10) {
        paperMatch = {
          width: pr.width,
          height: pr.height,
          cx: pr.left + pr.width * 0.5,
          cy: pr.top + pr.height * 0.5,
          fontRatio: 0.0584,
          trackingRatio: 0.00817,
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
    const isMobileViewport = window.innerWidth <= 768;
    siteHeaderEl.classList.toggle('is-below-hero', isBelowHero);
    const hasOpenOverlay = Boolean(document.querySelector(DETAIL_OVERLAY_SELECTOR));
    const y = window.scrollY;
    if (hasOpenOverlay) {
      siteHeaderEl.classList.add('is-hidden');
    } else if (isMobileViewport) {
      suppressHeaderNav = false;
      siteHeaderEl.classList.remove('is-hidden');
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
    const isHeaderActive =
      siteHeaderEl.classList.contains('is-visible') && !siteHeaderEl.classList.contains('is-hidden');
    document.body.classList.toggle('is-header-active', isHeaderActive);
    const mobileTabBar = document.getElementById('mobileTabBar');
    if (mobileTabBar) {
      mobileTabBar.classList.toggle('is-visible', isHeaderActive);
    }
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
    if (rhStage) {
      if (reactor3D) {
        reactor3D.setActive(currentExitT < 0.94);
      }
      if (stageEl) {
        if (currentExitT <= 0.001) {
          stageEl.style.opacity = '1';
          stageEl.style.visibility = 'visible';
          stageEl.style.pointerEvents = 'auto';
          stageEl.style.transform = '';
        } else {
          const exitEase = easeInOutCubic(currentExitT);
          stageEl.style.opacity = (1 - smoothstep(0.08, 0.85, currentExitT)).toFixed(3);
          stageEl.style.transform = `translate3d(0, ${(-exitEase * 36).toFixed(2)}px, 0) scale(${(1 - exitEase * 0.03).toFixed(4)})`;
          stageEl.style.visibility = currentExitT >= 0.94 ? 'hidden' : 'visible';
          stageEl.style.pointerEvents = currentExitT >= 0.55 ? 'none' : 'auto';
        }
      }
      return;
    }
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
      tvShellEl.style.opacity = (1 - smoothstep(0.02, 0.65, currentExitT)).toFixed(3);
      tvShellEl.style.transform = `translate3d(0, ${(-exitEase * 44).toFixed(2)}px, 0) scale(${(1 - exitEase * 0.04).toFixed(4)})`;
    }

    if (tvWorldBackdrop) {
      tvWorldBackdrop.style.opacity = (1 - smoothstep(0.08, 0.72, currentExitT)).toFixed(3);
      tvWorldBackdrop.style.transform = `scale(${(1 + exitEase * 0.03).toFixed(4)})`;
    }

    if (stageEl) {
      const stageFade = 1 - smoothstep(0.18, 0.80, currentExitT);
      stageEl.style.opacity = stageFade.toFixed(3);
      stageEl.style.background = currentExitT > 0.22 ? 'transparent' : '';
      stageEl.style.visibility = currentExitT >= 0.92 ? 'hidden' : 'visible';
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
  let autoZipTween = null;
  let unzipAutoArmed = true;
  let prevIntroP = 0;
  const reducedMotionIntro = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function cancelAutoUnzip() {
    if (autoZipTween) {
      autoZipTween.kill();
      autoZipTween = null;
      if (lenis) {
        const curY = window.scrollY || window.pageYOffset || 0;
        lenis.start();
        lenis.scrollTo(curY, { immediate: true, force: true });
      }
    }
    heroDwellUntil = 0;
  }

  function startAutoUnzip() {
    if (autoZipTween || heroBypassDwell || reducedMotionIntro || hrStage || rhStage) return;
    updateLayoutCache();
    const targetY = Math.max(0, Math.round(cachedTrackTop + cachedScrollable * HERO_REST_P));
    const startY = window.scrollY || window.pageYOffset || 0;
    if (startY >= targetY - 12) return;
    const totalZipSpan = Math.max(1, cachedScrollable * (HERO_REST_P - 0.585 * DIVE_START_P));
    const remainingRatio = clamp((targetY - startY) / totalZipSpan, 0.35, 1);
    const durSec = Math.max(1.25, 2.75 * remainingRatio);
    const proxy = { y: startY };
    unzipAutoArmed = false;
    heroDwellArmed = false;
    heroDwellUntil = performance.now() + durSec * 1000 + 250;

    if (lenis) {
      lenis.stop();
    }

    autoZipTween = gsap.to(proxy, {
      y: targetY,
      duration: durSec,
      ease: 'power1.inOut',
      onUpdate: () => {
        window.scrollTo(0, proxy.y);
        ScrollTrigger.update();
      },
      onComplete: () => {
        autoZipTween = null;
        window.scrollTo(0, targetY);
        ScrollTrigger.update();
        if (lenis) {
          lenis.start();
          lenis.scrollTo(targetY, { immediate: true, force: true });
        }
        heroDwellUntil = performance.now() + 250;
      },
    });
  }

  const scrollState = { p: 0 };
  gsap.to(scrollState, {
    p: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: scrubMode,
      invalidateOnRefresh: true,
    },
    onUpdate: () => {
      if (rhStage) {
        const sp = scrollState.p;
        renderFrame(sp);
        applyHeroExit(clamp((sp - 0.76) / 0.24, 0, 1));
        return;
      }
      if (userTypedText === null) manualPaperOffset = 0;
      const introP = clamp(scrollState.p / DIVE_START_P, 0, 1);
      const diveT = clamp((scrollState.p - DIVE_START_P) / (1 - DIVE_START_P), 0, 1);

      if (!heroBypassDwell && unzipAutoArmed && introP > prevIntroP && introP >= 0.585 && introP < 0.94) {
        startAutoUnzip();
      } else if (introP < 0.55) {
        unzipAutoArmed = true;
      }
      prevIntroP = introP;

      renderFrame(introP);
      applyHeroExit(diveT);
    },
  });

  // Capture-phase wheel gate so Lenis inertia and tiny touchpad bounce/zero-delta
  // events cannot stall or kill the auto-unzip before Hero lands cleanly.
  window.addEventListener(
    'wheel',
    (e) => {
      if (heroBypassDwell) return;
      const now = performance.now();

      if (hrStage || rhStage) return;
      if (autoZipTween) {
        if (e.deltaY < -14) {
          cancelAutoUnzip();
          return;
        }
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }

      if (e.deltaY <= 0) return;

      if (now < heroDwellUntil) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }

      if (!autoZipTween && currentProgress >= 0.585 && currentProgress < 0.93 && e.deltaY > 3) {
        unzipAutoArmed = true;
        e.preventDefault();
        e.stopImmediatePropagation();
        startAutoUnzip();
        return;
      }

      const heroSettleY = Math.round(cachedTrackTop + cachedScrollable * HERO_REST_P);
      if (heroDwellArmed && currentProgress >= 0.93 && window.scrollY <= heroSettleY + window.innerHeight * 0.25) {
        heroDwellArmed = false;
        heroDwellUntil = now + 950;
        e.preventDefault();
        e.stopImmediatePropagation();
        scrollToHomepage(true);
      }
    },
    { passive: false, capture: true }
  );

  let touchGestureStartY = 0;
  window.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches && e.touches.length) {
        touchGestureStartY = e.touches[0].clientY;
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'touchmove',
    (e) => {
      if (!autoZipTween || !e.touches || !e.touches.length) return;
      const dyFromStart = e.touches[0].clientY - touchGestureStartY;
      if (dyFromStart > 28) {
        cancelAutoUnzip();
      }
    },
    { passive: true }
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
    cancelAutoUnzip();
    unzipAutoArmed = false;
    heroBypassDwell = true;
    const keepNavVisible = window.innerWidth <= 768;
    suppressHeaderNav = keepNavVisible ? false : hideNavOnArrival;
    if (!keepNavVisible && hideNavOnArrival && siteHeaderEl) {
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
    const restP = rhStage ? 0.71 : HERO_REST_P;
    scrollToTarget(Math.max(0, Math.round(cachedTrackTop + cachedScrollable * restP)), smooth);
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

  function getAboutTargetY() {
    const aboutTrack = document.getElementById('aboutTrack');
    const aboutEl = document.getElementById('aboutSection');
    if (window.innerWidth <= 768 && aboutEl) {
      return Math.max(0, Math.round(aboutEl.getBoundingClientRect().top + window.scrollY - 62));
    }
    if (aboutTrack) {
      return Math.round(aboutTrack.offsetTop + window.innerHeight * 0.14);
    }
    return aboutEl || 0;
  }

  document.querySelectorAll('a[href="#aboutSection"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      scrollToTarget(getAboutTargetY(), true, false);
      history.replaceState(null, '', '#aboutSection');
    });
  });

  function getDeptTargetY() {
    const deptTrack = document.getElementById('deptTrack');
    const deptEl = document.getElementById('departmentsSection');
    if (window.innerWidth <= 768 && deptEl) {
      return Math.max(0, Math.round(deptEl.getBoundingClientRect().top + window.scrollY - 62));
    }
    if (deptTrack) {
      return Math.round(deptTrack.offsetTop + 4);
    }
    return deptEl || 0;
  }

  function getProjTargetY() {
    const projTrack = document.getElementById('projectsTrack');
    const projEl = document.getElementById('projectsSection');
    if (window.innerWidth <= 768 && projEl) {
      return Math.max(0, Math.round(projEl.getBoundingClientRect().top + window.scrollY - 62));
    }
    if (projTrack) {
      return Math.round(projTrack.offsetTop + window.innerHeight * 0.18);
    }
    return projEl || 0;
  }

  document.querySelectorAll('a[href="#departmentsSection"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('technovation:reset-dept'));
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

  function getLegacyTargetY() {
    const legTrack = document.getElementById('legacyTrack');
    const legEl = document.getElementById('legacySection');
    if (window.innerWidth <= 768 && legEl) {
      return Math.max(0, Math.round(legEl.getBoundingClientRect().top + window.scrollY - 62));
    }
    if (legTrack) {
      return Math.round(legTrack.offsetTop + window.innerHeight * 0.18);
    }
    return legEl || 0;
  }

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
        const teamTarget =
          window.innerWidth <= 768
            ? Math.max(0, Math.round(teamEl.getBoundingClientRect().top + window.scrollY - 62))
            : teamEl;
        scrollToTarget(teamTarget, true, true);
        history.replaceState(null, '', '#teamSection');
      }
    });
  });

  document.querySelectorAll('a[href="#footerContact"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const contactEl = document.getElementById('footerContact');
      if (contactEl) {
        e.preventDefault();
        scrollToTarget(Math.max(0, Math.round(contactEl.getBoundingClientRect().top + window.scrollY - 68)), true, false);
        history.replaceState(null, '', '#footerContact');
      }
    });
  });

  const aboutTrackEl = document.getElementById('aboutTrack');
  const aboutObserverEl = document.getElementById('aboutSection');
  const deptTrackEl = document.getElementById('deptTrack');
  const deptObserverEl = document.getElementById('departmentsSection');
  const projTrackEl = document.getElementById('projectsTrack');
  const projObserverEl = document.getElementById('projectsSection');
  const legacyTrackEl = document.getElementById('legacyTrack');
  const legacyObserverEl = document.getElementById('legacySection');
  const teamObserverEl = document.getElementById('teamSection');

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const useDesktopStickyScroll = !reducedMotion && window.innerWidth > 768;
  if (useDesktopStickyScroll) {
    const aboutShell = aboutObserverEl ? aboutObserverEl.querySelector('.about-shell') : null;
    const aboutCrest = aboutObserverEl ? aboutObserverEl.querySelector('.about-crest-stage') : null;
    const aboutCopy = aboutObserverEl ? aboutObserverEl.querySelector('.about-copy-stage') : null;
    const deptShell = deptObserverEl ? deptObserverEl.querySelector('.dept-shell') : null;
    const projCabinet = projObserverEl ? projObserverEl.querySelector('.proj-cabinet') : null;
    const legShell = legacyObserverEl ? legacyObserverEl.querySelector('.leg-shell') : null;
    const legDeckWrap = legacyObserverEl ? legacyObserverEl.querySelector('.leg-deck-wrap') : null;
    const legHudEls = legacyObserverEl
      ? legacyObserverEl.querySelectorAll('.leg-head, .leg-rail')
      : [];
    const teamShell = teamObserverEl ? teamObserverEl.querySelector('.team-shell') : null;
    const teamWireStage = teamObserverEl ? teamObserverEl.querySelector('.team-wire-stage') : null;
    const teamChromeEls = teamObserverEl ? teamObserverEl.querySelectorAll('.team-header-bar, .team-footer-bar') : [];

    // Hero -> About Technovation seamless handoff + kinetic text animations
    if (aboutTrackEl && aboutObserverEl && aboutShell) {
      const aboutHeadWords = aboutObserverEl.querySelectorAll('.about-head-word');
      const aboutLeadWords = aboutObserverEl.querySelectorAll('.about-kword');
      const aboutActs = aboutObserverEl.querySelectorAll('.about-act');
      const aboutGhostWord = aboutObserverEl.querySelector('.about-ghost-word');

      const aboutInTl = gsap.timeline({
        scrollTrigger: {
          trigger: aboutTrackEl,
          start: 'top bottom',
          end: 'top top',
          scrub: scrubMode,
          invalidateOnRefresh: true,
        },
      });
      aboutInTl.fromTo(
        aboutShell,
        { y: 64, scale: 0.95, autoAlpha: 0 },
        { y: 0, scale: 1, autoAlpha: 1, duration: 0.56, ease: 'power3.out' },
        0.16
      );
      if (aboutCrest) {
        aboutInTl.fromTo(
          aboutCrest,
          { y: 34, opacity: 0.45 },
          { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' },
          0.18
        );
      }
      if (aboutCopy) {
        aboutInTl.fromTo(
          aboutCopy,
          { y: 32, opacity: 0.55 },
          { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' },
          0.20
        );
      }
      if (aboutHeadWords.length) {
        aboutInTl.fromTo(
          aboutHeadWords,
          { yPercent: 112, opacity: 0 },
          { yPercent: 0, opacity: 1, stagger: 0.08, duration: 0.45, ease: 'power3.out' },
          0.24
        );
      }
      if (aboutLeadWords.length) {
        aboutInTl.fromTo(
          aboutLeadWords,
          { opacity: 0.22, y: 6 },
          { opacity: 1, y: 0, stagger: 0.012, duration: 0.28, ease: 'power2.out' },
          0.32
        );
      }
      if (aboutActs.length) {
        aboutInTl.fromTo(
          aboutActs,
          { y: 20, opacity: 0.35 },
          { y: 0, opacity: 1, stagger: 0.08, duration: 0.40, ease: 'power2.out' },
          0.48
        );
      }

      if (aboutGhostWord) {
        gsap.fromTo(
          aboutGhostWord,
          { xPercent: 4 },
          {
            xPercent: -6,
            ease: 'none',
            scrollTrigger: {
              trigger: aboutTrackEl,
              start: 'top bottom',
              end: 'bottom top',
              scrub: scrubMode,
              invalidateOnRefresh: true,
            },
          }
        );
      }

      // Gradually eliminate global studio film grain as About settles into view and below
      const studioBackdropEl = document.getElementById('studioBackdrop');
      if (studioBackdropEl) {
        gsap.fromTo(
          studioBackdropEl,
          { '--studio-backdrop-grain': 0.30 },
          {
            '--studio-backdrop-grain': 0.025,
            ease: 'none',
            scrollTrigger: {
              trigger: aboutTrackEl,
              start: 'top bottom',
              end: 'top top',
              scrub: true,
              invalidateOnRefresh: true,
            },
          }
        );
      }
    }

    if (deptTrackEl && deptObserverEl) {
      const deptHeading = deptObserverEl.querySelector('.dept-heading');
      const deptHardwareDeck = deptObserverEl.querySelector('.dept-hardware-deck');
      const deptCollage = deptObserverEl.querySelector('.dept-collage-board');

      // About -> Departments seamless spatial crossfade on the shared studio canvas
      const deptHandoffTl = gsap.timeline({
        scrollTrigger: {
          trigger: deptTrackEl,
          start: 'top bottom',
          end: 'top top',
          scrub: scrubMode,
          invalidateOnRefresh: true,
        },
      });

      if (aboutObserverEl) {
        deptHandoffTl.fromTo(
          aboutObserverEl,
          { y: 0, scale: 1, autoAlpha: 1 },
          { y: -62, scale: 0.94, autoAlpha: 0, duration: 0.56, ease: 'power2.inOut', immediateRender: false },
          0
        );
      }

      if (deptShell) {
        deptHandoffTl.fromTo(
          deptShell,
          { y: 58, scale: 0.95, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.68, ease: 'power3.out' },
          0.26
        );
      }
      if (deptHeading) {
        deptHandoffTl.fromTo(
          deptHeading,
          { y: 22, opacity: 0.35 },
          { y: 0, opacity: 1, duration: 0.54, ease: 'power3.out' },
          0.30
        );
      }
      if (deptHardwareDeck) {
        deptHandoffTl.fromTo(
          deptHardwareDeck,
          { x: -18, opacity: 0.3 },
          { x: 0, opacity: 1, duration: 0.52, ease: 'power3.out' },
          0.34
        );
      }
      if (deptCollage) {
        deptHandoffTl.fromTo(
          deptCollage,
          { y: 36, scale: 0.93, opacity: 0.35 },
          { y: 0, scale: 1, opacity: 1, duration: 0.62, ease: 'power3.out' },
          0.34
        );
      }
    }

    // Continuous handoff: Departments dissolves upward while Projects rises seamlessly on the same canvas
    if (projTrackEl && projObserverEl) {
      const projFolders = projObserverEl.querySelectorAll('.proj-folder');

      const projTl = gsap.timeline({
        scrollTrigger: {
          trigger: projTrackEl,
          start: 'top bottom',
          end: 'top top',
          scrub: scrubMode,
          invalidateOnRefresh: true,
        },
      });

      projTl.fromTo(deptObserverEl,
        { y: 0, scale: 1, autoAlpha: 1 },
        { y: -62, scale: 0.94, autoAlpha: 0, duration: 0.56, ease: 'power2.inOut', immediateRender: false },
        0
      );
      if (projCabinet) {
        projTl.fromTo(projCabinet,
          { y: 78, scale: 0.95, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.72, ease: 'power3.out' },
          0.28
        );
      }
      if (projFolders.length) {
        projTl.fromTo(projFolders,
          { y: lowEnd ? 24 : 44, opacity: 0.6 },
          { y: 0, opacity: 1, stagger: 0.06, duration: 0.68, ease: 'power3.out' },
          0.32
        );
      }
    }

    // Continuous handoff: Projects dissolves upward while Our Legacy rises cleanly in place
    if ((legacyTrackEl || legacyObserverEl) && legacyObserverEl) {
      const legTl = gsap.timeline({
        scrollTrigger: {
          trigger: legacyTrackEl || legacyObserverEl,
          start: 'top bottom',
          end: 'top top',
          scrub: scrubMode,
          invalidateOnRefresh: true,
        },
      });

      if (projObserverEl) {
        legTl.fromTo(projObserverEl,
          { y: 0, scale: 1, autoAlpha: 1 },
          { y: -62, scale: 0.94, autoAlpha: 0, duration: 0.56, ease: 'power2.inOut', immediateRender: false },
          0
        );
      }
      if (legShell) {
        legTl.fromTo(legShell,
          { y: 74, scale: 0.95, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.72, ease: 'power3.out' },
          0.28
        );
      }
      if (legDeckWrap) {
        legTl.fromTo(legDeckWrap,
          { scale: lowEnd ? 1.02 : 1.04, y: lowEnd ? 18 : 30 },
          { scale: 1, y: 0, duration: 0.70, ease: 'power3.out' },
          0.30
        );
      }
      if (legHudEls.length) {
        legTl.fromTo(legHudEls,
          { y: 18, opacity: 0.5 },
          { y: 0, opacity: 1, stagger: 0.06, duration: 0.62, ease: 'power2.out' },
          0.34
        );
      }
    }

    // Continuous handoff: Our Legacy dissolves upward while Meet The Team glides seamlessly in
    if (teamObserverEl) {
      const teamTl = gsap.timeline({
        scrollTrigger: {
          trigger: teamObserverEl,
          start: 'top bottom',
          end: 'top top',
          scrub: scrubMode,
          invalidateOnRefresh: true,
        },
      });

      if (legacyObserverEl) {
        teamTl.fromTo(legacyObserverEl,
          { y: 0, scale: 1, autoAlpha: 1 },
          { y: -62, scale: 0.94, autoAlpha: 0, duration: 0.44, ease: 'power2.inOut', immediateRender: false },
          0
        );
      }
      if (teamShell) {
        teamTl.fromTo(teamShell,
          { y: 76, scale: 0.95, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.54, ease: 'power3.out' },
          0.46
        );
      }
      if (teamWireStage) {
        teamTl.fromTo(teamWireStage,
          { scale: 0.95, y: lowEnd ? 20 : 34 },
          { scale: 1, y: 0, duration: 0.54, ease: 'power3.out' },
          0.46
        );
      }
      if (teamChromeEls.length) {
        teamTl.fromTo(teamChromeEls,
          { y: 18, opacity: 0.5 },
          { y: 0, opacity: 1, stagger: 0.06, duration: 0.48, ease: 'power2.out' },
          0.50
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
  } else if (window.location.hash === '#aboutSection' && (aboutTrackEl || aboutObserverEl)) {
    updateLayoutCache();
    renderFrame(1);
    applyHeroExit(1);
    scrollToTarget(getAboutTargetY(), false);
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
