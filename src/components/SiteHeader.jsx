import { memo, startTransition, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const LEFT_LINKS = [
  { href: '#introTrack', track: '#introTrack', label: 'Home' },
  { href: '#aboutSection', track: '#aboutTrack', label: 'About' },
  { href: '#departmentsSection', track: '#deptTrack', label: 'Domains' },
];

const RIGHT_LINKS = [
  { href: '#projectsSection', track: '#projectsTrack', label: 'Projects' },
  { href: '#legacySection', track: '#legacyTrack', label: 'Events' },
  { href: '#teamSection', track: '#teamSection', label: 'Team' },
];

const ALL_LINKS = [...LEFT_LINKS, ...RIGHT_LINKS];

const MOBILE_LINKS = [
  { href: '#introTrack', label: 'Home' },
  { href: '#aboutSection', label: 'About' },
  { href: '#departmentsSection', label: 'Domains' },
  { href: '#projectsSection', label: 'Projects' },
];

const DOT_INDICES = [0, 1, 2, 3, 4, 5, 6, 7, 8];

const LOGO_MAIN_PATH = 'M5 3.5 H23.5 Q26.5 3.5 28.4 5.9 L95.3 91.6 Q97.6 94.5 93.9 96.5 Q93.1 96.9 92 96.9 H71.5 Q68.4 96.9 66.5 94.4 L32.2 48.2 Q30 45.2 30 48.9 V93.2 Q30 96.9 26.3 96.9 H6.7 Q3 96.9 3 93.2 V7.2 Q3 3.5 5 3.5 Z';
const LOGO_WING_PATH = 'M67.2 3.5 H93.2 Q96.9 3.5 96.9 7.2 V34.8 Q96.9 38.8 93.5 37.8 Q92.4 37.5 91.5 36.4 L64.8 7.9 Q62.3 5.2 65.5 3.7 Q66.3 3.5 67.2 3.5 Z';

const CUP_MASK_PATH = 'M27.8 41.2 L84.2 41.2 L84.2 43.5 L83.78 43.5 A14 14 0 0 0 74.52 47.00 A28 28 0 0 1 37.48 47.00 A14 14 0 0 0 28.22 43.5 L27.8 43.5 Z';
const CUP_GLOW_PATH = 'M28.22 43.5 A14 14 0 0 1 37.48 47.00 A28 28 0 0 0 74.52 47.00 A14 14 0 0 1 83.78 43.5 Z';
const CUP_RIM_PATH = 'M12 43.5 L28.22 43.5 A14 14 0 0 1 37.48 47.00 A28 28 0 0 0 74.52 47.00 A14 14 0 0 1 83.78 43.5 L100 43.5';

/**
 * Silver liquid-glass inline SVG traced directly from the uploaded geometric N-mark.
 * Uses a unique React ID per instance so hidden mobile copies never shadow desktop gradients.
 */
const SilverGlassNLogo = memo(function SilverGlassNLogo() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gradId = `tvSilverGrad-${uid}`;
  const sheenId = `tvSilverSheen-${uid}`;
  const rimId = `tvSilverRim-${uid}`;

  return (
    <svg
      className="tv-notch-logo-svg"
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="22%" stopColor="#e8edf5" stopOpacity="0.96" />
          <stop offset="50%" stopColor="#9aa5b8" stopOpacity="0.88" />
          <stop offset="76%" stopColor="#f2f6fc" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#778296" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="85%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
          <stop offset="32%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="54%" stopColor="#d4deee" stopOpacity="0.04" />
          <stop offset="78%" stopColor="#ffffff" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.46" />
        </linearGradient>
        <linearGradient id={rimId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
          <stop offset="48%" stopColor="#cfd8e6" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.70" />
        </linearGradient>
      </defs>

      {/* Main N body */}
      <path
        d={LOGO_MAIN_PATH}
        fill={`url(#${gradId})`}
        stroke={`url(#${rimId})`}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d={LOGO_MAIN_PATH}
        fill={`url(#${sheenId})`}
      />

      {/* Top-right detached wing triangle */}
      <path
        d={LOGO_WING_PATH}
        fill={`url(#${gradId})`}
        stroke={`url(#${rimId})`}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d={LOGO_WING_PATH}
        fill={`url(#${sheenId})`}
      />
    </svg>
  );
});

/**
 * Cup-like bottom notch shell (NO upper surface protrusion — flat top rim stays unbroken).
 * Concave tangent fillets (r=14) flow smoothly off the 44px capsule bottom edge (y=43.5)
 * into a rounded cup cradle (R=28, center 56,26, bottom apex y=54) below the N medallion.
 */
const NotchCradleShell = memo(function NotchCradleShell({ isOnLight = false }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const cupFill = `tvCupFill-${uid}`;
  const cupRim = `tvCupRim-${uid}`;
  const cupInnerGlow = `tvCupGlow-${uid}`;

  return (
    <svg
      className="tv-notch-shell"
      viewBox="0 0 112 58"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={cupFill} x1="0%" y1="0%" x2="0%" y2="100%">
          {isOnLight ? (
            <>
              <stop offset="0%" stopColor="#e8ecf2" stopOpacity="0" />
              <stop offset="22%" stopColor="#e2e6ed" stopOpacity="0.88" />
              <stop offset="56%" stopColor="#d8dde6" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#cfd5df" stopOpacity="0.98" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#0f1218" stopOpacity="0" />
              <stop offset="22%" stopColor="#0e1116" stopOpacity="0.92" />
              <stop offset="56%" stopColor="#141820" stopOpacity="0.97" />
              <stop offset="100%" stopColor="#1c212c" stopOpacity="0.98" />
            </>
          )}
        </linearGradient>
        <linearGradient id={cupRim} x1="0%" y1="0%" x2="100%" y2="0%">
          {isOnLight ? (
            <>
              <stop offset="0%" stopColor="#141518" stopOpacity="0" />
              <stop offset="16%" stopColor="#141518" stopOpacity="0.10" />
              <stop offset="32%" stopColor="#141518" stopOpacity="0.16" />
              <stop offset="50%" stopColor="#141518" stopOpacity="0.24" />
              <stop offset="68%" stopColor="#141518" stopOpacity="0.16" />
              <stop offset="84%" stopColor="#141518" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#141518" stopOpacity="0" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="16%" stopColor="#d8e1ef" stopOpacity="0.13" />
              <stop offset="32%" stopColor="#dce5f2" stopOpacity="0.22" />
              <stop offset="50%" stopColor="#eef4ff" stopOpacity="0.40" />
              <stop offset="68%" stopColor="#dce5f2" stopOpacity="0.22" />
              <stop offset="84%" stopColor="#d8e1ef" stopOpacity="0.13" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </>
          )}
        </linearGradient>
        <radialGradient id={cupInnerGlow} cx="50%" cy="68%" r="48%">
          <stop offset="0%" stopColor={isOnLight ? '#ffffff' : '#c8d8f2'} stopOpacity={isOnLight ? '0.45' : '0.14'} />
          <stop offset="60%" stopColor={isOnLight ? '#ffffff' : '#7a8ba8'} stopOpacity={isOnLight ? '0.14' : '0.04'} />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Masks out the straight capsule bottom border directly under the cup so the glass feels continuous */}
      <path
        d={CUP_MASK_PATH}
        fill={`url(#${cupFill})`}
      />

      {/* Subtle glass thickness bounce glow inside the cup belly */}
      <path
        d={CUP_GLOW_PATH}
        fill={`url(#${cupInnerGlow})`}
      />

      {/* Single continuous specular bottom hairline curving off the bar into the cup and back */}
      <path
        d={CUP_RIM_PATH}
        fill="none"
        stroke={`url(#${cupRim})`}
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
});

const DesktopNavLink = memo(function DesktopNavLink({
  href,
  label,
  isActive,
  isLit,
  registerRef,
  onHover,
  onBlur,
  onSelect,
}) {
  const handleRef = useCallback((el) => {
    registerRef(href, el);
  }, [href, registerRef]);
  const handleEnter = useCallback(() => {
    onHover(href);
  }, [href, onHover]);
  const handleClick = useCallback(() => {
    onSelect(href);
  }, [href, onSelect]);

  return (
    <a
      ref={handleRef}
      href={href}
      aria-current={isActive ? 'location' : undefined}
      className={`tv-nav-link${isActive ? ' is-active' : ''}${isLit ? ' is-lit' : ''}`}
      onPointerEnter={handleEnter}
      onFocus={handleEnter}
      onBlur={onBlur}
      onClick={handleClick}
    >
      {label}
    </a>
  );
});

const MobileNavTabLink = memo(function MobileNavTabLink({ href, label, isActive, onSelect }) {
  const handleClick = useCallback(() => {
    onSelect(href);
  }, [href, onSelect]);
  return (
    <a
      href={href}
      aria-current={isActive ? 'location' : undefined}
      className={`tv-tab-btn${isActive ? ' is-active' : ''}`}
      onClick={handleClick}
    >
      {label}
    </a>
  );
});

function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('#introTrack');
  const [hoveredHref, setHoveredHref] = useState(null);
  const [isOnLight, setIsOnLight] = useState(false);

  const headerRef = useRef(null);
  const capsuleRef = useRef(null);
  const sliderRef = useRef(null);
  const linkRefs = useRef({});
  const sliderReadyRef = useRef(false);
  const lastSliderRectRef = useRef({ left: -1, width: -1 });

  const mobileBarRef = useRef(null);
  const clickLockUntilRef = useRef(0);
  const scrollRafRef = useRef(0);
  const activeHrefRef = useRef('#introTrack');

  const litHref = hoveredHref || activeHref;

  const positionSlider = useCallback((instant = false) => {
    const cap = capsuleRef.current;
    const slider = sliderRef.current;
    const el = linkRefs.current[litHref];
    if (!cap || !slider || !el) return;

    let left = 0;
    let node = el;
    while (node && node !== cap) {
      left += node.offsetLeft;
      node = node.offsetParent;
    }
    const width = el.offsetWidth;
    if (!width || node !== cap) return;

    const prev = lastSliderRectRef.current;
    if (!instant && sliderReadyRef.current && Math.abs(prev.left - left) < 0.05 && Math.abs(prev.width - width) < 0.05) {
      return;
    }
    prev.left = left;
    prev.width = width;

    if (instant || !sliderReadyRef.current) {
      slider.style.transition = 'none';
      slider.style.transform = `translate3d(${left.toFixed(1)}px, -50%, 0)`;
      slider.style.width = `${width.toFixed(1)}px`;
      slider.style.opacity = '1';
      void slider.offsetWidth;
      slider.style.transition = '';
      sliderReadyRef.current = true;
    } else {
      slider.style.transform = `translate3d(${left.toFixed(1)}px, -50%, 0)`;
      slider.style.width = `${width.toFixed(1)}px`;
      slider.style.opacity = '1';
    }
  }, [litHref]);

  const positionSliderRef = useRef(() => {});
  positionSliderRef.current = positionSlider;

  useIsomorphicLayoutEffect(() => {
    positionSlider(false);
  }, [positionSlider]);

  // Run ResizeObserver / resize / initial snap ONCE on mount so hover never triggers transition:'none'
  useEffect(() => {
    const snap = () => positionSliderRef.current(true);
    window.addEventListener('resize', snap, { passive: true });
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && capsuleRef.current) {
      let lastW = capsuleRef.current.offsetWidth;
      ro = new ResizeObserver(() => {
        const w = capsuleRef.current?.offsetWidth || 0;
        if (w && w !== lastW) {
          lastW = w;
          snap();
        }
      });
      ro.observe(capsuleRef.current);
    }
    const raf = requestAnimationFrame(snap);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', snap);
      ro?.disconnect();
    };
  }, []);

  // Track active section continuously on scroll with cached DOM refs & single-pass rect reads
  useEffect(() => {
    let cachedTargets = [];
    let footerEl = null;
    let teamEl = null;
    let legEl = null;
    let projEl = null;
    let deptEl = null;
    let aboutTrackEl = null;
    let aboutSecEl = null;
    let lastLight = false;
    let cachedVH = Math.max(1, window.innerHeight);

    const refreshRefs = () => {
      cachedVH = Math.max(1, window.innerHeight);
      cachedTargets = ALL_LINKS.map((item) => ({
        href: item.href,
        el: document.querySelector(item.track) || document.querySelector(item.href),
      })).filter((entry) => entry.el);
      footerEl = document.getElementById('siteFooter');
      teamEl = document.getElementById('teamSection');
      legEl = document.getElementById('legacyTrack') || document.getElementById('legacySection');
      projEl = document.getElementById('projectsTrack') || document.getElementById('projectsSection');
      deptEl = document.getElementById('deptTrack') || document.getElementById('departmentsSection');
      aboutTrackEl = document.getElementById('aboutTrack') || document.getElementById('aboutSection');
      aboutSecEl = document.getElementById('aboutSection');
    };

    const ensureRefs = () => {
      if (
        cachedTargets.length !== ALL_LINKS.length ||
        cachedTargets.some((entry) => !entry.el || !entry.el.isConnected) ||
        (footerEl && !footerEl.isConnected) ||
        (teamEl && !teamEl.isConnected) ||
        (legEl && !legEl.isConnected) ||
        (projEl && !projEl.isConnected) ||
        (deptEl && !deptEl.isConnected) ||
        (aboutTrackEl && !aboutTrackEl.isConnected) ||
        (aboutSecEl && !aboutSecEl.isConnected) ||
        !footerEl ||
        !aboutSecEl
      ) {
        refreshRefs();
      }
    };

    const rectTopMap = new Map();
    const getTopOnce = (el) => {
      if (!el) return Infinity;
      let top = rectTopMap.get(el);
      if (top === undefined) {
        top = el.getBoundingClientRect().top;
        rectTopMap.set(el, top);
      }
      return top;
    };

    const updateFromScroll = () => {
      scrollRafRef.current = 0;
      if (performance.now() < clickLockUntilRef.current) return;

      ensureRefs();
      if (!cachedTargets.length) return;

      rectTopMap.clear();
      const scrollBottom = window.scrollY + cachedVH;
      const docHeight = document.documentElement.scrollHeight;
      let chosen = cachedTargets[0].href;
      if (docHeight - scrollBottom <= 48) {
        chosen = '#teamSection';
      } else {
        const probeY = cachedVH * 0.36;
        for (let i = 0; i < cachedTargets.length; i += 1) {
          const entry = cachedTargets[i];
          if (getTopOnce(entry.el) <= probeY) {
            chosen = entry.href;
          }
        }
      }

      // Detect whether the section directly behind the top header bar is light/silver or dark
      const hdrProbeY = 48;
      let nextLight = false;
      if (footerEl && getTopOnce(footerEl) <= hdrProbeY) {
        nextLight = false;
      } else if (teamEl && getTopOnce(teamEl) <= hdrProbeY) {
        nextLight = false;
      } else if (legEl && getTopOnce(legEl) <= hdrProbeY) {
        nextLight = false;
      } else if (projEl && getTopOnce(projEl) <= hdrProbeY) {
        nextLight = true;
      } else if (deptEl && getTopOnce(deptEl) <= hdrProbeY) {
        nextLight = false;
      } else if (aboutTrackEl && getTopOnce(aboutTrackEl) <= hdrProbeY) {
        const bayT = aboutSecEl ? parseFloat(aboutSecEl.style.getPropertyValue('--about-bay-t') || '0') : 0;
        nextLight = !(Number.isFinite(bayT) && bayT > 0.45);
      } else {
        nextLight = false;
      }

      if (chosen !== activeHrefRef.current || nextLight !== lastLight) {
        activeHrefRef.current = chosen;
        lastLight = nextLight;
        startTransition(() => {
          setActiveHref((prev) => (prev === chosen ? prev : chosen));
          setIsOnLight((prev) => (prev === nextLight ? prev : nextLight));
        });
      }
    };

    const onScroll = () => {
      if (!scrollRafRef.current) {
        scrollRafRef.current = requestAnimationFrame(updateFromScroll);
      }
    };
    const onResize = () => {
      cachedVH = Math.max(1, window.innerHeight);
      refreshRefs();
      onScroll();
    };

    refreshRefs();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    updateFromScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const registerLinkRef = useCallback((href, el) => {
    linkRefs.current[href] = el;
  }, []);

  const handleNavClick = useCallback((href) => {
    clickLockUntilRef.current = performance.now() + 900;
    activeHrefRef.current = href;
    setActiveHref(href);
    setHoveredHref(null);
  }, []);

  const handleNavClickAndClose = useCallback((href) => {
    clickLockUntilRef.current = performance.now() + 900;
    activeHrefRef.current = href;
    setActiveHref(href);
    setHoveredHref(null);
    setMobileOpen(false);
  }, []);

  const handleHomeClick = useCallback(() => handleNavClick('#introTrack'), [handleNavClick]);
  const handleJoinClick = useCallback(() => handleNavClickAndClose('#departmentsSection'), [handleNavClickAndClose]);
  const handleClearHover = useCallback(() => setHoveredHref(null), []);
  const handleToggleMobile = useCallback(() => setMobileOpen((prev) => !prev), []);
  const handleCloseMobile = useCallback(() => setMobileOpen(false), []);
  const handleDrawerBackdropClick = useCallback((e) => {
    if (e.target === e.currentTarget) setMobileOpen(false);
  }, []);

  const renderLink = (item) => (
    <DesktopNavLink
      key={item.href}
      href={item.href}
      label={item.label}
      isActive={activeHref === item.href}
      isLit={litHref === item.href}
      registerRef={registerLinkRef}
      onHover={setHoveredHref}
      onBlur={handleClearHover}
      onSelect={handleNavClick}
    />
  );

  return (
    <>
      <header
        className={`site-header${isOnLight ? ' is-on-light' : ''}`}
        id="siteHeader"
        ref={headerRef}
        aria-label="Primary navigation"
      >
        <div className="tv-nav-inner">
          <a
            href="#introTrack"
            className="tv-nav-minimal-brand"
            aria-label="Technovation home"
            onClick={handleHomeClick}
          >
            Technovation
          </a>

          <a
            href="#introTrack"
            className="tv-mobile-brand"
            aria-label="Technovation home"
            onClick={handleHomeClick}
          >
            <span className="tv-mobile-logo-wrap">
              <SilverGlassNLogo />
            </span>
            <span className="tv-mobile-brand-name">Technovation</span>
          </a>

          {/* Compact Glass Pill with Sculpted Center Silver-Glass Logo Notch & Sliding White Pill */}
          <div className="tv-nav-capsule-wrap">
            <nav
              className="tv-nav-capsule"
              ref={capsuleRef}
              aria-label="Sections"
              onPointerLeave={handleClearHover}
            >
              {/* Clipped frosted glass bar body + sliding white highlight */}
              <div className="tv-pill-bar-clip" aria-hidden="true">
                <span className="tv-pill-slider" ref={sliderRef} />
              </div>

              <div className="tv-pill-side tv-pill-side--left">
                {LEFT_LINKS.map(renderLink)}
              </div>

              {/* Sculpted Center Glass Notch cradling the silver-glass N medallion */}
              <div className="tv-pill-notch">
                <NotchCradleShell isOnLight={isOnLight} />
                <a
                  href="#introTrack"
                  className="tv-pill-logo"
                  aria-label="Technovation home"
                  onClick={handleHomeClick}
                >
                  <span className="tv-pill-logo-sheen" aria-hidden="true" />
                  <SilverGlassNLogo />
                </a>
              </div>

              <div className="tv-pill-side tv-pill-side--right">
                {RIGHT_LINKS.map(renderLink)}
              </div>
            </nav>
          </div>

          <div className="tv-nav-right">
            <button
              type="button"
              className={`tv-dots-trigger${mobileOpen ? ' is-open' : ''}`}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              onClick={handleToggleMobile}
            >
              {DOT_INDICES.map((i) => (
                <span key={i} aria-hidden="true" />
              ))}
            </button>
            <button
              type="button"
              className={`tv-hamburger${mobileOpen ? ' is-open' : ''}`}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              onClick={handleToggleMobile}
            >
              <span className="tv-ham-bar tv-ham-bar--top" />
              <span className="tv-ham-bar tv-ham-bar--bot" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile More Sheet Drawer */}
      <div
        className={`tv-mobile-drawer${mobileOpen ? ' is-open' : ''}`}
        aria-hidden={!mobileOpen}
        onClick={handleDrawerBackdropClick}
      >
        <div className="tv-mobile-sheet" role="dialog" aria-modal="true" aria-label="More navigation">
          <div className="tv-mobile-sheet-head">
            <span className="tv-mobile-sheet-title">Explore Technovation</span>
            <button
              type="button"
              className="tv-mobile-sheet-close"
              aria-label="Close navigation menu"
              onClick={handleCloseMobile}
            >
              ×
            </button>
          </div>
          <nav className="tv-mobile-nav" aria-label="Mobile sections">
            {ALL_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="tv-mobile-link"
                onClick={() => handleNavClickAndClose(item.href)}
              >
                {item.label}
              </a>
            ))}
            <div className="tv-cta-rim tv-mobile-cta">
              <a
                href="#departmentsSection"
                className="tv-btn-reactor"
                onClick={handleJoinClick}
              >
                Join Us
              </a>
            </div>
          </nav>
        </div>
      </div>

      {/* Simple Mobile Dark Glassmorphism Bottom Pill */}
      <nav
        className="tv-mobile-tabbar"
        id="mobileTabBar"
        ref={mobileBarRef}
        aria-label="Quick section tabs"
      >
        <div className="tv-mobile-pill-links">
          {MOBILE_LINKS.map((item) => (
            <MobileNavTabLink
              key={item.href}
              href={item.href}
              label={item.label}
              isActive={!mobileOpen && activeHref === item.href}
              onSelect={handleNavClickAndClose}
            />
          ))}
        </div>
        <button
          type="button"
          className={`tv-mobile-pill-cta${mobileOpen ? ' is-open' : ''}`}
          aria-expanded={mobileOpen}
          aria-label="More sections"
          onClick={handleToggleMobile}
        >
          More
        </button>
      </nav>
    </>
  );
}

export default memo(SiteHeader);
