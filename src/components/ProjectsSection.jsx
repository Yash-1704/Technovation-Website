import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PROJECTS, normalizeProject } from '../constants/projects';
import { PROJECTS_STORAGE_KEY, STORE_EVENT, loadCustomProjects } from '../utils/clubStore';

export default function ProjectsSection() {
  const [customProjects, setCustomProjects] = useState([]);
  const [activeIndex, setActiveIndex] = useState(null);
  const [previewIndex, setPreviewIndex] = useState(null);

  const closeBtnRef = useRef(null);
  const openerRef = useRef(null);

  useEffect(() => {
    const sync = () => setCustomProjects(loadCustomProjects());
    sync();
    const onStorage = (e) => {
      if (e.key === PROJECTS_STORAGE_KEY) sync();
    };
    const onStore = (e) => {
      if (!e.detail?.scope || e.detail.scope === 'projects') sync();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(STORE_EVENT, onStore);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(STORE_EVENT, onStore);
    };
  }, []);

  const allProjects = useMemo(
    () => [...PROJECTS, ...customProjects].map((p, idx) => normalizeProject(p, idx)),
    [customProjects]
  );

  // Dynamic back-to-front visual stack order: last index in back -> first in front
  const stackedOrder = useMemo(
    () => allProjects.map((_, idx) => idx).reverse(),
    [allProjects]
  );

  const defaultPreviewIdx = stackedOrder.length ? stackedOrder[0] : 0;
  const safePreviewIdx =
    previewIndex !== null && allProjects[previewIndex] ? previewIndex : defaultPreviewIdx;
  const previewProject = allProjects[safePreviewIdx] || null;
  const activeProject = activeIndex !== null ? allProjects[activeIndex] || null : null;

  const openProject = (idx, triggerEl) => {
    openerRef.current = triggerEl || document.activeElement;
    setPreviewIndex(idx);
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
        setActiveIndex((prev) => {
          const next = prev === null ? 0 : (prev + 1) % allProjects.length;
          setPreviewIndex(next);
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => {
          const next = prev === null ? 0 : (prev - 1 + allProjects.length) % allProjects.length;
          setPreviewIndex(next);
          return next;
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, allProjects.length]);

  return (
    <div className="proj-track" id="projectsTrack">
      <section className="proj-section" id="projectsSection" aria-label="Club Projects Archive">
        <div
          className="proj-cabinet"
          style={{ '--proj-count': allProjects.length }}
        >
          <div className="proj-split-board">
            {/* Left Column: Interactive Stacked Manila Folder Drawer + PROJECTS Cover */}
            <div className="proj-left-col">
              <div className="proj-stack" role="list">
                {stackedOrder.map((projIdx, stackPos) => {
                  const proj = allProjects[projIdx];
                  const isPreviewed = projIdx === safePreviewIdx;
                  return (
                    <div
                      key={proj.id}
                      role="listitem"
                      className={`proj-folder is-interactive${isPreviewed ? ' is-previewed' : ''}`}
                      style={{
                        '--folder-color': proj.color,
                        '--folder-rim': proj.rimColor,
                        '--peek-accent': proj.peekAccent,
                        zIndex: stackPos + 1,
                      }}
                      onPointerEnter={() => setPreviewIndex(projIdx)}
                      onPointerMove={() => {
                        if (safePreviewIdx !== projIdx) setPreviewIndex(projIdx);
                      }}
                      onFocus={() => setPreviewIndex(projIdx)}
                    >
                      <div className="proj-folder-lift">
                        <div className={`proj-tab-row proj-tab-row--${proj.tabSide}`}>
                          <button
                            type="button"
                            className="proj-tab"
                            aria-label={`Open project folder ${proj.title}`}
                            onClick={(e) => openProject(projIdx, e.currentTarget)}
                          >
                            {proj.peekTag || proj.year}
                          </button>
                        </div>

                        <div
                          className="proj-body"
                          onClick={(e) => openProject(projIdx, e.currentTarget)}
                        >
                          <div className="proj-file-face">
                            <span className="proj-file-num">0{projIdx + 1}</span>
                            <h3 className="proj-file-name">{proj.title}</h3>
                            <span className="proj-file-arrow" aria-hidden="true">
                              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M5 15L15 5M8 5h7v7" />
                              </svg>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Front Cover Folder ("2026" Tab + Pen + Binder Clip + "PROJECTS") */}
                <div
                  className="proj-folder proj-folder--cover"
                  style={{ zIndex: allProjects.length + 1 }}
                >
                  <div className="proj-folder-lift">
                    <div className="proj-tab-row proj-tab-row--right">
                      <button
                        type="button"
                        className="proj-tab"
                        aria-label="Open spotlight project folder"
                        onClick={(e) => openProject(safePreviewIdx, e.currentTarget)}
                      >
                        2026
                      </button>
                    </div>

                    <div className="proj-cover-body">
                      <svg className="proj-pen-peek" viewBox="0 0 120 70" fill="none" aria-hidden="true">
                        <g transform="rotate(-14 60 35)">
                          <polygon points="10,40 30,33 32,45" fill="#aeb5bf" stroke="#1b1815" strokeWidth="1.8" />
                          <rect x="30" y="31" width="78" height="14" rx="3" fill="#1e1c1a" stroke="#1b1815" strokeWidth="1.8" />
                          <rect x="52" y="31" width="6" height="14" fill="#aeb5bf" />
                          <line x1="36" y1="35" x2="96" y2="35" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
                        </g>
                      </svg>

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
            </div>

            <div className="proj-col-divider" aria-hidden="true" />

            {/* Right Column: Live Project Iframe Preview Card with Name & About Project Inside */}
            {previewProject && (
              <div className="proj-right-col">
                <div className="proj-preview-card">
                  <div className="proj-preview-stage" key={previewProject.id}>
                    <div className="proj-preview-media-btn">
                      <figure className="proj-preview-frame">
                        {previewProject.url ? (
                          <iframe
                            src={previewProject.url}
                            title={`${previewProject.title} live preview`}
                            className="proj-preview-iframe"
                            loading="lazy"
                            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                          />
                        ) : (
                          <img
                            src={previewProject.image}
                            alt={previewProject.title}
                            className="proj-preview-img"
                            loading="lazy"
                            decoding="async"
                          />
                        )}
                        <div className="proj-preview-card-overlay">
                          <h3 className="proj-preview-title">{previewProject.title}</h3>
                          <button
                            type="button"
                            className="proj-preview-cta"
                            aria-label={`About ${previewProject.title}`}
                            onClick={(e) => openProject(safePreviewIdx, e.currentTarget)}
                          >
                            <span className="proj-cta-text">About Project</span>
                            <svg className="proj-cta-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M5 12h14M13 6l6 6-6 6" />
                            </svg>
                          </button>
                        </div>
                      </figure>
                    </div>
                  </div>
                </div>
              </div>
            )}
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
                ← Back to Folders
              </button>

              <div className="proj-modal-tabs" role="tablist" aria-label="Project folders">
                {allProjects.map((proj, idx) => (
                  <button
                    key={proj.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIndex}
                    className={`proj-modal-tab${idx === activeIndex ? ' is-active' : ''}`}
                    style={{ '--tab-col': proj.color }}
                    onClick={() => {
                      setPreviewIndex(idx);
                      setActiveIndex(idx);
                    }}
                  >
                    {proj.shortTitle}
                  </button>
                ))}
              </div>

              <div className="proj-modal-actions">
                <button
                  type="button"
                  className="tv-pill tv-pill--peach"
                  onClick={() => {
                    const next = ((activeIndex ?? 0) + 1) % allProjects.length;
                    setPreviewIndex(next);
                    setActiveIndex(next);
                  }}
                >
                  Next Project →
                </button>
              </div>
            </header>

            <div className="proj-modal-folder-shell">
              <div className="proj-modal-board">
                <article className="proj-modal-sheet" key={activeProject.id}>
                  <div className="proj-dossier-grid">
                    <div className="proj-left-showcase">
                      <figure className="proj-media-frame">
                        <img
                          src={activeProject.image}
                          alt={activeProject.title}
                          className="proj-media-img"
                          loading="lazy"
                          decoding="async"
                        />
                      </figure>

                      <div className="proj-left-stack-bar" aria-label="Built with">
                        <span className="proj-meta-label">Built With</span>
                        <div className="proj-stack-list">
                          {activeProject.stack.map((tech) => (
                            <span key={tech} className="proj-stack-pill">{tech}</span>
                          ))}
                        </div>
                      </div>

                      <div className="proj-left-meta-grid">
                        <div className="proj-meta-tile">
                          <span className="proj-meta-label">Edition</span>
                          <span className="proj-meta-value">
                            {activeProject.year} · {activeProject.peekTag}
                          </span>
                        </div>
                        <div className="proj-meta-tile">
                          <span className="proj-meta-label">Index</span>
                          <span className="proj-meta-value">
                            Project {String((activeIndex ?? 0) + 1).padStart(2, '0')} / {String(allProjects.length).padStart(2, '0')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="proj-modal-copy">
                      <div className="proj-modal-meta-row">
                        <span className="proj-builders">{activeProject.builders}</span>
                      </div>
                      <h2 className="proj-center-heading" id="projModalTitle">{activeProject.title}</h2>
                      <p className="proj-modal-tagline">{activeProject.tagline}</p>
                      <p className="proj-modal-para">{activeProject.summary}</p>
                      <p className="proj-modal-para">{activeProject.impact}</p>

                      {activeProject.url && (
                        <div className="proj-modal-footer">
                          <a
                            href={activeProject.url}
                            target={activeProject.url.startsWith('http') ? '_blank' : undefined}
                            rel={activeProject.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                            className="tv-pill tv-pill--peach proj-open-link"
                            onClick={() => {
                              if (!activeProject.url.startsWith('http')) closeProject();
                            }}
                          >
                            Open Project ↗
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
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
