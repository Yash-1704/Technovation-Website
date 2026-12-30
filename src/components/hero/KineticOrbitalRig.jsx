import { memo } from 'react';

const CORNER_REGISTRATIONS = [
  { id: 'tl', x: 56, y: 84, code: 'NODE · 01', align: 'start' },
  { id: 'tr', x: 1384, y: 84, code: 'EDITION · 26', align: 'end' },
  { id: 'bl', x: 56, y: 836, code: '28.54°N · 77.27°E', align: 'start' },
  { id: 'br', x: 1384, y: 836, code: 'SIGNAL · LIVE', align: 'end' },
];

const STAR_SPARKS = [
  { x: 356, y: 232, s: 1.0, delay: '0s' },
  { x: 1126, y: 214, s: 1.25, delay: '1.1s' },
  { x: 244, y: 632, s: 0.85, delay: '2.2s' },
  { x: 1188, y: 654, s: 1.1, delay: '0.6s' },
];

const DOMAIN_ANGLES = [-16, 12, 38];

/**
 * Full-stage SVG architectural orbital telemetry rig + sculptural smoked-glass torus.
 * Responds to pointer coordinates via CSS custom properties (--hero-px, --hero-py)
 * and rotates vernier rings when switching the active club domain.
 */
function KineticOrbitalRig({ activeDomain = 0 }) {
  const ringShift = DOMAIN_ANGLES[activeDomain % DOMAIN_ANGLES.length];

  return (
    <div className="tv-orbital-rig" aria-hidden="true">
      <svg
        className="tv-orbital-svg"
        viewBox="0 0 1440 900"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          {/* Sleek Smoked-Glass Optical Ring Gradients */}
          <radialGradient id="torusObsidianRing" cx="50%" cy="48%" r="52%">
            <stop offset="72%" stopColor="#070606" stopOpacity="0" />
            <stop offset="81%" stopColor="#121015" stopOpacity="0.48" />
            <stop offset="86%" stopColor="#ffffff" stopOpacity="0.14" />
            <stop offset="89%" stopColor="#aeb5bf" stopOpacity="0.14" />
            <stop offset="93%" stopColor="#0b0a0d" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#070606" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="torusSpecularArc" x1="15%" y1="10%" x2="88%" y2="85%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.58" />
            <stop offset="28%" stopColor="#cfd5df" stopOpacity="0.46" />
            <stop offset="62%" stopColor="#aeb5bf" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="torusCounterArc" x1="82%" y1="90%" x2="18%" y2="12%">
            <stop offset="0%" stopColor="#cfd5df" stopOpacity="0.48" />
            <stop offset="44%" stopColor="#aeb5bf" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="orbitalHairline" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.03" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.24" />
            <stop offset="72%" stopColor="#cfd5df" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.04" />
          </linearGradient>

          <linearGradient id="raySlice" x1="18%" y1="0%" x2="78%" y2="100%">
            <stop offset="0%" stopColor="#f4f6f9" stopOpacity="0.18" />
            <stop offset="38%" stopColor="#cfd5df" stopOpacity="0.11" />
            <stop offset="100%" stopColor="#aeb5bf" stopOpacity="0" />
          </linearGradient>

          <filter id="orbitBeamGlow" x="-15%" y="-25%" width="130%" height="150%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="sparkGlow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="2.4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Sculptural Smoked-Glass Optical Ring Centered Behind Lockup */}
        <g
          className="tv-rig-torus"
          style={{ transform: `rotate(${ringShift}deg)` }}
        >
          <circle cx="720" cy="450" r="326" fill="url(#torusObsidianRing)" />
          <path
            d="M 442 312 A 312 312 0 0 1 992 296"
            stroke="url(#torusSpecularArc)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M 984 604 A 312 312 0 0 1 464 616"
            stroke="url(#torusCounterArc)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle
            cx="720"
            cy="450"
            r="268"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="1"
            strokeDasharray="3 11"
          />
        </g>

        {/* Sweeping Inclined Orbital Ellipses + Luminous Moving Arc */}
        <g className="tv-rig-orbits">
          <ellipse
            cx="720"
            cy="450"
            rx="615"
            ry="236"
            transform="rotate(-14 720 450)"
            stroke="url(#orbitalHairline)"
            strokeWidth="1"
          />
          {/* Outer diffused orange glow around moving arc */}
          <ellipse
            className="tv-orbit-pulse tv-orbit-pulse--glow"
            cx="720"
            cy="450"
            rx="615"
            ry="236"
            transform="rotate(-14 720 450)"
            stroke="#aeb5bf"
            strokeWidth="5"
            strokeDasharray="110 954"
            strokeLinecap="round"
            opacity="0.58"
            filter="url(#orbitBeamGlow)"
          />
          {/* Crisp molten core of moving arc */}
          <ellipse
            className="tv-orbit-pulse"
            cx="720"
            cy="450"
            rx="615"
            ry="236"
            transform="rotate(-14 720 450)"
            stroke="#cfd5df"
            strokeWidth="1.7"
            strokeDasharray="92 972"
            strokeLinecap="round"
            opacity="0.92"
          />
          <ellipse
            cx="720"
            cy="450"
            rx="540"
            ry="198"
            transform="rotate(11 720 450)"
            stroke="rgba(96, 165, 250, 0.28)"
            strokeWidth="0.95"
            strokeDasharray="4 8"
          />
        </g>

        {/* Top Concentric Chain Rings */}
        <g className="tv-rig-chains" opacity="0.34">
          {[-24, -12, 0, 12, 24].map((dx) => (
            <circle
              key={`lc-${dx}`}
              cx={260 + dx}
              cy={116}
              r="14"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="0.75"
            />
          ))}
          {[-24, -12, 0, 12, 24].map((dx) => (
            <circle
              key={`rc-${dx}`}
              cx={1180 + dx}
              cy={116}
              r="14"
              stroke="rgba(96,165,250,0.52)"
              strokeWidth="0.75"
            />
          ))}
        </g>

        {/* Four-Point Star-Sparks at Orbital Nodes */}
        {STAR_SPARKS.map((sp, i) => (
          <g
            key={i}
            className="tv-rig-spark"
            style={{ animationDelay: sp.delay }}
            transform={`translate(${sp.x} ${sp.y}) scale(${sp.s})`}
            filter="url(#sparkGlow)"
          >
            <path
              d="M0 -11 L2.1 -2.1 L11 0 L2.1 2.1 L0 11 L-2.1 2.1 L-11 0 L-2.1 -2.1 Z"
              fill="#f4f6f9"
            />
            <circle cx="0" cy="0" r="14" stroke="rgba(174, 181, 191, 0.36)" strokeWidth="0.75" />
          </g>
        ))}

        {/* Perimeter Calibration Crosshairs '+' & Coordinates */}
        {CORNER_REGISTRATIONS.map((c) => {
          const textX = c.align === 'start' ? c.x + 18 : c.x - 18;
          return (
            <g key={c.id} className="tv-rig-corner">
              <line x1={c.x - 7} y1={c.y} x2={c.x + 7} y2={c.y} stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
              <line x1={c.x} y1={c.y - 7} x2={c.x} y2={c.y + 7} stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
              <circle cx={c.x} cy={c.y} r="10.5" stroke={c.id === 'tr' || c.id === 'bl' ? 'rgba(96, 165, 250, 0.42)' : 'rgba(174, 181, 191, 0.34)'} strokeWidth="0.75" />
              <text
                x={textX}
                y={c.y + 3.5}
                textAnchor={c.align}
                fill="rgba(255, 255, 255, 0.42)"
                fontFamily="var(--font-mono)"
                fontSize="10"
                letterSpacing="1.8"
              >
                {c.code}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default memo(KineticOrbitalRig);
