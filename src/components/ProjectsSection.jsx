import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PROJECTS } from '../constants/projects';

export default function ProjectsSection() {
  const [activeIndex, setActiveIndex] = useState(null);
  const closeBtnRef = useRef(null);
  const openerRef = useRef(null);

  const activeProject = activeIndex !== null ? PROJECTS[activeIndex] : null;
  // Back-to-front visual stack order: 04 in back -> 03 -> 02 -> 01 in front
  const stackedOrder = [3, 2, 1, 0];

  const openProject = (idx, triggerEl) => {
    openerRef.current = triggerEl || document.activeElement;
    setActiveIndex(idx);
  };

  const closeProject = () => {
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
    if (closeBtnRef.current) closeBtnRef.current.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeProject();
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? 0 : (prev + 1) % PROJECTS.length));
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev === null ? 0 : (prev - 1 + PROJECTS.length) % PROJECTS.length));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex]);

  return (
    <div className="proj-track" id="projectsTrack">
      <section className="proj-section" id="projectsSection" aria-label="Club Projects Archive">
        <div className="proj-cabinet">
          <div className="proj-stack" role="list">
            {stackedOrder.map((projIdx) => {
              const proj = PROJECTS[projIdx];
              return (
                <div
                  key={proj.id}
                  role="listitem"
                  className="proj-folder is-interactive"
                  style={{ '--folder-color': proj.color, '--peek-accent': proj.peekAccent }}
                >
                  <div className={`proj-tab-row proj-tab-row--${proj.tabSide}`}>
                    <button
                      type="button"
                      className="proj-tab"
                      aria-label={`Open project folder ${proj.title}`}
                      onClick={(e) => openProject(projIdx, e.currentTarget)}
                    >
                      {proj.tabLabel}
                    </button>
                  </div>

                  <div
                    className="proj-body"
                    onClick={(e) => openProject(projIdx, e.currentTarget)}
                  >
                    <div className={`proj-peek-card proj-peek-card--${proj.peekSide}`} aria-hidden="true">
                      <span>{proj.peekTag}</span>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Front Cover Folder ("2026" Tab + Pen + Binder Clip + "PROJECTS") */}
            <div className="proj-folder proj-folder--cover">
              <div className="proj-tab-row proj-tab-row--right">
                <button
                  type="button"
                  className="proj-tab"
                  aria-label="Open flagship 2026 project folder"
                  onClick={(e) => openProject(0, e.currentTarget)}
                >
                  2026
                </button>
              </div>

              <div className="proj-cover-body">
                {/* Sleek Ink Fountain Pen peeking cleanly out above folder seam */}
                <svg className="proj-pen-peek" viewBox="0 0 120 70" fill="none" aria-hidden="true">
                  <g transform="rotate(-14 60 35)">
                    <polygon points="10,40 30,33 32,45" fill="#d9b46c" stroke="#1b1815" strokeWidth="1.8" />
                    <rect x="30" y="31" width="78" height="14" rx="3" fill="#1e1c1a" stroke="#1b1815" strokeWidth="1.8" />
                    <rect x="52" y="31" width="6" height="14" fill="#d9b46c" />
                    <line x1="36" y1="35" x2="96" y2="35" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
                  </g>
                </svg>

                {/* Metallic Black Binder Clip holding the front folder edge */}
                <svg className="proj-binder-clip" viewBox="0 0 80 76" fill="none" aria-hidden="true">
                  <path d="M27 32 C27 10, 53 10, 53 32" stroke="#2c2926" strokeWidth="3.2" fill="none" />
                  <path d="M32 32 C32 16, 48 16, 48 32" stroke="#5e5852" strokeWidth="2" fill="none" />
                  <polygon points="14,34 66,34 72,68 8,68" fill="#1e1c1a" stroke="#141210" strokeWidth="2" strokeLinejoin="round" />
                  <line x1="16" y1="40" x2="64" y2="40" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                  <rect x="12" y="64" width="56" height="6" rx="3" fill="#2c2926" />
                </svg>

                <h2 className="proj-cover-title">PROJECTS</h2>
              </div>
            </div>
          </div>
        </div>
      </section>

      {activeProject && typeof document !== 'undefined' && createPortal(
        <div
          className="proj-modal"
          id="projectFolderModal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="projModalTitle"
          data-lenis-prevent
          style={{ '--active-folder-color': activeProject.color }}
        >
          <div className="proj-modal-wrap">
            <header className="proj-modal-topbar">
              <button
                ref={closeBtnRef}
                type="button"
                className="tv-pill tv-pill--dark"
                onClick={closeProject}
              >
                ← back to folders
              </button>
              <button
                type="button"
                className="tv-pill tv-pill--peach"
                onClick={() => setActiveIndex((prev) => (prev + 1) % PROJECTS.length)}
              >
                next project →
              </button>
            </header>

            <div className="proj-modal-folder-shell">
              <div className="proj-modal-tabs" role="tablist" aria-label="Project folders">
                {PROJECTS.map((proj, idx) => (
                  <button
                    key={proj.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIndex}
                    className={`proj-modal-tab${idx === activeIndex ? ' is-active' : ''}`}
                    style={{ '--tab-col': proj.color }}
                    onClick={() => setActiveIndex(idx)}
                  >
                    {proj.num}
                  </button>
                ))}
              </div>

              <div className="proj-modal-board">
                <article className="proj-modal-sheet" key={activeProject.id}>
                  {/* Paperclip pinned top-left */}
                  <svg className="proj-paperclip" viewBox="0 0 32 70" fill="none" aria-hidden="true">
                    <path
                      d="M10 48 V18 C10 10, 22 10, 22 18 V52 C22 62, 6 62, 6 52 V22"
                      stroke="#7e766b"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  </svg>

                  {/* Showcase Collage */}
                  <div className="proj-collage">
                    <div className="proj-mini-note proj-mini-note--left">
                      <span className="proj-mini-label">{activeProject.cards.left.label}</span>
                      <span className="proj-mini-value">{activeProject.cards.left.value}</span>
                      <span className="proj-mini-sub">{activeProject.cards.left.sub}</span>
                    </div>

                    <div className="proj-center-card">
                      <span className="proj-center-badge">{activeProject.cards.center.badge}</span>
                      <h2 className="proj-center-heading" id="projModalTitle">{activeProject.cards.center.heading}</h2>
                      <p className="proj-center-sub">{activeProject.cards.center.label} · {activeProject.year}</p>
                    </div>

                    <div className="proj-mini-note proj-mini-note--right">
                      <span className="proj-mini-label">{activeProject.cards.right.label}</span>
                      <span className="proj-mini-value">{activeProject.cards.right.value}</span>
                      <span className="proj-mini-sub">{activeProject.cards.right.sub}</span>
                    </div>
                  </div>

                  {/* Description & Stack */}
                  <div className="proj-modal-copy">
                    <p className="proj-modal-tagline">{activeProject.tagline}</p>
                    <p className="proj-modal-para">{activeProject.summary}</p>
                    <p className="proj-modal-para">{activeProject.impact}</p>

                    <div className="proj-modal-footer">
                      <div className="proj-stack-list" aria-label="Built with">
                        {activeProject.stack.map((tech) => (
                          <span key={tech} className="proj-stack-pill">{tech}</span>
                        ))}
                      </div>
                      <p className="proj-builders">{activeProject.builders}</p>
                    </div>
                  </div>

                  {/* Ink Pen resting across bottom-right sheet corner */}
                  <svg className="proj-modal-pen" viewBox="0 0 140 140" fill="none" aria-hidden="true">
                    <g transform="rotate(-40 70 70)">
                      <polygon points="10,70 34,62 34,78" fill="#d9b46c" stroke="#1b1815" strokeWidth="2" />
                      <rect x="34" y="61" width="96" height="18" rx="4" fill="#1e1c1a" stroke="#1b1815" strokeWidth="2" />
                      <rect x="56" y="61" width="7" height="18" fill="#d9b46c" />
                      <line x1="42" y1="66" x2="120" y2="66" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
                    </g>
                  </svg>
                </article>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
