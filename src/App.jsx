import { useEffect, useRef } from 'react';
import SoundHud from './components/SoundHud.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import TypewriterStage from './components/TypewriterStage.jsx';
import ZipCurtainOverlay from './components/ZipCurtainOverlay.jsx';
import HeroSection from './components/HeroSection.jsx';
import DepartmentsSection from './components/DepartmentsSection.jsx';
import ProjectsSection from './components/ProjectsSection.jsx';
import EventsSection from './components/EventsSection.jsx';
import LegacySection from './components/LegacySection.jsx';
import TeamSection from './components/TeamSection.jsx';

export default function App() {
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    let origamiLoading = false;
    let origamiLoaded = false;
    let legacyLoading = false;
    let legacyLoaded = false;
    let teamLoading = false;
    let teamLoaded = false;
    let introApi = null;

    const loadOrigami = () => {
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

    const loadLegacyGallery = () => {
      if (legacyLoading || legacyLoaded) return;
      legacyLoading = true;
      import('./engine/legacyGallery')
        .then(({ initLegacyGallery }) => {
          initLegacyGallery();
          legacyLoaded = true;
        })
        .catch(() => {
          legacyLoading = false;
        });
    };

    const loadTeamGallery = () => {
      if (teamLoading || teamLoaded) return;
      teamLoading = true;
      import('./engine/teamGallery')
        .then(({ initTeamGallery }) => {
          initTeamGallery();
          teamLoaded = true;
        })
        .catch(() => {
          teamLoading = false;
        });
    };

    const teamListEl = document.getElementById('teamList');
    const teamPageEl = document.getElementById('teamPage');
    if (teamListEl) teamListEl.inert = true;
    if (teamPageEl) teamPageEl.inert = true;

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
          onNeedLegacyGallery: loadLegacyGallery,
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

    if (window.scrollY > 4 || window.location.hash || pendingClickEl) {
      bootScrollIntro();
      if (pendingClickEl) loadOrigami();
    } else {
      bootEvents.forEach((ev) => window.addEventListener(ev, onFirstBootEvent, { passive: true, once: true }));
    }

    const legacySection = document.getElementById('legacySection');
    if (legacySection && 'IntersectionObserver' in window) {
      const legLoadObs = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          legLoadObs.disconnect();
          loadLegacyGallery();
        }
      }, { rootMargin: '1000px 0px' });
      legLoadObs.observe(legacySection);
    } else {
      loadLegacyGallery();
    }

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
      <SoundHud />
      <SiteHeader />

      <main>
        <section className="intro-track" id="introTrack" aria-label="Typewriter introduction">
          <div className="stage" id="stage">
            <TypewriterStage />
            <ZipCurtainOverlay />
            <HeroSection />
          </div>
        </section>

        <DepartmentsSection />
        <ProjectsSection />
        <EventsSection />
        <LegacySection />
        <TeamSection />
      </main>
    </>
  );
}
