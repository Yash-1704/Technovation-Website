import { memo } from 'react';

const CODE_RIBBON_LEFT = [
  'const ws = new WebSocket(labUrl);',
  'if (ping > 80) reconnect();',
  'lenis.on("scroll", syncBeam);',
  'try { flashEsp32(); } catch {}',
  'git commit -m "final final v3"',
];

const CODE_RIBBON_RIGHT = [
  'baud = 115200  # esp32',
  'temp = read_bme280()',
  'if motor_stall: brake_both()',
  'imu.calibrate(samples=200)',
  'frame_ms = 16.4  # 60fps',
];

/**
 * Unified Technical Product-Launch Hero Stage.
 * Renders the translucent holographic Stark lab studio, continuously scrolling
 * Networking/Cloud/Code streams, sculpted 3D Mark I Arc Reactor in cyberpunk palm,
 * pixel-locked diverging seismic projection cone, and crisp Technovation wordmark.
 */
function ReactorHeroStage() {
  return (
    <section
      className="rh-stage"
      id="reactorHeroStage"
      aria-label="Technovation 2026 showcase"
    >
      {/* Minimal Obsidian Architectural Backdrop (80% orange / 20% cobalt blue) */}
      <div className="rh-backdrop" aria-hidden="true">
        {/* Holographic Engineering Studio Layer (visible ONLY until reactor blast band sweeps it away!) */}
        <div className="rh-holo-studio" id="rhHoloStudio">
          <img
            src="/assets/holo-studio-bg.jpg"
            alt=""
            className="rh-studio-img"
            width="1344"
            height="756"
            decoding="async"
            fetchpriority="high"
          />
          {/* Physically motivated overhead gantry cone + floor pedestal + live reactor bounce light */}
          <div className="rh-studio-light" id="rhStudioLight" />
          <div className="rh-studio-scanlines" />
          <div className="rh-studio-sweep" />

          {/* Ghostly Iron Man HUD Circular Vernier Radar Dials */}
          <svg className="rh-hud-dial rh-hud-dial--bl" viewBox="0 0 220 220" fill="none">
            <circle cx="110" cy="110" r="98" stroke="rgba(96,165,250,0.42)" strokeWidth="1" strokeDasharray="3 7" />
            <circle cx="110" cy="110" r="82" stroke="rgba(147,197,253,0.34)" strokeWidth="1.5" strokeDasharray="46 18 14 20" />
            <circle cx="110" cy="110" r="64" stroke="rgba(255,154,69,0.42)" strokeWidth="1" strokeDasharray="24 24" />
            <circle cx="110" cy="110" r="46" stroke="rgba(96,165,250,0.28)" strokeWidth="0.9" />
            <path d="M110 12 V32 M110 188 V208 M12 110 H32 M188 110 H208" stroke="rgba(147,197,253,0.48)" strokeWidth="1.2" />
          </svg>

          <svg className="rh-hud-dial rh-hud-dial--mr" viewBox="0 0 240 240" fill="none">
            <circle cx="120" cy="120" r="108" stroke="rgba(96,165,250,0.38)" strokeWidth="1" strokeDasharray="2 6" />
            <circle cx="120" cy="120" r="90" stroke="rgba(147,197,253,0.32)" strokeWidth="2" strokeDasharray="60 32" />
            <circle cx="120" cy="120" r="68" stroke="rgba(232,96,46,0.36)" strokeWidth="1.2" strokeDasharray="12 10" />
            <path d="M120 120 L182 72" stroke="rgba(255,154,69,0.42)" strokeWidth="1" />
            <circle cx="120" cy="120" r="5" stroke="rgba(147,197,253,0.65)" strokeWidth="1.2" />
          </svg>

          {/* Left Translucent Hologram Pictograph Panel: Networking Topology */}
          <div className="rh-holo-panel rh-holo-panel--left">
            <div className="rh-holo-panel-head">
              <span>NETWORKING · LAB</span>
            </div>
            <svg className="rh-pictograph-svg" viewBox="0 0 220 128" fill="none">
              {/* Subtle reference grid */}
              <path d="M12 32 H208 M12 64 H208 M12 96 H208 M56 12 V116 M110 12 V116 M164 12 V116" stroke="rgba(147,197,253,0.10)" strokeWidth="0.7" />
              {/* Links */}
              <path d="M36 92 L78 44 L110 66 L154 32 L188 78 M78 44 L154 32 M110 66 L188 78 M36 92 L110 66" stroke="rgba(96,165,250,0.48)" strokeWidth="1.2" />
              <path className="rh-pkt-dash" d="M36 92 L78 44 L110 66 L154 32" stroke="#ff9a45" strokeWidth="1.4" strokeDasharray="6 14" />
              {/* Router Core Pictograph */}
              <circle cx="110" cy="66" r="16" stroke="rgba(96,165,250,0.45)" strokeWidth="1" strokeDasharray="4 4" />
              <rect x="99" y="57" width="22" height="18" rx="3" fill="rgba(16,28,50,0.85)" stroke="#60a5fa" strokeWidth="1.3" />
              <path d="M104 66 H116 M110 61 V71" stroke="#dbeafe" strokeWidth="1.2" strokeLinecap="round" />
              {/* Edge Nodes */}
              {[[36,92,'#60a5fa'],[78,44,'#dbeafe'],[154,32,'#ff9a45'],[188,78,'#60a5fa']].map(([x,y,c], i) => (
                <g key={i}>
                  <circle cx={x} cy={y} r="7" fill="rgba(12,20,36,0.9)" stroke={c} strokeWidth="1.2" />
                  <circle cx={x} cy={y} r="2.2" fill={c} />
                </g>
              ))}
              {/* Mini signal bars bottom-right */}
              <g fill="rgba(96,165,250,0.65)">
                <rect x="178" y="109" width="4" height="6" rx="1" />
                <rect x="185" y="104" width="4" height="11" rx="1" />
                <rect x="192" y="99" width="4" height="16" rx="1" fill="#ff9a45" />
                <rect x="199" y="94" width="4" height="21" rx="1" opacity="0.35" />
              </g>
            </svg>
            <div className="rh-picto-meta">
              <span>mesh ok · 1.2ms</span>
              <span>0% loss</span>
            </div>
          </div>

          {/* Right Translucent Hologram Pictograph Panel: Cloud — LOADING State */}
          <div className="rh-holo-panel rh-holo-panel--right">
            <div className="rh-holo-panel-head rh-holo-panel-head--split">
              <span>DEPLOY · CLOUD</span>
              <span className="rh-loading-badge">loading</span>
            </div>
            <svg className="rh-pictograph-svg" viewBox="0 0 220 120" fill="none">
              {/* Cloud Silhouette Pictograph */}
              <path
                d="M72 72 H152 C166 72 176 62 176 49 C176 37 167 27 155 26 C150 15 138 8 124 8 C108 8 95 17 90 31 C74 31 60 42 60 56 C60 65 65 72 72 72 Z"
                stroke="rgba(255,164,88,0.52)"
                strokeWidth="1.4"
                fill="rgba(32,18,12,0.42)"
              />
              {/* Spinning Loader Ring Inside Cloud */}
              <circle cx="118" cy="44" r="14" stroke="rgba(255,255,255,0.14)" strokeWidth="2.2" />
              <circle className="rh-cloud-spinner" cx="118" cy="44" r="14" stroke="#ff9a45" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="24 66" />
              {/* Server Rack Slots Pulsing Sequentially */}
              {[0, 1, 2].map((i) => (
                <g key={i} className={`rh-rack-slot rh-rack-slot--${i}`}>
                  <rect x={44 + i * 48} y="86" width="38" height="22" rx="3" fill="rgba(16,18,26,0.75)" stroke="rgba(147,197,253,0.34)" strokeWidth="1.1" />
                  <line x1={51 + i * 48} y1="94" x2={75 + i * 48} y2="94" stroke="rgba(255,255,255,0.22)" strokeWidth="1.4" strokeLinecap="round" />
                  <line x1={51 + i * 48} y1="100" x2={68 + i * 48} y2="100" stroke="rgba(96,165,250,0.45)" strokeWidth="1.4" strokeLinecap="round" />
                </g>
              ))}
            </svg>
            <div className="rh-loading-track">
              <span className="rh-loading-bar" />
            </div>
            <div className="rh-picto-meta rh-picto-meta--warm">
              <span className="rh-picto-pulse">syncing containers…</span>
              <span>2 / 3</span>
            </div>
          </div>

          {/* Continuously Drifting Ambient Code Ribbons */}
          <div className="rh-code-ribbon rh-code-ribbon--ul">
            <div className="rh-stream-track rh-stream-track--slow">
              {[...CODE_RIBBON_LEFT, ...CODE_RIBBON_LEFT].map((line, i) => (
                <span key={i} className="rh-code-line">{line}</span>
              ))}
            </div>
          </div>

          <div className="rh-code-ribbon rh-code-ribbon--lr">
            <div className="rh-stream-track rh-stream-track--slow-rev">
              {[...CODE_RIBBON_RIGHT, ...CODE_RIBBON_RIGHT].map((line, i) => (
                <span key={i} className="rh-code-line rh-code-line--blue">{line}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="rh-ambient-wash" id="rhAmbientWash" />
        <div className="rh-studio-floor" />
        <div className="rh-grain" />
        <div className="rh-corner-marks">
          <span className="rh-mark rh-mark--tl">+ NODE · 01</span>
          <span className="rh-mark rh-mark--tr">EDITION · 26 +</span>
          <span className="rh-mark rh-mark--bl">+ 28.54°N · 77.27°E</span>
          <span className="rh-mark rh-mark--br">SIGNAL · LIVE +</span>
        </div>
      </div>

      {/* Diverging Seismic Projection Cone & Traveling Wavefronts (Behind text, synced to 3D housing) */}
      <svg
        className="rh-beam-svg"
        id="seismicBeamSvg"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="rhBeamFill" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#ff9a45" stopOpacity="0.28" />
            <stop offset="32%" stopColor="#e8602e" stopOpacity="0.14" />
            <stop offset="72%" stopColor="#3b82f6" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#070606" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="rhBeamFillMob" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#ff9a45" stopOpacity="0.28" />
            <stop offset="40%" stopColor="#e8602e" stopOpacity="0.13" />
            <stop offset="80%" stopColor="#3b82f6" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#070606" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="rhRailTop" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#fff3e2" stopOpacity="0.92" />
            <stop offset="28%" stopColor="#ff9a45" stopOpacity="0.68" />
            <stop offset="74%" stopColor="#60a5fa" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#60a5fa" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="rhRailBot" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#fff3e2" stopOpacity="0.92" />
            <stop offset="28%" stopColor="#e8602e" stopOpacity="0.68" />
            <stop offset="74%" stopColor="#3b82f6" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
        </defs>

        <polygon id="rhBeamFan" points="0,0 0,0 0,0 0,0" fill="url(#rhBeamFill)" opacity="0" />
        <line id="rhBeamTop" x1="0" y1="0" x2="0" y2="0" stroke="url(#rhRailTop)" strokeWidth="1.5" opacity="0" />
        <line id="rhBeamBot" x1="0" y1="0" x2="0" y2="0" stroke="url(#rhRailBot)" strokeWidth="1.5" opacity="0" />

        {/* Scroll-driven ignition shockwave arcs */}
        <path id="rhWave1" d="" fill="none" stroke="#fff3e2" strokeWidth="2.4" strokeLinecap="round" opacity="0" />
        <path id="rhWave2" d="" fill="none" stroke="#ff9a45" strokeWidth="1.6" strokeLinecap="round" opacity="0" />
        <path id="rhWave3" d="" fill="none" stroke="#60a5fa" strokeWidth="1.2" strokeLinecap="round" opacity="0" />

        {/* Subtle ambient repeating seismic rings in settled Hero state */}
        <circle id="rhAmbientPulse1" className="rh-ambient-pulse" cx="0" cy="0" r="30" fill="none" stroke="#ff9a45" strokeWidth="1.4" opacity="0" />
        <circle id="rhAmbientPulse2" className="rh-ambient-pulse rh-ambient-pulse--delayed" cx="0" cy="0" r="30" fill="none" stroke="#60a5fa" strokeWidth="1.1" opacity="0" />
      </svg>

      {/* Real-time Three.js 3D Sculpted Arc Reactor Viewport */}
      <div className="rh-canvas-wrap" id="reactor3DCanvas" aria-hidden="true">
        <div className="rh-fallback-core" id="rhFallbackCore">
          <span className="rh-fallback-diamond" />
          <span className="rh-fallback-ring" />
        </div>
      </div>

      {/* Photorealistic Foreground Gantry Arch Clone (exact pixel/opacity parity with backdrop + solid #060609 backing = ZERO seam & ZERO reactor bleed!) */}
      <div className="rh-gantry-portal" id="rhGantryPortal" aria-hidden="true">
        <div className="rh-gantry-occluder">
          <img
            src="/assets/holo-studio-bg.jpg"
            alt=""
            className="rh-gantry-lip-img"
            width="1344"
            height="756"
            decoding="async"
          />
          <div className="rh-studio-scanlines" />
        </div>
        <span className="rh-portal-glow" id="rhPortalGlow" />
      </div>

      {/* Aggressive White-Hot Supernova Flash, Sunburst Rays & Expanding Blast Ring */}
      <div className="rh-blast-rays" id="rhBlastRays" aria-hidden="true" />
      <div className="rh-blast-ring" id="rhBlastRing" aria-hidden="true" />
      <div className="rh-flash" id="rhFlash" aria-hidden="true" />

      {/* Technovation Wordmark & Club Copy — Unmasked Inside the Seismic Beam Cone! */}
      <div className="rh-beam-copy" id="rhBeamCopy">
        <div className="rh-copy-inner">
          <div className="rh-tagline-pill">
            <span className="rh-tagline-dot" aria-hidden="true" />
            <span className="rh-tagline-club">The Networking Club</span>
            <span className="rh-tagline-freq">MK-XXVI</span>
          </div>

          <h1 className="rh-wordmark" id="rhWordmark">
            Technovation<span className="rh-wordmark-dot">.</span>
          </h1>

          <p className="rh-motto">
            Learn, Build &amp; <em className="rh-motto-accent">Innovate</em>
          </p>
        </div>
      </div>

      {/* Minimal invisible scroll-cue trigger kept null-safe for keyboard/screen-reader accessibility */}

      {/* Settled Hero Scroll Down Prompt (Links to About) */}
      <div className="rh-hero-bottom" id="rhHeroBottom">
        <a href="#aboutSection" className="tv-scroll-down" aria-label="Scroll down to about Technovation">
          <span className="tv-scroll-label">scroll down</span>
          <span className="tv-scroll-chevron" aria-hidden="true">
            <svg viewBox="0 0 24 28" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v18M5.5 15l6.5 6.5L18.5 15" />
            </svg>
          </span>
        </a>
      </div>
    </section>
  );
}

export default memo(ReactorHeroStage);
