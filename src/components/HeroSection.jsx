import ArcReactor from './hero/ArcReactor';
import FuturisticWorldCanvas from './hero/FuturisticWorldCanvas';

export default function HeroSection() {
  return (
    <section className="main-site" id="mainSite" aria-label="Technovation 2026 showcase">
      <FuturisticWorldCanvas />

      <div className="tv-shell">
        <section className="tv-hero" aria-label="Technovation 2026 Hero">
          <div className="tv-hero-row">
            <div className="tv-wordmark-wrap" id="tvWordmarkWrap">
              <h1 className="tv-wordmark" id="tvWordmark">
                <span className="tv-wordmark-left">
                  <span className="tv-shimmer-glyph tv-shimmer-left" data-shimmer="Techn">Techn</span>
                </span><ArcReactor /><span className="tv-wordmark-right">
                  <span className="tv-shimmer-glyph tv-shimmer-vat" data-shimmer="vat">vat</span><span className="tv-letter-i" id="tvLetterI"><span className="sr-only">i</span><span className="tv-i-stem tv-shimmer-glyph tv-shimmer-i" data-shimmer="i" aria-hidden="true">i</span><svg className="tv-runway-plane" id="tvRunwayPlane" viewBox="0 0 100 62" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g stroke="#1b1815" strokeWidth="2.4" strokeLinejoin="round"><polygon points="6,14 94,22 60,36" fill="#fbf7ee" /><polygon points="6,14 60,36 52,56" fill="#dfd5c4" /><polygon points="6,14 52,56 30,40" fill="#f3ecde" /></g><line x1="78" y1="26" x2="64" y2="31" stroke="#df5a12" strokeWidth="2.8" strokeLinecap="round" /></svg></span><span className="tv-shimmer-glyph tv-shimmer-on" data-shimmer="on">on</span>
                </span>
              </h1>
            </div>

            <p className="tv-club-tagline">
              <span className="tv-tagline-rule" aria-hidden="true" />
              <span className="tv-tagline-club">The Networking Club</span>
              <span className="tv-tagline-sep" aria-hidden="true" />
              <span className="tv-tagline-motto">Connect · Engineer · Innovate</span>
              <span className="tv-tagline-rule tv-tagline-rule--right" aria-hidden="true" />
            </p>
          </div>

          <div className="tv-hero-bottom">
            <a href="#departmentsSection" className="tv-scroll-down" aria-label="Scroll down to departments">
              <span className="tv-scroll-label">scroll down</span>
              <span className="tv-scroll-chevron" aria-hidden="true">
                <svg viewBox="0 0 24 28" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3v18M5.5 15l6.5 6.5L18.5 15" />
                </svg>
              </span>
            </a>
          </div>
        </section>

        <div className="tv-hero-spacer" aria-hidden="true" />
      </div>
    </section>
  );
}
