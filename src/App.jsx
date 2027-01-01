import { memo, useEffect, useRef } from 'react';
import SoundHud from './components/SoundHud.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import PersistentSectionRail from './components/PersistentSectionRail.jsx';
import ArcRocketHero from './components/ArcRocketHero.jsx';
import HeroSection from './components/HeroSection.jsx';
import AboutSection from './components/AboutSection.jsx';
import DepartmentsSection from './components/DepartmentsSection.jsx';
import ProjectsSection from './components/ProjectsSection.jsx';
import LegacySection from './components/LegacySection.jsx';
import TeamSection from './components/TeamSection.jsx';
import Footer from './components/Footer.jsx';

function App() {
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    let origamiLoading = false;
    let origamiLoaded = false;
    let introApi = null;

    const hasModernHero = () =>
      Boolean(
        document.getElementById('arcRocketHero') ||
        document.getElementById('metallicReactorHero') ||
        document.getElementById('reactorHeroStage')
      );

    const loadOrigami = () => {
      if (hasModernHero() || document.getElementById('homeReactorStage')) return;
      if (origamiLoading || origamiLoaded) return;
      origamiLoading = true;
      import('./engine/origamiCanvas')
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

    let scrollBooted = false;
    let pendingClickEl = window.__pendingClickEl || null;
    if (window.__pendingClickEl) window.__pendingClickEl = null;
    const bootScrollIntro = () => {
      if (scrollBooted) return;
      scrollBooted = true;
      bootEvents.forEach((ev) => window.removeEventListener(ev, onFirstBootEvent));
      Promise.all([
        import('./engine/smoothScroll'),
        import('./engine/typewriterIntro'),
      ]).then(([{ initSmoothScroll }, { initTypewriterIntro }]) => {
        const lenis = initSmoothScroll();
        introApi = initTypewriterIntro(lenis, {
          onNeedOrigami: loadOrigami,
        });
        if (typeof window.__tvFinishRouteBoot === 'function') {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => window.__tvFinishRouteBoot?.());
          });
        }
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

    // Immediately mount 3D Hero scroll controller on next animation frame
    if (hasModernHero() || window.scrollY > 4 || window.location.hash || pendingClickEl) {
      requestAnimationFrame(() => bootScrollIntro());
      if (pendingClickEl) loadOrigami();
    } else {
      bootEvents.forEach((ev) => window.addEventListener(ev, onFirstBootEvent, { passive: true, once: true }));
    }
  }, []);

  return (
    <>
      <div className="studio-backdrop" id="studioBackdrop" aria-hidden="true" />
      <SoundHud />
      <SiteHeader />
      <PersistentSectionRail />

      <main>
        <section className="intro-track is-arc-rocket-hero" id="introTrack" aria-label="Technovation — The Networking Club">
          <div className="stage" id="stage">
            <ArcRocketHero />
          </div>
        </section>

        <div className="about-dept-combo" id="aboutDeptCombo">
          <HeroSection />
          <AboutSection />
          <DepartmentsSection />
        </div>
        <ProjectsSection />
        <LegacySection />
        <TeamSection />
      </main>

      <Footer />
    </>
  );
}

export default memo(App);
