import { KEY_ROWS } from '../constants/keyboard';

export default function TypewriterStage() {
  return (
    <>
      <div className="stage-warmth" id="stageWarmth" aria-hidden="true"></div>
      <div className="bg-space-tech" id="bgSpaceTech" aria-hidden="true">
        {/* Left-half props — persist and physically ride away on the left zip curtain */}
        <div className="bg-zip-side" id="bgSideLeft">
          <svg className="bg-ship bg-ship--1" viewBox="0 0 120 90" fill="none">
            <polygon points="108,14 14,44 48,54" fill="#fcf0bd" stroke="#1b1815" strokeOpacity="0.32" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="108,14 48,54 64,78" fill="#e4cb70" stroke="#1b1815" strokeOpacity="0.32" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="108,14 64,78 92,62" fill="#f4df90" stroke="#1b1815" strokeOpacity="0.32" strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="24" cy="48" r="2.5" fill="#df5a12" opacity="0.85" />
          </svg>

          <svg className="bg-doodle bg-doodle--loop" viewBox="0 0 120 70" fill="none">
            <path d="M8 54 C30 50, 56 14, 42 12 C28 10, 26 40, 62 42 C82 43, 98 30, 112 18" stroke="#cfc8bc" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="4 4"/>
            <path d="M104 16 L113 17 L110 26" stroke="#df5a12" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>

          <svg className="bg-doodle bg-doodle--stars" viewBox="0 0 70 70" fill="none">
            <path d="M28 10 L31 23 L44 26 L31 29 L28 42 L25 29 L12 26 L25 23 Z" stroke="#df5a12" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d="M52 44 L54 50 L60 52 L54 54 L52 60 L50 54 L44 52 L50 50 Z" stroke="#cfc8bc" strokeWidth="1.4" strokeLinejoin="round"/>
          </svg>

          <div className="bg-note bg-note--yellow bg-note--pin bg-tech--1">
            <span className="bg-note-tag">JS · INIT</span>
            <code>const club = &quot;tech.26&quot;</code>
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
            <polygon points="12,18 106,44 72,54" fill="#fcf0bd" stroke="#1b1815" strokeOpacity="0.32" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="12,18 72,54 56,76" fill="#e4cb70" stroke="#1b1815" strokeOpacity="0.32" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="12,18 56,76 28,62" fill="#f4df90" stroke="#1b1815" strokeOpacity="0.32" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M84 42 L98 46" stroke="#df5a12" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
          </svg>

          <svg className="bg-doodle bg-doodle--bulb" viewBox="0 0 64 76" fill="none">
            <path d="M32 10 C19 10, 12 20, 12 30 C12 38, 18 43, 21 50 H43 C46 43, 52 38, 52 30 C52 20, 45 10, 32 10 Z" stroke="#cfc8bc" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M24 56 H40 M26 62 H38 M29 68 H35" stroke="#cfc8bc" strokeWidth="1.6" strokeLinecap="round"/>
            <path d="M32 2 V6 M10 14 L13 17 M54 14 L51 17 M4 30 H8 M56 30 H60" stroke="#df5a12" strokeWidth="1.6" strokeLinecap="round"/>
          </svg>

          <svg className="bg-doodle bg-doodle--brackets" viewBox="0 0 88 52" fill="none">
            <path d="M26 10 L10 26 L26 42" stroke="#cfc8bc" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M50 8 L38 44" stroke="#df5a12" strokeWidth="1.8" strokeLinecap="round"/>
            <path d="M62 10 L78 26 L62 42" stroke="#cfc8bc" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>

          <div className="bg-note bg-note--mint bg-note--tape bg-tech--3">
            <span className="bg-note-tag">LAB TODO</span>
            <code>[x] code · [x] solder</code>
            <span className="bg-note-sub">[ ] sleep</span>
          </div>
          <div className="bg-note bg-note--blue bg-note--pin bg-tech--4">
            <span className="bg-note-tag">BUILDER LOG · 2026</span>
            <code>systems · hardware</code>
            <span className="bg-note-sub">ai · networking</span>
          </div>
        </div>
      </div>

      <div className="desk-props" id="deskProps" aria-hidden="true">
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

        <div className="paper-slot">
          <article className="paper" id="paper" aria-live="polite">
            <header className="paper-header">
              <span>TECHNOVATION · 2026</span>
              <span className="paper-stamp">LAB NOTES</span>
            </header>

            <div className="paper-body" id="paperBody"><p className="manifesto-lead" id="typedOutput"></p><span className="cursor" id="cursor" aria-hidden="true"></span></div>

            <footer className="paper-footer">
              <div className="paper-footer-brand">Technovation 2026</div>
              <div className="paper-footer-rule" aria-hidden="true"></div>
              <div className="paper-footer-sub">Systems · Hardware · Creative Engineering</div>
            </footer>
          </article>
        </div>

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

        <div className="key-overlay" id="keyOverlay" aria-hidden="true">
          <div className="tw-badge">TECHIES</div>
          {KEY_ROWS.flatMap((row) => {
            const step = (row.leftEnd - row.leftStart) / (row.labels.length - 1);
            return row.labels.map((label, i) => {
              const isClear = label === 'CLR';
              return (
                <button
                  key={label}
                  type="button"
                  className={isClear ? 'tw-key tw-key--clear' : 'tw-key'}
                  data-key={isClear ? 'backspace' : undefined}
                  tabIndex={-1}
                  style={{ left: `${(row.leftStart + step * i).toFixed(2)}%`, top: `${row.top}%` }}
                >
                  {label}
                </button>
              );
            });
          })}
        </div>
      </div>

      <div className="paper-craft-stage" id="paperCraftStage" aria-hidden="true">
        <canvas id="origamiCanvas"></canvas>
      </div>
    </>
  );
}
