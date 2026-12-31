import { memo, useEffect, useRef } from 'react';
import { signalHeroReady } from '../engine/appLoader';
import { clamp, easeOutCubic, smoothstep } from '../utils/device';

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
 * Exact 3-Act Scroll Hero Choreography (matched 1:1 to 20261230-2042-17.5918559.mp4):
 * - Act 1 (p=0.00..0.22): Centered bluish Mk-I reactor with 3D white halo ring behind/right;
 *   first text "Technovation" fades in over lower-center, then glides up & fades as ring exits right.
 * - Act 2 (p=0.24..0.64): Calm left-facing side profile anchored right on pure dark obsidian;
 *   "The / Networking / Club" reveals via feathered left-to-right mask wipe on column 2, holds,
 *   then scrolls straight UP off the top of the frame.
 * - Act 3 (p=0.64..0.96): Reactor pitches forward/closer into monumental 3/4 view while the 3D
 *   white halo ring returns from the right edge behind it; closing left-aligned lockup wipes L->R.
 */
function MetallicReactorHero() {
  const stageRef = useRef(null);
  const canvasHostRef = useRef(null);
  const act1Ref = useRef(null);
  const act2Ref = useRef(null);
  const act2Line1Ref = useRef(null);
  const act2Line2Ref = useRef(null);
  const act2Line3Ref = useRef(null);
  const act3Ref = useRef(null);
  const act3Line1Ref = useRef(null);
  const act3RuleRef = useRef(null);
  const act3Line2Ref = useRef(null);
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

    const applyVisualState = () => {
      const sp = curScrollP;
      const isMobile = window.innerWidth <= 768;

      // ACT 1: "Technovation" over lower-center reactor inside halo ring -> rises UP & fades (0.06..0.21)
      const act1Exit = smoothstep(0.06, 0.21, sp);
      const act1Op = curUiPower * (1 - act1Exit);
      const act1Y = (1 - curUiPower) * 18 - act1Exit * (isMobile ? 90 : 145);
      if (act1Ref.current) {
        act1Ref.current.style.opacity = act1Op.toFixed(3);
        act1Ref.current.style.setProperty('--mr-act1-y', `${act1Y.toFixed(2)}px`);
      }

      // ACT 2: "The / Networking / Club" wipes L->R on column 2 (0.25..0.42), holds (0.42..0.52),
      // then scrolls STRAIGHT UP off top of viewport (0.52..0.65)
      const act2ScrollOut = smoothstep(0.52, 0.65, sp);
      const act2UpVh = act2ScrollOut * (isMobile ? 28 : 54);
      const act2Op = (1 - smoothstep(0.59, 0.65, sp));
      if (act2Ref.current) {
        act2Ref.current.style.opacity = sp >= 0.22 && sp <= 0.68 ? act2Op.toFixed(3) : '0';
        act2Ref.current.style.setProperty('--mr-act2-y', `${(-act2UpVh).toFixed(2)}vh`);
      }
      if (act2Line1Ref.current) {
        act2Line1Ref.current.style.setProperty('--wipe', smoothstep(0.25, 0.33, sp).toFixed(4));
      }
      if (act2Line2Ref.current) {
        act2Line2Ref.current.style.setProperty('--wipe', smoothstep(0.28, 0.38, sp).toFixed(4));
      }
      if (act2Line3Ref.current) {
        act2Line3Ref.current.style.setProperty('--wipe', smoothstep(0.32, 0.42, sp).toFixed(4));
      }

      // ACT 3: Returning white ring behind forward-pitched monumental 3/4 reactor + closing L->R wipe
      const act3Out = 1 - smoothstep(0.92, 0.99, sp);
      if (act3Ref.current) {
        act3Ref.current.style.opacity = sp >= 0.64 ? act3Out.toFixed(3) : '0';
      }
      if (act3Line1Ref.current) {
        act3Line1Ref.current.style.setProperty('--wipe', smoothstep(0.67, 0.77, sp).toFixed(4));
      }
      if (act3RuleRef.current) {
        const ruleT = smoothstep(0.72, 0.80, sp);
        act3RuleRef.current.style.transform = `scaleX(${ruleT.toFixed(4)})`;
        act3RuleRef.current.style.opacity = ruleT.toFixed(3);
      }
      if (act3Line2Ref.current) {
        act3Line2Ref.current.style.setProperty('--wipe', smoothstep(0.72, 0.83, sp).toFixed(4));
      }

      // Bottom scroll cue & whisper-minimal corner metadata only visible on Frame 1
      const cueOp = curUiPower * (1 - smoothstep(0.02, 0.08, sp)) * 0.78;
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

      {/* Real-time photoreal 3D Mk-I Arc Reactor + true 3D rotating white halo ring */}
      <div className="mr-canvas-wrap" ref={canvasHostRef} aria-hidden="true" />

      {/* ACT 1 (00:00.6 -> 00:01.6): "Technovation" over lower-center reactor inside halo ring */}
      <div className="mr-act1-lockup" id="mrAct1Lockup" ref={act1Ref}>
        <h1 className="mr-act1-title">Technovation</h1>
      </div>

      {/* ACT 2 (00:02.1 -> 00:06.3): Left-to-right feathered wipe, then straight scroll-up exit */}
      <div className="mr-act2-lockup" id="mrAct2Lockup" ref={act2Ref}>
        <p className="mr-act2-row mr-act2-row--lead mr-wipe-line" ref={act2Line1Ref}>The</p>
        <p className="mr-act2-row mr-wipe-line" ref={act2Line2Ref}>Networking</p>
        <p className="mr-act2-row mr-wipe-line" ref={act2Line3Ref}>Club</p>
      </div>

      {/* ACT 3 (00:06.5 -> 00:08.5): Returning white halo ring + closing left-aligned L->R wipe */}
      <div className="mr-act3-lockup" id="mrAct3Lockup" ref={act3Ref}>
        <p className="mr-act3-title mr-wipe-line" ref={act3Line1Ref}>Technovation</p>
        <span className="mr-act3-rule" ref={act3RuleRef} aria-hidden="true" />
        <p className="mr-act3-sub mr-wipe-line" ref={act3Line2Ref}>The Networking Club</p>
      </div>

      {/* Whisper-minimal architectural frame ticks & corner micro-metadata (Frame 1 only) */}
      <div className="mr-details-layer" ref={detailsRef} aria-hidden="true">
        <span className="mr-corner-tick mr-corner-tick--tl" />
        <span className="mr-corner-tick mr-corner-tick--tr" />
        <span className="mr-corner-tick mr-corner-tick--bl" />
        <span className="mr-corner-tick mr-corner-tick--br" />
        <div className="mr-meta mr-meta--left">
          <span className="mr-meta-primary">ABES · EST. 2019</span>
          <span className="mr-meta-sub">THE NETWORKING CLUB</span>
        </div>
        <div className="mr-meta mr-meta--right">
          <span className="mr-meta-primary">
            <i className="mr-status-dot" />
            MK-I · CORE ONLINE
          </span>
          <span className="mr-meta-sub">SECTOR 01 · HERO</span>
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
