import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * Watermark-free liquid-chrome sculpted star inspired by 3D silver blob ornaments.
 */
export const ChromeStarSvg = memo(function ChromeStarSvg({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 220 220"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="chromeBase" cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#f8fbff" />
          <stop offset="28%" stopColor="#94a3b8" />
          <stop offset="56%" stopColor="#0f172a" />
          <stop offset="82%" stopColor="#8791a0" />
          <stop offset="100%" stopColor="#e0f2fe" />
        </radialGradient>
        <linearGradient id="chromeRim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#7c8798" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#f8fafc" stopOpacity="0.92" />
        </linearGradient>
        <radialGradient id="chromeSpec" cx="34%" cy="28%" r="40%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#bfdbfe" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <path
        d="M110 14 C122 14 132 56 141 71 C150 85 198 74 205 88 C212 102 169 124 166 140 C163 156 196 195 182 204 C168 214 133 176 110 176 C87 176 52 214 38 204 C24 195 57 156 54 140 C51 124 8 102 15 88 C22 74 70 85 79 71 C88 56 98 14 110 14 Z"
        fill="url(#chromeBase)"
        stroke="url(#chromeRim)"
        strokeWidth="3.2"
      />
      <path
        d="M110 34 C118 34 125 66 133 78 C142 90 176 86 180 95 C160 112 152 128 150 144 C135 129 122 125 110 125 C98 125 85 129 70 144 C68 128 60 112 40 95 C44 86 78 90 87 78 C95 66 102 34 110 34 Z"
        fill="url(#chromeSpec)"
      />
      <ellipse cx="90" cy="64" rx="16" ry="7" transform="rotate(-24 90 64)" fill="#ffffff" fillOpacity="0.82" />
      <ellipse cx="144" cy="148" rx="14" ry="6" transform="rotate(28 144 148)" fill="#c1c5ca" fillOpacity="0.65" />
    </svg>
  );
});

export const PaperclipSvg = memo(function PaperclipSvg({ className = 'dept-paperclip' }) {
  return (
    <svg className={className} viewBox="0 0 36 86" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="clipMetal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="45%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>
      <path
        d="M11 24 V66 C11 73.5 25 73.5 25 66 V16 C25 8.5 7 8.5 7 16 V69 C7 79.5 29 79.5 29 69 V28"
        stroke="url(#clipMetal)"
        strokeWidth="3.1"
        strokeLinecap="round"
      />
    </svg>
  );
});

const BARCODE_WIDTHS = [2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3];
const BARCODE_RECTS = (() => {
  let x = 0;
  return BARCODE_WIDTHS.map((w, idx) => {
    const curX = x;
    x += w + (idx % 2 === 0 ? 1.5 : 2.3);
    return { x: curX, width: w, key: idx };
  });
})();

export const BarcodeSvg = memo(function BarcodeSvg({ className = 'dept-barcode' }) {
  return (
    <svg className={className} viewBox="0 0 74 18" fill="currentColor" aria-hidden="true">
      {BARCODE_RECTS.map((bar) => (
        <rect key={bar.key} x={bar.x} y="0" width={bar.width} height="18" rx="0.4" />
      ))}
    </svg>
  );
});

export const DeptStickerEmblem = memo(function DeptStickerEmblem({ deptId }) {
  switch (deptId) {
    case 'technical':
      return (
        <svg className="dept-sticker-emblem" viewBox="0 0 64 44" fill="none">
          <rect x="9" y="5" width="46" height="34" rx="6" fill="#dce7f8" stroke="#334155" strokeWidth="1.5" />
          <path d="M23 16 L16 22 L23 28" stroke="#727b88" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M41 16 L48 22 L41 28" stroke="#727b88" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M35 14 L29 30" stroke="#9299a3" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'content':
      return (
        <svg className="dept-sticker-emblem" viewBox="0 0 64 44" fill="none">
          <path d="M32 5 L44 21 L37 37 H27 L20 21 Z" fill="#dce7f8" stroke="#334155" strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="32" y1="5" x2="32" y2="21" stroke="#9299a3" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="32" cy="22" r="2.6" fill="#9299a3" />
          <line x1="21" y1="40" x2="43" y2="40" stroke="#7c8798" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'pr-outreach':
      return (
        <svg className="dept-sticker-emblem" viewBox="0 0 64 44" fill="none">
          <defs>
            <linearGradient id="micChrome">
              <stop stopColor="#838589" />
              <stop offset=".3" stopColor="#fff" />
              <stop offset=".62" stopColor="#d7d8da" />
              <stop offset=".9" stopColor="#8c8e91" />
              <stop offset="1" stopColor="#eee" />
            </linearGradient>
          </defs>
          <path d="M17 18v2a15 15 0 0 0 30 0v-2M32 35v6m-8 0h16" stroke="#ddd" strokeWidth="3" strokeLinecap="round" />
          <rect x="21" y="2" width="22" height="28" rx="10" fill="url(#micChrome)" stroke="#17181a" />
          <path d="M23 10h6m6 0h6m-18 4h6m6 0h6m-18 4h6m6 0h6" stroke="#303134" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="32" cy="24" r="1.8" fill="#38393b" />
        </svg>
      );
    case 'graphics':
      return (
        <svg className="dept-sticker-emblem" viewBox="0 0 64 44" fill="none">
          <defs>
            <linearGradient id="paletteSilver" x2=".4" y2="1">
              <stop stopColor="#fff" />
              <stop offset=".55" stopColor="#e4e5e7" />
              <stop offset="1" stopColor="#999b9f" />
            </linearGradient>
          </defs>
          <path d="M30 3C17 3 7 12 7 23s9 18 20 18c5 0 7-3 5-7-2-5 1-8 6-8h4c6 0 9-4 7-10C46 8 39 3 30 3Z"
            fill="url(#paletteSilver)" stroke="#fafafa" strokeWidth="1.2" />
          <g fill="#303134">
            <circle cx="18" cy="30" r="3.4" />
            <circle cx="15" cy="20" r="3.4" />
            <circle cx="22" cy="12" r="3.4" />
            <circle cx="33" cy="10" r="3.4" />
          </g>
          <g stroke="#212225" strokeWidth="1.8" strokeLinejoin="round">
            <path d="M35 28 55 3c2-2 5 0 4 3L42 33Z" fill="#f5f5f5" />
            <path d="M43 32c-1 8-7 10-15 9 7-4 2-12 10-14Z" fill="url(#paletteSilver)" />
          </g>
        </svg>
      );
    case 'production':
      return (
        <svg className="dept-sticker-emblem" viewBox="0 0 64 44" fill="none">
          <rect x="13" y="16" width="38" height="22" rx="3" fill="#dce7f8" stroke="#334155" strokeWidth="1.5" />
          <path d="M13 16 L49 8 L51 14 L13 21 Z" fill="#9299a3" fillOpacity="0.86" stroke="#334155" strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="29,22 39,27 29,32" fill="#7c8798" />
        </svg>
      );
    default:
      return (
        <svg className="dept-sticker-emblem" viewBox="0 0 64 44" fill="none">
          <path
            d="M11 12 H53 V18 A4 4 0 0 0 53 26 V32 H11 V26 A4 4 0 0 0 11 18 Z"
            fill="#dce7f8"
            stroke="#334155"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <line x1="25" y1="13" x2="25" y2="31" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
          <polygon points="39,15 41.2,19.8 46.5,20.3 42.5,23.8 43.7,29 39,26.2 34.3,29 35.5,23.8 31.5,20.3 36.8,19.8" fill="#9299a3" stroke="#334155" strokeWidth="1.1" />
        </svg>
      );
  }
});

const WALL_MOSAICS = {
  technical: [
    { src: '/assets/proj-dsavation.jpg', label: 'DSA Engine' },
    { src: '/assets/legacy/keystroke-sprint.jpg', label: 'Keystroke Sprint' },
    { src: '/assets/legacy/after-hours.jpg', label: 'After Hours' },
  ],
  content: [
    { src: '/assets/legacy/club-chronicles.jpg', label: 'Chronicles' },
    { src: '/assets/footer/linkedin-101-poster.webp', label: 'LinkedIn 101' },
    { src: '/assets/footer/stage-session.jpg', label: 'Stage Talks' },
  ],
  'pr-outreach': [
    { src: '/assets/footer/linkedin-stage.jpg', label: 'Keynote Stage' },
    { src: '/assets/footer/auditorium-qa.jpg', label: 'Campus Q&A' },
    { src: '/assets/footer/campus-steps.jpg', label: 'Community' },
  ],
  graphics: [
    { src: '/assets/proj-secret-santa.jpg', label: 'Identity' },
    { src: '/assets/legacy/vertigo-2019.jpg', label: 'Vertigo' },
    { src: '/assets/legacy/web3-oss-meetup.jpg', label: 'OSS Visuals' },
  ],
  production: [
    { src: '/assets/legacy/lights-crew.jpg', label: 'Lighting Rig' },
    { src: '/assets/legacy/team-hustle.jpg', label: 'Backstage' },
    { src: '/assets/footer/stage-session.jpg', label: 'Live Feed' },
  ],
  events: [
    { src: '/assets/legacy/cyberquest.jpg', label: 'CyberQuest' },
    { src: '/assets/footer/coderlands-team.jpg', label: 'Coderlands' },
    { src: '/assets/footer/team-techno-tee.jpg', label: 'Crew Ops' },
  ],
};

const HERO_OBJECT_POS = {
  technical: 'center 42%',
  content: 'center 24%',
  'pr-outreach': 'center 6%',
  graphics: 'center 10%',
  production: 'center 32%',
  events: 'center 28%',
};

function wrapDelta(raw, total) {
  let d = raw % total;
  if (d > total / 2) d -= total;
  if (d < -total / 2) d += total;
  return d;
}

const OPEN_PILL_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 17L17 7M9 7h8v8" />
  </svg>
);

const GLASS_ARROW_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const WallPanel = memo(function WallPanel({
  item,
  idx,
  isActive,
  isWaking,
  mosaic,
  heroObjectPos,
  onPanelClick,
  onTileClick,
  setPanelRef,
}) {
  const handleRootClick = useCallback(() => onPanelClick(idx), [onPanelClick, idx]);
  const handleBtnClick = useCallback((e) => onTileClick(e, isActive), [onTileClick, isActive]);
  const handleRef = useCallback((el) => setPanelRef(idx, el), [setPanelRef, idx]);
  const heroStyle = useMemo(() => ({ objectPosition: heroObjectPos }), [heroObjectPos]);

  return (
    <article
      data-idx={idx}
      ref={handleRef}
      className={`dept-wall-panel${isActive ? ' is-active' : ''}${isWaking ? ' is-waking' : ''}`}
      onClick={handleRootClick}
      aria-current={isActive ? 'true' : undefined}
      aria-label={isActive ? `${item.name} active display bay` : `Rotate to ${item.name}`}
    >
      {/* Clean Architectural Header Zone */}
      <header className="dept-wall-phead">
        <div className="dept-wall-phead-left">
          <h3 className="dept-wall-title">{item.name}</h3>
          <p className="dept-wall-sub">{item.focusLine}</p>
        </div>
      </header>
      <span className="dept-wall-rule" aria-hidden="true" />

      {/* Asymmetrical Holographic Video-Wall Mosaic */}
      <div className="dept-wall-mosaic">
        <button
          type="button"
          className="dept-wall-tile dept-wall-tile--hero"
          onClick={handleBtnClick}
          tabIndex={isActive ? 0 : -1}
          aria-label={isActive ? `Inspect ${item.name} showcase` : `Select ${item.name}`}
        >
          <img
            src={item.image}
            alt={item.imageAlt || item.name}
            style={heroStyle}
            loading={isActive ? 'eager' : 'lazy'}
            decoding="async"
            draggable="false"
          />
          <span className="dept-wall-tile-scrim" aria-hidden="true" />
          <span className="dept-wall-tile--open-pill" aria-hidden="true">
            <span>Open</span>
            {OPEN_PILL_ICON}
          </span>
        </button>

        {/* Elevated Frosted Glass Brief Panel */}
        <button
          type="button"
          className="dept-wall-tile dept-wall-tile--glass"
          onClick={handleBtnClick}
          tabIndex={isActive ? 0 : -1}
          aria-label={isActive ? `Read ${item.name} overview` : `Select ${item.name}`}
        >
          <div className="dept-wall-glass-top">
            <p className="dept-wall-glass-copy">{item.tagline}</p>
          </div>
          <span className="dept-wall-glass-foot">
            <span>Read <span className="dept-wall-dossier-word">Dossier</span></span>
            {GLASS_ARROW_ICON}
          </span>
        </button>

        {/* 3 Authentic Photographic Sub-Tiles along the bottom OLED row */}
        {mosaic.map((tile) => (
          <button
            key={`${item.id}-${tile.label}`}
            type="button"
            className="dept-wall-tile"
            onClick={handleBtnClick}
            tabIndex={isActive ? 0 : -1}
            aria-label={isActive ? `Open ${item.name}: ${tile.label}` : `Select ${item.name}`}
          >
            <img
              src={tile.src}
              alt=""
              loading="lazy"
              decoding="async"
              draggable="false"
            />
            <span className="dept-wall-tile-scrim" aria-hidden="true" />
            <span className="dept-wall-tile-tag">{tile.label}</span>
          </button>
        ))}
      </div>

      {/* Holographic Glass Sheen, Chamfered Optical Brackets & Projection Wash */}
      <span className="dept-wall-proj-wash" aria-hidden="true" />
      <span className="dept-wall-corners" aria-hidden="true" />
      <span className="dept-wall-glass" aria-hidden="true" />
      <span className="dept-wall-scan" aria-hidden="true" />
    </article>
  );
});

function DeptCollageStage({ dept, departments = [], selectedIdx = 0, onSelectDept, onOpenSpread }) {
  const viewportRef = useRef(null);
  const boardRef = useRef(null);
  const rotorRef = useRef(null);
  const panelRefs = useRef([]);
  const panelCacheRef = useRef([]);
  const viewportCacheRef = useRef({ glareX: '', glareY: '', rotorTransform: '' });
  const viewportRectRef = useRef(null);
  const rafRef = useRef(0);
  const wakeTimerRef = useRef(0);
  const justRotatedTimerRef = useRef(0);
  const justRotatedRef = useRef(false);
  const lastNowRef = useRef(0);
  const prevIdxRef = useRef(selectedIdx);
  const wakingIdxRef = useRef(-1);
  const inViewRef = useRef(false);
  const tabHiddenRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const preloadedUrlsRef = useRef(new Set());

  const [wakingId, setWakingId] = useState(null);
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  const list = useMemo(
    () => (departments.length > 0 ? departments : [dept]),
    [departments, dept]
  );
  const total = list.length;
  const safeIdx = ((selectedIdx % total) + total) % total;
  const safeIdxRef = useRef(safeIdx);
  safeIdxRef.current = safeIdx;

  const setPanelRef = useCallback((idx, el) => {
    panelRefs.current[idx] = el;
    if (!panelCacheRef.current[idx]) {
      panelCacheRef.current[idx] = { transform: '', opacity: '', visibility: '', zIndex: '', filter: '' };
    }
  }, []);

  const geomRef = useRef({
    panelW: 380,
    radius: 720,
    stepDeg: 31,
  });

  const simRef = useRef({
    currentPos: safeIdx,
    targetPos: safeIdx,
    vel: 0,
    tiltX: 0,
    tiltY: 0,
    targetTiltX: 0,
    targetTiltY: 0,
    glareX: 34,
    glareY: 26,
    targetGlareX: 34,
    targetGlareY: 26,
    dragging: false,
    moved: false,
    downPanelIdx: -1,
    startX: 0,
    dragStartPos: safeIdx,
    lastMoveX: 0,
    lastMoveT: 0,
    dragVel: 0,
  });

  // Preload active & adjacent department imagery once approaching viewport for crisp rotations
  const preloadNearby = useCallback((centerIdx) => {
    if (typeof Image === 'undefined' || !total) return;
    const indices = [centerIdx, (centerIdx + 1) % total, (centerIdx - 1 + total) % total];
    const cache = preloadedUrlsRef.current;
    for (let j = 0; j < indices.length; j += 1) {
      const item = list[indices[j]];
      if (!item) continue;
      if (item.image && !cache.has(item.image)) {
        cache.add(item.image);
        const img = new Image();
        img.decoding = 'async';
        img.src = item.image;
      }
      const mosaic = WALL_MOSAICS[item.id];
      if (mosaic) {
        for (let mIdx = 0; mIdx < mosaic.length; mIdx += 1) {
          const url = mosaic[mIdx].src;
          if (url && !cache.has(url)) {
            cache.add(url);
            const img = new Image();
            img.decoding = 'async';
            img.src = url;
          }
        }
      }
    }
  }, [list, total]);

  // Pure DOM 3D cylindrical layout & glare painter with dirty-check (zero per-frame React re-renders!)
  const paintWall = useCallback(() => {
    const viewport = viewportRef.current;
    const rotor = rotorRef.current;
    if (!viewport || !rotor) return;

    const { radius, stepDeg } = geomRef.current;
    const s = simRef.current;
    const vCache = viewportCacheRef.current;

    const rotorTf = `translateZ(${radius}px) rotateX(${s.tiltX.toFixed(2)}deg) rotateY(${s.tiltY.toFixed(2)}deg)`;
    if (vCache.rotorTransform !== rotorTf) {
      vCache.rotorTransform = rotorTf;
      rotor.style.transform = rotorTf;
    }
    const gx = `${s.glareX.toFixed(1)}%`;
    if (vCache.glareX !== gx) {
      vCache.glareX = gx;
      viewport.style.setProperty('--glare-x', gx);
    }
    const gy = `${s.glareY.toFixed(1)}%`;
    if (vCache.glareY !== gy) {
      vCache.glareY = gy;
      viewport.style.setProperty('--glare-y', gy);
    }

    const wIdx = wakingIdxRef.current;
    for (let i = 0; i < total; i += 1) {
      const el = panelRefs.current[i];
      if (!el) continue;
      let pCache = panelCacheRef.current[i];
      if (!pCache) {
        pCache = { transform: '', opacity: '', visibility: '', zIndex: '', filter: '' };
        panelCacheRef.current[i] = pCache;
      }

      const delta = wrapDelta(i - s.currentPos, total);
      const absD = Math.abs(delta);
      const angle = -delta * stepDeg;

      const tf = `translateY(-50%) rotateY(${angle.toFixed(2)}deg) translateZ(${-radius}px)`;
      if (pCache.transform !== tf) {
        pCache.transform = tf;
        el.style.transform = tf;
      }

      // Realistic depth dimming across the concave arc + clean fade before back-wrap
      let opacity = 1;
      let brightness = 1;
      if (absD <= 1) {
        opacity = 1 - absD * 0.08;
        brightness = 1 - absD * 0.19;
      } else if (absD <= 1.95) {
        const t = (absD - 1) / 0.95;
        opacity = 0.92 * (1 - t * 0.72);
        brightness = 0.81 * (1 - t * 0.42);
      } else {
        opacity = 0;
        brightness = 0.4;
      }

      const opStr = opacity.toFixed(3);
      if (pCache.opacity !== opStr) {
        pCache.opacity = opStr;
        el.style.opacity = opStr;
      }
      const visStr = opacity < 0.03 ? 'hidden' : 'visible';
      if (pCache.visibility !== visStr) {
        pCache.visibility = visStr;
        el.style.visibility = visStr;
      }
      const zStr = String(Math.round(50 - absD * 12));
      if (pCache.zIndex !== zStr) {
        pCache.zIndex = zStr;
        el.style.zIndex = zStr;
      }

      const fltStr =
        i === wIdx
          ? ''
          : absD < 0.05
          ? 'none'
          : `brightness(${brightness.toFixed(2)}) saturate(${(1 - absD * 0.16).toFixed(2)})`;
      if (pCache.filter !== fltStr) {
        pCache.filter = fltStr;
        el.style.filter = fltStr;
      }
    }
  }, [total]);

  const startLoop = useCallback(() => {
    if (rafRef.current) return;
    if (tabHiddenRef.current || (!inViewRef.current && !simRef.current.dragging)) {
      const s = simRef.current;
      s.currentPos = s.targetPos;
      s.vel = 0;
      paintWall();
      return;
    }
    lastNowRef.current = performance.now();

    const tick = (now) => {
      rafRef.current = 0;
      if (tabHiddenRef.current || (!inViewRef.current && !simRef.current.dragging)) {
        return;
      }
      const dt = Math.min(0.05, Math.max(0.008, (now - lastNowRef.current) / 1000));
      lastNowRef.current = now;
      const s = simRef.current;
      const reduced = reducedMotionRef.current;

      let moving = false;

      if (!s.dragging) {
        if (!Number.isFinite(s.currentPos)) s.currentPos = safeIdxRef.current;
        if (!Number.isFinite(s.targetPos)) s.targetPos = safeIdxRef.current;
        if (!Number.isFinite(s.vel)) s.vel = 0;

        if (reduced) {
          s.currentPos = s.targetPos;
          s.vel = 0;
        } else {
          // Critically tuned exhibition turntable spring (smooth weight, crisp settle!)
          const diff = s.targetPos - s.currentPos;
          const acc = diff * 130 - s.vel * 19;
          s.vel += acc * dt;
          s.currentPos += s.vel * dt;

          if (Math.abs(diff) < 0.0012 && Math.abs(s.vel) < 0.0012) {
            s.currentPos = s.targetPos;
            s.vel = 0;
          } else {
            moving = true;
          }
        }
      } else {
        moving = true;
      }

      // Smooth pointer-parallax camera head-turn & glass glare glide
      const lerp = reduced ? 1 : Math.min(1, dt * 8.5);
      const tdx = s.targetTiltX - s.tiltX;
      const tdy = s.targetTiltY - s.tiltY;
      const gdx = s.targetGlareX - s.glareX;
      const gdy = s.targetGlareY - s.glareY;

      s.tiltX += tdx * lerp;
      s.tiltY += tdy * lerp;
      s.glareX += gdx * lerp;
      s.glareY += gdy * lerp;

      if (Math.abs(tdx) > 0.01 || Math.abs(tdy) > 0.01 || Math.abs(gdx) > 0.08 || Math.abs(gdy) > 0.08) {
        moving = true;
      }

      paintWall();

      if (moving) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [paintWall]);

  // Dynamically measure viewport, track visibility & tab focus (pauses spring rAF & ambient CSS offscreen!)
  useEffect(() => {
    const viewport = viewportRef.current;
    const board = boardRef.current;
    if (!viewport) return undefined;

    reducedMotionRef.current = Boolean(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    tabHiddenRef.current = Boolean(document.hidden);

    const measure = () => {
      const vw = Math.max(280, viewport.clientWidth || 640);
      const isCompact = vw < 480;
      const panelW = Math.round(vw * (isCompact ? 0.80 : 0.68));
      const radius = Math.round(vw * (isCompact ? 1.42 : 1.16));
      const seam = isCompact ? 8 : 6;
      const sinArg = Math.min(0.95, (panelW + seam) / (2 * radius));
      const stepDeg = 2 * Math.asin(sinArg) * (180 / Math.PI);

      geomRef.current = { panelW, radius, stepDeg };
      viewportRectRef.current = viewport.getBoundingClientRect();
      viewport.style.setProperty('--panel-w', `${panelW}px`);
      viewport.style.perspective = `${Math.round(radius * 1.42)}px`;
      paintWall();
    };

    const syncBoardOffscreen = () => {
      if (board) {
        board.classList.toggle('is-offscreen', !inViewRef.current || tabHiddenRef.current);
      }
      if (!inViewRef.current || tabHiddenRef.current) {
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
      }
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(viewport);

    const io = typeof IntersectionObserver !== 'undefined' && board
      ? new IntersectionObserver(
          (entries) => {
            inViewRef.current = entries.some((entry) => entry.isIntersecting);
            syncBoardOffscreen();
            if (inViewRef.current) {
              preloadNearby(safeIdxRef.current);
              startLoop();
            }
          },
          { rootMargin: '240px 0px 240px 0px', threshold: 0.01 }
        )
      : null;
    if (io && board) io.observe(board);
    else inViewRef.current = true;

    const onVisibility = () => {
      tabHiddenRef.current = Boolean(document.hidden);
      syncBoardOffscreen();
      if (!tabHiddenRef.current && inViewRef.current) {
        startLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      if (wakeTimerRef.current) {
        clearTimeout(wakeTimerRef.current);
        wakeTimerRef.current = 0;
      }
      if (justRotatedTimerRef.current) {
        clearTimeout(justRotatedTimerRef.current);
        justRotatedTimerRef.current = 0;
      }
    };
  }, [paintWall, preloadNearby, startLoop]);

  // Sync curved wall rotation smoothly via shortest cylindrical path when selectedIdx changes
  useEffect(() => {
    const s = simRef.current;
    if (!s.dragging) {
      const delta = wrapDelta(safeIdx - s.currentPos, total);
      s.targetPos = s.currentPos + delta;
      startLoop();
    }
    if (inViewRef.current) {
      preloadNearby(safeIdx);
    }

    if (prevIdxRef.current !== safeIdx) {
      prevIdxRef.current = safeIdx;
      if (!reducedMotionRef.current && inViewRef.current && !tabHiddenRef.current) {
        wakingIdxRef.current = safeIdx;
        setWakingId(list[safeIdx]?.id || null);
        if (wakeTimerRef.current) clearTimeout(wakeTimerRef.current);
        wakeTimerRef.current = window.setTimeout(() => {
          wakingIdxRef.current = -1;
          setWakingId(null);
        }, 480);
      }
    }
  }, [safeIdx, total, list, preloadNearby, startLoop]);

  // Drag / swipe handler on curved OLED viewport (deferred pointer capture so clicks hit buttons cleanly!)
  const handlePointerEnter = useCallback(() => {
    if (viewportRef.current) {
      viewportRectRef.current = viewportRef.current.getBoundingClientRect();
    }
  }, []);

  const handlePointerDown = useCallback((e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target && e.target.closest('.dept-wall-dock')) return;

    if (viewportRef.current) {
      viewportRectRef.current = viewportRef.current.getBoundingClientRect();
    }
    const panelEl = e.target && e.target.closest('.dept-wall-panel');
    const s = simRef.current;
    justRotatedRef.current = false;
    if (justRotatedTimerRef.current) {
      clearTimeout(justRotatedTimerRef.current);
      justRotatedTimerRef.current = 0;
    }
    s.dragging = true;
    s.moved = false;
    s.downPanelIdx = panelEl ? Number(panelEl.getAttribute('data-idx')) : -1;
    s.startX = e.clientX;
    s.lastMoveX = e.clientX;
    s.lastMoveT = performance.now();
    s.dragVel = 0;
    s.dragStartPos = s.currentPos;
  }, []);

  const handlePointerMove = useCallback((e) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const s = simRef.current;
    const r = viewportRectRef.current || viewport.getBoundingClientRect();
    viewportRectRef.current = r;

    // Update subtle glass glare & camera yaw/pitch parallax on hover or drag
    const nx = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
    const ny = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
    s.targetGlareX = 16 + nx * 68;
    s.targetGlareY = 12 + ny * 60;
    if (!reducedMotionRef.current) {
      s.targetTiltY = (nx - 0.5) * -5.2;
      s.targetTiltX = (ny - 0.5) * 3.0;
    }

    if (s.dragging) {
      const dx = e.clientX - s.startX;
      if (Math.abs(dx) >= 8 && !s.moved) {
        s.moved = true;
        setIsDraggingUI(true);
        if (e.currentTarget.setPointerCapture) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore synthetic pointer capture failure
          }
        }
      }
      if (s.moved) {
        const now = performance.now();
        const dtMs = Math.max(8, now - s.lastMoveT);
        s.dragVel = (e.clientX - s.lastMoveX) / dtMs;
        s.lastMoveX = e.clientX;
        s.lastMoveT = now;

        const pxPerBay = Math.max(180, geomRef.current.panelW * 0.92);
        s.currentPos = s.dragStartPos - dx / pxPerBay;
        s.targetPos = s.currentPos;
      }
    }

    startLoop();
  }, [startLoop]);

  const finishDrag = useCallback((e) => {
    const s = simRef.current;
    if (!s.dragging) return;
    const wasMoved = s.moved;
    const clickedIdx = s.downPanelIdx;
    s.dragging = false;
    s.moved = false;
    s.downPanelIdx = -1;
    setIsDraggingUI(false);

    if (wasMoved && e?.currentTarget?.releasePointerCapture) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    if (wasMoved) {
      const flick = Math.abs(s.dragVel) > 0.35 ? (s.dragVel > 0 ? -0.55 : 0.55) : 0;
      const snappedFloat = Math.round(s.currentPos + flick);
      s.targetPos = snappedFloat;
      const nextIdx = ((snappedFloat % total) + total) % total;
      startLoop();
      if (nextIdx !== safeIdxRef.current && onSelectDept) {
        onSelectDept(nextIdx);
      }
    } else if (Number.isInteger(clickedIdx) && clickedIdx >= 0 && clickedIdx !== safeIdxRef.current) {
      // Suppress the synthetic click event fired after React promotes the clicked wing to isActive
      justRotatedRef.current = true;
      if (justRotatedTimerRef.current) clearTimeout(justRotatedTimerRef.current);
      justRotatedTimerRef.current = window.setTimeout(() => {
        justRotatedRef.current = false;
      }, 120);
      onSelectDept?.(clickedIdx);
    }
  }, [total, startLoop, onSelectDept]);

  const handlePointerLeave = useCallback(() => {
    const s = simRef.current;
    if (!s.dragging) {
      s.targetTiltX = 0;
      s.targetTiltY = 0;
      s.targetGlareX = 34;
      s.targetGlareY = 26;
      startLoop();
    }
  }, [startLoop]);

  const handlePanelClick = useCallback((panelIdx) => {
    if (simRef.current.moved || justRotatedRef.current) return;
    if (panelIdx !== safeIdxRef.current) {
      onSelectDept?.(panelIdx);
    }
  }, [onSelectDept]);

  const handleTileClick = useCallback((e, isActive) => {
    if (justRotatedRef.current) {
      justRotatedRef.current = false;
      if (justRotatedTimerRef.current) {
        clearTimeout(justRotatedTimerRef.current);
        justRotatedTimerRef.current = 0;
      }
      e.stopPropagation();
      return;
    }
    if (!isActive) return;
    e.stopPropagation();
    onOpenSpread?.();
  }, [onOpenSpread]);

  return (
    <div
      ref={boardRef}
      className={`dept-collage-board dept-wall-board${wakingId ? ' is-proj-flash' : ''}`}
    >
      {/* Frameless Concave 3D Rotating OLED Wall spanning the centered right area */}
      <div
        className={`dept-wall-viewport${isDraggingUI ? ' is-dragging' : ''}`}
        ref={viewportRef}
        onPointerEnter={handlePointerEnter}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onPointerLeave={handlePointerLeave}
        role="region"
        aria-label="Interactive 3D curved department video wall"
      >
        <div className="dept-wall-stage">
          <div className="dept-wall-rotor" ref={rotorRef}>
            {list.map((item, idx) => (
              <WallPanel
                key={item.id}
                item={item}
                idx={idx}
                isActive={idx === safeIdx}
                isWaking={wakingId === item.id}
                mosaic={WALL_MOSAICS[item.id] || WALL_MOSAICS.technical}
                heroObjectPos={HERO_OBJECT_POS[item.id] || 'center 16%'}
                onPanelClick={handlePanelClick}
                onTileClick={handleTileClick}
                setPanelRef={setPanelRef}
              />
            ))}
          </div>
        </div>

        <span className="dept-wall-floor" aria-hidden="true" />
      </div>
    </div>
  );
}

export default memo(DeptCollageStage);
