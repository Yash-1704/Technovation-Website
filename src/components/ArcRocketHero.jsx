import { memo, useEffect, useRef } from 'react';
import { signalHeroReady } from '../engine/appLoader';
import { clamp, easeOutCubic, smoothstep } from '../utils/device';

const RING_FLICKER_KEYFRAMES = [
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

const SLOT_PAIR_ORDER = [0, 1, 2, 3, 4, 4, 3, 2, 1, 0];

/**
 * Cold-cathode / studio-tube ballast flicker curve for the rear white quartz ring.
 * Immediately dark at Frame 0, flickers to life while the diamond Arc Reactor ignites.
 */
function evalRingFlicker(t) {
  if (t < 0.34) return 0;
  if (t >= 1.56) return 1;
  for (let i = 0; i < RING_FLICKER_KEYFRAMES.length - 1; i += 1) {
    const [t0, v0] = RING_FLICKER_KEYFRAMES[i];
    const [t1, v1] = RING_FLICKER_KEYFRAMES[i + 1];
    if (t >= t0 && t <= t1) {
      const k = (t - t0) / Math.max(0.0001, t1 - t0);
      return v0 + (v1 - v0) * k;
    }
  }
  return 1;
}

/** Symmetric paired ignition across the 10 reactor slots */
function evalSlotLevel(idx, t) {
  const order = SLOT_PAIR_ORDER[idx] ?? 0;
  const start = 0.12 + order * 0.11;
  const end = start + 0.46;
  if (t <= start) return 0;
  if (t >= end) return 1;
  const u = (t - start) / (end - start);
  const eased = easeOutCubic(u);
  const ripple = Math.sin(u * Math.PI * 5.0) * 0.06 * (1 - u);
  return clamp(eased + ripple, 0, 1.06);
}

/**
 * Technovation Aerospace Launch Hero ("Hero IS the Loader"):
 * - Beat 0 (Auto-boot): Centered rounded-diamond Mk-I Arc Reactor in front of crisp tight white ring. Zero text/nav.
 * - Beat 1 (p=0.00..0.22): Cradle jaws release & sink; reactor detaches and rotates away into space.
 * - Beat 2 (p=0.16..0.42): 5 brushed-stainless & riveted titanium rocket stages lock flush onto reactor spine.
 * - Beat 3 (p=0.36..0.62): Spaceflight pan/zoom with parallax stars & Mach shock-diamond thruster plume.
 * - Beat 4 (p=0.58..0.76): Rocket banks back front-facing; "TECHN[ ]VATION" reveals with open pixel-measured "O" slot.
 * - Beat 5 (p=0.70..0.94): Retrograde landing legs deploy, exhaust smoke billows, reactor lands dead-center inside "O"!
 *   Navbar, persistent dot rail, and "The Networking Club" subtitle appear right after touchdown.
 */
function ArcRocketHero() {
  const stageRef = useRef(null);
  const canvasHostRef = useRef(null);
  const wordmarkWrapRef = useRef(null);
  const leftTextRef = useRef(null);
  const rightTextRef = useRef(null);
  const oSlotRef = useRef(null);
  const subRuleRef = useRef(null);
  const subTextRef = useRef(null);
  const scrollCueRef = useRef(null);
  const engineRef = useRef(null);

  useEffect(() => {
    const stageEl = stageRef.current;
    const canvasHost = canvasHostRef.current;
    if (!stageEl || !canvasHost) return undefined;

    document.body.classList.add('has-metallic-hero', 'has-arc-rocket-hero');
    const reducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const trackEl = document.getElementById('introTrack') || stageEl;
    let headerEl = document.getElementById('siteHeader');

    let disposed = false;
    let bootRaf = 0;
    let breathRaf = 0;
    let scrollRaf = 0;
    let bootStarted = false;
    let isVisible = true;
    let isTabVisible = document.visibilityState !== 'hidden';
    let curRingPower = 0;
    let curUiPower = 0;
    let curScrollP = 0;
    const slotLevels = new Array(10).fill(0);

    // Cached layout metrics (refreshed on mount, resize, ResizeObserver, fonts ready)
    let cachedVH = Math.max(1, window.innerHeight);
    let cachedVW = Math.max(1, window.innerWidth);
    let trackDocTop = 0;
    let trackSpan = 1;
    let trackHeight = 1;
    let cachedORect = null;
    let oRectDirty = true;
    let wasTrackStuck = true;
    let lastWordYApplied = 26;

    // Dirty-checked DOM write caches to avoid redundant style/class recalculations
    let lastWordOpStr = '';
    let lastWordVis = '';
    let lastWordTransform = '';
    let lastLeftTransform = '';
    let lastRightTransform = '';
    let lastSubOpStr = '';
    let lastSubRuleTransform = '';
    let lastSubTextTransform = '';
    let lastCueOpStr = '';
    let lastCuePE = '';
    let lastIsLit = null;
    let lastIsSettled = null;

    const measureTrackMetrics = () => {
      cachedVH = Math.max(1, window.innerHeight);
      cachedVW = Math.max(1, window.innerWidth);
      const rect = trackEl.getBoundingClientRect();
      trackDocTop = rect.top + window.scrollY;
      trackHeight = Math.max(1, rect.height);
      trackSpan = Math.max(1, rect.height - cachedVH);
    };

    const readScrollProgress = () => {
      const top = trackDocTop - window.scrollY;
      return clamp(-top / trackSpan, 0, 1);
    };

    const isTrackStuckNow = () => {
      const top = trackDocTop - window.scrollY;
      return top <= 1 && top + trackHeight >= cachedVH - 1;
    };

    const pushORectToEngine = () => {
      if (cachedORect && engineRef.current) {
        engineRef.current.setTargetORect(cachedORect);
      }
    };

    const measureORect = () => {
      if (!oSlotRef.current || !wordmarkWrapRef.current) return null;
      // Measure O-slot at its resting center (undoing active wordY glide offset so mobile & mid-reveal land dead-center!)
      const rect = oSlotRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return cachedORect;
      cachedORect = {
        left: rect.left,
        top: rect.top - lastWordYApplied,
        width: rect.width,
        height: rect.height,
      };
      oRectDirty = false;
      pushORectToEngine();
      return cachedORect;
    };

    const syncTargetORect = (force = false) => {
      if (force || oRectDirty || !cachedORect) {
        measureORect();
      } else {
        pushORectToEngine();
      }
    };

    const getHeaderEl = () => {
      if (!headerEl || !headerEl.isConnected) {
        headerEl = document.getElementById('siteHeader');
      }
      return headerEl;
    };

    const applyVisualState = () => {
      const sp = curScrollP;
      const stuck = isTrackStuckNow();
      if (stuck && !wasTrackStuck) {
        oRectDirty = true;
      }
      wasTrackStuck = stuck;

      // "TECHN[ ]VATION" reveals calmly as the rocket banks to front-face (p = 0.58 -> 0.74)
      const wordIn = smoothstep(0.58, 0.74, sp);
      const wordY = (1 - wordIn) * 26;
      lastWordYApplied = wordY;
      const wordOpStr = wordIn.toFixed(3);
      const wordVis = wordIn > 0.01 ? 'visible' : 'hidden';
      const wordTransform = `translate3d(-50%, calc(-50% + ${wordY.toFixed(1)}px), 0)`;
      if (wordmarkWrapRef.current) {
        if (wordOpStr !== lastWordOpStr) {
          wordmarkWrapRef.current.style.opacity = wordOpStr;
          lastWordOpStr = wordOpStr;
        }
        if (wordVis !== lastWordVis) {
          wordmarkWrapRef.current.style.visibility = wordVis;
          lastWordVis = wordVis;
        }
        if (wordTransform !== lastWordTransform) {
          wordmarkWrapRef.current.style.transform = wordTransform;
          lastWordTransform = wordTransform;
        }
      }
      const leftTransform = `translate3d(${((1 - wordIn) * -22).toFixed(1)}px, 0, 0)`;
      if (leftTextRef.current && leftTransform !== lastLeftTransform) {
        leftTextRef.current.style.transform = leftTransform;
        lastLeftTransform = leftTransform;
      }
      const rightTransform = `translate3d(${((1 - wordIn) * 22).toFixed(1)}px, 0, 0)`;
      if (rightTextRef.current && rightTransform !== lastRightTransform) {
        rightTextRef.current.style.transform = rightTransform;
        lastRightTransform = rightTransform;
      }

      // Subtitle + cobalt rule reveal cleanly right as the Arc Reactor touches down inside the "O"
      const subIn = smoothstep(0.83, 0.94, sp);
      const subOpStr = subIn.toFixed(3);
      const subRuleTransform = `scaleX(${subIn.toFixed(4)})`;
      if (subRuleRef.current) {
        if (subOpStr !== lastSubOpStr) subRuleRef.current.style.opacity = subOpStr;
        if (subRuleTransform !== lastSubRuleTransform) {
          subRuleRef.current.style.transform = subRuleTransform;
          lastSubRuleTransform = subRuleTransform;
        }
      }
      const subTextTransform = `translate3d(0, ${((1 - subIn) * 14).toFixed(1)}px, 0)`;
      if (subTextRef.current) {
        if (subOpStr !== lastSubOpStr) subTextRef.current.style.opacity = subOpStr;
        if (subTextTransform !== lastSubTextTransform) {
          subTextRef.current.style.transform = subTextTransform;
          lastSubTextTransform = subTextTransform;
        }
      }
      lastSubOpStr = subOpStr;

      // Minimal scroll prompt visible only on Beat 0 arrival
      const cueOp = curUiPower * (1 - smoothstep(0.02, 0.12, sp)) * 0.76;
      const cueOpStr = cueOp.toFixed(3);
      const cuePE = cueOp > 0.12 ? 'auto' : 'none';
      if (scrollCueRef.current) {
        if (cueOpStr !== lastCueOpStr) {
          scrollCueRef.current.style.opacity = cueOpStr;
          lastCueOpStr = cueOpStr;
        }
        if (cuePE !== lastCuePE) {
          scrollCueRef.current.style.pointerEvents = cuePE;
          lastCuePE = cuePE;
        }
      }

      // IMPORTANT per user direction: website navbar & dot rail reveal AFTER rocket lands in "O" (or past hero)!
      const pastHero = window.scrollY > cachedVH * 1.45;
      const showChrome = sp >= 0.80 || pastHero;
      const header = getHeaderEl();
      if (header) {
        if (header.classList.contains('is-visible') !== showChrome) {
          header.classList.toggle('is-visible', showChrome);
        }
        // Only force header visible during the hero landing; below the hero, typewriterIntro scroll logic owns .is-hidden
        if (
          showChrome &&
          sp >= 0.80 &&
          !pastHero &&
          !header.classList.contains('is-below-hero') &&
          header.classList.contains('is-hidden')
        ) {
          header.classList.remove('is-hidden');
        }
        const headerActive = showChrome && !header.classList.contains('is-hidden');
        if (document.body.classList.contains('is-header-active') !== headerActive) {
          document.body.classList.toggle('is-header-active', headerActive);
        }
      }
      if (document.body.classList.contains('is-rail-ready') !== showChrome) {
        document.body.classList.toggle('is-rail-ready', showChrome);
      }

      if (oRectDirty && stuck) {
        measureORect();
      }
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

    const setStageFlag = (flag, on) => {
      if (flag === 'is-lit') {
        if (lastIsLit === on) return;
        lastIsLit = on;
      } else if (flag === 'is-settled') {
        if (lastIsSettled === on) return;
        lastIsSettled = on;
      }
      stageEl.classList.toggle(flag, on);
    };

    const stopBreathLoop = () => {
      if (breathRaf) {
        cancelAnimationFrame(breathRaf);
        breathRaf = 0;
      }
    };

    const startBreathLoop = () => {
      if (reducedMotion || disposed || !isVisible || !isTabVisible || breathRaf) return;
      const startTs = performance.now();
      const tick = (now) => {
        breathRaf = 0;
        if (disposed || !isVisible || !isTabVisible) return;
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
      engineRef.current?.setScrollProgress(curScrollP, true);
      setStageFlag('is-lit', true);
      setStageFlag('is-settled', true);
      applyVisualState();
      syncTargetORect(true);
      startBreathLoop();
    };

    const runBootSequence = () => {
      if (bootStarted || disposed) return;
      bootStarted = true;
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
        curScrollP = readScrollProgress();
        const done = t >= 1.85;
        curBreath = done ? 0.2 : 0;

        pushPowerToEngine();
        engineRef.current?.setScrollProgress(curScrollP);
        setStageFlag('is-lit', curRingPower >= 0.95);
        setStageFlag('is-settled', done);
        applyVisualState();

        if (!done) bootRaf = requestAnimationFrame(step);
        else startBreathLoop();
      };
      bootRaf = requestAnimationFrame(step);
    };

    measureTrackMetrics();
    curScrollP = readScrollProgress();
    wasTrackStuck = isTrackStuckNow();
    applyVisualState();

    import('../engine/arcRocketHero3D')
      .then(({ initArcRocketHero3D }) => {
        if (disposed) return;
        const api = initArcRocketHero3D(canvasHost, {
          getORect: () => cachedORect,
          onReady: () => {
            stageEl.classList.add('has-webgl');
            syncTargetORect(true);
            signalHeroReady();
          },
        });
        engineRef.current = api;
        if (api) {
          window.__tvMk1Metrics = () => api.getMetrics();
          api.setActive(isVisible && isTabVisible);
          syncTargetORect(false);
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
      if (!isVisible || !isTabVisible || !engineRef.current) return;
      const nx = (e.clientX / cachedVW) * 2 - 1;
      const ny = (e.clientY / cachedVH) * 2 - 1;
      engineRef.current.setPointer(nx, ny);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const flushScroll = () => {
      scrollRaf = 0;
      if (disposed) return;
      curScrollP = readScrollProgress();
      if (curScrollP > 0.04 && !lastIsSettled) {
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
    const onScroll = () => {
      if (!scrollRaf) {
        scrollRaf = requestAnimationFrame(flushScroll);
      }
    };
    const onResize = () => {
      measureTrackMetrics();
      oRectDirty = true;
      onScroll();
    };
    const onFontsRefresh = () => {
      if (disposed) return;
      oRectDirty = true;
      if (isTrackStuckNow()) measureORect();
    };
    const onVisibilityChange = () => {
      isTabVisible = document.visibilityState !== 'hidden';
      const active = isVisible && isTabVisible;
      engineRef.current?.setActive(active);
      if (active && lastIsSettled) startBreathLoop();
      else stopBreathLoop();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (document.fonts) {
      document.fonts.ready.then(onFontsRefresh).catch(() => {});
      document.fonts.addEventListener?.('loadingdone', onFontsRefresh);
    }

    const trackRo = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          measureTrackMetrics();
          oRectDirty = true;
        })
      : null;
    trackRo?.observe(trackEl);

    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            const vis = entries.some((entry) => entry.isIntersecting);
            isVisible = vis;
            const active = isVisible && isTabVisible;
            engineRef.current?.setActive(active);
            if (active && lastIsSettled) startBreathLoop();
            else if (!active) stopBreathLoop();
          },
          { threshold: 0.01 }
        )
      : null;
    io?.observe(trackEl);

    return () => {
      disposed = true;
      document.body.classList.remove('has-metallic-hero', 'has-arc-rocket-hero');
      window.removeEventListener('technovation:hero-boot', onBoot);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.fonts?.removeEventListener?.('loadingdone', onFontsRefresh);
      trackRo?.disconnect();
      io?.disconnect();
      if (bootRaf) cancelAnimationFrame(bootRaf);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      stopBreathLoop();
      if (window.__tvMk1Metrics) delete window.__tvMk1Metrics;
      engineRef.current?.dispose();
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
      <div className="ar-wordmark-wrap" ref={wordmarkWrapRef}>
        <h1 className="ar-wordmark" aria-label="Technovation">
          <span className="ar-word-seg ar-word-seg--left" ref={leftTextRef} aria-hidden="true">
            TECHN
          </span>
          <span className="ar-o-slot" id="arOSlot" ref={oSlotRef} aria-hidden="true">
            O
          </span>
          <span className="ar-word-seg ar-word-seg--right" ref={rightTextRef} aria-hidden="true">
            VATION
          </span>
        </h1>
        <span className="ar-sub-rule" ref={subRuleRef} aria-hidden="true" />
        <p className="ar-sub" ref={subTextRef}>The Networking Club</p>
      </div>

      {/* 3D Aerospace WebGL Canvas (renders above text so rocket & diamond reactor physically land into "O" + smoke billows in front!) */}
      <div className="ar-canvas-wrap" ref={canvasHostRef} aria-hidden="true" />

      {/* Minimal scroll hairline cue (Beat 0 arrival only) */}
      <a
        href="#aboutSection"
        className="ar-scroll-cue"
        ref={scrollCueRef}
        aria-label="Scroll to launch"
      >
        <span className="ar-scroll-line" aria-hidden="true" />
        <span className="ar-scroll-label">Scroll</span>
      </a>
    </section>
  );
}

export default memo(ArcRocketHero);
