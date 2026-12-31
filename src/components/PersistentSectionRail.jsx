import { useEffect, useState } from 'react';

const SECTION_ITEMS = [
  { href: '#introTrack', id: 'introTrack', label: 'Hero', lightHint: false },
  { href: '#aboutSection', id: 'aboutSection', label: 'About', lightHint: true },
  { href: '#departmentsSection', id: 'departmentsSection', label: 'Domains', lightHint: false },
  { href: '#projectsSection', id: 'projectsSection', label: 'Projects', lightHint: true },
  { href: '#legacySection', id: 'legacySection', label: 'Events', lightHint: false },
  { href: '#teamSection', id: 'teamSection', label: 'Team', lightHint: false },
  { href: '#siteFooter', id: 'siteFooter', label: 'Contact', lightHint: false },
];

function isLightBgColor(str) {
  const m = str && str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
  if (!m) return null;
  const a = m[4] === undefined ? 1 : Number(m[4]);
  if (a < 0.35) return null;
  const lum = (0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3])) / 255;
  return lum > 0.55;
}

const OVERLAY_SELECTOR = [
  '#deptPage',
  '#projectFolderModal',
  '#teamCandidatePage',
  '#eventTicketModal',
  '.tv-mobile-drawer.is-open',
].join(', ');

/**
 * Persistent left-side vertical dot rail displayed across EVERY section of the site.
 * Computes the active section directly from live bounding boxes so overlapping
 * `-100vh` sticky scroll tracks always highlight the exact section on screen.
 */
export default function PersistentSectionRail() {
  const [activeHref, setActiveHref] = useState('#introTrack');
  const [isOnLight, setIsOnLight] = useState(false);
  const [isHiddenByModal, setIsHiddenByModal] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const computeActive = () => {
      rafId = 0;
      const vh = Math.max(1, window.innerHeight);
      const probeY = vh * 0.42;

      const footerEl = document.getElementById('siteFooter');
      const teamEl = document.getElementById('teamSection');
      const legEl = document.getElementById('legacyTrack') || document.getElementById('legacySection');
      const projEl = document.getElementById('projectsTrack') || document.getElementById('projectsSection');
      const deptEl = document.getElementById('deptTrack') || document.getElementById('departmentsSection');
      const aboutEl = document.getElementById('aboutDeptCombo') || document.getElementById('aboutTrack') || document.getElementById('aboutSection');

      let nextHref = '#introTrack';
      let activeBgEl = document.getElementById('arcRocketHero') || document.getElementById('metallicReactorHero');

      if (footerEl && footerEl.getBoundingClientRect().top <= probeY + vh * 0.25) {
        nextHref = '#siteFooter';
        activeBgEl = footerEl;
      } else if (teamEl && teamEl.getBoundingClientRect().top <= probeY) {
        nextHref = '#teamSection';
        activeBgEl = teamEl;
      } else if (legEl && legEl.getBoundingClientRect().top <= probeY) {
        nextHref = '#legacySection';
        activeBgEl = document.getElementById('legacySection') || legEl;
      } else if (projEl && projEl.getBoundingClientRect().top <= probeY) {
        nextHref = '#projectsSection';
        activeBgEl = document.getElementById('projectsSection') || projEl;
      } else if (deptEl && deptEl.getBoundingClientRect().top <= probeY) {
        nextHref = '#departmentsSection';
        activeBgEl = document.getElementById('departmentsSection') || deptEl;
      } else if (aboutEl && aboutEl.getBoundingClientRect().top <= probeY) {
        nextHref = '#aboutSection';
        activeBgEl = document.getElementById('aboutSection') || aboutEl;
      }

      const detected = activeBgEl ? isLightBgColor(getComputedStyle(activeBgEl).backgroundColor) : null;
      const meta = SECTION_ITEMS.find((s) => s.href === nextHref);
      const nextLight = detected !== null ? detected : Boolean(meta?.lightHint);

      setActiveHref((prev) => (prev === nextHref ? prev : nextHref));
      setIsOnLight((prev) => (prev === nextLight ? prev : nextLight));
      document.body.classList.toggle('is-rail-on-light', nextLight);
      setIsHiddenByModal(Boolean(document.querySelector(OVERLAY_SELECTOR)));

      // Guarantee rail stays visible whenever user has scrolled past the cold-boot hero
      if (
        window.scrollY > 40 &&
        !document.body.classList.contains('is-rail-ready') &&
        !document.body.classList.contains('has-arc-rocket-hero')
      ) {
        document.body.classList.add('is-rail-ready');
      }
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(computeActive);
    };

    computeActive();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: false });

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      mo.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <nav
      className={`tv-persist-rail${isOnLight ? ' is-on-light' : ''}${isHiddenByModal ? ' is-suppressed' : ''}`}
      id="persistentSectionRail"
      aria-label="Page section navigation"
    >
      {SECTION_ITEMS.map((item) => {
        const isActive = activeHref === item.href;
        return (
          <a
            key={item.href}
            href={item.href}
            className={`tv-persist-dot${isActive ? ' is-active' : ''}`}
            aria-label={`Jump to ${item.label}`}
            aria-current={isActive ? 'location' : undefined}
            onClick={() => setActiveHref(item.href)}
          >
            <span className="tv-persist-mark" aria-hidden="true" />
            <span className="tv-persist-tip" aria-hidden="true">{item.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
