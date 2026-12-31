import { memo, startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PROJECTS, normalizeProject } from '../constants/projects';
import { PROJECTS_STORAGE_KEY, STORE_EVENT, loadCustomProjects } from '../utils/clubStore';

const BASE_PROJECTS = PROJECTS.map((p, idx) => normalizeProject(p, idx));
const IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups';

const FOLDER_ARROW_SVG = (
  <span className="proj-file-arrow" aria-hidden="true">
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 15L15 5M8 5h7v7" />
    </svg>
  </span>
);

const PEN_PEEK_SVG = (
  <svg className="proj-pen-peek" viewBox="0 0 120 70" fill="none" aria-hidden="true">
    <g transform="rotate(-14 60 35)">
      <polygon points="10,40 30,33 32,45" fill="#aeb5bf" stroke="#1b1815" strokeWidth="1.8" />
      <rect x="30" y="31" width="78" height="14" rx="3" fill="#1e1c1a" stroke="#1b1815" strokeWidth="1.8" />
      <rect x="52" y="31" width="6" height="14" fill="#aeb5bf" />
      <line x1="36" y1="35" x2="96" y2="35" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
    </g>
  </svg>
);

const BINDER_CLIP_SVG = (
  <svg className="proj-binder-clip" viewBox="0 0 80 76" fill="none" aria-hidden="true">
    <path d="M27 32 C27 10, 53 10, 53 32" stroke="#2c2926" strokeWidth="3.2" fill="none" />
    <path d="M32 32 C32 16, 48 16, 48 32" stroke="#5e5852" strokeWidth="2" fill="none" />
    <polygon points="14,34 66,34 72,68 8,68" fill="#1e1c1a" stroke="#141210" strokeWidth="2" strokeLinejoin="round" />
    <line x1="16" y1="40" x2="64" y2="40" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
    <rect x="12" y="64" width="56" height="6" rx="3" fill="#2c2926" />
  </svg>
);

const COVER_TITLE_JSX = (
  <h2 className="proj-cover-title">
    <span className="heading-metal-muted">PRO</span>
    <span className="heading-metal-bright">JECTS</span>
  </h2>
);

const CTA_ARROW_SVG = (
  <svg className="proj-cta-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

function areCustomProjectListsEqual(a, b) {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  if (a.length === 0) return true;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i];
    const y = b[i];
    if (
      x.id !== y.id ||
      x.title !== y.title ||
      x.url !== y.url ||
      x.imageDataUrl !== y.imageDataUrl ||
      x.tagline !== y.tagline ||
      x.summary !== y.summary ||
      x.color !== y.color
    ) {
      return false;
    }
  }
  return true;
}

const ProjectFolderItem = memo(function ProjectFolderItem({
  proj,
  projIdx,
  stackPos,
  isPreviewed,
  onPreview,
  onOpen,
}) {
  const folderStyle = useMemo(
    () => ({
      '--folder-color': proj.color,
      '--folder-rim': proj.rimColor,
      '--peek-accent': proj.peekAccent,
      zIndex: stackPos + 1,
    }),
    [proj.color, proj.rimColor, proj.peekAccent, stackPos]
  );

  const handlePreview = useCallback(() => {
    onPreview(projIdx);
  }, [onPreview, projIdx]);

  const handlePointerMove = useCallback(() => {
    if (!isPreviewed) onPreview(projIdx);
  }, [isPreviewed, onPreview, projIdx]);

  const handleOpen = useCallback(
    (e) => {
      onOpen(projIdx, e.currentTarget);
    },
    [onOpen, projIdx]
  );

  return (
    <div
      role="listitem"
      className={`proj-folder is-interactive${isPreviewed ? ' is-previewed' : ''}`}
      style={folderStyle}
      onPointerEnter={handlePreview}
      onPointerMove={handlePointerMove}
      onFocus={handlePreview}
    >
      <div className="proj-folder-lift">
        <div className={`proj-tab-row proj-tab-row--${proj.tabSide}`}>
          <button
            type="button"
            className="proj-tab"
            aria-label={`Open project folder ${proj.title}`}
            onClick={handleOpen}
          >
            {proj.peekTag || proj.year}
          </button>
        </div>

        <div className="proj-body" onClick={handleOpen}>
          <div className="proj-file-face">
            <span className="proj-file-num">0{projIdx + 1}</span>
            <h3 className="proj-file-name">{proj.title}</h3>
            {FOLDER_ARROW_SVG}
          </div>
        </div>
      </div>
    </div>
  );
});

const ProjectCoverFolder = memo(function ProjectCoverFolder({ zIndex, previewIdx, onOpen }) {
  const coverStyle = useMemo(() => ({ zIndex }), [zIndex]);

  const handleOpen = useCallback(
    (e) => {
      onOpen(previewIdx, e.currentTarget);
    },
    [onOpen, previewIdx]
  );

  return (
    <div className="proj-folder proj-folder--cover" style={coverStyle}>
      <div className="proj-folder-lift">
        <div className="proj-tab-row proj-tab-row--right">
          <button
            type="button"
            className="proj-tab"
            aria-label="Open spotlight project folder"
            onClick={handleOpen}
          >
            2026
          </button>
        </div>

        <div className="proj-cover-body">
          {PEN_PEEK_SVG}
          {BINDER_CLIP_SVG}
          {COVER_TITLE_JSX}
        </div>
      </div>
    </div>
  );
});

const ProjectPreviewCard = memo(function ProjectPreviewCard({
  project,
  previewIdx,
  showLiveIframe,
  onLaunchLive,
  onHideLive,
  onOpen,
}) {
  const canLiveIframe = Boolean(project.url && project.allowIframe);

  const handleMediaClick = useCallback(
    (e) => {
      if (canLiveIframe) {
        onLaunchLive();
      } else {
        onOpen(previewIdx, e.currentTarget);
      }
    },
    [canLiveIframe, onLaunchLive, onOpen, previewIdx]
  );

  const handleOpenAbout = useCallback(
    (e) => {
      onOpen(previewIdx, e.currentTarget);
    },
    [onOpen, previewIdx]
  );

  return (
    <div className="proj-right-col">
      <div className="proj-calib-stage">
        <div className="proj-preview-card">
          <div className="proj-preview-stage" key={project.id}>
            <div className="proj-preview-media-btn">
              <figure className={`proj-preview-frame${showLiveIframe && project.allowIframe ? ' is-live' : ''}`}>
                {showLiveIframe && canLiveIframe ? (
                  <>
                    <iframe
                      src={project.url}
                      title={`${project.title} live preview`}
                      className="proj-preview-iframe"
                      loading="eager"
                      sandbox={IFRAME_SANDBOX}
                    />
                    <div className="proj-live-controls">
                      <button
                        type="button"
                        className="proj-live-pill"
                        onClick={onHideLive}
                      >
                        ← Image
                      </button>
                      <a
                        href={project.url}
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
                        canLiveIframe
                          ? `Launch live preview of ${project.title}`
                          : `Open ${project.title} details`
                      }
                      onClick={handleMediaClick}
                    >
                      <img
                        src={project.image}
                        alt={project.title}
                        className="proj-preview-img"
                        loading="lazy"
                        decoding="async"
                      />
                    </button>

                    <div className="proj-preview-card-overlay">
                      <h3 className="proj-preview-title">{project.title}</h3>
                      <button
                        type="button"
                        className="proj-preview-cta"
                        aria-label={`About ${project.title}`}
                        onClick={handleOpenAbout}
                      >
                        <span className="proj-cta-text">About Project</span>
                        {CTA_ARROW_SVG}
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
  );
});

const ProjectFolderModal = memo(function ProjectFolderModal({
  activeProject,
  activeIndex,
  allProjects,
  modalMediaMode,
  iframeLoaded,
  closeBtnRef,
  onClose,
  onSelectIndex,
  onNext,
  onSetLiveMode,
  onSetImageMode,
  onIframeLoad,
}) {
  const modalStyle = useMemo(
    () => ({ '--active-folder-color': activeProject.color }),
    [activeProject.color]
  );

  const canLiveIframe = Boolean(activeProject.url && activeProject.allowIframe);
  const isExternalUrl = Boolean(activeProject.url && activeProject.url.startsWith('http'));
  const stackSummary = useMemo(
    () => activeProject.stack.slice(0, 3).join(' · '),
    [activeProject.stack]
  );

  const handleOpenLinkClick = useCallback(() => {
    if (!isExternalUrl) onClose();
  }, [isExternalUrl, onClose]);

  return createPortal(
    <div
      className="proj-modal"
      id="projectFolderModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="projModalTitle"
      data-lenis-prevent
      style={modalStyle}
    >
      <div className="proj-modal-wrap">
        <header className="proj-modal-topbar">
          <button
            ref={closeBtnRef}
            type="button"
            className="tv-pill tv-pill--dark"
            onClick={onClose}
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
                onClick={() => onSelectIndex(idx)}
              >
                {proj.shortTitle}
              </button>
            ))}
          </div>

          <div className="proj-modal-actions">
            <button
              type="button"
              className="tv-pill tv-pill--peach"
              onClick={onNext}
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
                  {modalMediaMode === 'live' && canLiveIframe && (
                    <iframe
                      src={activeProject.url}
                      title={`${activeProject.title} live preview`}
                      className={`proj-modal-iframe${iframeLoaded ? ' is-loaded' : ''}`}
                      loading="eager"
                      onLoad={onIframeLoad}
                      sandbox={IFRAME_SANDBOX}
                    />
                  )}
                  {canLiveIframe && (
                    <div className="proj-modal-media-switch" role="group" aria-label="Preview mode">
                      <button
                        type="button"
                        className={`proj-media-switch-btn${modalMediaMode === 'live' ? ' is-active' : ''}`}
                        onClick={onSetLiveMode}
                      >
                        Live
                      </button>
                      <button
                        type="button"
                        className={`proj-media-switch-btn${modalMediaMode === 'image' ? ' is-active' : ''}`}
                        onClick={onSetImageMode}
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
                      target={isExternalUrl ? '_blank' : undefined}
                      rel={isExternalUrl ? 'noopener noreferrer' : undefined}
                      className="proj-holo-cta"
                      onClick={handleOpenLinkClick}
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
                  <span className="proj-holo-tile-value">{stackSummary}</span>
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
  );
});

function getDefaultMediaMode(proj) {
  return proj?.url && proj.allowIframe !== false ? 'live' : 'image';
}

function ProjectsSection() {
  const [customProjects, setCustomProjects] = useState([]);
  const [activeIndex, setActiveIndex] = useState(null);
  const [previewIndex, setPreviewIndex] = useState(null);
  const [showLiveIframe, setShowLiveIframe] = useState(false);
  const [modalMediaMode, setModalMediaMode] = useState('live');
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const trackRef = useRef(null);
  const closeBtnRef = useRef(null);
  const openerRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const sync = () => {
      const next = loadCustomProjects();
      setCustomProjects((prev) => (areCustomProjectListsEqual(prev, next) ? prev : next));
    };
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

  const allProjects = useMemo(() => {
    if (customProjects.length === 0) return BASE_PROJECTS;
    const baseLen = BASE_PROJECTS.length;
    return [
      ...BASE_PROJECTS,
      ...customProjects.map((p, idx) => normalizeProject(p, baseLen + idx)),
    ];
  }, [customProjects]);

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
  const isModalOpen = activeProject !== null;

  const allProjectsRef = useRef(allProjects);
  const activeIndexRef = useRef(activeIndex);
  allProjectsRef.current = allProjects;
  activeIndexRef.current = activeIndex;

  const handlePreview = useCallback((projIdx) => {
    startTransition(() => {
      setPreviewIndex((prev) => (prev === projIdx ? prev : projIdx));
      setShowLiveIframe(false);
    });
  }, []);

  const openProject = useCallback((idx, triggerEl) => {
    openerRef.current = triggerEl || (typeof document !== 'undefined' ? document.activeElement : null);
    const proj = allProjectsRef.current[idx];
    setPreviewIndex(idx);
    setShowLiveIframe(false);
    setIframeLoaded(false);
    setModalMediaMode(getDefaultMediaMode(proj));
    setActiveIndex(idx);
  }, []);

  const closeProject = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const switchModalProject = useCallback((nextIdx) => {
    const list = allProjectsRef.current;
    if (!list.length) return;
    const wrapped = ((nextIdx % list.length) + list.length) % list.length;
    const proj = list[wrapped];
    startTransition(() => {
      setPreviewIndex(wrapped);
      setShowLiveIframe(false);
      setIframeLoaded(false);
      setModalMediaMode(getDefaultMediaMode(proj));
      setActiveIndex(wrapped);
    });
  }, []);

  const handleNextProject = useCallback(() => {
    switchModalProject((activeIndexRef.current ?? 0) + 1);
  }, [switchModalProject]);

  const handleLaunchLive = useCallback(() => {
    setShowLiveIframe(true);
  }, []);

  const handleHideLive = useCallback(() => {
    setShowLiveIframe(false);
  }, []);

  const handleSetLiveMode = useCallback(() => {
    startTransition(() => {
      setIframeLoaded(false);
      setModalMediaMode('live');
    });
  }, []);

  const handleSetImageMode = useCallback(() => {
    startTransition(() => {
      setIframeLoaded(false);
      setModalMediaMode('image');
    });
  }, []);

  const handleIframeLoad = useCallback(() => {
    setIframeLoaded(true);
  }, []);

  useEffect(() => {
    if (!isModalOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        document.body.style.overflow = '';
        if (openerRef.current && typeof openerRef.current.focus === 'function') {
          openerRef.current.focus();
          openerRef.current = null;
        }
      }
      return undefined;
    }

    wasOpenRef.current = true;
    document.body.style.overflow = 'hidden';
    if (closeBtnRef.current) closeBtnRef.current.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeProject();
      } else if (e.key === 'ArrowRight') {
        switchModalProject((activeIndexRef.current ?? 0) + 1);
      } else if (e.key === 'ArrowLeft') {
        switchModalProject((activeIndexRef.current ?? 0) - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isModalOpen, closeProject, switchModalProject]);

  const cabinetStyle = useMemo(
    () => ({ '--proj-count': allProjects.length }),
    [allProjects.length]
  );

  return (
    <div className="proj-track" id="projectsTrack" ref={trackRef}>
      <section
        className="proj-section"
        id="projectsSection"
        aria-label="Club Projects Archive"
      >
        <div className="proj-cabinet" style={cabinetStyle}>
          <div className="proj-split-board">
            {/* Left Column: Interactive Stacked Manila Folder Drawer + PROJECTS Cover */}
            <div className="proj-left-col">
              <div className="proj-stack" role="list">
                {stackedOrder.map((projIdx, stackPos) => {
                  const proj = allProjects[projIdx];
                  return (
                    <ProjectFolderItem
                      key={proj.id}
                      proj={proj}
                      projIdx={projIdx}
                      stackPos={stackPos}
                      isPreviewed={projIdx === safePreviewIdx}
                      onPreview={handlePreview}
                      onOpen={openProject}
                    />
                  );
                })}

                {/* Front Cover Folder ("2026" Tab + Pen + Binder Clip + "PROJECTS") */}
                <ProjectCoverFolder
                  zIndex={allProjects.length + 1}
                  previewIdx={safePreviewIdx}
                  onOpen={openProject}
                />
              </div>
            </div>

            <div className="proj-col-divider" aria-hidden="true" />

            {/* Right Column: Clean Image Card (Click for Live Iframe) */}
            {previewProject && (
              <ProjectPreviewCard
                project={previewProject}
                previewIdx={safePreviewIdx}
                showLiveIframe={showLiveIframe}
                onLaunchLive={handleLaunchLive}
                onHideLive={handleHideLive}
                onOpen={openProject}
              />
            )}
          </div>
        </div>
      </section>

      {activeProject && typeof document !== 'undefined' && (
        <ProjectFolderModal
          activeProject={activeProject}
          activeIndex={activeIndex}
          allProjects={allProjects}
          modalMediaMode={modalMediaMode}
          iframeLoaded={iframeLoaded}
          closeBtnRef={closeBtnRef}
          onClose={closeProject}
          onSelectIndex={switchModalProject}
          onNext={handleNextProject}
          onSetLiveMode={handleSetLiveMode}
          onSetImageMode={handleSetImageMode}
          onIframeLoad={handleIframeLoad}
        />
      )}
    </div>
  );
}

export default memo(ProjectsSection);
