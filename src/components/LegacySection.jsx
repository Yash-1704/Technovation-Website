import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LEGACY_CHAPTERS } from '../constants/legacy';
import {
  LEGACY_FLAG_KEY,
  STORE_EVENT,
  hasCustomLegacyPhotos,
  loadLegacyPhotos,
  sanitizeMediaUrl,
} from '../utils/clubStore';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function easeStepWithDwell(u) {
  // Subtle dwell plateau at both ends of each card transition so each card rests briefly before turning
  const settleMargin = 0.10;
  if (u <= settleMargin) return 0;
  if (u >= 1 - settleMargin) return 1;
  const x = (u - settleMargin) / (1 - 2 * settleMargin);
  return 0.5 - 0.5 * Math.cos(Math.PI * x);
}

export default function LegacySection() {
  const [customItems, setCustomItems] = useState([]);
  const [activeMediaModal, setActiveMediaModal] = useState(null);
  const [activeDotIndex, setActiveDotIndex] = useState(0);

  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const currentProgressRef = useRef(0);
  const targetProgressRef = useRef(0);
  const rafRef = useRef(0);
  const modalCloseBtnRef = useRef(null);
  const modalOpenerRef = useRef(null);

  // Sync optional community photos & videos added via /admin
  useEffect(() => {
    let alive = true;
    let createdBlobUrls = [];
    const revokeAllBlobs = () => {
      createdBlobUrls.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // Ignore revoke failures
        }
      });
      createdBlobUrls = [];
    };

    const syncCustom = async () => {
      if (!hasCustomLegacyPhotos()) {
        revokeAllBlobs();
        if (alive) setCustomItems([]);
        return;
      }
      const rows = await loadLegacyPhotos();
      if (!alive) return;
      revokeAllBlobs();
      const mapped = (rows || [])
        .map((row, idx) => {
          let safeVideoUrl = sanitizeMediaUrl(row.videoDataUrl || '');
          if (!safeVideoUrl && row.mediaType === 'video' && row.videoBlob instanceof Blob) {
            safeVideoUrl = URL.createObjectURL(row.videoBlob);
            createdBlobUrls.push(safeVideoUrl);
          }
          const isVideo = row.mediaType === 'video' && Boolean(safeVideoUrl);
          const poster =
            sanitizeMediaUrl(row.dataUrl || '') ||
            sanitizeMediaUrl(row.posterUrl || '') ||
            '/assets/proj-portal.jpg';
          return {
            id: row.id || `custom-leg-${idx}`,
            title: row.title || `Club Capture ${idx + 1}`,
            year: String(row.shot || row.year || new Date().getFullYear()),
            series: row.series || 'Community Archive',
            src: poster,
            mediaType: isVideo ? 'video' : 'image',
            videoUrl: isVideo ? safeVideoUrl : '',
            notes:
              (Array.isArray(row.noteLines) && row.noteLines.filter(Boolean).join(' ')) ||
              row.subtitle ||
              'Uploaded directly through the Technovation studio archive.',
          };
        })
        .filter((item) => item.src || item.videoUrl);
      setCustomItems(mapped);
    };

    syncCustom();
    const onStorage = (e) => {
      if (e.key === LEGACY_FLAG_KEY) syncCustom();
    };
    const onStore = (e) => {
      if (!e.detail?.scope || e.detail.scope === 'legacy') syncCustom();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(STORE_EVENT, onStore);
    return () => {
      alive = false;
      revokeAllBlobs();
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(STORE_EVENT, onStore);
    };
  }, []);

  const chapters = useMemo(() => {
    if (!customItems.length) return LEGACY_CHAPTERS;
    const latestMedia = customItems.slice(0, 4);
    const dynamicChapter = {
      id: 'era-community-captures',
      num: `(0${LEGACY_CHAPTERS.length + 1})`,
      theme: 'bronze',
      cardBg:
        'radial-gradient(ellipse 75% 58% at 72% 14%, rgba(255, 160, 72, 0.22) 0%, transparent 66%), linear-gradient(155deg, #2b1d12 0%, #1a120c 58%, #100b08 100%)',
      cardRim: 'rgba(255, 164, 78, 0.72)',
      cardGlow: 'rgba(232, 96, 46, 0.30)',
      title: 'Live bench captures, demo clips & showcase frames.',
      description:
        'Fresh photography and build footage published by Technovation maintainers—capturing prototype tests, late-night lab fixes, and stage moments as they happen.',
      quote:
        '“Every photo and lab clip in this reel comes straight from the teams wiring boards, debugging rigs, and shipping open club projects.”',
      attributionName: 'Maintainer Uploads',
      attributionMeta: `${customItems.length} ${customItems.length === 1 ? 'Capture' : 'Captures'} · Live Archive`,
      ctaLabel: 'Open All Captures',
      media: latestMedia,
      allMedia: customItems,
    };
    return [...LEGACY_CHAPTERS, dynamicChapter];
  }, [customItems]);

  const chapterCount = chapters.length;

  // Apply continuous GPU 3D stacked-deck transforms cleanly on each frame
  const applyDeckTransforms = useCallback((progressVal) => {
    const count = chapters.length;
    const p = clamp(progressVal, 0, Math.max(0, count - 1));
    const roundedActive = clamp(Math.round(p), 0, Math.max(0, count - 1));
    setActiveDotIndex((prev) => (prev === roundedActive ? prev : roundedActive));

    for (let i = 0; i < count; i += 1) {
      const card = cardRefs.current[i];
      if (!card) continue;
      const delta = i - p;

      if (delta >= 0) {
        // Card sits flat in front (0) or neatly stacked strictly behind earlier cards (100% opaque — zero bleed-through)
        const d = Math.min(delta, 2.5);
        const yPx = d * 18;
        const scale = 1 - d * 0.038;
        const isVisible = d <= 2.35;
        card.style.zIndex = String(40 - i * 4);
        card.style.opacity = isVisible ? '1' : '0';
        card.style.visibility = isVisible ? 'visible' : 'hidden';
        card.style.pointerEvents = d < 0.25 ? 'auto' : 'none';
        card.style.transformOrigin = '50% 50%';
        card.style.transform = `translate3d(0, ${yPx.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      } else {
        // Outgoing card stays crisp, opaque & strictly above later cards while gliding cleanly upward out of the clip frame
        const out = Math.min(-delta, 1.25);
        const liftPct = out * 116;
        const tiltDeg = out * 18;
        const flareScale = 1 + out * 0.025;
        // Fade gently only near the very top rim so it dissolves instead of hard-clipping against heading
        const op = out >= 1.02 ? 0 : clamp(1 - Math.max(0, out - 0.62) * 2.5, 0, 1);
        card.style.zIndex = String(40 - i * 4);
        card.style.opacity = op.toFixed(3);
        card.style.visibility = out >= 1.02 ? 'hidden' : 'visible';
        card.style.pointerEvents = out < 0.2 ? 'auto' : 'none';
        card.style.transformOrigin = '50% 100%';
        card.style.transform = `perspective(1400px) translate3d(0, -${liftPct.toFixed(2)}%, 0) scale(${flareScale.toFixed(4)}) rotateX(${tiltDeg.toFixed(2)}deg)`;
      }
    }
  }, [chapters.length]);

  useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return undefined;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const computeScrollTarget = () => {
      const rect = trackEl.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      // Team section has margin-top: -100vh, so Team stays completely below the viewport until scrolled reaches (offsetHeight - 2*vh).
      // Reserve an initial settle buffer (0.28vh) and final solo viewing buffer (0.55vh) so EVERY card (including the last card)
      // is seen cleanly alone at medium scroll effort before Team begins rising over Legacy.
      const soloEndPx = Math.max(vh, trackEl.offsetHeight - 2 * vh);
      const startHold = vh * 0.28;
      const endHold = Math.max(startHold + vh * 0.5, soloEndPx - vh * 0.55);
      const scrolledPx = clamp(-rect.top, 0, trackEl.offsetHeight);
      const norm = clamp((scrolledPx - startHold) / Math.max(1, endHold - startHold), 0, 1);
      const maxIdx = Math.max(0, chapters.length - 1);
      const continuous = norm * maxIdx;
      const whole = Math.floor(continuous);
      const frac = continuous - whole;
      targetProgressRef.current = Math.min(maxIdx, whole + easeStepWithDwell(frac));
    };

    const tick = () => {
      rafRef.current = 0;
      computeScrollTarget();
      const cur = currentProgressRef.current;
      const target = targetProgressRef.current;
      const next = reducedMotion ? target : cur + (target - cur) * 0.14;
      if (Math.abs(target - next) < 0.0005) {
        currentProgressRef.current = target;
        applyDeckTransforms(target);
        return;
      }
      currentProgressRef.current = next;
      applyDeckTransforms(next);
      rafRef.current = requestAnimationFrame(tick);
    };

    const kick = () => {
      computeScrollTarget();
      if (reducedMotion) {
        currentProgressRef.current = targetProgressRef.current;
        applyDeckTransforms(currentProgressRef.current);
        return;
      }
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    computeScrollTarget();
    currentProgressRef.current = targetProgressRef.current;
    applyDeckTransforms(currentProgressRef.current);

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick, { passive: true });
    return () => {
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [chapters.length, applyDeckTransforms]);

  const jumpToChapter = (idx) => {
    const trackEl = trackRef.current;
    if (!trackEl) return;
    const vh = Math.max(1, window.innerHeight);
    const soloEndPx = Math.max(vh, trackEl.offsetHeight - 2 * vh);
    const startHold = vh * 0.28;
    const endHold = Math.max(startHold + vh * 0.5, soloEndPx - vh * 0.55);
    const clampedIdx = clamp(idx, 0, Math.max(0, chapters.length - 1));
    const maxStep = Math.max(1, chapters.length - 1);
    const norm = clampedIdx / maxStep;
    const targetScrollY = Math.round(trackEl.offsetTop + startHold + norm * (endHold - startHold));
    window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
  };

  const openMediaViewer = (chapter, mediaIdx, triggerEl) => {
    const list = chapter.allMedia && chapter.allMedia.length ? chapter.allMedia : chapter.media;
    if (!list || !list.length) return;
    modalOpenerRef.current = triggerEl || document.activeElement;
    setActiveMediaModal({
      chapterTitle: chapter.title,
      chapterNum: chapter.num,
      attributionMeta: chapter.attributionMeta,
      items: list,
      index: clamp(mediaIdx, 0, list.length - 1),
    });
  };

  const closeMediaViewer = () => {
    setActiveMediaModal(null);
  };

  useEffect(() => {
    if (!activeMediaModal) {
      document.body.style.overflow = '';
      if (modalOpenerRef.current && typeof modalOpenerRef.current.focus === 'function') {
        modalOpenerRef.current.focus();
        modalOpenerRef.current = null;
      }
      return undefined;
    }

    document.body.style.overflow = 'hidden';
    if (modalCloseBtnRef.current) modalCloseBtnRef.current.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeMediaViewer();
      } else if (e.key === 'ArrowRight') {
        setActiveMediaModal((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.items.length } : null
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveMediaModal((prev) =>
          prev ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length } : null
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeMediaModal]);

  const activeMediaItem = activeMediaModal
    ? activeMediaModal.items[activeMediaModal.index] || null
    : null;

  return (
    <div
      className="leg-track"
      id="legacyTrack"
      ref={trackRef}
      style={{ '--leg-chapters': chapterCount }}
    >
      <section className="leg-section" id="legacySection" aria-label="Our Legacy Milestones">
        <div className="leg-shell">
          <header className="leg-head">
            <p className="leg-eyebrow">CLUB ARCHIVE</p>
            <h2 className="leg-heading">
              Our Legacy<span className="leg-heading-dot">.</span>
            </h2>
          </header>

          <div className="leg-deck-wrap">
            <div className="leg-deck-clip">
              <div className="leg-deck" role="list">
              {chapters.map((chapter, idx) => (
                <article
                  key={chapter.id}
                  role="listitem"
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  className="leg-era-card"
                  style={{
                    '--card-bg': chapter.cardBg,
                    '--card-rim': chapter.cardRim,
                    '--card-glow': chapter.cardGlow,
                  }}
                >
                  <div className="leg-era-top">
                    <div className="leg-era-copy">
                      <h3 className="leg-era-title">{chapter.title}</h3>
                      <p className="leg-era-desc">{chapter.description}</p>
                    </div>
                    <span className="leg-era-num" aria-hidden="true">
                      {chapter.num}
                    </span>
                  </div>

                  <div className="leg-era-bottom">
                    <div className="leg-era-quote-col">
                      <blockquote className="leg-era-quote">{chapter.quote}</blockquote>
                      <div className="leg-era-attr">
                        <span className="leg-era-crest" aria-hidden="true">
                          <span className="leg-era-crest-core" />
                        </span>
                        <div className="leg-era-attr-text">
                          <strong>{chapter.attributionName}</strong>
                          <span>{chapter.attributionMeta}</span>
                        </div>
                      </div>
                    </div>

                    <div className="leg-era-media-col">
                      <div className="leg-media-strip">
                        {chapter.media.map((item, mIdx) => (
                          <button
                            key={item.id}
                            type="button"
                            className="leg-media-tile"
                            aria-label={`Inspect ${item.title} (${item.year})`}
                            onClick={(e) => openMediaViewer(chapter, mIdx, e.currentTarget)}
                          >
                            <img
                              src={item.src}
                              alt={item.title}
                              width="640"
                              height="480"
                              className="leg-media-thumb"
                              loading="lazy"
                              decoding="async"
                            />
                            {item.mediaType === 'video' && (
                              <span className="leg-video-badge" aria-hidden="true">
                                ▶
                              </span>
                            )}
                            <span className="leg-media-cap">
                              <span className="leg-media-yr">{item.year}</span>
                              <span className="leg-media-lbl">{item.title}</span>
                            </span>
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="leg-era-cta tv-pill tv-pill--peach"
                        onClick={(e) => openMediaViewer(chapter, 0, e.currentTarget)}
                      >
                        {chapter.ctaLabel} →
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            </div>

            <nav className="leg-rail" aria-label="Jump to legacy chapter">
              <div className="leg-rail-line" aria-hidden="true" />
              {chapters.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  className={`leg-rail-dot${idx === activeDotIndex ? ' is-active' : ''}`}
                  aria-label={`Jump to chapter ${ch.num}`}
                  aria-current={idx === activeDotIndex ? 'step' : undefined}
                  onClick={() => jumpToChapter(idx)}
                />
              ))}
            </nav>
          </div>
        </div>
      </section>

      {activeMediaModal &&
        activeMediaItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="leg-lightbox"
            id="legacyLightbox"
            role="dialog"
            aria-modal="true"
            aria-labelledby="legLightboxTitle"
            data-lenis-prevent
            onClick={(e) => {
              if (e.target === e.currentTarget) closeMediaViewer();
            }}
          >
            <div className="leg-lightbox-wrap">
              <header className="leg-lightbox-top">
                <button
                  ref={modalCloseBtnRef}
                  type="button"
                  className="tv-pill tv-pill--dark"
                  onClick={closeMediaViewer}
                >
                  ← Back to Legacy
                </button>
                <div className="leg-lightbox-nav">
                  <span className="leg-lightbox-counter">
                    {activeMediaModal.chapterNum} · {activeMediaModal.index + 1} /{' '}
                    {activeMediaModal.items.length}
                  </span>
                  <button
                    type="button"
                    className="tv-pill tv-pill--dark"
                    onClick={() =>
                      setActiveMediaModal((prev) =>
                        prev
                          ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length }
                          : null
                      )
                    }
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    className="tv-pill tv-pill--peach"
                    onClick={() =>
                      setActiveMediaModal((prev) =>
                        prev ? { ...prev, index: (prev.index + 1) % prev.items.length } : null
                      )
                    }
                  >
                    Next →
                  </button>
                </div>
              </header>

              <div className="leg-lightbox-board">
                <figure className="leg-lightbox-stage">
                  {activeMediaItem.mediaType === 'video' && activeMediaItem.videoUrl ? (
                    <video
                      key={activeMediaItem.id}
                      src={activeMediaItem.videoUrl}
                      poster={activeMediaItem.src}
                      controls
                      autoPlay
                      loop
                      playsInline
                      className="leg-lightbox-media"
                    />
                  ) : (
                    <img
                      src={activeMediaItem.src}
                      alt={activeMediaItem.title}
                      className="leg-lightbox-media"
                    />
                  )}
                </figure>

                <div className="leg-lightbox-info">
                  <span className="leg-lightbox-tag">
                    {activeMediaItem.year} · {activeMediaItem.series}
                  </span>
                  <h2 className="leg-lightbox-title" id="legLightboxTitle">
                    {activeMediaItem.title}
                  </h2>
                  <p className="leg-lightbox-notes">{activeMediaItem.notes}</p>
                  <p className="leg-lightbox-chapter-ref">{activeMediaModal.attributionMeta}</p>

                  {activeMediaModal.items.length > 1 && (
                    <div className="leg-lightbox-thumbs" role="group" aria-label="Chapter items">
                      {activeMediaModal.items.map((thumb, tIdx) => (
                        <button
                          key={thumb.id}
                          type="button"
                          className={`leg-lightbox-thumb${
                            tIdx === activeMediaModal.index ? ' is-active' : ''
                          }`}
                          aria-label={`Select ${thumb.title}`}
                          onClick={() =>
                            setActiveMediaModal((prev) => (prev ? { ...prev, index: tIdx } : null))
                          }
                        >
                          <img src={thumb.src} alt="" loading="lazy" decoding="async" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
