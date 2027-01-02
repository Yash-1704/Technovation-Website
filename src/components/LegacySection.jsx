import { memo, startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LEGACY_CHAPTERS } from '../constants/legacy';
import { usesStackedSections } from '../engine/sectionLayout';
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

const CUSTOM_CARD_GRADE = {
  cardBg:
    'radial-gradient(ellipse 75% 58% at 72% 14%, rgba(146, 153, 163, 0.24) 0%, transparent 66%), radial-gradient(ellipse 46% 42% at 14% 82%, rgba(124, 135, 152, 0.14) 0%, transparent 64%), linear-gradient(155deg, #171214 0%, #0e0c10 58%, #070609 100%)',
  cardRim: 'rgba(182, 187, 194, 0.72)',
  cardGlow: 'rgba(146, 153, 163, 0.28)',
};

const PREVIEW_LIMIT = 4;
const POINTER_CLOCK_DEG = 32;
const ARC_R = 144;
const ARC_HALF_DEG = 48;
const ARC_RAD = (ARC_HALF_DEG * Math.PI) / 180;
const ARC_START_X = (200 - ARC_R * Math.sin(ARC_RAD)).toFixed(2);
const ARC_END_X = (200 + ARC_R * Math.sin(ARC_RAD)).toFixed(2);
const ARC_Y = (200 - ARC_R * Math.cos(ARC_RAD)).toFixed(2);
const ARC_PATH_D = `M ${ARC_START_X} ${ARC_Y} A ${ARC_R} ${ARC_R} 0 0 1 ${ARC_END_X} ${ARC_Y}`;
const DOT_GAP_DEG = 6.8;
const ORIGIN_STYLE_200 = { transformOrigin: '200px 200px' };
const INNER_POINTER_STYLE = { transform: `rotate(${POINTER_CLOCK_DEG}deg)` };

function estimateHalfDeg(title, isActive) {
  const pxPerChar = isActive ? 7.95 : 7.35;
  const arcUnits = (title || '').length * pxPerChar + 4;
  return (arcUnits / ARC_R) * (180 / Math.PI) * 0.5;
}

const DIAL_TICKS = Array.from({ length: 72 }, (_, tIdx) => (
  <span
    key={tIdx}
    className={`leg-dial-tick${tIdx % 6 === 0 ? ' is-major' : tIdx % 3 === 0 ? ' is-mid' : ''}`}
    style={{ transform: `rotate(${tIdx * 5}deg)` }}
    aria-hidden="true"
  />
));

const SOUND_ON_SVG = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fillOpacity="0.22" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </svg>
);

const SOUND_OFF_SVG = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="23" y1="9" x2="17" y2="15" />
    <line x1="17" y1="9" x2="23" y2="15" />
  </svg>
);

const PREV_ARROW_SVG = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 18l-6-6 6-6" />
  </svg>
);

const NEXT_ARROW_SVG = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 18l6-6-6-6" />
  </svg>
);

const CONTINUE_ARROW_SVG = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14" />
    <path d="M13 5l7 7-7 7" />
  </svg>
);

const SKIP_NEXT_SVG = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 5v14" />
    <path d="M5 12l7 7 7-7" />
  </svg>
);

const LEGACY_MASTHEAD = (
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
);

const LegacyStageMedia = memo(function LegacyStageMedia({
  item,
  shouldMountVideo,
  shouldPlay,
  soundOn,
  volume,
}) {
  const videoRef = useRef(null);
  const isVideo = item.mediaType === 'video' && Boolean(item.videoUrl);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isVideo) return;
    video.volume = Math.max(0, Math.min(1, volume));
    video.muted = !shouldPlay || !soundOn || volume === 0;
  }, [volume, shouldPlay, soundOn, isVideo, item.videoUrl]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !isVideo) return;
    vid.muted = !(shouldPlay && soundOn) || volume === 0;
    if (shouldPlay) {
      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // If browser blocks unmuted playback on card switch before gesture, fall back smoothly to muted
          vid.muted = true;
          const retry = vid.play();
          if (retry && typeof retry.catch === 'function') retry.catch(() => {});
        });
      }
    } else if (!vid.paused) {
      vid.pause();
    }
  }, [shouldMountVideo, shouldPlay, soundOn, isVideo, item.videoUrl]);

  // Release hardware video decoder and media buffer cleanly when unmounting inactive video
  useEffect(() => {
    if (!shouldMountVideo || !isVideo) return undefined;
    const vid = videoRef.current;
    return () => {
      if (!vid) return;
      try {
        vid.pause();
        if (vid.hasAttribute('src')) {
          vid.removeAttribute('src');
          vid.load();
        }
      } catch {
        // Ignore teardown exceptions
      }
    };
  }, [shouldMountVideo, isVideo, item.videoUrl]);

  return (
    <div className="leg-stage-frame">
      {isVideo ? (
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
          {shouldMountVideo && (
            <video
              ref={videoRef}
              src={item.videoUrl}
              poster={item.src}
              muted={!(shouldPlay && soundOn)}
              loop
              playsInline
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
});

const LegacyCard = memo(function LegacyCard({
  chapter,
  idx,
  shouldMountVideo,
  shouldPlayVideo,
  soundOn,
  volume,
  showContinueSplit,
  isContinueGateCard,
  showAll,
  remainingCount,
  registerCardRef,
  onToggleSound,
  onVolumeChange,
  onRevealAll,
}) {
  const isVideoItem = chapter.media.mediaType === 'video' && Boolean(chapter.media.videoUrl);

  const setRef = useCallback(
    (el) => {
      registerCardRef(idx, el);
    },
    [registerCardRef, idx]
  );

  return (
    <div
      role="listitem"
      ref={setRef}
      className="leg-era-card leg-era-card--single"
    >
      {/* Full-Bleed Cinema Viewport with Progressive Feathered Bottom Blur */}
      <div className={`leg-stage-box${showContinueSplit ? ' has-continue-split' : ''}`}>
        <LegacyStageMedia
          item={chapter.media}
          shouldMountVideo={shouldMountVideo}
          shouldPlay={shouldPlayVideo}
          soundOn={soundOn}
          volume={volume}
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
                  onClick={onToggleSound}
                >
                  {soundOn ? SOUND_ON_SVG : SOUND_OFF_SVG}
                  <span>{soundOn ? 'Sound' : 'Muted'}</span>
                </button>
              )}
              {isVideoItem && soundOn && (
                <label className="leg-volume-control">
                  <span className="leg-volume-label">Volume</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={volume}
                    aria-label={`${chapter.title} video volume`}
                    onInput={(event) => onVolumeChange(Number(event.currentTarget.value))}
                    onChange={(event) => onVolumeChange(Number(event.currentTarget.value))}
                  />
                  <span className="leg-volume-value">{Math.round(volume * 100)}%</span>
                </label>
              )}
            </div>
          )}
        </div>

        {/* Half-video / half-dark "Continue viewing" gate after the 4th slide */}
        {isContinueGateCard && (
          <button
            type="button"
            className={`leg-continue-split${showAll ? ' is-dismissed' : ''}`}
            tabIndex={showAll ? -1 : 0}
            aria-hidden={showAll}
            aria-label={`Continue viewing ${remainingCount} more legacy events`}
            onClick={onRevealAll}
          >
            <span className="leg-continue-inner">
              <span className="leg-continue-eyebrow">
                {remainingCount} more in archive
              </span>
              <span className="leg-continue-title">Continue viewing</span>
              <span className="leg-continue-arrow" aria-hidden="true">
                {CONTINUE_ARROW_SVG}
              </span>
              <span className="leg-continue-hint">
                Keep scrolling to skip ahead
              </span>
            </span>
          </button>
        )}
      </div>
    </div>
  );
});

const LegacyRotaryDial = memo(function LegacyRotaryDial({
  chapters,
  activeDotIndex,
  onSelectChapter,
}) {
  const chapterCount = chapters.length;
  const activeChapter = chapters[activeDotIndex] || chapters[0];
  const prevChapter = activeDotIndex > 0 ? chapters[activeDotIndex - 1] : null;
  const nextChapter = activeDotIndex < chapterCount - 1 ? chapters[activeDotIndex + 1] : null;
  const stepAngle = chapterCount > 0 ? 360 / chapterCount : 40;
  const rotorRotation = POINTER_CLOCK_DEG - activeDotIndex * stepAngle;

  const activeHalfDeg = estimateHalfDeg(activeChapter?.title, true);
  const prevHalfDeg = prevChapter ? estimateHalfDeg(prevChapter.title, false) : 0;
  const nextHalfDeg = nextChapter ? estimateHalfDeg(nextChapter.title, false) : 0;
  const prevDotDeg = POINTER_CLOCK_DEG - activeHalfDeg - DOT_GAP_DEG;
  const prevLabelDeg = prevDotDeg - DOT_GAP_DEG - prevHalfDeg;
  const nextDotDeg = POINTER_CLOCK_DEG + activeHalfDeg + DOT_GAP_DEG;
  const nextLabelDeg = nextDotDeg + DOT_GAP_DEG + nextHalfDeg;

  const rotorStyle = useMemo(
    () => ({ transform: `rotate(${rotorRotation}deg)` }),
    [rotorRotation]
  );
  const prevDotStyle = useMemo(
    () => ({ ...ORIGIN_STYLE_200, transform: `rotate(${prevDotDeg.toFixed(2)}deg)` }),
    [prevDotDeg]
  );
  const nextDotStyle = useMemo(
    () => ({ ...ORIGIN_STYLE_200, transform: `rotate(${nextDotDeg.toFixed(2)}deg)` }),
    [nextDotDeg]
  );

  return (
    <aside className="leg-dial-corner" aria-label="Chapter rotary dial">
      <div className="leg-dial">
        {/* Knurled machined outer flange */}
        <div className="leg-dial-knurl" aria-hidden="true" />
        <div className="leg-dial-ring" aria-hidden="true" />
        <div className="leg-dial-track-groove" aria-hidden="true" />

        {/* Subtle luminous sweep highlighting the active 38deg sector */}
        <div className="leg-dial-sector-glow" aria-hidden="true" />

        {/* Rotating outer hairline tick ring synced to activeDotIndex */}
        <div className="leg-dial-rotor" style={rotorStyle}>
          {DIAL_TICKS}
        </div>

        {/* Stationary-frame SVG ring with generous 48° orbital spacing for prev / active / next */}
        <svg
          className="leg-dial-arc-svg"
          viewBox="0 0 400 400"
          role="group"
          aria-label="Event chapters on rotary ring"
        >
          <defs>
            <path id="legDialTextArc" d={ARC_PATH_D} fill="none" />
          </defs>

          {/* Thin recessed circular guide rails framing the wider text band */}
          <circle cx="200" cy="200" r="123" className="leg-dial-guide-ring" />
          <circle cx="200" cy="200" r="165" className="leg-dial-guide-ring" />

          {/* Only 2 crisp divider dots balanced symmetrically between prev–active and active–next */}
          <circle
            cx="200"
            cy={200 - ARC_R}
            r="2.1"
            className={`leg-dial-sep-dot${activeDotIndex > 0 ? '' : ' is-hidden'}`}
            style={prevDotStyle}
          />
          <circle
            cx="200"
            cy={200 - ARC_R}
            r="2.1"
            className={`leg-dial-sep-dot${activeDotIndex < chapterCount - 1 ? '' : ' is-hidden'}`}
            style={nextDotStyle}
          />

          {chapters.map((ch, idx) => {
            const offsetIdx = idx - activeDotIndex;
            const isActive = offsetIdx === 0;
            const isVisible = Math.abs(offsetIdx) <= 1;
            let labelRot = POINTER_CLOCK_DEG;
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
                onClick={() => onSelectChapter(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectChapter(idx);
                  }
                }}
              >
                {/* Invisible wide hit-band so clicking near any label selects it reliably */}
                <path d={ARC_PATH_D} className="leg-dial-arc-hit" />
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
          style={INNER_POINTER_STYLE}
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
  );
});

const LegacyMobileDots = memo(function LegacyMobileDots({
  chapters,
  activeDotIndex,
  onSelectChapter,
}) {
  return (
    <div className="leg-mobile-dots" aria-label="Chapter selector">
      {chapters.map((ch, idx) => (
        <button
          key={ch.id}
          type="button"
          className={`leg-mobile-dot${idx === activeDotIndex ? ' is-active' : ''}`}
          aria-label={`Chapter ${idx + 1}: ${ch.title}`}
          onClick={() => onSelectChapter(idx)}
        />
      ))}
    </div>
  );
});

function LegacySection() {
  const [customPages, setCustomPages] = useState([]);
  const [activeDotIndex, setActiveDotIndex] = useState(0);
  const [isLegacyInView, setIsLegacyInView] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [prefersReducedOrSaveData, setPrefersReducedOrSaveData] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [showAll, setShowAll] = useState(false);

  const pendingJumpRef = useRef(null);
  const pendingInstantRef = useRef(false);

  const trackRef = useRef(null);
  const sectionRef = useRef(null);
  const cardRefs = useRef([]);
  const cardStyleCacheRef = useRef([]);
  const currentProgressRef = useRef(0);
  const targetProgressRef = useRef(0);
  const rafRef = useRef(0);
  const isNearViewRef = useRef(false);
  const isTabVisibleRef = useRef(true);
  const reducedMotionRef = useRef(false);
  const layoutCacheRef = useRef({
    trackTop: 0,
    trackHeight: 1,
    vh: 1,
    startHold: 0,
    endHold: 1,
    isMobile: false,
  });

  // SSR-safe reduced-motion / Save-Data & tab-visibility tracking
  useEffect(() => {
    const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const syncMotionPref = () => {
      const reduced = Boolean(mq && mq.matches);
      const saveData = Boolean(navigator.connection && navigator.connection.saveData);
      reducedMotionRef.current = reduced;
      setPrefersReducedOrSaveData(reduced || saveData);
    };
    const syncTab = () => {
      const vis = !document.hidden;
      isTabVisibleRef.current = vis;
      setIsTabVisible(vis);
    };
    syncMotionPref();
    syncTab();
    if (mq && typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', syncMotionPref);
    }
    document.addEventListener('visibilitychange', syncTab);
    return () => {
      if (mq && typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', syncMotionPref);
      }
      document.removeEventListener('visibilitychange', syncTab);
    };
  }, []);

  // Only decode/loop/play sound on the active card while #legacySection is in view
  useEffect(() => {
    const trackEl = trackRef.current;
    const secEl = sectionRef.current;
    if (!trackEl || !secEl) return undefined;

    let intersecting = false;
    let lastVisible = null;
    const syncVisibility = () => {
      const styleHidden = secEl.style.visibility === 'hidden' || secEl.style.opacity === '0';
      const visible = intersecting && !styleHidden;
      if (visible === lastVisible) return;
      lastVisible = visible;
      secEl.classList.toggle('is-offscreen', !visible);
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
        if (alive) {
          setCustomPages((prev) => (prev.length === 0 ? prev : []));
        }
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

  const chapters = useMemo(
    () => (customPages.length === 0 ? LEGACY_CHAPTERS : [...LEGACY_CHAPTERS, ...customPages]),
    [customPages]
  );
  const chapterCount = chapters.length;
  const hasMoreBeyondPreview = chapterCount > PREVIEW_LIMIT;
  const scrollChapterCount = showAll || !hasMoreBeyondPreview ? chapterCount : PREVIEW_LIMIT;
  const remainingCount = Math.max(0, chapterCount - PREVIEW_LIMIT);

  const registerCardRef = useCallback((idx, el) => {
    cardRefs.current[idx] = el;
    if (!el) {
      cardStyleCacheRef.current[idx] = null;
    }
  }, []);

  const applyDeckTransforms = useCallback(
    (progressVal) => {
      const count = chapters.length;
      const p = clamp(progressVal, 0, Math.max(0, count - 1));
      const roundedActive = clamp(Math.round(p), 0, Math.max(0, count - 1));

      startTransition(() => {
        setActiveDotIndex((prev) => (prev === roundedActive ? prev : roundedActive));
      });

      const cacheArr = cardStyleCacheRef.current;
      for (let i = 0; i < count; i += 1) {
        const card = cardRefs.current[i];
        if (!card) continue;
        let cached = cacheArr[i];
        if (!cached) {
          cached = {
            originSet: false,
            zIndex: '',
            opacity: '',
            visibility: '',
            pointerEvents: '',
            transform: '',
          };
          cacheArr[i] = cached;
        }
        if (!cached.originSet) {
          card.style.transformOrigin = '50% 50%';
          cached.originSet = true;
        }

        const delta = i - p;
        const absD = Math.abs(delta);
        let zIndex;
        let opacity;
        let visibility;
        let pointerEvents;
        let transform;

        if (absD >= 1.25) {
          const exitSign = delta < 0 ? -1 : 1;
          zIndex = '1';
          opacity = '0';
          visibility = 'hidden';
          pointerEvents = 'none';
          transform = `perspective(1400px) translate3d(${exitSign * 98}%, 0, -260px) rotateY(${-exitSign * 42}deg) scale(0.86)`;
        } else {
          // True 3D circular orbital transition swinging smoothly around a vertical cylinder
          const angDeg = delta * 56;
          const angRad = (angDeg * Math.PI) / 180;
          const txPct = Math.sin(angRad) * 102;
          const tzPx = -(1 - Math.cos(angRad)) * 420;
          const rotY = -angDeg * 0.72;
          const sc = 1 - Math.min(absD, 1.2) * 0.085;
          const op = absD >= 1.08 ? 0 : clamp(1 - Math.pow(absD, 1.75) * 0.58, 0, 1);
          zIndex = String(50 - Math.round(absD * 14));
          opacity = op.toFixed(3);
          visibility = op > 0.01 ? 'visible' : 'hidden';
          pointerEvents = absD < 0.25 ? 'auto' : 'none';
          transform = `perspective(1400px) translate3d(${txPct.toFixed(2)}%, 0, ${tzPx.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
        }

        if (cached.zIndex !== zIndex) {
          cached.zIndex = zIndex;
          card.style.zIndex = zIndex;
        }
        if (cached.opacity !== opacity) {
          cached.opacity = opacity;
          card.style.opacity = opacity;
        }
        if (cached.visibility !== visibility) {
          cached.visibility = visibility;
          card.style.visibility = visibility;
        }
        if (cached.pointerEvents !== pointerEvents) {
          cached.pointerEvents = pointerEvents;
          card.style.pointerEvents = pointerEvents;
        }
        if (cached.transform !== transform) {
          cached.transform = transform;
          card.style.transform = transform;
        }
      }
    },
    [chapters.length]
  );

  const updateLayoutCache = useCallback(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return;
    const vh = Math.max(1, window.innerHeight);
    const rect = trackEl.getBoundingClientRect();
    const trackTop = Math.round(rect.top + window.scrollY);
    const trackHeight = trackEl.offsetHeight;
    const soloEndPx = Math.max(vh, trackHeight - 2 * vh);
    const startHold = vh * 0.25;
    const endHold = Math.max(startHold + vh * 0.5, soloEndPx - vh * 0.55);
    layoutCacheRef.current = {
      trackTop,
      trackHeight,
      vh,
      startHold,
      endHold,
      isMobile: usesStackedSections(),
    };
  }, []);

  useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return undefined;

    const computeScrollTarget = () => {
      const lc = layoutCacheRef.current;
      if (lc.isMobile) return;
      const scrolledPx = clamp(window.scrollY - lc.trackTop, 0, lc.trackHeight);
      const norm = clamp((scrolledPx - lc.startHold) / Math.max(1, lc.endHold - lc.startHold), 0, 1);
      const maxIdx = Math.max(0, scrollChapterCount - 1);
      const continuous = norm * maxIdx;
      const whole = Math.floor(continuous);
      const frac = continuous - whole;
      targetProgressRef.current = Math.min(maxIdx, whole + easeStepWithDwell(frac));
    };

    let lastFrame = 0;
    const tick = (now) => {
      rafRef.current = 0;
      if (!isNearViewRef.current || !isTabVisibleRef.current) return;
      const cur = currentProgressRef.current;
      const target = targetProgressRef.current;
      const dt = lastFrame ? Math.min(64, now - lastFrame) : 1000 / 60;
      lastFrame = now;
      const next = reducedMotionRef.current ? target : cur + (target - cur) * (1 - Math.exp(-dt / 52));
      if (Math.abs(target - next) < 0.0005) {
        lastFrame = 0;
        currentProgressRef.current = target;
        applyDeckTransforms(target);
        return;
      }
      currentProgressRef.current = next;
      applyDeckTransforms(next);
      rafRef.current = requestAnimationFrame(tick);
    };

    const kick = () => {
      if (layoutCacheRef.current.isMobile || !isNearViewRef.current || !isTabVisibleRef.current) return;
      computeScrollTarget();
      if (reducedMotionRef.current) {
        currentProgressRef.current = targetProgressRef.current;
        applyDeckTransforms(currentProgressRef.current);
        return;
      }
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const onResize = () => {
      updateLayoutCache();
      computeScrollTarget();
      if (!layoutCacheRef.current.isMobile) {
        currentProgressRef.current = targetProgressRef.current;
        applyDeckTransforms(currentProgressRef.current);
      }
    };

    const onVisChange = () => {
      if (!document.hidden && isNearViewRef.current) {
        kick();
      } else if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };

    updateLayoutCache();
    computeScrollTarget();
    currentProgressRef.current = targetProgressRef.current;
    applyDeckTransforms(currentProgressRef.current);

    // Pause scroll-physics work when far offscreen, wake & refresh layout cache before entering
    const nearIo = new IntersectionObserver(
      (entries) => {
        const near = entries.some((e) => e.isIntersecting);
        isNearViewRef.current = near;
        if (near) {
          updateLayoutCache();
          computeScrollTarget();
          currentProgressRef.current = targetProgressRef.current;
          applyDeckTransforms(currentProgressRef.current);
        } else if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
      },
      { rootMargin: '400px 0px' }
    );
    nearIo.observe(trackEl);

    let fontsAlive = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!fontsAlive) return;
        updateLayoutCache();
        computeScrollTarget();
      });
    }

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      fontsAlive = false;
      nearIo.disconnect();
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisChange);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [scrollChapterCount, applyDeckTransforms, updateLayoutCache]);

  const jumpToPage = useCallback(
    (idx, forceCount, instant = false) => {
      const targetTotal = forceCount || scrollChapterCount;
      const clampedIdx = clamp(idx, 0, Math.max(0, targetTotal - 1));
      if (usesStackedSections()) {
        targetProgressRef.current = clampedIdx;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        if (instant) {
          currentProgressRef.current = clampedIdx;
          applyDeckTransforms(clampedIdx);
          return;
        }
        const stepMobile = () => {
          rafRef.current = 0;
          if (!isTabVisibleRef.current) return;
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
      updateLayoutCache();
      const lc = layoutCacheRef.current;
      if (!trackRef.current) return;
      const maxStep = Math.max(1, targetTotal - 1);
      const norm = clampedIdx / maxStep;
      const targetScrollY = Math.round(lc.trackTop + lc.startHold + norm * (lc.endHold - lc.startHold));
      if (instant) {
        window.scrollTo({ top: targetScrollY, behavior: 'auto' });
        currentProgressRef.current = clampedIdx;
        targetProgressRef.current = clampedIdx;
        applyDeckTransforms(clampedIdx);
      } else {
        window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
      }
    },
    [scrollChapterCount, applyDeckTransforms, updateLayoutCache]
  );

  // After expanding from preview (4) -> full archive (9), refresh scroll layout and keep/move cleanly to target slide
  useEffect(() => {
    if (!showAll) return undefined;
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
  const handleRevealAll = useCallback(() => {
    pendingJumpRef.current = PREVIEW_LIMIT - 1;
    pendingInstantRef.current = true;
    setShowAll(true);
  }, []);

  const handleSelectChapter = useCallback(
    (idx) => {
      if (!showAll && hasMoreBeyondPreview && idx >= PREVIEW_LIMIT) {
        pendingJumpRef.current = clamp(idx, 0, chapterCount - 1);
        pendingInstantRef.current = false;
        setShowAll(true);
        return;
      }
      jumpToPage(idx);
    },
    [showAll, hasMoreBeyondPreview, chapterCount, jumpToPage]
  );

  const handlePrev = useCallback(() => {
    handleSelectChapter(activeDotIndex - 1);
  }, [handleSelectChapter, activeDotIndex]);

  const handleNext = useCallback(() => {
    handleSelectChapter(activeDotIndex + 1);
  }, [handleSelectChapter, activeDotIndex]);

  const handleToggleSound = useCallback(() => {
    setSoundOn((prev) => !prev);
  }, []);

  const handleVolumeChange = useCallback((nextVolume) => {
    const safeVolume = Math.max(0, Math.min(1, nextVolume));
    setVolume(safeVolume);
    const activeVideo = cardRefs.current[activeDotIndex]?.querySelector('.leg-stage-video');
    if (activeVideo instanceof HTMLVideoElement) {
      activeVideo.volume = safeVolume;
      activeVideo.muted = safeVolume === 0;
    }
  }, [activeDotIndex]);

  const trackStyle = useMemo(
    () => ({ '--leg-chapters': scrollChapterCount }),
    [scrollChapterCount]
  );

  return (
    <div
      className="leg-track"
      id="legacyTrack"
      ref={trackRef}
      style={trackStyle}
    >
      <section className="leg-section" id="legacySection" ref={sectionRef} aria-label="Our Legacy Video Archive">
        <div className="leg-ambient-glow" aria-hidden="true" />

        {/* Top-Left Stacked Editorial Masthead */}
        {LEGACY_MASTHEAD}

        {/* Bottom-Left Half-Visible Machined Titanium Rotary Dial */}
        <LegacyRotaryDial
          chapters={chapters}
          activeDotIndex={activeDotIndex}
          onSelectChapter={handleSelectChapter}
        />

        {/* Main Stage: Large Pure Video Card + Bottom-Attached Machined Metallic Nameplate */}
        <div className="leg-stage-shell">
          <div className="leg-deck-wrap">
            <div className="leg-deck-clip">
              <div className="leg-deck" role="list">
                {chapters.map((chapter, idx) => {
                  const isActive = idx === activeDotIndex;
                  const shouldMountVideo =
                    isActive && isLegacyInView && !prefersReducedOrSaveData;
                  const shouldPlayVideo = shouldMountVideo && isTabVisible;
                  const isContinueGateCard = hasMoreBeyondPreview && idx === PREVIEW_LIMIT - 1;
                  const showContinueSplit = !showAll && isContinueGateCard;

                  return (
                    <LegacyCard
                      key={chapter.id}
                      chapter={chapter}
                      idx={idx}
                      shouldMountVideo={shouldMountVideo}
                      shouldPlayVideo={shouldPlayVideo}
                      soundOn={isActive ? soundOn : false}
                      volume={volume}
                      showContinueSplit={showContinueSplit}
                      isContinueGateCard={isContinueGateCard}
                      showAll={showAll}
                      remainingCount={remainingCount}
                      registerCardRef={registerCardRef}
                      onToggleSound={handleToggleSound}
                      onVolumeChange={handleVolumeChange}
                      onRevealAll={handleRevealAll}
                    />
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
              onClick={handlePrev}
            >
              {PREV_ARROW_SVG}
            </button>
            <button
              type="button"
              className="leg-nav-btn leg-edge-btn is-next"
              aria-label="Next legacy chapter"
              disabled={activeDotIndex >= chapterCount - 1}
              onClick={handleNext}
            >
              {NEXT_ARROW_SVG}
            </button>

            {/* Mobile compact chapter dots */}
            <LegacyMobileDots
              chapters={chapters}
              activeDotIndex={activeDotIndex}
              onSelectChapter={handleSelectChapter}
            />
          </div>
        </div>

        {/* Bottom-right small circular down-arrow to jump to next section once user chose "Continue viewing" */}
        {showAll && (
          <a
            href="#teamSection"
            className="leg-skip-next-btn"
            aria-label="Skip to Team"
            title="Skip to Meet The Team"
          >
            {SKIP_NEXT_SVG}
          </a>
        )}
      </section>
    </div>
  );
}

export default memo(LegacySection);
