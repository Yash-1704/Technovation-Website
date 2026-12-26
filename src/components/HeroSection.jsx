import { useCallback, useEffect, useState } from 'react';
import ArcReactor from './hero/ArcReactor';
import DomainArtifactDeck, { HERO_DOMAINS } from './hero/DomainArtifactDeck';
import FuturisticWorldCanvas from './hero/FuturisticWorldCanvas';
import KineticOrbitalRig from './hero/KineticOrbitalRig';
import PaperPlaneSvg from './PaperPlaneSvg';

export default function HeroSection() {
  const [activeDomain, setActiveDomain] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [manualTick, setManualTick] = useState(0);
  const currentDomain = HERO_DOMAINS[activeDomain] || HERO_DOMAINS[0];

  useEffect(() => {
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || isPaused) return undefined;

    const timer = window.setInterval(() => {
      const mainSite = document.getElementById('mainSite');
      if (mainSite && mainSite.classList.contains('is-revealed')) {
        setActiveDomain((prev) => (prev + 1) % HERO_DOMAINS.length);
      }
    }, 4500);

    return () => window.clearInterval(timer);
  }, [isPaused, manualTick]);

  const handleSelectDomain = useCallback((idx) => {
    setActiveDomain(idx);
    setManualTick((prev) => prev + 1);
  }, []);

  return (
    <section className="main-site" id="mainSite" aria-label="Technovation 2026 showcase">
      <FuturisticWorldCanvas activeDomain={activeDomain} />
      <KineticOrbitalRig activeDomain={activeDomain} />

      <div className="tv-shell">
        <section className="tv-hero" aria-label="Technovation 2026 Hero">
          <div className="tv-hero-stage">
            <div className="tv-wordmark-wrap" id="tvWordmarkWrap">
              <h1 className="tv-wordmark" id="tvWordmark">
                <span className="tv-wordmark-left">
                  <span className="tv-shimmer-glyph tv-shimmer-left" data-shimmer="Techn">Techn</span>
                </span><ArcReactor /><span className="tv-wordmark-right">
                  <span className="tv-shimmer-glyph tv-shimmer-vat" data-shimmer="vat">vat</span><span className="tv-letter-i" id="tvLetterI"><span className="sr-only">i</span><span className="tv-i-stem tv-shimmer-glyph tv-shimmer-i" data-shimmer="i" aria-hidden="true">i</span><PaperPlaneSvg className="tv-runway-plane" id="tvRunwayPlane" /></span><span className="tv-shimmer-glyph tv-shimmer-on" data-shimmer="on">on</span>
                </span>
              </h1>
              {/* Foreground optical glass light-slice weaving across the wordmark plane */}
              <span className="tv-front-refract" aria-hidden="true" />
            </div>

            <div className="tv-hero-editorial">
              <div className="tv-editorial-copy">
                <div className="tv-tagline-pill">
                  <span className="tv-tagline-beacon" aria-hidden="true" />
                  <span className="tv-tagline-club">The Networking Club</span>
                  <span className="tv-tagline-freq">{currentDomain.freq}</span>
                </div>

                <p className="tv-editorial-motto">
                  Learn, Build &amp; <em className="tv-editorial-accent">Innovate</em>
                </p>

                <p className="tv-editorial-telemetry">
                  <span>{currentDomain.code}</span>
                  <span className="tv-telemetry-sep" aria-hidden="true">·</span>
                  <span>EST. 2019</span>
                </p>
              </div>

              <DomainArtifactDeck
                activeIndex={activeDomain}
                onSelectDomain={handleSelectDomain}
                onPauseChange={setIsPaused}
              />
            </div>
          </div>

          <div className="tv-hero-bottom">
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

        <div className="tv-hero-spacer" aria-hidden="true" />
      </div>
    </section>
  );
}
