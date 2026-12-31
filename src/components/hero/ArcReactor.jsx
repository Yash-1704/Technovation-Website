import { memo, useEffect, useRef, useState } from 'react';

const COIL_ANGLES = Array.from({ length: 10 }, (_, i) => i * 36);
const LUG_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);
const TICK_ANGLES = Array.from({ length: 36 }, (_, i) => i * 10);

function ArcReactor({
  idPrefix = 'tvReactor',
  disableShockwave = false,
  silverTheme = false,
  useNLogo = false,
}) {
  const [overdrive, setOverdrive] = useState(false);
  const timerRef = useRef(0);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  function triggerOverdrive() {
    if (disableShockwave) return;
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
            <stop offset="0%" stopColor={silverTheme ? '#e4e8ef' : '#cfd5df'} />
            <stop offset="48%" stopColor={silverTheme ? '#9ca4b0' : '#aeb5bf'} />
            <stop offset="100%" stopColor={silverTheme ? '#3f4550' : '#7a2608'} />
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
        {!disableShockwave && (
          <>
            <circle className="tv-reactor-bloom" cx="60" cy="60" r="84" fill={`url(#${idPrefix}Bloom)`} />
            <circle className="tv-reactor-flare" cx="60" cy="60" r="54" stroke="#cfd5df" strokeWidth="3" opacity="0" />
          </>
        )}

        {/* Outer Machined Titanium-Charcoal Bezel */}
        <circle cx="60" cy="60" r="52.5" fill="#0c0d11" stroke="rgba(210, 218, 228, 0.22)" strokeWidth="0.9" />
        <circle cx="60" cy="60" r="51" fill={`url(#${idPrefix}Bezel)`} stroke="rgba(255, 255, 255, 0.28)" strokeWidth="1.4" />
        <circle cx="60" cy="60" r="46.5" fill="none" stroke="#08090c" strokeWidth="1.6" />
        <circle cx="60" cy="60" r="45.2" fill="none" stroke="rgba(186, 194, 206, 0.28)" strokeWidth="0.6" strokeDasharray="2 3" />

        {/* 36 Precision Outer Calibration Ticks */}
        <g opacity="0.7">
          {TICK_ANGLES.map((deg) => (
            <line
              key={deg}
              x1="60"
              y1={deg % 30 === 0 ? '8.4' : '9.5'}
              x2="60"
              y2="11.2"
              stroke={deg % 30 === 0 ? 'rgba(220, 226, 235, 0.72)' : 'rgba(155, 163, 176, 0.36)'}
              strokeWidth={deg % 30 === 0 ? '0.9' : '0.5'}
              transform={`rotate(${deg} 60 60)`}
            />
          ))}
        </g>

        {/* 12 Precision Perimeter Mounting Lugs & Recessed Rivets */}
        <g className="tv-reactor-lugs">
          {LUG_ANGLES.map((deg) => (
            <g key={deg} transform={`rotate(${deg} 60 60)`}>
              <rect x="58.2" y="10.4" width="3.6" height="4.8" rx="0.8" fill="#4f5668" stroke="#0a0b0e" strokeWidth="0.7" />
              <circle cx="60" cy="12.8" r="0.85" fill="#cfd5df" opacity="0.9" />
              <circle cx="60" cy="12.8" r="0.35" fill="#181b22" />
              {/* Inter-lug micro hex bolt */}
              <circle cx="60" cy="13.2" r="0.95" fill="#232730" stroke="rgba(210, 218, 228, 0.28)" strokeWidth="0.4" transform="rotate(15 60 60)" />
            </g>
          ))}
        </g>

        {/* Deep Stator Trench */}
        <circle cx="60" cy="60" r="43.5" fill="#090a0e" stroke="rgba(174, 181, 191, 0.3)" strokeWidth="0.9" />
        <circle cx="60" cy="60" r="39.5" fill="none" stroke="rgba(150, 158, 170, 0.16)" strokeWidth="0.7" />

        {/* 10 Radial Electromagnetic Induction Coils */}
        <g className="tv-reactor-coils">
          {COIL_ANGLES.map((deg) => (
            <g key={deg} transform={`rotate(${deg} 60 60)`}>
              {/* Trace bridge connecting coil to bezel */}
              <line x1="60" y1="15.2" x2="60" y2="18.2" stroke="rgba(200, 208, 220, 0.45)" strokeWidth="0.9" />
              {/* Outer Clamp Bracket */}
              <path d="M54.5 18.2 H65.5 L64.4 22.5 H55.6 Z" fill="#2a2e38" stroke="#0b0c10" strokeWidth="0.8" />
              <circle cx="56.4" cy="20.3" r="0.55" fill="#aeb6c2" opacity="0.7" />
              <circle cx="63.6" cy="20.3" r="0.55" fill="#aeb6c2" opacity="0.7" />
              {/* Brushed Coil Block */}
              <path
                d="M55.2 21.8 H64.8 L63.1 33.8 H56.9 Z"
                fill={`url(#${idPrefix}Coil)`}
                stroke="#14171d"
                strokeWidth="0.8"
                strokeLinejoin="round"
              />
              {/* Winding Ribs */}
              <line x1="55.8" y1="24.2" x2="64.2" y2="24.2" stroke="rgba(220, 226, 236, 0.65)" strokeWidth="0.85" />
              <line x1="56.1" y1="26.8" x2="63.9" y2="26.8" stroke="rgba(220, 226, 236, 0.65)" strokeWidth="0.85" />
              <line x1="56.4" y1="29.4" x2="63.6" y2="29.4" stroke="rgba(220, 226, 236, 0.6)" strokeWidth="0.85" />
              <line x1="56.7" y1="31.8" x2="63.3" y2="31.8" stroke="rgba(220, 226, 236, 0.5)" strokeWidth="0.85" />
              {/* Inner Stator Clamp & Pin */}
              <rect x="57.2" y="33.5" width="5.6" height="2.8" rx="0.6" fill="#323744" stroke="#0d0f13" strokeWidth="0.4" />
              <circle cx="60" cy="34.9" r="0.6" fill="#cfd5df" opacity="0.75" />
              {/* Inter-coil stator separator vane */}
              <line x1="60" y1="21.5" x2="60" y2="32.8" stroke="rgba(165, 174, 188, 0.28)" strokeWidth="0.8" transform="rotate(18 60 60)" />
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
            stroke="rgba(195, 203, 215, 0.55)"
            strokeWidth="0.8"
            strokeDasharray="4 10"
          />
          <circle
            cx="60"
            cy="60"
            r="23.8"
            fill="none"
            stroke="rgba(174, 181, 191, 0.35)"
            strokeWidth="0.6"
            strokeDasharray="2 4"
          />
        </g>

        {/* Glowing Secondary Energy Ring */}
        <circle cx="60" cy="60" r="21.5" fill="#0d0e13" stroke={`url(#${idPrefix}RingGlow)`} strokeWidth="2.8" />
        <circle cx="60" cy="60" r="18.2" fill="none" stroke="rgba(207, 213, 223, 0.52)" strokeWidth="0.9" />

        {/* Radiant Plasma Core */}
        <circle className="tv-reactor-core" cx="60" cy="60" r="17.5" fill={`url(#${idPrefix}Core)`} />

        {useNLogo ? (
          <>
            {/* Dark Recessed Seat & Machined Inner Reticle Behind Upright N Core */}
            <circle cx="60" cy="60" r="16.4" fill="#0d0f14" stroke="rgba(220, 226, 236, 0.5)" strokeWidth="0.9" />
            <circle cx="60" cy="60" r="14.6" fill="none" stroke="rgba(165, 174, 188, 0.3)" strokeWidth="0.6" strokeDasharray="3 3" />
            <circle cx="60" cy="60" r="12.2" fill="none" stroke="rgba(225, 232, 242, 0.24)" strokeWidth="0.5" />
            <g stroke="rgba(210, 218, 228, 0.42)" strokeWidth="0.7" strokeLinecap="round">
              <line x1="60" y1="43.8" x2="60" y2="46.2" />
              <line x1="60" y1="73.8" x2="60" y2="76.2" />
              <line x1="43.8" y1="60" x2="46.2" y2="60" />
              <line x1="73.8" y1="60" x2="76.2" y2="60" />
            </g>
          </>
        ) : (
          <>
            {/* 3 Emitter Struts & Central Triangle Aperture */}
            <g stroke="#1b1d24" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M60 41.5 V48.5" />
              <path d="M44 69.2 L50.1 65.7" />
              <path d="M76 69.2 L69.9 65.7" />
            </g>
            <g stroke="rgba(28, 31, 38, 0.55)" strokeWidth="0.8" strokeLinecap="round">
              <path d="M60 72 V77.5" />
              <path d="M49.5 53.5 L45 50.8" />
              <path d="M70.5 53.5 L75 50.8" />
            </g>
            <polygon
              points="60,48.5 70,65.8 50,65.8"
              fill="rgba(207, 213, 223, 0.28)"
              stroke="#f4f6f9"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <polygon
              points="60,52.8 66.2,63.5 53.8,63.5"
              fill="none"
              stroke="rgba(30, 34, 42, 0.45)"
              strokeWidth="0.7"
              strokeLinejoin="round"
            />
            <circle cx="60" cy="60" r="5.2" fill="#ffffff" />
            <circle cx="60" cy="60" r="2.2" fill="#dce2ec" />
          </>
        )}

        {/* Specular Glass Glint */}
        <path
          d="M36 39 A 32 32 0 0 1 78 33"
          stroke="rgba(255, 255, 255, 0.34)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Stationary Detailed Chrome-Glass Technovation N Medallion */}
      {useNLogo && (
        <svg
          className="tv-reactor-n-overlay"
          viewBox="0 0 100 100"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`${idPrefix}NBacking`} cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#353b46" />
              <stop offset="55%" stopColor="#14171d" />
              <stop offset="100%" stopColor="#07080b" />
            </radialGradient>
            <linearGradient id={`${idPrefix}NMetal`} x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="22%" stopColor="#e8edf5" />
              <stop offset="50%" stopColor="#9aa5b8" />
              <stop offset="76%" stopColor="#f2f6fc" />
              <stop offset="100%" stopColor="#778296" />
            </linearGradient>
            <linearGradient id={`${idPrefix}NSheen`} x1="0%" y1="0%" x2="100%" y2="85%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.76" />
              <stop offset="32%" stopColor="#ffffff" stopOpacity="0.16" />
              <stop offset="54%" stopColor="#d4deee" stopOpacity="0.04" />
              <stop offset="78%" stopColor="#ffffff" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.48" />
            </linearGradient>
            <linearGradient id={`${idPrefix}NRim`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
              <stop offset="50%" stopColor="#cfd8e6" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.76" />
            </linearGradient>
          </defs>

          {/* Machined Recessed Medallion Dome */}
          <circle cx="50" cy="50" r="46" fill={`url(#${idPrefix}NBacking)`} stroke="rgba(226, 232, 240, 0.52)" strokeWidth="2.4" />
          <circle cx="50" cy="50" r="41" fill="none" stroke="rgba(255, 255, 255, 0.14)" strokeWidth="1" />

          {/* Exact Navbar Technovation N Logo — Centered & Scaled */}
          <g transform="translate(22 22) scale(0.56)">
            <path
              d="M5 3.5 H23.5 Q26.5 3.5 28.4 5.9 L95.3 91.6 Q97.6 94.5 93.9 96.5 Q93.1 96.9 92 96.9 H71.5 Q68.4 96.9 66.5 94.4 L32.2 48.2 Q30 45.2 30 48.9 V93.2 Q30 96.9 26.3 96.9 H6.7 Q3 96.9 3 93.2 V7.2 Q3 3.5 5 3.5 Z"
              fill={`url(#${idPrefix}NMetal)`}
              stroke={`url(#${idPrefix}NRim)`}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M5 3.5 H23.5 Q26.5 3.5 28.4 5.9 L95.3 91.6 Q97.6 94.5 93.9 96.5 Q93.1 96.9 92 96.9 H71.5 Q68.4 96.9 66.5 94.4 L32.2 48.2 Q30 45.2 30 48.9 V93.2 Q30 96.9 26.3 96.9 H6.7 Q3 96.9 3 93.2 V7.2 Q3 3.5 5 3.5 Z"
              fill={`url(#${idPrefix}NSheen)`}
            />
            <path
              d="M67.2 3.5 H93.2 Q96.9 3.5 96.9 7.2 V34.8 Q96.9 38.8 93.5 37.8 Q92.4 37.5 91.5 36.4 L64.8 7.9 Q62.3 5.2 65.5 3.7 Q66.3 3.5 67.2 3.5 Z"
              fill={`url(#${idPrefix}NMetal)`}
              stroke={`url(#${idPrefix}NRim)`}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M67.2 3.5 H93.2 Q96.9 3.5 96.9 7.2 V34.8 Q96.9 38.8 93.5 37.8 Q92.4 37.5 91.5 36.4 L64.8 7.9 Q62.3 5.2 65.5 3.7 Q66.3 3.5 67.2 3.5 Z"
              fill={`url(#${idPrefix}NSheen)`}
            />
          </g>

          {/* Subtle Top Specular Arc on Glass Medallion */}
          <path
            d="M22 30 A 34 34 0 0 1 70 20"
            stroke="rgba(255, 255, 255, 0.36)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      )}
    </span>
  );
}

export default memo(ArcReactor);
