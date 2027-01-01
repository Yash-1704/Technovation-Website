import { memo, useEffect, useRef, useState } from 'react';
import { signalHeroReady } from '../engine/appLoader';
import { createFlightTimeline, WORDMARK_START } from '../engine/rocketFlight';
import { clamp, easeOutCubic, smoothstep } from '../utils/device';
import HeroParticleWord from './HeroParticleWord.jsx';

/**
 * Cold-cathode / studio-tube ballast flicker curve for the rear white quartz ring.
 * Immediately dark at Frame 0, flickers to life while the diamond Arc Reactor ignites.
 */
function evalRingFlicker(t) {
  if (t < 0.34) return 0;
  const keyframes = [
    [0.34, 0.0],
    [0.42, 0.64],
    [0.48, 0.08],
    [0.58, 0.04],
    [0.64, 0.42],
    [0.72, 0.12],
    [0.82, 0.86],
    [0.92, 0.36],
    [1.06, 0.98],
    [1.18, 0.72],
    [1.36, 1.0],
    [1.56, 1.0],
  ];
  if (t >= 1.56) return 1;
  for (let i = 0; i < keyframes.length - 1; i += 1) {
    const [t0, v0] = keyframes[i];
    const [t1, v1] = keyframes[i + 1];
    if (t >= t0 && t <= t1) {
      const k = (t - t0) / Math.max(0.0001, t1 - t0);
      return v0 + (v1 - v0) * k;
    }
  }
  return 1;
}

/** Symmetric paired ignition across the 10 reactor slots */
function evalSlotLevel(idx, t) {
  const pairOrder = [0, 1, 2, 3, 4, 4, 3, 2, 1, 0];
  const order = pairOrder[idx] ?? 0;
  const start = 0.12 + order * 0.11;
  const end = start + 0.46;
  if (t <= start) return 0;
  if (t >= end) return 1;
  const u = (t - start) / (end - start);
  const eased = easeOutCubic(u);
  const ripple = Math.sin(u * Math.PI * 5.0) * 0.06 * (1 - u);
  return clamp(eased + ripple, 0, 1.06);
}

const GREETING_SEQUENCE = [
  { text: 'Hello', lang: 'en', holdMs: 680, cls: '' },
  { text: 'Bonjour', lang: 'fr', holdMs: 560, cls: '' },
  { text: 'Hola', lang: 'es', holdMs: 540, cls: '' },
  { text: 'नमस्ते', lang: 'hi', holdMs: 1750, cls: 'is-namaste' },
  { text: 'こんにちは', lang: 'ja', holdMs: 600, cls: '' },
  { text: 'Ciao', lang: 'it', holdMs: 520, cls: '' },
  { text: 'The Networking Club', lang: 'en', holdMs: 0, cls: 'is-final' },
];

/**
 * Technovation Aerospace Launch Hero ("Hero IS the Loader"):
 * - Beat 0 (Auto-boot): Centered photoreal Mk-I Arc Reactor (slowly rotating around fixed behind-glass "N") inside white ring.
 * - Beat 1 (p=0.06..0.18): Tilt vertical revealing solid ribbed turbine cage.
 * - Beat 2 (p=0.14..0.44): Staggered 9-piece solid 360° Saturn V assembly locks along the vertical spine.
 * - Beat 3 (p=0.42..0.52): Pitch into the star tunnel and cruise straight ahead.
 * - Beat 4 (p=0.52..0.85): Bank right as TECHNOVATION appears, exit, then return from the right.
 * - Beat 5 (p=0.84..0.96): Retrograde landing inside "O" with temporary dust ripple + iPhone-style multilingual greetings -> The Networking Club!
 */
function ArcRocketHero() {
  const stageRef = useRef(null);
  const canvasHostRef = useRef(null);
  const wordmarkWrapRef = useRef(null);
  const wordmarkRef = useRef(null);
  const leftTextRef = useRef(null);
  const rightTextRef = useRef(null);
  const oSlotRef = useRef(null);
  const subTextRef = useRef(null);
  const engineRef = useRef(null);
  const [wordInteractive, setWordInteractive] = useState(false);
  const wordInteractiveRef = useRef(false);
  const [showEnterBtn, setShowEnterBtn] = useState(true);
  const showEnterBtnRef = useRef(true);
  const startForwardRef = useRef(() => {});

  useEffect(() => {
    const stageEl = stageRef.current;
    const canvasHost = canvasHostRef.current;
    if (!stageEl || !canvasHost) return undefined;

    document.body.classList.add('has-metallic-hero', 'has-arc-rocket-hero');
    const reducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let disposed = false;
    let bootRaf = 0;
    let breathRaf = 0;
    let bootStarted = false;
    let isVisible = true;
    let curRingPower = 0;
    let curUiPower = 0;
    let curScrollP = 0;
    const slotLevels = new Array(10).fill(0);

    const trackEl = document.getElementById('introTrack') || stageEl;
    let heroSpan, trackTop, flightSpan;
    const measureTrack = () => {
      const rect = trackEl.getBoundingClientRect();
      trackTop = rect.top + window.scrollY;
      heroSpan = Math.max(1, rect.height - window.innerHeight);
      const holdPx = window.innerHeight * (window.innerWidth <= 768 ? 1 : 1.4);
      flightSpan = Math.max(1, heroSpan - holdPx);
    };
    measureTrack();
    isVisible = window.scrollY < trackTop + heroSpan;
    const readScrollProgress = () => clamp((window.scrollY - trackTop) / flightSpan, 0, 1);

    const syncTargetORect = () => {
      const slot = oSlotRef.current;
      const word = wordmarkRef.current;
      const wrap = wordmarkWrapRef.current;
      if (!slot || !word || !wrap) return;
      // Layout offsets ignore the title's temporary translateY(28px) and scale.
      // Use its final, centered position from the first frame of re-entry.
      const left = word.offsetLeft + slot.offsetLeft;
      const top = word.offsetTop + slot.offsetTop;
      const width = slot.offsetWidth;
      const height = slot.offsetHeight;
      const target = {
        left: (stageEl.clientWidth - wrap.offsetWidth) / 2 + left,
        top: (stageEl.clientHeight - wrap.offsetHeight) / 2 + top,
        width,
        height,
      };
      wrap.style.setProperty('--ar-o-center-x', `${left + width / 2}px`);
      engineRef.current?.setTargetORect(target);
    };

    let greetStarted = false;
    let greetDone = false;
    let greetTimers = [];
    const clearGreetTimers = () => {
      greetTimers.forEach((id) => clearTimeout(id));
      greetTimers = [];
    };

    const setGreetingEl = (idx) => {
      const el = subTextRef.current;
      if (!el) return;
      const item = GREETING_SEQUENCE[idx] || GREETING_SEQUENCE[GREETING_SEQUENCE.length - 1];
      el.classList.remove('is-namaste', 'is-final', 'is-switching');
      void el.offsetWidth;
      el.textContent = item.text;
      el.setAttribute('lang', item.lang);
      if (item.cls) el.classList.add(item.cls);
    };

    const resetGreetingSequence = () => {
      clearGreetTimers();
      greetStarted = false;
      greetDone = false;
      setGreetingEl(reducedMotion ? GREETING_SEQUENCE.length - 1 : 0);
    };

    const startGreetingSequence = () => {
      if (greetStarted || disposed) return;
      greetStarted = true;
      if (reducedMotion) {
        greetDone = true;
        setGreetingEl(GREETING_SEQUENCE.length - 1);
        return;
      }
      let offset = 0;
      const advance = (idx) => {
        if (disposed || !greetStarted) return;
        const el = subTextRef.current;
        if (idx > 0 && el) {
          el.classList.add('is-switching');
          const swapId = setTimeout(() => {
            if (disposed || !greetStarted) return;
            setGreetingEl(idx);
          }, 150);
          greetTimers.push(swapId);
        } else {
          setGreetingEl(idx);
        }
        const item = GREETING_SEQUENCE[idx];
        if (idx >= GREETING_SEQUENCE.length - 1) {
          greetDone = true;
          return;
        }
        offset = item.holdMs;
        const nextId = setTimeout(() => advance(idx + 1), offset);
        greetTimers.push(nextId);
      };
      advance(0);
    };

    const applyShockwaveMask = ({ active, completed, dp } = {}) => {
      if (completed || (dp ?? 0) >= 0.55) {
        if (!greetStarted) startGreetingSequence();
        const hdr = document.getElementById('siteHeader');
        if (hdr && completed) {
          if (!hdr.classList.contains('is-visible')) hdr.classList.add('is-visible');
          if (!hdr.classList.contains('is-below-hero') && hdr.classList.contains('is-hidden')) {
            hdr.classList.remove('is-hidden');
          }
          const nextHeaderActive = !hdr.classList.contains('is-hidden');
          if (document.body.classList.contains('is-header-active') !== nextHeaderActive) {
            document.body.classList.toggle('is-header-active', nextHeaderActive);
          }
          if (!document.body.classList.contains('is-rail-ready')) {
            document.body.classList.add('is-rail-ready');
          }
        }
      } else if (!active && (dp ?? 0) < 0.15 && (greetStarted || greetDone)) {
        resetGreetingSequence();
      }
    };

    let lastWordIn = -1;
    const applyWordmark = (flightProgress) => {
      const wordIn = smoothstep(WORDMARK_START, 0.74, flightProgress);
      if (wordIn === lastWordIn) return;
      lastWordIn = wordIn;
      const wordY = (1 - wordIn) * 28;
      const wordScale = 0.88 + wordIn * 0.12;
      if (wordmarkWrapRef.current) {
        wordmarkWrapRef.current.style.opacity = wordIn.toFixed(3);
        wordmarkWrapRef.current.style.visibility = wordIn > 0.01 ? 'visible' : 'hidden';
        wordmarkWrapRef.current.style.transform = `translate3d(-50%, calc(-50% + ${wordY.toFixed(1)}px), 0) scale(${wordScale.toFixed(4)})`;
      }
      const nextInteractive = flightProgress >= 0.72;
      if (nextInteractive !== wordInteractiveRef.current) {
        wordInteractiveRef.current = nextInteractive;
        setWordInteractive(nextInteractive);
      }
      if (leftTextRef.current) {
        leftTextRef.current.style.transform = `translate3d(${((1 - wordIn) * -22).toFixed(1)}px, 0, 0)`;
      }
      if (rightTextRef.current) {
        rightTextRef.current.style.transform = `translate3d(${((1 - wordIn) * 22).toFixed(1)}px, 0, 0)`;
      }
    };

    let pastHero = false;
    let landing = false;
    const updateChrome = () => {
      const showChrome = landing || pastHero;
      const header = document.getElementById('siteHeader');
      if (header) {
        if (header.classList.contains('is-visible') !== showChrome) {
          header.classList.toggle('is-visible', showChrome);
        }
        if (header.inert !== !showChrome) {
          header.inert = !showChrome;
        }
        if (landing && !pastHero && !header.classList.contains('is-below-hero') && header.classList.contains('is-hidden')) {
          header.classList.remove('is-hidden');
        }
        const nextHeaderActive = showChrome && !header.classList.contains('is-hidden');
        if (document.body.classList.contains('is-header-active') !== nextHeaderActive) {
          document.body.classList.toggle('is-header-active', nextHeaderActive);
        }
      }
      if (document.body.classList.contains('is-rail-ready') !== showChrome) {
        document.body.classList.toggle('is-rail-ready', showChrome);
      }
    };

    // Scrolling can get ahead of the extended cruise. Reveal each element
    // with its rendered flight phase, even if the scroll has already stopped.
    let lastSubIn = -1;
    const applyFlightProgress = (p) => {
      applyWordmark(p);
      if (p < 0.84 && (greetStarted || greetDone)) resetGreetingSequence();
      const subIn = smoothstep(0.86, 0.91, p);
      if (subIn !== lastSubIn && subTextRef.current) {
        lastSubIn = subIn;
        subTextRef.current.style.opacity = subIn.toFixed(3);
        subTextRef.current.style.setProperty('--ar-sub-y', `${((1 - subIn) * 14).toFixed(1)}px`);
      }
      if (landing !== (p >= 0.88)) {
        landing = p >= 0.88;
        updateChrome();
      }
    };

    const applyVisualState = () => {
      pastHero = window.scrollY > trackTop + heroSpan * 0.92;
      const nextShowEnter = curScrollP <= 0.015;
      if (nextShowEnter !== showEnterBtnRef.current) {
        showEnterBtnRef.current = nextShowEnter;
        setShowEnterBtn(nextShowEnter);
      }
      if (!engineRef.current || reducedMotion) applyFlightProgress(curScrollP);
      updateChrome();
    };

    let curCoreP = 0;
    let curStatorP = 0;
    let curBreath = 0.2;

    const pushPowerToEngine = () => {
      engineRef.current?.setPowerState({
        slotLevels,
        coreP: curCoreP,
        statorP: curStatorP,
        ringRimP: curRingPower,
        breath: curBreath,
      });
    };

    const startBreathLoop = () => {
      if (reducedMotion || disposed || breathRaf) return;
      const startTs = performance.now();
      const tick = (now) => {
        breathRaf = 0;
        if (disposed || !isVisible) return;
        const sec = (now - startTs) * 0.001;
        curBreath = Math.sin(sec * 1.5) * 0.5 + 0.5;
        engineRef.current?.setPowerState({ breath: curBreath });
        breathRaf = requestAnimationFrame(tick);
      };
      breathRaf = requestAnimationFrame(tick);
    };

    const applySettledState = () => {
      curRingPower = 1;
      curUiPower = 1;
      curCoreP = 1;
      curStatorP = 1;
      curBreath = 0.25;
      curScrollP = readScrollProgress();
      for (let i = 0; i < 10; i += 1) slotLevels[i] = 1;
      pushPowerToEngine();
      syncTargetORect();
      engineRef.current?.setScrollProgress(curScrollP, true);
      stageEl.classList.add('is-lit', 'is-settled');
      applyVisualState();
      startBreathLoop();
    };

    const runBootSequence = () => {
      if (bootStarted || disposed) return;
      bootStarted = true;
      engineRef.current?.setActive(isVisible);
      if (reducedMotion || readScrollProgress() > 0.04) {
        applySettledState();
        return;
      }

      let bootClock = 0;
      let lastTs = performance.now();
      const step = (now) => {
        bootRaf = 0;
        if (disposed) return;
        const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) * 0.001));
        lastTs = now;
        bootClock += dt;
        const t = bootClock;

        curCoreP = smoothstep(0.06, 0.62, t);
        curStatorP = smoothstep(0.28, 0.96, t);
        for (let i = 0; i < 10; i += 1) {
          slotLevels[i] = evalSlotLevel(i, t);
        }
        curRingPower = evalRingFlicker(t);
        curUiPower = smoothstep(1.24, 1.78, t);
        const done = t >= 1.85;
        curBreath = done ? 0.2 : 0;

        pushPowerToEngine();
        stageEl.classList.toggle('is-lit', curRingPower >= 0.95);
        stageEl.classList.toggle('is-settled', done);

        if (!done) bootRaf = requestAnimationFrame(step);
        else startBreathLoop();
      };
      bootRaf = requestAnimationFrame(step);
    };

    applyVisualState();

    const rendererController = new AbortController();
    import('../engine/rocketRenderer')
      .then(async ({ mountRocketRenderer }) => {
        if (disposed) return;
        const api = await mountRocketRenderer(canvasHost, {
          signal: rendererController.signal,
          reducedMotion,
          onFlightProgress: reducedMotion ? undefined : applyFlightProgress,
          onShockwave: (state) => {
            if (disposed) return;
            applyShockwaveMask(state);
          },
          onWake: (wakeState) => {
            if (disposed) return;
            window.dispatchEvent(new CustomEvent('technovation:rocket-wake', { detail: wakeState }));
          },
          onReady: () => {
            stageEl.classList.add('has-webgl');
            signalHeroReady();
          },
        });
        if (disposed) return;
        engineRef.current = api;
        if (api) {
          api.setActive(isVisible && bootStarted);
          window.__tvMk1Metrics = () => api.getMetrics();
          syncTargetORect();
          // Push latest powerState immediately so reactor & ring NEVER remain dark if boot finished during import!
          pushPowerToEngine();
          api.setScrollProgress(curScrollP, true);
          if (reducedMotion || window.__tvHeroBooted) runBootSequence();
        } else {
          signalHeroReady();
          if (window.__tvHeroBooted) runBootSequence();
        }
      })
      .catch((err) => {
        console.error('Arc Rocket hero init failed:', err);
        signalHeroReady();
        if (window.__tvHeroBooted) runBootSequence();
      });

    const onBoot = () => runBootSequence();
    if (window.__tvHeroBooted) runBootSequence();
    else window.addEventListener('technovation:hero-boot', onBoot, { once: true });

    const onPointerMove = (e) => {
      if (!isVisible || !engineRef.current) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      engineRef.current.setPointer(nx, ny);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onScroll = () => {
      // The sticky canvas fades out a viewport before its tall track leaves
      // the screen. Stop GPU work as soon as About covers it.
      const visible = window.scrollY < trackTop + heroSpan;
      if (visible !== isVisible) {
        isVisible = visible;
        engineRef.current?.setActive(visible && bootStarted);
        if (visible && stageEl.classList.contains('is-settled')) startBreathLoop();
      }
      if (pastHero && curScrollP === 1 && window.scrollY > trackTop + heroSpan * 0.92) return;
      curScrollP = readScrollProgress();
      if (curScrollP > 0.04 && !stageEl.classList.contains('is-settled')) {
        curRingPower = 1;
        curUiPower = 1;
        curCoreP = 1;
        curStatorP = 1;
        for (let i = 0; i < 10; i += 1) slotLevels[i] = 1;
        pushPowerToEngine();
      }
      engineRef.current?.setScrollProgress(curScrollP);
      applyVisualState();
    };
    const onResize = () => {
      const oldSpan = flightSpan;
      measureTrack();
      if (autoScroll.isAnimating && oldSpan !== flightSpan) {
        autoScroll.startY *= flightSpan / oldSpan;
        autoScroll.targetY = autoScroll.dir === 1 ? getHeroEndY() : 0;
      }
      syncTargetORect();
      onScroll();
    };

    // Smooth one-shot bidirectional auto-scroll controller (Start <-> Settled TECHN[O]VATION)
    const FULL_DURATION_MS = 14000;
    const autoScroll = {
      isAnimating: false,
      dir: 0,
      rafId: 0,
      startY: 0,
      targetY: 0,
      startTs: 0,
      touchStartY: null,
      touchTriggered: false,
    };

    const getHeroEndY = () => Math.max(0, Math.round(trackTop + flightSpan));

    const stopAutoScroll = () => {
      if (autoScroll.rafId) {
        cancelAnimationFrame(autoScroll.rafId);
        autoScroll.rafId = 0;
      }
      autoScroll.isAnimating = false;
      autoScroll.dir = 0;
    };

    const startAutoScroll = (dir, endY) => {
      const startY = window.scrollY;
      const targetY = dir === 1 ? endY : 0;
      if (Math.abs(targetY - startY) < 2) {
        window.scrollTo(0, targetY);
        stopAutoScroll();
        return;
      }

      if (reducedMotion) {
        stopAutoScroll();
        window.scrollTo(0, targetY);
        return;
      }

      if (autoScroll.rafId) {
        cancelAnimationFrame(autoScroll.rafId);
        autoScroll.rafId = 0;
      }

      autoScroll.isAnimating = true;
      autoScroll.dir = dir;
      autoScroll.startY = startY;
      autoScroll.targetY = targetY;
      autoScroll.startTs = performance.now() - 16;
      const duration = Math.max(
        400,
        Math.round((Math.abs(targetY - startY) / Math.max(1, endY)) * FULL_DURATION_MS)
      );
      const timeline = createFlightTimeline(startY / endY, targetY / endY, duration);

      const step = (now) => {
        if (disposed || !autoScroll.isAnimating) return;
        const eased = timeline(now - autoScroll.startTs);
        const nextY = autoScroll.startY + (autoScroll.targetY - autoScroll.startY) * eased;
        window.scrollTo(0, nextY);
        if (eased < 1) {
          autoScroll.rafId = requestAnimationFrame(step);
        } else {
          stopAutoScroll();
        }
      };

      autoScroll.rafId = requestAnimationFrame(step);
    };

    startForwardRef.current = () => {
      if (disposed) return;
      showEnterBtnRef.current = false;
      setShowEnterBtn(false);
      startAutoScroll(1, getHeroEndY());
    };

    const handleScrollIntent = (dir, e) => {
      if (disposed || !dir) return;
      const curY = window.scrollY;
      const endY = getHeroEndY();

      if (autoScroll.isAnimating) {
        e.preventDefault();
        if (dir !== autoScroll.dir) {
          startAutoScroll(dir, endY);
        }
        return;
      }

      // Only intercept within the Hero's animated scroll range; leave About and hold scrolling untouched
      if (curY > endY + 4) return;
      if (dir === 1 && curY >= endY - 4) return;
      if (dir === -1 && curY <= 2) return;

      e.preventDefault();
      startAutoScroll(dir, endY);
    };

    const onWheel = (e) => {
      if (e.ctrlKey || e.metaKey) return;
      const dir = e.deltaY > 0 ? 1 : e.deltaY < 0 ? -1 : 0;
      handleScrollIntent(dir, e);
    };

    const onTouchStart = (e) => {
      if (e.touches.length !== 1) {
        autoScroll.touchStartY = null;
        return;
      }
      autoScroll.touchStartY = e.touches[0].clientY;
      autoScroll.touchTriggered = false;
    };

    const onTouchMove = (e) => {
      if (autoScroll.touchStartY === null || e.touches.length !== 1) return;
      const dy = autoScroll.touchStartY - e.touches[0].clientY;
      if (autoScroll.isAnimating) {
        e.preventDefault();
      }
      if (autoScroll.touchTriggered || Math.abs(dy) < 18) return;
      const dir = dy > 0 ? 1 : -1;
      autoScroll.touchTriggered = true;
      handleScrollIntent(dir, e);
    };

    const onSectionJump = () => {
      stopAutoScroll();
      curScrollP = 1;
      engineRef.current?.setScrollProgress(1, true);
      applyFlightProgress(1);
      applyVisualState();
    };
    window.addEventListener('technovation:section-jump', onSectionJump);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.visualViewport?.addEventListener('resize', onResize, { passive: true });
    document.fonts?.ready?.then(() => {
      if (!disposed) syncTargetORect();
    });

    return () => {
      disposed = true;
      document.body.classList.remove('has-metallic-hero', 'has-arc-rocket-hero');
      window.removeEventListener('technovation:hero-boot', onBoot);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('technovation:section-jump', onSectionJump);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      stopAutoScroll();
      startForwardRef.current = () => {};
      clearGreetTimers();
      if (bootRaf) cancelAnimationFrame(bootRaf);
      if (breathRaf) cancelAnimationFrame(breathRaf);
      if (window.__tvMk1Metrics) delete window.__tvMk1Metrics;
      rendererController.abort();
      engineRef.current = null;
    };
  }, []);

  return (
    <section
      className="ar-stage"
      id="arcRocketHero"
      ref={stageRef}
      aria-label="Technovation — The Networking Club"
    >
      {/* Obsidian brushed-metal aerospace space chamber */}
      <div className="ar-space-bg" aria-hidden="true">
        <div className="ar-space-sheen" />
        <div className="ar-space-grain" />
      </div>

      {/* Subtle architectural 5-column hairlines */}
      <div className="ar-grid-lines" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>

      {/* TECHN[O]VATION wordmark with pixel-measured circular landing slot for the Arc Reactor */}
      <div
        className={`ar-wordmark-wrap${wordInteractive ? ' is-interactive' : ''}`}
        ref={wordmarkWrapRef}
      >
        <h1 className="ar-wordmark" ref={wordmarkRef} aria-label="Technovation">
          <span
            className="ar-word-seg ar-word-seg--left"
            ref={leftTextRef}
            data-text="TECHN"
            aria-hidden="true"
          >
            <span className="ar-word-seg-sizer">TECHN</span>
            <HeroParticleWord text="TECHN" active={wordInteractive} />
          </span>
          <span className="ar-o-slot" id="arOSlot" ref={oSlotRef} aria-hidden="true">
            O
          </span>
          <span
            className="ar-word-seg ar-word-seg--right"
            ref={rightTextRef}
            data-text="VATION"
            aria-hidden="true"
          >
            <span className="ar-word-seg-sizer">VATION</span>
            <HeroParticleWord text="VATION" active={wordInteractive} />
          </span>
        </h1>
        <div className="ar-greeting-slot" aria-label="The Networking Club">
          <p className="ar-sub" ref={subTextRef} lang="en">Hello</p>
        </div>
      </div>

      {/* 3D Aerospace WebGL Canvas (renders above text so rocket & diamond reactor physically land into "O" + smoke billows in front!) */}
      <div className="ar-canvas-wrap" ref={canvasHostRef} aria-hidden="true" />

      {/* Minimal bottom-right ENTER CTA for visitors who prefer clicking over scrolling */}
      <button
        type="button"
        className={`ar-enter-btn${showEnterBtn ? ' is-visible' : ''}`}
        onClick={() => startForwardRef.current()}
        aria-label="Enter Technovation"
        tabIndex={showEnterBtn ? 0 : -1}
      >
        <span>ENTER</span>
        <span className="ar-enter-arrow" aria-hidden="true">→</span>
      </button>
    </section>
  );
}

export default memo(ArcRocketHero);
