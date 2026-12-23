export default function HeroSection() {
  return (
    <section className="main-site" id="mainSite" aria-label="Technovation 2026 showcase">
      <div className="tv-shell">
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
            <a href="#projectsSection" className="tv-pill tv-pill--peach">projects</a>
            <a href="#eventsSection" className="tv-pill tv-pill--cream">events</a>
            <a href="#legacySection" className="tv-pill tv-pill--cream">legacy</a>
            <a href="#departmentsSection" className="tv-pill tv-pill--cream">departments</a>
            <a href="#teamSection" className="tv-pill tv-pill--cream">team</a>
          </div>
          <a href="#join" className="tv-pill tv-pill--dark">
            <svg className="ui-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M6.6 10.8a15.4 15.4 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1l-2.2 2.2z"/>
            </svg>
            <span>join us</span>
          </a>
        </nav>

        <section className="tv-hero" aria-label="Technovation 2026 Hero">
          <div className="tv-hero-row">
            <div className="tv-wordmark-wrap" id="tvWordmarkWrap">
              <svg className="tv-runway-plane" id="tvRunwayPlane" viewBox="0 0 100 62" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <g stroke="#1b1815" strokeWidth="2.4" strokeLinejoin="round">
                  <polygon points="6,14 94,22 60,36" fill="#fcf0bd"/>
                  <polygon points="6,14 60,36 52,56" fill="#e4cb70"/>
                  <polygon points="6,14 52,56 30,40" fill="#f4df90"/>
                </g>
                <line x1="78" y1="26" x2="64" y2="31" stroke="#df5a12" strokeWidth="2.8" strokeLinecap="round"/>
              </svg>

              <h1 className="tv-wordmark" id="tvWordmark">
                <span className="tv-letter-t" id="tvLetterT">
                  <span className="sr-only">T</span>
                  <span className="tv-t-stem" aria-hidden="true"></span>
                  <span className="tv-t-bar" id="tvRunwayBar" aria-hidden="true"></span>
                  <span className="tv-runway-dashes" id="tvRunwayDashes" aria-hidden="true"></span>
                </span>echnovat<span className="tv-letter-i">i<svg className="tv-peace-hand" viewBox="0 0 64 88" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <g stroke="#23211f" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 44 L15 11 C14.4 7.5 19.6 6.2 21.2 9.8 L30 41" fill="#d9d7d2"/>
                    <line x1="18.2" y1="22" x2="23.5" y2="20.8"/>
                    <line x1="20.4" y1="32" x2="26" y2="30.8"/>
                    <path d="M33 41 L42 9.5 C43.2 6 48.6 7.4 47.6 11 L40 44" fill="#d9d7d2"/>
                    <line x1="38.2" y1="20.5" x2="43.8" y2="22"/>
                    <line x1="35.8" y1="30.5" x2="41.4" y2="32"/>
                    <rect x="17" y="40" width="29" height="26" rx="9" fill="#c9c6c0"/>
                    <circle cx="31.5" cy="53" r="4.5" fill="#9a9791"/>
                    <rect x="33" y="41" width="9" height="14" rx="4.5" fill="#e5e3de"/>
                    <rect x="41" y="43" width="8" height="12" rx="4" fill="#e5e3de"/>
                    <path d="M19 54 C14 50 15 43 21 43 L28 45 C31 46 31 51 28 53 L21 56" fill="#e5e3de"/>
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

              <circle cx="620" cy="145" r="145" fill="url(#tvBulbGlow)"/>

              <path className="tv-sparkle" d="M192 28 L198 46 L216 52 L198 58 L192 76 L186 58 L168 52 L186 46 Z" fill="#ffe28a" stroke="#e0903b" strokeWidth="2.5" strokeLinejoin="round"/>
              <path className="tv-sparkle tv-sparkle--b" d="M56 266 L60 276 L70 280 L60 284 L56 294 L52 284 L42 280 L52 276 Z" fill="#ffe28a" stroke="#e0903b" strokeWidth="2" strokeLinejoin="round"/>
              <path className="tv-sparkle tv-sparkle--c" d="M902 28 L909 47 L928 54 L909 61 L902 80 L895 61 L876 54 L895 47 Z" fill="#ffe28a" stroke="#e0903b" strokeWidth="2.5" strokeLinejoin="round"/>
              <path className="tv-sparkle tv-sparkle--b" d="M1174 88 L1179 100 L1191 105 L1179 110 L1174 122 L1169 110 L1157 105 L1169 100 Z" fill="#ffe28a" stroke="#e0903b" strokeWidth="2" strokeLinejoin="round"/>
              <path className="tv-sparkle" d="M1070 46 L1073 53 L1080 56 L1073 59 L1070 66 L1067 59 L1060 56 L1067 53 Z" fill="#ffe28a" stroke="#e0903b" strokeWidth="1.8" strokeLinejoin="round"/>

              {/* 1. KAWAII MICROCHIP */}
              <g className="tv-mascot-float">
                <g transform="translate(148, 186) rotate(-13)">
                  <path d="M-86 -8 C-104 -18 -108 -34 -102 -46" stroke="#262321" strokeWidth="4.5" strokeLinecap="round"/>
                  <circle cx="-102" cy="-49" r="5" fill="#262321"/>
                  <path d="M86 -12 C104 -22 108 -38 102 -50" stroke="#262321" strokeWidth="4.5" strokeLinecap="round"/>
                  <circle cx="102" cy="-53" r="5" fill="#262321"/>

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

                  <rect x="-82" y="-82" width="164" height="164" rx="18" fill="#3a3836" stroke="#262321" strokeWidth="4.5"/>
                  <rect x="-66" y="-66" width="132" height="132" rx="12" fill="#474441" stroke="#262321" strokeWidth="3"/>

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

                  <path d="M-32 -8 Q-24 -20 -16 -8" stroke="#181615" strokeWidth="4.5" strokeLinecap="round" fill="none"/>
                  <path d="M16 -8 Q24 -20 32 -8" stroke="#181615" strokeWidth="4.5" strokeLinecap="round" fill="none"/>
                  <ellipse cx="-38" cy="8" rx="9" ry="5.5" fill="#f28b88"/>
                  <ellipse cx="38" cy="8" rx="9" ry="5.5" fill="#f28b88"/>
                  <path d="M-16 10 Q0 34 16 10 Z" fill="#181615" stroke="#181615" strokeWidth="2" strokeLinejoin="round"/>
                  <path d="M-9 19 Q0 28 9 19 Q0 14 -9 19 Z" fill="#e86f6a"/>
                </g>
              </g>

              {/* 2. KAWAII SERVO MOTOR */}
              <g className="tv-mascot-float tv-mascot-float--b">
                <g transform="translate(392, 208) rotate(-12)">
                  <path d="M-48 56 C-76 80 -106 94 -138 112" stroke="#c84b31" strokeWidth="5.5" strokeLinecap="round"/>
                  <path d="M-42 64 C-70 88 -100 102 -132 120" stroke="#e68a3e" strokeWidth="5.5" strokeLinecap="round"/>
                  <path d="M-36 72 C-64 96 -94 110 -126 128" stroke="#4f3b31" strokeWidth="5.5" strokeLinecap="round"/>

                  <rect x="-14" y="-92" width="28" height="24" fill="#b7bec7" stroke="#262321" strokeWidth="3.5"/>
                  <rect x="-32" y="-110" width="64" height="18" rx="4" fill="#d9a45b" stroke="#262321" strokeWidth="3.5"/>
                  <g stroke="#262321" strokeWidth="2.5">
                    <line x1="-22" y1="-110" x2="-22" y2="-92"/>
                    <line x1="-11" y1="-110" x2="-11" y2="-92"/>
                    <line x1="0" y1="-110" x2="0" y2="-92"/>
                    <line x1="11" y1="-110" x2="11" y2="-92"/>
                    <line x1="22" y1="-110" x2="22" y2="-92"/>
                  </g>

                  <path d="M-44 -102 C-52 -118 -40 -132 -22 -134" stroke="#262321" strokeWidth="3" strokeLinecap="round" fill="none"/>
                  <path d="M-27 -139 L-20 -134 L-26 -128" stroke="#262321" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                  <path d="M44 -102 C52 -118 40 -132 22 -134" stroke="#262321" strokeWidth="3" strokeLinecap="round" fill="none"/>
                  <path d="M27 -139 L20 -134 L26 -128" stroke="#262321" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>

                  <rect x="-82" y="-32" width="164" height="16" rx="5" fill="#404856" stroke="#262321" strokeWidth="3.5"/>
                  <circle cx="-70" cy="-24" r="3" fill="#c7cdd4"/>
                  <circle cx="70" cy="-24" r="3" fill="#c7cdd4"/>
                  <rect x="-54" y="-68" width="108" height="36" rx="8" fill="#5e6878" stroke="#262321" strokeWidth="3.5"/>
                  <circle cx="0" cy="-50" r="16" fill="#4c5563" stroke="#262321" strokeWidth="3"/>

                  <rect x="-58" y="-16" width="116" height="96" rx="10" fill="#505a6b" stroke="#262321" strokeWidth="4.5"/>
                  <rect x="-48" y="-6" width="96" height="76" rx="6" fill="#5c6678"/>

                  <path d="M-28 24 Q-21 13 -14 24" stroke="#181615" strokeWidth="4" strokeLinecap="round" fill="none"/>
                  <path d="M14 24 Q21 13 28 24" stroke="#181615" strokeWidth="4" strokeLinecap="round" fill="none"/>
                  <ellipse cx="-32" cy="36" rx="7.5" ry="4.5" fill="#f28b88"/>
                  <ellipse cx="32" cy="36" rx="7.5" ry="4.5" fill="#f28b88"/>
                  <path d="M-12 36 Q0 54 12 36 Z" fill="#181615"/>
                  <path d="M-6 43 Q0 49 6 43 Q0 39 -6 43 Z" fill="#e86f6a"/>
                </g>
              </g>

              {/* 3. GLOWING LIGHTBULB */}
              <g className="tv-mascot-float tv-mascot-float--c">
                <g transform="translate(620, 126)">
                  <line x1="-14" y1="114" x2="-22" y2="168" stroke="#262321" strokeWidth="4.5" strokeLinecap="round"/>
                  <line x1="14" y1="114" x2="22" y2="168" stroke="#262321" strokeWidth="4.5" strokeLinecap="round"/>

                  <path d="M-56 26 C-86 -14 -78 -86 0 -86 C78 -86 86 -14 56 26 C40 46 34 62 32 78 H-32 C-34 62 -40 46 -56 26 Z" fill="url(#tvBulbGlass)" stroke="#262321" strokeWidth="4.5" strokeLinejoin="round"/>
                  <path d="M-46 -32 C-44 -56 -24 -68 -8 -68" stroke="#fff9d6" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.85"/>
                  <path d="M-20 76 L-18 32 C-12 24 -8 40 -2 32 C4 24 8 40 14 32 C18 26 20 34 20 38 L18 76" stroke="#c9741a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>

                  <path d="M-32 -16 Q-23 -28 -14 -16" stroke="#262321" strokeWidth="4.5" strokeLinecap="round" fill="none"/>
                  <path d="M14 -16 Q23 -28 32 -16" stroke="#262321" strokeWidth="4.5" strokeLinecap="round" fill="none"/>
                  <ellipse cx="-38" cy="-2" rx="9" ry="5.5" fill="#f78c6b" opacity="0.85"/>
                  <ellipse cx="38" cy="-2" rx="9" ry="5.5" fill="#f78c6b" opacity="0.85"/>
                  <path d="M-11 -4 Q0 10 11 -4" stroke="#262321" strokeWidth="4.2" strokeLinecap="round" fill="none"/>

                  <rect x="-31" y="78" width="62" height="12" rx="5" fill="#ced4dc" stroke="#262321" strokeWidth="3.5"/>
                  <rect x="-28" y="90" width="56" height="12" rx="5" fill="#b4bcc6" stroke="#262321" strokeWidth="3.5"/>
                  <rect x="-25" y="102" width="50" height="11" rx="5" fill="#9ea6b0" stroke="#262321" strokeWidth="3.5"/>
                  <path d="M-14 113 H14 L8 122 H-8 Z" fill="#5e646e" stroke="#262321" strokeWidth="3.5" strokeLinejoin="round"/>
                </g>
              </g>

              {/* 4. KAWAII ROBOTIC ARM */}
              <g className="tv-mascot-float tv-mascot-float--d">
                <g transform="translate(828, 208)">
                  <path d="M40 92 L12 -18 L44 -28 L76 92 Z" fill="#ddd2c2" stroke="#262321" strokeWidth="4"/>
                  <path d="M22 -54 L-32 -14 L-18 10 L38 -28 Z" fill="#efe4d3" stroke="#262321" strokeWidth="4" strokeLinejoin="round"/>

                  <g transform="translate(-44, 6) rotate(-25)">
                    <rect x="-12" y="-12" width="24" height="24" rx="6" fill="#9ea6b0" stroke="#262321" strokeWidth="3.5"/>
                    <path d="M-8 10 L-22 36 L-8 56 L-2 48 L-10 34 L0 14 Z" fill="#d8dde3" stroke="#262321" strokeWidth="3.5" strokeLinejoin="round"/>
                    <path d="M8 10 L22 36 L8 56 L2 48 L10 34 L0 14 Z" fill="#d8dde3" stroke="#262321" strokeWidth="3.5" strokeLinejoin="round"/>
                  </g>

                  <g transform="translate(30, -52) rotate(-8)">
                    <rect x="-38" y="-32" width="76" height="62" rx="22" fill="#f2e7d7" stroke="#262321" strokeWidth="4.2"/>
                    <circle cx="-38" cy="0" r="10" fill="#a8afb8" stroke="#262321" strokeWidth="3.5"/>
                    <circle cx="38" cy="0" r="10" fill="#a8afb8" stroke="#262321" strokeWidth="3.5"/>
                    <circle cx="-15" cy="-4" r="7.5" fill="#23211f"/>
                    <circle cx="-17.5" cy="-6.5" r="2.5" fill="#ffffff"/>
                    <circle cx="15" cy="-4" r="7.5" fill="#23211f"/>
                    <circle cx="12.5" cy="-6.5" r="2.5" fill="#ffffff"/>
                    <ellipse cx="-24" cy="9" rx="6.5" ry="4" fill="#f28b88"/>
                    <ellipse cx="24" cy="9" rx="6.5" ry="4" fill="#f28b88"/>
                    <path d="M-7 8 Q0 16 7 8" stroke="#23211f" strokeWidth="3.2" strokeLinecap="round" fill="none"/>
                  </g>
                </g>
              </g>

              {/* 5. KAWAII RETRO CRT MONITOR */}
              <g className="tv-mascot-float tv-mascot-float--e">
                <g transform="translate(1070, 198) rotate(5)">
                  <rect x="-86" y="74" width="172" height="22" rx="6" fill="#cfc3ae" stroke="#262321" strokeWidth="4"/>
                  <path d="M-128 96 L112 88 L122 118 L-122 126 Z" fill="#e6dbc8" stroke="#262321" strokeWidth="4" strokeLinejoin="round"/>
                  <line x1="-104" y1="108" x2="94" y2="101" stroke="#262321" strokeWidth="3" strokeDasharray="10 6"/>

                  <rect x="-112" y="-92" width="224" height="172" rx="18" fill="#ebe1cf" stroke="#262321" strokeWidth="4.5"/>
                  <rect x="-94" y="-76" width="188" height="128" rx="12" fill="#d8ccb8" stroke="#262321" strokeWidth="3.5"/>
                  <rect x="-82" y="-66" width="164" height="108" rx="10" fill="#2d3036" stroke="#262321" strokeWidth="3.5"/>

                  <text x="-68" y="-36" fill="#eef1f5" fontFamily="'IBM Plex Mono', monospace" fontSize="18" fontWeight="600">&gt;_ :)</text>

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

                  <circle cx="-72" cy="66" r="4" fill="#63b87a" stroke="#262321" strokeWidth="2"/>
                  <circle cx="-58" cy="66" r="4" fill="#e67874" stroke="#262321" strokeWidth="2"/>
                  <rect x="44" y="61" width="38" height="9" rx="4" fill="#b8ac98" stroke="#262321" strokeWidth="2.5"/>
                </g>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
