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

      {/* Futuristic Activated Lab Backdrop (smoothly reveals behind parting portal doors!) */}
      <div className="rh-activated-bg" id="rhActivatedBg" aria-hidden="true">
        <div className="rh-vol-beam rh-vol-beam--orange" />
        <div className="rh-vol-beam rh-vol-beam--blue" />
        <div className="rh-deck-grid" />
        <svg className="rh-orbital-hud" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
          <defs>
            <linearGradient id="rhHudLine" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="rgba(174, 181, 191, 0)" />
              <stop offset="28%" stopColor="rgba(174, 181, 191, 0.28)" />
              <stop offset="50%" stopColor="rgba(56,168,255,0.34)" />
              <stop offset="72%" stopColor="rgba(174, 181, 191, 0.28)" />
              <stop offset="100%" stopColor="rgba(174, 181, 191, 0)" />
            </linearGradient>
            <radialGradient id="rhArcFade" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.9" />
              <stop offset="68%" stopColor="#fff" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <mask id="rhOrbMask">
              <rect width="1440" height="900" fill="url(#rhArcFade)" />
            </mask>
          </defs>
          <g mask="url(#rhOrbMask)">
            {/* Subtle concentric machined orbital rings behind the docked arc reactor */}
            <circle cx="720" cy="450" r="210" stroke="rgba(56,168,255,0.22)" strokeWidth="1" />
            <circle cx="720" cy="450" r="315" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
            <circle cx="720" cy="450" r="440" stroke="rgba(174, 181, 191, 0.14)" strokeWidth="1" />
            <circle cx="720" cy="450" r="590" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
            {/* Precision horizontal & diagonal aerospace datum lines */}
            <line x1="0" y1="450" x2="1440" y2="450" stroke="url(#rhHudLine)" strokeWidth="1" />
            <line x1="720" y1="120" x2="720" y2="780" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
            <line x1="360" y1="90" x2="1080" y2="810" stroke="rgba(56,168,255,0.06)" strokeWidth="1" />
            <line x1="1080" y1="90" x2="360" y2="810" stroke="rgba(174, 181, 191, 0.06)" strokeWidth="1" />
            {/* Subtle degree ticks along r = 315 */}
            {Array.from({ length: 24 }).map((_, i) => {
              const a = (i * Math.PI * 2) / 24;
              const inner = i % 6 === 0 ? 302 : 309;
              const x1 = Number((720 + Math.cos(a) * inner).toFixed(1));
              const y1 = Number((450 + Math.sin(a) * inner).toFixed(1));
              const x2 = Number((720 + Math.cos(a) * 321).toFixed(1));
              const y2 = Number((450 + Math.sin(a) * 321).toFixed(1));
              return (
                <line
                  key={`tk-${i}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={i % 6 === 0 ? 'rgba(174, 181, 191, 0.34)' : 'rgba(138,216,255,0.18)'}
                  strokeWidth={i % 6 === 0 ? '1.5' : '1'}
                />
              );
            })}
          </g>
        </svg>
        <div className="rh-ambient-motes">
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={`m-${i}`}
              className={`rh-mote${i % 3 === 0 ? ' is-blue' : ''}`}
              style={{
                left: `${(i * 7.3 + 4) % 96}%`,
                top: `${(i * 19 + 12) % 88}%`,
                animationDelay: `${-(i * 1.1).toFixed(1)}s`,
                animationDuration: `${(11 + (i % 5) * 2.2).toFixed(1)}s`,
              }}
            />
          ))}
        </div>
      </div>

      {/* Scenes 3–5 Centered Large 3D Aerospace Wordmark: TECHN [PORTAL SOCKET] VATION */}
      <div className="rh-wordmark-layer" id="rhWordmarkLayer">
        <div className="rh-wordmark-frame">
          <h1 className="rh-tech-wordmark" id="rhWordmark" aria-label="TECHNOVATION">
            <span className="rh-wgroup rh-wgroup--left" id="rhLeftLetters">
              {['T', 'E', 'C', 'H', 'N'].map((ch, idx) => (
                <span key={ch} className="rh-ch-wrap" style={{ '--ch-i': 4 - idx }}>
                  <span className="rh-ch rh-ch--depth" aria-hidden="true">{ch}</span>
                  <span className="rh-ch rh-ch--bone">{ch}</span>
                  <span className="rh-ch rh-ch--orange" data-ch={ch} aria-hidden="true">{ch}</span>
                </span>
              ))}
            </span>

            {/* Precision CNC-Machined Interlocking Aerospace Circuit Receptor O-Socket */}
            <span className="rh-o-socket" id="rhOSocket" aria-hidden="true">
              <span className="rh-socket-flange" />
              <span className="rh-socket-bowl" />
              <svg className="rh-socket-svg" viewBox="0 0 200 200" fill="none">
                <defs>
                  <radialGradient id="rhSockWell" cx="50%" cy="46%" r="54%">
                    <stop offset="0%" stopColor="#1b222c" />
                    <stop offset="52%" stopColor="#0d1118" />
                    <stop offset="86%" stopColor="#05070a" />
                    <stop offset="100%" stopColor="#020305" />
                  </radialGradient>
                  <linearGradient id="rhJawGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#687280" />
                    <stop offset="48%" stopColor="#353b45" />
                    <stop offset="100%" stopColor="#1b1f26" />
                  </linearGradient>
                  <linearGradient id="rhCopperBus" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#cfd5df" />
                    <stop offset="50%" stopColor="#9c5222" />
                    <stop offset="100%" stopColor="#cfd5df" />
                  </linearGradient>
                </defs>

                {/* Deep recessed cylindrical docking well */}
                <circle cx="100" cy="100" r="82" fill="url(#rhSockWell)" />

                {/* Fine outer bevel & recessed shadow groove */}
                <circle cx="100" cy="100" r="97.5" stroke="rgba(220,228,240,0.34)" strokeWidth="1" />
                <circle cx="100" cy="100" r="95" stroke="#080a0e" strokeWidth="2.4" />

                {/* 36 Precision vernier degree ticks around outer chamfer */}
                {Array.from({ length: 36 }).map((_, i) => {
                  const a = (i * Math.PI * 2) / 36;
                  const major = i % 3 === 0;
                  const r1 = major ? 90.5 : 92.2;
                  const r2 = 94.8;
                  return (
                    <line
                      key={`vtk-${i}`}
                      x1={Number((100 + Math.cos(a) * r1).toFixed(2))}
                      y1={Number((100 + Math.sin(a) * r1).toFixed(2))}
                      x2={Number((100 + Math.cos(a) * r2).toFixed(2))}
                      y2={Number((100 + Math.sin(a) * r2).toFixed(2))}
                      stroke={major ? 'rgba(232,238,246,0.52)' : 'rgba(165,176,192,0.24)'}
                      strokeWidth={major ? '1.1' : '0.7'}
                    />
                  );
                })}

                {/* 12 Articulated interlocking steel armor jaws with twin hex rivets & grip teeth */}
                {Array.from({ length: 12 }).map((_, i) => {
                  const deg = i * 30;
                  const isCard = i % 3 === 0;
                  return (
                    <g key={`seg-${i}`} transform={`rotate(${deg} 100 100)`}>
                      <path
                        d="M83 4.5 H117 L113.5 22.5 H108 L106.5 19.5 H93.5 L92 22.5 H86.5 Z"
                        fill="url(#rhJawGrad)"
                        stroke="#090b10"
                        strokeWidth="1.3"
                        strokeLinejoin="round"
                      />
                      {/* Machined top bevel specular */}
                      <path
                        d="M86 6.8 H114"
                        stroke="rgba(235,242,250,0.42)"
                        strokeWidth="0.9"
                        strokeLinecap="round"
                      />
                      {/* Recessed slot cavity */}
                      <rect x="91" y="10.2" width="18" height="6.2" rx="1" fill="#090c11" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
                      {/* Twin precision mounting hex rivets */}
                      <circle cx="87.2" cy="14" r="1.5" fill="#181d25" stroke="rgba(210,220,234,0.48)" strokeWidth="0.6" />
                      <circle cx="112.8" cy="14" r="1.5" fill="#181d25" stroke="rgba(210,220,234,0.48)" strokeWidth="0.6" />
                      {isCard ? (
                        <>
                          <rect className="rh-sock-latch" x="96.5" y="11.2" width="7" height="4.2" rx="0.8" />
                          {/* Heavy inward cardinal locking dog */}
                          <path d="M93.5 22.5 H106.5 L104.5 29 H95.5 Z" fill="#2c333e" stroke="#080b10" strokeWidth="1" />
                          <rect className="rh-sock-latch" x="97.5" y="24.2" width="5" height="2.6" rx="0.6" />
                        </>
                      ) : (
                        <>
                          <rect className="rh-sock-slit" x="92.8" y="12.2" width="14.4" height="2.2" rx="0.7" fill="#69c6ff" />
                          {/* Micro grip teeth along inner arc */}
                          <rect x="95.5" y="20.4" width="2.2" height="3.2" fill="#222832" />
                          <rect x="102.3" y="20.4" width="2.2" height="3.2" fill="#222832" />
                        </>
                      )}
                    </g>
                  );
                })}

                {/* Dual horizontal power-bus coupler leads feeding TECHN & VATION */}
                <path className="rh-sock-accent" d="M2 95 H17 M2 105 H17 M183 95 H198 M183 105 H198" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
                <line x1="2" y1="100" x2="22" y2="100" className="rh-sock-accent" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="178" y1="100" x2="198" y2="100" className="rh-sock-accent" strokeWidth="2.4" strokeLinecap="round" />

                {/* Stepped inner gasket trenches & etched copper PCB busbar traces */}
                <circle cx="100" cy="100" r="78" stroke="rgba(196,208,224,0.44)" strokeWidth="1.4" />
                <circle cx="100" cy="100" r="74" stroke="#06080c" strokeWidth="6" />
                <circle cx="100" cy="100" r="70.5" stroke="url(#rhCopperBus)" strokeWidth="1.5" strokeDasharray="16 5 3 5" opacity="0.82" />
                <circle cx="100" cy="100" r="66.5" className="rh-sock-accent" strokeWidth="1.1" strokeDasharray="8 6" opacity="0.72" />
                <circle cx="100" cy="100" r="61.5" stroke="#06080c" strokeWidth="4.2" />
                <circle cx="100" cy="100" r="57.5" stroke="rgba(210,222,238,0.28)" strokeWidth="1.2" strokeDasharray="11 4" />
                <circle cx="100" cy="100" r="51" stroke="url(#rhCopperBus)" strokeWidth="1.3" opacity="0.65" />
                <circle cx="100" cy="100" r="42" stroke="rgba(120,198,255,0.28)" strokeWidth="1" strokeDasharray="3 4" />

                {/* 24 Etched radial PCB micro-traces & solder vias */}
                {Array.from({ length: 24 }).map((_, i) => {
                  const a = (i * Math.PI * 2) / 24;
                  const x1 = Number((100 + Math.cos(a) * 73.5).toFixed(2));
                  const y1 = Number((100 + Math.sin(a) * 73.5).toFixed(2));
                  const x2 = Number((100 + Math.cos(a) * (i % 2 === 0 ? 58 : 63.5)).toFixed(2));
                  const y2 = Number((100 + Math.sin(a) * (i % 2 === 0 ? 58 : 63.5)).toFixed(2));
                  return (
                    <g key={`pcb-${i}`}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={i % 6 === 0 ? 'rgba(174, 181, 191, 0.78)' : 'rgba(130,194,244,0.36)'}
                        strokeWidth={i % 6 === 0 ? '1.8' : '0.9'}
                        strokeLinecap="round"
                      />
                      <circle
                        cx={x2}
                        cy={y2}
                        r={i % 6 === 0 ? '1.6' : '1.0'}
                        fill={i % 6 === 0 ? '#cfd5df' : '#96c8f4'}
                        stroke="#070a0f"
                        strokeWidth="0.5"
                      />
                    </g>
                  );
                })}

                {/* 16 Precision recessed socket-head mounting screws */}
                {Array.from({ length: 16 }).map((_, i) => {
                  const a = (i * Math.PI * 2) / 16 + Math.PI / 16;
                  const bx = Number((100 + Math.cos(a) * 68.5).toFixed(2));
                  const by = Number((100 + Math.sin(a) * 68.5).toFixed(2));
                  return (
                    <g key={`bt-${i}`}>
                      <circle cx={bx} cy={by} r="2.2" fill="#0b0e14" stroke="rgba(220,228,240,0.44)" strokeWidth="0.6" />
                      <circle cx={bx} cy={by} r="1.05" fill={i % 4 === 0 ? '#cfd5df' : '#a8b6c8'} />
                    </g>
                  );
                })}

                {/* 18 Inner turbine stator blades framing the dark receptor core */}
                {Array.from({ length: 18 }).map((_, i) => {
                  const a = (i * Math.PI * 2) / 18;
                  const x1 = Number((100 + Math.cos(a) * 48.5).toFixed(2));
                  const y1 = Number((100 + Math.sin(a) * 48.5).toFixed(2));
                  const x2 = Number((100 + Math.cos(a + 0.14) * 28).toFixed(2));
                  const y2 = Number((100 + Math.sin(a + 0.14) * 28).toFixed(2));
                  return (
                    <line
                      key={`st-${i}`}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={i % 3 === 0 ? 'rgba(228,236,246,0.34)' : 'rgba(130,148,172,0.22)'}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  );
                })}

                <circle cx="100" cy="100" r="26" fill="#06080c" stroke="rgba(128,200,255,0.40)" strokeWidth="1.3" />
                <circle cx="100" cy="100" r="19" fill="#020305" stroke="rgba(174, 181, 191, 0.28)" strokeWidth="0.9" strokeDasharray="4 3" />
              </svg>
              <span className="rh-socket-flash" id="rhSocketFlash" />
            </span>

            <span className="rh-wgroup rh-wgroup--right" id="rhRightLetters">
              {['V', 'A', 'T', 'I', 'O', 'N'].map((ch, idx) => (
                <span key={`${ch}-${idx}`} className="rh-ch-wrap" style={{ '--ch-i': idx }}>
                  <span className="rh-ch rh-ch--depth" aria-hidden="true">{ch}</span>
                  <span className="rh-ch rh-ch--bone">{ch}</span>
                  <span className="rh-ch rh-ch--orange" data-ch={ch} aria-hidden="true">{ch}</span>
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
