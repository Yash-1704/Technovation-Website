import { useEffect, useRef } from 'react';

const KEY_ROWS = [
  { top: 71.0, leftStart: 27.6, leftEnd: 72.2, labels: ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'] },
  { top: 78.6, leftStart: 29.2, leftEnd: 70.6, labels: ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';'] },
  { top: 86.2, leftStart: 26.8, leftEnd: 73.0, labels: ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/'] }
];

export default function App() {
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    let origamiLoading = false;
    let origamiLoaded = false;
    let teamLoading = false;
    let teamLoaded = false;
    let introApi = null;

    const loadOrigami = () => {
      if (origamiLoading || origamiLoaded) return;
      origamiLoading = true;
      import('./scripts/origamiCanvas')
        .then(({ initOrigamiCanvas }) => {
          initOrigamiCanvas();
          origamiLoaded = true;
          if (introApi && typeof introApi.syncOrigami === 'function') {
            introApi.syncOrigami();
          }
        })
        .catch(() => {
          origamiLoading = false;
        });
    };

    const loadTeamGallery = () => {
      if (teamLoading || teamLoaded) return;
      teamLoading = true;
      import('./scripts/teamGallery')
        .then(({ initTeamGallery }) => {
          initTeamGallery();
          teamLoaded = true;
        })
        .catch(() => {
          teamLoading = false;
        });
    };

    // Ensure hidden team overlays are inert on mount (prevents aria-hidden focusable warning)
    const teamListEl = document.getElementById('teamList');
    const teamPageEl = document.getElementById('teamPage');
    if (teamListEl) teamListEl.inert = true;
    if (teamPageEl) teamPageEl.inert = true;

    let scrollBooted = false;
    let pendingClickEl = null;
    const bootScrollIntro = () => {
      if (scrollBooted) return;
      scrollBooted = true;
      bootEvents.forEach((ev) => window.removeEventListener(ev, onFirstBootEvent));
      Promise.all([
        import('./scripts/smoothScroll'),
        import('./scripts/typewriterIntro'),
      ]).then(([{ initSmoothScroll }, { initTypewriterIntro }]) => {
        const lenis = initSmoothScroll();
        introApi = initTypewriterIntro(lenis, {
          onNeedOrigami: loadOrigami,
          onNeedTeamGallery: loadTeamGallery,
        });
        if (pendingClickEl) {
          const target = pendingClickEl;
          pendingClickEl = null;
          target.click();
        }
      });
    };

    const bootEvents = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'pointermove', 'keydown'];
    const onFirstBootEvent = (e) => {
      if (e.type === 'pointerdown' && e.target && typeof e.target.closest === 'function') {
        const btn = e.target.closest('#scrollCue, #soundToggle, a[href^="#"]');
        if (btn) pendingClickEl = btn;
      }
      bootScrollIntro();
      loadOrigami();
    };

    if (window.scrollY > 4 || window.location.hash) {
      bootScrollIntro();
    } else {
      bootEvents.forEach((ev) => window.addEventListener(ev, onFirstBootEvent, { passive: true, once: true }));
    }

    // Lazy-load the heavy 3D team gallery only when approaching #teamSection
    const teamSection = document.getElementById('teamSection');
    if (teamSection && 'IntersectionObserver' in window) {
      const teamLoadObs = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          teamLoadObs.disconnect();
          loadTeamGallery();
        }
      }, { rootMargin: '1000px 0px' });
      teamLoadObs.observe(teamSection);
    } else {
      loadTeamGallery();
    }
  }, []);

  return (
    <>
  <div className="hud" aria-label="Sound control">
    <button id="soundToggle" className="hud-btn" type="button" aria-pressed="false" aria-label="Toggle sound" title="Toggle sound">
      <svg className="ui-icon sound-icon--off" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M11 5L6 9H2v6h4l5 4V5zm9.7 4.3-1.4-1.4L17 10.2l-2.3-2.3-1.4 1.4 2.3 2.3-2.3 2.3 1.4 1.4 2.3-2.3 2.3 2.3 1.4-1.4-2.3-2.3 2.3-2.3z"/>
      </svg>
      <svg className="ui-icon sound-icon--on" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M11 5L6 9H2v6h4l5 4V5zm4.5 2.5a6.5 6.5 0 0 1 0 9l-1.4-1.4a4.5 4.5 0 0 0 0-6.2l1.4-1.4zm2.8-2.8a10.5 10.5 0 0 1 0 14.6l-1.4-1.4a8.5 8.5 0 0 0 0-11.8l1.4-1.4z"/>
      </svg>
    </button>
  </div>

  <div className="edge-margin-note" id="edgeNote" aria-hidden="true">
    <span className="edge-note-brand">techies</span>
    field note // every keystroke <br />leaves a mark in the archive
  </div>

  <section className="intro-track" id="introTrack" aria-label="Typewriter introduction">
    <div className="stage" id="stage">
      <div className="stage-warmth" id="stageWarmth" aria-hidden="true"></div>
      <div className="bg-space-tech" id="bgSpaceTech" aria-hidden="true">
        {/* Left-half props — persist and physically ride away on the left zip curtain */}
        <div className="bg-zip-side" id="bgSideLeft">
          <svg className="bg-ship bg-ship--1" viewBox="0 0 120 90" fill="none">
            <polygon points="108,14 14,44 48,54" fill="#fbf7ee" stroke="#1b1815" strokeOpacity="0.32" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="108,14 48,54 64,78" fill="#dfd5c4" stroke="#1b1815" strokeOpacity="0.32" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="108,14 64,78 92,62" fill="#f3ecde" stroke="#1b1815" strokeOpacity="0.32" strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="24" cy="48" r="2.5" fill="#df5a12" opacity="0.85" />
          </svg>

          <svg className="bg-doodle bg-doodle--loop" viewBox="0 0 120 70" fill="none">
            <path d="M8 54 C30 50, 56 14, 42 12 C28 10, 26 40, 62 42 C82 43, 98 30, 112 18" stroke="#1b1815" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="4 4"/>
            <path d="M104 16 L113 17 L110 26" stroke="#df5a12" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>

          <svg className="bg-doodle bg-doodle--stars" viewBox="0 0 70 70" fill="none">
            <path d="M28 10 L31 23 L44 26 L31 29 L28 42 L25 29 L12 26 L25 23 Z" stroke="#df5a12" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d="M52 44 L54 50 L60 52 L54 54 L52 60 L50 54 L44 52 L50 50 Z" stroke="#1b1815" strokeWidth="1.4" strokeLinejoin="round"/>
          </svg>

          <div className="bg-note bg-note--yellow bg-note--pin bg-tech--1">
            <span className="bg-note-tag">JS · INIT</span>
            <code>const club = "tech.26"</code>
          </div>
          <div className="bg-note bg-note--index bg-note--pin-dark bg-tech--2">
            <span className="bg-note-tag">GIT · MAIN</span>
            <code>$ git push origin main</code>
            <span className="bg-note-sub">✓ 200 OK · shipped</span>
          </div>
        </div>

        {/* Right-half props — persist and physically ride away on the right zip curtain */}
        <div className="bg-zip-side" id="bgSideRight">
          <svg className="bg-ship bg-ship--2" viewBox="0 0 120 90" fill="none">
            <polygon points="12,18 106,44 72,54" fill="#fbf7ee" stroke="#1b1815" strokeOpacity="0.32" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="12,18 72,54 56,76" fill="#dfd5c4" stroke="#1b1815" strokeOpacity="0.32" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="12,18 56,76 28,62" fill="#f3ecde" stroke="#1b1815" strokeOpacity="0.32" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M84 42 L98 46" stroke="#df5a12" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
          </svg>

          <svg className="bg-doodle bg-doodle--bulb" viewBox="0 0 64 76" fill="none">
            <path d="M32 10 C19 10, 12 20, 12 30 C12 38, 18 43, 21 50 H43 C46 43, 52 38, 52 30 C52 20, 45 10, 32 10 Z" stroke="#1b1815" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M24 56 H40 M26 62 H38 M29 68 H35" stroke="#1b1815" strokeWidth="1.6" strokeLinecap="round"/>
            <path d="M32 2 V6 M10 14 L13 17 M54 14 L51 17 M4 30 H8 M56 30 H60" stroke="#df5a12" strokeWidth="1.6" strokeLinecap="round"/>
          </svg>

          <svg className="bg-doodle bg-doodle--brackets" viewBox="0 0 88 52" fill="none">
            <path d="M26 10 L10 26 L26 42" stroke="#1b1815" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M50 8 L38 44" stroke="#df5a12" strokeWidth="1.8" strokeLinecap="round"/>
            <path d="M62 10 L78 26 L62 42" stroke="#1b1815" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>

          <div className="bg-note bg-note--mint bg-note--tape bg-tech--3">
            <span className="bg-note-tag">LAB TODO</span>
            <code>[x] code · [x] solder</code>
            <span className="bg-note-sub">[ ] sleep</span>
          </div>
          <div className="bg-note bg-note--blue bg-note--pin bg-tech--4">
            <span className="bg-note-tag">ABES · ROOM 402</span>
            <code>systems · hardware</code>
            <span className="bg-note-sub">ai · networking</span>
          </div>
        </div>
      </div>
      <div className="desk-props" id="deskProps" aria-hidden="true">
        {/* Minimal Classroom Desk Accents (Pencil + Ruler only — avoids clutter) */}
        <svg className="classroom-prop classroom-prop--pencil" viewBox="0 0 180 28" fill="none">
          <rect x="26" y="6" width="122" height="16" rx="2" fill="#e8a43b" stroke="#1b1815" strokeWidth="1.5"/>
          <line x1="26" y1="11" x2="148" y2="11" stroke="#c77d1c" strokeWidth="1"/>
          <line x1="26" y1="17" x2="148" y2="17" stroke="#c77d1c" strokeWidth="1"/>
          <rect x="148" y="6" width="12" height="16" fill="#cfd4da" stroke="#1b1815" strokeWidth="1.5"/>
          <rect x="160" y="6" width="12" height="16" rx="3" fill="#df8278" stroke="#1b1815" strokeWidth="1.5"/>
          <polygon points="26,6 6,14 26,22" fill="#efd8b4" stroke="#1b1815" strokeWidth="1.5" strokeLinejoin="round"/>
          <polygon points="12,11.5 6,14 12,16.5" fill="#2a2623"/>
        </svg>

        <svg className="classroom-prop classroom-prop--ruler" viewBox="0 0 220 44" fill="none">
          <rect x="2" y="2" width="216" height="40" rx="3" fill="#efe6d4" stroke="#1b1815" strokeOpacity="0.45" strokeWidth="1.5"/>
          <path d="M18 2v12M30 2v7M42 2v12M54 2v7M66 2v12M78 2v7M90 2v12M102 2v7M114 2v12M126 2v7M138 2v12M150 2v7M162 2v12M174 2v7M186 2v12M198 2v7" stroke="#1b1815" strokeOpacity="0.55" strokeWidth="1.2"/>
          <text x="16" y="31" fill="#5a5045" fontFamily="'IBM Plex Mono', monospace" fontSize="9">0</text>
          <text x="64" y="31" fill="#5a5045" fontFamily="'IBM Plex Mono', monospace" fontSize="9">2</text>
          <text x="112" y="31" fill="#5a5045" fontFamily="'IBM Plex Mono', monospace" fontSize="9">4</text>
          <text x="160" y="31" fill="#5a5045" fontFamily="'IBM Plex Mono', monospace" fontSize="9">6</text>
          <text x="195" y="31" fill="#df5a12" fontFamily="'IBM Plex Mono', monospace" fontSize="8">cm</text>
        </svg>
      </div>
      <div className="paper-backdrop" id="paperBackdrop" aria-hidden="true"></div>

      <div className="typewriter-assembly" id="assembly">
        {/* LAYER 1: Rear platen & paper rest */}
        <img
          src="/assets/typewriter-back-textured-1200.webp"
          srcSet="/assets/typewriter-back-textured-520.webp 520w, /assets/typewriter-back-textured-800.webp 800w, /assets/typewriter-back-textured-1200.webp 1200w"
          sizes="(max-width: 640px) 72vw, (max-width: 900px) 88vw, 940px"
          alt=""
          width="1600"
          height="960"
          className="tw-layer tw-back"
          decoding="sync"
          fetchpriority="high"
        />

        {/* LAYER 2: Vintage Cotton-Bond HTML Paper */}
        <div className="paper-slot">
          <article className="paper" id="paper" aria-live="polite">
            <header className="paper-header">
              <span>club.2026 // archive_04</span>
              <span className="paper-stamp">BOND 80GSM</span>
            </header>

            <div className="paper-body" id="paperBody"><p className="manifesto-lead" id="typedOutput"></p><span className="cursor" id="cursor" aria-hidden="true"></span></div>

            <footer className="paper-footer">
              <div className="paper-footer-brand">club.2026</div>
              <div className="paper-footer-rule" aria-hidden="true"></div>
              <div className="paper-footer-sub">old memory of new time ....</div>
            </footer>
          </article>
        </div>

        {/* LAYER 3: High-Definition Orangish Chassis */}
        <img
          src="/assets/typewriter-front-textured-1200.webp"
          srcSet="/assets/typewriter-front-textured-520.webp 520w, /assets/typewriter-front-textured-800.webp 800w, /assets/typewriter-front-textured-1200.webp 1200w"
          sizes="(max-width: 640px) 72vw, (max-width: 900px) 88vw, 940px"
          alt="Orangish retro-cyberpunk mechanical typewriter"
          width="1600"
          height="960"
          className="tw-layer tw-front"
          decoding="sync"
          fetchpriority="high"
        />



        {/* LAYER 4: Physical 3D Keycaps & Nameplate */}
        <div className="key-overlay" id="keyOverlay" aria-hidden="true">
          <div className="tw-badge">TECHIES</div>
          {KEY_ROWS.flatMap((row) => {
            const step = (row.leftEnd - row.leftStart) / (row.labels.length - 1);
            return row.labels.map((label, i) => (
              <button
                key={label}
                type="button"
                className="tw-key"
                tabIndex={-1}
                style={{ left: `${(row.leftStart + step * i).toFixed(2)}%`, top: `${row.top}%` }}
              >
                {label}
              </button>
            ));
          })}
        </div>
      </div>

      {/* Torn-Out Page -> 3D Origami Paper Spacecraft Sequence */}
      <div className="paper-craft-stage" id="paperCraftStage" aria-hidden="true">
        <canvas id="origamiCanvas"></canvas>
      </div>

      {/* Single-source-of-truth curved trail + progressive V-unzip paper curtain with interlocking teeth */}
      <svg
        className="zip-curved-svg"
        id="zipCurvedSvg"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <pattern id="zipPaperPattern" width="36" height="36" patternUnits="userSpaceOnUse">
            <rect width="36" height="36" fill="#e7dfd1" />
            <line x1="0" y1="35.5" x2="36" y2="35.5" stroke="rgba(27, 24, 21, 0.032)" strokeWidth="1" />
            <line x1="35.5" y1="0" x2="35.5" y2="36" stroke="rgba(27, 24, 21, 0.024)" strokeWidth="1" />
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

        {/* Left/Upper curtain half — soft edge shadow, paper fill, kraft tape & left zipper teeth */}
        <g id="zipHalfTop">
          <path
            id="zipShadowLeft"
            d="M 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0"
            fill="none"
            stroke="rgba(24, 18, 12, 0.16)"
            strokeWidth="28"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            opacity="0"
          />
          <path
            id="zipCurtainLeft"
            d="M -40 -400 L 700 -400 L 700 0 C 665 215, 605 390, 500 500 C 420 590, 355 765, 300 1000 L 300 1400 L -40 1400 Z"
            fill="url(#zipPaperPattern)"
          />
          <path
            id="zipTapeLeft"
            d="M 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0"
            fill="none"
            stroke="#d6cab6"
            strokeWidth="14"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            opacity="0"
          />
          <path
            id="zipTeethLeft"
            d="M 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0"
            fill="none"
            stroke="#241f1b"
            strokeWidth="8.5"
            strokeDasharray="4.5 9.5"
            strokeDashoffset="0"
            strokeLinecap="butt"
            vectorEffect="non-scaling-stroke"
            opacity="0"
          />
        </g>

        {/* Right/Lower curtain half — exact complement with right zipper teeth */}
        <g id="zipHalfBottom">
          <path
            id="zipShadowRight"
            d="M 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0"
            fill="none"
            stroke="rgba(24, 18, 12, 0.2)"
            strokeWidth="30"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            opacity="0"
          />
          <path
            id="zipCurtainRight"
            d="M 700 -400 L 1040 -400 L 1040 1400 L 300 1400 L 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0 Z"
            fill="url(#zipPaperPattern)"
          />
          <path
            id="zipTapeRight"
            d="M 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0"
            fill="none"
            stroke="#d6cab6"
            strokeWidth="14"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            opacity="0"
          />
          <path
            id="zipTeethRight"
            d="M 300 1000 C 355 765, 420 590, 500 500 C 605 390, 665 215, 700 0"
            fill="none"
            stroke="#241f1b"
            strokeWidth="8.5"
            strokeDasharray="4.5 9.5"
            strokeDashoffset="7"
            strokeLinecap="butt"
            vectorEffect="non-scaling-stroke"
            opacity="0"
          />
        </g>

        {/* ONE single classic classroom dotted trail (same exact curve drives the 3D plane!) */}
        <path
          id="launchTrailPath"
          d="M 500 500 C 605 390, 665 215, 700 0"
          fill="none"
          stroke="#1b1815"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeDasharray="9 11"
          mask="url(#launchTrailMask)"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Zipper Pull Tab — engages at top (700,0), unzips smoothly down S-curve to (300,1000), then drops */}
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

      <main className="main-site" id="mainSite">
    <div className="tv-shell">
      {/* Top Navigation Bar */}
      <nav className="tv-nav" aria-label="Primary navigation">
        <div className="tv-nav-left">
          <a href="#introTrack" className="tv-pill tv-pill--dark tv-pill--icon" aria-label="Back to typewriter intro">
            <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5M11 18l-6-6 6-6"/>
            </svg>
          </a>
          <a href="#mainSite" className="tv-pill tv-pill--peach tv-pill--icon" aria-label="Home">
            <svg className="ui-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3l9-8z"/>
            </svg>
          </a>
          <a href="#join" className="tv-pill tv-pill--peach tv-pill--icon" aria-label="Contact">
            <svg className="ui-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M6.6 10.8a15.4 15.4 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1l-2.2 2.2z"/>
            </svg>
          </a>
          <a href="#projects" className="tv-pill tv-pill--peach">projects</a>
          <a href="#events" className="tv-pill tv-pill--cream">events</a>
          <a href="#teamSection" className="tv-pill tv-pill--cream">team</a>
        </div>
        <a href="#join" className="tv-pill tv-pill--dark">
          <svg className="ui-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M6.6 10.8a15.4 15.4 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1l-2.2 2.2z"/>
          </svg>
          <span>join us</span>
        </a>
      </nav>

      {/* Hero Wordmark + Stickers + Circular Arrow CTA */}
      <section className="tv-hero" aria-label="Technovation 2026 Hero">
        <div className="tv-hero-row">
          <div className="tv-wordmark-wrap" id="tvWordmarkWrap">
            {/* Paper plane approaching from outer right screen, rolling on extended T & landing on T */}
            <svg className="tv-runway-plane" id="tvRunwayPlane" viewBox="0 0 100 62" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <g stroke="#1b1815" strokeWidth="2.4" strokeLinejoin="round">
                <polygon points="6,14 94,22 60,36" fill="#fbf7ee"/>
                <polygon points="6,14 60,36 52,56" fill="#dfd5c4"/>
                <polygon points="6,14 52,56 30,40" fill="#f3ecde"/>
              </g>
              <line x1="78" y1="26" x2="64" y2="31" stroke="#df5a12" strokeWidth="2.8" strokeLinecap="round"/>
            </svg>

            <h1 className="tv-wordmark" id="tvWordmark">
              <span className="tv-letter-t" id="tvLetterT">
                <span className="sr-only">T</span>
                {/* Native-weight geometric capital T whose actual top bar extends rightward as the runway */}
                <span className="tv-t-stem" aria-hidden="true"></span>
                <span className="tv-t-bar" id="tvRunwayBar" aria-hidden="true"></span>
                <span className="tv-runway-dashes" id="tvRunwayDashes" aria-hidden="true"></span>
              </span>echnovat<span className="tv-letter-i">i<svg className="tv-peace-hand" viewBox="0 0 64 88" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                {/* Robot peace-sign hand */}
                <g stroke="#23211f" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  {/* Index finger (peace) */}
                  <path d="M22 44 L15 11 C14.4 7.5 19.6 6.2 21.2 9.8 L30 41" fill="#d9d7d2"/>
                  <line x1="18.2" y1="22" x2="23.5" y2="20.8"/>
                  <line x1="20.4" y1="32" x2="26" y2="30.8"/>
                  {/* Middle finger (peace) */}
                  <path d="M33 41 L42 9.5 C43.2 6 48.6 7.4 47.6 11 L40 44" fill="#d9d7d2"/>
                  <line x1="38.2" y1="20.5" x2="43.8" y2="22"/>
                  <line x1="35.8" y1="30.5" x2="41.4" y2="32"/>
                  {/* Palm */}
                  <rect x="17" y="40" width="29" height="26" rx="9" fill="#c9c6c0"/>
                  <circle cx="31.5" cy="53" r="4.5" fill="#9a9791"/>
                  {/* Curled ring & pinky fingers */}
                  <rect x="33" y="41" width="9" height="14" rx="4.5" fill="#e5e3de"/>
                  <rect x="41" y="43" width="8" height="12" rx="4" fill="#e5e3de"/>
                  {/* Thumb */}
                  <path d="M19 54 C14 50 15 43 21 43 L28 45 C31 46 31 51 28 53 L21 56" fill="#e5e3de"/>
                  {/* Wrist cuff */}
                  <rect x="21" y="65" width="21" height="12" rx="4" fill="#94918c"/>
                  <line x1="26" y1="68" x2="26" y2="74"/>
                  <line x1="32" y1="68" x2="32" y2="74"/>
                  <line x1="38" y1="68" x2="38" y2="74"/>
                </g>
              </svg></span>on
            </h1>
            <span className="tv-tape tv-tape--innovation">innovation</span>
            <span className="tv-tape tv-tape--opensource">open-source</span>
            <span className="tv-tape tv-tape--creative">creative</span>
            <span className="tv-tape tv-tape--year">2026</span>
          </div>

          <a href="#teamSection" className="tv-circle-cta" aria-label="Explore Meet the Team">
            <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M14 34 L34 14 M19 14 H34 V29" stroke="currentColor" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </a>
        </div>

        <div className="tv-intro-meta">
          <div className="tv-intro-copy-col">
            <p className="tv-intro-desc">
              Experimental engineering and design collective building autonomous systems, open-source tools, and kinetic hardware.
            </p>
            <div className="tv-intro-actions">
              <a href="#projects" className="tv-link-plain">projects</a>
              <a href="#join" className="tv-pill tv-pill--dark">apply now</a>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Peach Banner with Kawaii Hardware & Tech Illustrations */}
      <div className="tv-banner-wrap">
        <div className="tv-banner-bg">
          <svg className="tv-scene-svg" viewBox="0 0 1240 315" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Illustrated hardware and tech mascots">
            <defs>
              <radialGradient id="tvBulbGlow" cx="50%" cy="45%" r="50%">
                <stop offset="0%" stopColor="#fff4b8" stopOpacity="0.95"/>
                <stop offset="55%" stopColor="#ffd56b" stopOpacity="0.4"/>
                <stop offset="100%" stopColor="#fdb998" stopOpacity="0"/>
              </radialGradient>
              <linearGradient id="tvBulbGlass" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fff28a"/>
                <stop offset="55%" stopColor="#ffd147"/>
                <stop offset="100%" stopColor="#f7a828"/>
              </linearGradient>
            </defs>

            {/* Warm glow behind lightbulb */}
            <circle cx="620" cy="145" r="145" fill="url(#tvBulbGlow)"/>

            {/* Sparkles */}
            <path className="tv-sparkle" d="M192 28 L198 46 L216 52 L198 58 L192 76 L186 58 L168 52 L186 46 Z" fill="#ffe28a" stroke="#e0903b" strokeWidth="2.5" strokeLinejoin="round"/>
            <path className="tv-sparkle tv-sparkle--b" d="M56 266 L60 276 L70 280 L60 284 L56 294 L52 284 L42 280 L52 276 Z" fill="#ffe28a" stroke="#e0903b" strokeWidth="2" strokeLinejoin="round"/>
            <path className="tv-sparkle tv-sparkle--c" d="M902 28 L909 47 L928 54 L909 61 L902 80 L895 61 L876 54 L895 47 Z" fill="#ffe28a" stroke="#e0903b" strokeWidth="2.5" strokeLinejoin="round"/>
            <path className="tv-sparkle tv-sparkle--b" d="M1174 88 L1179 100 L1191 105 L1179 110 L1174 122 L1169 110 L1157 105 L1169 100 Z" fill="#ffe28a" stroke="#e0903b" strokeWidth="2" strokeLinejoin="round"/>
            <path className="tv-sparkle" d="M1070 46 L1073 53 L1080 56 L1073 59 L1070 66 L1067 59 L1060 56 L1067 53 Z" fill="#ffe28a" stroke="#e0903b" strokeWidth="1.8" strokeLinejoin="round"/>

            {/* 1. KAWAII MICROCHIP (Left) */}
            <g className="tv-mascot-float">
            <g transform="translate(148, 186) rotate(-13)">
              {/* Waving arms */}
              <path d="M-86 -8 C-104 -18 -108 -34 -102 -46" stroke="#262321" strokeWidth="4.5" strokeLinecap="round"/>
              <circle cx="-102" cy="-49" r="5" fill="#262321"/>
              <path d="M86 -12 C104 -22 108 -38 102 -50" stroke="#262321" strokeWidth="4.5" strokeLinecap="round"/>
              <circle cx="102" cy="-53" r="5" fill="#262321"/>

              {/* IC Pins (Top, Bottom, Left, Right) */}
              <g fill="#d7dce2" stroke="#262321" strokeWidth="3" strokeLinejoin="round">
                <rect x="-56" y="-102" width="10" height="22" rx="3"/>
                <rect x="-34" y="-102" width="10" height="22" rx="3"/>
                <rect x="-12" y="-102" width="10" height="22" rx="3"/>
                <rect x="10" y="-102" width="10" height="22" rx="3"/>
                <rect x="32" y="-102" width="10" height="22" rx="3"/>
                <rect x="54" y="-102" width="10" height="22" rx="3"/>

                <rect x="-56" y="80" width="10" height="22" rx="3"/>
                <rect x="-34" y="80" width="10" height="22" rx="3"/>
                <rect x="-12" y="80" width="10" height="22" rx="3"/>
                <rect x="10" y="80" width="10" height="22" rx="3"/>
                <rect x="32" y="80" width="10" height="22" rx="3"/>
                <rect x="54" y="80" width="10" height="22" rx="3"/>

                <rect x="-102" y="-56" width="22" height="10" rx="3"/>
                <rect x="-102" y="-34" width="22" height="10" rx="3"/>
                <rect x="-102" y="-12" width="22" height="10" rx="3"/>
                <rect x="-102" y="10" width="22" height="10" rx="3"/>
                <rect x="-102" y="32" width="22" height="10" rx="3"/>
                <rect x="-102" y="54" width="22" height="10" rx="3"/>

                <rect x="80" y="-56" width="22" height="10" rx="3"/>
                <rect x="80" y="-34" width="22" height="10" rx="3"/>
                <rect x="80" y="-12" width="22" height="10" rx="3"/>
                <rect x="80" y="10" width="22" height="10" rx="3"/>
                <rect x="80" y="32" width="22" height="10" rx="3"/>
                <rect x="80" y="54" width="22" height="10" rx="3"/>
              </g>

              {/* Chip Body */}
              <rect x="-82" y="-82" width="164" height="164" rx="18" fill="#3a3836" stroke="#262321" strokeWidth="4.5"/>
              <rect x="-66" y="-66" width="132" height="132" rx="12" fill="#474441" stroke="#262321" strokeWidth="3"/>

              {/* Gold Circuit Traces */}
              <g stroke="#e09f43" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M-46 -64 V-46 L-36 -36"/>
                <circle cx="-36" cy="-36" r="2.5" fill="#e09f43"/>
                <path d="M46 -64 V-44 L36 -34"/>
                <circle cx="36" cy="-34" r="2.5" fill="#e09f43"/>
                <path d="M-64 30 H-46 L-38 40"/>
                <circle cx="-38" cy="40" r="2.5" fill="#e09f43"/>
                <path d="M64 26 H46 L36 38"/>
                <circle cx="36" cy="38" r="2.5" fill="#e09f43"/>
              </g>

              {/* Cute Face */}
              <path d="M-32 -8 Q-24 -20 -16 -8" stroke="#181615" strokeWidth="4.5" strokeLinecap="round" fill="none"/>
              <path d="M16 -8 Q24 -20 32 -8" stroke="#181615" strokeWidth="4.5" strokeLinecap="round" fill="none"/>
              <ellipse cx="-38" cy="8" rx="9" ry="5.5" fill="#f28b88"/>
              <ellipse cx="38" cy="8" rx="9" ry="5.5" fill="#f28b88"/>
              <path d="M-16 10 Q0 34 16 10 Z" fill="#181615" stroke="#181615" strokeWidth="2" strokeLinejoin="round"/>
              <path d="M-9 19 Q0 28 9 19 Q0 14 -9 19 Z" fill="#e86f6a"/>
            </g>
            </g>

            {/* 2. KAWAII SERVO MOTOR (Left-Center) */}
            <g className="tv-mascot-float tv-mascot-float--b">
            <g transform="translate(392, 208) rotate(-12)">
              {/* Wires */}
              <path d="M-48 56 C-76 80 -106 94 -138 112" stroke="#c84b31" strokeWidth="5.5" strokeLinecap="round"/>
              <path d="M-42 64 C-70 88 -100 102 -132 120" stroke="#e68a3e" strokeWidth="5.5" strokeLinecap="round"/>
              <path d="M-36 72 C-64 96 -94 110 -126 128" stroke="#4f3b31" strokeWidth="5.5" strokeLinecap="round"/>

              {/* Gear Shaft & Brass Gear */}
              <rect x="-14" y="-92" width="28" height="24" fill="#b7bec7" stroke="#262321" strokeWidth="3.5"/>
              <rect x="-32" y="-110" width="64" height="18" rx="4" fill="#d9a45b" stroke="#262321" strokeWidth="3.5"/>
              {/* Gear teeth */}
              <g stroke="#262321" strokeWidth="2.5">
                <line x1="-22" y1="-110" x2="-22" y2="-92"/>
                <line x1="-11" y1="-110" x2="-11" y2="-92"/>
                <line x1="0" y1="-110" x2="0" y2="-92"/>
                <line x1="11" y1="-110" x2="11" y2="-92"/>
                <line x1="22" y1="-110" x2="22" y2="-92"/>
              </g>

              {/* Rotation Arrows */}
              <path d="M-44 -102 C-52 -118 -40 -132 -22 -134" stroke="#262321" strokeWidth="3" strokeLinecap="round" fill="none"/>
              <path d="M-27 -139 L-20 -134 L-26 -128" stroke="#262321" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              <path d="M44 -102 C52 -118 40 -132 22 -134" stroke="#262321" strokeWidth="3" strokeLinecap="round" fill="none"/>
              <path d="M27 -139 L20 -134 L26 -128" stroke="#262321" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>

              {/* Top Cap & Mounting Tabs */}
              <rect x="-82" y="-32" width="164" height="16" rx="5" fill="#404856" stroke="#262321" strokeWidth="3.5"/>
              <circle cx="-70" cy="-24" r="3" fill="#c7cdd4"/>
              <circle cx="70" cy="-24" r="3" fill="#c7cdd4"/>
              <rect x="-54" y="-68" width="108" height="36" rx="8" fill="#5e6878" stroke="#262321" strokeWidth="3.5"/>
              <circle cx="0" cy="-50" r="16" fill="#4c5563" stroke="#262321" strokeWidth="3"/>

              {/* Servo Main Housing */}
              <rect x="-58" y="-16" width="116" height="96" rx="10" fill="#505a6b" stroke="#262321" strokeWidth="4.5"/>
              <rect x="-48" y="-6" width="96" height="76" rx="6" fill="#5c6678"/>

              {/* Cute Face */}
              <path d="M-28 24 Q-21 13 -14 24" stroke="#181615" strokeWidth="4" strokeLinecap="round" fill="none"/>
              <path d="M14 24 Q21 13 28 24" stroke="#181615" strokeWidth="4" strokeLinecap="round" fill="none"/>
              <ellipse cx="-32" cy="36" rx="7.5" ry="4.5" fill="#f28b88"/>
              <ellipse cx="32" cy="36" rx="7.5" ry="4.5" fill="#f28b88"/>
              <path d="M-12 36 Q0 54 12 36 Z" fill="#181615"/>
              <path d="M-6 43 Q0 49 6 43 Q0 39 -6 43 Z" fill="#e86f6a"/>
            </g>
            </g>

            {/* 3. GLOWING LIGHTBULB (Center) */}
            <g className="tv-mascot-float tv-mascot-float--c">
            <g transform="translate(620, 126)">
              {/* Stick Legs */}
              <line x1="-14" y1="114" x2="-22" y2="168" stroke="#262321" strokeWidth="4.5" strokeLinecap="round"/>
              <line x1="14" y1="114" x2="22" y2="168" stroke="#262321" strokeWidth="4.5" strokeLinecap="round"/>

              {/* Bulb Glass */}
              <path d="M-56 26 C-86 -14 -78 -86 0 -86 C78 -86 86 -14 56 26 C40 46 34 62 32 78 H-32 C-34 62 -40 46 -56 26 Z"
                    fill="url(#tvBulbGlass)" stroke="#262321" strokeWidth="4.5" strokeLinejoin="round"/>
              {/* Specular highlight */}
              <path d="M-46 -32 C-44 -56 -24 -68 -8 -68" stroke="#fff9d6" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.85"/>

              {/* Filament */}
              <path d="M-20 76 L-18 32 C-12 24 -8 40 -2 32 C4 24 8 40 14 32 C18 26 20 34 20 38 L18 76"
                    stroke="#c9741a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>

              {/* Cute Face */}
              <path d="M-32 -16 Q-23 -28 -14 -16" stroke="#262321" strokeWidth="4.5" strokeLinecap="round" fill="none"/>
              <path d="M14 -16 Q23 -28 32 -16" stroke="#262321" strokeWidth="4.5" strokeLinecap="round" fill="none"/>
              <ellipse cx="-38" cy="-2" rx="9" ry="5.5" fill="#f78c6b" opacity="0.85"/>
              <ellipse cx="38" cy="-2" rx="9" ry="5.5" fill="#f78c6b" opacity="0.85"/>
              <path d="M-11 -4 Q0 10 11 -4" stroke="#262321" strokeWidth="4.2" strokeLinecap="round" fill="none"/>

              {/* Screw Base */}
              <rect x="-31" y="78" width="62" height="12" rx="5" fill="#ced4dc" stroke="#262321" strokeWidth="3.5"/>
              <rect x="-28" y="90" width="56" height="12" rx="5" fill="#b4bcc6" stroke="#262321" strokeWidth="3.5"/>
              <rect x="-25" y="102" width="50" height="11" rx="5" fill="#9ea6b0" stroke="#262321" strokeWidth="3.5"/>
              <path d="M-14 113 H14 L8 122 H-8 Z" fill="#5e646e" stroke="#262321" strokeWidth="3.5" strokeLinejoin="round"/>
            </g>
            </g>

            {/* 4. KAWAII ROBOTIC ARM (Right-Center) */}
            <g className="tv-mascot-float tv-mascot-float--d">
            <g transform="translate(828, 208)">
              {/* Lower Arm Segment */}
              <path d="M40 92 L12 -18 L44 -28 L76 92 Z" fill="#ddd2c2" stroke="#262321" strokeWidth="4"/>
              {/* Upper Forearm to Claw */}
              <path d="M22 -54 L-32 -14 L-18 10 L38 -28 Z" fill="#efe4d3" stroke="#262321" strokeWidth="4" strokeLinejoin="round"/>

              {/* Claw Gripper */}
              <g transform="translate(-44, 6) rotate(-25)">
                <rect x="-12" y="-12" width="24" height="24" rx="6" fill="#9ea6b0" stroke="#262321" strokeWidth="3.5"/>
                <path d="M-8 10 L-22 36 L-8 56 L-2 48 L-10 34 L0 14 Z" fill="#d8dde3" stroke="#262321" strokeWidth="3.5" strokeLinejoin="round"/>
                <path d="M8 10 L22 36 L8 56 L2 48 L10 34 L0 14 Z" fill="#d8dde3" stroke="#262321" strokeWidth="3.5" strokeLinejoin="round"/>
              </g>

              {/* Cute Head Joint */}
              <g transform="translate(30, -52) rotate(-8)">
                <rect x="-38" y="-32" width="76" height="62" rx="22" fill="#f2e7d7" stroke="#262321" strokeWidth="4.2"/>
                <circle cx="-38" cy="0" r="10" fill="#a8afb8" stroke="#262321" strokeWidth="3.5"/>
                <circle cx="38" cy="0" r="10" fill="#a8afb8" stroke="#262321" strokeWidth="3.5"/>
                {/* Big Glossy Eyes */}
                <circle cx="-15" cy="-4" r="7.5" fill="#23211f"/>
                <circle cx="-17.5" cy="-6.5" r="2.5" fill="#ffffff"/>
                <circle cx="15" cy="-4" r="7.5" fill="#23211f"/>
                <circle cx="12.5" cy="-6.5" r="2.5" fill="#ffffff"/>
                {/* Cheeks & Smile */}
                <ellipse cx="-24" cy="9" rx="6.5" ry="4" fill="#f28b88"/>
                <ellipse cx="24" cy="9" rx="6.5" ry="4" fill="#f28b88"/>
                <path d="M-7 8 Q0 16 7 8" stroke="#23211f" strokeWidth="3.2" strokeLinecap="round" fill="none"/>
              </g>
            </g>
            </g>

            {/* 5. KAWAII RETRO CRT MONITOR (Right) */}
            <g className="tv-mascot-float tv-mascot-float--e">
            <g transform="translate(1070, 198) rotate(5)">
              {/* Monitor Base & Keyboard peek */}
              <rect x="-86" y="74" width="172" height="22" rx="6" fill="#cfc3ae" stroke="#262321" strokeWidth="4"/>
              <path d="M-128 96 L112 88 L122 118 L-122 126 Z" fill="#e6dbc8" stroke="#262321" strokeWidth="4" strokeLinejoin="round"/>
              <line x1="-104" y1="108" x2="94" y2="101" stroke="#262321" strokeWidth="3" strokeDasharray="10 6"/>

              {/* Monitor Outer Case */}
              <rect x="-112" y="-92" width="224" height="172" rx="18" fill="#ebe1cf" stroke="#262321" strokeWidth="4.5"/>
              <rect x="-94" y="-76" width="188" height="128" rx="12" fill="#d8ccb8" stroke="#262321" strokeWidth="3.5"/>

              {/* Dark CRT Screen */}
              <rect x="-82" y="-66" width="164" height="108" rx="10" fill="#2d3036" stroke="#262321" strokeWidth="3.5"/>

              {/* Terminal Prompt */}
              <text x="-68" y="-36" fill="#eef1f5" fontFamily="'IBM Plex Mono', monospace" fontSize="18" fontWeight="600">&gt;_ :)</text>

              {/* Cute Screen Face */}
              <circle cx="-30" cy="4" r="9.5" fill="#ffffff"/>
              <circle cx="-28" cy="4" r="6" fill="#181615"/>
              <circle cx="-31" cy="1" r="2.5" fill="#ffffff"/>
              <circle cx="30" cy="4" r="9.5" fill="#ffffff"/>
              <circle cx="32" cy="4" r="6" fill="#181615"/>
              <circle cx="29" cy="1" r="2.5" fill="#ffffff"/>

              <ellipse cx="-46" cy="18" rx="8" ry="4.5" fill="#e67874"/>
              <ellipse cx="46" cy="18" rx="8" ry="4.5" fill="#e67874"/>

              <path d="M-14 14 Q0 34 14 14 Z" fill="#ffffff"/>
              <path d="M-8 22 Q0 29 8 22 Q0 18 -8 22 Z" fill="#e86f6a"/>

              {/* Bottom Bezel Details */}
              <circle cx="-72" cy="66" r="4" fill="#63b87a" stroke="#262321" strokeWidth="2"/>
              <circle cx="-58" cy="66" r="4" fill="#e67874" stroke="#262321" strokeWidth="2"/>
              <rect x="44" y="61" width="38" height="9" rx="4" fill="#b8ac98" stroke="#262321" strokeWidth="2.5"/>
            </g>
            </g>
          </svg>
        </div>
      </div>
    </div>
  </main>
    </div>
  </section>

  <section className="team-section" id="teamSection" aria-label="Meet the Team 3D Gallery">
    <div className="team-canvas-wrap" id="teamCanvasWrap">
      <div className="team-pill" id="teamPill" role="button" tabIndex={0}>OPEN PROFILE</div>
    </div>

    <div className="team-gui" id="teamGui">
      <div className="team-arrows">
        <button className="team-arrow-btn" id="teamPrevBtn" type="button" aria-label="Previous member"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6"/></svg></button>
        <button className="team-arrow-btn" id="teamNextBtn" type="button" aria-label="Next member"><svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
      </div>

      <div className="team-hint" id="teamHint">
        <div>Drag or use ← → to walk round</div>
        <div>Click a portrait to look closer</div>
      </div>

      <div className="team-toggle" role="group" aria-label="Team view mode">
        <button className="team-toggle-btn" id="teamGalleryBtn" type="button" aria-pressed="true">GALLERY</button>
        <button className="team-toggle-btn" id="teamListBtn" type="button" aria-pressed="false">LIST</button>
      </div>

      <div className="team-caption">
        <p className="team-kicker">2026 EDITION</p>
        <div className="team-headline-row">
          <h2 className="team-headline">MEET THE TEAM</h2>
          <button className="team-roster-link" id="teamEnterList" type="button">VIEW ALL MEMBERS →</button>
        </div>
      </div>
    </div>

    <div className="team-list" id="teamList" aria-hidden="true">
      <div className="team-list-inner">
        <div className="team-list-top">
          <h2 className="team-list-title">TECHNOVATION 2026 — CORE, ADVISORY &amp; TEAMS</h2>
          <div className="team-filter-row" id="teamFilters">
            <button className="team-chip" type="button" data-group="ALL" aria-pressed="true">All</button>
            <button className="team-chip" type="button" data-group="Advisory" aria-pressed="false">Advisory</button>
            <button className="team-chip" type="button" data-group="Core Team" aria-pressed="false">Core Team</button>
            <button className="team-chip" type="button" data-group="Teams" aria-pressed="false">Teams</button>
            <button className="team-chip" type="button" id="teamBackToHall">← 3D Hall</button>
          </div>
        </div>
        <div className="team-grid" id="teamGrid"></div>
      </div>
    </div>

    <div className="team-page" id="teamPage" aria-hidden="true">
      <div className="team-page-inner">
        <div className="team-page-portrait"><img id="teamPageImg" src="" alt="" /></div>
        <div>
          <button className="team-page-back" id="teamPageBack" type="button">← Back to Gallery</button>
          <h2 className="team-page-name" id="teamPageName"></h2>
          <p className="team-page-role" id="teamPageRole"></p>
          <p className="team-page-bio" id="teamPageBio"></p>
          <div className="team-page-meta" id="teamPageMeta"></div>
        </div>
      </div>
    </div>
  </section>

    </>
  );
}
