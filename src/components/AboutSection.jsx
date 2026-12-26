import { memo, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const LEAD_WORDS = [
  { text: 'TECHNOVATION', strong: true },
  { text: '—' },
  { text: 'The' },
  { text: 'Networking' },
  { text: 'Club,' },
  { text: 'where' },
  { text: 'connections', accent: true },
  { text: 'spark', accent: true },
  { text: 'innovation', accent: true },
  { text: 'and' },
  { text: 'technology' },
  { text: 'bridges' },
  { text: 'every' },
  { text: 'gap.' },
  { text: 'We' },
  { text: 'unite' },
  { text: 'builders' },
  { text: 'passionate' },
  { text: 'about' },
  { text: 'networking,', accent: true },
  { text: 'cybersecurity,', accent: true },
  { text: 'and' },
  { text: 'real-world' },
  { text: 'problem-solving', accent: true },
  { text: 'in' },
  { text: 'every' },
  { text: 'byte.', accent: true },
];

const ACTS = [
  {
    id: 'vision',
    index: '01',
    label: 'Vision',
    angle: -18,
    text: 'To empower students to explore, build, and lead across connected systems, cybersecurity, and emerging technologies.',
  },
  {
    id: 'culture',
    index: '02',
    label: 'Culture & Craft',
    angle: 24,
    text: 'From designing resilient networks to hosting cyber challenges and live tech events, we cultivate practical craft, open collaboration, and fearless leadership.',
  },
];

/**
 * Hero-continuation About Technovation manifesto section.
 * Features open multi-ring SVG orbital gyroscope, vertically tapering film grain,
 * section eyebrow matching the rest of the site, and kinetic word illumination.
 */
function AboutSection() {
  const sectionRef = useRef(null);
  const astroRef = useRef(null);
  const glowRef = useRef(null);
  const grainRef = useRef(null);
  const [activeAct, setActiveAct] = useState(0);

  useEffect(() => {
    const sec = sectionRef.current;
    const astro = astroRef.current;
    const glow = glowRef.current;
    const grain = grainRef.current;
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!sec || reducedMotion || window.innerWidth <= 900) return undefined;

    let qGlowX = null;
    let qGlowY = null;
    let qGlowOp = null;
    let qGrainX = null;
    let qGrainY = null;
    let qGrainOp = null;
    let qAstroRX = null;
    let qAstroRY = null;

    if (glow) {
      qGlowX = gsap.quickTo(glow, 'x', { duration: 0.14, ease: 'power3.out' });
      qGlowY = gsap.quickTo(glow, 'y', { duration: 0.14, ease: 'power3.out' });
      qGlowOp = gsap.quickTo(glow, 'opacity', { duration: 0.22, ease: 'power2.out' });
    }
    if (grain) {
      qGrainX = gsap.quickTo(grain, 'x', { duration: 0.14, ease: 'power3.out' });
      qGrainY = gsap.quickTo(grain, 'y', { duration: 0.14, ease: 'power3.out' });
      qGrainOp = gsap.quickTo(grain, 'opacity', { duration: 0.24, ease: 'power2.out' });
    }
    if (astro) {
      gsap.set(astro, { transformPerspective: 1100 });
      qAstroRX = gsap.quickTo(astro, 'rotationX', { duration: 0.22, ease: 'power2.out' });
      qAstroRY = gsap.quickTo(astro, 'rotationY', { duration: 0.22, ease: 'power2.out' });
    }

    function onMove(e) {
      const rect = sec.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      if (qGlowX && qGlowY && qGlowOp) {
        qGlowX(lx);
        qGlowY(ly);
        qGlowOp(1);
      }
      if (qGrainX && qGrainY && qGrainOp) {
        qGrainX(lx);
        qGrainY(ly);
        qGrainOp(0.32);
      }
      if (qAstroRX && qAstroRY) {
        const nx = (lx / Math.max(1, rect.width) - 0.5) * 2;
        const ny = (ly / Math.max(1, rect.height) - 0.5) * 2;
        qAstroRX(-ny * 6.5);
        qAstroRY(nx * 8.5);
      }
    }

    function onLeave() {
      if (qGlowOp) qGlowOp(0);
      if (qGrainOp) qGrainOp(0);
      if (qAstroRX) qAstroRX(0);
      if (qAstroRY) qAstroRY(0);
    }

    sec.addEventListener('pointermove', onMove, { passive: true });
    sec.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      sec.removeEventListener('pointermove', onMove);
      sec.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const ringShift = ACTS[activeAct]?.angle ?? 0;

  return (
    <div className="about-track" id="aboutTrack">
      <section
        ref={sectionRef}
        className="about-section"
        id="aboutSection"
        aria-label="About Technovation"
      >
        {/* Atmospheric Backdrop + Whisper Top Grain + Pointer-Only Grain Lens */}
        <div className="about-backdrop" aria-hidden="true">
          <div className="about-aura" />
          <div className="about-grain-fade" />
          <div ref={glowRef} className="about-cursor-glow" />
          <div ref={grainRef} className="about-cursor-grain" />
          <div className="about-ghost-word">TECHNOVATION</div>
          <svg
            className="about-orbital-svg"
            viewBox="0 0 1440 900"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <filter id="aboutArcGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <ellipse
              cx="520"
              cy="460"
              rx="610"
              ry="244"
              transform="rotate(-11 520 460)"
              stroke="rgba(255, 255, 255, 0.08)"
              strokeWidth="1"
            />
            <ellipse
              className="about-orbit-pulse"
              cx="520"
              cy="460"
              rx="610"
              ry="244"
              transform="rotate(-11 520 460)"
              stroke="#e8602e"
              strokeWidth="4"
              strokeDasharray="100 960"
              strokeLinecap="round"
              opacity="0.58"
              filter="url(#aboutArcGlow)"
            />
            <g className="about-corner-mark">
              <line x1="49" y1="84" x2="63" y2="84" stroke="rgba(255,255,255,0.38)" strokeWidth="1" />
              <line x1="56" y1="77" x2="56" y2="91" stroke="rgba(255,255,255,0.38)" strokeWidth="1" />
              <text x="74" y="87.5" fill="rgba(255,255,255,0.4)" fontFamily="var(--font-mono)" fontSize="10" letterSpacing="1.8">
                SECTION · 02
              </text>
            </g>
            <g className="about-corner-mark">
              <line x1="1377" y1="84" x2="1391" y2="84" stroke="rgba(255,255,255,0.38)" strokeWidth="1" />
              <line x1="1384" y1="77" x2="1384" y2="91" stroke="rgba(255,255,255,0.38)" strokeWidth="1" />
              <text x="1366" y="87.5" textAnchor="end" fill="rgba(255,255,255,0.4)" fontFamily="var(--font-mono)" fontSize="10" letterSpacing="1.8">
                CLUB · MANIFESTO
              </text>
            </g>
          </svg>
        </div>

        <div className="about-shell">
          {/* Left Visual Stage: Dimensional Orbital Astrolabe Around Transparent Crest */}
          <div className="about-crest-stage">
            <div ref={astroRef} className="about-crest-astro">
              <div className="about-crest-aura" aria-hidden="true" />
              <svg
                className="about-astro-svg"
                viewBox="0 0 420 420"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="astroRim" x1="12%" y1="8%" x2="88%" y2="92%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
                    <stop offset="48%" stopColor="#ff9a45" stopOpacity="0.58" />
                    <stop offset="100%" stopColor="#e8602e" stopOpacity="0.06" />
                  </linearGradient>
                </defs>

                <g className="about-astro-ring about-astro-ring--outer">
                  <circle cx="210" cy="210" r="196" stroke="rgba(255,255,255,0.12)" strokeWidth="1" strokeDasharray="3 9" />
                  <circle cx="210" cy="14" r="3" fill="#ff9a45" />
                  <circle cx="210" cy="406" r="2.2" fill="rgba(255,255,255,0.65)" />
                </g>

                <g
                  className="about-astro-ring-shift"
                  style={{ transform: `rotate(${ringShift}deg)` }}
                >
                  <circle cx="210" cy="210" r="168" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1" />
                  <path
                    d="M 68 120 A 168 168 0 0 1 350 116"
                    stroke="url(#astroRim)"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 352 302 A 168 168 0 0 1 72 304"
                    stroke="rgba(232, 96, 46, 0.48)"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </g>

                <g className="about-astro-ring about-astro-ring--inner">
                  <circle cx="210" cy="210" r="142" stroke="rgba(255, 154, 69, 0.22)" strokeWidth="1" strokeDasharray="24 14 6 14" />
                </g>

                <line x1="210" y1="6" x2="210" y2="28" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
                <line x1="210" y1="392" x2="210" y2="414" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
                <line x1="6" y1="210" x2="28" y2="210" stroke="rgba(232,96,46,0.38)" strokeWidth="1" />
                <line x1="392" y1="210" x2="414" y2="210" stroke="rgba(232,96,46,0.38)" strokeWidth="1" />
              </svg>

              <img
                src="/assets/technovation-crest.png"
                alt="Technovation — The Networking Club emblem"
                className="about-crest-img"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>

          {/* Right Stage: Consistent Section Title + Condensed Kinetic Manifesto */}
          <div className="about-copy-stage">
            <header className="about-header">
              <p className="about-eyebrow">ABOUT TECHNOVATION</p>
              <h2 className="about-heading">
                <span className="about-head-line">
                  <span className="about-head-word">Where Connections</span>
                </span>{' '}
                <span className="about-head-line">
                  <span className="about-head-word">
                    <em className="about-heading-italic" data-text="Spark">Spark</em> Innovation<span className="about-heading-dot">.</span>
                  </span>
                </span>
              </h2>
            </header>

            <p className="about-lead" aria-label={LEAD_WORDS.map((w) => w.text).join(' ')}>
              {LEAD_WORDS.map((w, idx) => (
                <span key={idx}>
                  <span
                    className={`about-kword${w.strong ? ' is-strong' : ''}${w.accent ? ' is-accent' : ''}`}
                  >
                    {w.text}
                  </span>
                  {idx < LEAD_WORDS.length - 1 ? ' ' : ''}
                </span>
              ))}
            </p>

            <div className="about-editorial-acts">
              {ACTS.map((act, idx) => {
                const isActive = idx === activeAct;
                return (
                  <article
                    key={act.id}
                    className={`about-act${isActive ? ' is-active' : ''}`}
                    onMouseEnter={() => setActiveAct(idx)}
                    onClick={() => setActiveAct(idx)}
                  >
                    <div className="about-act-rule" aria-hidden="true">
                      <span className="about-act-rule-fill" />
                    </div>
                    <header className="about-act-head">
                      <span className="about-act-num">{act.index}</span>
                      <span className="about-act-title">{act.label}</span>
                    </header>
                    <p className="about-act-text">{act.text}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default memo(AboutSection);
