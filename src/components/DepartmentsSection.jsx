import { memo, startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DEPARTMENTS } from '../constants/departments';
import DeptCollageStage, {
  BarcodeSvg,
  ChromeStarSvg,
  DeptStickerEmblem,
  PaperclipSvg,
} from './DeptCollageStage';
import DeptCassetteList from './DeptCassetteList';
import DeptDiscDrive from './DeptDiscDrive';

const PROJECTOR_BEAM_DEFS = (
  <defs>
    <linearGradient id="cbBeamOuter" x1="50%" y1="0%" x2="50%" y2="100%">
      <stop offset="0%" stopColor="#aab0b8" stopOpacity="0.42" />
      <stop offset="45%" stopColor="#8791a0" stopOpacity="0.22" />
      <stop offset="86%" stopColor="#7c8798" stopOpacity="0.12" />
      <stop offset="100%" stopColor="#7c8798" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="cbBeamMid" x1="50%" y1="0%" x2="50%" y2="100%">
      <stop offset="0%" stopColor="#c1c5ca" stopOpacity="0.52" />
      <stop offset="50%" stopColor="#8791a0" stopOpacity="0.24" />
      <stop offset="100%" stopColor="#7c8798" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="cbBeamCore" x1="50%" y1="0%" x2="50%" y2="100%">
      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.74" />
      <stop offset="32%" stopColor="#e0f2fe" stopOpacity="0.34" />
      <stop offset="82%" stopColor="#aab0b8" stopOpacity="0.08" />
      <stop offset="100%" stopColor="#aab0b8" stopOpacity="0" />
    </linearGradient>
    <radialGradient id="cbRimGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.68" />
      <stop offset="45%" stopColor="#8791a0" stopOpacity="0.30" />
      <stop offset="100%" stopColor="#7c8798" stopOpacity="0" />
    </radialGradient>
    <filter id="cbBlurWide" x="-10%" y="-25%" width="120%" height="150%" colorInterpolationFilters="sRGB">
      <feGaussianBlur stdDeviation="10 6" />
    </filter>
    <filter id="cbBlurMid" x="-10%" y="-25%" width="120%" height="150%" colorInterpolationFilters="sRGB">
      <feGaussianBlur stdDeviation="6 4" />
    </filter>
    <filter id="cbBlurSoft" x="-10%" y="-25%" width="120%" height="150%" colorInterpolationFilters="sRGB">
      <feGaussianBlur stdDeviation="3.5 2.5" />
    </filter>
  </defs>
);

const DeptProjectorPortal = memo(function DeptProjectorPortal({
  armVisible,
  beamOn,
  armShellRef,
  beamRef,
}) {
  return createPortal(
    <div
      className={`dept-proj-ceiling${armVisible ? ' is-arm-in' : ''}${armVisible && beamOn ? ' is-beam-on' : ''}`}
      aria-hidden="true"
    >
      <div className="dept-proj-arm-shell" ref={armShellRef}>
        <img
          className="dept-proj-arm-img"
          src="/assets/dept/projector-arm.webp"
          alt=""
          loading="eager"
          decoding="async"
          draggable="false"
        />
        <span className="dept-proj-lens-flare" />
      </div>
      <svg
        ref={beamRef}
        className="dept-proj-beam-svg"
        viewBox="0 0 688 96"
        fill="none"
      >
        {PROJECTOR_BEAM_DEFS}
        {/* Soft diffused constant volumetric cone locked to stationary center display slot */}
        <polygon data-beam="outer" points="320,18 124,78 564,78 342,18" fill="url(#cbBeamOuter)" filter="url(#cbBlurWide)" />
        <polygon data-beam="mid" points="323,18 194,78 494,78 339,18" fill="url(#cbBeamMid)" filter="url(#cbBlurMid)" />
        <polygon data-beam="core" points="327,18 256,76 432,76 335,18" fill="url(#cbBeamCore)" filter="url(#cbBlurSoft)" />
        <ellipse data-beam="rim" cx="344" cy="78" rx="210" ry="6" fill="url(#cbRimGlow)" />
      </svg>
    </div>,
    document.body
  );
});

const DeptModal = memo(function DeptModal({
  activeDept,
  backBtnRef,
  onClose,
  onPrev,
  onNext,
  onNextOnly,
  onGoToTeam,
}) {
  const focusItems = useMemo(
    () =>
      activeDept.focusLine
        .split('·')
        .map((item) => item.trim())
        .filter(Boolean),
    [activeDept.focusLine]
  );

  const stageStyle = useMemo(
    () => ({ '--dept-accent': activeDept.accent }),
    [activeDept.accent]
  );

  const polaroidStyle = useMemo(
    () => ({ '--polaroid-tilt': activeDept.polaroidTilt }),
    [activeDept.polaroidTilt]
  );

  return createPortal(
    <div
      className="dept-page"
      id="deptPage"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deptPageTitle"
      data-lenis-prevent
    >
      <div className="dept-page-spread">
        <header className="dept-page-topbar">
          <div className="dept-page-bar-left">
            <button
              ref={backBtnRef}
              type="button"
              className="tv-pill tv-pill--dark tv-pill--icon"
              aria-label="Back to departments"
              onClick={onClose}
            >
              <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5M11 18l-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              className="tv-pill tv-pill--peach"
              onClick={onClose}
            >
              Departments
            </button>
          </div>

          <div className="dept-page-nav">
            <button
              type="button"
              className="tv-pill tv-pill--peach tv-pill--icon"
              aria-label="Previous department"
              onClick={onPrev}
            >
              <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5M11 18l-6-6 6-6" />
              </svg>
            </button>
            <span className="dept-page-index">{activeDept.index}</span>
            <button
              type="button"
              className="tv-pill tv-pill--peach tv-pill--icon"
              aria-label="Next department"
              onClick={onNext}
            >
              <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        </header>

        <article
          className="dept-cf-stage"
          key={activeDept.id}
          style={stageStyle}
        >
          <p className="dept-pop-sidestamp" aria-hidden="true">{activeDept.sideStamp}</p>

          {/* Cobalt-Blue Archival Back-Folder Liner Peeking Behind Top Notch */}
          <div className="dept-cf-back-liner" aria-hidden="true" />

          {/* Left Rim Metallic Paperclip */}
          <PaperclipSvg className="dept-cf-paperclip" />

          {/* Die-Cut Dark 3D Dossier */}
          <div className="dept-cf-folder">
            {/* Clean Top Wing Header */}
            <div className="dept-cf-top-row">
              <span className="dept-cf-wing-tag">DIVISION // {activeDept.num}</span>

              <div className="dept-cf-class-box">
                <div className="dept-cf-class-copy">
                  <span className="dept-cf-class-id">CASE FILE · TNV-{activeDept.num}</span>
                  <span className="dept-cf-class-dept">{activeDept.code}</span>
                </div>
                <div className="dept-cf-class-emblem" aria-hidden="true">
                  <DeptStickerEmblem deptId={activeDept.id} />
                </div>
              </div>
            </div>

            {/* Primary 3-Part Case-File Showcase: Taped Polaroid | Center Plate | Wing Profile */}
            <div className="dept-cf-hero-row">
              {/* Left: Taped-On Real Department Polaroid */}
              <div className="dept-cf-polaroid-col">
                <div className="dept-cf-polaroid" style={polaroidStyle}>
                  <span className="dept-cf-tape dept-cf-tape--tl" aria-hidden="true" />
                  <span className="dept-cf-tape dept-cf-tape--br" aria-hidden="true" />
                  <div className="dept-cf-photo-frame">
                    <img
                      src={activeDept.image}
                      alt={activeDept.imageAlt}
                      width="540"
                      height="960"
                      decoding="async"
                      className="dept-cf-photo-img"
                    />
                  </div>
                  <div className="dept-cf-photo-cap">
                    <span>{activeDept.num}</span>
                    <span>{activeDept.polaroidCaption}</span>
                  </div>
                </div>

                <div className="dept-cf-prop-mini" aria-hidden="true">
                  {activeDept.prop.kind === 'chrome-star' ? (
                    <ChromeStarSvg className="dept-pop-prop-star" />
                  ) : (
                    <img src={activeDept.prop.src} alt="" decoding="async" className="dept-pop-prop-img" />
                  )}
                </div>
              </div>

              {/* Center: 3D Machined Case File Header Card */}
              <div className="dept-cf-center-col">
                <span className="dept-cf-tape dept-cf-tape--scrap" aria-hidden="true" />
                <div className="dept-cf-center-scrap">
                  <span className="dept-cf-scrap-kicker">CASE FILE</span>
                  <h2 className="dept-cf-title" id="deptPageTitle">{activeDept.name}</h2>
                  <div className="dept-cf-double-rule" aria-hidden="true" />
                  <p className="dept-cf-tagline">{activeDept.tagline}</p>
                </div>
              </div>

              {/* Right: Taped Wing Profile Card */}
              <aside className="dept-cf-note-col" aria-label="Wing focus areas">
                <span className="dept-cf-tape dept-cf-tape--note" aria-hidden="true" />
                <div className="dept-cf-sticky">
                  <h3 className="dept-cf-sticky-title">Wing Profile</h3>
                  <ul className="dept-cf-sticky-list">
                    {focusItems.map((item) => (
                      <li key={item}>
                        <span className="dept-cf-check" aria-hidden="true">✓</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="dept-cf-sticky-foot">
                    <span className="dept-cf-sticky-oval">{activeDept.code}</span>
                  </div>
                </div>
              </aside>
            </div>

            {/* Concise 4 Department Pillar Cards */}
            <div className="dept-cf-evidence-grid">
              {activeDept.comicPanels.map((panel, idx) => (
                <section key={panel.tag} className="dept-cf-pillar">
                  <div className="dept-cf-pillar-head">
                    <span className="dept-cf-pillar-tag">0{idx + 1} · {panel.tag}</span>
                  </div>
                  <h3 className="dept-cf-pillar-title">{panel.title}</h3>
                  <p className="dept-cf-pillar-body">{panel.body}</p>
                </section>
              ))}
            </div>
          </div>

          <footer className="dept-pop-footer">
            <div className="dept-pop-actions-row">
              <div className="dept-cf-foot-serial" aria-hidden="true">
                <BarcodeSvg className="dept-cf-foot-barcode" />
                <span>TV-2026-{activeDept.num}</span>
              </div>
              <div className="dept-page-actions">
                <a href="#teamSection" className="tv-pill tv-pill--dark" onClick={onGoToTeam}>
                  Meet the Team
                </a>
                <button
                  type="button"
                  className="tv-pill tv-pill--peach"
                  onClick={onNextOnly}
                >
                  Next Department
                </button>
              </div>
            </div>
          </footer>
        </article>
      </div>
    </div>,
    document.body
  );
});

function DepartmentsSection() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [activeIndex, setActiveIndex] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [projBeat, setProjBeat] = useState(0); // 0: hidden, 1: arm down, 2: beam fire, 3: screen materialized

  const trackRef = useRef(null);
  const sectionRef = useRef(null);
  const armShellRef = useRef(null);
  const beamRef = useRef(null);
  const backBtnRef = useRef(null);
  const openerRef = useRef(null);
  const discTriggerRef = useRef(null);
  const selectedIdxRef = useRef(0);
  selectedIdxRef.current = selectedIdx;
  const lastScrollStepRef = useRef(0);
  const manualLockUntilRef = useRef(0);
  const projTimersRef = useRef([]);
  const hasPlayedProjRef = useRef(false);
  const armVisibleRef = useRef(false);
  const inViewRef = useRef(false);
  const tabHiddenRef = useRef(false);
  const [armVisible, setArmVisible] = useState(false);
  const [portalReady, setPortalReady] = useState(false);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  const selectedDept = DEPARTMENTS[selectedIdx] || DEPARTMENTS[0];
  const activeDept = activeIndex !== null ? DEPARTMENTS[activeIndex] : null;

  const selectDivision = useCallback((idx, isManual = true) => {
    const safeIdx = ((idx % DEPARTMENTS.length) + DEPARTMENTS.length) % DEPARTMENTS.length;
    if (isManual) {
      manualLockUntilRef.current = Date.now() + 2600;
      lastScrollStepRef.current = safeIdx;
      setSelectedIdx(safeIdx);
    } else {
      startTransition(() => {
        setSelectedIdx(safeIdx);
      });
    }
  }, []);

  const openDepartment = useCallback((idx, triggerEl) => {
    const safeIdx = ((idx % DEPARTMENTS.length) + DEPARTMENTS.length) % DEPARTMENTS.length;
    openerRef.current = triggerEl || document.activeElement;
    manualLockUntilRef.current = Date.now() + 2600;
    setSelectedIdx(safeIdx);
    setActiveIndex(safeIdx);
  }, []);

  const stepDepartment = useCallback((delta) => {
    setActiveIndex((prev) => {
      const base = prev === null ? 0 : prev;
      const next = (base + delta + DEPARTMENTS.length) % DEPARTMENTS.length;
      manualLockUntilRef.current = Date.now() + 2600;
      setSelectedIdx(next);
      return next;
    });
  }, []);

  const closeDepartment = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const handleModalPrev = useCallback(() => stepDepartment(-1), [stepDepartment]);
  const handleModalNext = useCallback(() => stepDepartment(1), [stepDepartment]);
  const handleModalNextOnly = useCallback(
    () => setActiveIndex((prev) => (prev + 1) % DEPARTMENTS.length),
    []
  );
  const handleStepNext = useCallback(
    () => selectDivision(selectedIdxRef.current + 1, true),
    [selectDivision]
  );
  const handleInspect = useCallback(
    () => openDepartment(selectedIdxRef.current, discTriggerRef.current),
    [openDepartment]
  );
  const handleSelectManual = useCallback(
    (idx) => selectDivision(idx, true),
    [selectDivision]
  );
  const handleMouseEnter = useCallback(() => setIsPaused(true), []);
  const handleMouseLeave = useCallback(() => setIsPaused(false), []);

  // Broadcast active department to the shared About->Departments optical bay keyboard
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('technovation:dept-active', { detail: { dept: selectedDept, idx: selectedIdx } }));
  }, [selectedDept, selectedIdx]);

  // Register custom dept keyboard/slider events ONCE using selectedIdxRef
  useEffect(() => {
    const onNext = () => selectDivision(selectedIdxRef.current + 1, true);
    const onPrev = () => selectDivision(selectedIdxRef.current - 1, true);
    const onHome = () => selectDivision(0, true);
    const onEnd = () => selectDivision(DEPARTMENTS.length - 1, true);
    const onSelect = (e) => {
      if (e.detail && typeof e.detail.idx === 'number') {
        selectDivision(e.detail.idx, true);
      }
    };
    const onInspect = () => openDepartment(selectedIdxRef.current, discTriggerRef.current);
    window.addEventListener('technovation:dept-next', onNext);
    window.addEventListener('technovation:dept-prev', onPrev);
    window.addEventListener('technovation:dept-home', onHome);
    window.addEventListener('technovation:dept-end', onEnd);
    window.addEventListener('technovation:dept-select', onSelect);
    window.addEventListener('technovation:dept-inspect', onInspect);
    return () => {
      window.removeEventListener('technovation:dept-next', onNext);
      window.removeEventListener('technovation:dept-prev', onPrev);
      window.removeEventListener('technovation:dept-home', onHome);
      window.removeEventListener('technovation:dept-end', onEnd);
      window.removeEventListener('technovation:dept-select', onSelect);
      window.removeEventListener('technovation:dept-inspect', onInspect);
    };
  }, [selectDivision, openDepartment]);

  // Track visibility & tab hidden state to pause offscreen CSS animations & auto-cycle timer
  useEffect(() => {
    const trackEl = trackRef.current;
    const sectionEl = sectionRef.current;
    if (!trackEl) return undefined;

    tabHiddenRef.current = Boolean(document.hidden);

    const syncClass = () => {
      if (sectionEl) {
        sectionEl.classList.toggle('is-offscreen', !inViewRef.current || tabHiddenRef.current);
      }
    };

    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            inViewRef.current = entries.some((e) => e.isIntersecting);
            syncClass();
          },
          { rootMargin: '240px 0px 240px 0px', threshold: 0.01 }
        )
      : null;
    if (io) io.observe(trackEl);
    else inViewRef.current = true;

    const onVisibility = () => {
      tabHiddenRef.current = Boolean(document.hidden);
      syncClass();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Hybrid scroll-step advance across #deptTrack's solo dwell (reaches 06 Events cleanly before #projectsTrack enters)
  useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return undefined;

    let vh = Math.max(1, window.innerHeight);
    let soloEndPx = Math.max(vh, trackEl.offsetHeight - 2 * vh);

    const cacheMetrics = () => {
      vh = Math.max(1, window.innerHeight);
      soloEndPx = Math.max(vh, trackEl.offsetHeight - 2 * vh);
    };

    let rafId = 0;
    const syncFromScroll = () => {
      rafId = 0;
      const rect = trackEl.getBoundingClientRect();
      // Always reset back to 01 Technical when scrolled back above Our Departments
      if (rect.top > vh * 0.20) {
        if (lastScrollStepRef.current !== 0) {
          lastScrollStepRef.current = 0;
          startTransition(() => {
            setSelectedIdx(0);
          });
        }
        return;
      }
      if (Date.now() < manualLockUntilRef.current) return;
      // #projectsTrack has margin-top: -100vh, so its handoff starts when scrolledPx hits (trackHeight - 2*vh)
      if (rect.top > 0 || -rect.top > soloEndPx) return;

      // Brief initial dwell so 01 Technical tray opens, inserts & plays before stepping 02..06
      const startPx = vh * 0.42;
      const endPx = Math.max(startPx + vh * 0.6, soloEndPx - vh * 0.24);
      const scrolledPx = Math.max(0, -rect.top);
      const norm = Math.max(0, Math.min(0.9999, (scrolledPx - startPx) / Math.max(1, endPx - startPx)));
      const step = scrolledPx < startPx ? 0 : Math.min(DEPARTMENTS.length - 1, Math.floor(norm * DEPARTMENTS.length));
      if (step !== lastScrollStepRef.current) {
        lastScrollStepRef.current = step;
        startTransition(() => {
          setSelectedIdx(step);
        });
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(syncFromScroll);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', cacheMetrics, { passive: true });
    const handleResetDept = () => {
      lastScrollStepRef.current = 0;
      manualLockUntilRef.current = Date.now() + 2600;
      setSelectedIdx(0);
    };
    window.addEventListener('technovation:reset-dept', handleResetDept);
    syncFromScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', cacheMetrics);
      window.removeEventListener('technovation:reset-dept', handleResetDept);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // Gentle auto-cycle while idle inside section (pauses on hover/focus/modal/hidden/offscreen/reduced motion)
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || isPaused || activeIndex !== null) return undefined;

    const timer = window.setInterval(() => {
      if (!inViewRef.current || tabHiddenRef.current || Date.now() < manualLockUntilRef.current) return;
      const trackEl = trackRef.current;
      if (!trackEl) return;
      const rect = trackEl.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      // Only auto-advance once settled inside Our Departments with tray open & Technical playing
      const waitDesktop = window.innerWidth > 768 ? vh * 0.14 : 0;
      if (-rect.top < waitDesktop || rect.top > 40 || rect.bottom < vh * 0.8) return;
      startTransition(() => {
        setSelectedIdx((prev) => {
          const next = (prev + 1) % DEPARTMENTS.length;
          lastScrollStepRef.current = next;
          return next;
        });
      });
    }, 5200);

    return () => window.clearInterval(timer);
  }, [isPaused, activeIndex]);

  // Modal keyboard & focus management
  useEffect(() => {
    if (activeIndex === null) {
      document.body.style.overflow = '';
      if (openerRef.current && typeof openerRef.current.focus === 'function') {
        openerRef.current.focus();
        openerRef.current = null;
      }
      return undefined;
    }

    document.body.style.overflow = 'hidden';
    if (backBtnRef.current) {
      backBtnRef.current.focus();
    }

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeDepartment();
      } else if (e.key === 'ArrowRight') {
        stepDepartment(1);
      } else if (e.key === 'ArrowLeft') {
        stepDepartment(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, closeDepartment, stepDepartment]);

  const handleGoToTeam = useCallback((e) => {
    e.preventDefault();
    setActiveIndex(null);
    const teamEl = document.getElementById('teamSection');
    if (teamEl) {
      requestAnimationFrame(() => {
        teamEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.replaceState(null, '', '#teamSection');
      });
    }
  }, []);

  // Fixed viewport-top robotic projector arm + exact beam-to-screen-top height calibration!
  // Keeps the ribbed ceiling drum bolted to y=0, right=0 across EVERY scroll frame (never floats mid-air),
  // and ends the laser cone dead on the top glass rim of the active curved screen.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let cachedProjEl = null;
    let cachedBoardEl = null;
    let cachedBeamEl = null;
    let cachedBeamNodes = null;
    let vw = window.innerWidth;
    let vh = Math.max(1, window.innerHeight);
    let lastBeamKey = '';
    let rafId = 0;

    const startSequence = () => {
      if (hasPlayedProjRef.current) return;
      hasPlayedProjRef.current = true;
      projTimersRef.current.forEach(clearTimeout);
      projTimersRef.current = [];
      if (reduced) {
        setProjBeat(3);
        return;
      }
      setProjBeat(1);
      projTimersRef.current.push(window.setTimeout(() => setProjBeat(2), 480));
      projTimersRef.current.push(window.setTimeout(() => setProjBeat(3), 760));
    };

    const resetSequence = () => {
      projTimersRef.current.forEach(clearTimeout);
      projTimersRef.current = [];
      if (hasPlayedProjRef.current) {
        hasPlayedProjRef.current = false;
        setProjBeat(0);
      }
    };

    const calibrateBeam = () => {
      const beam = beamRef.current;
      const arm = armShellRef.current;
      if (!beam || !arm) return;

      if (cachedBeamEl !== beam) {
        cachedBeamEl = beam;
        cachedBeamNodes = {
          outer: beam.querySelector('[data-beam="outer"]'),
          mid: beam.querySelector('[data-beam="mid"]'),
          core: beam.querySelector('[data-beam="core"]'),
          rim: beam.querySelector('[data-beam="rim"]'),
        };
      }
      if (!cachedBoardEl || !cachedBoardEl.isConnected) {
        cachedBoardEl = sectionRef.current?.querySelector('.dept-wall-board') || null;
      }

      const ceilingW = Math.min(vw - 752, 700);
      const armW = arm.offsetWidth || Math.min(382, Math.max(300, vw * 0.265));
      const armH = arm.offsetHeight || armW * 0.5035;
      const lensX = ceilingW - armW * (1 - 0.0648);
      const lensY = arm.offsetTop + armH * 0.839;

      const bRect = cachedBoardEl ? cachedBoardEl.getBoundingClientRect() : null;
      const boardW = bRect ? bRect.width : ceilingW;
      const boardH = bRect ? bRect.height : Math.min(456, Math.max(370, vh * 0.55));
      const boardTop = bRect ? bRect.top : vh * 0.5 + 56 - boardH * 0.5;
      // Center panel matches DeptCollageStage.jsx (panelW = 0.68 * viewportW, height = min(92%, 430px))
      const panelW = Math.round(boardW * 0.68);
      const panelH = Math.min(boardH * 0.92, 430);
      const screenTop = boardTop + (boardH - panelH) * 0.5;

      const padT = 18;
      const padB = 18;
      const beamH = Math.max(36, screenTop - lensY);
      const svgH = Math.round(beamH + padT + padB);
      const svgW = Math.round(ceilingW);
      const beamKey = `${svgW}|${svgH}|${lensX.toFixed(1)}|${(lensY - padT).toFixed(1)}|${panelW}`;
      if (beamKey === lastBeamKey) return;
      lastBeamKey = beamKey;

      const y0 = padT;
      const y1 = padT + beamH;
      const targetL = Math.round((svgW - panelW) * 0.5 + 14);
      const targetR = Math.round((svgW + panelW) * 0.5 - 14);
      const span = targetR - targetL;
      const midL = Math.round(targetL + span * 0.16);
      const midR = Math.round(targetR - span * 0.16);
      const coreL = Math.round(targetL + span * 0.30);
      const coreR = Math.round(targetR - span * 0.30);

      beam.setAttribute('viewBox', `0 0 ${svgW} ${svgH}`);
      beam.style.top = `${(lensY - padT).toFixed(1)}px`;
      beam.style.height = `${svgH}px`;

      const { outer, mid, core, rim } = cachedBeamNodes;
      if (outer) outer.setAttribute('points', `${(lensX - 11).toFixed(1)},${y0} ${targetL},${y1} ${targetR},${y1} ${(lensX + 11).toFixed(1)},${y0}`);
      if (mid) mid.setAttribute('points', `${(lensX - 8).toFixed(1)},${y0} ${midL},${y1} ${midR},${y1} ${(lensX + 8).toFixed(1)},${y0}`);
      if (core) core.setAttribute('points', `${(lensX - 4).toFixed(1)},${y0} ${coreL},${y1 - 2} ${coreR},${y1 - 2} ${(lensX + 4).toFixed(1)},${y0}`);
      if (rim) {
        rim.setAttribute('cx', ((targetL + targetR) * 0.5).toFixed(1));
        rim.setAttribute('cy', String(y1));
        rim.setAttribute('rx', (span * 0.48).toFixed(1));
      }
    };

    const syncVisibility = (forceCalibrate = false) => {
      rafId = 0;
      const tRect = track.getBoundingClientRect();
      if (!cachedProjEl || !cachedProjEl.isConnected) {
        cachedProjEl = document.getElementById('projectsTrack') || document.getElementById('projectsSection');
      }
      const projRect = cachedProjEl ? cachedProjEl.getBoundingClientRect() : null;
      const coveredByProjects = projRect ? projRect.top <= vh * 0.94 : false;

      // Active ONLY once #departmentsSection has fully locked at top: 0 AND before #projTrack enters!
      const isDesktop = vw > 768;
      const activeRange =
        isDesktop &&
        tRect.top <= vh * 0.08 &&
        tRect.bottom >= vh * 0.85 &&
        !coveredByProjects;

      const visChanged = activeRange !== armVisibleRef.current;
      if (visChanged) {
        armVisibleRef.current = activeRange;
        setArmVisible(activeRange);
      }
      if (activeRange) {
        startSequence();
      } else if (isDesktop) {
        resetSequence();
      }

      // Calibrate volumetric beam on resize/first-show/final 8% sticky approach — skip while pinned!
      const approachingSticky = activeRange && tRect.top > -2 && tRect.top <= vh * 0.08;
      if (forceCalibrate || visChanged || approachingSticky) {
        calibrateBeam();
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(() => syncVisibility(false));
    };

    const onResize = () => {
      vw = window.innerWidth;
      vh = Math.max(1, window.innerHeight);
      if (!rafId) rafId = requestAnimationFrame(() => syncVisibility(true));
    };

    syncVisibility(true);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    if (sectionRef.current) ro?.observe(sectionRef.current);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    const settleTimer = window.setTimeout(() => syncVisibility(true), 900);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.clearTimeout(settleTimer);
      projTimersRef.current.forEach(clearTimeout);
      projTimersRef.current = [];
      hasPlayedProjRef.current = false;
    };
  }, []);

  return (
    <div className="dept-track" id="deptTrack" ref={trackRef}>
      <section
        ref={sectionRef}
        className={`dept-section${armVisible ? ' is-arm-in' : ''}${armVisible && projBeat >= 2 ? ' is-beam-on' : ''}${armVisible && projBeat >= 3 ? ' is-screen-on' : ''}`}
        id="departmentsSection"
        aria-label="Departments"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocusCapture={handleMouseEnter}
        onBlurCapture={handleMouseLeave}
      >
        <div className="dept-ambient-glow" aria-hidden="true" />

        {/* Fixed-Top Photorealistic Ceiling Robotic Arm & Constant Soft Volumetric Beam */}
        {portalReady && (
          <DeptProjectorPortal
            armVisible={armVisible}
            beamOn={projBeat >= 2}
            armShellRef={armShellRef}
            beamRef={beamRef}
          />
        )}

        <div className="dept-shell">
          <header className="dept-header">
            <p className="dept-eyebrow">CORE DIVISIONS</p>
            <h2 className="dept-heading">
              <span className="heading-metal-muted">Our</span>{' '}
              <span className="heading-metal-bright">Departments</span>
              <span className="dept-heading-dot">.</span>
            </h2>
          </header>

          <div className="dept-split-grid">
            {/* Left Column: Spacer matching shared persistent keyboard on desktop (mobile renders inline drive) */}
            <div className="dept-left-col">
              <div className="dept-hardware-deck">
                <div className="dept-drive-slot" id="deptDriveSlot" aria-hidden="true">
                  <div className="dept-drive-mobile-only">
                    <DeptDiscDrive
                      dept={selectedDept}
                      onStepNext={handleStepNext}
                      onInspect={handleInspect}
                      discTriggerRef={discTriggerRef}
                    />
                  </div>
                </div>

                <DeptCassetteList
                  departments={DEPARTMENTS}
                  selectedIdx={selectedIdx}
                  onSelect={selectDivision}
                  onOpenActive={handleInspect}
                />
              </div>
            </div>

            {/* Right Column: Panoramic Ribbon Glass Exhibition Console */}
            <div className="dept-right-col">
              <DeptCollageStage
                dept={selectedDept}
                departments={DEPARTMENTS}
                selectedIdx={selectedIdx}
                onSelectDept={handleSelectManual}
                onOpenSpread={handleInspect}
              />
            </div>
          </div>
        </div>
      </section>

      {activeDept && typeof document !== 'undefined' && (
        <DeptModal
          activeDept={activeDept}
          backBtnRef={backBtnRef}
          onClose={closeDepartment}
          onPrev={handleModalPrev}
          onNext={handleModalNext}
          onNextOnly={handleModalNextOnly}
          onGoToTeam={handleGoToTeam}
        />
      )}
    </div>
  );
}

export default memo(DepartmentsSection);
