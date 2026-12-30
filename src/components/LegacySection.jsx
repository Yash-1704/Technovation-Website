import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LEGACY_CHAPTERS } from '../constants/legacy';
import PaperPlaneSvg from './PaperPlaneSvg';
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
  const settleMargin = 0.08;
  if (u <= settleMargin) return 0;
  if (u >= 1 - settleMargin) return 1;
  const x = (u - settleMargin) / (1 - 2 * settleMargin);
  return 0.5 - 0.5 * Math.cos(Math.PI * x);
}

function SoundIcon({ isOn }) {
  if (isOn) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fillOpacity="0.22" />
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="23" y1="9" x2="17" y2="15" />
      <line x1="17" y1="9" x2="23" y2="15" />
    </svg>
  );
}

function LegacyStageMedia({ item, shouldPlay, soundOn }) {
  const videoRef = useRef(null);
  const [hasActivated, setHasActivated] = useState(shouldPlay);

  useEffect(() => {
    if (shouldPlay && !hasActivated) {
      setHasActivated(true);
    }
  }, [shouldPlay, hasActivated]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || item.mediaType !== 'video' || !item.videoUrl) return;
    vid.muted = !(shouldPlay && soundOn);
    if (shouldPlay) {
      vid.play().catch(() => {
        // If browser blocks unmuted playback on card switch before gesture, fall back smoothly to muted
        vid.muted = true;
        vid.play().catch(() => {});
      });
    } else if (!vid.paused) {
      vid.pause();
    }
  }, [shouldPlay, soundOn, item.mediaType, item.videoUrl, hasActivated]);

  return (
    <div className="leg-stage-frame">
      {item.mediaType === 'video' && item.videoUrl ? (
        <>
          <img
            src={item.src}
            alt={item.title}
            width="640"
            height="480"
            className="leg-stage-poster"
            loading="lazy"
            decoding="async"
          />
          {hasActivated && (
            <video
              ref={videoRef}
              src={item.videoUrl}
              poster={item.src}
              muted={!soundOn}
              loop
              playsInline
              autoPlay
              preload="metadata"
              className="leg-stage-video"
            />
          )}
        </>
      ) : (
        <img
          src={item.src}
          alt={item.title}
          width="640"
          height="480"
          className="leg-stage-video"
          loading="lazy"
          decoding="async"
        />
      )}
    </div>
  );
}

const CUSTOM_CARD_GRADE = {
  cardBg:
    'radial-gradient(ellipse 75% 58% at 72% 14%, rgba(146, 153, 163, 0.24) 0%, transparent 66%), radial-gradient(ellipse 46% 42% at 14% 82%, rgba(124, 135, 152, 0.14) 0%, transparent 64%), linear-gradient(155deg, #171214 0%, #0e0c10 58%, #070609 100%)',
  cardRim: 'rgba(182, 187, 194, 0.72)',
  cardGlow: 'rgba(146, 153, 163, 0.28)',
};

export default function LegacySection() {
  const [customPages, setCustomPages] = useState([]);
  const [activeDotIndex, setActiveDotIndex] = useState(0);
  const [isLegacyInView, setIsLegacyInView] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  const trackRef = useRef(null);
  const sectionRef = useRef(null);
  const cardRefs = useRef([]);
  const currentProgressRef = useRef(0);
  const targetProgressRef = useRef(0);
  const rafRef = useRef(0);

  const prefersReducedOrSaveData = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveData =
      typeof navigator !== 'undefined' && Boolean(navigator.connection && navigator.connection.saveData);
    return reduced || saveData;
  }, []);

  // Only decode/loop/play sound on the active card while #legacySection is in view
  useEffect(() => {
    const trackEl = trackRef.current;
    const secEl = sectionRef.current;
    if (!trackEl || !secEl) return undefined;

    let intersecting = false;
    const syncVisibility = () => {
      const styleHidden = secEl.style.visibility === 'hidden' || secEl.style.opacity === '0';
      setIsLegacyInView(intersecting && !styleHidden);
    };

    const io = new IntersectionObserver(
      (entries) => {
        intersecting = entries.some((e) => e.isIntersecting);
        syncVisibility();
      },
      { threshold: 0.05 }
    );
    io.observe(trackEl);

    const mo = new MutationObserver(syncVisibility);
    mo.observe(secEl, { attributes: true, attributeFilter: ['style'] });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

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
        if (alive) setCustomPages([]);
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
          const numIndex = LEGACY_CHAPTERS.length + idx + 1;
          const padded = String(numIndex).padStart(2, '0');
          const title = row.title || `Club Capture ${idx + 1}`;
          const year = String(row.shot || row.year || new Date().getFullYear());
          const notes =
            (Array.isArray(row.noteLines) && row.noteLines.filter(Boolean).join(' ')) ||
            row.subtitle ||
            'Uploaded directly through the Technovation studio archive.';
          return {
            id: row.id || `custom-leg-${idx}`,
            num: `(${padded})`,
            ...CUSTOM_CARD_GRADE,
            title,
            tag: `${year} ARCHIVE · ${padded}`,
            wing: row.series || 'Community Upload',
            description: notes,
            media: {
              id: `${row.id || `custom-leg-${idx}`}-media`,
              title,
              year,
              series: row.series || 'Community Upload',
              src: poster,
              mediaType: isVideo ? 'video' : 'image',
              videoUrl: isVideo ? safeVideoUrl : '',
              notes,
            },
          };
        })
        .filter((page) => page.media.src || page.media.videoUrl);
      setCustomPages(mapped);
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

  const chapters = useMemo(() => [...LEGACY_CHAPTERS, ...customPages], [customPages]);
  const chapterCount = chapters.length;

  const applyDeckTransforms = useCallback(
    (progressVal) => {
      const count = chapters.length;
      const p = clamp(progressVal, 0, Math.max(0, count - 1));
      const roundedActive = clamp(Math.round(p), 0, Math.max(0, count - 1));
      setActiveDotIndex((prev) => (prev === roundedActive ? prev : roundedActive));

      for (let i = 0; i < count; i += 1) {
        const card = cardRefs.current[i];
        if (!card) continue;
        const delta = i - p;

        if (delta >= 0) {
          const d = Math.min(delta, 2.5);
          const scale = 1 - d * 0.018;
          // Fade upcoming cards in cleanly as the active card peels upward; never protrude past bottom corners at rest
          const op = d >= 0.98 ? 0 : d <= 0.62 ? 1 : clamp(1 - (d - 0.62) / 0.36, 0, 1);
          const isVisible = d < 0.98;
          card.style.zIndex = String(50 - i * 4);
          card.style.opacity = op.toFixed(3);
          card.style.visibility = isVisible ? 'visible' : 'hidden';
          card.style.pointerEvents = d < 0.25 ? 'auto' : 'none';
          card.style.transformOrigin = '50% 50%';
          card.style.transform = `translate3d(0, 0, 0) scale(${scale.toFixed(4)})`;
        } else {
          const out = Math.min(-delta, 1.25);
          const liftPct = out * 116;
          const tiltDeg = out * 16;
          const flareScale = 1 + out * 0.025;
          const op = out >= 1.02 ? 0 : clamp(1 - Math.max(0, out - 0.62) * 2.5, 0, 1);
          card.style.zIndex = String(50 - i * 4);
          card.style.opacity = op.toFixed(3);
          card.style.visibility = out >= 1.02 ? 'hidden' : 'visible';
          card.style.pointerEvents = out < 0.2 ? 'auto' : 'none';
          card.style.transformOrigin = '50% 100%';
          card.style.transform = `perspective(1400px) translate3d(0, -${liftPct.toFixed(2)}%, 0) scale(${flareScale.toFixed(4)}) rotateX(${tiltDeg.toFixed(2)}deg)`;
        }
      }
    },
    [chapters.length]
  );

  useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return undefined;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isMobileFlow = () => typeof window !== 'undefined' && window.innerWidth <= 768;

    const computeScrollTarget = () => {
      if (isMobileFlow()) return;
      const rect = trackEl.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      const soloEndPx = Math.max(vh, trackEl.offsetHeight - 2 * vh);
      const startHold = vh * 0.25;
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
      const next = reducedMotion ? target : cur + (target - cur) * 0.16;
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
      if (isMobileFlow()) return;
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

  const jumpToPage = (idx) => {
    const clampedIdx = clamp(idx, 0, Math.max(0, chapters.length - 1));
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      targetProgressRef.current = clampedIdx;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      const stepMobile = () => {
        rafRef.current = 0;
        const cur = currentProgressRef.current;
        const next = cur + (clampedIdx - cur) * 0.22;
        if (Math.abs(clampedIdx - next) < 0.002) {
          currentProgressRef.current = clampedIdx;
          applyDeckTransforms(clampedIdx);
          return;
        }
        currentProgressRef.current = next;
        applyDeckTransforms(next);
        rafRef.current = requestAnimationFrame(stepMobile);
      };
      rafRef.current = requestAnimationFrame(stepMobile);
      return;
    }
    const trackEl = trackRef.current;
    if (!trackEl) return;
    const vh = Math.max(1, window.innerHeight);
    const soloEndPx = Math.max(vh, trackEl.offsetHeight - 2 * vh);
    const startHold = vh * 0.25;
    const endHold = Math.max(startHold + vh * 0.5, soloEndPx - vh * 0.55);
    const maxStep = Math.max(1, chapters.length - 1);
    const norm = clampedIdx / maxStep;
    const targetScrollY = Math.round(trackEl.offsetTop + startHold + norm * (endHold - startHold));
    window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
  };

  const scrollToNextSection = () => {
    const teamEl = document.getElementById('teamSection');
    if (teamEl) {
      const targetY = Math.round(teamEl.getBoundingClientRect().top + window.scrollY);
      window.scrollTo({ top: targetY, behavior: 'smooth' });
      history.replaceState(null, '', '#teamSection');
      return;
    }
    const trackEl = trackRef.current;
    if (trackEl) {
      const fallbackY = Math.round(trackEl.offsetTop + trackEl.offsetHeight - window.innerHeight);
      window.scrollTo({ top: fallbackY, behavior: 'smooth' });
    }
  };

  return (
    <div
      className="leg-track"
      id="legacyTrack"
      ref={trackRef}
      style={{ '--leg-chapters': chapterCount }}
    >
      <section className="leg-section" id="legacySection" ref={sectionRef} aria-label="Our Legacy Video Archive">
        <div className="leg-ambient-glow" aria-hidden="true" />
        <div className="leg-shell">
          {/* Top-Left Header */}
          <header className="leg-head-left">
            <p className="leg-eyebrow">CLUB ARCHIVE</p>
            <h2 className="leg-heading">OUR LEGACY</h2>
          </header>

          {/* Bottom-Left Corner-Anchored Rotary Metallic Index Dial */}
          <aside className="leg-dial-corner" aria-label="Our Legacy rotary index dial">
            {(() => {
              const stepDeg = 18; // spacing between radial labels along the visible upper-right arc
              const pointerAngle = -42; // ~42 deg up-right where the glowing square indicator sits
              const dialRotation = pointerAngle - activeDotIndex * stepDeg;
              const tickCount = 60;

              return (
                <div className="leg-rotary-dial">
                  {/* Brushed metallic outer bezel */}
                  <div className="leg-dial-bezel" aria-hidden="true" />

                  {/* Rotating dial plate: radial ticks + radial event names */}
                  <div
                    className="leg-dial-rotor"
                    style={{ transform: `rotate(${dialRotation}deg)` }}
                  >
                    <svg className="leg-dial-ticks" viewBox="0 0 460 460" aria-hidden="true">
                      {Array.from({ length: tickCount }).map((_, i) => {
                        const a = (i / tickCount) * 360;
                        const rad = (a * Math.PI) / 180;
                        const isMajor = i % 5 === 0;
                        const r1 = isMajor ? 186 : 194;
                        const r2 = 205;
                        return (
                          <line
                            key={i}
                            x1={(230 + Math.cos(rad) * r1).toFixed(1)}
                            y1={(230 + Math.sin(rad) * r1).toFixed(1)}
                            x2={(230 + Math.cos(rad) * r2).toFixed(1)}
                            y2={(230 + Math.sin(rad) * r2).toFixed(1)}
                            stroke={isMajor ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.16)'}
                            strokeWidth={isMajor ? '1.5' : '1'}
                          />
                        );
                      })}
                    </svg>

                    {chapters.map((ch, idx) => {
                      const isActive = idx === activeDotIndex;
                      const itemAngle = idx * stepDeg;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          className={`leg-dial-spoke${isActive ? ' is-active' : ''}`}
                          style={{ transform: `rotate(${itemAngle}deg)` }}
                          aria-current={isActive ? 'true' : undefined}
                          onClick={() => jumpToPage(idx)}
                        >
                          <span className="leg-dial-label">{ch.title.toUpperCase()}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Fixed glowing square indicator notch at top-right arc */}
                  <div className="leg-dial-pointer" aria-hidden="true">
                    <span className="leg-dial-pointer-line" />
                    <span className="leg-dial-pointer-gem" />
                  </div>

                  {/* Fixed Center Hub: INDEX + 01 / 09 */}
                  <div className="leg-dial-hub" aria-live="polite">
                    <span className="leg-dial-hub-eyebrow">INDEX</span>
                    <div className="leg-dial-hub-count">
                      <span className="leg-dial-hub-cur">{String(activeDotIndex + 1).padStart(2, '0')}</span>
                      <span className="leg-dial-hub-sep">/</span>
                      <span className="leg-dial-hub-tot">{String(chapterCount).padStart(2, '0')}</span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </aside>

          <div className="leg-deck-wrap">
            <button
              type="button"
              className="leg-side-arrow leg-side-arrow--prev"
              aria-label="Previous legacy page"
              disabled={activeDotIndex <= 0}
              onClick={() => jumpToPage(activeDotIndex - 1)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            <button
              type="button"
              className="leg-side-arrow leg-side-arrow--next"
              aria-label="Next legacy page"
              disabled={activeDotIndex >= chapterCount - 1}
              onClick={() => jumpToPage(activeDotIndex + 1)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>

            <div className="leg-deck-clip">
              <div className="leg-deck" role="list">
                {chapters.map((chapter, idx) => {
                  const shouldPlayVideo =
                    isLegacyInView &&
                    !prefersReducedOrSaveData &&
                    idx === activeDotIndex;
                  const isVideoItem = chapter.media.mediaType === 'video' && Boolean(chapter.media.videoUrl);

                  return (
                    <article
                      key={chapter.id}
                      role="listitem"
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      className="leg-era-card leg-era-card--single"
                      style={{
                        '--card-bg': chapter.cardBg,
                        '--card-rim': chapter.cardRim,
                        '--card-glow': chapter.cardGlow,
                      }}
                    >
                      {/* Full Middle Section Covered by Edge-to-Edge Video */}
                      <div className="leg-stage-box">
                        <LegacyStageMedia
                          item={chapter.media}
                          shouldPlay={shouldPlayVideo}
                          soundOn={soundOn}
                        />
                      </div>

                      {/* Bottom Blur Overlay Only */}
                      <div className="leg-lower-bar">
                        <div className="leg-lower-copy">
                          <div className="leg-lower-meta">
                            <span className="leg-lower-wing">{chapter.wing}</span>
                            <span className="leg-lower-count">
                              {String(idx + 1).padStart(2, '0')} / {String(chapterCount).padStart(2, '0')}
                            </span>
                          </div>
                          <h3 className="leg-lower-title">{chapter.title}</h3>
                          <p className="leg-lower-desc">{chapter.description}</p>
                        </div>

                        {isVideoItem && (
                          <button
                            type="button"
                            className={`leg-stage-sound${soundOn ? ' is-on' : ''}`}
                            aria-pressed={soundOn}
                            aria-label={soundOn ? `Mute ${chapter.title} video` : `Unmute ${chapter.title} video`}
                            onClick={() => setSoundOn((prev) => !prev)}
                          >
                            <SoundIcon isOn={soundOn} />
                            <span>{soundOn ? 'Sound On' : 'Muted'}</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
