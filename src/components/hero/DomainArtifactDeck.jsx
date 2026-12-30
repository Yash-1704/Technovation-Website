import { memo, useEffect, useRef } from 'react';
import gsap from 'gsap';

export const HERO_DOMAINS = [
  {
    id: 'networking',
    index: '01',
    title: 'Networking & Topology',
    subtitle: 'Campus Mesh · Packet Routing · Live Labs',
    href: '#departmentsSection',
    freq: '2.48 GHz',
    hue: '#cfd5df',
    code: 'ROUTING & MESH',
  },
  {
    id: 'cyber',
    index: '02',
    title: 'Cloud & Security',
    subtitle: 'Zero-Trust · CTF Defense · Infrastructure',
    href: '#projectsSection',
    freq: '5.12 GHz',
    hue: '#aeb5bf',
    code: 'CLOUD & DEFENSE',
  },
  {
    id: 'systems',
    index: '03',
    title: 'Robotics & Systems',
    subtitle: 'Rovers · Embedded Vision · Autonomy',
    href: '#legacySection',
    freq: '9.64 GHz',
    hue: '#cfd5df',
    code: 'HARDWARE & AI',
  },
];

function PillarArtworkSvg({ variant }) {
  if (variant === 'networking') {
    return (
      <svg className="tv-artifact-art" viewBox="0 0 280 340" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="netBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#141318" />
            <stop offset="55%" stopColor="#26150f" />
            <stop offset="100%" stopColor="#08070a" />
          </linearGradient>
          <radialGradient id="netHub" cx="50%" cy="42%" r="48%">
            <stop offset="0%" stopColor="#cfd5df" stopOpacity="0.46" />
            <stop offset="55%" stopColor="#aeb5bf" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#08070a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="netLink" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#aeb5bf" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#cfd5df" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#f4f6f9" stopOpacity="0.86" />
          </linearGradient>
        </defs>
        <rect width="280" height="340" fill="url(#netBg)" />
        <rect width="280" height="340" fill="url(#netHub)" />

        {/* Subtle Topology Elevation Rings */}
        <ellipse cx="140" cy="144" rx="108" ry="62" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="3 6" />
        <ellipse cx="140" cy="144" rx="74" ry="42" stroke="rgba(174, 181, 191, 0.22)" strokeWidth="1" />

        {/* Mesh Backbone Connections */}
        <path d="M58 148 L140 94 L222 142 L182 198 L94 196 Z" stroke="rgba(255,255,255,0.16)" strokeWidth="1.1" />
        <path d="M58 148 L140 144 L222 142 M140 94 L140 144 L182 198 M140 144 L94 196" stroke="url(#netLink)" strokeWidth="1.4" />
        <path d="M44 102 Q 140 62 232 98" stroke="rgba(174, 181, 191, 0.36)" strokeWidth="1.1" strokeDasharray="4 5" />

        {/* Isometric Core Router Rack Centerpiece */}
        <polygon points="140,118 168,133 140,148 112,133" fill="rgba(174, 181, 191, 0.24)" stroke="#cfd5df" strokeWidth="1.2" />
        <polygon points="112,133 140,148 140,168 112,153" fill="rgba(24,20,24,0.88)" stroke="rgba(255,255,255,0.24)" strokeWidth="1" />
        <polygon points="168,133 140,148 140,168 168,153" fill="rgba(14,12,16,0.94)" stroke="rgba(174, 181, 191, 0.45)" strokeWidth="1" />
        <circle cx="140" cy="133" r="4.2" fill="#f4f6f9" />

        {/* Satellite Edge Nodes */}
        {[
          { x: 58, y: 148 },
          { x: 140, y: 94 },
          { x: 222, y: 142 },
          { x: 182, y: 198 },
          { x: 94, y: 196 },
        ].map((n, idx) => (
          <g key={idx}>
            <circle cx={n.x} cy={n.y} r="9" fill="rgba(14,13,18,0.88)" stroke="rgba(174, 181, 191, 0.65)" strokeWidth="1.1" />
            <circle cx={n.x} cy={n.y} r="2.8" fill={idx % 2 === 0 ? '#f4f6f9' : '#cfd5df'} />
          </g>
        ))}

        {/* Animated Packet Flow Dots */}
        <circle cx="99" cy="146" r="2.4" fill="#f4f6f9" />
        <circle cx="182" cy="143" r="2.4" fill="#cfd5df" />
      </svg>
    );
  }

  if (variant === 'cyber') {
    return (
      <svg className="tv-artifact-art" viewBox="0 0 280 340" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="cybBg" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#121319" />
            <stop offset="55%" stopColor="#26130d" />
            <stop offset="100%" stopColor="#070609" />
          </linearGradient>
          <radialGradient id="cybAura" cx="50%" cy="44%" r="48%">
            <stop offset="0%" stopColor="#aeb5bf" stopOpacity="0.44" />
            <stop offset="60%" stopColor="#aeb5bf" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#070609" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="cybShield" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
            <stop offset="50%" stopColor="#aeb5bf" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0b0a0e" stopOpacity="0.82" />
          </linearGradient>
        </defs>
        <rect width="280" height="340" fill="url(#cybBg)" />
        <rect width="280" height="340" fill="url(#cybAura)" />

        {/* Cloud Infrastructure Stacked Layers */}
        <path d="M54 96 H226 M40 144 H240 M54 192 H226" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="2 6" />
        <circle cx="140" cy="144" r="82" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="6 6" />

        {/* Zero-Trust Hexagonal Security Shield */}
        <path
          d="M140 66 L204 94 V148 C204 188 176 216 140 230 C104 216 76 188 76 148 V94 Z"
          fill="url(#cybShield)"
          stroke="rgba(174, 181, 191, 0.72)"
          strokeWidth="1.5"
        />
        <path
          d="M140 84 L188 106 V146 C188 176 167 198 140 209 C113 198 92 176 92 146 V106 Z"
          fill="rgba(10,10,14,0.68)"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="1"
        />

        {/* Cryptographic Keyhole / Auth Core */}
        <rect x="122" y="138" width="36" height="28" rx="6" fill="rgba(174, 181, 191, 0.2)" stroke="#cfd5df" strokeWidth="1.3" />
        <path d="M129 138 V128 A11 11 0 0 1 151 128 V138" stroke="#f4f6f9" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="140" cy="151" r="3.4" fill="#f4f6f9" />

        {/* Laser Inspection Scan Beam */}
        <line x1="48" y1="152" x2="232" y2="152" stroke="#cfd5df" strokeWidth="1.2" opacity="0.65" />
        <circle cx="76" cy="148" r="2.8" fill="#cfd5df" />
        <circle cx="204" cy="148" r="2.8" fill="#cfd5df" />
      </svg>
    );
  }

  return (
    <svg className="tv-artifact-art" viewBox="0 0 280 340" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="sysBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#161519" />
          <stop offset="52%" stopColor="#27170f" />
          <stop offset="100%" stopColor="#08070a" />
        </linearGradient>
        <radialGradient id="sysCore" cx="50%" cy="44%" r="48%">
          <stop offset="0%" stopColor="#f4f6f9" stopOpacity="0.48" />
          <stop offset="38%" stopColor="#cfd5df" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#08070a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="280" height="340" fill="url(#sysBg)" />
      <rect width="280" height="340" fill="url(#sysCore)" />

      {/* LiDAR Telemetry Arcs */}
      <circle cx="140" cy="144" r="96" stroke="rgba(255,255,255,0.09)" strokeWidth="1" strokeDasharray="3 8" />
      <circle cx="140" cy="144" r="70" stroke="rgba(174, 181, 191, 0.28)" strokeWidth="1.1" strokeDasharray="24 12" />
      <path d="M140 144 L212 96 A86 86 0 0 1 218 176 Z" fill="rgba(174, 181, 191, 0.12)" />

      {/* PCB Copper Signal Bus Traces */}
      <path d="M44 114 H92 L112 132 M44 174 H92 L112 156" stroke="rgba(174, 181, 191, 0.65)" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M236 114 H188 L168 132 M236 174 H188 L168 156" stroke="rgba(255,255,255,0.34)" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M140 58 V106 M140 182 V226" stroke="rgba(174, 181, 191, 0.52)" strokeWidth="1.2" />

      {/* Embedded Controller SoC Die */}
      <rect x="110" y="114" width="60" height="60" rx="10" fill="rgba(14,13,18,0.92)" stroke="#cfd5df" strokeWidth="1.4" />
      <rect x="122" y="126" width="36" height="36" rx="5" fill="rgba(174, 181, 191, 0.2)" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
      <circle cx="140" cy="144" r="6" fill="#f4f6f9" />
      <circle cx="44" cy="114" r="2.6" fill="#cfd5df" />
      <circle cx="236" cy="174" r="2.6" fill="#f4f6f9" />
    </svg>
  );
}

/**
 * Tactile tilted 3-card interactive artifact stack with auto-cycling,
 * rotating border glow, meaningful club SVGs, and refined Manrope switcher dock.
 */
function DomainArtifactDeck({
  activeIndex = 0,
  onSelectDomain,
  onPauseChange,
}) {
  const stackRef = useRef(null);
  const qRotRef = useRef({ rx: null, ry: null });
  const total = HERO_DOMAINS.length;

  useEffect(() => {
    const el = stackRef.current;
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!el || reducedMotion || window.innerWidth <= 900) return undefined;

    gsap.set(el, { transformPerspective: 1100 });
    qRotRef.current.rx = gsap.quickTo(el, 'rotationX', { duration: 0.2, ease: 'power2.out' });
    qRotRef.current.ry = gsap.quickTo(el, 'rotationY', { duration: 0.2, ease: 'power2.out' });

    return () => {
      qRotRef.current.rx = null;
      qRotRef.current.ry = null;
    };
  }, []);

  function handlePointerMove(e) {
    const { rx, ry } = qRotRef.current;
    if (!rx || !ry) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    rx(-ny * 10);
    ry(nx * 13);
  }

  function handlePointerLeave() {
    if (qRotRef.current.rx) qRotRef.current.rx(0);
    if (qRotRef.current.ry) qRotRef.current.ry(0);
    if (onPauseChange) onPauseChange(false);
  }

  return (
    <div
      className="tv-artifact-deck"
      aria-label="Club core technical pillars"
      onMouseEnter={() => onPauseChange && onPauseChange(true)}
      onMouseLeave={handlePointerLeave}
      onFocus={() => onPauseChange && onPauseChange(true)}
      onBlur={() => onPauseChange && onPauseChange(false)}
      onPointerMove={handlePointerMove}
    >
      <div ref={stackRef} className="tv-artifact-stack">
        {HERO_DOMAINS.map((domain, idx) => {
          const offset = (idx - activeIndex + total) % total;
          const isFront = offset === 0;
          return (
            <div
              key={domain.id}
              className={`tv-artifact-card${isFront ? ' is-front' : ''}`}
              data-depth={offset}
              style={{ '--card-accent': domain.hue }}
              onClick={() => {
                if (!isFront && onSelectDomain) onSelectDomain(idx);
              }}
            >
              {/* Rotating glowing border comet */}
              <span className="tv-artifact-border-glow" aria-hidden="true" />
              <div className="tv-artifact-inner">
                <PillarArtworkSvg variant={domain.id} />
                <div className="tv-artifact-scrim" aria-hidden="true" />

                <div className="tv-artifact-top">
                  <span className="tv-artifact-index">{domain.index}</span>
                  {isFront ? (
                    <a
                      href={domain.href}
                      className="tv-artifact-launch"
                      aria-label={`Explore ${domain.title}`}
                    >
                      <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 13L13 5M7 5h6v6" />
                      </svg>
                    </a>
                  ) : (
                    <span className="tv-artifact-peek-tag">{domain.code}</span>
                  )}
                </div>

                <div className="tv-artifact-bottom">
                  <span className="tv-artifact-code">{domain.code}</span>
                  <h2 className="tv-artifact-title">{domain.title}</h2>
                  <p className="tv-artifact-sub">{domain.subtitle}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Crisp Editorial Dock With Generous Clearance Below Cards */}
      <div className="tv-artifact-tabs" role="tablist" aria-label="Switch domain artifact">
        {HERO_DOMAINS.map((domain, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={domain.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`tv-artifact-tab${isSelected ? ' is-active' : ''}`}
              onClick={() => onSelectDomain && onSelectDomain(idx)}
            >
              <span className="tv-artifact-tab-num">{domain.index}</span>
              <span className="tv-artifact-tab-name">{domain.title.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default memo(DomainArtifactDeck);
