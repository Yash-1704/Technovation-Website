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
    const onInspect = () => openDepartment(selectedIdx, discTriggerRef.current);
    window.addEventListener('technovation:dept-next', onNext);
    window.addEventListener('technovation:dept-prev', onPrev);
    window.addEventListener('technovation:dept-home', onHome);
    window.addEventListener('technovation:dept-end', onEnd);
    window.addEventListener('technovation:dept-inspect', onInspect);
    return () => {
      window.removeEventListener('technovation:dept-next', onNext);
      window.removeEventListener('technovation:dept-prev', onPrev);
      window.removeEventListener('technovation:dept-home', onHome);
      window.removeEventListener('technovation:dept-end', onEnd);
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
          <header className="dept-header">
            <p className="dept-eyebrow">Departments</p>
            <h2 className="dept-heading">
              Our Departments<span className="dept-heading-dot">.</span>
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
          className="dept-page dept-dm-overlay"
          id="deptPage"
          role="dialog"
          aria-modal="true"
          aria-labelledby="deptPageTitle"
          data-lenis-prevent
        >
          <div className="dept-dm-wrap">
            <header className="dept-dm-topbar">
              <button
                ref={backBtnRef}
                type="button"
                className="tv-pill tv-pill--dark"
                onClick={closeDepartment}
              >
                ← Departments
              </button>

              <div className="dept-dm-tabs" role="tablist" aria-label="Switch department">
                {DEPARTMENTS.map((dept, idx) => (
                  <button
                    key={dept.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIndex}
                    className={`dept-dm-tab${idx === activeIndex ? ' is-active' : ''}`}
                    onClick={() => {
                      setSelectedIdx(idx);
                      setActiveIndex(idx);
                    }}
                  >
                    {dept.name.replace(/\.$/, '')}
                  </button>
                ))}
              </div>

              <div className="dept-dm-step-group">
                <button
                  type="button"
                  className="tv-pill tv-pill--dark tv-pill--icon"
                  aria-label="Previous department"
                  onClick={() => stepDepartment(-1)}
                >
                  <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M19 12H5M11 18l-6-6 6-6" />
                  </svg>
                </button>
                <span className="dept-dm-index">{activeDept.index}</span>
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

            <div className="dept-dm-board">
              <article
                className="dept-dm-sheet"
                key={activeDept.id}
                style={{ '--dept-accent': activeDept.accent }}
              >
                <div className="dept-dm-grid">
                  {/* Left Column: Clean Un-Watermarked Department Photo + Focus Areas */}
                  <div className="dept-dm-left">
                    <figure className="dept-dm-photo-box">
                      <img
                        src={activeDept.image}
                        alt={activeDept.imageAlt}
                        width="540"
                        height="960"
                        className="dept-dm-photo"
                      />
                    </figure>

                    <div className="dept-dm-focus-card" aria-label="Focus areas">
                      <span className="dept-dm-meta-label">What we focus on</span>
                      <div className="dept-dm-focus-list">
                        {activeDept.focusLine
                          .split('·')
                          .map((item) => item.trim())
                          .filter(Boolean)
                          .map((item) => (
                            <span key={item} className="dept-dm-focus-chip">{item}</span>
                          ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Editorial Header, 2x2 Cards & Actions */}
                  <div className="dept-dm-right">
                    <div className="dept-dm-head">
                      <h2 className="dept-dm-title" id="deptPageTitle">
                        {activeDept.name.replace(/\.$/, '')}
                        <span className="dept-dm-title-dot">.</span>
                      </h2>
                      <p className="dept-dm-tagline">{activeDept.tagline}</p>
                    </div>

                    <div className="dept-dm-pillars">
                      {activeDept.comicPanels.map((panel) => (
                        <section key={panel.tag} className="dept-dm-pillar">
                          <h3 className="dept-dm-pillar-title">{panel.title}</h3>
                          <p className="dept-dm-pillar-body">{panel.body}</p>
                        </section>
                      ))}
                    </div>

                    <footer className="dept-dm-footer">
                      <span className="dept-dm-serial">Department {activeDept.index}</span>
                      <div className="dept-dm-actions">
                        <a href="#teamSection" className="tv-pill tv-pill--dark" onClick={handleGoToTeam}>
                          Meet the Team
                        </a>
                        <button
                          type="button"
                          className="tv-pill tv-pill--peach"
                          onClick={() => stepDepartment(1)}
                        >
                          Next Department →
                        </button>
                      </div>
                    </footer>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
