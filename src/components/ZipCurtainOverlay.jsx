export default function ZipCurtainOverlay() {
  return (
    <>
      {/* Single-source-of-truth curved trail + progressive V-unzip paper curtain with interlocking teeth */}
      <svg
        className="zip-curved-svg"
        id="zipCurvedSvg"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="zipCurtainGrad" gradientUnits="userSpaceOnUse" cx="500" cy="540" r="560">
            <stop offset="0%" stopColor="#35180d" />
            <stop offset="32%" stopColor="#190e0a" />
            <stop offset="66%" stopColor="#090808" />
            <stop offset="100%" stopColor="#020202" />
          </radialGradient>
          <filter id="zipGrainFilter" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.76 0.45" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <pattern id="zipGrainPat" patternUnits="userSpaceOnUse" width="95" height="165">
            <rect width="95" height="165" filter="url(#zipGrainFilter)" opacity="0.85" />
          </pattern>
          <mask id="launchTrailMask">
            <path
              id="launchTrailReveal"
              d="M 500 500 C 605 390, 665 215, 700 0"
              fill="none"
              stroke="#ffffff"
              strokeWidth="22"
              strokeLinecap="round"
            />
          </mask>
          <path
            id="zipSeamPath"
            d="M 700 0 C 665 215, 605 390, 500 500 C 420 590, 355 765, 300 1000"
            fill="none"
          />
        </defs>

        <g id="zipHalfTop">
          <path
            id="zipShadowLeft"
            d="M 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0"
            fill="none"
            stroke="rgba(0, 0, 0, 0.56)"
            strokeWidth="28"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            opacity="0"
          />
          <path
            id="zipCurtainLeft"
            d="M -40 -400 L 700 -400 L 700 0 C 665 215, 605 390, 500 500 C 420 590, 355 765, 300 1000 L 300 1400 L -40 1400 Z"
            fill="url(#zipCurtainGrad)"
          />
          <path
            id="zipGrainLeft"
            d="M -40 -400 L 700 -400 L 700 0 C 665 215, 605 390, 500 500 C 420 590, 355 765, 300 1000 L 300 1400 L -40 1400 Z"
            fill="url(#zipGrainPat)"
            opacity="0.30"
            style={{ mixBlendMode: 'screen' }}
          />
          <path
            id="zipTapeLeft"
            d="M 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0"
            fill="none"
            stroke="#181414"
            strokeWidth="14"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            opacity="0"
          />
          <path
            id="zipTeethLeft"
            d="M 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0"
            fill="none"
            stroke="#cfc8bc"
            strokeWidth="8.5"
            strokeDasharray="4.5 9.5"
            strokeDashoffset="0"
            strokeLinecap="butt"
            vectorEffect="non-scaling-stroke"
            opacity="0"
          />
        </g>

        <g id="zipHalfBottom">
          <path
            id="zipShadowRight"
            d="M 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0"
            fill="none"
            stroke="rgba(0, 0, 0, 0.62)"
            strokeWidth="30"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            opacity="0"
          />
          <path
            id="zipCurtainRight"
            d="M 700 -400 L 1040 -400 L 1040 1400 L 300 1400 L 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0 Z"
            fill="url(#zipCurtainGrad)"
          />
          <path
            id="zipGrainRight"
            d="M 700 -400 L 1040 -400 L 1040 1400 L 300 1400 L 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0 Z"
            fill="url(#zipGrainPat)"
            opacity="0.30"
            style={{ mixBlendMode: 'screen' }}
          />
          <path
            id="zipTapeRight"
            d="M 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0"
            fill="none"
            stroke="#181414"
            strokeWidth="14"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            opacity="0"
          />
          <path
            id="zipTeethRight"
            d="M 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0"
            fill="none"
            stroke="#cfc8bc"
            strokeWidth="8.5"
            strokeDasharray="4.5 9.5"
            strokeDashoffset="7"
            strokeLinecap="butt"
            vectorEffect="non-scaling-stroke"
            opacity="0"
          />
        </g>

        <path
          id="launchTrailPath"
          d="M 500 500 C 605 390, 665 215, 700 0"
          fill="none"
          stroke="#f4f1ea"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeDasharray="9 11"
          mask="url(#launchTrailMask)"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <div className="zip-curved-tab" id="zipCurvedTab" aria-hidden="true">
        <svg viewBox="0 0 40 66" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="6" y="2" width="28" height="23" rx="6" fill="#df5a12" stroke="#1b1815" strokeWidth="2.2"/>
          <rect x="11" y="7" width="18" height="10" rx="2.5" fill="#fbf7ee" stroke="#1b1815" strokeWidth="1.5"/>
          <line x1="20" y1="7" x2="20" y2="17" stroke="#df5a12" strokeWidth="1.6"/>
          <rect x="16" y="21" width="8" height="7" rx="2" fill="#f5efe5" stroke="#1b1815" strokeWidth="1.6"/>
          <path d="M13 27 H27 L29.5 55 C29.8 60 26.2 64 20 64 C13.8 64 10.2 60 10.5 55 Z" fill="#1b1815" stroke="#fbf7ee" strokeWidth="1.4"/>
          <circle cx="20" cy="49" r="4.2" fill="#f5efe5"/>
          <line x1="20" y1="32" x2="20" y2="41" stroke="#df5a12" strokeWidth="1.8" strokeLinecap="round"/>
        </svg>
      </div>

      <button className="scroll-cue" id="scrollCue" type="button">
        <span className="scroll-cue-row">
          <span className="scroll-cue-serif">Scroll</span>
          <span className="scroll-cue-mono">to unveil</span>
          <svg className="ui-icon scroll-arrow" viewBox="0 0 16 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 2v19M3 16l5 5 5-5"/>
          </svg>
        </span>
        <span className="scroll-cue-ornament" aria-hidden="true">
          <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 9l6 6 6-6"/>
          </svg>
        </span>
      </button>
    </>
  );
}
