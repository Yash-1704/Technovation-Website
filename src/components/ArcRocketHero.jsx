import { memo, useEffect, useRef } from 'react';
import { signalHeroReady } from '../engine/appLoader';
import { clamp, easeOutCubic, smoothstep } from '../utils/device';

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

    let disposed = false;
    let bootRaf = 0;
    let breathRaf = 0;
    let bootStarted = false;
    let isVisible = true;
    let curRingPower = 0;
    let curUiPower = 0;
    let curScrollP = 0;
    const slotLevels = new Array(10).fill(0);

    const readScrollProgress = () => {
      const trackEl = document.getElementById('introTrack') || stageEl;
      const rect = trackEl.getBoundingClientRect();
      const span = Math.max(1, rect.height - window.innerHeight);
      return clamp(-rect.top / span, 0, 1);
    };

    const syncTargetORect = () => {
      if (!oSlotRef.current || !engineRef.current || !wordmarkWrapRef.current) return;
      // Measure O-slot at its resting center (undoing active wordY glide offset so mobile & mid-reveal land dead-center!)
      const rect = oSlotRef.current.getBoundingClientRect();
      const sp = curScrollP;
      const wordIn = smoothstep(0.58, 0.74, sp);
      const wordYOffset = (1 - wordIn) * 26;
      engineRef.current.setTargetORect({
        left: rect.left,
        top: rect.top - wordYOffset,
        width: rect.width,
        height: rect.height,
      });
    };

    const applyVisualState = () => {
      const sp = curScrollP;

      // "TECHN[ ]VATION" reveals calmly as the rocket banks to front-face (p = 0.58 -> 0.74)
      const wordIn = smoothstep(0.58, 0.74, sp);
      const wordY = (1 - wordIn) * 26;
      if (wordmarkWrapRef.current) {
        wordmarkWrapRef.current.style.opacity = wordIn.toFixed(3);
        wordmarkWrapRef.current.style.visibility = wordIn > 0.01 ? 'visible' : 'hidden';
        wordmarkWrapRef.current.style.transform = `translate3d(-50%, calc(-50% + ${wordY.toFixed(1)}px), 0)`;
      }
      if (leftTextRef.current) {
        leftTextRef.current.style.transform = `translate3d(${((1 - wordIn) * -22).toFixed(1)}px, 0, 0)`;
      }
      if (rightTextRef.current) {
        rightTextRef.current.style.transform = `translate3d(${((1 - wordIn) * 22).toFixed(1)}px, 0, 0)`;
      }

      // Subtitle + cobalt rule reveal cleanly right as the Arc Reactor touches down inside the "O"
      const subIn = smoothstep(0.83, 0.94, sp);
      if (subRuleRef.current) {
        subRuleRef.current.style.opacity = subIn.toFixed(3);
        subRuleRef.current.style.transform = `scaleX(${subIn.toFixed(4)})`;
      }
      if (subTextRef.current) {
        subTextRef.current.style.opacity = subIn.toFixed(3);
        subTextRef.current.style.transform = `translate3d(0, ${((1 - subIn) * 14).toFixed(1)}px, 0)`;
      }

      // Minimal scroll prompt visible only on Beat 0 arrival
      const cueOp = curUiPower * (1 - smoothstep(0.02, 0.12, sp)) * 0.76;
      if (scrollCueRef.current) {
        scrollCueRef.current.style.opacity = cueOp.toFixed(3);
        scrollCueRef.current.style.pointerEvents = cueOp > 0.12 ? 'auto' : 'none';
      }

      // IMPORTANT per user direction: website navbar & dot rail reveal AFTER rocket lands in "O" (or past hero)!
      const pastHero = window.scrollY > window.innerHeight * 1.45;
      const showChrome = sp >= 0.80 || pastHero;
      const header = document.getElementById('siteHeader');
      if (header) {
        header.classList.toggle('is-visible', showChrome);
        // Only force header visible during the hero landing; below the hero, typewriterIntro scroll logic owns .is-hidden
        if (showChrome && sp >= 0.80 && !pastHero && !header.classList.contains('is-below-hero')) {
          header.classList.remove('is-hidden');
        }
        document.body.classList.toggle(
          'is-header-active',
          showChrome && !header.classList.contains('is-hidden')
        );
      }
      document.body.classList.toggle('is-rail-ready', showChrome);
      syncTargetORect();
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
        syncTargetORect();
        engineRef.current?.setScrollProgress(curScrollP);
        stageEl.classList.toggle('is-lit', curRingPower >= 0.95);
        stageEl.classList.toggle('is-settled', done);
        applyVisualState();

        if (!done) bootRaf = requestAnimationFrame(step);
        else startBreathLoop();
      };
      bootRaf = requestAnimationFrame(step);
    };

    applyVisualState();

    import('../engine/arcRocketHero3D')
      .then(({ initArcRocketHero3D }) => {
        if (disposed) return;
        const api = initArcRocketHero3D(canvasHost, {
          getORect: () => {
            if (!oSlotRef.current) return null;
            const rect = oSlotRef.current.getBoundingClientRect();
            const wordIn = smoothstep(0.58, 0.74, curScrollP);
            const wordYOffset = (1 - wordIn) * 26;
            return {
              left: rect.left,
              top: rect.top - wordYOffset,
              width: rect.width,
              height: rect.height,
            };
          },
          onReady: () => {
            stageEl.classList.add('has-webgl');
            syncTargetORect();
            signalHeroReady();
          },
        });
        engineRef.current = api;
        if (api) {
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
      syncTargetORect();
      onScroll();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    const trackEl = document.getElementById('introTrack') || stageEl;
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            const vis = entries.some((entry) => entry.isIntersecting);
            isVisible = vis;
            engineRef.current?.setActive(vis);
            if (vis && stageEl.classList.contains('is-settled')) startBreathLoop();
            else if (!vis && breathRaf) {
              cancelAnimationFrame(breathRaf);
              breathRaf = 0;
            }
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
      io?.disconnect();
      if (bootRaf) cancelAnimationFrame(bootRaf);
      if (breathRaf) cancelAnimationFrame(breathRaf);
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
