import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LEGACY_MILESTONES } from '../constants/legacy';
import { renderLegacyPosterToCanvas } from '../utils/legacyPoster';

function MilestonePosterImage({ milestone, className }) {
  const posterUrl = useMemo(() => {
    if (typeof document === 'undefined') return '';
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 440;
    renderLegacyPosterToCanvas(c, milestone);
    return c.toDataURL('image/png');
  }, [milestone]);

  return <img src={posterUrl} alt={`${milestone.year} — ${milestone.title}`} className={className} />;
}

export default function LegacySection() {
  const [indexOpen, setIndexOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(null);
  const [hudIdx, setHudIdx] = useState(0);
  const closeModalRef = useRef(null);

  const activeMilestone = activeIndex !== null ? LEGACY_MILESTONES[activeIndex] : null;
  const focusedMilestone = LEGACY_MILESTONES[hudIdx] || LEGACY_MILESTONES[0];

  useEffect(() => {
    const onOpen = (e) => {
      const idx = e.detail?.index;
      if (typeof idx === 'number') setActiveIndex(idx);
    };
    const onActive = (e) => {
      const idx = e.detail?.index;
      if (typeof idx === 'number') setHudIdx(idx);
    };
    window.addEventListener('legacy:open', onOpen);
    window.addEventListener('legacy:active', onActive);
    return () => {
      window.removeEventListener('legacy:open', onOpen);
      window.removeEventListener('legacy:active', onActive);
    };
  }, []);

  useEffect(() => {
    if (activeIndex === null) {
      document.body.style.overflow = '';
      return undefined;
    }
    document.body.style.overflow = 'hidden';
    if (closeModalRef.current) closeModalRef.current.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setActiveIndex(null);
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => {
          const next = prev === null ? 0 : (prev + 1) % LEGACY_MILESTONES.length;
          window.dispatchEvent(new CustomEvent('legacy:focus', { detail: { index: next } }));
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => {
          const next = prev === null ? 0 : (prev - 1 + LEGACY_MILESTONES.length) % LEGACY_MILESTONES.length;
          window.dispatchEvent(new CustomEvent('legacy:focus', { detail: { index: next } }));
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [activeIndex]);

  const jumpToMilestone = (idx) => {
    window.dispatchEvent(new CustomEvent('legacy:focus', { detail: { index: idx } }));
    setHudIdx(idx);
  };

  const selectFromIndex = (idx) => {
    setIndexOpen(false);
    jumpToMilestone(idx);
    setActiveIndex(idx);
  };

  return (
    <div className="leg-track" id="legacyTrack">
      <section className="leg-section" id="legacySection" aria-label="Our Legacy 3D Timeline">
        <div className="leg-sunburst" aria-hidden="true"></div>
        <div className="leg-veil" aria-hidden="true"></div>

        <div className="leg-canvas-wrap" id="legacyCanvasWrap">
          <button type="button" className="leg-hover-pill" id="legacyHoverPill">
            <span className="leg-hover-dot" id="legacyHoverDot" aria-hidden="true"></span>
            <span id="legacyHoverLabel">Milestone</span>
            <span className="leg-hover-view">View</span>
          </button>
        </div>

        <div className="leg-hud">
          <div className="leg-hud-top">
            <div className="leg-brand">
              <h2 className="leg-brand-title">Technovation<span>*</span></h2>
              <p className="leg-brand-sub">Est. 2016 · ABES Engineering College</p>
            </div>

            <div className="leg-hud-controls">
              <button type="button" className="leg-step-btn" id="legacyPrevBtn" aria-label="Previous milestone">
                ←
              </button>
              <button type="button" className="leg-step-btn" id="legacyNextBtn" aria-label="Next milestone">
                →
              </button>
              <button
                type="button"
                className="leg-index-btn"
                onClick={() => setIndexOpen((v) => !v)}
                aria-expanded={indexOpen}
              >
                <span>Index</span>
                <span className="leg-index-count">{String(LEGACY_MILESTONES.length).padStart(2, '0')}</span>
              </button>
            </div>
          </div>

          <div className="leg-hud-bottom">
            <div className="leg-active-meta">
              <p className="leg-active-counter" id="legacyActiveCounter">
                {focusedMilestone.num} / {String(LEGACY_MILESTONES.length).padStart(2, '0')}
              </p>
              <div className="leg-active-row">
                <span
                  className="leg-active-dot"
                  id="legacyActiveDot"
                  style={{ '--leg-dot-col': focusedMilestone.color }}
                  aria-hidden="true"
                ></span>
                <h3
                  className="leg-active-title"
                  id="legacyActiveTitle"
                  onClick={() => setActiveIndex(hudIdx)}
                >
                  {focusedMilestone.title}
                </h3>
              </div>
              <p className="leg-active-sub">
                {focusedMilestone.subtitle} · {focusedMilestone.tracks} · {focusedMilestone.year}
              </p>
            </div>

            <div className="leg-ruler" role="tablist" aria-label="Select milestone year">
              {LEGACY_MILESTONES.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === hudIdx}
                  aria-label={`${m.year} ${m.title}`}
                  className={`leg-ruler-tick${idx === hudIdx ? ' is-active' : ''}`}
                  onClick={() => jumpToMilestone(idx)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Frosted Paper Index Drawer */}
        <div
          className={`leg-index-overlay${indexOpen ? ' is-open' : ''}`}
          aria-hidden={!indexOpen}
          data-lenis-prevent
        >
          <div className="leg-index-inner">
            <div className="leg-index-head">
              <h2 className="leg-index-heading">Technovation Legacy Index (2016 — 2026)</h2>
              <button
                type="button"
                className="leg-close-btn"
                aria-label="Close legacy index"
                onClick={() => setIndexOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="leg-index-list">
              {LEGACY_MILESTONES.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  className="leg-index-item"
                  style={{ '--item-col': m.color }}
                  onClick={() => selectFromIndex(idx)}
                >
                  <div className="leg-index-meta">
                    <span className="leg-index-swatch" aria-hidden="true"></span>
                    <span>{m.num} · {m.year}</span>
                  </div>
                  <h3 className="leg-index-name">{m.title}</h3>
                  <p className="leg-index-sub">{m.subtitle}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Frosted Light Split Case Dossier Overlay */}
        {activeMilestone && typeof document !== 'undefined' && createPortal(
          <div
            className="leg-modal"
            id="legacyDetailModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="legModalTitle"
            data-lenis-prevent
          >
            <div className="leg-modal-shell">
              <header className="leg-modal-top">
                <div>
                  <h2 className="leg-brand-title">Technovation<span>*</span></h2>
                  <p className="leg-brand-sub">Est. 2016 · ABES Engineering College</p>
                </div>
                <button
                  ref={closeModalRef}
                  type="button"
                  className="leg-close-btn"
                  aria-label="Close milestone detail"
                  onClick={() => setActiveIndex(null)}
                >
                  ✕
                </button>
              </header>

              <div className="leg-modal-grid" key={activeMilestone.id}>
                <div className="leg-modal-poster">
                  <MilestonePosterImage milestone={activeMilestone} />
                </div>

                <div className="leg-modal-info">
                  <div className="leg-modal-era">
                    <span
                      className="leg-index-swatch"
                      style={{ background: activeMilestone.color }}
                      aria-hidden="true"
                    ></span>
                    <span>
                      Case {activeMilestone.num} / {String(LEGACY_MILESTONES.length).padStart(2, '0')} · {activeMilestone.year}
                    </span>
                  </div>

                  <h2 className="leg-modal-title" id="legModalTitle">{activeMilestone.title}</h2>
                  <p className="leg-modal-sub">{activeMilestone.subtitle}</p>
                  <p className="leg-modal-story">{activeMilestone.story}</p>

                  <div className="leg-modal-metrics">
                    <div>
                      <span className="leg-metric-val">{activeMilestone.metricA.value}</span>
                      <span className="leg-metric-lbl">{activeMilestone.metricA.label}</span>
                    </div>
                    <div>
                      <span className="leg-metric-val">{activeMilestone.metricB.value}</span>
                      <span className="leg-metric-lbl">{activeMilestone.metricB.label}</span>
                    </div>
                  </div>

                  <div className="leg-modal-specs">
                    <div className="leg-spec-row">
                      <span className="leg-spec-key">Division</span>
                      <span className="leg-spec-val">{activeMilestone.division}</span>
                    </div>
                    <div className="leg-spec-row">
                      <span className="leg-spec-key">Tracks</span>
                      <span className="leg-spec-val">{activeMilestone.tracks}</span>
                    </div>
                  </div>

                  <div className="leg-modal-foot">
                    <button
                      type="button"
                      className="leg-modal-cta"
                      onClick={() => setActiveIndex(null)}
                    >
                      Back to spiral ↗
                    </button>

                    <div className="leg-modal-nav">
                      <button
                        type="button"
                        className="leg-step-btn"
                        aria-label="Previous milestone"
                        onClick={() => {
                          const prevIdx = (activeIndex - 1 + LEGACY_MILESTONES.length) % LEGACY_MILESTONES.length;
                          jumpToMilestone(prevIdx);
                          setActiveIndex(prevIdx);
                        }}
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        className="leg-step-btn"
                        aria-label="Next milestone"
                        onClick={() => {
                          const nextIdx = (activeIndex + 1) % LEGACY_MILESTONES.length;
                          jumpToMilestone(nextIdx);
                          setActiveIndex(nextIdx);
                        }}
                      >
                        ›
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
      </section>
    </div>
  );
}
