import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
window.gsap = gsap;
window.ScrollTrigger = ScrollTrigger;

export function initTypewriterIntro(lenis, callbacks = {}) {
  const { onNeedOrigami, onNeedTeamGallery } = callbacks;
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
  const zipHalfTop = document.getElementById('zipHalfTop');
  const zipHalfBottom = document.getElementById('zipHalfBottom');
  const zipEdgeTop = document.getElementById('zipEdgeTop');
  const zipEdgeBottom = document.getElementById('zipEdgeBottom');
  const launchTrailReveal = document.getElementById('launchTrailReveal');
  const launchTrailPath = document.getElementById('launchTrailPath');
  const zipCurvedTab = document.getElementById('zipCurvedTab');
  const tvWordmark = document.getElementById('tvWordmark');
  const tvLetterT = document.getElementById('tvLetterT');
  const tvRunwayBar = document.getElementById('tvRunwayBar');
  const tvRunwayDashes = document.getElementById('tvRunwayDashes');
  const tvRunwayPlane = document.getElementById('tvRunwayPlane');
  const paperBodyEl = document.getElementById('paperBody');
  const mainSiteEl = document.getElementById('mainSite');

  // Pre-measure SVG launch curve once (single source of truth for BOTH trail and 3D plane!)
  const trailLen = launchTrailPath && typeof launchTrailPath.getTotalLength === 'function'
    ? launchTrailPath.getTotalLength()
    : 600;
  if (launchTrailReveal) {
    launchTrailReveal.style.strokeDasharray = `${trailLen.toFixed(1)}`;
    launchTrailReveal.style.strokeDashoffset = `${trailLen.toFixed(1)}`;
  }

  let cachedRunwayMaxW = 680;
  let cachedTWidth = 64;
  function measureRunway() {
    if (tvWordmark && tvWordmark.offsetWidth > 20) {
      cachedRunwayMaxW = tvWordmark.offsetWidth;
    }
    if (tvLetterT && tvLetterT.offsetWidth > 10) {
      cachedTWidth = tvLetterT.offsetWidth;
    }
    if (tvRunwayBar) {
      tvRunwayBar.style.width = `${cachedRunwayMaxW}px`;
    }
    if (tvRunwayDashes) {
      tvRunwayDashes.style.width = `${cachedRunwayMaxW}px`;
    }
  }
  measureRunway();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      measureRunway();
      scheduleRender();
    });
  }
  const tvShellEl = mainSiteEl ? mainSiteEl.querySelector('.tv-shell') : null;
  const typedOutput = document.getElementById('typedOutput');
  const cursor = document.getElementById('cursor');
  const scrollCue = document.getElementById('scrollCue');
  const keyOverlay = document.getElementById('keyOverlay');
  const soundToggle = document.getElementById('soundToggle');

  const MANIFESTO = 'TECHNOVATION';

  function renderHighlightedText(el, text) {
    if (!el) return;
    el.textContent = text;
  }

  const KEY_ROWS = [
    { top: 71.0, leftStart: 27.6, leftEnd: 72.2, labels: ['Q','W','E','R','T','Y','U','I','O','P'] },
    { top: 78.6, leftStart: 29.2, leftEnd: 70.6, labels: ['A','S','D','F','G','H','J','K','L',';'] },
    { top: 86.2, leftStart: 26.8, leftEnd: 73.0, labels: ['Z','X','C','V','B','N','M',',','.','/'] }
  ];

  const keyNodes = [];
  const charToKeyIndex = new Map();

  // Reuse keys rendered directly in JSX for instant frame-0 paint (fallback to creation if missing)
  const existingKeys = keyOverlay ? Array.from(keyOverlay.querySelectorAll('.tw-key')) : [];
  if (existingKeys.length > 0) {
    existingKeys.forEach((btn) => {
      const label = (btn.textContent || '').trim();
      btn.addEventListener('pointerdown', () => {
        if (soundEnabled) ensureAudio();
        pressVisualKey(label);
        playClack(false);
        handleInteractiveChar(label.toLowerCase());
      });
      const idx = keyNodes.length;
      keyNodes.push(btn);
      charToKeyIndex.set(label.toLowerCase(), idx);
    });
  } else {
    KEY_ROWS.forEach((row) => {
      const step = (row.leftEnd - row.leftStart) / (row.labels.length - 1);
      row.labels.forEach((label, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tw-key';
        btn.textContent = label;
        btn.style.left = `${(row.leftStart + step * i).toFixed(2)}%`;
        btn.style.top = `${row.top}%`;
        btn.addEventListener('pointerdown', () => {
          if (soundEnabled) ensureAudio();
          pressVisualKey(label);
          playClack(false);
          handleInteractiveChar(label.toLowerCase());
        });
        keyOverlay.appendChild(btn);
        const idx = keyNodes.length;
        keyNodes.push(btn);
        charToKeyIndex.set(label.toLowerCase(), idx);
      });
    });
  }

  function pressVisualKey(char) {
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
    }, 105);
  }

  let audioCtx = null;
  let noiseBuffer = null;
  let soundEnabled = false;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      audioCtx = new Ctx();
      const sampleRate = audioCtx.sampleRate;
      const len = Math.floor(sampleRate * 0.045);
      noiseBuffer = audioCtx.createBuffer(1, len, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      }
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return true;
  }

  function playClack(isReturn = false) {
    if (!soundEnabled || !audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;

    const noise = audioCtx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isReturn ? 1250 : 1850 + Math.random() * 550, now);
    filter.Q.setValueAtTime(1.8, now);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(now);

    const osc = audioCtx.createOscillator();
    const oscGain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isReturn ? 210 : 150 + Math.random() * 35, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.035);
    oscGain.gain.setValueAtTime(0.15, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    osc.connect(oscGain);
    oscGain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.04);

    if (isReturn) {
      const bell = audioCtx.createOscillator();
      const bellGain = audioCtx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(2240, now);
      bellGain.gain.setValueAtTime(0.06, now);
      bellGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
      bell.connect(bellGain);
      bellGain.connect(audioCtx.destination);
      bell.start(now);
      bell.stop(now + 0.29);
    }
  }

  function playPaperRip() {
    if (!soundEnabled || !audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const len = Math.floor(audioCtx.sampleRate * 0.24);
    const ripBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = ripBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      const grain = (i % 120 < 40) ? 1.0 : 0.45;
      data[i] = (Math.random() * 2 - 1) * env * grain;
    }
    const src = audioCtx.createBufferSource();
    src.buffer = ripBuf;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(950, now + 0.24);
    filter.Q.setValueAtTime(1.1, now);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(now);
  }

  scrollCue.addEventListener('click', () => {
    const targetY = Math.round((track.offsetHeight - window.innerHeight) * 0.35);
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  });

  soundToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    if (soundEnabled) ensureAudio();
    soundToggle.setAttribute('aria-pressed', String(soundEnabled));
  });

  let manualPaperOffset = 0;
  let userTypedText = null;

  function nudgePaper(deltaPct) {
    manualPaperOffset = clamp(manualPaperOffset + deltaPct, -60, 60);
    scheduleRender();
  }

  function handleInteractiveChar(ch) {
    if (userTypedText === null) {
      userTypedText = typedOutput.textContent || '';
    }
    userTypedText += ch;
    renderHighlightedText(typedOutput, userTypedText);
    cursor.style.visibility = 'visible';
  }

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      return;
    }
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (soundEnabled) ensureAudio();
      pressVisualKey('/');
      playClack(false);
      if (userTypedText === null) {
        userTypedText = typedOutput.textContent || '';
      }
      if (userTypedText.length > 0) {
        const removed = userTypedText[userTypedText.length - 1];
        userTypedText = userTypedText.slice(0, -1);
        renderHighlightedText(typedOutput, userTypedText);
        if (removed === '\n') nudgePaper(4.5);
      }
      return;
    }
    if (e.key.length === 1 || e.key === 'Enter' || e.key === ' ') {
      if (e.key === ' ') e.preventDefault();
      if (soundEnabled) ensureAudio();
      pressVisualKey(e.key === 'Enter' ? '/' : e.key);
      playClack(e.key === 'Enter');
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
  let hasTorn = false;
  let currentProgress = 0;
  let rafId = 0;
  let cachedScrollable = Math.max(1, track.offsetHeight - window.innerHeight);
  let cachedTrackTop = track.offsetTop;
  let cachedPaperMatch = null;
  let lastPaperMatchP = -1;
  window.__origamiBridge = { update: null };

  function updateLayoutCache() {
    cachedScrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    cachedTrackTop = track.offsetTop;
    cachedPaperMatch = null;
    lastPaperMatchP = -1;
    measureRunway();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      measureRunway();
      scheduleRender();
    });
  }
  }

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function renderFrame(forcedP) {
    rafId = 0;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const scrollable = cachedScrollable;
    const p = typeof forcedP === 'number' ? clamp(forcedP, 0, 1) : clamp((scrollY - cachedTrackTop) / scrollable, 0, 1);
    currentProgress = p;

    const showCue = p <= 0.025;
    scrollCue.style.opacity = showCue ? '1' : '0';
    scrollCue.style.pointerEvents = showCue ? 'auto' : 'none';

    const vw = window.innerWidth;
    const isPhone = vw <= 640;
    const isTablet = vw > 640 && vw <= 900;
    const baseScale = isPhone ? 0.92 : (isTablet ? 0.88 : 0.86);
    const endScale = isPhone ? 1.48 : (isTablet ? 1.18 : 1.0);
    const baseY = isPhone ? 10 : (isTablet ? 8 : 6);
    const endY = isPhone ? 16 : (isTablet ? 14 : 14);

    // Phase 1 (0 -> 0.08): Gentle scroll zoom from large default typewriter to hero typewriter
    const zoomT = easeOutCubic(clamp(p / 0.08, 0, 1));
    const scale = baseScale + zoomT * (endScale - baseScale);
    const startY = baseY + zoomT * (endY - baseY);
    if (deskProps) {
      deskProps.style.transform = `translate3d(-50%, -54%, 0) scale(${(baseScale + zoomT * 0.24).toFixed(4)})`;
      deskProps.style.opacity = (1 - zoomT).toFixed(3);
    }

    // Phase 2 (0.00 -> 0.26): Pure scroll-driven — lift paper slightly (0 -> 0.06), then smoothly type TECHNOVATION (0.06 -> 0.26)
    const preLiftT = easeOutCubic(clamp(p / 0.06, 0, 1));
    const feedT = clamp((p - 0.06) / 0.20, 0, 1);
    const startPaperY = 62;
    const readyPaperY = 26;
    const endTypePaperY = 18;

    // Phase 3 (0.26 -> 0.39): Constant 6:5 page detaches with bottom zig-zag tear + zooms gently + typewriter slides off bottom
    const detachRaw = clamp((p - 0.26) / 0.13, 0, 1);
    const detachT = easeInOutCubic(detachRaw);
    const preLiftY = startPaperY - preLiftT * (startPaperY - readyPaperY);
    const typePaperY = preLiftY - feedT * (readyPaperY - endTypePaperY);
    const paperY = clamp(typePaperY - detachT * 18 + manualPaperOffset, -40, 86);
    paper.style.transform = `translate3d(0, ${paperY.toFixed(3)}%, 0)`;
    paper.classList.toggle('is-torn', detachRaw > 0.16);

    const cursorFade = 1 - clamp(detachRaw * 4, 0, 1);
    const cursorActive = (p > 0.045 || userTypedText !== null) && cursorFade > 0.05;
    cursor.style.display = cursorActive ? 'inline-block' : 'none';
    cursor.style.visibility = cursorActive ? 'visible' : 'hidden';
    cursor.style.opacity = cursorFade.toFixed(3);

    if (userTypedText === null) {
      const targetChars = Math.floor(feedT * MANIFESTO.length);
      if (targetChars !== lastCharCount) {
        renderHighlightedText(typedOutput, MANIFESTO.slice(0, targetChars));
        if (targetChars > lastCharCount) {
          const ch = MANIFESTO[targetChars - 1];
          pressVisualKey(ch);
          const now = performance.now();
          if (now - lastSoundAt > 28) {
            playClack(ch === '\n');
            lastSoundAt = now;
          }
        }
        lastCharCount = targetChars;
      }
    }

    // Zoom gently toward the detaching page while the typewriter chassis slides off the bottom
    const pageScale = scale * (1 + detachT * 0.04);
    const pageY = startY + detachT * 20;
    const chassisSlideT = easeInOutCubic(clamp((detachRaw - 0.06) / 0.80, 0, 1));
    const chassisSlideY = chassisSlideT * 98;
    const chassisOpacity = 1 - smoothstep(0.72, 0.94, detachRaw);
    const chassisTransform = `translate3d(0, ${chassisSlideY.toFixed(2)}vh, 0)`;

    if (twBack) {
      twBack.style.transform = chassisTransform;
      twBack.style.opacity = chassisOpacity.toFixed(3);
    }
    if (twFront) {
      twFront.style.transform = chassisTransform;
      twFront.style.opacity = chassisOpacity.toFixed(3);
    }
    if (keyOverlay) {
      keyOverlay.style.transform = chassisTransform;
      keyOverlay.style.opacity = chassisOpacity.toFixed(3);
    }
    if (paperSlot) {
      paperSlot.classList.toggle('is-detached', detachRaw > 0.16);
    }

    // Clean 1-frame pixel-locked handoff from detached DOM paper to 3D Three.js sheet at p = 0.388
    const swapped = p >= 0.388;
    paperBackdrop.style.opacity = '0';
    assembly.style.transform = `translate3d(0, ${pageY.toFixed(3)}vh, 0) scale(${pageScale.toFixed(4)})`;
    paper.style.opacity = swapped ? '0' : '1';
    assembly.style.opacity = swapped ? '0' : '1';
    edgeNote.style.opacity = ((1 - zoomT) * 0.42).toFixed(3);

    // Phase 4 (0.39 -> 0.78): Unhurried, real rigid-body 4-step 3D origami folding
    // Phase 5a (0.78 -> 0.86): 3D dart plane launches along Excalidraw 1 curved dotted trail
    // Phase 5b (0.86 -> 0.945): THAT EXACT curved trail unzips open revealing "Technovation"
    // Phase 5c (0.91 -> 1.00): Same plane enters from outer right, lands on extended "T" runway & T shrinks!
    const craftIn = swapped ? 1 : 0;
    const settleT = easeInOutCubic(clamp((p - 0.39) / 0.05, 0, 1));
    const fold1 = easeInOutCubic(clamp((p - 0.43) / 0.08, 0, 1));
    const fold2 = easeInOutCubic(clamp((p - 0.51) / 0.08, 0, 1));
    const fold3 = easeInOutCubic(clamp((p - 0.59) / 0.09, 0, 1));
    const fold4 = easeInOutCubic(clamp((p - 0.68) / 0.10, 0, 1));
    const flyT = clamp((p - 0.78) / 0.08, 0, 1);
    const curtainInT = smoothstep(0.845, 0.87, p);
    const zipT = easeInOutCubic(clamp((p - 0.87) / 0.075, 0, 1));
    const approachT = easeOutCubic(clamp((p - 0.91) / 0.038, 0, 1));
    const rollT = easeInOutCubic(clamp((p - 0.948) / 0.048, 0, 1));

    // Capture paperMatch BEFORE handoff (including exact DOM font & tracking ratios so text never shrinks!)
    let paperMatch = cachedPaperMatch;
    if (paper && p >= 0.33 && p <= 0.42 && Math.abs(p - lastPaperMatchP) > 0.008) {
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
          trackingRatio
        };
        cachedPaperMatch = paperMatch;
        lastPaperMatchP = p;
      }
    }

    if (p >= 0.05 && typeof onNeedOrigami === 'function') {
      onNeedOrigami();
    }

    if (p >= 0.35 && !hasTorn) {
      hasTorn = true;
      playPaperRip();
    } else if (p < 0.30) {
      hasTorn = false;
    }

    // Keep bulletin sticky notes & doodles persistent through launch & unzipping!
    // (They ride directly off-screen on each split paper half instead of fading out early.)
    if (bgSpaceTech) {
      const bgEndFade = 1 - smoothstep(0.925, 0.955, p);
      bgSpaceTech.style.opacity = bgEndFade.toFixed(3);
      bgSpaceTech.style.transform = zipT > 0.001
        ? 'translate3d(0, 0, 0)'
        : `translate3d(0, ${(-p * 18).toFixed(3)}px, 0)`;
    }

    // Sample EXACT flight coordinate & tangent from launchTrailPath (single source of truth!)
    let flightPoint = null;
    if (launchTrailPath && flyT > 0.001 && typeof launchTrailPath.getPointAtLength === 'function') {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const d = flyT * trailLen;
      const pt = launchTrailPath.getPointAtLength(d);
      const pA = launchTrailPath.getPointAtLength(Math.max(0, d - 6));
      const pB = launchTrailPath.getPointAtLength(Math.min(trailLen, d + 6));
      const px = (pt.x / 1000) * vw;
      const py = (pt.y / 1000) * vh;
      const angleRad = Math.atan2(-(pB.y - pA.y) * vh, (pB.x - pA.x) * vw);
      flightPoint = { x: px, y: py, angleRad };
    }

    if (paperCraftStage) {
      const stageVisible = craftIn * (1 - smoothstep(0.855, 0.875, p));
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
          flightPoint
        });
      }
    }

    // Single dotted classroom trail -> splits along exact same curve (ZERO duplicate lines, NO dot!)
    const splitXSvg = zipT * 820;
    const splitYSvg = zipT * 520;
    const splitXPx = (splitXSvg / 1000) * window.innerWidth;
    const splitYPx = (splitYSvg / 1000) * window.innerHeight;

    if (zipCurvedSvg) {
      const svgVisible = smoothstep(0.77, 0.785, p) * (1 - smoothstep(0.935, 0.955, p));
      zipCurvedSvg.style.opacity = svgVisible.toFixed(3);

      // Trail grows strictly from the 3D plane's tail tip (500,500) -> (700,0), then fades once halves move
      if (launchTrailReveal) {
        launchTrailReveal.style.strokeDashoffset = (trailLen * (1 - flyT)).toFixed(2);
      }
      if (launchTrailPath) {
        launchTrailPath.style.opacity = (1 - smoothstep(0.87, 0.895, p)).toFixed(3);
      }

      // Curtain halves stay seamless (no extra lower stroke!) until unzipping starts
      const seamEdgeAlpha = smoothstep(0.01, 0.14, zipT) * (1 - smoothstep(0.82, 1.0, zipT));
      if (zipEdgeTop) zipEdgeTop.style.opacity = seamEdgeAlpha.toFixed(3);
      if (zipEdgeBottom) zipEdgeBottom.style.opacity = seamEdgeAlpha.toFixed(3);

      if (zipHalfTop) {
        zipHalfTop.style.opacity = curtainInT.toFixed(3);
        zipHalfTop.setAttribute('transform', `translate(-${splitXSvg.toFixed(2)} -${splitYSvg.toFixed(2)})`);
      }
      if (zipHalfBottom) {
        zipHalfBottom.style.opacity = curtainInT.toFixed(3);
        zipHalfBottom.setAttribute('transform', `translate(${splitXSvg.toFixed(2)} ${splitYSvg.toFixed(2)})`);
      }
    }

    // Left & right classroom bulletin props physically ride away on their respective paper halves!
    if (bgSideLeft) {
      bgSideLeft.style.transform = `translate3d(-${splitXPx.toFixed(2)}px, -${splitYPx.toFixed(2)}px, 0)`;
    }
    if (bgSideRight) {
      bgSideRight.style.transform = `translate3d(${splitXPx.toFixed(2)}px, ${splitYPx.toFixed(2)}px, 0)`;
    }

    // Zipper pull tab starts AT the start of the trail (500,500), unzips UP to (700,0), then drops!
    if (zipCurvedTab && launchTrailPath) {
      const tabOpacity = smoothstep(0.862, 0.876, p) * (1 - smoothstep(0.92, 0.942, p));
      zipCurvedTab.style.opacity = tabOpacity.toFixed(3);
      if (tabOpacity > 0.01 && typeof launchTrailPath.getPointAtLength === 'function') {
        const d = clamp(zipT, 0, 1) * trailLen;
        const pA = launchTrailPath.getPointAtLength(Math.max(0, d - 6));
        const pB = launchTrailPath.getPointAtLength(Math.min(trailLen, d + 6));
        const pt = launchTrailPath.getPointAtLength(d);
        const px = (pt.x / 1000) * window.innerWidth;
        const py = (pt.y / 1000) * window.innerHeight;
        // Drop cleanly off the bottom-ish once zipT passes 0.85? Actually lift off cleanly along trail top
        const ang = (Math.atan2((pB.y - pA.y) * window.innerHeight, (pB.x - pA.x) * window.innerWidth) * 180 / Math.PI) + 90;
        zipCurvedTab.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -35%) rotate(${ang.toFixed(1)}deg)`;
      }
    }

    // Hero Reveal: waits cleanly behind the closed curved curtain so unzipping reveals it immediately
    if (mainSiteEl) {
      const overScroll = scrollY - (cachedTrackTop + scrollable);
      const exitScrollT = overScroll > 0 ? clamp(overScroll / (window.innerHeight * 0.75), 0, 1) : 0;
      mainSiteEl.style.opacity = curtainInT > 0.15 ? '1' : '0';
      mainSiteEl.style.clipPath = 'none';
      mainSiteEl.style.pointerEvents = zipT > 0.55 ? 'auto' : 'none';
      mainSiteEl.classList.toggle('is-revealed', zipT > 0.25);
      if (tvShellEl) {
        tvShellEl.style.transform = `translate3d(0, ${(-exitScrollT * 28).toFixed(2)}px, 0) scale(${(1 - exitScrollT * 0.03).toFixed(4)})`;
        tvShellEl.style.opacity = (1 - exitScrollT * 0.65).toFixed(3);
      }
    }

    // Native geometric capital "T" crossbar extends rightward as the runway, then shrinks seamlessly into T
    const targetBarScale = clamp(cachedTWidth / Math.max(1, cachedRunwayMaxW), 0.05, 0.22);
    const barScaleX = 1 - rollT * (1 - targetBarScale);
    const currentRunwayRightX = cachedRunwayMaxW * barScaleX;
    if (tvRunwayBar) {
      tvRunwayBar.style.transform = `scaleX(${barScaleX.toFixed(4)})`;
    }
    if (tvRunwayDashes) {
      const clipRightPct = ((1 - barScaleX) * 100).toFixed(2);
      tvRunwayDashes.style.clipPath = `inset(0 ${clipRightPct}% 0 0)`;
      tvRunwayDashes.style.opacity = (1 - smoothstep(0.35, 0.78, rollT)).toFixed(3);
    }
    if (tvRunwayPlane) {
      const planeAlpha = smoothstep(0.905, 0.922, p);
      tvRunwayPlane.style.opacity = planeAlpha.toFixed(3);
      const outerStartX = cachedRunwayMaxW + Math.max(260, window.innerWidth * 0.38);
      const outerStartY = -Math.max(110, window.innerHeight * 0.18);
      const planeW = cachedTWidth * 0.854;
      const parkedX = (cachedTWidth - planeW) * 0.5;
      const planeX = rollT > 0
        ? currentRunwayRightX * (1 - rollT) + parkedX * rollT
        : outerStartX + (currentRunwayRightX - outerStartX) * approachT;
      const planeY = rollT > 0
        ? Math.sin(rollT * Math.PI) * -4
        : outerStartY * (1 - approachT) - Math.sin(approachT * Math.PI) * 18;
      const planeRot = rollT > 0
        ? -2 * (1 - rollT)
        : -16 * (1 - approachT) - 2 * approachT;
      const planeScale = 1.2 - approachT * 0.18 - rollT * 0.08;
      tvRunwayPlane.style.transform = `translate3d(${planeX.toFixed(2)}px, ${planeY.toFixed(2)}px, 0) rotate(${planeRot.toFixed(2)}deg) scale(${planeScale.toFixed(3)})`;
      tvRunwayPlane.classList.toggle('is-landed', rollT >= 0.96);
    }
  }

  function scheduleRender() {
    if (!rafId) rafId = requestAnimationFrame(() => renderFrame(currentProgress));
  }

  // Smooth GSAP ScrollTrigger scrub driving the entire intro -> tear -> 3D dart -> hero reveal
  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    const scrollState = { p: 0 };
    window.gsap.to(scrollState, {
      p: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        scrub: lenis ? true : 1.15,
        invalidateOnRefresh: true
      },
      onUpdate: () => {
        if (userTypedText === null) manualPaperOffset = 0;
        renderFrame(scrollState.p);
      }
    });
    window.addEventListener('resize', () => {
      updateLayoutCache();
      window.ScrollTrigger.refresh();
      scheduleRender();
    }, { passive: true });
  } else {
    function onScroll() {
      if (userTypedText === null) manualPaperOffset = 0;
      if (!rafId) rafId = requestAnimationFrame(() => renderFrame());
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => {
      updateLayoutCache();
      renderFrame();
    }, { passive: true });
  }

  // Smooth routing between Intro, Technovation Homepage (#mainSite), and Meet the Team (#teamSection)
  function scrollToTarget(target, smooth = true) {
    if (lenis) {
      lenis.scrollTo(target, { immediate: !smooth });
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: smooth ? 'smooth' : 'auto' });
    } else if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    }
  }

  function scrollToHomepage(smooth = true) {
    const targetY = Math.max(0, cachedTrackTop + cachedScrollable);
    scrollToTarget(targetY, smooth);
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

  document.querySelectorAll('a[href="#teamSection"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof onNeedTeamGallery === 'function') onNeedTeamGallery();
      const teamEl = document.getElementById('teamSection');
      if (teamEl) {
        scrollToTarget(teamEl, true);
        history.replaceState(null, '', '#teamSection');
      }
    });
  });

  const teamObserverEl = document.getElementById('teamSection');
  if (teamObserverEl && 'IntersectionObserver' in window) {
    const teamObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          teamObserverEl.classList.add('is-in-view');
        }
      });
    }, { threshold: 0.15 });
    teamObs.observe(teamObserverEl);
  } else if (teamObserverEl) {
    teamObserverEl.classList.add('is-in-view');
  }

  if (window.location.hash === '#mainSite') {
    scrollToHomepage(false);
  }

  renderFrame();

  return {
    syncOrigami: () => renderFrame(currentProgress),
  };
}
