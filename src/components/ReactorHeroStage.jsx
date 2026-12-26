import { memo } from 'react';

/**
 * Unified Technical Product-Launch Hero Stage.
 * Renders the sculpted 3D Ra.One x Iron Man Arc Reactor canvas, pixel-locked
 * diverging seismic projection cone, wavefront reveal, and crisp Technovation wordmark.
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

      {/* Floating Holographic Top Guide (Positioned cleanly ABOVE the robotic hand + glitches on reactor drop!) */}
      <div className="rh-holo-guide" id="rhHoloGuide">
        <div className="rh-standby-meta" id="rhStandbyMeta" aria-hidden="true">
          <span className="rh-standby-kicker">
            <span className="rh-standby-dot" />
            MARK I · ARC CORE
          </span>
          <span className="rh-standby-power" id="rhPowerReadout">000%</span>
        </div>

        <button type="button" className="rh-scroll-cue" id="scrollCue" aria-label="Scroll to dock Arc Reactor">
          <span className="rh-scroll-cue-label">
            <span className="rh-cue-italic">Scroll</span> to dock core
          </span>
          <span className="rh-scroll-cue-arrow" aria-hidden="true">↓</span>
        </button>
      </div>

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
