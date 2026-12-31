import { memo, useEffect, useRef } from 'react';
import { signalHeroReady } from '../engine/appLoader';
import { clamp, easeOutCubic, smoothstep } from '../utils/device';
import '../styles/legacyMetallicHero.css';

/**
 * Cold-cathode / studio-tube ballast ignition curve for the rear white ring light.
 * Returns intensity in [0, 1]. Completely hidden until t = 1.95s, then flickers
 * realistically before locking steady at 1.0 by t = 3.45s.
 */
function evalRingFlicker(t) {
  if (t < 1.95) return 0;
  const keyframes = [
    [1.95, 0.0],
    [2.01, 0.62],
    [2.07, 0.03],
    [2.19, 0.0],
    [2.25, 0.26],
    [2.31, 0.04],
    [2.43, 0.06],
    [2.49, 0.80],
    [2.56, 0.16],
    [2.64, 0.12],
    [2.71, 0.94],
    [2.79, 0.44],
    [2.90, 0.98],
    [2.98, 0.84],
    [3.12, 1.0],
    [3.45, 1.0],
  ];
  if (t >= 3.45) return 1;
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

/**
 * Symmetric paired ignition across the 10 white quartz lighting slots around the reactor face.
 */
function evalSlotLevel(idx, t) {
  const pairOrder = [0, 1, 2, 3, 4, 4, 3, 2, 1, 0];
  const order = pairOrder[idx] ?? 0;
  const start = 0.62 + order * 0.20;
  const end = start + 0.62;
  if (t <= start) return 0;
  if (t >= end) return 1;
  const u = (t - start) / (end - start);
  const eased = easeOutCubic(u);
  const ripple = Math.sin(u * Math.PI * 5.0) * 0.08 * (1 - u);
  return clamp(eased + ripple, 0, 1.08);
}

/**
 * Refined Non-Revolving Scroll Hero Choreography (Apple / Polestar / Nothing inspired):
 * - Beat 0 (p=0.00..0.16): Cold-boot ignites dead-center bluish Mk-I reactor & tight 3D ring. Zero text shown.
 * - Beat 1 (p=0.16..0.44): Weighted glide center -> right (~24° poised 3/4 turn, NO 360° spin) with ring parallax lag;
 *   editorial typography ("Technovation" + cobalt rule + "The Networking Club") unmasks cleanly from baseline clips.
 * - Beat 2 (p=0.44..0.64): Calm reading plateau holding balanced Golden Ratio asymmetry.
 * - Beat 3 (p=0.64..1.00): Stratified optical exit — copy retracts upward first, ring expands/fades slower behind,
 *   reactor recedes subtly in Z while internal plasma exhales softly into AboutSection.
 */
function MetallicReactorHero() {
  const stageRef = useRef(null);
  const canvasHostRef = useRef(null);
  const lockupRef = useRef(null);
  const titleRef = useRef(null);
  const ruleRef = useRef(null);
  const subRef = useRef(null);
  const scrollCueRef = useRef(null);
  const detailsRef = useRef(null);
  const engineRef = useRef(null);

  useEffect(() => {
    const stageEl = stageRef.current;
    const canvasHost = canvasHostRef.current;
    if (!stageEl || !canvasHost) return undefined;

    document.body.classList.add('has-metallic-hero');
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

    // Exponential ease-out (Apple / Polestar industrial-luxury drawer curve)
    const easeOutExpoSoft = (x) => {
      const t = clamp(x, 0, 1);
      return 1 - Math.pow(1 - t, 3.6);
    };
    const easeInCubicSoft = (x) => {
      const t = clamp(x, 0, 1);
      return t * t * (2.2 - 1.2 * t);
    };

    const applyVisualState = () => {
      const sp = curScrollP;

      // 1. Beat 0 (p = 0.00..0.16): Zero text shown — dead-center Arc Reactor commands full stage.
      // 2. Beat 1 & 2 (p = 0.16..0.44): Staggered baseline-masked editorial reveal into freed left negative space.
      // 3. Beat 3 (p = 0.62..0.82): Refined reverse-cascade upward exit through clip masks slightly ahead of reactor recession.
      const titleIn = easeOutExpoSoft((sp - 0.18) / 0.18);
      const titleOut = easeInCubicSoft((sp - 0.65) / 0.16);
      const titleOp = curUiPower * titleIn * (1 - titleOut);
      const titleY = (1 - titleIn) * 108 - titleOut * 108;

      const ruleIn = easeOutExpoSoft((sp - 0.24) / 0.16);
      const ruleOut = easeInCubicSoft((sp - 0.64) / 0.14);
      const ruleScale = clamp(ruleIn * (1 - ruleOut), 0, 1);
      const ruleOrigin = sp >= 0.62 ? 'right center' : 'left center';

      const subIn = easeOutExpoSoft((sp - 0.28) / 0.16);
      const subOut = easeInCubicSoft((sp - 0.62) / 0.17);
      const subOp = curUiPower * subIn * (1 - subOut);
      const subY = (1 - subIn) * 116 - subOut * 116;

      if (lockupRef.current) {
        const anyVis = Math.max(titleOp, subOp, ruleScale * curUiPower) > 0.005;
        lockupRef.current.style.visibility = anyVis ? 'visible' : 'hidden';
      }
      if (titleRef.current) {
        titleRef.current.style.opacity = titleOp.toFixed(3);
        titleRef.current.style.transform = `translate3d(0, ${titleY.toFixed(2)}%, 0)`;
      }
      if (ruleRef.current) {
        const mobileCentered = window.innerWidth <= 768;
        ruleRef.current.style.transformOrigin = mobileCentered ? 'center center' : ruleOrigin;
        ruleRef.current.style.opacity = (curUiPower * ruleScale).toFixed(3);
        ruleRef.current.style.transform = `scaleX(${ruleScale.toFixed(4)})`;
      }
      if (subRef.current) {
        subRef.current.style.opacity = subOp.toFixed(3);
        subRef.current.style.transform = `translate3d(0, ${subY.toFixed(2)}%, 0)`;
      }

      // Bottom scroll cue visible solely on quiet Frame 1 center arrival
      const cueOp = curUiPower * (1 - smoothstep(0.02, 0.11, sp)) * 0.78;
      if (scrollCueRef.current) {
        scrollCueRef.current.style.opacity = cueOp.toFixed(3);
        scrollCueRef.current.style.pointerEvents = cueOp > 0.12 ? 'auto' : 'none';
      }
      if (detailsRef.current) {
        detailsRef.current.style.opacity = (curUiPower * (1 - smoothstep(0.02, 0.08, sp))).toFixed(3);
      }

      // Keep chrome eligible once booted or scrolled (auto-hide on scroll down / show on scroll up handled by .is-hidden)
      const showChrome = curUiPower >= 0.35 || sp > 0.02 || window.scrollY > 40;
      const header = document.getElementById('siteHeader');
      if (header) {
        header.classList.toggle('is-visible', showChrome);
        document.body.classList.toggle(
          'is-header-active',
          showChrome && !header.classList.contains('is-hidden')
        );
      }
      document.body.classList.toggle('is-rail-ready', showChrome);
    };

    const startBreathLoop = () => {
      if (reducedMotion || disposed || breathRaf) return;
      const startTs = performance.now();
      const tick = (now) => {
        breathRaf = 0;
        if (disposed || !isVisible) return;
        const sec = (now - startTs) * 0.001;
        const breath = Math.sin(sec * 1.45) * 0.5 + 0.5;
        engineRef.current?.setPowerState({ breath });
        breathRaf = requestAnimationFrame(tick);
      };
      breathRaf = requestAnimationFrame(tick);
    };

    const applySettledState = () => {
      curRingPower = 1;
      curUiPower = 1;
      curScrollP = readScrollProgress();
      for (let i = 0; i < 10; i += 1) slotLevels[i] = 1;
      engineRef.current?.setPowerState({
        slotLevels,
        coreP: 1,
        statorP: 1,
        ringRimP: 1,
        breath: 0.3,
      });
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

        const coreP = smoothstep(0.42, 1.38, t);
        const statorP = smoothstep(1.22, 2.22, t);
        for (let i = 0; i < 10; i += 1) {
          slotLevels[i] = evalSlotLevel(i, t);
        }
        curRingPower = evalRingFlicker(t);
        curUiPower = smoothstep(2.90, 3.82, t);
        curScrollP = readScrollProgress();
        const done = t >= 3.90;

        engineRef.current?.setPowerState({
          slotLevels,
          coreP,
          statorP,
          ringRimP: curRingPower,
          breath: done ? 0.25 : 0,
        });
        engineRef.current?.setScrollProgress(curScrollP);
        stageEl.classList.toggle('is-lit', curRingPower >= 0.95);
        stageEl.classList.toggle('is-settled', done);
        applyVisualState();

        if (!done) {
          bootRaf = requestAnimationFrame(step);
        } else {
          startBreathLoop();
        }
      };
      bootRaf = requestAnimationFrame(step);
    };

    applyVisualState();

    import('../engine/mk1PedestalReactor3D')
      .then(({ initMk1PedestalReactor3D }) => {
        if (disposed) return;
        const api = initMk1PedestalReactor3D(canvasHost, {
          onReady: () => {
            stageEl.classList.add('has-webgl');
            signalHeroReady();
          },
        });
        engineRef.current = api;
        if (api) {
          window.__tvMk1Metrics = () => api.getMetrics();
          if (reducedMotion || window.__tvHeroBooted) {
            runBootSequence();
          }
        } else {
          signalHeroReady();
          if (window.__tvHeroBooted) runBootSequence();
        }
      })
      .catch((err) => {
        console.error('Mk-I pedestal reactor init failed:', err);
        signalHeroReady();
        if (window.__tvHeroBooted) runBootSequence();
      });

    const onBoot = () => runBootSequence();
    if (window.__tvHeroBooted) {
      runBootSequence();
    } else {
      window.addEventListener('technovation:hero-boot', onBoot, { once: true });
    }

    const onScroll = () => {
      curScrollP = readScrollProgress();
      // If user scrolls before cold-boot completes, reveal chrome/lighting cleanly
      if (curScrollP > 0.04 && !stageEl.classList.contains('is-settled')) {
        curRingPower = 1;
        curUiPower = 1;
        for (let i = 0; i < 10; i += 1) slotLevels[i] = 1;
        engineRef.current?.setPowerState({ slotLevels, coreP: 1, statorP: 1, ringRimP: 1 });
      }
      engineRef.current?.setScrollProgress(curScrollP);
      applyVisualState();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    const trackEl = document.getElementById('introTrack') || stageEl;
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            const vis = entries.some((entry) => entry.isIntersecting);
            isVisible = vis;
            engineRef.current?.setActive(vis);
            if (vis && stageEl.classList.contains('is-settled')) {
              startBreathLoop();
            } else if (!vis && breathRaf) {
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
      document.body.classList.remove('has-metallic-hero');
      window.removeEventListener('technovation:hero-boot', onBoot);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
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
      className="mr-stage"
      id="metallicReactorHero"
      ref={stageRef}
      aria-label="Technovation — The Networking Club"
    >
      {/* Pure dark brushed-metallic chamber — zero bolts/screws on background for 60fps */}
      <div className="mr-metal-bg" aria-hidden="true">
        <div className="mr-metal-sheen" />
        <div className="mr-metal-grain" />
      </div>

      {/* Subtle architectural vertical grid hairlines (identical 5-column spacing to minimal loader) */}
      <div className="mr-grid-lines" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>

      {/* Real-time photoreal 3D Mk-I Arc Reactor + tight realistic 3D white ring light */}
      <div className="mr-canvas-wrap" ref={canvasHostRef} aria-hidden="true" />

      {/* Editorial baseline-masked lockup — hidden at center arrival, unmasks cleanly on side glide */}
      <div className="mr-hero-lockup" id="mrHeroLockup" ref={lockupRef}>
        <div className="mr-line-mask">
          <h1 className="mr-hero-title" ref={titleRef}>Technovation</h1>
        </div>
        <span className="mr-hero-rule" ref={ruleRef} aria-hidden="true" />
        <div className="mr-line-mask mr-line-mask--sub">
          <p className="mr-hero-sub" ref={subRef}>The Networking Club</p>
        </div>
      </div>

      {/* Whisper-minimal bottom hairline scroll cue (Frame 1 only) */}
      <a
        href="#aboutSection"
        className="mr-scroll-cue"
        ref={scrollCueRef}
        aria-label="Scroll down"
      >
        <span className="mr-scroll-line" aria-hidden="true" />
        <span className="mr-scroll-label">Scroll</span>
      </a>
    </section>
  );
}

export default memo(MetallicReactorHero);
