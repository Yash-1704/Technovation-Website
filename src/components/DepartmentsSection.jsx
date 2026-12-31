import { useCallback, useEffect, useRef, useState } from 'react';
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

export default function DepartmentsSection() {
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
  const lastScrollStepRef = useRef(0);
  const manualLockUntilRef = useRef(0);
  const projTimersRef = useRef([]);
  const hasPlayedProjRef = useRef(false);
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
    }
    setSelectedIdx(safeIdx);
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

  // Broadcast active department to the shared About->Departments optical bay keyboard
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('technovation:dept-active', { detail: { dept: selectedDept, idx: selectedIdx } }));
  }, [selectedDept, selectedIdx]);

  useEffect(() => {
    const onNext = () => selectDivision(selectedIdx + 1, true);
    const onPrev = () => selectDivision(selectedIdx - 1, true);
    const onHome = () => selectDivision(0, true);
    const onEnd = () => selectDivision(DEPARTMENTS.length - 1, true);
    const onSelect = (e) => {
      if (e.detail && typeof e.detail.idx === 'number') {
        selectDivision(e.detail.idx, true);
      }
    };
    const onInspect = () => openDepartment(selectedIdx, discTriggerRef.current);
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
  }, [selectedIdx, selectDivision, openDepartment]);

  // Hybrid scroll-step advance across #deptTrack's solo dwell (reaches 06 Events cleanly before #projectsTrack enters)
  useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return undefined;

    let rafId = 0;
    const syncFromScroll = () => {
      rafId = 0;
      const rect = trackEl.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      // Always reset back to 01 Technical when scrolled back above Our Departments
      if (rect.top > vh * 0.20) {
        if (lastScrollStepRef.current !== 0) {
          lastScrollStepRef.current = 0;
          setSelectedIdx(0);
        }
        return;
      }
      if (Date.now() < manualLockUntilRef.current) return;
      // #projectsTrack has margin-top: -100vh, so its handoff starts when scrolledPx hits (trackHeight - 2*vh)
      const soloEndPx = Math.max(vh, trackEl.offsetHeight - 2 * vh);
      if (rect.top > 0 || -rect.top > soloEndPx) return;

      // Brief initial dwell so 01 Technical tray opens, inserts & plays before stepping 02..06
      const startPx = vh * 0.42;
      const endPx = Math.max(startPx + vh * 0.6, soloEndPx - vh * 0.24);
      const scrolledPx = Math.max(0, -rect.top);
      const norm = Math.max(0, Math.min(0.9999, (scrolledPx - startPx) / Math.max(1, endPx - startPx)));
      const step = scrolledPx < startPx ? 0 : Math.min(DEPARTMENTS.length - 1, Math.floor(norm * DEPARTMENTS.length));
      if (step !== lastScrollStepRef.current) {
        lastScrollStepRef.current = step;
        setSelectedIdx(step);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(syncFromScroll);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    const handleResetDept = () => {
      lastScrollStepRef.current = 0;
      manualLockUntilRef.current = Date.now() + 2600;
      setSelectedIdx(0);
    };
    window.addEventListener('technovation:reset-dept', handleResetDept);
    syncFromScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('technovation:reset-dept', handleResetDept);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // Gentle auto-cycle while idle inside section (pauses on hover/focus/modal/reduced motion)
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || isPaused || activeIndex !== null) return undefined;

    const timer = window.setInterval(() => {
      if (Date.now() < manualLockUntilRef.current) return;
      const trackEl = trackRef.current;
      if (!trackEl) return;
      const rect = trackEl.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      // Only auto-advance once settled inside Our Departments with tray open & Technical playing
      const waitDesktop = window.innerWidth > 768 ? vh * 0.14 : 0;
      if (-rect.top < waitDesktop || rect.top > 40 || rect.bottom < vh * 0.8) return;
      setSelectedIdx((prev) => {
        const next = (prev + 1) % DEPARTMENTS.length;
        lastScrollStepRef.current = next;
        return next;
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

  const handleGoToTeam = (e) => {
    e.preventDefault();
    setActiveIndex(null);
    const teamEl = document.getElementById('teamSection');
    if (teamEl) {
      requestAnimationFrame(() => {
        teamEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.replaceState(null, '', '#teamSection');
      });
    }
  };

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

    const syncBeamAndVisibility = () => {
      const vh = Math.max(1, window.innerHeight);
      const tRect = track.getBoundingClientRect();
      const projEl = document.getElementById('projTrack') || document.getElementById('projectsSection');
      const projRect = projEl ? projEl.getBoundingClientRect() : null;
      const coveredByProjects = projRect ? projRect.top <= vh * 0.94 : false;

      // Active ONLY once #departmentsSection has fully locked at top: 0 AND before #projTrack enters!
      const isDesktop = window.innerWidth > 768;
      const activeRange =
        isDesktop &&
        tRect.top <= vh * 0.08 &&
        tRect.bottom >= vh * 0.85 &&
        !coveredByProjects;

      setArmVisible(activeRange);
      if (activeRange) {
        startSequence();
      } else if (isDesktop) {
        resetSequence();
      }

      // Compute 100% CONSTANT volumetric beam from exact lens pupil -> STATIONARY center display slot!
      // NEVER reads the rotating `.dept-wall-panel.is-active` rect so the beam NEVER drifts or skews!
      const beam = beamRef.current;
      const arm = armShellRef.current;
      if (beam && arm) {
        const vw = window.innerWidth;
        const ceilingW = Math.min(vw - 752, 700);
        const armW = arm.offsetWidth || Math.min(382, Math.max(300, vw * 0.265));
        const armH = arm.offsetHeight || armW * 0.5035;
        const lensX = ceilingW - armW * (1 - 0.0648);
        const lensY = arm.offsetTop + armH * 0.839;

        const board = sectionRef.current?.querySelector('.dept-wall-board');
        const bRect = board ? board.getBoundingClientRect() : null;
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

        const outer = beam.querySelector('[data-beam="outer"]');
        const mid = beam.querySelector('[data-beam="mid"]');
        const core = beam.querySelector('[data-beam="core"]');
        const rim = beam.querySelector('[data-beam="rim"]');
        if (outer) outer.setAttribute('points', `${(lensX - 11).toFixed(1)},${y0} ${targetL},${y1} ${targetR},${y1} ${(lensX + 11).toFixed(1)},${y0}`);
        if (mid) mid.setAttribute('points', `${(lensX - 8).toFixed(1)},${y0} ${midL},${y1} ${midR},${y1} ${(lensX + 8).toFixed(1)},${y0}`);
        if (core) core.setAttribute('points', `${(lensX - 4).toFixed(1)},${y0} ${coreL},${y1 - 2} ${coreR},${y1 - 2} ${(lensX + 4).toFixed(1)},${y0}`);
        if (rim) {
          rim.setAttribute('cx', ((targetL + targetR) * 0.5).toFixed(1));
          rim.setAttribute('cy', String(y1));
          rim.setAttribute('rx', (span * 0.48).toFixed(1));
        }
      }
    };

    syncBeamAndVisibility();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncBeamAndVisibility) : null;
    if (sectionRef.current) ro?.observe(sectionRef.current);
    window.addEventListener('scroll', syncBeamAndVisibility, { passive: true });
    window.addEventListener('resize', syncBeamAndVisibility, { passive: true });
    const settleTimer = window.setTimeout(syncBeamAndVisibility, 900);

    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', syncBeamAndVisibility);
      window.removeEventListener('resize', syncBeamAndVisibility);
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
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
      >
        <div className="dept-ambient-glow" aria-hidden="true" />

        {/* Fixed-Top Photorealistic Ceiling Robotic Arm & Constant Soft Volumetric Beam */}
        {portalReady && createPortal(
          <div
            className={`dept-proj-ceiling${armVisible ? ' is-arm-in' : ''}${armVisible && projBeat >= 2 ? ' is-beam-on' : ''}`}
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
                <filter id="cbBlurWide" x="-20%" y="-40%" width="140%" height="180%">
                  <feGaussianBlur stdDeviation="10 6" />
                </filter>
                <filter id="cbBlurMid" x="-20%" y="-40%" width="140%" height="180%">
                  <feGaussianBlur stdDeviation="6 4" />
                </filter>
                <filter id="cbBlurSoft" x="-20%" y="-40%" width="140%" height="180%">
                  <feGaussianBlur stdDeviation="3.5 2.5" />
                </filter>
              </defs>
              {/* Soft diffused constant volumetric cone locked to stationary center display slot */}
              <polygon data-beam="outer" points="320,18 124,78 564,78 342,18" fill="url(#cbBeamOuter)" filter="url(#cbBlurWide)" />
              <polygon data-beam="mid" points="323,18 194,78 494,78 339,18" fill="url(#cbBeamMid)" filter="url(#cbBlurMid)" />
              <polygon data-beam="core" points="327,18 256,76 432,76 335,18" fill="url(#cbBeamCore)" filter="url(#cbBlurSoft)" />
              <ellipse data-beam="rim" cx="344" cy="78" rx="210" ry="6" fill="url(#cbRimGlow)" />
            </svg>
          </div>,
          document.body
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
                      onStepNext={() => selectDivision(selectedIdx + 1, true)}
                      onInspect={() => openDepartment(selectedIdx, discTriggerRef.current)}
                      discTriggerRef={discTriggerRef}
                    />
                  </div>
                </div>

                <DeptCassetteList
                  departments={DEPARTMENTS}
                  selectedIdx={selectedIdx}
                  onSelect={selectDivision}
                  onOpenActive={() => openDepartment(selectedIdx, discTriggerRef.current)}
                />
              </div>
            </div>

            {/* Right Column: Panoramic Ribbon Glass Exhibition Console */}
            <div className="dept-right-col">
              <DeptCollageStage
                dept={selectedDept}
                departments={DEPARTMENTS}
                selectedIdx={selectedIdx}
                onSelectDept={(idx) => selectDivision(idx, true)}
                onOpenSpread={() => openDepartment(selectedIdx, discTriggerRef.current)}
              />
            </div>
          </div>
        </div>
      </section>

      {activeDept && typeof document !== 'undefined' && createPortal(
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
                  onClick={closeDepartment}
                >
                  <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M19 12H5M11 18l-6-6 6-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="tv-pill tv-pill--peach"
                  onClick={closeDepartment}
                >
                  Departments
                </button>
              </div>

              <div className="dept-page-nav">
                <button
                  type="button"
                  className="tv-pill tv-pill--peach tv-pill--icon"
                  aria-label="Previous department"
                  onClick={() => stepDepartment(-1)}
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
                  onClick={() => stepDepartment(1)}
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
              style={{ '--dept-accent': activeDept.accent }}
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
                    <div className="dept-cf-polaroid" style={{ '--polaroid-tilt': activeDept.polaroidTilt }}>
                      <span className="dept-cf-tape dept-cf-tape--tl" aria-hidden="true" />
                      <span className="dept-cf-tape dept-cf-tape--br" aria-hidden="true" />
                      <div className="dept-cf-photo-frame">
                        <img
                          src={activeDept.image}
                          alt={activeDept.imageAlt}
                          width="540"
                          height="960"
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
                        <img src={activeDept.prop.src} alt="" className="dept-pop-prop-img" />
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
                        {activeDept.focusLine
                          .split('·')
                          .map((item) => item.trim())
                          .filter(Boolean)
                          .map((item) => (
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
                    <a href="#teamSection" className="tv-pill tv-pill--dark" onClick={handleGoToTeam}>
                      Meet the Team
                    </a>
                    <button
                      type="button"
                      className="tv-pill tv-pill--peach"
                      onClick={() => setActiveIndex((prev) => (prev + 1) % DEPARTMENTS.length)}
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
      )}
    </div>
  );
}
