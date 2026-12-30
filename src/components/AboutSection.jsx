import { memo, useEffect, useRef, useState } from 'react';
import { DEPARTMENTS } from '../constants/departments';

const SLIDE_PROGRESS_STOPS = [0.16, 0.40, 0.88];

const KEYBOARD_ROWS = [
  [
    { w: 1.48, code: 'Escape', label: 'esc', align: 'bl' },
    { w: 1, code: 'F1', icon: 'dim', label: 'F1' },
    { w: 1, code: 'F2', icon: 'bright', label: 'F2' },
    { w: 1, code: 'F3', icon: 'mission', label: 'F3' },
    { w: 1, code: 'F4', icon: 'apps', label: 'F4' },
    { w: 1, code: 'F5', icon: 'kbdDim', label: 'F5' },
    { w: 1, code: 'F6', icon: 'kbdBright', label: 'F6' },
    { w: 1, code: 'F7', icon: 'prev', label: 'F7' },
    { w: 1, code: 'F8', icon: 'play', label: 'F8' },
    { w: 1, code: 'F9', icon: 'next', label: 'F9' },
    { w: 1, code: 'F10', icon: 'mute', label: 'F10' },
    { w: 1, code: 'F11', icon: 'volDown', label: 'F11' },
    { w: 1, code: 'F12', icon: 'volUp', label: 'F12' },
    { w: 1.15, t: 'power', code: 'Knob', icon: 'power', label: '' },
  ],
  [
    { w: 1, code: 'Backquote', sub: '~', label: '`' },
    { w: 1, code: 'Digit1', sub: '!', label: '1' },
    { w: 1, code: 'Digit2', sub: '@', label: '2' },
    { w: 1, code: 'Digit3', sub: '#', label: '3' },
    { w: 1, code: 'Digit4', sub: '$', label: '4' },
    { w: 1, code: 'Digit5', sub: '%', label: '5' },
    { w: 1, code: 'Digit6', sub: '^', label: '6' },
    { w: 1, code: 'Digit7', sub: '&', label: '7' },
    { w: 1, code: 'Digit8', sub: '*', label: '8' },
    { w: 1, code: 'Digit9', sub: '(', label: '9' },
    { w: 1, code: 'Digit0', sub: ')', label: '0' },
    { w: 1, code: 'Minus', sub: '_', label: '-' },
    { w: 1, code: 'Equal', sub: '+', label: '=' },
    { w: 1.62, code: 'Backspace', label: 'delete', align: 'br' },
  ],
  [
    { w: 1.56, code: 'Tab', label: 'tab', align: 'bl' },
    { w: 1, code: 'KeyQ', label: 'Q' }, { w: 1, code: 'KeyW', label: 'W' },
    { w: 1, code: 'KeyE', label: 'E' }, { w: 1, code: 'KeyR', label: 'R' },
    { w: 1, code: 'KeyT', label: 'T' }, { w: 1, code: 'KeyY', label: 'Y' },
    { w: 1, code: 'KeyU', label: 'U' }, { w: 1, code: 'KeyI', label: 'I' },
    { w: 1, code: 'KeyO', label: 'O' }, { w: 1, code: 'KeyP', label: 'P' },
    { w: 1, code: 'BracketLeft', sub: '{', label: '[' },
    { w: 1, code: 'BracketRight', sub: '}', label: ']' },
    { w: 1.06, code: 'Backslash', sub: '|', label: '\\' },
  ],
  [
    { w: 1.84, code: 'CapsLock', label: 'caps lock', align: 'bl', capsDot: true },
    { w: 1, code: 'KeyA', label: 'A' }, { w: 1, code: 'KeyS', label: 'S' },
    { w: 1, code: 'KeyD', label: 'D' }, { w: 1, code: 'KeyF', label: 'F', home: true },
    { w: 1, code: 'KeyG', label: 'G' }, { w: 1, code: 'KeyH', label: 'H' },
    { w: 1, code: 'KeyJ', label: 'J', home: true }, { w: 1, code: 'KeyK', label: 'K' },
    { w: 1, code: 'KeyL', label: 'L' },
    { w: 1, code: 'Semicolon', sub: ':', label: ';' },
    { w: 1, code: 'Quote', sub: '"', label: "'" },
    { w: 1.78, code: 'Enter', label: 'return', align: 'br', enterGlyph: true },
  ],
  [
    { w: 2.34, code: 'ShiftLeft', label: 'shift', align: 'bl' },
    { w: 1, code: 'KeyZ', label: 'Z' }, { w: 1, code: 'KeyX', label: 'X' },
    { w: 1, code: 'KeyC', label: 'C' }, { w: 1, code: 'KeyV', label: 'V' },
    { w: 1, code: 'KeyB', label: 'B' }, { w: 1, code: 'KeyN', label: 'N' },
    { w: 1, code: 'KeyM', label: 'M' },
    { w: 1, code: 'Comma', sub: '<', label: ',' },
    { w: 1, code: 'Period', sub: '>', label: '.' },
    { w: 1, code: 'Slash', sub: '?', label: '/' },
    { w: 2.28, code: 'ShiftRight', label: 'shift', align: 'br' },
  ],
  [
    { w: 1.05, code: 'Fn', label: 'fn', align: 'bl' },
    { w: 1.05, code: 'ControlLeft', label: 'control', align: 'bc', sym: 'ctrl' },
    { w: 1.05, code: 'AltLeft', label: 'option', align: 'bc', sym: 'opt' },
    { w: 1.3, code: 'MetaLeft', label: 'command', align: 'bc', sym: 'cmd' },
    { w: 5.15, t: 'space', code: 'Space', label: '' },
    { w: 1.3, code: 'MetaRight', label: 'command', align: 'bc', sym: 'cmd' },
    { w: 1.05, code: 'AltRight', label: 'option', align: 'bc', sym: 'opt' },
    { w: 3.12, t: 'arrows-t', code: 'Arrows', label: '' },
  ],
];

function MacKeyGlyph({ name }) {
  switch (name) {
    case 'ctrl':
      return (
        <svg viewBox="0 0 12 12" className="about-sym-svg" aria-hidden="true">
          <path d="M2.5 7.6L6 4.1l3.5 3.5" />
        </svg>
      );
    case 'opt':
      return (
        <svg viewBox="0 0 14 12" className="about-sym-svg" aria-hidden="true">
          <path d="M1.5 3.2h3.1l4.8 5.6h3.1M8.8 3.2h3.7" />
        </svg>
      );
    case 'cmd':
      return (
        <svg viewBox="0 0 14 14" className="about-sym-svg" aria-hidden="true">
          <path d="M4.6 4.6V3.1a1.5 1.5 0 1 0-1.5 1.5h7.8a1.5 1.5 0 1 0-1.5-1.5v7.8a1.5 1.5 0 1 0 1.5-1.5H3.1a1.5 1.5 0 1 0 1.5 1.5V4.6z" />
        </svg>
      );
    case 'ret':
      return (
        <svg viewBox="0 0 16 12" className="about-sym-svg about-ret-svg" aria-hidden="true">
          <path d="M13 2.5v4.2a1.3 1.3 0 0 1-1.3 1.3H3.2M5.7 5.2L2.8 8l2.9 2.8" />
        </svg>
      );
    default:
      return null;
  }
}

function MacFnIcon({ name }) {
  switch (name) {
    case 'dim':
      return (
        <svg viewBox="0 0 16 16" className="about-fn-svg" aria-hidden="true">
          <circle cx="8" cy="8" r="2.3" />
          <path d="M8 3.1v1.2M8 11.7v1.2M3.1 8h1.2M11.7 8h1.2M4.5 4.5l.9.9M10.6 10.6l.9.9M11.5 4.5l-.9.9M5.4 10.6l-.9.9" />
        </svg>
      );
    case 'bright':
      return (
        <svg viewBox="0 0 16 16" className="about-fn-svg" aria-hidden="true">
          <circle cx="8" cy="8" r="2.7" />
          <path d="M8 1.6v1.9M8 12.5v1.9M1.6 8h1.9M12.5 8h1.9M3.5 3.5l1.3 1.3M11.2 11.2l1.3 1.3M12.5 3.5l-1.3 1.3M4.8 11.2l-1.3 1.3" />
        </svg>
      );
    case 'mission':
      return (
        <svg viewBox="0 0 16 16" className="about-fn-svg" aria-hidden="true">
          <rect x="2.5" y="3.5" width="4.5" height="3.5" rx="0.6" />
          <rect x="8.8" y="3.5" width="4.7" height="3.5" rx="0.6" />
          <rect x="4" y="9" width="8" height="3.5" rx="0.6" />
        </svg>
      );
    case 'apps':
      return (
        <svg viewBox="0 0 16 16" className="about-fn-svg" aria-hidden="true">
          <rect x="3" y="3" width="4" height="4" rx="0.6" />
          <rect x="9" y="3" width="4" height="4" rx="0.6" />
          <rect x="3" y="9" width="4" height="4" rx="0.6" />
          <rect x="9" y="9" width="4" height="4" rx="0.6" />
        </svg>
      );
    case 'kbdDim':
      return (
        <svg viewBox="0 0 16 16" className="about-fn-svg" aria-hidden="true">
          <path d="M3.5 11.5h9M8 4.8v1.2M4.3 6.5l.8.8M11.7 6.5l-.8.8M2.5 10h1.1M12.4 10h1.1" />
        </svg>
      );
    case 'kbdBright':
      return (
        <svg viewBox="0 0 16 16" className="about-fn-svg" aria-hidden="true">
          <path d="M3.5 11.5h9M8 3.2v2.2M3.6 5.6l1.4 1.4M12.4 5.6l-1.4 1.4M2 10h1.8M12.2 10H14" />
        </svg>
      );
    case 'prev':
      return (
        <svg viewBox="0 0 16 16" className="about-fn-svg is-fill" aria-hidden="true">
          <path d="M8 4.8L3.4 8 8 11.2V4.8zm4.8 0L8.2 8l4.6 3.2V4.8z" />
        </svg>
      );
    case 'play':
      return (
        <svg viewBox="0 0 16 16" className="about-fn-svg is-fill" aria-hidden="true">
          <path d="M3.2 4.6L8.2 8l-5 3.4V4.6zm6.5 0h1.4v6.8H9.7V4.6zm2.6 0h1.4v6.8h-1.4V4.6z" />
        </svg>
      );
    case 'next':
      return (
        <svg viewBox="0 0 16 16" className="about-fn-svg is-fill" aria-hidden="true">
          <path d="M3.2 4.8L7.8 8l-4.6 3.2V4.8zm4.8 0L12.6 8 8 11.2V4.8z" />
        </svg>
      );
    case 'mute':
      return (
        <svg viewBox="0 0 16 16" className="about-fn-svg" aria-hidden="true">
          <path d="M5.5 6.4H7.6L10.4 4v8L7.6 9.6H5.5z" />
        </svg>
      );
    case 'volDown':
      return (
        <svg viewBox="0 0 16 16" className="about-fn-svg" aria-hidden="true">
          <path d="M4.2 6.4h2L9 4v8L6.2 9.6h-2zM11.1 6.3a2.4 2.4 0 0 1 0 3.4" />
        </svg>
      );
    case 'volUp':
      return (
        <svg viewBox="0 0 16 16" className="about-fn-svg" aria-hidden="true">
          <path d="M3.5 6.4h2L8.2 4v8L5.5 9.6h-2zM10.2 6.2a2.5 2.5 0 0 1 0 3.6M11.9 4.5a4.8 4.8 0 0 1 0 7" />
        </svg>
      );
    case 'power':
      return (
        <svg viewBox="0 0 16 16" className="about-fn-svg" aria-hidden="true">
          <path d="M8 2.8v4.5M5.3 4.6a4.4 4.4 0 1 0 5.4 0" />
        </svg>
      );
    default:
      return null;
  }
}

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
  const [loadedIdx, setLoadedIdx] = useState(0);
  const [sliderDragging, setSliderDragging] = useState(false);
  const sliderTrackRef = useRef(null);
  const sliderDragRef = useRef({ active: false, moved: false, startY: 0, lastIdx: 0 });
  const [pressedCodes, setPressedCodes] = useState({});
  const pressTimersRef = useRef({});
  const kbdAudioRef = useRef(null);

  const selectDeptByIdx = (nextIdx) => {
    const clamped = Math.max(0, Math.min(DEPARTMENTS.length - 1, nextIdx));
    if (clamped === sliderDragRef.current.lastIdx && sliderDragRef.current.moved) return;
    sliderDragRef.current.lastIdx = clamped;
    window.dispatchEvent(new CustomEvent('technovation:dept-select', { detail: { idx: clamped } }));
  };

  const idxFromSliderClientY = (clientY) => {
    const el = sliderTrackRef.current;
    if (!el) return loadedIdx;
    const r = el.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientY - r.top) / Math.max(1, r.height)));
    return Math.round(frac * (DEPARTMENTS.length - 1));
  };

  const handleSliderPointerDown = (e) => {
    e.stopPropagation();
    sliderDragRef.current = {
      active: true,
      moved: false,
      startY: e.clientY,
      lastIdx: loadedIdx,
    };
    setSliderDragging(true);
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    const nextIdx = idxFromSliderClientY(e.clientY);
    if (nextIdx !== loadedIdx) {
      sliderDragRef.current.moved = true;
      selectDeptByIdx(nextIdx);
    }
  };

  const handleSliderPointerMove = (e) => {
    if (!sliderDragRef.current.active) return;
    if (Math.abs(e.clientY - sliderDragRef.current.startY) > 4) {
      sliderDragRef.current.moved = true;
    }
    selectDeptByIdx(idxFromSliderClientY(e.clientY));
  };

  const handleSliderPointerUp = (e) => {
    if (!sliderDragRef.current.active) return;
    const wasMoved = sliderDragRef.current.moved;
    sliderDragRef.current.active = false;
    setSliderDragging(false);
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
    if (!wasMoved && e.target.closest('.about-tray-eject')) {
      window.dispatchEvent(new CustomEvent('technovation:dept-next'));
    }
  };

  const handleSliderWheel = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (Math.abs(e.deltaY) < 4) return;
    const delta = e.deltaY > 0 ? 1 : -1;
    const next = Math.max(0, Math.min(DEPARTMENTS.length - 1, loadedIdx + delta));
    if (next !== loadedIdx) {
      window.dispatchEvent(new CustomEvent('technovation:dept-select', { detail: { idx: next } }));
    }
  };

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
        if (typeof e.detail.idx === 'number') setLoadedIdx(e.detail.idx);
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
                        <circle cx="180" cy="56" r="8" fill="#cfd5df" />
                        <circle cx="250" cy="76" r="5" fill="#aeb5bf" />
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
                  <div className="about-keyboard-well" role="group" aria-label="Interactive mechanical department keyboard">
                    {KEYBOARD_ROWS.map((row, rIdx) => (
                      <div key={rIdx} className={`about-kbd-row${rIdx === 0 ? ' about-kbd-row--fn' : ''}`}>
                        {row.map((key, kIdx) => {
                          if (key.t === 'arrows-t') {
                            return (
                              <div
                                key={kIdx}
                                className="about-arrows-cluster"
                                style={{ flexGrow: key.w }}
                                role="group"
                                aria-label="Arrow keys"
                              >
                                <button
                                  type="button"
                                  tabIndex={-1}
                                  aria-label="Previous department"
                                  className={`about-key about-key--mac about-key--half${pressedCodes.ArrowLeft ? ' is-pressed' : ''}`}
                                  onClick={() => triggerKeyVisual('ArrowLeft', true, true)}
                                >
                                  <span className="about-key-cap">
                                    <span className="about-key-tri about-key-tri--l" aria-hidden="true" />
                                  </span>
                                </button>
                                <div className="about-arrows-stack">
                                  <button
                                    type="button"
                                    tabIndex={-1}
                                    aria-label="Previous department"
                                    className={`about-key about-key--mac about-key--half${pressedCodes.ArrowUp ? ' is-pressed' : ''}`}
                                    onClick={() => triggerKeyVisual('ArrowUp', true, true)}
                                  >
                                    <span className="about-key-cap">
                                      <span className="about-key-tri about-key-tri--u" aria-hidden="true" />
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    tabIndex={-1}
                                    aria-label="Next department"
                                    className={`about-key about-key--mac about-key--half${pressedCodes.ArrowDown ? ' is-pressed' : ''}`}
                                    onClick={() => triggerKeyVisual('ArrowDown', true, true)}
                                  >
                                    <span className="about-key-cap">
                                      <span className="about-key-tri about-key-tri--d" aria-hidden="true" />
                                    </span>
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  tabIndex={-1}
                                  aria-label="Next department"
                                  className={`about-key about-key--mac about-key--half${pressedCodes.ArrowRight ? ' is-pressed' : ''}`}
                                  onClick={() => triggerKeyVisual('ArrowRight', true, true)}
                                >
                                  <span className="about-key-cap">
                                    <span className="about-key-tri about-key-tri--r" aria-hidden="true" />
                                  </span>
                                </button>
                              </div>
                            );
                          }
                          const isAccent = key.code === 'Enter' || key.code === 'Space' || key.code === 'Knob';
                          const typeCls = key.t ? ` about-key--${key.t}` : '';
                          const alignCls = key.align ? ` about-key--${key.align}` : '';
                          const pressedCls = pressedCodes[key.code] ? ' is-pressed' : '';
                          return (
                            <button
                              key={kIdx}
                              type="button"
                              tabIndex={-1}
                              aria-label={
                                key.code === 'Knob'
                                  ? 'Power button: switch department disc'
                                  : key.code === 'Enter'
                                  ? 'Return: next department disc'
                                  : key.code === 'Space'
                                  ? 'Space: open department dossier'
                                  : undefined
                              }
                              className={`about-key about-key--mac${typeCls}${alignCls}${pressedCls}`}
                              style={{ flexGrow: key.w }}
                              onClick={() => triggerKeyVisual(key.code, isAccent, true)}
                            >
                              <span className={`about-key-cap${key.sub ? ' is-dual-cap' : ''}`}>
                                {key.capsDot ? <span className="about-caps-dot" aria-hidden="true" /> : null}
                                {key.icon ? <MacFnIcon name={key.icon} /> : null}
                                {key.sub ? <span className="about-key-sub">{key.sub}</span> : null}
                                {key.sym ? <MacKeyGlyph name={key.sym} /> : null}
                                {key.enterGlyph ? <MacKeyGlyph name="ret" /> : null}
                                {key.label ? (
                                  <span
                                    className={`about-key-legend${key.icon ? ' is-fn' : ''}${key.sub ? ' is-dual' : ''}`}
                                  >
                                    {key.label}
                                  </span>
                                ) : null}
                                {key.home ? <span className="about-key-homebar" aria-hidden="true" /> : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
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
                          <stop offset="0%" stopColor="#08090c" />
                          <stop offset="65%" stopColor="#121419" />
                          <stop offset="100%" stopColor="#1b1e24" />
                        </linearGradient>
                        <radialGradient id="abWellShade" cx="50%" cy="46%" r="58%">
                          <stop offset="0%" stopColor="#14161c" />
                          <stop offset="64%" stopColor="#0b0c10" />
                          <stop offset="100%" stopColor="#050608" />
                        </radialGradient>
                        <linearGradient id="abRailMetal" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#e2e6ec" />
                          <stop offset="50%" stopColor="#717782" />
                          <stop offset="100%" stopColor="#a7adb8" />
                        </linearGradient>
                        <linearGradient id="abBezelMetal" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#101216" />
                          <stop offset="45%" stopColor="#1c1f26" />
                          <stop offset="100%" stopColor="#0c0d10" />
                        </linearGradient>
                        <radialGradient id="abLensGlow" cx="40%" cy="40%" r="65%">
                          <stop offset="0%" stopColor="#f8fafc" />
                          <stop offset="48%" stopColor="#949ca8" />
                          <stop offset="100%" stopColor="#262930" />
                        </radialGradient>
                        <clipPath id="abWellClip">
                          <circle cx="126" cy="124" r="95" />
                        </clipPath>
                      </defs>

                      {/* Outer anodized Space-Black tray housing */}
                      <rect x="0" y="12" width="246" height="224" rx="8" fill="url(#abTrayDark)" stroke="rgba(214,220,230,0.22)" strokeWidth="1.2" />
                      <line x1="2" y1="13.5" x2="241" y2="13.5" stroke="rgba(255,255,255,0.16)" strokeWidth="0.9" />
                      <line x1="2" y1="234.5" x2="241" y2="234.5" stroke="rgba(0,0,0,0.75)" strokeWidth="1" />
                      {/* Minimal brushed anodized guide rails */}
                      <rect x="0" y="6" width="232" height="6" rx="2" fill="#181b21" stroke="rgba(214,220,230,0.18)" strokeWidth="0.8" />
                      <rect x="0" y="236" width="232" height="6" rx="2" fill="#111317" stroke="rgba(214,220,230,0.14)" strokeWidth="0.8" />

                      {/* Deep circular disc recess cavity */}
                      <circle cx="126" cy="124" r="98" fill="#050608" stroke="rgba(214,220,230,0.22)" strokeWidth="1.2" />
                      <circle cx="126" cy="124" r="95" fill="url(#abWellShade)" />

                      {/* Clipped internal precision Space-Black & silver bay hardware */}
                      <g clipPath="url(#abWellClip)">
                        <circle cx="126" cy="124" r="88" stroke="rgba(226,232,240,0.11)" strokeWidth="0.9" />
                        <circle cx="126" cy="124" r="68" stroke="rgba(226,232,240,0.08)" strokeWidth="0.9" strokeDasharray="3 5" />
                        <circle cx="126" cy="124" r="42" fill="rgba(12,13,17,0.8)" stroke="rgba(226,232,240,0.13)" strokeWidth="0.9" />

                        {/* Recessed brushed-silver laser sled slot */}
                        <g transform="rotate(34 126 124)">
                          <rect x="122" y="108" width="96" height="32" rx="8" fill="#07080a" stroke="rgba(214,220,230,0.16)" strokeWidth="1" />
                          <line x1="132" y1="115" x2="210" y2="115" stroke="url(#abRailMetal)" strokeWidth="1.9" strokeLinecap="round" />
                          <line x1="132" y1="133" x2="210" y2="133" stroke="url(#abRailMetal)" strokeWidth="1.9" strokeLinecap="round" />
                          <rect x="148" y="112" width="24" height="24" rx="4" fill="#17191f" stroke="rgba(214,220,230,0.28)" strokeWidth="1" />
                          <circle cx="160" cy="124" r="5.8" fill="url(#abLensGlow)" stroke="rgba(255,255,255,0.58)" strokeWidth="0.9" />
                          <circle cx="158.4" cy="122.4" r="1.6" fill="#ffffff" fillOpacity="0.92" />
                        </g>

                        {/* Center machined Space-Black + silver spindle motor hub */}
                        <circle cx="126" cy="124" r="22" fill="#0a0b0e" stroke="rgba(214,220,230,0.28)" strokeWidth="1.2" />
                        <circle cx="126" cy="124" r="16" fill="#171a20" stroke="rgba(255,255,255,0.24)" strokeWidth="0.9" />
                        <circle cx="126" cy="124" r="7.5" fill="#050608" stroke="rgba(226,232,240,0.48)" strokeWidth="0.9" />
                        <circle cx="126" cy="112.5" r="1.5" fill="#d8dde6" />
                        <circle cx="136" cy="129.8" r="1.5" fill="#d8dde6" />
                        <circle cx="116" cy="129.8" r="1.5" fill="#d8dde6" />

                        {/* Micro hex mounting screws */}
                        <circle cx="76" cy="64" r="2.6" fill="#1e2128" stroke="rgba(214,220,230,0.34)" strokeWidth="0.7" />
                        <circle cx="186" cy="68" r="2.6" fill="#1e2128" stroke="rgba(214,220,230,0.34)" strokeWidth="0.7" />
                        <circle cx="74" cy="184" r="2.6" fill="#1e2128" stroke="rgba(214,220,230,0.34)" strokeWidth="0.7" />
                      </g>

                      {/* Outer Space-Black anodized bezel faceplate matching laptop chassis */}
                      <rect x="242" y="2" width="32" height="244" rx="6" fill="url(#abBezelMetal)" stroke="rgba(214,220,230,0.28)" strokeWidth="1.2" />
                      <line x1="244" y1="7" x2="244" y2="241" stroke="rgba(255,255,255,0.16)" strokeWidth="0.9" />
                      <rect x="248" y="10" width="3" height="228" rx="1.5" fill="#050608" />
                    </svg>
                    <div
                      className={`about-tray-slider${sliderDragging ? ' is-dragging' : ''}`}
                      ref={sliderTrackRef}
                      role="slider"
                      tabIndex={0}
                      aria-label="Department selector slider"
                      aria-orientation="vertical"
                      aria-valuemin={1}
                      aria-valuemax={DEPARTMENTS.length}
                      aria-valuenow={loadedIdx + 1}
                      aria-valuetext={loadedDept.name}
                      onPointerDown={handleSliderPointerDown}
                      onPointerMove={handleSliderPointerMove}
                      onPointerUp={handleSliderPointerUp}
                      onPointerCancel={handleSliderPointerUp}
                      onWheel={handleSliderWheel}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                          e.preventDefault();
                          window.dispatchEvent(new CustomEvent('technovation:dept-select', { detail: { idx: Math.min(DEPARTMENTS.length - 1, loadedIdx + 1) } }));
                        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                          e.preventDefault();
                          window.dispatchEvent(new CustomEvent('technovation:dept-select', { detail: { idx: Math.max(0, loadedIdx - 1) } }));
                        }
                      }}
                    >
                      <div className="about-slider-ticks" aria-hidden="true">
                        {DEPARTMENTS.map((dept, i) => (
                          <span
                            key={dept.id}
                            className={`about-slider-tick${i === loadedIdx ? ' is-active' : ''}`}
                            style={{ top: `${(i / Math.max(1, DEPARTMENTS.length - 1)) * 100}%` }}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        tabIndex={-1}
                        className="about-tray-eject"
                        style={{ top: `${(loadedIdx / Math.max(1, DEPARTMENTS.length - 1)) * 100}%` }}
                        aria-label={`Slide or scroll to switch department (${loadedDept.name})`}
                      >
                        <span className="about-slider-grip" aria-hidden="true" />
                        <span className="about-slider-grip" aria-hidden="true" />
                        <span className="about-slider-grip" aria-hidden="true" />
                      </button>
                    </div>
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
              <stop offset="0%" stopColor="#fff7d6" stopOpacity="1" />
              <stop offset="28%" stopColor="#ff7426" stopOpacity="0.92" />
              <stop offset="64%" stopColor="#e8300e" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#e8300e" stopOpacity="0" />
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
              <circle cx="92" cy="0" r="3.4" fill="#fff5e4" />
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
                  <stop offset="0%" stopColor="#f4f6f9" stopOpacity="1" />
                  <stop offset="45%" stopColor="#cfd5df" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#aeb5bf" stopOpacity="0" />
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
                <circle r="5.5" fill="#f4f6f9" />
                <text y="-20" className="about-mesh-label">FIREWALL</text>
              </g>
              <g transform="translate(200,505)">
                <circle r="28" fill="url(#meshNodeOrange)" />
                <circle r="5.5" fill="#f4f6f9" />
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
