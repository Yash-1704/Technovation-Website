import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DEPARTMENTS } from '../constants/departments';

export default function DepartmentsSection() {
  const [activeIndex, setActiveIndex] = useState(null);
  const backBtnRef = useRef(null);
  const openerRef = useRef(null);

  const activeDept = activeIndex !== null ? DEPARTMENTS[activeIndex] : null;

  const openDepartment = (idx, triggerEl) => {
    openerRef.current = triggerEl || document.activeElement;
    setActiveIndex(idx);
  };

  const closeDepartment = () => {
    setActiveIndex(null);
  };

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
        setActiveIndex((prev) => (prev === null ? 0 : (prev + 1) % DEPARTMENTS.length));
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev === null ? 0 : (prev - 1 + DEPARTMENTS.length) % DEPARTMENTS.length));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex]);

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
    <div className="dept-track" id="deptTrack">
      <section
        className="dept-section"
        id="departmentsSection"
        aria-label="Departments"
      >
      <div className="dept-shell">
        <header className="dept-header">
          <h2 className="dept-heading">Departments</h2>
        </header>

        <div className="dept-pillars" role="list">
          {DEPARTMENTS.map((dept, idx) => (
            <article
              key={dept.id}
              role="listitem"
              className={`dept-item${idx % 2 === 1 ? ' is-staggered' : ''}`}
              style={{ '--dept-accent': dept.accent }}
            >
              <button
                type="button"
                className="dept-card"
                aria-label={`Open ${dept.name} department page`}
                onClick={(e) => openDepartment(idx, e.currentTarget)}
              >
                <div className="dept-art-wrap">
                  <div className="dept-art-clip">
                    <img
                      src={dept.image}
                      alt={dept.imageAlt}
                      width="540"
                      height="960"
                      loading="lazy"
                      decoding="async"
                      className="dept-art-img"
                    />
                  </div>
                  <h3 className="dept-name-box">{dept.name}</h3>
                </div>
              </button>
            </article>
          ))}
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
                    <path d="M19 12H5M11 18l-6-6 6-6"/>
                  </svg>
                </button>
                <button
                  type="button"
                  className="tv-pill tv-pill--peach"
                  onClick={closeDepartment}
                >
                  departments
                </button>
              </div>

              <div className="dept-page-nav">
                <button
                  type="button"
                  className="tv-pill tv-pill--peach tv-pill--icon"
                  aria-label="Previous department"
                  onClick={() => setActiveIndex((prev) => (prev - 1 + DEPARTMENTS.length) % DEPARTMENTS.length)}
                >
                  <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M19 12H5M11 18l-6-6 6-6"/>
                  </svg>
                </button>
                <span className="dept-page-index">{activeDept.index}</span>
                <button
                  type="button"
                  className="tv-pill tv-pill--peach tv-pill--icon"
                  aria-label="Next department"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % DEPARTMENTS.length)}
                >
                  <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6"/>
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

              <div className="dept-pop-stage">
                <svg className="dept-pop-ornament dept-pop-star-a" viewBox="0 0 32 32" aria-hidden="true">
                  <polygon points="16,2 20,11 30,12 22,19 25,29 16,23 7,29 10,19 2,12 12,11" fill="#f3c14b" stroke="#23211f" strokeWidth="2" strokeLinejoin="round"/>
                </svg>
                <svg className="dept-pop-ornament dept-pop-star-b" viewBox="0 0 32 32" aria-hidden="true">
                  <polygon points="16,2 20,11 30,12 22,19 25,29 16,23 7,29 10,19 2,12 12,11" fill="#f3c14b" stroke="#23211f" strokeWidth="2" strokeLinejoin="round"/>
                </svg>
                <svg className="dept-pop-ornament dept-pop-burst" viewBox="0 0 40 30" aria-hidden="true">
                  <path d="M4 15 L18 15 M7 6 L20 12 M7 24 L20 18" stroke="#23211f" strokeWidth="2.4" strokeLinecap="round"/>
                </svg>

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
                      meet the team
                    </a>
                    <button
                      type="button"
                      className="tv-pill tv-pill--peach"
                      onClick={() => setActiveIndex((prev) => (prev + 1) % DEPARTMENTS.length)}
                    >
                      next division
                    </button>
                  </div>
                </div>
              </footer>

              <div className="dept-pop-corner" aria-hidden="true">
                <span>{activeDept.index}</span>
                <span>DEPT</span>
              </div>
            </article>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
