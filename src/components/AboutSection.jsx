import { memo, useEffect, useRef, useState } from 'react';
import { DEPARTMENTS } from '../constants/departments';

const SLIDE_PROGRESS_STOPS = [0.16, 0.40, 0.88];

const KEYBOARD_ROWS = [
  [
    { w: 1.38, z: 'accent', code: 'Escape', label: 'Esc' },
    { w: 1, z: 'alpha', code: 'F1', label: 'F1' }, { w: 1, z: 'alpha', code: 'F2', label: 'F2' },
    { w: 1, z: 'alpha', code: 'F3', label: 'F3' }, { w: 1, z: 'alpha', code: 'F4', label: 'F4' },
    { w: 1, z: 'mod', code: 'F5', label: 'F5' }, { w: 1, z: 'mod', code: 'F6', label: 'F6' },
    { w: 1, z: 'mod', code: 'F7', label: 'F7' }, { w: 1, z: 'mod', code: 'F8', label: 'F8' },
    { w: 1, z: 'alpha', code: 'F9', label: 'F9' }, { w: 1, z: 'alpha', code: 'F10', label: 'F10' },
    { w: 1, z: 'alpha', code: 'F11', label: 'F11' }, { w: 1, z: 'alpha', code: 'F12', label: 'F12' },
    { w: 1.18, z: 'mod', code: 'Delete', label: 'del' },
    { w: 1.12, t: 'knob', code: 'Knob', label: 'knob' },
  ],
  [
    { w: 1, z: 'alpha', code: 'Backquote', sub: '~', label: '`' },
    { w: 1, z: 'alpha', code: 'Digit1', sub: '!', label: '1' },
    { w: 1, z: 'alpha', code: 'Digit2', sub: '@', label: '2' },
    { w: 1, z: 'alpha', code: 'Digit3', sub: '#', label: '3' },
    { w: 1, z: 'alpha', code: 'Digit4', sub: '$', label: '4' },
    { w: 1, z: 'alpha', code: 'Digit5', sub: '%', label: '5' },
    { w: 1, z: 'alpha', code: 'Digit6', sub: '^', label: '6' },
    { w: 1, z: 'alpha', code: 'Digit7', sub: '&', label: '7' },
    { w: 1, z: 'alpha', code: 'Digit8', sub: '*', label: '8' },
    { w: 1, z: 'alpha', code: 'Digit9', sub: '(', label: '9' },
    { w: 1, z: 'alpha', code: 'Digit0', sub: ')', label: '0' },
    { w: 1, z: 'alpha', code: 'Minus', sub: '_', label: '-' },
    { w: 1, z: 'alpha', code: 'Equal', sub: '+', label: '=' },
    { w: 1.72, z: 'mod', code: 'Backspace', label: '← bksp' },
    { w: 1.08, z: 'mod', t: 'nav', code: 'Home', label: 'home' },
  ],
  [
    { w: 1.52, z: 'mod', code: 'Tab', label: 'tab ⇥' },
    { w: 1, z: 'alpha', code: 'KeyQ', label: 'Q' }, { w: 1, z: 'alpha', code: 'KeyW', label: 'W' },
    { w: 1, z: 'alpha', code: 'KeyE', label: 'E' }, { w: 1, z: 'alpha', code: 'KeyR', label: 'R' },
    { w: 1, z: 'alpha', code: 'KeyT', label: 'T' }, { w: 1, z: 'alpha', code: 'KeyY', label: 'Y' },
    { w: 1, z: 'alpha', code: 'KeyU', label: 'U' }, { w: 1, z: 'alpha', code: 'KeyI', label: 'I' },
    { w: 1, z: 'alpha', code: 'KeyO', label: 'O' }, { w: 1, z: 'alpha', code: 'KeyP', label: 'P' },
    { w: 1, z: 'alpha', code: 'BracketLeft', sub: '{', label: '[' },
    { w: 1, z: 'alpha', code: 'BracketRight', sub: '}', label: ']' },
    { w: 1.2, z: 'alpha', code: 'Backslash', sub: '|', label: '\\' },
    { w: 1.08, z: 'mod', t: 'nav', code: 'PageUp', label: 'pg up' },
  ],
  [
    { w: 1.82, z: 'mod', code: 'CapsLock', label: 'caps' },
    { w: 1, z: 'alpha', code: 'KeyA', label: 'A' }, { w: 1, z: 'alpha', code: 'KeyS', label: 'S' },
    { w: 1, z: 'alpha', code: 'KeyD', label: 'D' }, { w: 1, z: 'alpha', code: 'KeyF', label: 'F', home: true },
    { w: 1, z: 'alpha', code: 'KeyG', label: 'G' }, { w: 1, z: 'alpha', code: 'KeyH', label: 'H' },
    { w: 1, z: 'alpha', code: 'KeyJ', label: 'J', home: true }, { w: 1, z: 'alpha', code: 'KeyK', label: 'K' },
    { w: 1, z: 'alpha', code: 'KeyL', label: 'L' },
    { w: 1, z: 'alpha', code: 'Semicolon', sub: ':', label: ';' },
    { w: 1, z: 'alpha', code: 'Quote', sub: '"', label: "'" },
    { w: 1.9, z: 'accent', t: 'enter', code: 'Enter', label: '↵ enter' },
    { w: 1.08, z: 'mod', t: 'nav', code: 'PageDown', label: 'pg dn' },
  ],
  [
    { w: 2.08, z: 'mod', code: 'ShiftLeft', label: '⇧ shift' },
    { w: 1, z: 'alpha', code: 'KeyZ', label: 'Z' }, { w: 1, z: 'alpha', code: 'KeyX', label: 'X' },
    { w: 1, z: 'alpha', code: 'KeyC', label: 'C' }, { w: 1, z: 'alpha', code: 'KeyV', label: 'V' },
    { w: 1, z: 'alpha', code: 'KeyB', label: 'B' }, { w: 1, z: 'alpha', code: 'KeyN', label: 'N' },
    { w: 1, z: 'alpha', code: 'KeyM', label: 'M' },
    { w: 1, z: 'alpha', code: 'Comma', sub: '<', label: ',' },
    { w: 1, z: 'alpha', code: 'Period', sub: '>', label: '.' },
    { w: 1, z: 'alpha', code: 'Slash', sub: '?', label: '/' },
    { w: 1.54, z: 'mod', code: 'ShiftRight', label: 'shift' },
    { w: 1.1, z: 'accent', t: 'arrow', code: 'ArrowUp', label: '▲', aria: 'Previous department' },
    { w: 1.08, z: 'mod', t: 'nav', code: 'End', label: 'end' },
  ],
  [
    { w: 1.15, z: 'mod', code: 'ControlLeft', label: 'ctrl' },
    { w: 1.05, z: 'mod', code: 'AltLeft', label: 'opt' },
    { w: 1.15, z: 'mod', code: 'MetaLeft', label: 'cmd' },
    { w: 5.15, z: 'accent', t: 'space', code: 'Space', label: 'TECHNOVATION' },
    { w: 1.02, z: 'mod', code: 'AltRight', label: 'alt' },
    { w: 0.98, z: 'mod', code: 'Fn', label: 'fn' },
    { w: 1.02, z: 'mod', code: 'ControlRight', label: 'ctrl' },
    { w: 1.1, z: 'accent', t: 'arrow', code: 'ArrowLeft', label: '◄', aria: 'Previous department' },
    { w: 1.1, z: 'accent', t: 'arrow', code: 'ArrowDown', label: '▼', aria: 'Next department' },
    { w: 1.08, z: 'accent', t: 'arrow', code: 'ArrowRight', label: '►', aria: 'Next department' },
  ],
];

function renderMoltenWords(text, lineIdx, isAccent, charCounter, moltenCharRefs) {
  const words = text.split(' ');
  return words.map((word, wIdx) => (
    <span key={`${lineIdx}-${wIdx}`} className="about-mword">
      {Array.from(word).map((ch, cIdx) => {
        const idx = charCounter.value;
        charCounter.value += 1;
        return (
          <span
            key={`${lineIdx}-${wIdx}-${cIdx}`}
            className={`about-mchar${isAccent ? ' is-accent' : ''}`}
            data-line={String(lineIdx)}
            data-accent={isAccent ? '1' : '0'}
            ref={(el) => { moltenCharRefs.current[idx] = el; }}
          >
            {ch}
          </span>
        );
      })}
      {wIdx < words.length - 1 ? <span className="about-mspace">&nbsp;</span> : null}
    </span>
  ));
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Brand-New About Us:
 * 1) Sculpted Kinova-style brushed-titanium robotic arm (CAD joint rings,
 *    live degree readouts, cobalt LED collars, 2-jaw gripper) writes ONLY
 *    the headline onto the glass frame.
 * 2) That exact frame morphs into a zoomed, floating opened laptop tilted
 *    ~75 deg from the left side.
 * 3) Content frames wait in a floating 3D diagonal line queue and glide
 *    straight into the center of the laptop screen (and exit out of queue)
 *    as you scroll.
 */
function AboutSection() {
  const trackRef = useRef(null);
  const sectionRef = useRef(null);
  const laptopStageRef = useRef(null);
  const laptopLidRef = useRef(null);
  const lidDeptTitleRef = useRef(null);
  const laptopBaseRef = useRef(null);
  const opticTrayRef = useRef(null);
  const trayDiscRef = useRef(null);
  const sparkCanvasRef = useRef(null);

  const armSvgRef = useRef(null);
  const armGroupRef = useRef(null);
  const baseGroupRef = useRef(null);
  const upperGroupRef = useRef(null);
  const foreGroupRef = useRef(null);
  const wristGroupRef = useRef(null);
  const elbowJointRef = useRef(null);
  const baseHudGroupRef = useRef(null);
  const elbowHudGroupRef = useRef(null);
  const wristHudGroupRef = useRef(null);
  const baseAngleTextRef = useRef(null);
  const elbowAngleTextRef = useRef(null);
  const upperLenRefs = useRef([]);
  const foreLenRefs = useRef([]);
  const nibGlowRef = useRef(null);

  const headlineLineRefs = useRef([]);
  const moltenCharRefs = useRef([]);
  const sparkWordRef = useRef(null);
  const queueCardRefs = useRef([]);
  const storyLayerRefs = useRef([]);
  const ghostRowRefs = useRef([]);

  const engineRef = useRef(null);
  const inViewRef = useRef(false);

  const [reduced, setReduced] = useState(false);
  const [loadedDept, setLoadedDept] = useState(DEPARTMENTS[0]);
  const [pressedCodes, setPressedCodes] = useState({});
  const [knobAngle, setKnobAngle] = useState(0);
  const pressTimersRef = useRef({});
  const kbdAudioRef = useRef(null);

  const playSoftKeyClick = (isAccent = false) => {
    try {
      const btn = document.getElementById('soundToggle');
      const muted = btn ? btn.getAttribute('aria-pressed') === 'false' : false;
      if (muted) return;
      if (!kbdAudioRef.current) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        kbdAudioRef.current = new Ctx();
      }
      const ctx = kbdAudioRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isAccent ? 190 : 320 + Math.random() * 55, now);
      osc.frequency.exponentialRampToValueAtTime(isAccent ? 70 : 120, now + 0.042);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // ignore Web Audio block
    }
  };

  const handleDeckPointerMove = (e) => {
    const el = laptopBaseRef.current;
    if (!el || window.innerWidth <= 900) return;
    const r = el.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
    const my = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
    el.style.setProperty('--kbd-mx', `${mx.toFixed(1)}%`);
    el.style.setProperty('--kbd-my', `${my.toFixed(1)}%`);
    el.style.setProperty('--kbd-spec-op', '1');
  };

  const handleDeckPointerLeave = () => {
    const el = laptopBaseRef.current;
    if (!el) return;
    el.style.setProperty('--kbd-spec-op', '0');
  };

  const triggerKeyVisual = (code, isAccent = false, fireAction = false) => {
    if (!code) return;
    setPressedCodes((prev) => ({ ...prev, [code]: true }));
    if (pressTimersRef.current[code]) clearTimeout(pressTimersRef.current[code]);
    pressTimersRef.current[code] = setTimeout(() => {
      setPressedCodes((prev) => {
        if (!prev[code]) return prev;
        const next = { ...prev };
        delete next[code];
        return next;
      });
    }, 240);
    if (fireAction) {
      playSoftKeyClick(isAccent);
      if (code === 'Knob') {
        setKnobAngle((a) => a + 45);
        window.dispatchEvent(new CustomEvent('technovation:dept-next'));
      } else if (code === 'Enter' || code === 'ArrowRight' || code === 'ArrowDown' || code === 'PageDown') {
        window.dispatchEvent(new CustomEvent('technovation:dept-next'));
      } else if (code === 'ArrowLeft' || code === 'ArrowUp' || code === 'PageUp') {
        window.dispatchEvent(new CustomEvent('technovation:dept-prev'));
      } else if (code === 'Home') {
        window.dispatchEvent(new CustomEvent('technovation:dept-home'));
      } else if (code === 'End') {
        window.dispatchEvent(new CustomEvent('technovation:dept-end'));
      } else if (code === 'Space') {
        window.dispatchEvent(new CustomEvent('technovation:dept-inspect'));
      }
    }
  };

  // Sync physical keyboard presses live to the glowing mechanical deck!
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!inViewRef.current) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const isAcc = e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape';
      triggerKeyVisual(e.code, isAcc, false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      Object.values(pressTimersRef.current).forEach(clearTimeout);
    };
  }, []);

  // Sync the single persistent optical disc with DepartmentsSection selection / scroll steps
  useEffect(() => {
    const onDeptActive = (e) => {
      if (e.detail && e.detail.dept) {
        setLoadedDept((prev) => {
          if (prev.id !== e.detail.dept.id) {
            engineRef.current?.triggerDiscSwap?.();
          }
          return e.detail.dept;
        });
      }
    };
    window.addEventListener('technovation:dept-active', onDeptActive);
    return () => window.removeEventListener('technovation:dept-active', onDeptActive);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    const section = sectionRef.current;
    const laptopStage = laptopStageRef.current;
    if (!track || !section || !laptopStage) return undefined;

    const isReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isReduced) {
      setReduced(true);
      section.style.setProperty('--about-p', '1');
      section.style.setProperty('--about-open-t', '1');
      return undefined;
    }

    let disposed = false;

    const computeState = () => {
      const rect = track.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      const endPx = Math.max(vh, track.offsetHeight - vh);
      const p = clamp01(-rect.top / Math.max(1, endPx));

      // Trigger smooth automatic tray open -> Technical disc insert -> play
      // the moment Our Departments settles into view (never stuck half-open!).
      let deptReady = false;
      const deptTrack = document.getElementById('deptTrack');
      if (deptTrack && window.innerWidth > 768) {
        const dRect = deptTrack.getBoundingClientRect();
        deptReady = dRect.top <= vh * 0.14;
      }
      return { p, deptReady };
    };

    import('../engine/aboutDraftingEngine')
      .then(({ initAboutLaptopEngine }) => {
        if (disposed) return;
        const api = initAboutLaptopEngine(
          {
            section,
            laptopStage,
            laptopLid: laptopLidRef.current,
            lidDeptTitle: lidDeptTitleRef.current,
            laptopBase: laptopBaseRef.current,
            opticTray: opticTrayRef.current,
            trayDisc: trayDiscRef.current,
            armSvg: armSvgRef.current,
            armGroup: armGroupRef.current,
            baseGroup: baseGroupRef.current,
            upperGroup: upperGroupRef.current,
            foreGroup: foreGroupRef.current,
            wristGroup: wristGroupRef.current,
            elbowJoint: elbowJointRef.current,
            baseHudGroup: baseHudGroupRef.current,
            elbowHudGroup: elbowHudGroupRef.current,
            wristHudGroup: wristHudGroupRef.current,
            baseAngleText: baseAngleTextRef.current,
            elbowAngleText: elbowAngleTextRef.current,
            upperLenEls: upperLenRefs.current.filter(Boolean),
            foreLenEls: foreLenRefs.current.filter(Boolean),
            nibGlow: nibGlowRef.current,
            sparkCanvas: sparkCanvasRef.current,
            headlineLines: headlineLineRefs.current.filter(Boolean),
            moltenChars: moltenCharRefs.current.filter(Boolean),
            sparkWord: sparkWordRef.current,
            queueCards: queueCardRefs.current.filter(Boolean),
            storyLayers: storyLayerRefs.current.filter(Boolean),
            ghostRows: ghostRowRefs.current.filter(Boolean),
          }
        );
        if (!api) return;
        engineRef.current = api;
        const st = computeState();
        api.update({ p: st.p, deptReady: st.deptReady, isActive: inViewRef.current });
      })
      .catch(() => {
        if (!disposed) setReduced(true);
      });

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const st = computeState();
        engineRef.current?.update({ p: st.p, deptReady: st.deptReady });
      });
    };

    const visibleTargets = new Set();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) visibleTargets.add(e.target);
          else visibleTargets.delete(e.target);
        });
        const vis = visibleTargets.size > 0;
        inViewRef.current = vis;
        const st = computeState();
        engineRef.current?.update({ p: st.p, deptReady: st.deptReady, isActive: vis });
      },
      { rootMargin: '220px 0px 220px 0px', threshold: 0.01 }
    );
    io.observe(track);
    const deptTrackForIo = document.getElementById('deptTrack');
    if (deptTrackForIo) io.observe(deptTrackForIo);

    const onPointerMove = (e) => {
      if (!engineRef.current || window.innerWidth <= 900 || !inViewRef.current) return;
      const r = section.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      const ny = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
      engineRef.current.update({ pointerX: nx, pointerY: ny });
    };

    const onPointerLeave = () => {
      engineRef.current?.update({ pointerX: 0, pointerY: 0 });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const jumpToSlide = (idx) => {
    const track = trackRef.current;
    if (!track) return;
    const p = SLIDE_PROGRESS_STOPS[idx] ?? 0.57;
    const vh = Math.max(1, window.innerHeight);
    const endPx = Math.max(vh, track.offsetHeight - vh);
    const y = Math.max(0, Math.round(track.offsetTop + p * endPx));
    window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const charCounter = { value: 0 };

  return (
    <>
      <section
        ref={sectionRef}
        className={`about-section${reduced ? ' is-reduced' : ''}`}
        id="aboutSection"
        aria-label="About Technovation"
      >
        {/* Ambient Obsidian Grid & Dual-Tone Glow Wells */}
        <div className="about-grid-bg" aria-hidden="true" />
        <div className="about-ambient-wells" aria-hidden="true" />

        {/* Opposing Ghost Parallax Wordmarks */}
        <div className="about-ghost-layer" aria-hidden="true">
          <div className="about-ghost-row about-ghost-row--top" ref={(el) => { ghostRowRefs.current[0] = el; }}>
            NETWORK &nbsp;·&nbsp; CONNECT &nbsp;·&nbsp; BUILD
          </div>
          <div className="about-ghost-row about-ghost-row--bot" ref={(el) => { ghostRowRefs.current[1] = el; }}>
            SECURE &nbsp;·&nbsp; ARCHITECT &nbsp;·&nbsp; EVOLVE
          </div>
        </div>

        {/* Floating Zoomed Opened Laptop Stage (morphs directly out of headline frame!) */}
        <div className="about-laptop-viewport">
          <div className="about-laptop-stage" ref={laptopStageRef}>
            {/* Screen Lid / Chamfered Aluminum Display Frame */}
            <div className="about-laptop-lid" ref={laptopLidRef}>
              <div className="about-laptop-camera" aria-hidden="true">
                <span className="about-camera-sensor" />
                <span className="about-camera-dot" />
              </div>

              <div className="about-laptop-screen">
                {/* Upgraded OLED Glass Micro-Texture, Anti-Reflective Sheen & Inner Gasket */}
                <div className="about-screen-texture" aria-hidden="true" />
                <div className="about-screen-glare" aria-hidden="true" />

                {/* Floating 3D Card Queue Passing Straight Through Screen Center */}
                <div className="about-queue-viewport">
                  {/* Slide 0 — Headline ONLY (Written Live by Kinova Arm with Molten Red Cooling!) */}
                  <article
                    ref={(el) => { queueCardRefs.current[0] = el; }}
                    className="about-slide about-slide--hero"
                    onClick={() => jumpToSlide(0)}
                  >
                    <p className="about-eyebrow">ABOUT TECHNOVATION</p>
                    <h2 className="about-heading" aria-label="Where Connections Spark Innovation.">
                      <span
                        className="about-etch-line"
                        aria-hidden="true"
                        ref={(el) => { headlineLineRefs.current[0] = el; }}
                      >
                        {renderMoltenWords('Where Connections', 0, false, charCounter, moltenCharRefs)}
                      </span>
                      <span
                        className="about-etch-line"
                        aria-hidden="true"
                        ref={(el) => { headlineLineRefs.current[1] = el; }}
                      >
                        <em className="about-heading-italic" ref={sparkWordRef} data-text="Spark">
                          {renderMoltenWords('Spark', 1, true, charCounter, moltenCharRefs)}
                        </em>
                        <span className="about-mspace">&nbsp;</span>
                        {renderMoltenWords('Innovation', 1, false, charCounter, moltenCharRefs)}
                        <span className="about-heading-dot">
                          {renderMoltenWords('.', 1, true, charCounter, moltenCharRefs)}
                        </span>
                      </span>
                    </h2>
                  </article>

                  {/* Slide 1 — Who We Are (Visual-first, minimal text!) */}
                  <article
                    ref={(el) => { queueCardRefs.current[1] = el; }}
                    className="about-slide about-slide--content"
                    onClick={() => jumpToSlide(1)}
                  >
                    <span className="about-slide-tag">01 · WHO WE ARE</span>
                    <h3 className="about-slide-title">We Connect <em>What Matters</em>.</h3>
                    <div className="about-card-mini-mesh" aria-hidden="true">
                      <svg viewBox="0 0 360 110" className="about-mini-svg">
                        <path d="M 32 76 Q 112 20 180 56 T 328 36" className="about-mesh-edge about-mesh-edge--blue" />
                        <path d="M 32 76 Q 112 20 180 56 T 328 36" className="about-mesh-packet about-mesh-packet--blue" />
                        <path d="M 76 30 Q 150 90 250 76 T 328 36" className="about-mesh-edge" />
                        <circle cx="32" cy="76" r="6" fill="#60a5fa" />
                        <circle cx="180" cy="56" r="8" fill="#ff9a45" />
                        <circle cx="250" cy="76" r="5" fill="#e8602e" />
                        <circle cx="328" cy="36" r="6" fill="#60a5fa" />
                      </svg>
                    </div>
                    <div className="about-slide-circuit" aria-hidden="true">
                      <span className="about-c-node"><i /> NETWORKING</span>
                      <span className="about-c-wire" />
                      <span className="about-c-node"><i /> SECURITY</span>
                      <span className="about-c-wire" />
                      <span className="about-c-node"><i /> CLOUD</span>
                    </div>
                  </article>
                </div>
              </div>
              <div className="about-lid-dept-title" ref={lidDeptTitleRef} aria-hidden="true">
                <span className="about-lid-dept-eyebrow">CORE DIVISIONS</span>
                <span className="about-lid-dept-heading">
                  Our Departments<span className="dept-heading-dot">.</span>
                </span>
              </div>
              <div className="about-lid-chin" aria-hidden="true">TECHNOVATION</div>
            </div>

            {/* Opened Laptop Hinge & Full-Proportion Workstation Keyboard Deck (anchored below centered screen!) */}
            <div className="about-laptop-lower">
              <div className="about-laptop-hinge" aria-hidden="true" />
              <div
                className="about-laptop-base"
                ref={laptopBaseRef}
                onPointerMove={handleDeckPointerMove}
                onPointerLeave={handleDeckPointerLeave}
              >
                <div className="about-deck-noise" aria-hidden="true" />
                <div className="about-deck-specular" aria-hidden="true" />
                <div className="about-deck-sheen" aria-hidden="true" />
                <div className="about-deck-upper">
                  <div className="about-speaker-grille about-speaker-grille--l" aria-hidden="true" />
                  <div className="about-keyboard-well" role="group" aria-label="Interactive mechanical department keyboard">
                    <div className="about-kbd-backlight" aria-hidden="true" />
                    <div className="about-kbd-leds" aria-hidden="true">
                      <span className="about-kbd-led about-kbd-led--pwr" />
                      <span className="about-kbd-led about-kbd-led--disc" />
                      <span className="about-kbd-led about-kbd-led--link" />
                    </div>
                    {KEYBOARD_ROWS.map((row, rIdx) => (
                      <div key={rIdx} className={`about-kbd-row${rIdx === 0 ? ' about-kbd-row--fn' : ''}`}>
                        {row.map((key, kIdx) => {
                          if (key.t === 'knob') {
                            return (
                              <button
                                key={kIdx}
                                type="button"
                                tabIndex={-1}
                                aria-label="Rotary dial: switch department disc"
                                className={`about-key about-key--knob${pressedCodes.Knob ? ' is-pressed' : ''}`}
                                style={{ flexGrow: key.w }}
                                onClick={() => triggerKeyVisual('Knob', true, true)}
                              >
                                <span className="about-knob-ring">
                                  <span
                                    className="about-knob-dial"
                                    style={{ transform: `rotate(${knobAngle}deg)` }}
                                  >
                                    <i className="about-knob-notch" />
                                  </span>
                                </span>
                              </button>
                            );
                          }
                          const isAccent = key.z === 'accent';
                          const zoneCls = key.z ? ` about-key--${key.z}` : '';
                          const typeCls = key.t ? ` about-key--${key.t}` : '';
                          const pressedCls = pressedCodes[key.code] ? ' is-pressed' : '';
                          return (
                            <button
                              key={kIdx}
                              type="button"
                              tabIndex={-1}
                              aria-label={
                                key.aria ||
                                (key.code === 'Enter'
                                  ? 'Enter: next department disc'
                                  : key.code === 'Space'
                                  ? 'Space: open department dossier'
                                  : undefined)
                              }
                              className={`about-key${zoneCls}${typeCls}${pressedCls}`}
                              style={{ flexGrow: key.w }}
                              onClick={() => triggerKeyVisual(key.code, isAccent, true)}
                            >
                              <span className="about-key-cap">
                                {key.sub ? <span className="about-key-sub">{key.sub}</span> : null}
                                <span className="about-key-legend">{key.label}</span>
                                {key.home ? <span className="about-key-homebar" aria-hidden="true" /> : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                  <div className="about-speaker-grille about-speaker-grille--r" aria-hidden="true" />
                </div>
                <div className="about-trackpad-zone" aria-hidden="true">
                  <div className="about-trackpad">
                    <span className="about-trackpad-reflection" />
                  </div>
                </div>
                {/* Right Edge Optical Drive Seam + Activity LED */}
                <div className="about-bay-seam">
                  <span className="about-bay-led" />
                  <span className="about-bay-pin" />
                </div>
                {/* Sliding Optical Disc Bay clipped flush to chassis right seam (zero overlap!) */}
                <div className="about-optic-bay-mask">
                  <div className="about-optic-tray" ref={opticTrayRef}>
                    <svg className="about-tray-svg" viewBox="0 0 280 248" fill="none" aria-hidden="true">
                      <defs>
                        <linearGradient id="abTrayDark" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#070a10" />
                          <stop offset="68%" stopColor="#121826" />
                          <stop offset="100%" stopColor="#1c2536" />
                        </linearGradient>
                        <radialGradient id="abWellShade" cx="50%" cy="46%" r="58%">
                          <stop offset="0%" stopColor="#131b2b" />
                          <stop offset="62%" stopColor="#090d16" />
                          <stop offset="100%" stopColor="#04060b" />
                        </radialGradient>
                        <linearGradient id="abRailMetal" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#cbd5e1" />
                          <stop offset="50%" stopColor="#64748b" />
                          <stop offset="100%" stopColor="#94a3b8" />
                        </linearGradient>
                        <radialGradient id="abLensGlow" cx="40%" cy="40%" r="65%">
                          <stop offset="0%" stopColor="#dbeafe" />
                          <stop offset="45%" stopColor="#3b82f6" />
                          <stop offset="100%" stopColor="#1e3a8a" />
                        </radialGradient>
                        <clipPath id="abWellClip">
                          <circle cx="126" cy="124" r="95" />
                        </clipPath>
                      </defs>

                      {/* Outer molded polymer tray housing */}
                      <rect x="0" y="14" width="246" height="220" rx="8" fill="url(#abTrayDark)" stroke="#475569" strokeWidth="1.6" />
                      <line x1="2" y1="15.5" x2="240" y2="15.5" stroke="rgba(255,255,255,0.20)" strokeWidth="1" />
                      {/* Top & bottom precision guide rails */}
                      <rect x="0" y="7" width="228" height="7" rx="2" fill="#253042" stroke="#475569" strokeWidth="1.1" />
                      <rect x="0" y="234" width="228" height="7" rx="2" fill="#182030" stroke="#3b475d" strokeWidth="1.1" />

                      {/* Deep circular disc recess cavity */}
                      <circle cx="126" cy="124" r="98" fill="#04060b" stroke="#475569" strokeWidth="1.6" />
                      <circle cx="126" cy="124" r="95" fill="url(#abWellShade)" />

                      {/* Clipped internal precision bay hardware (never bleeds outside well!) */}
                      <g clipPath="url(#abWellClip)">
                        {/* Subtle stepped tray floor rings */}
                        <circle cx="126" cy="124" r="88" stroke="rgba(148,163,184,0.16)" strokeWidth="1" />
                        <circle cx="126" cy="124" r="68" stroke="rgba(148,163,184,0.11)" strokeWidth="1" strokeDasharray="3 5" />
                        <circle cx="126" cy="124" r="42" fill="rgba(15,23,42,0.72)" stroke="rgba(148,163,184,0.18)" strokeWidth="1" />

                        {/* Recessed brushed-metal laser sled slot */}
                        <g transform="rotate(34 126 124)">
                          <rect x="122" y="108" width="96" height="32" rx="8" fill="#050810" stroke="#334155" strokeWidth="1.2" />
                          {/* Twin guide rods */}
                          <line x1="132" y1="115" x2="210" y2="115" stroke="url(#abRailMetal)" strokeWidth="2.1" strokeLinecap="round" />
                          <line x1="132" y1="133" x2="210" y2="133" stroke="url(#abRailMetal)" strokeWidth="2.1" strokeLinecap="round" />
                          {/* Optical pickup carriage & glowing cobalt lens */}
                          <rect x="148" y="112" width="24" height="24" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="1.1" />
                          <circle cx="160" cy="124" r="6.2" fill="url(#abLensGlow)" stroke="#bfdbfe" strokeWidth="1.1" />
                          <circle cx="158.4" cy="122.4" r="1.8" fill="#ffffff" fillOpacity="0.92" />
                        </g>

                        {/* Center spindle drive motor hub */}
                        <circle cx="126" cy="124" r="22" fill="#0b101b" stroke="#64748b" strokeWidth="1.6" />
                        <circle cx="126" cy="124" r="16" fill="#1e293b" stroke="rgba(255,255,255,0.34)" strokeWidth="1" />
                        <circle cx="126" cy="124" r="7.5" fill="#020617" stroke="#94a3b8" strokeWidth="1" />
                        <circle cx="126" cy="112.5" r="1.7" fill="#cbd5e1" />
                        <circle cx="136" cy="129.8" r="1.7" fill="#cbd5e1" />
                        <circle cx="116" cy="129.8" r="1.7" fill="#cbd5e1" />

                        {/* Micro Phillips mounting screws */}
                        <circle cx="76" cy="64" r="3" fill="#334155" stroke="#94a3b8" strokeWidth="0.8" />
                        <circle cx="186" cy="68" r="3" fill="#334155" stroke="#94a3b8" strokeWidth="0.8" />
                        <circle cx="74" cy="184" r="3" fill="#334155" stroke="#94a3b8" strokeWidth="0.8" />
                      </g>

                      {/* Outer drive bezel faceplate */}
                      <rect x="242" y="2" width="32" height="244" rx="5" fill="#131b2c" stroke="#64748b" strokeWidth="1.8" />
                      <line x1="244" y1="6" x2="244" y2="242" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
                      <rect x="248" y="8" width="4" height="232" rx="2" fill="#020617" />
                    </svg>
                    <button
                      type="button"
                      className="about-tray-eject"
                      aria-label="Eject and load next department disc"
                      onClick={() => window.dispatchEvent(new CustomEvent('technovation:dept-next'))}
                    >
                      <span className="about-eject-tri" />
                      <span className="about-eject-bar" />
                    </button>
                    <button
                      type="button"
                      className="about-tray-disc"
                      ref={trayDiscRef}
                      aria-label={`Inspect loaded ${loadedDept.name} disc dossier`}
                      onClick={() => window.dispatchEvent(new CustomEvent('technovation:dept-inspect'))}
                    >
                      <div className="about-tray-disc-spin">
                        <img src={loadedDept.image} alt="" loading="eager" decoding="async" />
                        <div className="about-tray-disc-grooves" aria-hidden="true" />
                        <div className="about-tray-disc-scrim" aria-hidden="true" />
                      </div>
                      <span className="about-tray-disc-vignette" aria-hidden="true" />
                      <span className="about-disc-code">DISC · {loadedDept.num}</span>
                      <span className="about-disc-spindle" aria-hidden="true">
                        <span className="about-disc-spindle-dots" />
                      </span>
                      <div className="about-disc-meta">
                        <span className="about-disc-title">{loadedDept.name}</span>
                        <span className="about-disc-sub">{loadedDept.code}</span>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
              <div className="about-planar-reflection" aria-hidden="true" />
              <div className="about-laptop-shadow" />
            </div>
          </div>
        </div>

        {/* Sculpted Kinova-Inspired Brushed-Titanium Robotic Arm (Writes Heading ONLY!) */}
        <canvas className="about-spark-canvas" ref={sparkCanvasRef} aria-hidden="true" />
        <svg className="about-arm-svg" ref={armSvgRef} aria-hidden="true">
          <defs>
            <linearGradient id="kinovaSilver" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f2f5fa" />
              <stop offset="28%" stopColor="#cbd3e0" />
              <stop offset="68%" stopColor="#687285" />
              <stop offset="100%" stopColor="#262b35" />
            </linearGradient>
            <linearGradient id="kinovaCarbon" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3c424f" />
              <stop offset="48%" stopColor="#1c2028" />
              <stop offset="100%" stopColor="#0d1015" />
            </linearGradient>
            <linearGradient id="kinovaCollar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dbe3f0" />
              <stop offset="50%" stopColor="#7a8498" />
              <stop offset="100%" stopColor="#1f242e" />
            </linearGradient>
            <radialGradient id="kinovaNibGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff8ee" stopOpacity="1" />
              <stop offset="30%" stopColor="#ff9a45" stopOpacity="0.88" />
              <stop offset="66%" stopColor="#e8602e" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#e8602e" stopOpacity="0" />
            </radialGradient>
            <filter id="cobaltLedGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g ref={armGroupRef} className="about-kinova-arm">
            {/* Upper Arm (Base -> Elbow): Sculpted cylindrical silver + dark-carbon coupling */}
            <g ref={upperGroupRef}>
              <rect
                ref={(el) => { upperLenRefs.current[0] = el; }}
                data-role="body"
                x="0"
                y="-26"
                width="340"
                height="52"
                rx="26"
                fill="url(#kinovaSilver)"
              />
              <rect
                ref={(el) => { upperLenRefs.current[1] = el; }}
                data-role="carbon"
                x="150"
                y="-25"
                width="150"
                height="50"
                rx="16"
                fill="url(#kinovaCarbon)"
              />
              <rect
                ref={(el) => { upperLenRefs.current[2] = el; }}
                data-role="collar"
                x="148"
                y="-26"
                width="9"
                height="52"
                rx="3"
                fill="url(#kinovaCollar)"
              />
              <rect
                ref={(el) => { upperLenRefs.current[3] = el; }}
                data-role="shine"
                x="10"
                y="-19"
                width="320"
                height="6"
                rx="3"
                fill="rgba(255,255,255,0.34)"
              />
              <text
                ref={(el) => { upperLenRefs.current[4] = el; }}
                data-role="label"
                x="68"
                y="4"
                className="about-arm-brand"
              >
                TECHNOVATION
              </text>
            </g>

            {/* Forearm (Elbow -> Wrist): Tapered silver + carbon cuff */}
            <g ref={foreGroupRef}>
              <rect
                ref={(el) => { foreLenRefs.current[0] = el; }}
                data-role="body"
                x="0"
                y="-21"
                width="290"
                height="42"
                rx="21"
                fill="url(#kinovaSilver)"
              />
              <rect
                ref={(el) => { foreLenRefs.current[1] = el; }}
                data-role="carbon"
                x="120"
                y="-20"
                width="148"
                height="40"
                rx="14"
                fill="url(#kinovaCarbon)"
              />
              <rect
                ref={(el) => { foreLenRefs.current[2] = el; }}
                data-role="collar"
                x="114"
                y="-21"
                width="8"
                height="42"
                rx="2"
                fill="url(#kinovaCollar)"
              />
              <rect
                ref={(el) => { foreLenRefs.current[3] = el; }}
                data-role="shine"
                x="8"
                y="-15"
                width="274"
                height="5"
                rx="2.5"
                fill="rgba(255,255,255,0.30)"
              />
            </g>

            {/* Base Pedestal Mount + Glowing Cobalt LED Ring */}
            <g ref={baseGroupRef}>
              <rect x="-42" y="-76" width="84" height="72" rx="18" fill="url(#kinovaSilver)" />
              <rect x="-48" y="-12" width="96" height="16" rx="4" fill="#181c24" />
              <rect x="-46" y="-22" width="92" height="6" rx="3" fill="#3b82f6" filter="url(#cobaltLedGlow)" />
              <circle cx="0" cy="0" r="28" fill="#1c2029" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
              <circle cx="0" cy="0" r="18" fill="url(#kinovaCarbon)" />
            </g>

            {/* Elbow Rotary Actuator Housing */}
            <g ref={elbowJointRef}>
              <circle cx="0" cy="0" r="26" fill="#1b1f27" stroke="rgba(255,255,255,0.20)" strokeWidth="1.2" />
              <circle cx="0" cy="0" r="17" fill="url(#kinovaCarbon)" />
            </g>

            {/* Articulated Wrist + Cobalt LED Collar + Dual-Jaw Micro-Gripper Holding Orange Stylus! */}
            <g ref={wristGroupRef}>
              <circle cx="0" cy="0" r="21" fill="#191d25" stroke="rgba(255,255,255,0.18)" strokeWidth="1.1" />
              <rect x="6" y="-19" width="38" height="38" rx="9" fill="url(#kinovaCarbon)" />
              <rect x="40" y="-18" width="5" height="36" rx="2" fill="#60a5fa" filter="url(#cobaltLedGlow)" />
              {/* Twin Chamfered Gripper Jaws */}
              <path d="M 45 -16 L 68 -13 L 84 -6 L 80 -2 L 64 -7 L 45 -9 Z" fill="url(#kinovaSilver)" />
              <path d="M 45 16 L 68 13 L 84 6 L 80 2 L 64 7 L 45 9 Z" fill="url(#kinovaSilver)" />
              {/* Glowing Burnt-Orange Precision Stylus Tip */}
              <line x1="56" y1="0" x2="92" y2="0" stroke="#e8602e" strokeWidth="3.2" strokeLinecap="round" />
              <circle
                ref={nibGlowRef}
                cx="92"
                cy="0"
                r="26"
                fill="url(#kinovaNibGlow)"
                style={{ transformOrigin: '92px 0' }}
              />
              <circle cx="92" cy="0" r="3.4" fill="#fff7eb" />
            </g>

            {/* Delicate Hair-Thin Circular CAD Joint Tracking HUD Rings + Live Degree Angles (Kinova Style!) */}
            <g ref={baseHudGroupRef} className="about-hud-ring">
              <circle cx="0" cy="0" r="64" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="1" />
              <path d="M -5 0 H 5 M 0 -5 V 5" stroke="rgba(255,255,255,0.8)" strokeWidth="1" />
              <text ref={baseAngleTextRef} x="72" y="4" className="about-hud-deg">90.0</text>
              <rect x="52" y="14" width="7" height="7" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9" />
            </g>
            <g ref={elbowHudGroupRef} className="about-hud-ring">
              <circle cx="0" cy="0" r="76" fill="none" stroke="rgba(255,255,255,0.36)" strokeWidth="1" />
              <path d="M -5 0 H 5 M 0 -5 V 5" stroke="rgba(255,255,255,0.8)" strokeWidth="1" />
              <text ref={elbowAngleTextRef} x="84" y="-6" className="about-hud-deg">281.5</text>
              <rect x="14" y="8" width="7" height="7" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.9" />
              <rect x="-18" y="42" width="7" height="7" fill="none" stroke="rgba(255,255,255,0.38)" strokeWidth="0.9" />
            </g>
            <g ref={wristHudGroupRef} className="about-hud-ring">
              <circle cx="0" cy="0" r="56" fill="none" stroke="rgba(255,255,255,0.30)" strokeWidth="1" />
              <path d="M -4 0 H 4 M 0 -4 V 4" stroke="rgba(255,255,255,0.75)" strokeWidth="1" />
            </g>
          </g>
        </svg>

        {/* Full-Screen Zoomed Story Visual Overlays (2 Visual-First Stories Inside Laptop Screens!) */}
        <div className="about-stories-stage">
          {/* Story 01 — WHO WE ARE: Minimal Text, Maximum Live Mesh Constellation Visual */}
          <div
            className="about-story-layer about-story-layer--mesh"
            ref={(el) => { storyLayerRefs.current[0] = el; }}
            aria-hidden="true"
          >
            <div className="about-story-backdrop about-story-backdrop--warm" />
            <svg className="about-mesh-svg" viewBox="0 0 1200 680" preserveAspectRatio="xMidYMid slice">
              <defs>
                <radialGradient id="meshNodeOrange" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fff3dc" stopOpacity="1" />
                  <stop offset="45%" stopColor="#ff7a28" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#e8602e" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="meshNodeBlue" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#e0f2fe" stopOpacity="1" />
                  <stop offset="45%" stopColor="#60a5fa" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="600" cy="340" r="165" className="about-mesh-ring" />
              <circle cx="600" cy="340" r="275" className="about-mesh-ring about-mesh-ring--2" />
              <circle cx="600" cy="340" r="395" className="about-mesh-ring about-mesh-ring--3" />
              <path d="M 160 190 Q 375 155 600 340" className="about-mesh-edge" />
              <path d="M 1040 185 Q 825 150 600 340" className="about-mesh-edge about-mesh-edge--blue" />
              <path d="M 200 505 Q 395 475 600 340" className="about-mesh-edge about-mesh-edge--blue" />
              <path d="M 1000 510 Q 805 475 600 340" className="about-mesh-edge" />
              <path d="M 160 190 Q 600 58 1040 185" className="about-mesh-edge about-mesh-edge--dim" />
              <path d="M 200 505 Q 600 622 1000 510" className="about-mesh-edge about-mesh-edge--dim" />
              <path d="M 160 190 Q 150 350 200 505" className="about-mesh-edge about-mesh-edge--dim" />
              <path d="M 1040 185 Q 1050 350 1000 510" className="about-mesh-edge about-mesh-edge--dim" />
              <path d="M 160 190 Q 375 155 600 340" className="about-mesh-packet" />
              <path d="M 1040 185 Q 825 150 600 340" className="about-mesh-packet about-mesh-packet--blue" />
              <path d="M 200 505 Q 395 475 600 340" className="about-mesh-packet about-mesh-packet--blue" />
              <path d="M 1000 510 Q 805 475 600 340" className="about-mesh-packet" />
              <path d="M 160 190 Q 600 58 1040 185" className="about-mesh-packet about-mesh-packet--blue" />
              <g transform="translate(160,190)">
                <circle r="28" fill="url(#meshNodeBlue)" />
                <circle r="5.5" fill="#eff6ff" />
                <text y="-20" className="about-mesh-label">MESH · 01</text>
              </g>
              <g transform="translate(1040,185)">
                <circle r="28" fill="url(#meshNodeOrange)" />
                <circle r="5.5" fill="#fff7ed" />
                <text y="-20" className="about-mesh-label">FIREWALL</text>
              </g>
              <g transform="translate(200,505)">
                <circle r="28" fill="url(#meshNodeOrange)" />
                <circle r="5.5" fill="#fff7ed" />
                <text y="32" className="about-mesh-label">PACKET LAB</text>
              </g>
              <g transform="translate(1000,510)">
                <circle r="28" fill="url(#meshNodeBlue)" />
                <circle r="5.5" fill="#eff6ff" />
                <text y="32" className="about-mesh-label">CLOUD GATE</text>
              </g>
              <g transform="translate(600,340)" opacity="0.18">
                <circle r="56" fill="url(#meshNodeOrange)" />
              </g>
            </svg>
            <img
              src="/assets/technovation-crest.png"
              alt=""
              className="about-story-crest-bg"
              loading="lazy"
              decoding="async"
            />
            <div className="about-story-content about-story-content--center">
              <span className="about-story-eyebrow">01 · WHO WE ARE</span>
              <h3 className="about-story-title">
                We Build <em>Connected</em> Systems.
              </h3>
              <div className="about-story-stats">
                <div className="about-stat-chip"><b>NET</b><span>Routing</span></div>
                <div className="about-stat-chip"><b>SEC</b><span>Defense</span></div>
                <div className="about-stat-chip"><b>CLD</b><span>Cloud</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className={`about-track${reduced ? ' is-reduced' : ''}`} id="aboutTrack" ref={trackRef} aria-hidden="true" />
    </>
  );
}

export default memo(AboutSection);
