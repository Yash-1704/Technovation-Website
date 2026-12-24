import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FOLDER_PALETTE, PROJECTS, normalizeProject } from '../constants/projects';

const STORAGE_KEY = 'technovation.customProjects.v1';

export default function ProjectsSection() {
  const [customProjects, setCustomProjects] = useState([]);
  const [activeIndex, setActiveIndex] = useState(null);
  const [addOpen, setAddOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newTagline, setNewTagline] = useState('');
  const [newBuilders, setNewBuilders] = useState('');
  const [newStack, setNewStack] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newColor, setNewColor] = useState(FOLDER_PALETTE[4].color);

  const closeBtnRef = useRef(null);
  const addInputRef = useRef(null);
  const openerRef = useRef(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCustomProjects(parsed);
      }
    } catch {
      // Ignore storage errors in private contexts
    }
  }, []);

  const allProjects = useMemo(
    () => [...PROJECTS, ...customProjects].map((p, idx) => normalizeProject(p, idx)),
    [customProjects]
  );

  // Dynamic back-to-front visual stack order: last index in back -> 01 in front
  const stackedOrder = useMemo(
    () => allProjects.map((_, idx) => idx).reverse(),
    [allProjects]
  );

  const activeProject = activeIndex !== null ? allProjects[activeIndex] || null : null;

  const openProject = (idx, triggerEl) => {
    openerRef.current = triggerEl || document.activeElement;
    setActiveIndex(idx);
  };

  const closeProject = () => {
    setActiveIndex(null);
  };

  useEffect(() => {
    if (activeIndex === null && !addOpen) {
      document.body.style.overflow = '';
      if (openerRef.current && typeof openerRef.current.focus === 'function') {
        openerRef.current.focus();
        openerRef.current = null;
      }
      return undefined;
    }

    document.body.style.overflow = 'hidden';
    if (activeIndex !== null && closeBtnRef.current) closeBtnRef.current.focus();
    if (addOpen && addInputRef.current) addInputRef.current.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (addOpen) setAddOpen(false);
        else closeProject();
      } else if (activeIndex !== null && e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? 0 : (prev + 1) % allProjects.length));
      } else if (activeIndex !== null && e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev === null ? 0 : (prev - 1 + allProjects.length) % allProjects.length));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, addOpen, allProjects.length]);

  const handleAddProject = (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const preset = FOLDER_PALETTE[allProjects.length % FOLDER_PALETTE.length];
    const pickedColor = FOLDER_PALETTE.find((f) => f.color === newColor) || preset;
    const entry = {
      id: `custom-${Date.now()}`,
      title,
      shortTitle: title.slice(0, 16),
      tagline: newTagline.trim() || 'Student-built engineering project shipped inside Technovation.',
      builders: newBuilders.trim() || 'Technovation Builders',
      stack: newStack.trim() || 'React, Hardware, Systems',
      summary: newSummary.trim() || newTagline.trim() || 'Built and documented inside Room 402 by Technovation club members.',
      impact: 'Added dynamically to the live Technovation project file drawer.',
      year: String(new Date().getFullYear()),
      color: pickedColor.color,
      peekAccent: pickedColor.peekAccent,
      isCustom: true,
    };

    const nextCustom = [...customProjects, entry];
    setCustomProjects(nextCustom);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextCustom));
    } catch {
      // Ignore storage quota errors
    }

    setNewTitle('');
    setNewTagline('');
    setNewBuilders('');
    setNewStack('');
    setNewSummary('');
    setAddOpen(false);
  };

  const handleRemoveCustom = (id) => {
    const nextCustom = customProjects.filter((p) => p.id !== id);
    setCustomProjects(nextCustom);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextCustom));
    } catch {
      // Ignore storage errors
    }
    setActiveIndex(null);
  };

  return (
    <div className="proj-track" id="projectsTrack">
      <section className="proj-section" id="projectsSection" aria-label="Club Projects Archive">
        <div
          className="proj-cabinet"
          style={{ '--proj-count': allProjects.length }}
        >
          <div className="proj-stack" role="list">
            {stackedOrder.map((projIdx, stackPos) => {
              const proj = allProjects[projIdx];
              return (
                <div
                  key={proj.id}
                  role="listitem"
                  className="proj-folder is-interactive"
                  style={{
                    '--folder-color': proj.color,
                    '--peek-accent': proj.peekAccent,
                    zIndex: stackPos + 1,
                  }}
                >
                  <div className="proj-folder-lift">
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
                </div>
              );
            })}

            {/* Front Cover Folder ("2026" Tab + Pen + Binder Clip + "PROJECTS" + Add Button) */}
            <div
              className="proj-folder proj-folder--cover"
              style={{ zIndex: allProjects.length + 1 }}
            >
              <div className="proj-folder-lift">
                <div className="proj-tab-row proj-tab-row--right">
                  <button
                    type="button"
                    className="proj-tab"
                    aria-label="Open flagship project folder"
                    onClick={(e) => openProject(0, e.currentTarget)}
                  >
                    2026
                  </button>
                </div>

                <div className="proj-cover-body">
                  <svg className="proj-pen-peek" viewBox="0 0 120 70" fill="none" aria-hidden="true">
                    <g transform="rotate(-14 60 35)">
                      <polygon points="10,40 30,33 32,45" fill="#d9b46c" stroke="#1b1815" strokeWidth="1.8" />
                      <rect x="30" y="31" width="78" height="14" rx="3" fill="#1e1c1a" stroke="#1b1815" strokeWidth="1.8" />
                      <rect x="52" y="31" width="6" height="14" fill="#d9b46c" />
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

                  <button
                    type="button"
                    className="proj-add-file-btn tv-pill tv-pill--peach"
                    onClick={(e) => {
                      openerRef.current = e.currentTarget;
                      setAddOpen(true);
                    }}
                  >
                    + Add File
                  </button>
                </div>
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
              <div className="proj-modal-actions">
                {activeProject.isCustom && (
                  <button
                    type="button"
                    className="tv-pill tv-pill--dark"
                    onClick={() => handleRemoveCustom(activeProject.id)}
                  >
                    remove file
                  </button>
                )}
                <button
                  type="button"
                  className="tv-pill tv-pill--peach"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % allProjects.length)}
                >
                  next project →
                </button>
              </div>
            </header>

            <div className="proj-modal-folder-shell">
              <div className="proj-modal-tabs" role="tablist" aria-label="Project folders">
                {allProjects.map((proj, idx) => (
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
                  <svg className="proj-paperclip" viewBox="0 0 32 70" fill="none" aria-hidden="true">
                    <path
                      d="M10 48 V18 C10 10, 22 10, 22 18 V52 C22 62, 6 62, 6 52 V22"
                      stroke="#7e766b"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  </svg>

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

      {addOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="proj-add-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="projAddTitle"
          data-lenis-prevent
        >
          <div className="proj-add-card">
            <header className="proj-add-head">
              <div>
                <p className="proj-add-kicker">NEW DOSSIER FILE</p>
                <h2 className="proj-add-heading" id="projAddTitle">Add Project to Archive</h2>
              </div>
              <button
                type="button"
                className="tv-pill tv-pill--dark"
                onClick={() => setAddOpen(false)}
              >
                close ✕
              </button>
            </header>

            <form className="proj-add-form" onSubmit={handleAddProject}>
              <label className="proj-add-field">
                <span>Project Title *</span>
                <input
                  ref={addInputRef}
                  type="text"
                  required
                  placeholder="e.g. MeshRelay Node"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </label>

              <label className="proj-add-field">
                <span>Builders / Wing</span>
                <input
                  type="text"
                  placeholder="e.g. Technical & Hardware Pod"
                  value={newBuilders}
                  onChange={(e) => setNewBuilders(e.target.value)}
                />
              </label>

              <label className="proj-add-field proj-add-field--full">
                <span>One-Line Summary *</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Low-power LoRa telemetry mesh bridging campus rooftops."
                  value={newTagline}
                  onChange={(e) => setNewTagline(e.target.value)}
                />
              </label>

              <label className="proj-add-field proj-add-field--full">
                <span>Tech Stack (comma separated)</span>
                <input
                  type="text"
                  placeholder="e.g. ESP32, LoRa, C++, React"
                  value={newStack}
                  onChange={(e) => setNewStack(e.target.value)}
                />
              </label>

              <label className="proj-add-field proj-add-field--full">
                <span>Architecture Notes</span>
                <textarea
                  rows="3"
                  placeholder="How it works inside Room 402..."
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                />
              </label>

              <div className="proj-add-colors proj-add-field--full">
                <span className="proj-add-color-lbl">Folder Stock Color</span>
                <div className="proj-color-swatches">
                  {FOLDER_PALETTE.map((swatch) => (
                    <button
                      key={swatch.color}
                      type="button"
                      className={`proj-color-swatch${newColor === swatch.color ? ' is-selected' : ''}`}
                      style={{ background: swatch.color }}
                      aria-label={`Select folder color ${swatch.color}`}
                      onClick={() => setNewColor(swatch.color)}
                    />
                  ))}
                </div>
              </div>

              <div className="proj-add-foot proj-add-field--full">
                <button type="submit" className="tv-pill tv-pill--peach">
                  file into drawer →
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
