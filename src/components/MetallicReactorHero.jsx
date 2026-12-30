import { memo, useEffect, useRef } from 'react';
import { signalHeroReady } from '../engine/appLoader';
import { clamp, easeOutCubic, smoothstep } from '../utils/device';

const RAIL_ITEMS = [
  { href: '#introTrack', label: 'Hero' },
  { href: '#aboutSection', label: 'About' },
  { href: '#departmentsSection', label: 'Domains' },
  { href: '#projectsSection', label: 'Projects' },
  { href: '#legacySection', label: 'Events' },
  { href: '#teamSection', label: 'Team' },
];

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
 * Symmetric paired ignition across the 10 white emitter slots around the reactor face.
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
  // Subtle authentic power-supply ripple while charging up
  const ripple = Math.sin(u * Math.PI * 5.0) * 0.08 * (1 - u);
  return clamp(eased + ripple, 0, 1.08);
}

/**
 * Dark Metallic Editorial Hero Stage:
 * - Zero background bolts/screws (pure dark brushed steel + 4 architectural hairlines).
 * - Ultra-realistic procedural 3D Mk-I Arc Reactor mounted inside its machined pedestal frame.
 * - Rear pure-white halo ring starts invisible (opacity: 0), then flickers on right after
 *   the reactor's 10 recessed white lighting slots slowly illuminate.
 */
function MetallicReactorHero() {
  const stageRef = useRef(null);
  const canvasHostRef = useRef(null);
  const ringRef = useRef(null);
  const haloRef = useRef(null);
  const editorialRef = useRef(null);
  const railRef = useRef(null);
  const scrollCueRef = useRef(null);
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
    let bootOrigin = 0;
    let isVisible = true;
    const slotLevels = new Array(10).fill(0);

    const applyUiLevels = (ringLevel, uiLevel, settled) => {
      if (ringRef.current) {
        ringRef.current.style.opacity = ringLevel.toFixed(3);
        ringRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${(0.985 + ringLevel * 0.015).toFixed(4)})`;
      }
      if (haloRef.current) {
        haloRef.current.style.opacity = (ringLevel * 0.96).toFixed(3);
      }
      if (editorialRef.current) {
        editorialRef.current.style.opacity = uiLevel.toFixed(3);
        editorialRef.current.style.transform = `translate3d(0, ${((1 - uiLevel) * 18).toFixed(2)}px, 0)`;
      }
      if (railRef.current) {
        railRef.current.style.opacity = uiLevel.toFixed(3);
      }
      if (scrollCueRef.current) {
        scrollCueRef.current.style.opacity = (uiLevel * 0.78).toFixed(3);
      }
      stageEl.classList.toggle('is-lit', ringLevel >= 0.95);
      stageEl.classList.toggle('is-settled', settled);

      const header = document.getElementById('siteHeader');
      if (header) {
        const showHeader = uiLevel >= 0.35;
        header.classList.toggle('is-visible', showHeader);
        document.body.classList.toggle(
          'is-header-active',
          showHeader && !header.classList.contains('is-hidden')
        );
      }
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
      for (let i = 0; i < 10; i += 1) slotLevels[i] = 1;
      engineRef.current?.setPowerState({
        slotLevels,
        coreP: 1,
        statorP: 1,
        ringRimP: 1,
        breath: 0.3,
      });
      applyUiLevels(1, 1, true);
      startBreathLoop();
    };

    const runBootSequence = () => {
      if (bootStarted || disposed) return;
      bootStarted = true;

      if (reducedMotion) {
        applySettledState();
        return;
      }

      let bootClock = 0;
      let lastTs = performance.now();
      bootOrigin = lastTs;
      const step = (now) => {
        bootRaf = 0;
        if (disposed) return;
        // Clamp per-frame delta so slow shader compiles can never skip ignition/flicker beats!
        const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) * 0.001));
        lastTs = now;
        bootClock += dt;
        const t = bootClock;

        const coreP = smoothstep(0.42, 1.38, t);
        const statorP = smoothstep(1.22, 2.22, t);
        for (let i = 0; i < 10; i += 1) {
          slotLevels[i] = evalSlotLevel(i, t);
        }
        const ringRimP = evalRingFlicker(t);
        const uiP = smoothstep(2.96, 3.85, t);
        const done = t >= 3.92;

        engineRef.current?.setPowerState({
          slotLevels,
          coreP,
          statorP,
          ringRimP,
          breath: done ? 0.25 : 0,
        });
        applyUiLevels(ringRimP, uiP, done);

        if (!done) {
          bootRaf = requestAnimationFrame(step);
        } else {
          startBreathLoop();
        }
      };
      bootRaf = requestAnimationFrame(step);
    };

    // Start in cold dark standby — ring light completely invisible!
    applyUiLevels(0, 0, false);

    // Lazy-import the dedicated Three.js Mk-I pedestal reactor engine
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
          if (bootStarted && !reducedMotion) {
            // Catch up immediately if boot event beat dynamic import
            const elapsed = (performance.now() - bootOrigin) * 0.001;
            if (elapsed >= 3.92) {
              applySettledState();
            }
          } else if (reducedMotion || window.__tvHeroBooted) {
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

    // Subtle pointer parallax (desktop fine pointer only)
    const onPointerMove = (e) => {
      if (!isVisible || !engineRef.current) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      engineRef.current.setPointer(nx, ny);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Pause WebGL rAF & breathing hum when scrolled past the hero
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
          { threshold: 0.02 }
        )
      : null;
    io?.observe(trackEl);

    // Lightweight scroll-exit sink into AboutSection
    const onScroll = () => {
      if (!engineRef.current) return;
      const rect = trackEl.getBoundingClientRect();
      const span = Math.max(1, rect.height - window.innerHeight);
      const t = clamp(-rect.top / span, 0, 1);
      engineRef.current.setScrollExit(t);
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      disposed = true;
      document.body.classList.remove('has-metallic-hero');
      window.removeEventListener('technovation:hero-boot', onBoot);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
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

      {/* Rear diffuse chamber wash illuminated strictly as the white ring flickers on */}
      <div className="mr-ring-halo" id="mrRingHalo" ref={haloRef} aria-hidden="true" />

      {/* Crisp circular pure-white studio halo ring light (starts completely invisible) */}
      <div className="mr-ring-light" id="mrRingLight" ref={ringRef} aria-hidden="true" />

      {/* Real-time procedural PBR 3D Mk-I Arc Reactor in its machined pedestal frame */}
      <div className="mr-canvas-wrap" ref={canvasHostRef} aria-hidden="true" />

      {/* Left-edge minimal vertical step rail (cobalt active tick echoing Reference #1) */}
      <nav className="mr-left-rail" ref={railRef} aria-label="Section index">
        {RAIL_ITEMS.map((item, idx) => (
          <a
            key={item.href}
            href={item.href}
            className={`mr-rail-item${idx === 0 ? ' is-active' : ''}`}
            aria-label={item.label}
          >
            <span className="mr-rail-mark" aria-hidden="true" />
          </a>
        ))}
      </nav>

      {/* Editorial serif lockup overlapping lower-left + quiet micro-copy bottom-right */}
      <div className="mr-editorial" ref={editorialRef}>
        <div className="mr-title-block">
          <h1 className="mr-display-title">
            <span className="mr-title-line">Technovation</span>
            <span className="mr-title-line mr-title-line--indent">The Networking</span>
            <span className="mr-title-line mr-title-line--club">Club</span>
          </h1>
        </div>

        <p className="mr-micro-copy">
          Student engineers, designers, and organizers building autonomous hardware,
          live software, and systems built to run under real crowds.
        </p>
      </div>

      {/* Whisper-minimal bottom hairline scroll cue */}
      <a
        href="#aboutSection"
        className="mr-scroll-cue"
        ref={scrollCueRef}
        aria-label="Scroll down to About Technovation"
      >
        <span className="mr-scroll-line" aria-hidden="true" />
        <span className="mr-scroll-label">Scroll</span>
      </a>
    </section>
  );
}

export default memo(MetallicReactorHero);
