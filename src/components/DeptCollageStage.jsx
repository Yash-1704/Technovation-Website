import { memo, useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * Watermark-free liquid-chrome sculpted star inspired by 3D silver blob ornaments.
 */
export function ChromeStarSvg({ className = '' }) {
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
          <stop offset="82%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#e0f2fe" />
        </radialGradient>
        <linearGradient id="chromeRim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#3b82f6" stopOpacity="0.45" />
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
      <ellipse cx="144" cy="148" rx="14" ry="6" transform="rotate(28 144 148)" fill="#bae6fd" fillOpacity="0.65" />
    </svg>
  );
}

export function PaperclipSvg({ className = 'dept-paperclip' }) {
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
}

export function BarcodeSvg({ className = 'dept-barcode' }) {
  const widths = [2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3];
  let x = 0;
  return (
    <svg className={className} viewBox="0 0 74 18" fill="currentColor" aria-hidden="true">
      {widths.map((w, idx) => {
        const curX = x;
        x += w + (idx % 2 === 0 ? 1.5 : 2.3);
        return <rect key={idx} x={curX} y="0" width={w} height="18" rx="0.4" />;
      })}
    </svg>
  );
}

export function DeptStickerEmblem({ deptId }) {
  switch (deptId) {
    case 'technical':
      return (
        <svg className="dept-sticker-emblem" viewBox="0 0 64 44" fill="none">
          <rect x="9" y="5" width="46" height="34" rx="6" fill="#dce7f8" stroke="#334155" strokeWidth="1.5" />
          <path d="M23 16 L16 22 L23 28" stroke="#1e40af" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M41 16 L48 22 L41 28" stroke="#1e40af" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M35 14 L29 30" stroke="#c86234" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'content':
      return (
        <svg className="dept-sticker-emblem" viewBox="0 0 64 44" fill="none">
          <path d="M32 5 L44 21 L37 37 H27 L20 21 Z" fill="#dce7f8" stroke="#334155" strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="32" y1="5" x2="32" y2="21" stroke="#c86234" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="32" cy="22" r="2.6" fill="#c86234" />
          <line x1="21" y1="40" x2="43" y2="40" stroke="#3b69b8" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'pr-outreach':
      return (
        <svg className="dept-sticker-emblem" viewBox="0 0 64 44" fill="none">
          <path d="M13 18 L34 10 V34 L13 26 Z" fill="#dce7f8" stroke="#334155" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="9" y="18" width="5" height="8" rx="1.5" fill="#c86234" stroke="#334155" strokeWidth="1.3" />
          <path d="M40 16 C44 19 44 25 40 28" stroke="#c86234" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M46 12 C52 17 52 27 46 32" stroke="#3b69b8" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'graphics':
      return (
        <svg className="dept-sticker-emblem" viewBox="0 0 64 44" fill="none">
          <path d="M12 32 C19 10, 45 10, 52 32" stroke="#3b69b8" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="16" y1="13" x2="48" y2="13" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 3" />
          <circle cx="32" cy="13" r="3.2" fill="#c86234" stroke="#334155" strokeWidth="1.3" />
          <rect x="9.5" y="29.5" width="5" height="5" rx="1" fill="#dce7f8" stroke="#334155" strokeWidth="1.3" />
          <rect x="49.5" y="29.5" width="5" height="5" rx="1" fill="#dce7f8" stroke="#334155" strokeWidth="1.3" />
        </svg>
      );
    case 'production':
      return (
        <svg className="dept-sticker-emblem" viewBox="0 0 64 44" fill="none">
          <rect x="13" y="16" width="38" height="22" rx="3" fill="#dce7f8" stroke="#334155" strokeWidth="1.5" />
          <path d="M13 16 L49 8 L51 14 L13 21 Z" fill="#c86234" fillOpacity="0.86" stroke="#334155" strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="29,22 39,27 29,32" fill="#284975" />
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
          <polygon points="39,15 41.2,19.8 46.5,20.3 42.5,23.8 43.7,29 39,26.2 34.3,29 35.5,23.8 31.5,20.3 36.8,19.8" fill="#c86234" stroke="#334155" strokeWidth="1.1" />
        </svg>
      );
  }
}

function DeptCollageStage({ dept, onOpenSpread }) {
  const boardRef = useRef(null);
  const bgLayerRef = useRef(null);
  const ticketRef = useRef(null);
  const polaroidRef = useRef(null);
  const propRef = useRef(null);
  const stampRef = useRef(null);

  // Layered spring entrance whenever the active department changes
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    const ctx = gsap.context(() => {
      if (ticketRef.current) {
        gsap.fromTo(
          ticketRef.current,
          { x: -24, y: 14, opacity: 0, rotate: -6 },
          { x: 0, y: 0, opacity: 1, rotate: -2.2, duration: 0.44, ease: 'power3.out' }
        );
      }
      if (polaroidRef.current) {
        gsap.fromTo(
          polaroidRef.current,
          { y: 28, scale: 0.94, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.48, ease: 'power3.out', delay: 0.04 }
        );
      }
      if (propRef.current) {
        gsap.fromTo(
          propRef.current,
          { y: 24, scale: 0.82, opacity: 0, rotate: -10 },
          { y: 0, scale: 1, opacity: 1, rotate: 0, duration: 0.56, ease: 'back.out(1.45)', delay: 0.1 }
        );
      }
      if (stampRef.current) {
        gsap.fromTo(
          stampRef.current,
          { y: -14, scale: 0.86, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.46, ease: 'back.out(1.35)', delay: 0.14 }
        );
      }
    }, boardRef);

    return () => ctx.revert();
  }, [dept.id]);

  return (
    <div className="dept-collage-board" ref={boardRef}>
      {/* Layered Secondary Translucent Ticket / Editorial Dispatch Card */}
      <aside className="dept-ticket-card" ref={ticketRef} aria-label={`${dept.name} division summary`}>
        <span className="dept-tape dept-tape--sm" aria-hidden="true" />
        <div className="dept-ticket-top">
          <span className="dept-ticket-code">{dept.code}</span>
          <span className="dept-ticket-num">{dept.num}</span>
        </div>
        <p className="dept-ticket-quote">{dept.tagline}</p>
        <div className="dept-ticket-tags">
          {dept.focusLine.split('·').map((tag) => (
            <span key={tag.trim()} className="dept-ticket-pill">
              {tag.trim()}
            </span>
          ))}
        </div>
        <div className="dept-ticket-foot">
          <BarcodeSvg />
          <span className="dept-ticket-stamp">{dept.polaroidCaption}</span>
        </div>
      </aside>

      {/* Primary Interactive Tilted Off-White Polaroid Frame */}
      <div
        className="dept-polaroid-wrap"
        ref={polaroidRef}
        style={{ '--polaroid-tilt': dept.polaroidTilt }}
      >
        <button
          type="button"
          className="dept-polaroid-btn"
          aria-label={`Open full ${dept.name} dossier`}
          onClick={onOpenSpread}
        >
          <span className="dept-tape dept-tape--top" aria-hidden="true" />
          <PaperclipSvg />
          <div className="dept-polaroid-photo">
            <img
              src={dept.image}
              alt={dept.imageAlt}
              width="540"
              height="960"
              loading="eager"
              decoding="async"
              className="dept-polaroid-img"
            />
            <span className="dept-polaroid-sheen" aria-hidden="true" />
          </div>
          <div className="dept-polaroid-caption-row">
            <div className="dept-polaroid-titles">
              <span className="dept-polaroid-sub">{dept.polaroidCaption}</span>
              <span className="dept-polaroid-name">{dept.name}</span>
            </div>
            <span className="dept-polaroid-open" aria-hidden="true">
              Open Spread
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 17L17 7M9 7h8v8" />
              </svg>
            </span>
          </div>
        </button>
      </div>

      {/* Minimal Light-Orange Curved Thread & Sparkle */}
      <svg className="dept-thread-svg" viewBox="0 0 680 560" fill="none" aria-hidden="true">
        <defs>
          <filter id="deptThreadShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="1.4" floodColor="#000000" floodOpacity="0.48" />
            <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#fb923c" floodOpacity="0.22" />
          </filter>
        </defs>
        <g filter="url(#deptThreadShadow)">
          {/* Smooth outer arc connecting ticket -> stamp -> polaroid */}
          <path
            d="M148 302 C142 204, 178 134, 246 98 C292 74, 338 78, 368 88"
            stroke="#fdba74"
            strokeWidth="1.5"
            strokeOpacity="0.82"
            strokeLinecap="round"
          />
          {/* Subtle dashed inner echo */}
          <path
            d="M168 296 C168 214, 198 148, 254 114"
            stroke="#fed7aa"
            strokeWidth="1"
            strokeOpacity="0.38"
            strokeDasharray="4 6"
            strokeLinecap="round"
          />
          {/* Minimal 4-point sparkle next to the small white card */}
          <path
            d="M150 118 Q152 130 164 132 Q152 134 150 146 Q148 134 136 132 Q148 130 150 118 Z"
            fill="#fed7aa"
            fillOpacity="0.78"
          />
        </g>
      </svg>

      {/* Sleek Smoked-Obsidian Division Pass Card (Clean Inline Year Tag, Zero Overlap) */}
      <div className="dept-stamp-badge" ref={stampRef} aria-hidden="true">
        <div className="dept-sticker-bar">
          <span className="dept-sticker-brand">{dept.code}</span>
          <span className="dept-sticker-num">{dept.num}</span>
        </div>

        <div className="dept-sticker-well">
          <DeptStickerEmblem deptId={dept.id} />
        </div>

        <span className="dept-stamp-label">{dept.name}</span>

        <div className="dept-sticker-foot">
          <span className="dept-sticker-sub">{dept.polaroidCaption}</span>
          <span className="dept-sticker-year">'26</span>
        </div>
      </div>

      {/* Foreground Tactile 3D Chrome / Crystal / Halftone Prop */}
      <div className={`dept-prop-float ${dept.prop.className || ''}`} ref={propRef} aria-hidden="true">
        <div className="dept-prop-bob">
          {dept.prop.kind === 'chrome-star' ? (
            <ChromeStarSvg className="dept-prop-svg-star" />
          ) : (
            <img
              src={dept.prop.src}
              alt=""
              className="dept-prop-sprite"
              loading="lazy"
              decoding="async"
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default memo(DeptCollageStage);
