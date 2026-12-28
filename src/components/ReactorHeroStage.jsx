import { memo } from 'react';

/**
 * Full-Bleed Aerospace Portal & TECHN[O]VATION Hero Stage.
 * Clean atmospheric gradient + subtle film grain (no dotted/dashed background lines!),
 * larger commanding Manrope 800 wordmark, and a detailed 12-segment interlocking O-socket.
 */
function ReactorHeroStage() {
  return (
    <section
      className="rh-stage"
      id="reactorHeroStage"
      aria-label="Technovation hero showcase"
    >
      {/* Clean Smooth Atmospheric Studio Backdrop + Subtle Analog Grain */}
      <div className="rh-studio-bg" aria-hidden="true">
        <div className="rh-studio-grain" />
      </div>

      {/* Scenes 3–5 Centered Large Production Wordmark: TECHN [PORTAL SOCKET] VATION */}
      <div className="rh-wordmark-layer" id="rhWordmarkLayer">
        <div className="rh-wordmark-frame">
          <h1 className="rh-tech-wordmark" id="rhWordmark" aria-label="TECHNOVATION">
            <span className="rh-wgroup rh-wgroup--left" id="rhLeftLetters">
              {['T', 'E', 'C', 'H', 'N'].map((ch, idx) => (
                <span key={ch} className="rh-ch-wrap" style={{ '--ch-i': 4 - idx }}>
                  <span className="rh-ch rh-ch--bone">{ch}</span>
                  <span className="rh-ch rh-ch--orange" aria-hidden="true">{ch}</span>
                </span>
              ))}
            </span>

            {/* Detailed 12-Segment Interlocking Aerospace Portal O-Socket */}
            <span className="rh-o-socket" id="rhOSocket" aria-hidden="true">
              <span className="rh-socket-flange" />
              <span className="rh-socket-bowl" />
              <svg className="rh-socket-svg" viewBox="0 0 200 200" fill="none">
                <defs>
                  <radialGradient id="rhSockWell" cx="50%" cy="46%" r="54%">
                    <stop offset="0%" stopColor="#1e2734" />
                    <stop offset="56%" stopColor="#101620" />
                    <stop offset="100%" stopColor="#06090e" />
                  </radialGradient>
                </defs>

                {/* Deep recessed cylindrical portal bowl */}
                <circle cx="100" cy="100" r="80" fill="url(#rhSockWell)" />

                {/* 12 Heavy Interlocking Aerospace Armor Blocks around outer portal flange */}
                {Array.from({ length: 12 }).map((_, i) => {
                  const deg = i * 30;
                  const isCard = i % 3 === 0;
                  return (
                    <g key={`seg-${i}`} transform={`rotate(${deg} 100 100)`}>
                      <path
                        d="M84 5 H116 L112 22 H88 Z"
                        fill={isCard ? '#4d5b70' : '#3d495b'}
                        stroke="#0b0f16"
                        strokeWidth="1.4"
                      />
                      <path
                        d="M87 8 H113"
                        stroke="rgba(210,228,248,0.34)"
                        strokeWidth="1"
                        strokeLinecap="round"
                      />
                      {isCard ? (
                        <rect
                          className="rh-sock-card"
                          x="98"
                          y="9"
                          width="4"
                          height="9"
                          rx="1"
                          fill="#f79642"
                        />
                      ) : (
                        <rect
                          className="rh-sock-slit"
                          x="91"
                          y="14"
                          width="18"
                          height="2.2"
                          rx="0.8"
                          fill="#8ad8ff"
                        />
                      )}
                    </g>
                  );
                })}

                {/* Stepped inner machined steel turbine & contact grooves */}
                <circle cx="100" cy="100" r="78" stroke="rgba(186,210,236,0.42)" strokeWidth="1.5" />
                <circle cx="100" cy="100" r="73" stroke="#080c12" strokeWidth="5.5" />
                <circle cx="100" cy="100" r="69" stroke="rgba(138,216,255,0.48)" strokeWidth="1.4" />
                <circle cx="100" cy="100" r="62" stroke="rgba(205,218,236,0.22)" strokeWidth="1.2" strokeDasharray="10 4" />
                <circle cx="100" cy="100" r="53" stroke="rgba(232,138,66,0.38)" strokeWidth="1.4" />
                <circle cx="100" cy="100" r="42" stroke="rgba(138,216,255,0.26)" strokeWidth="1" strokeDasharray="4 4" />

                {/* 16 micro precision socket-head mounting bolts */}
                {Array.from({ length: 16 }).map((_, i) => {
                  const a = (i * Math.PI * 2) / 16;
                  const bx = Number((100 + Math.cos(a) * 65.5).toFixed(2));
                  const by = Number((100 + Math.sin(a) * 65.5).toFixed(2));
                  return (
                    <circle
                      key={`bt-${i}`}
                      cx={bx}
                      cy={by}
                      r="1.9"
                      fill={i % 4 === 0 ? '#e8964c' : '#a8bdd4'}
                      stroke="#0a0e14"
                      strokeWidth="0.7"
                    />
                  );
                })}

                {/* 12 radial recessed contact pin louvers */}
                {Array.from({ length: 12 }).map((_, i) => {
                  const a = (i * Math.PI * 2) / 12 + Math.PI / 12;
                  const x1 = Number((100 + Math.cos(a) * 72).toFixed(2));
                  const y1 = Number((100 + Math.sin(a) * 72).toFixed(2));
                  const x2 = Number((100 + Math.cos(a) * 56).toFixed(2));
                  const y2 = Number((100 + Math.sin(a) * 56).toFixed(2));
                  return (
                    <line
                      key={`pin-${i}`}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={i % 3 === 0 ? 'rgba(235,142,68,0.65)' : 'rgba(176,198,224,0.42)'}
                      strokeWidth={i % 3 === 0 ? '2.6' : '1.4'}
                      strokeLinecap="round"
                    />
                  );
                })}

                <circle cx="100" cy="100" r="24" fill="#090d14" stroke="rgba(138,216,255,0.34)" strokeWidth="1.2" />
              </svg>
              <span className="rh-socket-flash" id="rhSocketFlash" />
            </span>

            <span className="rh-wgroup rh-wgroup--right" id="rhRightLetters">
              {['V', 'A', 'T', 'I', 'O', 'N'].map((ch, idx) => (
                <span key={`${ch}-${idx}`} className="rh-ch-wrap" style={{ '--ch-i': idx }}>
                  <span className="rh-ch rh-ch--bone">{ch}</span>
                  <span className="rh-ch rh-ch--orange" aria-hidden="true">{ch}</span>
                </span>
              ))}
            </span>
          </h1>

          {/* Authentic Club Subhead & Tactile Keyboard-Key Buttons */}
          <div className="rh-activation-ui" id="rhActivationUi">
            <p className="rh-tagline">
              The Networking Club <span className="rh-tagline-sep">·</span> Learn, Build &amp; <em className="rh-tagline-serif">Innovate</em>
            </p>
            <div className="rh-cta-row">
              <a href="#aboutSection" className="rh-cta rh-cta--primary">
                <span>Explore Our Club</span>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3.5 8h9M8.5 3.5L13 8l-4.5 4.5" />
                </svg>
              </a>
              <a href="#departmentsSection" className="rh-cta rh-cta--secondary">
                <span>Join Technovation</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Continuous Three.js WebGL Stage */}
      <div className="rh-canvas-wrap" id="reactor3DCanvas" aria-hidden="true">
        <div className="rh-fallback-ring-wrap">
          <span className="rh-fallback-glow" />
        </div>
      </div>

      {/* Minimal Skip Button */}
      <button
        type="button"
        className="rh-skip-btn"
        id="rhSkipIntro"
        aria-label="Skip intro"
      >
        Skip
      </button>

      {/* Minimal Loader Ring */}
      <div className="rh-loader" id="rhLoader" aria-hidden="true">
        <div className="rh-loader-ring">
          <span className="rh-loader-arc" />
          <span className="rh-loader-core" />
        </div>
      </div>
    </section>
  );
}

export default memo(ReactorHeroStage);
