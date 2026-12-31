import { memo, useEffect, useRef, useState } from 'react';

const COIL_ANGLES = Array.from({ length: 10 }, (_, i) => i * 36);
const LUG_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);

function ArcReactor({ idPrefix = 'tvReactor' }) {
  const [overdrive, setOverdrive] = useState(false);
  const timerRef = useRef(0);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  function triggerOverdrive() {
    setOverdrive(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setOverdrive(false), 950);
  }

  return (
    <span
      className={`tv-reactor-o${overdrive ? ' is-overdrive' : ''}`}
      id={`${idPrefix}O`}
      onClick={triggerOverdrive}
      onMouseEnter={triggerOverdrive}
      title="Pulse Arc Core"
    >
      <span className="sr-only">o</span>
      <svg
        className="tv-reactor-svg"
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`${idPrefix}Bloom`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f4f6f9" stopOpacity="0.9" />
            <stop offset="28%" stopColor="#cfd5df" stopOpacity="0.64" />
            <stop offset="60%" stopColor="#aeb5bf" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#aeb5bf" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`${idPrefix}Bezel`} x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="#353840" />
            <stop offset="45%" stopColor="#16161a" />
            <stop offset="100%" stopColor="#050507" />
          </linearGradient>

          <linearGradient id={`${idPrefix}InnerMetal`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#26282e" />
            <stop offset="100%" stopColor="#0b0b0d" />
          </linearGradient>

          <linearGradient id={`${idPrefix}Coil`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#cfd5df" />
            <stop offset="45%" stopColor="#aeb5bf" />
            <stop offset="100%" stopColor="#7a2608" />
          </linearGradient>

          <radialGradient id={`${idPrefix}Core`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="28%" stopColor="#f4f6f9" />
            <stop offset="62%" stopColor="#cfd5df" />
            <stop offset="88%" stopColor="#aeb5bf" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#aeb5bf" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`${idPrefix}RingGlow`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f4f6f9" />
            <stop offset="50%" stopColor="#aeb5bf" />
            <stop offset="100%" stopColor="#cfd5df" />
          </linearGradient>
        </defs>

        {/* Ambient Reactor Aura & Stage-2 Ignition Shockwave */}
        <circle className="tv-reactor-bloom" cx="60" cy="60" r="84" fill={`url(#${idPrefix}Bloom)`} />
        <circle className="tv-reactor-flare" cx="60" cy="60" r="54" stroke="#cfd5df" strokeWidth="3" opacity="0" />

        {/* Outer Machined Titanium-Charcoal Bezel */}
        <circle cx="60" cy="60" r="51" fill={`url(#${idPrefix}Bezel)`} stroke="rgba(255, 255, 255, 0.24)" strokeWidth="1.4" />
        <circle cx="60" cy="60" r="46.5" fill="none" stroke="#08090c" strokeWidth="1.6" />

        {/* 12 Precision Perimeter Mounting Lugs */}
        <g className="tv-reactor-lugs">
          {LUG_ANGLES.map((deg) => (
            <g key={deg} transform={`rotate(${deg} 60 60)`}>
              <rect x="58.2" y="9.2" width="3.6" height="4.8" rx="0.8" fill="#4f5668" stroke="#0a0b0e" strokeWidth="0.7" />
              <circle cx="60" cy="11.6" r="0.8" fill="#cfd5df" opacity="0.85" />
            </g>
          ))}
        </g>

        {/* Deep Stator Trench */}
        <circle cx="60" cy="60" r="43.5" fill="#090a0e" stroke="rgba(174, 181, 191, 0.28)" strokeWidth="0.9" />

        {/* 10 Radial Electromagnetic Induction Coils */}
        <g className="tv-reactor-coils">
          {COIL_ANGLES.map((deg) => (
            <g key={deg} transform={`rotate(${deg} 60 60)`}>
              {/* Outer Clamp Bracket */}
              <path d="M54.5 18.2 H65.5 L64.4 22.5 H55.6 Z" fill="#2a2e38" stroke="#0b0c10" strokeWidth="0.8" />
              {/* Glowing Copper-Orange Coil Block */}
              <path
                d="M55.2 21.8 H64.8 L63.1 33.8 H56.9 Z"
                fill={`url(#${idPrefix}Coil)`}
                stroke="#221006"
                strokeWidth="0.8"
                strokeLinejoin="round"
              />
              {/* Winding Ribs */}
              <line x1="55.8" y1="25.2" x2="64.2" y2="25.2" stroke="rgba(207, 213, 2234, 0.55)" strokeWidth="0.85" />
              <line x1="56.2" y1="28.2" x2="63.8" y2="28.2" stroke="rgba(207, 213, 2234, 0.55)" strokeWidth="0.85" />
              <line x1="56.6" y1="31.2" x2="63.4" y2="31.2" stroke="rgba(207, 213, 2234, 0.45)" strokeWidth="0.85" />
              {/* Inner Stator Clamp */}
              <rect x="57.2" y="33.5" width="5.6" height="2.6" rx="0.6" fill="#323744" />
            </g>
          ))}
        </g>

        {/* Counter-Rotating Precision Aperture Ring */}
        <g className="tv-reactor-aperture">
          <circle
            cx="60"
            cy="60"
            r="26.5"
            fill="none"
            stroke={`url(#${idPrefix}InnerMetal)`}
            strokeWidth="4.6"
            strokeDasharray="16 5.5 6 5.5"
          />
          <circle
            cx="60"
            cy="60"
            r="28.6"
            fill="none"
            stroke="rgba(174, 181, 191, 0.55)"
            strokeWidth="0.8"
            strokeDasharray="4 10"
          />
        </g>

        {/* Glowing Secondary Energy Ring */}
        <circle cx="60" cy="60" r="21.5" fill="#0d0e13" stroke={`url(#${idPrefix}RingGlow)`} strokeWidth="2.8" />
        <circle cx="60" cy="60" r="18.2" fill="none" stroke="rgba(207, 213, 2234, 0.45)" strokeWidth="0.9" />

        {/* Radiant Plasma Core */}
        <circle className="tv-reactor-core" cx="60" cy="60" r="17.5" fill={`url(#${idPrefix}Core)`} />

        {/* 3 Emitter Struts & Central Triangle Aperture */}
        <g stroke="#1b1d24" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M60 41.5 V48.5" />
          <path d="M44 69.2 L50.1 65.7" />
          <path d="M76 69.2 L69.9 65.7" />
        </g>
        <polygon
          points="60,48.5 70,65.8 50,65.8"
          fill="rgba(207, 213, 2232, 0.24)"
          stroke="#f4f6f9"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="60" cy="60" r="5.2" fill="#ffffff" />

        {/* Specular Glass Glint */}
        <path
          d="M36 39 A 32 32 0 0 1 78 33"
          stroke="rgba(255, 255, 255, 0.34)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export default memo(ArcReactor);
