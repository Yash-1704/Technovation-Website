import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DEPARTMENTS } from '../constants/departments';
import DeptCollageStage, { ChromeStarSvg } from './DeptCollageStage';
import DeptCassetteList from './DeptCassetteList';
import DeptDiscDrive from './DeptDiscDrive';

export default function DepartmentsSection() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [activeIndex, setActiveIndex] = useState(null);
  const [isPaused, setIsPaused] = useState(false);

  const trackRef = useRef(null);
  const backBtnRef = useRef(null);
  const openerRef = useRef(null);
  const discTriggerRef = useRef(null);
  const lastScrollStepRef = useRef(0);
  const manualLockUntilRef = useRef(0);

  const selectedDept = DEPARTMENTS[selectedIdx] || DEPARTMENTS[0];
  const activeDept = activeIndex !== null ? DEPARTMENTS[activeIndex] : null;

  const selectDivision = useCallback((idx, isManual = true) => {
    const safeIdx = ((idx % DEPARTMENTS.length) + DEPARTMENTS.length) % DEPARTMENTS.length;
    if (isManual) {
      manualLockUntilRef.current = Date.now() + 2600;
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

  // Hybrid scroll-step advance across #deptTrack's solo dwell (reaches 06 Events cleanly before #projectsTrack enters)
  useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return undefined;

    let rafId = 0;
    const syncFromScroll = () => {
      rafId = 0;
      if (Date.now() < manualLockUntilRef.current) return;
      const rect = trackEl.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      // #projectsTrack has margin-top: -100vh, so its handoff starts when scrolledPx hits (trackHeight - 2*vh)
      const soloEndPx = Math.max(vh, trackEl.offsetHeight - 2 * vh);
      if (rect.top > 0 || -rect.top > soloEndPx) return;

      const startPx = vh * 0.10;
      const endPx = Math.max(startPx + vh * 0.5, soloEndPx - vh * 0.28);
      const scrolledPx = Math.max(0, -rect.top);
      const norm = Math.max(0, Math.min(0.9999, (scrolledPx - startPx) / Math.max(1, endPx - startPx)));
      const step = Math.min(DEPARTMENTS.length - 1, Math.floor(norm * DEPARTMENTS.length));
      if (step !== lastScrollStepRef.current) {
        lastScrollStepRef.current = step;
        setSelectedIdx(step);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(syncFromScroll);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    syncFromScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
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
      if (rect.bottom < 80 || rect.top > window.innerHeight - 80) return;
      setSelectedIdx((prev) => (prev + 1) % DEPARTMENTS.length);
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

  return (
    <div className="dept-track" id="deptTrack" ref={trackRef}>
      <section
        className="dept-section"
        id="departmentsSection"
        aria-label="Departments"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
      >
        <div className="dept-ambient-glow" aria-hidden="true" />

        <div className="dept-shell">
          <div className="dept-split-grid">
            {/* Left Column: Header + Laptop Optical Disc Bay + 6 Cassette Cartridges */}
            <div className="dept-left-col">
              <header className="dept-header">
                <p className="dept-eyebrow">CORE DIVISIONS</p>
                <h2 className="dept-heading">
                  Our Departments<span className="dept-heading-dot">.</span>
                </h2>
              </header>

              <div className="dept-hardware-deck">
                <DeptDiscDrive
                  dept={selectedDept}
                  onStepNext={() => selectDivision(selectedIdx + 1, true)}
                  onInspect={() => openDepartment(selectedIdx, discTriggerRef.current)}
                  discTriggerRef={discTriggerRef}
                />

                <DeptCassetteList
                  departments={DEPARTMENTS}
                  selectedIdx={selectedIdx}
                  onSelect={selectDivision}
                  onOpenActive={() => openDepartment(selectedIdx, discTriggerRef.current)}
                />
              </div>
            </div>

            {/* Right Column: Layered Tactile Collage Board */}
            <div className="dept-right-col">
              <DeptCollageStage
                dept={selectedDept}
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
              className="dept-pop-canvas"
              key={activeDept.id}
              style={{ '--dept-accent': activeDept.accent }}
            >
              <p className="dept-pop-sidestamp" aria-hidden="true">{activeDept.sideStamp}</p>

              <div className="dept-pop-stage dept-pop-stage--with-visual">
                <div className="dept-pop-visual" aria-hidden="true">
                  <div className="dept-pop-polaroid" style={{ '--polaroid-tilt': activeDept.polaroidTilt }}>
                    <span className="dept-tape dept-tape--top" />
                    <div className="dept-pop-photo-frame">
                      <img
                        src={activeDept.image}
                        alt={activeDept.imageAlt}
                        width="540"
                        height="960"
                        className="dept-pop-photo-img"
                      />
                    </div>
                    <div className="dept-pop-photo-cap">
                      <span>{activeDept.num}</span>
                      <span>{activeDept.polaroidCaption}</span>
                    </div>
                  </div>
                  <div className="dept-pop-prop-mini">
                    {activeDept.prop.kind === 'chrome-star' ? (
                      <ChromeStarSvg className="dept-pop-prop-star" />
                    ) : (
                      <img src={activeDept.prop.src} alt="" className="dept-pop-prop-img" />
                    )}
                  </div>
                </div>

                <div className="dept-pop-grid">
                  {activeDept.comicPanels.map((panel, idx) => (
                    <section
                      key={panel.tag}
                      className={`dept-pop-frame dept-pop-frame--${idx + 1}`}
                    >
                      <div className="dept-pop-inner">
                        <span className="dept-pop-tag">{panel.tag}</span>
                        <h3 className="dept-pop-panel-title">{panel.title}</h3>
                        <p className="dept-pop-panel-body">{panel.body}</p>
                      </div>
                    </section>
                  ))}

                  <div className="dept-pop-center-title">
                    <h2 className="dept-page-title" id="deptPageTitle">{activeDept.name}</h2>
                  </div>
                </div>
              </div>

              <footer className="dept-pop-footer">
                <p className="dept-page-tagline">{activeDept.tagline}</p>
                <div className="dept-pop-actions-row">
                  <p className="dept-page-meta">{activeDept.focusLine}</p>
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
