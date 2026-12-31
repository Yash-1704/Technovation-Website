import '../styles/legacyIntro.css';

const COIL_ANGLES = Array.from({ length: 10 }, (_, i) => i * 36);
const LUG_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);
const METER_SEGMENTS = Array.from({ length: 24 }, (_, i) => i);
const WAVE_BARS = [14, 24, 18, 34, 28, 42, 22, 36, 30, 16, 26, 20, 32, 18];

export default function TypewriterStage() {
  return (
    <>
      <div className="stage-warmth" id="stageWarmth" aria-hidden="true"></div>

      {/* Subtle Stark-lab drafting grid & viewfinder HUD frame */}
      <div className="hr-blueprint-bg" id="hrBlueprintBg" aria-hidden="true">
        <span className="hr-corner hr-corner--tl" />
        <span className="hr-corner hr-corner--tr" />
        <span className="hr-corner hr-corner--bl" />
        <span className="hr-corner hr-corner--br" />

        <svg className="hr-outer-arcs" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
          <circle cx="720" cy="360" r="320" stroke="rgba(255,255,255,0.035)" strokeWidth="1" strokeDasharray="4 14" />
          <circle cx="720" cy="360" r="460" stroke="rgba(174, 181, 191, 0.055)" strokeWidth="1" />
          <circle cx="720" cy="360" r="610" stroke="rgba(255,255,255,0.025)" strokeWidth="1" strokeDasharray="2 10" />
          <line x1="0" y1="360" x2="1440" y2="360" stroke="rgba(255,255,255,0.025)" strokeWidth="1" />
          <line x1="720" y1="0" x2="720" y2="900" stroke="rgba(255,255,255,0.025)" strokeWidth="1" />
        </svg>
      </div>

      {/* Flanking techy HUD cards, network mesh & waveform telemetry */}
      <div className="bg-space-tech hr-tech-layer" id="bgSpaceTech" aria-hidden="true">
        {/* Left-side modules */}
        <div className="bg-zip-side" id="bgSideLeft">
          <div className="hr-hud-card hr-hud-card--tl">
            <span className="hr-hud-label">
              <span className="hr-hud-dot" />
              CORE · MK-XXVI
            </span>
            <span className="hr-hud-value">TECHNOVATION</span>
            <span className="hr-hud-sub">EST. 2019 · NETWORKING CLUB</span>
          </div>

          <svg className="hr-trace hr-trace--left" viewBox="0 0 280 210" fill="none">
            <path d="M0 36 H92 L126 70 H226" stroke="rgba(174, 181, 191, 0.38)" strokeWidth="1.2" />
            <path d="M0 112 H66 L102 148 H200" stroke="rgba(244,241,234,0.16)" strokeWidth="1" strokeDasharray="4 6" />
            <path d="M40 36 V14 H140" stroke="rgba(244,241,234,0.14)" strokeWidth="1" />
            <circle cx="226" cy="70" r="3.5" fill="#aeb5bf" />
            <circle cx="200" cy="148" r="2.8" fill="rgba(244,241,234,0.6)" />
            <circle cx="140" cy="14" r="2.5" fill="#cfd5df" />
            <rect x="86" y="64" width="12" height="12" rx="2" stroke="rgba(174, 181, 191, 0.5)" strokeWidth="1" fill="rgba(16,14,16,0.85)" />
          </svg>

          {/* Compact Network Topology Mesh card */}
          <div className="hr-hud-card hr-hud-card--midl">
            <span className="hr-hud-label">MESH TOPOLOGY</span>
            <svg className="hr-mesh-svg" viewBox="0 0 180 64" fill="none">
              <path d="M16 42 L58 18 L108 38 L160 16 M58 18 L84 52 L108 38 M16 42 L84 52 M108 38 L152 50" stroke="rgba(244,241,234,0.22)" strokeWidth="1" />
              <circle cx="16" cy="42" r="3.5" fill="#f4f1ea" opacity="0.7" />
              <circle cx="58" cy="18" r="4" fill="#aeb5bf" />
              <circle cx="84" cy="52" r="3" fill="#cfd5df" opacity="0.8" />
              <circle cx="108" cy="38" r="4.5" fill="#cfd5df" />
              <circle cx="160" cy="16" r="3.5" fill="#f4f1ea" opacity="0.8" />
              <circle cx="152" cy="50" r="2.8" fill="#aeb5bf" opacity="0.75" />
            </svg>
            <span className="hr-hud-sub">6 nodes · packets nominal</span>
          </div>

          <div className="hr-hud-card hr-hud-card--bl">
            <span className="hr-hud-label">SYSTEM STATUS</span>
            <span className="hr-hud-value" id="hrStatusLabel">STANDBY</span>
            <span className="hr-hud-sub">Scroll to energize core</span>
          </div>
        </div>

        {/* Right-side modules */}
        <div className="bg-zip-side" id="bgSideRight">
          <div className="hr-hud-card hr-hud-card--tr">
            <span className="hr-hud-label">CORE OUTPUT</span>
            <span className="hr-hud-value hr-hud-value--accent" id="hrPowerPct">000%</span>
            <div className="hr-power-track">
              <span className="hr-power-fill" id="hrPowerFill" />
            </div>
          </div>

          <svg className="hr-trace hr-trace--right" viewBox="0 0 280 210" fill="none">
            <path d="M280 48 H180 L144 84 H52" stroke="rgba(174, 181, 191, 0.38)" strokeWidth="1.2" />
            <path d="M280 124 H202 L166 160 H74" stroke="rgba(244,241,234,0.16)" strokeWidth="1" strokeDasharray="4 6" />
            <circle cx="52" cy="84" r="3.5" fill="#cfd5df" />
            <circle cx="74" cy="160" r="2.8" fill="rgba(244,241,234,0.6)" />
            <circle cx="212" cy="48" r="14" stroke="rgba(244,241,234,0.14)" strokeWidth="1" strokeDasharray="3 4" />
            <circle cx="212" cy="48" r="5" stroke="rgba(174, 181, 191, 0.55)" strokeWidth="1" />
          </svg>

          {/* Signal Spectrum card */}
          <div className="hr-hud-card hr-hud-card--midr">
            <span className="hr-hud-label">SIGNAL · 2.48 GHz</span>
            <svg className="hr-spec-svg" viewBox="0 0 180 54" fill="none">
              {WAVE_BARS.map((h, i) => (
                <rect
                  key={i}
                  x={6 + i * 12.2}
                  y={50 - h}
                  width="6.5"
                  height={h}
                  rx="1.5"
                  fill={i % 3 === 1 ? '#aeb5bf' : 'rgba(244,241,234,0.36)'}
                />
              ))}
            </svg>
            <span className="hr-hud-sub">Carrier lock · low latency</span>
          </div>

          <div className="hr-hud-card hr-hud-card--br">
            <span className="hr-hud-label">DISCIPLINES</span>
            <span className="hr-hud-value">SYSTEMS · HW</span>
            <span className="hr-hud-sub">AI · Security · Networking</span>
          </div>
        </div>
      </div>

      {/* Central Scroll-Driven Arc Reactor Stage (Cherenkov startup pulse inspired) */}
      <div className="hr-stage" id="homeReactorStage" aria-hidden="true">
        {/* Saturated chamber floodlight wash (echoes dark pool flooding with Cherenkov glow) */}
        <div className="hr-chamber-wash" id="hrChamberWash" />

        <div className="hr-ripples">
          <span className="hr-rays" id="hrRays" />
          <span className="hr-ripple hr-ripple--1" id="hrRipple1" />
          <span className="hr-ripple hr-ripple--2" id="hrRipple2" />
          <span className="hr-ripple hr-ripple--3" id="hrRipple3" />
          <span className="hr-cherenkov-ring" id="hrCherenkovRing" />
          <span className="hr-flash" id="hrFlash" />
        </div>

        <div className="hr-assembly" id="hrAssembly">
          {/* Outer Engraved Bezel Ring (both top & bottom now read right-side up!) */}
          <div className="hr-bezel-ring" id="hrBezelRing">
            <svg viewBox="0 0 360 360" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <path id="hrEngraveTop" d="M 46 180 A 134 134 0 0 1 314 180" />
                <path id="hrEngraveBot" d="M 46 180 A 134 134 0 0 0 314 180" />
              </defs>
              <circle cx="180" cy="180" r="168" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="2 9" />
              <circle cx="180" cy="180" r="154" stroke="rgba(174, 181, 191, 0.24)" strokeWidth="1" />
              <circle cx="180" cy="180" r="118" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <g stroke="rgba(244,241,234,0.22)" strokeWidth="1.2">
                <line x1="180" y1="16" x2="180" y2="26" />
                <line x1="180" y1="334" x2="180" y2="344" />
                <line x1="16" y1="180" x2="26" y2="180" />
                <line x1="334" y1="180" x2="344" y2="180" />
              </g>
              <text className="hr-engrave-text" fill="rgba(244,241,234,0.52)">
                <textPath href="#hrEngraveTop" startOffset="50%" textAnchor="middle">
                  PROOF THAT TECHNOVATION HAS A HEART
                </textPath>
              </text>
              <text className="hr-engrave-text hr-engrave-text--sub" fill="rgba(174, 181, 191, 0.78)" dy="9">
                <textPath href="#hrEngraveBot" startOffset="50%" textAnchor="middle">
                  MK-XXVI CORE · EDITION 2026
                </textPath>
              </text>
            </svg>
          </div>

          <div className="hr-core-wrap" id="hrCoreWrap">
            {/* Ambient periodic seismic pulse waves (reactor stays solid & stationary — no spin!) */}
            <span className="hr-seismic-ring" aria-hidden="true" />
            <span className="hr-seismic-ring hr-seismic-ring--delayed" aria-hidden="true" />
            <svg
              className="hr-reactor-svg"
              viewBox="0 0 120 120"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <radialGradient id="hrBloom" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#f4f6f9" stopOpacity="0.95" />
                  <stop offset="28%" stopColor="#cfd5df" stopOpacity="0.62" />
                  <stop offset="60%" stopColor="#aeb5bf" stopOpacity="0.26" />
                  <stop offset="100%" stopColor="#aeb5bf" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="hrBezel" x1="15%" y1="10%" x2="85%" y2="90%">
                  <stop offset="0%" stopColor="#3a3e48" />
                  <stop offset="45%" stopColor="#16161b" />
                  <stop offset="100%" stopColor="#050507" />
                </linearGradient>
                <linearGradient id="hrInnerMetal" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#2c3038" />
                  <stop offset="100%" stopColor="#0b0b0e" />
                </linearGradient>
                <linearGradient id="hrCoil" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#cfd5df" />
                  <stop offset="48%" stopColor="#aeb5bf" />
                  <stop offset="100%" stopColor="#7a2608" />
                </linearGradient>
                <radialGradient id="hrCoreGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="28%" stopColor="#f4f6f9" />
                  <stop offset="62%" stopColor="#cfd5df" />
                  <stop offset="88%" stopColor="#aeb5bf" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#aeb5bf" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="hrRingGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f4f6f9" />
                  <stop offset="50%" stopColor="#aeb5bf" />
                  <stop offset="100%" stopColor="#cfd5df" />
                </linearGradient>
              </defs>

              <circle className="hr-bloom" id="hrBloomCircle" cx="60" cy="60" r="82" fill="url(#hrBloom)" />

              <circle cx="60" cy="60" r="51.5" fill="url(#hrBezel)" stroke="rgba(255,255,255,0.26)" strokeWidth="1.4" />
              <circle cx="60" cy="60" r="46.5" fill="none" stroke="#08090c" strokeWidth="1.6" />

              <g className="hr-lugs">
                {LUG_ANGLES.map((deg) => (
                  <g key={deg} transform={`rotate(${deg} 60 60)`}>
                    <rect x="58.2" y="9.2" width="3.6" height="4.8" rx="0.8" fill="#525a6c" stroke="#0a0b0e" strokeWidth="0.7" />
                    <circle className="hr-lug-led" cx="60" cy="11.6" r="0.85" fill="#aeb5bf" />
                  </g>
                ))}
              </g>

              <circle cx="60" cy="60" r="43.5" fill="#090a0e" stroke="rgba(174, 181, 191, 0.32)" strokeWidth="0.9" />

              <g className="hr-coils" id="hrCoils">
                {COIL_ANGLES.map((deg, idx) => (
                  <g key={deg} transform={`rotate(${deg} 60 60)`}>
                    <path d="M54.5 18.2 H65.5 L64.4 22.5 H55.6 Z" fill="#2a2e38" stroke="#0b0c10" strokeWidth="0.8" />
                    <path
                      className="hr-coil-glow"
                      data-coil={idx}
                      d="M55.2 21.8 H64.8 L63.1 33.8 H56.9 Z"
                      fill="url(#hrCoil)"
                      stroke="#221006"
                      strokeWidth="0.8"
                      strokeLinejoin="round"
                    />
                    <line x1="55.8" y1="25.2" x2="64.2" y2="25.2" stroke="rgba(207, 213, 2234,0.55)" strokeWidth="0.85" />
                    <line x1="56.2" y1="28.2" x2="63.8" y2="28.2" stroke="rgba(207, 213, 2234,0.55)" strokeWidth="0.85" />
                    <line x1="56.6" y1="31.2" x2="63.4" y2="31.2" stroke="rgba(207, 213, 2234,0.42)" strokeWidth="0.85" />
                    <rect x="57.2" y="33.5" width="5.6" height="2.6" rx="0.6" fill="#323744" />
                  </g>
                ))}
              </g>

              <g className="hr-aperture" id="hrAperture">
                <circle
                  cx="60"
                  cy="60"
                  r="26.5"
                  fill="none"
                  stroke="url(#hrInnerMetal)"
                  strokeWidth="4.6"
                  strokeDasharray="16 5.5 6 5.5"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="28.6"
                  fill="none"
                  stroke="rgba(174, 181, 191, 0.58)"
                  strokeWidth="0.8"
                  strokeDasharray="4 10"
                />
              </g>

              <circle cx="60" cy="60" r="21.5" fill="#0d0e13" stroke="url(#hrRingGlow)" strokeWidth="2.8" />
              <circle cx="60" cy="60" r="18.2" fill="none" stroke="rgba(207, 213, 2234,0.48)" strokeWidth="0.9" />

              <circle className="hr-plasma" id="hrPlasma" cx="60" cy="60" r="17.5" fill="url(#hrCoreGrad)" />

              <g stroke="#1b1d24" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M60 41.5 V48.5" />
                <path d="M44 69.2 L50.1 65.7" />
                <path d="M76 69.2 L69.9 65.7" />
              </g>
              <polygon
                points="60,48.5 70,65.8 50,65.8"
                fill="rgba(207, 213, 2232,0.28)"
                stroke="#f4f6f9"
                strokeWidth="1.25"
                strokeLinejoin="round"
              />
              <circle cx="60" cy="60" r="5.2" fill="#ffffff" />

              <path
                d="M36 39 A 32 32 0 0 1 78 33"
                stroke="rgba(255,255,255,0.34)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Lower Stark-lab Reactor Diagnostic Console (fills the lower space cleanly!) */}
        <div className="hr-console" id="hrConsole">
          <div className="hr-conduit" id="hrConduit" />
          <div className="hr-console-panel">
            <div className="hr-console-head">
              <span className="hr-hud-label">
                <span className="hr-hud-dot" />
                TECHNOVATION · REACTOR BUS
              </span>
              <span className="hr-console-sub">TRIANGULAR PALLADIUM-FREE EMITTER</span>
            </div>

            <div className="hr-seg-meter" id="hrSegMeter">
              {METER_SEGMENTS.map((idx) => (
                <span key={idx} className="hr-seg" />
              ))}
            </div>

            <div className="hr-console-metrics">
              <div className="hr-metric">
                <span className="hr-metric-k">CORE TEMP</span>
                <span className="hr-metric-v" id="hrCoreTemp">294 K</span>
              </div>
              <div className="hr-metric">
                <span className="hr-metric-k">RESONANCE</span>
                <span className="hr-metric-v">4.28 THz</span>
              </div>
              <div className="hr-metric">
                <span className="hr-metric-k">CONTAINMENT</span>
                <span className="hr-metric-v hr-metric-v--accent" id="hrContainLabel">LOCKED</span>
              </div>
              <div className="hr-metric">
                <span className="hr-metric-k">BUILD</span>
                <span className="hr-metric-v">MK-XXVI</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="paper-backdrop" id="paperBackdrop" aria-hidden="true"></div>
      <div className="paper-craft-stage" id="paperCraftStage" aria-hidden="true">
        <canvas id="origamiCanvas"></canvas>
      </div>
    </>
  );
}
