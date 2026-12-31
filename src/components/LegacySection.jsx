import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

const PREVIEW_LIMIT = 4;

export default function LegacySection() {
  const [customPages, setCustomPages] = useState([]);
  const [activeDotIndex, setActiveDotIndex] = useState(0);
  const [isLegacyInView, setIsLegacyInView] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const pendingJumpRef = useRef(null);
  const pendingInstantRef = useRef(false);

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
  const hasMoreBeyondPreview = chapterCount > PREVIEW_LIMIT;
  const scrollChapterCount = showAll || !hasMoreBeyondPreview ? chapterCount : PREVIEW_LIMIT;
  const remainingCount = Math.max(0, chapterCount - PREVIEW_LIMIT);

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
        const absD = Math.abs(delta);

        if (absD >= 1.25) {
          card.style.zIndex = '1';
          card.style.opacity = '0';
          card.style.visibility = 'hidden';
          card.style.pointerEvents = 'none';
          card.style.transformOrigin = '50% 50%';
          const exitSign = delta < 0 ? -1 : 1;
          card.style.transform = `perspective(1400px) translate3d(${exitSign * 98}%, 0, -260px) rotateY(${-exitSign * 42}deg) scale(0.86)`;
        } else {
          // True 3D circular orbital transition swinging smoothly around a vertical cylinder
          const angDeg = delta * 56;
          const angRad = (angDeg * Math.PI) / 180;
          const txPct = Math.sin(angRad) * 102;
          const tzPx = -(1 - Math.cos(angRad)) * 420;
          const rotY = -angDeg * 0.72;
          const sc = 1 - Math.min(absD, 1.2) * 0.085;
          const op = absD >= 1.08 ? 0 : clamp(1 - Math.pow(absD, 1.75) * 0.58, 0, 1);
          card.style.zIndex = String(50 - Math.round(absD * 14));
          card.style.opacity = op.toFixed(3);
          card.style.visibility = op > 0.01 ? 'visible' : 'hidden';
          card.style.pointerEvents = absD < 0.25 ? 'auto' : 'none';
          card.style.transformOrigin = '50% 50%';
          card.style.transform = `perspective(1400px) translate3d(${txPct.toFixed(2)}%, 0, ${tzPx.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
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
      const maxIdx = Math.max(0, scrollChapterCount - 1);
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
  }, [scrollChapterCount, applyDeckTransforms]);

  const jumpToPage = useCallback(
    (idx, forceCount, instant = false) => {
      const targetTotal = forceCount || scrollChapterCount;
      const clampedIdx = clamp(idx, 0, Math.max(0, targetTotal - 1));
      if (typeof window !== 'undefined' && window.innerWidth <= 768) {
        targetProgressRef.current = clampedIdx;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        if (instant) {
          currentProgressRef.current = clampedIdx;
          applyDeckTransforms(clampedIdx);
          return;
        }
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
      const maxStep = Math.max(1, targetTotal - 1);
      const norm = clampedIdx / maxStep;
      const targetScrollY = Math.round(trackEl.offsetTop + startHold + norm * (endHold - startHold));
      if (instant) {
        window.scrollTo({ top: targetScrollY, behavior: 'auto' });
        currentProgressRef.current = clampedIdx;
        targetProgressRef.current = clampedIdx;
        applyDeckTransforms(clampedIdx);
      } else {
        window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
      }
    },
    [scrollChapterCount, applyDeckTransforms]
  );

  // After expanding from preview (4) -> full archive (9), refresh scroll layout and keep/move cleanly to target slide
  useEffect(() => {
    if (!showAll) return;
    const raf = requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
      if (pendingJumpRef.current !== null) {
        const dest = pendingJumpRef.current;
        const instant = pendingInstantRef.current;
        pendingJumpRef.current = null;
        pendingInstantRef.current = false;
        requestAnimationFrame(() => jumpToPage(dest, chapterCount, instant));
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [showAll, chapterCount, jumpToPage]);

  // Reveal the full 4th slide in place without jumping straight to the 5th
  const handleRevealAll = () => {
    pendingJumpRef.current = PREVIEW_LIMIT - 1;
    pendingInstantRef.current = true;
    setShowAll(true);
  };

  const handleSelectChapter = (idx) => {
    if (!showAll && hasMoreBeyondPreview && idx >= PREVIEW_LIMIT) {
      pendingJumpRef.current = clamp(idx, 0, chapterCount - 1);
      pendingInstantRef.current = false;
      setShowAll(true);
      return;
    }
    jumpToPage(idx);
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

  const activeChapter = chapters[activeDotIndex] || chapters[0];
  const prevChapter = activeDotIndex > 0 ? chapters[activeDotIndex - 1] : null;
  const nextChapter = activeDotIndex < chapterCount - 1 ? chapters[activeDotIndex + 1] : null;
  const stepAngle = chapterCount > 0 ? 360 / chapterCount : 40;
  // Angle clockwise from 12 o'clock (top): aims cleanly up-right toward the cinema card
  const pointerClockDeg = 32;
  const rotorRotation = pointerClockDeg - activeDotIndex * stepAngle;
  // Circular SVG arc geometry (viewBox 0 0 400 400, center 200,200)
  const arcR = 144;
  const arcHalfDeg = 48;
  const rad = (arcHalfDeg * Math.PI) / 180;
  const arcStartX = (200 - arcR * Math.sin(rad)).toFixed(2);
  const arcEndX = (200 + arcR * Math.sin(rad)).toFixed(2);
  const arcY = (200 - arcR * Math.cos(rad)).toFixed(2);
  const arcPathD = `M ${arcStartX} ${arcY} A ${arcR} ${arcR} 0 0 1 ${arcEndX} ${arcY}`;

  // Dynamic angular half-width so every divider dot sits with equal crisp padding on BOTH sides
  const estimateHalfDeg = (title, isActive) => {
    const pxPerChar = isActive ? 7.95 : 7.35;
    const arcUnits = (title || '').length * pxPerChar + 4;
    return (arcUnits / arcR) * (180 / Math.PI) * 0.5;
  };
  const dotGapDeg = 6.8;
  const activeHalfDeg = estimateHalfDeg(activeChapter?.title, true);
  const prevHalfDeg = prevChapter ? estimateHalfDeg(prevChapter.title, false) : 0;
  const nextHalfDeg = nextChapter ? estimateHalfDeg(nextChapter.title, false) : 0;
  const prevDotDeg = pointerClockDeg - activeHalfDeg - dotGapDeg;
  const prevLabelDeg = prevDotDeg - dotGapDeg - prevHalfDeg;
  const nextDotDeg = pointerClockDeg + activeHalfDeg + dotGapDeg;
  const nextLabelDeg = nextDotDeg + dotGapDeg + nextHalfDeg;

  return (
    <div
      className="leg-track"
      id="legacyTrack"
      ref={trackRef}
      style={{ '--leg-chapters': scrollChapterCount }}
    >
      <section className="leg-section" id="legacySection" ref={sectionRef} aria-label="Our Legacy Video Archive">
        <div className="leg-ambient-glow" aria-hidden="true" />

        {/* Top-Left Stacked Editorial Masthead */}
        <header className="leg-head-left">
          <p className="leg-eyebrow">CLUB ARCHIVE</p>
          <h2 className="leg-heading">
            <span className="leg-heading-line">Our</span>
            <span className="leg-heading-serif">
              Legacy<span className="leg-heading-dot">.</span>
            </span>
          </h2>
          <span className="leg-head-rule" aria-hidden="true" />
          <p className="leg-head-sub">
            Moments from our events, fests, and workshops.
          </p>
        </header>

        {/* Bottom-Left Half-Visible Machined Titanium Rotary Dial */}
        <aside className="leg-dial-corner" aria-label="Chapter rotary dial">
          <div className="leg-dial">
            {/* Knurled machined outer flange */}
            <div className="leg-dial-knurl" aria-hidden="true" />
            <div className="leg-dial-ring" aria-hidden="true" />
            <div className="leg-dial-track-groove" aria-hidden="true" />

            {/* Subtle luminous sweep highlighting the active 38deg sector */}
            <div className="leg-dial-sector-glow" aria-hidden="true" />

            {/* Rotating outer hairline tick ring synced to activeDotIndex */}
            <div
              className="leg-dial-rotor"
              style={{ transform: `rotate(${rotorRotation}deg)` }}
            >
              {/* 72 fine precision-etched ticks */}
              {Array.from({ length: 72 }).map((_, tIdx) => (
                <span
                  key={tIdx}
                  className={`leg-dial-tick${tIdx % 6 === 0 ? ' is-major' : tIdx % 3 === 0 ? ' is-mid' : ''}`}
                  style={{ transform: `rotate(${tIdx * 5}deg)` }}
                  aria-hidden="true"
                />
              ))}
            </div>

            {/* Stationary-frame SVG ring with generous 48° orbital spacing for prev / active / next */}
            <svg
              className="leg-dial-arc-svg"
              viewBox="0 0 400 400"
              role="group"
              aria-label="Event chapters on rotary ring"
            >
              <defs>
                <path id="legDialTextArc" d={arcPathD} fill="none" />
              </defs>

              {/* Thin recessed circular guide rails framing the wider text band */}
              <circle cx="200" cy="200" r="123" className="leg-dial-guide-ring" />
              <circle cx="200" cy="200" r="165" className="leg-dial-guide-ring" />

              {/* Only 2 crisp divider dots balanced symmetrically between prev–active and active–next */}
              <circle
                cx="200"
                cy={200 - arcR}
                r="2.1"
                className={`leg-dial-sep-dot${activeDotIndex > 0 ? '' : ' is-hidden'}`}
                style={{
                  transform: `rotate(${prevDotDeg.toFixed(2)}deg)`,
                  transformOrigin: '200px 200px',
                }}
              />
              <circle
                cx="200"
                cy={200 - arcR}
                r="2.1"
                className={`leg-dial-sep-dot${activeDotIndex < chapterCount - 1 ? '' : ' is-hidden'}`}
                style={{
                  transform: `rotate(${nextDotDeg.toFixed(2)}deg)`,
                  transformOrigin: '200px 200px',
                }}
              />

              {chapters.map((ch, idx) => {
                const offsetIdx = idx - activeDotIndex;
                const isActive = offsetIdx === 0;
                const isVisible = Math.abs(offsetIdx) <= 1;
                let labelRot = pointerClockDeg;
                if (offsetIdx === -1) labelRot = prevLabelDeg;
                else if (offsetIdx === 1) labelRot = nextLabelDeg;
                else if (offsetIdx < -1) labelRot = prevLabelDeg - 42;
                else if (offsetIdx > 1) labelRot = nextLabelDeg + 42;
                return (
                  <g
                    key={ch.id}
                    className={`leg-dial-arc-item${isActive ? ' is-active' : ''}${isVisible ? '' : ' is-hidden'}`}
                    style={{
                      transform: `rotate(${labelRot.toFixed(2)}deg)`,
                      transformOrigin: '200px 200px',
                    }}
                    role="button"
                    tabIndex={isVisible ? 0 : -1}
                    aria-hidden={!isVisible}
                    aria-label={`Jump to chapter ${idx + 1}: ${ch.title}`}
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => handleSelectChapter(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectChapter(idx);
                      }
                    }}
                  >
                    {/* Invisible wide hit-band so clicking near any label selects it reliably */}
                    <path d={arcPathD} className="leg-dial-arc-hit" />
                    <text className="leg-dial-arc-text">
                      <textPath
                        href="#legDialTextArc"
                        startOffset="50%"
                        textAnchor="middle"
                        dominantBaseline="central"
                      >
                        {ch.title}
                      </textPath>
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Inner Stationary Pointer anchored on hub rim pointing OUTWARD straight at the active curved text */}
            <div
              className="leg-dial-inner-pointer"
              style={{ transform: `rotate(${pointerClockDeg}deg)` }}
              aria-hidden="true"
            >
              <span className="leg-dial-inner-tip" />
            </div>

            {/* Stationary Brushed-Metal Center Cap (readout centered in visible upper half) */}
            <div className="leg-dial-hub">
              <div className="leg-dial-hub-readout">
                <div className="leg-dial-hub-num">
                  <span className="leg-dial-hub-cur">{String(activeDotIndex + 1).padStart(2, '0')}</span>
                  <span className="leg-dial-hub-tot">/ {String(chapterCount).padStart(2, '0')}</span>
                </div>
                {activeChapter && (
                  <span className="leg-dial-hub-title">{activeChapter.title}</span>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Main Stage: Large Pure Video Card + Bottom-Attached Machined Metallic Nameplate */}
        <div className="leg-stage-shell">
          <div className="leg-deck-wrap">
            <div className="leg-deck-clip">
              <div className="leg-deck" role="list">
                {chapters.map((chapter, idx) => {
                  const shouldPlayVideo =
                    isLegacyInView &&
                    !prefersReducedOrSaveData &&
                    idx === activeDotIndex;
                  const isVideoItem = chapter.media.mediaType === 'video' && Boolean(chapter.media.videoUrl);
                  const showContinueSplit =
                    !showAll &&
                    hasMoreBeyondPreview &&
                    idx === PREVIEW_LIMIT - 1;

                  return (
                    <article
                      key={chapter.id}
                      role="listitem"
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      className="leg-era-card leg-era-card--single"
                    >
                      {/* Full-Bleed Cinema Viewport with Progressive Feathered Bottom Blur */}
                      <div className={`leg-stage-box${showContinueSplit ? ' has-continue-split' : ''}`}>
                        <LegacyStageMedia
                          item={chapter.media}
                          shouldPlay={shouldPlayVideo}
                          soundOn={soundOn}
                        />

                        {/* Masked bottom-to-top progressive blur + seamless shadow scrim (zero hard line!) */}
                        <div className="leg-overlay-blur" aria-hidden="true" />
                        <div className="leg-overlay-scrim" aria-hidden="true" />

                        <div className="leg-overlay-content">
                          <div className="leg-overlay-copy">
                            <h3 className="leg-lower-title">{chapter.title}</h3>
                            <p className="leg-lower-desc">{chapter.description}</p>
                          </div>

                          {!showContinueSplit && (
                            <div className="leg-controls">
                              {isVideoItem && (
                                <button
                                  type="button"
                                  className={`leg-stage-sound${soundOn ? ' is-on' : ''}`}
                                  aria-pressed={soundOn}
                                  aria-label={soundOn ? `Mute ${chapter.title} video` : `Unmute ${chapter.title} video`}
                                  onClick={() => setSoundOn((prev) => !prev)}
                                >
                                  <SoundIcon isOn={soundOn} />
                                  <span>{soundOn ? 'Sound' : 'Muted'}</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Half-video / half-dark "Continue viewing" gate after the 4th slide */}
                        {hasMoreBeyondPreview && idx === PREVIEW_LIMIT - 1 && (
                          <button
                            type="button"
                            className={`leg-continue-split${showAll ? ' is-dismissed' : ''}`}
                            tabIndex={showAll ? -1 : 0}
                            aria-hidden={showAll}
                            aria-label={`Continue viewing ${remainingCount} more legacy events`}
                            onClick={handleRevealAll}
                          >
                            <span className="leg-continue-inner">
                              <span className="leg-continue-eyebrow">
                                {remainingCount} more in archive
                              </span>
                              <span className="leg-continue-title">Continue viewing</span>
                              <span className="leg-continue-arrow" aria-hidden="true">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M5 12h14" />
                                  <path d="M13 5l7 7-7 7" />
                                </svg>
                              </span>
                              <span className="leg-continue-hint">
                                Keep scrolling to skip ahead
                              </span>
                            </span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {/* Stationary Prev / Next buttons centered on the left & right card edges */}
            <button
              type="button"
              className="leg-nav-btn leg-edge-btn is-prev"
              aria-label="Previous legacy chapter"
              disabled={activeDotIndex <= 0}
              onClick={() => handleSelectChapter(activeDotIndex - 1)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              className="leg-nav-btn leg-edge-btn is-next"
              aria-label="Next legacy chapter"
              disabled={activeDotIndex >= chapterCount - 1}
              onClick={() => handleSelectChapter(activeDotIndex + 1)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>

            {/* Mobile compact chapter dots */}
            <div className="leg-mobile-dots" aria-label="Chapter selector">
              {chapters.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  className={`leg-mobile-dot${idx === activeDotIndex ? ' is-active' : ''}`}
                  aria-label={`Chapter ${idx + 1}: ${ch.title}`}
                  onClick={() => handleSelectChapter(idx)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom-right small circular down-arrow to jump to next section once user chose "Continue viewing" */}
        {showAll && (
          <button
            type="button"
            className="leg-skip-next-btn"
            aria-label="Scroll to next section"
            title="Skip to Meet The Team"
            onClick={scrollToNextSection}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 5v14" />
              <path d="M5 12l7 7 7-7" />
            </svg>
          </button>
        )}
      </section>
    </div>
  );
}
