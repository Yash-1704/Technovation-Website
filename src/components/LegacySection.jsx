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
      const visible = intersecting && !styleHidden;
      setIsLegacyInView(visible);
      document.body.classList.toggle('in-legacy-section', visible);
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
      document.body.classList.remove('in-legacy-section');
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

          {/* Bottom-Left Corner-Anchored Half-Hidden Tech Dial */}
          <aside className="leg-dial-corner" aria-label="Our Legacy rotary index dial">
            {(() => {
              const r = 332;
              const polar = (rad, deg) => [
                (rad * Math.cos((deg * Math.PI) / 180)).toFixed(2),
                (rad * Math.sin((deg * Math.PI) / 180)).toFixed(2),
              ];
              const [sx, sy] = polar(r, -82);
              const [ex, ey] = polar(r, -8);
              const arcPath = `M${sx} ${sy}A${r} ${r} 0 0 1 ${ex} ${ey}`;

              return (
                <div className="leg-tech-dial">
                  <svg
                    className="leg-tech-dial-svg"
                    viewBox="-20 -400 460 460"
                    role="img"
                    aria-label="Event index dial"
                  >
                    <defs>
                      <linearGradient id="legDialMetal" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#f4f6f9" />
                        <stop offset="0.45" stopColor="#4a515c" />
                        <stop offset="0.7" stopColor="#cfd5df" />
                        <stop offset="1" stopColor="#171a20" />
                      </linearGradient>
                      <radialGradient id="legDialCore">
                        <stop offset="0" stopColor="#f4f6f9" />
                        <stop offset="0.3" stopColor="#8492a9" />
                        <stop offset="0.65" stopColor="#171a20" />
                        <stop offset="1" stopColor="#0b0c10" />
                      </radialGradient>
                      <path id="legDialTrack" fill="none" d={arcPath} />
                    </defs>

                    {/* Outer metallic ring */}
                    <circle r="385" fill="#0b0c10" stroke="url(#legDialMetal)" strokeWidth="14" />

                    {/* Concentric rotating dashed tech rings */}
                    <circle
                      r="265"
                      fill="none"
                      stroke="url(#legDialMetal)"
                      strokeWidth="42"
                      strokeDasharray="34 9"
                      className={prefersReducedOrSaveData ? '' : 'leg-dial-spin-slow'}
                    />
                    <circle
                      r="222"
                      fill="none"
                      stroke="#8492a9"
                      strokeWidth="10"
                      strokeDasharray="90 22 12 22"
                      className={prefersReducedOrSaveData ? '' : 'leg-dial-spin-rev'}
                    />
                    <circle
                      r="188"
                      fill="none"
                      stroke="url(#legDialMetal)"
                      strokeWidth="24"
                      strokeDasharray="6 7"
                      className={prefersReducedOrSaveData ? '' : 'leg-dial-spin-med'}
                    />

                    {/* Glowing core */}
                    <circle r="150" fill="url(#legDialCore)" />

                    {/* Sweeping radar beam */}
                    <path
                      d="M60 0L296 -12V12Z"
                      fill="#8492a9"
                      opacity="0.28"
                      transform="rotate(-42)"
                    />

                    {/* Curved active event name along the arc (one visible at a time, no overlap) */}
                    {chapters.map((ch, idx) => {
                      const isActive = idx === activeDotIndex;
                      if (!isActive) return null;

                      const labelText = ch.title.toUpperCase();
                      const activeFontSize = Math.min(28, Math.max(15, Math.round(300 / Math.max(labelText.length, 8))));

                      return (
                        <g
                          key={ch.id}
                          style={{ cursor: 'pointer' }}
                          onClick={() => jumpToPage(idx)}
                          role="button"
                          tabIndex={0}
                          aria-label={`Current event: ${ch.title}`}
                          aria-current="true"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              jumpToPage(idx);
                            }
                          }}
                        >
                          <text
                            textAnchor="middle"
                            fill="#f4f6f9"
                            fontSize={activeFontSize}
                            fontWeight={800}
                            letterSpacing="1"
                            style={{
                              filter: 'drop-shadow(0 0 8px rgba(207, 213, 223, 0.65))',
                            }}
                          >
                            <textPath href="#legDialTrack" startOffset="50%">
                              {labelText}
                            </textPath>
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              );
            })()}
          </aside>

          <div className="leg-deck-wrap">
            {/* Hacker-style HUD Frame & Corner Brackets */}
            <div className="leg-hud-frame" aria-hidden="true">
              <span className="leg-hud-corner leg-hud-corner--tl" />
              <span className="leg-hud-corner leg-hud-corner--tr" />
              <span className="leg-hud-corner leg-hud-corner--bl" />
              <span className="leg-hud-corner leg-hud-corner--br" />
            </div>
            <div className="leg-hud-badge" aria-hidden="true">
              <span>&gt; LEGACY_FEED // ACCESS GRANTED </span>
              <span className="leg-hud-cursor">_</span>
            </div>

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
