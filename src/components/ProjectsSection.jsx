import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PROJECTS, normalizeProject } from '../constants/projects';
import { PROJECTS_STORAGE_KEY, STORE_EVENT, loadCustomProjects } from '../utils/clubStore';

export default function ProjectsSection() {
  const [customProjects, setCustomProjects] = useState([]);
  const [activeIndex, setActiveIndex] = useState(null);
  const [previewIndex, setPreviewIndex] = useState(null);
  const [showLiveIframe, setShowLiveIframe] = useState(false);
  const [modalMediaMode, setModalMediaMode] = useState('live');
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [isBotsIn, setIsBotsIn] = useState(false);

  const trackRef = useRef(null);
  const closeBtnRef = useRef(null);
  const openerRef = useRef(null);

  // Slide robotic arms down ONLY once #projectsSection actually covers the viewport,
  // and retract cleanly upward immediately when scrolling back above it!
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    const updateBots = () => {
      const vh = Math.max(1, window.innerHeight);
      const r = track.getBoundingClientRect();
      const entered = r.top <= 4 && r.bottom >= vh * 0.65;
      setIsBotsIn((prev) => (prev === entered ? prev : entered));
    };

    updateBots();
    window.addEventListener('scroll', updateBots, { passive: true });
    window.addEventListener('resize', updateBots, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateBots);
      window.removeEventListener('resize', updateBots);
    };
  }, []);

  // Reset iframe fade state when switching projects or media mode
  useEffect(() => {
    setIframeLoaded(false);
  }, [activeIndex, modalMediaMode]);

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

  // Always return to clean Image preview whenever switching project folders
  useEffect(() => {
    setShowLiveIframe(false);
  }, [safePreviewIdx]);

  const openProject = (idx, triggerEl) => {
    openerRef.current = triggerEl || document.activeElement;
    setPreviewIndex(idx);
    const proj = allProjects[idx];
    setModalMediaMode(proj?.url && proj.allowIframe !== false ? 'live' : 'image');
    setActiveIndex(idx);
  };

  // Sync modal media mode whenever switching between projects via tabs/arrows/Next Project
  useEffect(() => {
    if (activeIndex === null) return;
    const proj = allProjects[activeIndex];
    setModalMediaMode(proj?.url && proj.allowIframe !== false ? 'live' : 'image');
  }, [activeIndex, allProjects]);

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
    <div className="proj-track" id="projectsTrack" ref={trackRef}>
      <section
        className={`proj-section${isBotsIn ? ' is-bots-in' : ''}`}
        id="projectsSection"
        aria-label="Club Projects Archive"
      >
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

                      <h2 className="proj-cover-title"><span className="heading-metal-muted">PRO</span><span className="heading-metal-bright">JECTS</span></h2>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="proj-col-divider" aria-hidden="true" />

            {/* Right Column: Clean Image Card (Click for Live Iframe) + Twin Laser Calibration Bots */}
            {previewProject && (
              <div className="proj-right-col">
                <div className="proj-calib-stage">
                  {/* Twin Surgical Precision Robotic Arms sliding down when Projects covers the screen */}
                  <div className="proj-calib-arm proj-calib-arm--left" aria-hidden="true">
                    <img
                      src="/assets/proj-calib-arm.webp"
                      alt=""
                      className="proj-calib-arm-img"
                      loading="eager"
                      decoding="async"
                    />
                    <svg className="proj-calib-laser" viewBox="0 0 46.54 100" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="projLaserL" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#d8faff" stopOpacity="1" />
                          <stop offset="50%" stopColor="#5eead4" stopOpacity="0.88" />
                          <stop offset="100%" stopColor="#e0f9ff" stopOpacity="1" />
                        </linearGradient>
                        <radialGradient id="projEdgeFlareL" cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                          <stop offset="32%" stopColor="#a5f3fc" stopOpacity="0.85" />
                          <stop offset="68%" stopColor="#38bdf8" stopOpacity="0.32" />
                          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                        </radialGradient>
                      </defs>
                      <line x1="0" y1="0" x2="46.54" y2="100" stroke="#38bdf8" strokeWidth="14" strokeOpacity="0.22" strokeLinecap="round" className="proj-laser-beam" />
                      <line x1="0" y1="0" x2="46.54" y2="100" stroke="#67e8f9" strokeWidth="6.5" strokeOpacity="0.55" strokeLinecap="round" className="proj-laser-beam" />
                      <line x1="0" y1="0" x2="46.54" y2="100" stroke="url(#projLaserL)" strokeWidth="2.8" strokeLinecap="round" />
                      <line x1="0" y1="0" x2="46.54" y2="100" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
                      <ellipse cx="46.54" cy="100" rx="34" ry="8" fill="url(#projEdgeFlareL)" className="proj-laser-dot" />
                      <circle cx="46.54" cy="100" r="3.4" fill="#ffffff" />
                    </svg>
                  </div>

                  <div className="proj-calib-arm proj-calib-arm--right" aria-hidden="true">
                    <img
                      src="/assets/proj-calib-arm.webp"
                      alt=""
                      className="proj-calib-arm-img"
                      loading="eager"
                      decoding="async"
                    />
                    <svg className="proj-calib-laser" viewBox="0 0 46.54 100" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="projLaserR" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#d8faff" stopOpacity="1" />
                          <stop offset="50%" stopColor="#5eead4" stopOpacity="0.88" />
                          <stop offset="100%" stopColor="#e0f9ff" stopOpacity="1" />
                        </linearGradient>
                        <radialGradient id="projEdgeFlareR" cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                          <stop offset="32%" stopColor="#a5f3fc" stopOpacity="0.85" />
                          <stop offset="68%" stopColor="#38bdf8" stopOpacity="0.32" />
                          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                        </radialGradient>
                      </defs>
                      <line x1="0" y1="0" x2="46.54" y2="100" stroke="#38bdf8" strokeWidth="14" strokeOpacity="0.22" strokeLinecap="round" className="proj-laser-beam" />
                      <line x1="0" y1="0" x2="46.54" y2="100" stroke="#67e8f9" strokeWidth="6.5" strokeOpacity="0.55" strokeLinecap="round" className="proj-laser-beam" />
                      <line x1="0" y1="0" x2="46.54" y2="100" stroke="url(#projLaserR)" strokeWidth="2.8" strokeLinecap="round" />
                      <line x1="0" y1="0" x2="46.54" y2="100" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
                      <ellipse cx="46.54" cy="100" rx="34" ry="8" fill="url(#projEdgeFlareR)" className="proj-laser-dot" />
                      <circle cx="46.54" cy="100" r="3.4" fill="#ffffff" />
                    </svg>
                  </div>

                  <div className="proj-preview-card">
                    <div className="proj-preview-stage" key={previewProject.id}>
                      <div className="proj-preview-media-btn">
                        <figure className={`proj-preview-frame${showLiveIframe && previewProject.allowIframe ? ' is-live' : ''}`}>
                          {showLiveIframe && previewProject.url && previewProject.allowIframe ? (
                            <>
                              <iframe
                                src={previewProject.url}
                                title={`${previewProject.title} live preview`}
                                className="proj-preview-iframe"
                                loading="eager"
                                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                              />
                              <div className="proj-live-controls">
                                <button
                                  type="button"
                                  className="proj-live-pill"
                                  onClick={() => setShowLiveIframe(false)}
                                >
                                  ← Image
                                </button>
                                <a
                                  href={previewProject.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="proj-live-pill proj-live-pill--accent"
                                >
                                  Open ↗
                                </a>
                              </div>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="proj-preview-img-trigger"
                                aria-label={
                                  previewProject.url && previewProject.allowIframe
                                    ? `Launch live preview of ${previewProject.title}`
                                    : `Open ${previewProject.title} details`
                                }
                                onClick={(e) => {
                                  if (previewProject.url && previewProject.allowIframe) {
                                    setShowLiveIframe(true);
                                  } else {
                                    openProject(safePreviewIdx, e.currentTarget);
                                  }
                                }}
                              >
                                <img
                                  src={previewProject.image}
                                  alt={previewProject.title}
                                  className="proj-preview-img"
                                  loading="eager"
                                  decoding="async"
                                />
                              </button>

                              <div className="proj-preview-card-overlay">
                                <h3 className="proj-preview-title">{previewProject.title}</h3>
                                <button
                                  type="button"
                                  className="proj-preview-cta"
                                  aria-label={`About ${previewProject.title}`}
                                  onClick={(e) => openProject(safePreviewIdx, e.currentTarget)}
                                >
                                  <span className="proj-cta-text">About Project</span>
                                  <svg className="proj-cta-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M5 12h14M13 6l6 6-6 6" />
                                  </svg>
                                </button>
                              </div>
                            </>
                          )}
                        </figure>
                      </div>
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
                  <div className="proj-holo-top">
                    <figure className="proj-media-frame">
                      <img
                        src={activeProject.image}
                        alt={activeProject.title}
                        className="proj-media-img"
                        loading="eager"
                        decoding="async"
                      />
                      {modalMediaMode === 'live' && activeProject.url && activeProject.allowIframe && (
                        <iframe
                          src={activeProject.url}
                          title={`${activeProject.title} live preview`}
                          className={`proj-modal-iframe${iframeLoaded ? ' is-loaded' : ''}`}
                          loading="eager"
                          onLoad={() => setIframeLoaded(true)}
                          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                        />
                      )}
                      {activeProject.url && activeProject.allowIframe && (
                        <div className="proj-modal-media-switch" role="group" aria-label="Preview mode">
                          <button
                            type="button"
                            className={`proj-media-switch-btn${modalMediaMode === 'live' ? ' is-active' : ''}`}
                            onClick={() => setModalMediaMode('live')}
                          >
                            Live
                          </button>
                          <button
                            type="button"
                            className={`proj-media-switch-btn${modalMediaMode === 'image' ? ' is-active' : ''}`}
                            onClick={() => setModalMediaMode('image')}
                          >
                            Image
                          </button>
                        </div>
                      )}
                    </figure>

                    <div className="proj-holo-copy">
                      <span className="proj-holo-eyebrow">{activeProject.builders}</span>
                      <h2 className="proj-center-heading" id="projModalTitle">{activeProject.title}</h2>
                      <p className="proj-modal-tagline">{activeProject.tagline}</p>
                      <p className="proj-modal-para">{activeProject.summary}</p>
                      {activeProject.url && (
                        <a
                          href={activeProject.url}
                          target={activeProject.url.startsWith('http') ? '_blank' : undefined}
                          rel={activeProject.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                          className="proj-holo-cta"
                          onClick={() => {
                            if (!activeProject.url.startsWith('http')) closeProject();
                          }}
                        >
                          Open Project ↗
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Clean 3-Card Frosted Bottom Row echoing Reference Aesthetic */}
                  <div className="proj-holo-cards">
                    <div className="proj-holo-tile">
                      <span className="proj-holo-tile-label">Stack</span>
                      <span className="proj-holo-tile-value">{activeProject.stack.slice(0, 3).join(' · ')}</span>
                    </div>
                    <div className="proj-holo-tile">
                      <span className="proj-holo-tile-label">Edition</span>
                      <span className="proj-holo-tile-value">{activeProject.year} · {activeProject.peekTag}</span>
                    </div>
                    <div className="proj-holo-tile">
                      <span className="proj-holo-tile-label">Index</span>
                      <span className="proj-holo-tile-value">
                        {String((activeIndex ?? 0) + 1).padStart(2, '0')} / {String(allProjects.length).padStart(2, '0')}
                      </span>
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
