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

function PaperclipSvg() {
  return (
    <svg className="dept-paperclip" viewBox="0 0 36 86" fill="none" aria-hidden="true">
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

function BarcodeSvg() {
  const widths = [2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3];
  let x = 0;
  return (
    <svg className="dept-barcode" viewBox="0 0 74 18" fill="currentColor" aria-hidden="true">
      {widths.map((w, idx) => {
        const curX = x;
        x += w + (idx % 2 === 0 ? 1.5 : 2.3);
        return <rect key={idx} x={curX} y="0" width={w} height="18" rx="0.4" />;
      })}
    </svg>
  );
}

function DeptCollageStage({ dept, onOpenSpread }) {
  const boardRef = useRef(null);
  const bgLayerRef = useRef(null);
  const ticketRef = useRef(null);
  const polaroidRef = useRef(null);
  const propRef = useRef(null);
  const stampRef = useRef(null);

  // Smooth multi-depth GPU pointer parallax (zero React re-renders)
  useEffect(() => {
    const board = boardRef.current;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!board || reduced || window.innerWidth <= 900) return undefined;

    const bg = bgLayerRef.current;
    const ticket = ticketRef.current;
    const pol = polaroidRef.current;
    const prop = propRef.current;
    const stamp = stampRef.current;

    const qBgX = bg ? gsap.quickTo(bg, 'x', { duration: 0.45, ease: 'power3.out' }) : null;
    const qBgY = bg ? gsap.quickTo(bg, 'y', { duration: 0.45, ease: 'power3.out' }) : null;
    const qTkX = ticket ? gsap.quickTo(ticket, 'x', { duration: 0.36, ease: 'power3.out' }) : null;
    const qTkY = ticket ? gsap.quickTo(ticket, 'y', { duration: 0.36, ease: 'power3.out' }) : null;
    const qPlX = pol ? gsap.quickTo(pol, 'x', { duration: 0.30, ease: 'power3.out' }) : null;
    const qPlY = pol ? gsap.quickTo(pol, 'y', { duration: 0.30, ease: 'power3.out' }) : null;
    const qPlRX = pol ? gsap.quickTo(pol, 'rotationX', { duration: 0.32, ease: 'power2.out' }) : null;
    const qPlRY = pol ? gsap.quickTo(pol, 'rotationY', { duration: 0.32, ease: 'power2.out' }) : null;
    const qPrX = prop ? gsap.quickTo(prop, 'x', { duration: 0.24, ease: 'power3.out' }) : null;
    const qPrY = prop ? gsap.quickTo(prop, 'y', { duration: 0.24, ease: 'power3.out' }) : null;
    const qStX = stamp ? gsap.quickTo(stamp, 'x', { duration: 0.28, ease: 'power3.out' }) : null;
    const qStY = stamp ? gsap.quickTo(stamp, 'y', { duration: 0.28, ease: 'power3.out' }) : null;

    if (pol) gsap.set(pol, { transformPerspective: 1100 });

    const onMove = (e) => {
      const r = board.getBoundingClientRect();
      const nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
      const ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
      if (qBgX && qBgY) { qBgX(nx * 10); qBgY(ny * 8); }
      if (qTkX && qTkY) { qTkX(nx * 18); qTkY(ny * 14); }
      if (qPlX && qPlY) { qPlX(nx * 24); qPlY(ny * 18); }
      if (qPlRX && qPlRY) { qPlRX(-ny * 6.5); qPlRY(nx * 8.5); }
      if (qPrX && qPrY) { qPrX(nx * 34); qPrY(ny * 26); }
      if (qStX && qStY) { qStX(nx * 28); qStY(ny * 22); }
    };

    const onLeave = () => {
      [qBgX, qBgY, qTkX, qTkY, qPlX, qPlY, qPlRX, qPlRY, qPrX, qPrY, qStX, qStY].forEach((fn) => {
        if (fn) fn(0);
      });
    };

    board.addEventListener('pointermove', onMove, { passive: true });
    board.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      board.removeEventListener('pointermove', onMove);
      board.removeEventListener('pointerleave', onLeave);
    };
  }, []);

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
      {/* Background Calligraphic Orbital Wireframe & Sparks */}
      <div className="dept-collage-bg" ref={bgLayerRef} aria-hidden="true">
        <svg className="dept-orbit-svg" viewBox="0 0 640 560" fill="none">
          <defs>
            <linearGradient id="deptArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#bfdbfe" stopOpacity="0.40" />
            </linearGradient>
          </defs>
          <ellipse cx="320" cy="280" rx="268" ry="188" transform="rotate(-14 320 280)" stroke="url(#deptArcGrad)" strokeWidth="1.2" />
          <ellipse cx="320" cy="280" rx="212" ry="136" transform="rotate(18 320 280)" stroke="rgba(147,197,253,0.18)" strokeWidth="1" strokeDasharray="5 7" />
          <path d="M58 430 C160 320, 290 480, 562 150" stroke="rgba(96,165,250,0.28)" strokeWidth="1.25" />
          {/* 4-point editorial sparkles */}
          <path d="M110 108 Q113 122 126 125 Q113 128 110 142 Q107 128 94 125 Q107 122 110 108 Z" fill="#bfdbfe" fillOpacity="0.72" />
          <path d="M524 416 Q526 426 536 428 Q526 430 524 440 Q522 430 512 428 Q522 426 524 416 Z" fill="#60a5fa" fillOpacity="0.78" />
        </svg>
      </div>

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

      {/* Perforated Archival Stamp Tag (Top-Right Accent) */}
      <div className="dept-stamp-badge" ref={stampRef} aria-hidden="true">
        <span className="dept-stamp-ring" />
        <span className="dept-stamp-label">DIV · {dept.num}</span>
        <span className="dept-stamp-sub">{dept.prop.label}</span>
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
