import { memo, startTransition, useCallback, useEffect, useRef, useState } from 'react';

const SECTION_ITEMS = [
  { href: '#introTrack', id: 'introTrack', label: 'Hero', lightHint: false },
  { href: '#aboutSection', id: 'aboutSection', label: 'About', lightHint: true },
  { href: '#departmentsSection', id: 'departmentsSection', label: 'Domains', lightHint: false },
  { href: '#projectsSection', id: 'projectsSection', label: 'Projects', lightHint: true },
  { href: '#legacySection', id: 'legacySection', label: 'Events', lightHint: false },
  { href: '#teamSection', id: 'teamSection', label: 'Team', lightHint: false },
  { href: '#siteFooter', id: 'siteFooter', label: 'Contact', lightHint: false },
];

const SECTION_LIGHT_HINTS = {
  '#introTrack': false,
  '#aboutSection': true,
  '#departmentsSection': false,
  '#projectsSection': true,
  '#legacySection': false,
  '#teamSection': false,
  '#siteFooter': false,
};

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

const OVERLAY_WATCH_SELECTOR = [
  '#deptPage',
  '#projectFolderModal',
  '#teamCandidatePage',
  '#eventTicketModal',
  '.tv-mobile-drawer',
].join(', ');

function matchesOrContainsOverlay(nodes) {
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    if (node && node.nodeType === 1) {
      if (node.matches(OVERLAY_WATCH_SELECTOR) || node.querySelector(OVERLAY_WATCH_SELECTOR)) {
        return true;
      }
    }
  }
  return false;
}

const RailDot = memo(function RailDot({ href, label, isActive, onSelect }) {
  const handleClick = useCallback(() => {
    onSelect(href);
  }, [href, onSelect]);

  return (
    <a
      href={href}
      className={`tv-persist-dot${isActive ? ' is-active' : ''}`}
      aria-label={`Jump to ${label}`}
      aria-current={isActive ? 'location' : undefined}
      onClick={handleClick}
    >
      <span className="tv-persist-mark" aria-hidden="true" />
      <span className="tv-persist-tip" aria-hidden="true">{label}</span>
    </a>
  );
});

/**
 * Persistent left-side vertical dot rail displayed across EVERY section of the site.
 * Computes the active section directly from live bounding boxes so overlapping
 * `-100vh` sticky scroll tracks always highlight the exact section on screen.
 */
function PersistentSectionRail() {
  const [activeHref, setActiveHref] = useState('#introTrack');
  const [isOnLight, setIsOnLight] = useState(false);
  const [isHiddenByModal, setIsHiddenByModal] = useState(false);

  const activeHrefRef = useRef('#introTrack');

  const handleSelect = useCallback((href) => {
    activeHrefRef.current = href;
    setActiveHref(href);
  }, []);

  useEffect(() => {
    let rafId = 0;
    let cachedVH = Math.max(1, window.innerHeight);

    let footerEl = null;
    let teamEl = null;
    let legEl = null;
    let legSecEl = null;
    let projEl = null;
    let projSecEl = null;
    let deptEl = null;
    let deptSecEl = null;
    let aboutEl = null;
    let aboutSecEl = null;
    let heroEl = null;

    let bgCache = new WeakMap();
    let lastLight = false;
    let lastHidden = false;

    const refreshRefs = () => {
      cachedVH = Math.max(1, window.innerHeight);
      footerEl = document.getElementById('siteFooter');
      teamEl = document.getElementById('teamSection');
      legSecEl = document.getElementById('legacySection');
      legEl = document.getElementById('legacyTrack') || legSecEl;
      projSecEl = document.getElementById('projectsSection');
      projEl = document.getElementById('projectsTrack') || projSecEl;
      deptSecEl = document.getElementById('departmentsSection');
      deptEl = document.getElementById('deptTrack') || deptSecEl;
      aboutSecEl = document.getElementById('aboutSection');
      aboutEl = document.getElementById('aboutDeptCombo') || document.getElementById('aboutTrack') || aboutSecEl;
      heroEl = document.getElementById('arcRocketHero') || document.getElementById('metallicReactorHero');
    };

    const ensureRefs = () => {
      if (
        !footerEl || !footerEl.isConnected ||
        !teamEl || !teamEl.isConnected ||
        !legEl || !legEl.isConnected ||
        !projEl || !projEl.isConnected ||
        !deptEl || !deptEl.isConnected ||
        !aboutEl || !aboutEl.isConnected ||
        (heroEl && !heroEl.isConnected)
      ) {
        refreshRefs();
      }
    };

    const getCachedBgLight = (el) => {
      if (!el) return null;
      const cls = el.className;
      const inlineBgColor = el.style.backgroundColor;
      const inlineBg = el.style.background;
      const hit = bgCache.get(el);
      if (hit && hit.cls === cls && hit.inlineBgColor === inlineBgColor && hit.inlineBg === inlineBg) {
        return hit.light;
      }
      const light = isLightBgColor(getComputedStyle(el).backgroundColor);
      bgCache.set(el, { cls, inlineBgColor, inlineBg, light });
      return light;
    };

    const computeActive = () => {
      rafId = 0;
      ensureRefs();
      const vh = cachedVH;
      const probeY = vh * 0.42;

      let nextHref = '#introTrack';
      let activeBgEl = heroEl;

      if (footerEl && footerEl.getBoundingClientRect().top <= probeY + vh * 0.25) {
        nextHref = '#siteFooter';
        activeBgEl = footerEl;
      } else if (teamEl && teamEl.getBoundingClientRect().top <= probeY) {
        nextHref = '#teamSection';
        activeBgEl = teamEl;
      } else if (legEl && legEl.getBoundingClientRect().top <= probeY) {
        nextHref = '#legacySection';
        activeBgEl = legSecEl || legEl;
      } else if (projEl && projEl.getBoundingClientRect().top <= probeY) {
        nextHref = '#projectsSection';
        activeBgEl = projSecEl || projEl;
      } else if (deptEl && deptEl.getBoundingClientRect().top <= probeY) {
        nextHref = '#departmentsSection';
        activeBgEl = deptSecEl || deptEl;
      } else if (aboutEl && aboutEl.getBoundingClientRect().top <= probeY) {
        nextHref = '#aboutSection';
        activeBgEl = aboutSecEl || aboutEl;
      }

      const detected = getCachedBgLight(activeBgEl);
      const nextLight = detected !== null ? detected : Boolean(SECTION_LIGHT_HINTS[nextHref]);
      const nextHidden = Boolean(document.querySelector(OVERLAY_SELECTOR));

      if (nextLight !== lastLight) {
        document.body.classList.toggle('is-rail-on-light', nextLight);
      }

      if (nextHref !== activeHrefRef.current || nextLight !== lastLight || nextHidden !== lastHidden) {
        activeHrefRef.current = nextHref;
        lastLight = nextLight;
        lastHidden = nextHidden;
        startTransition(() => {
          setActiveHref((prev) => (prev === nextHref ? prev : nextHref));
          setIsOnLight((prev) => (prev === nextLight ? prev : nextLight));
          setIsHiddenByModal((prev) => (prev === nextHidden ? prev : nextHidden));
        });
      }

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

    const onResize = () => {
      cachedVH = Math.max(1, window.innerHeight);
      bgCache = new WeakMap();
      refreshRefs();
      schedule();
    };

    refreshRefs();
    computeActive();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    const mo = new MutationObserver((mutations) => {
      for (let i = 0; i < mutations.length; i += 1) {
        const m = mutations[i];
        if (matchesOrContainsOverlay(m.addedNodes) || matchesOrContainsOverlay(m.removedNodes)) {
          schedule();
          break;
        }
      }
    });
    mo.observe(document.body, { childList: true, subtree: false });

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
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
      {SECTION_ITEMS.map((item) => (
        <RailDot
          key={item.href}
          href={item.href}
          label={item.label}
          isActive={activeHref === item.href}
          onSelect={handleSelect}
        />
      ))}
    </nav>
  );
}

export default memo(PersistentSectionRail);
