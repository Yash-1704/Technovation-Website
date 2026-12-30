import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

// Ordered strictly to match the vertical section order in App.jsx
const NAV_ITEMS = [
  { href: '#introTrack', track: '#introTrack', label: 'Home', kind: 'home' },
  { href: '#aboutSection', track: '#aboutTrack', label: 'About', kind: 'about' },
  { href: '#departmentsSection', track: '#deptTrack', label: 'Domains', kind: 'domains' },
  { href: '#projectsSection', track: '#projectsTrack', label: 'Projects', kind: 'projects' },
  { href: '#legacySection', track: '#legacyTrack', label: 'Events', kind: 'events' },
  { href: '#teamSection', track: '#teamSection', label: 'Team', kind: 'team' },
  { href: '#siteFooter', track: '#siteFooter', label: 'Contact', kind: 'contact' },
];

const TAB_ITEMS = [
  { href: '#introTrack', track: '#introTrack', label: 'Home', kind: 'home' },
  { href: '#aboutSection', track: '#aboutTrack', label: 'About', kind: 'about' },
  { href: '#departmentsSection', track: '#deptTrack', label: 'Domains', kind: 'domains' },
  { href: '#projectsSection', track: '#projectsTrack', label: 'Projects', kind: 'projects' },
];

function NavIcon({ kind, className = 'tv-spot-icon' }) {
  const strokeProps = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.95',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };

  switch (kind) {
    case 'home':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <path
            className="tv-icon-fill"
            d="M4.5 10.6 11.2 4.95a1.25 1.25 0 0 1 1.6 0l6.7 5.65v7.4a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 18v-7.4Z"
            fill="currentColor"
          />
          <path {...strokeProps} d="M3.25 10.9 11.15 4.2a1.3 1.3 0 0 1 1.7 0l7.9 6.7" />
          <path {...strokeProps} d="M5.25 9.75V18a2.25 2.25 0 0 0 2.25 2.25h9A2.25 2.25 0 0 0 18.75 18V9.75" />
          <path {...strokeProps} d="M9.75 20.25v-4.35a2.25 2.25 0 0 1 4.5 0v4.35" />
        </svg>
      );
    case 'about':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <circle className="tv-icon-fill" cx="12" cy="12" r="8.75" fill="currentColor" />
          <circle {...strokeProps} cx="12" cy="12" r="8.75" />
          <path {...strokeProps} d="M12 11.35v4.55" />
          <circle cx="12" cy="7.9" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'domains':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <rect className="tv-icon-fill" x="3.5" y="3.5" width="7" height="7" rx="2.1" fill="currentColor" />
          <rect className="tv-icon-fill" x="13.5" y="13.5" width="7" height="7" rx="2.1" fill="currentColor" />
          <rect {...strokeProps} x="3.5" y="3.5" width="7" height="7" rx="2.1" />
          <rect {...strokeProps} x="13.5" y="3.5" width="7" height="7" rx="2.1" />
          <rect {...strokeProps} x="3.5" y="13.5" width="7" height="7" rx="2.1" />
          <rect {...strokeProps} x="13.5" y="13.5" width="7" height="7" rx="2.1" />
        </svg>
      );
    case 'projects':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <path
            className="tv-icon-fill"
            d="M12 2.9 20.1 7.45v9.1L12 21.1l-8.1-4.55v-9.1L12 2.9Z"
            fill="currentColor"
          />
          <path {...strokeProps} d="M12 2.9 20.1 7.45v9.1L12 21.1l-8.1-4.55v-9.1L12 2.9Z" />
          <path {...strokeProps} d="m3.9 7.45 8.1 4.55 8.1-4.55M12 12v9.1" />
        </svg>
      );
    case 'events':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <path
            className="tv-icon-fill"
            d="M4.2 9.65h15.6v8.1a2.6 2.6 0 0 1-2.6 2.6H6.8a2.6 2.6 0 0 1-2.6-2.6v-8.1Z"
            fill="currentColor"
          />
          <rect {...strokeProps} x="3.75" y="5.15" width="16.5" height="15.2" rx="2.6" />
          <path {...strokeProps} d="M8.1 3.1v3.25M15.9 3.1v3.25M3.75 9.65h16.5" />
          <path {...strokeProps} d="M8.25 14h2.5M13.75 14h2M8.25 17h4.5" />
        </svg>
      );
    case 'team':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <circle className="tv-icon-fill" cx="9.25" cy="8.15" r="3.45" fill="currentColor" />
          <path
            className="tv-icon-fill"
            d="M3.15 19.35c0-3.1 2.74-5.15 6.1-5.15s6.1 2.05 6.1 5.15H3.15Z"
            fill="currentColor"
          />
          <circle {...strokeProps} cx="9.25" cy="8.15" r="3.45" />
          <path {...strokeProps} d="M3.15 19.35c0-3.1 2.74-5.15 6.1-5.15s6.1 2.05 6.1 5.15" />
          <path {...strokeProps} d="M16.15 5.65a3.05 3.05 0 0 1 0 5.5" />
          <path {...strokeProps} d="M17.4 14.4c2.05.55 3.55 2.2 3.55 4.55" />
        </svg>
      );
    case 'contact':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <rect className="tv-icon-fill" x="3.25" y="5.5" width="17.5" height="13" rx="2.6" fill="currentColor" />
          <rect {...strokeProps} x="3.25" y="5.5" width="17.5" height="13" rx="2.6" />
          <path {...strokeProps} d="m4.35 7.35 6.72 5.04a1.55 1.55 0 0 0 1.86 0l6.72-5.04" />
        </svg>
      );
    default:
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="5.75" cy="12" r="1.75" fill="currentColor" />
          <circle cx="12" cy="12" r="1.75" fill="currentColor" />
          <circle cx="18.25" cy="12" r="1.75" fill="currentColor" />
        </svg>
      );
  }
}

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('#introTrack');
  const [hoveredHref, setHoveredHref] = useState(null);

  const headerRef = useRef(null);
  const capsuleRef = useRef(null);
  const desktopItemRefs = useRef({});
  const beamTrackRef = useRef(null);
  const lampTrackRef = useRef(null);
  const desktopAnimRef = useRef({ left: 0, width: 0, ready: false });

  const mobileBarRef = useRef(null);
  const mobileItemRefs = useRef({});
  const mobileBeamTrackRef = useRef(null);
  const mobileLampTrackRef = useRef(null);
  const mobileAnimRef = useRef({ left: 0, width: 0, ready: false });

  const clickLockUntilRef = useRef(0);
  const trackRafRef = useRef(0);
  const scrollRafRef = useRef(0);
  const lastPointerRef = useRef({ x: -1, y: -1 });

  const desktopLightHref = hoveredHref || activeHref;
  const mobileActiveKey = mobileOpen ? '__more__' : activeHref;
  const activeTabMatchesMobile = TAB_ITEMS.some((item) => item.href === mobileActiveKey);

  // Compute exact layout offset inside container (transform-invariant)
  const measureBox = useCallback((container, el) => {
    if (!container || !el) return null;
    let left = 0;
    let node = el;
    while (node && node !== container) {
      left += node.offsetLeft;
      node = node.offsetParent;
    }
    const width = el.offsetWidth;
    if (!width || node !== container) return null;
    return { left, width };
  }, []);

  const writeTrackBox = useCallback((beamEl, lampEl, left, width) => {
    if (!beamEl || !lampEl) return;
    const transform = `translate3d(${left.toFixed(2)}px, 0, 0)`;
    const widthStr = `${width.toFixed(2)}px`;
    beamEl.style.transform = transform;
    beamEl.style.width = widthStr;
    beamEl.style.opacity = '1';
    lampEl.style.transform = transform;
    lampEl.style.width = widthStr;
    lampEl.style.opacity = '1';
  }, []);

  // Critically-damped rAF follower keeps the lamp & beam 100% locked as buttons slide & expand
  const syncSpotlights = useCallback(
    (animate = false) => {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const shouldAnimate = animate && !reduced;

      const stepOne = (container, el, beamEl, lampEl, state, alpha) => {
        const target = measureBox(container, el);
        if (!target || !beamEl || !lampEl) return true;
        if (!state.ready || !shouldAnimate) {
          state.left = target.left;
          state.width = target.width;
          state.ready = true;
          writeTrackBox(beamEl, lampEl, state.left, state.width);
          return true;
        }
        state.left += (target.left - state.left) * alpha;
        state.width += (target.width - state.width) * alpha;
        const settled =
          Math.abs(target.left - state.left) < 0.12 &&
          Math.abs(target.width - state.width) < 0.12;
        if (settled) {
          state.left = target.left;
          state.width = target.width;
        }
        writeTrackBox(beamEl, lampEl, state.left, state.width);
        return settled;
      };

      if (trackRafRef.current) {
        cancelAnimationFrame(trackRafRef.current);
        trackRafRef.current = 0;
      }

      if (!shouldAnimate) {
        stepOne(
          capsuleRef.current,
          desktopItemRefs.current[desktopLightHref],
          beamTrackRef.current,
          lampTrackRef.current,
          desktopAnimRef.current,
          1
        );
        const mobileTarget =
          mobileItemRefs.current[mobileActiveKey] || mobileItemRefs.current.__more__;
        stepOne(
          mobileBarRef.current,
          mobileTarget,
          mobileBeamTrackRef.current,
          mobileLampTrackRef.current,
          mobileAnimRef.current,
          1
        );
        return;
      }

      let lastTs = performance.now();
      const startTs = lastTs;
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) * 0.001));
        lastTs = now;
        // Critically-damped velvety glide synced to 0.40s CSS expand (zero bounce/overshoot)
        const alpha = 1 - Math.exp(-dt * 12);

        const dDone = stepOne(
          capsuleRef.current,
          desktopItemRefs.current[desktopLightHref],
          beamTrackRef.current,
          lampTrackRef.current,
          desktopAnimRef.current,
          alpha
        );
        const mobileTarget =
          mobileItemRefs.current[mobileActiveKey] || mobileItemRefs.current.__more__;
        const mDone = stepOne(
          mobileBarRef.current,
          mobileTarget,
          mobileBeamTrackRef.current,
          mobileLampTrackRef.current,
          mobileAnimRef.current,
          alpha
        );

        if (!dDone || !mDone || now - startTs < 640) {
          trackRafRef.current = requestAnimationFrame(tick);
        } else {
          trackRafRef.current = 0;
        }
      };
      trackRafRef.current = requestAnimationFrame(tick);
    },
    [measureBox, writeTrackBox, desktopLightHref, mobileActiveKey]
  );

  useLayoutEffect(() => {
    syncSpotlights(true);
  }, [syncSpotlights]);

  useEffect(() => {
    const onResize = () => syncSpotlights(false);
    window.addEventListener('resize', onResize, { passive: true });
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => syncSpotlights(false)) : null;
    if (ro && capsuleRef.current) ro.observe(capsuleRef.current);
    if (ro && mobileBarRef.current) ro.observe(mobileBarRef.current);
    return () => {
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      if (trackRafRef.current) cancelAnimationFrame(trackRafRef.current);
    };
  }, [syncSpotlights]);

  // Continuous scroll-linked active section tracking using outer sticky track bounds
  useEffect(() => {
    const resolveTargets = () =>
      NAV_ITEMS.map((item) => ({
        href: item.href,
        el: document.querySelector(item.track) || document.querySelector(item.href),
      })).filter((entry) => entry.el);

    const parseColorLuminance = (str) => {
      if (!str) return null;
      const matches = [...str.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)];
      if (!matches.length) return null;
      let weighted = 0;
      let totalA = 0;
      for (const m of matches) {
        const a = m[4] === undefined ? 1 : Number(m[4]);
        if (a < 0.55) continue;
        weighted += (0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3])) * a;
        totalA += a;
      }
      return totalA > 0 ? weighted / totalA : null;
    };

    const sampleBackdropLuminance = (chosenHref) => {
      // Check the active section element directly so pointer-events:none sections (e.g. #aboutSection) are never skipped
      let nextOnLight = false;
      const chosenSec = chosenHref ? document.querySelector(chosenHref) : null;
      if (chosenSec && chosenHref !== '#siteFooter') {
        const st = getComputedStyle(chosenSec);
        const bgLum = parseColorLuminance(st.backgroundColor);
        if (bgLum !== null) {
          nextOnLight = bgLum > 148;
        } else {
          const imgLum = parseColorLuminance(st.backgroundImage);
          if (imgLum !== null) nextOnLight = imgLum > 148;
        }
      } else {
        const cap = capsuleRef.current || mobileBarRef.current;
        if (cap && typeof document.elementsFromPoint === 'function') {
          const rect = cap.getBoundingClientRect();
          const sx = rect.width ? rect.left + rect.width / 2 : window.innerWidth / 2;
          const sy = rect.height ? rect.top + rect.height / 2 : 36;
          const stack = document.elementsFromPoint(sx, sy);
          for (const node of stack) {
            if (node.closest('#siteHeader') || node.closest('#mobileTabBar')) continue;
            const st = getComputedStyle(node);
            if (Number(st.opacity) < 0.4 || st.visibility === 'hidden') continue;
            const bgLum = parseColorLuminance(st.backgroundColor);
            if (bgLum !== null) {
              nextOnLight = bgLum > 148;
              break;
            }
            const imgLum = parseColorLuminance(st.backgroundImage);
            if (imgLum !== null) {
              nextOnLight = imgLum > 148;
              break;
            }
          }
        }
      }
      // Toggle imperatively so React never overwrites is-visible / is-below-hero / is-hidden
      headerRef.current?.classList.toggle('is-on-light', nextOnLight);
      mobileBarRef.current?.classList.toggle('is-on-light', nextOnLight);
    };

    const updateFromScroll = () => {
      scrollRafRef.current = 0;
      const targets = resolveTargets();
      if (!targets.length) return;

      const scrollBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      let chosen = targets[0].href;
      if (docHeight - scrollBottom <= 48) {
        chosen = '#siteFooter';
      } else {
        const probeY = window.innerHeight * 0.36;
        for (const entry of targets) {
          const rect = entry.el.getBoundingClientRect();
          if (rect.top <= probeY) {
            chosen = entry.href;
          }
        }
      }
      sampleBackdropLuminance(chosen);
      if (performance.now() < clickLockUntilRef.current) return;
      setActiveHref((prev) => (prev === chosen ? prev : chosen));
    };

    const onScroll = () => {
      if (!scrollRafRef.current) {
        scrollRafRef.current = requestAnimationFrame(updateFromScroll);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateFromScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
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

  const handleNavClick = useCallback((href) => {
    clickLockUntilRef.current = performance.now() + 900;
    setActiveHref(href);
    setHoveredHref(null);
  }, []);

  // Track pointer movement across the glass bar: drives live caustic refraction AND flicker-free hover spotlight
  const handleGlassMove = useCallback((e) => {
    const cap = e.currentTarget;
    const rect = cap.getBoundingClientRect();
    if (!rect.width) return;
    const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    cap.style.setProperty('--glass-mx', `${pct.toFixed(1)}%`);

    // Ignore synthetic/layout-shift events where the cursor didn't physically move
    const prev = lastPointerRef.current;
    if (Math.abs(e.clientX - prev.x) < 1.5 && Math.abs(e.clientY - prev.y) < 1.5) return;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    // Pick the nearest nav icon by horizontal center so padding/edge transitions feel seamless
    let closestHref = null;
    let closestDist = Infinity;
    for (const item of NAV_ITEMS) {
      const el = desktopItemRefs.current[item.href];
      if (!el) continue;
      const er = el.getBoundingClientRect();
      if (e.clientX >= er.left && e.clientX <= er.right) {
        closestHref = item.href;
        closestDist = 0;
        break;
      }
      const dist = Math.abs(e.clientX - (er.left + er.width / 2));
      if (dist < closestDist) {
        closestDist = dist;
        closestHref = item.href;
      }
    }
    if (closestHref) {
      setHoveredHref((curr) => (curr === closestHref ? curr : closestHref));
    }
  }, []);

  const handleGlassLeave = useCallback(() => {
    lastPointerRef.current = { x: -1, y: -1 };
    setHoveredHref(null);
    if (capsuleRef.current) {
      capsuleRef.current.style.removeProperty('--glass-mx');
    }
  }, []);

  return (
    <>
      <header
        className="site-header"
        id="siteHeader"
        ref={headerRef}
        aria-label="Primary navigation"
      >
        <div className="tv-nav-inner">
          {/* Minimal editorial desktop wordmark */}
          <a
            href="#introTrack"
            className="tv-nav-minimal-brand"
            aria-label="Technovation home"
            onClick={() => handleNavClick('#introTrack')}
          >
            Technovation
          </a>

          {/* Mobile-only compact brand mark (hidden on desktop > 768px) */}
          <a
            href="#introTrack"
            className="tv-mobile-brand"
            aria-label="Technovation home"
            onClick={() => handleNavClick('#introTrack')}
          >
            <img
              src="/assets/technovation-crest.png"
              alt=""
              width="28"
              height="28"
              className="tv-mobile-brand-logo"
              decoding="async"
            />
            <span className="tv-mobile-brand-name">Technovation</span>
          </a>

          {/* Centered Ultra-Slim Liquid Glass Spotlight Pill Navbar */}
          <div className="tv-nav-capsule-wrap">
            <nav
              className="tv-nav-capsule"
              ref={capsuleRef}
              aria-label="Sections"
              onPointerMove={handleGlassMove}
              onPointerLeave={handleGlassLeave}
            >
              {/* Clipped liquid glass sheen + volumetric light cone */}
              <div className="tv-nav-glass-stage" aria-hidden="true">
                <div className="tv-nav-glass-sheen" />
                <div className="tv-nav-glass-caustic" />
                <div className="tv-nav-glass-grain" />
                <div className="tv-nav-beam-track" ref={beamTrackRef}>
                  <span className="tv-nav-beam-cone" />
                  <span className="tv-nav-beam-pool" />
                  <span className="tv-nav-beam-rim" />
                </div>
              </div>

              {/* Sliding slender glowing top-edge filament lamp bar */}
              <div className="tv-nav-lamp-track" ref={lampTrackRef} aria-hidden="true">
                <span className="tv-nav-lamp-bar" />
                <span className="tv-nav-lamp-halo" />
              </div>

              <div className="tv-island-links">
                {NAV_ITEMS.map((item) => {
                  const isActive = activeHref === item.href;
                  const isLit = desktopLightHref === item.href;
                  return (
                    <a
                      key={item.href}
                      ref={(el) => {
                        desktopItemRefs.current[item.href] = el;
                      }}
                      href={item.href}
                      aria-label={item.label}
                      aria-current={isActive ? 'location' : undefined}
                      title={item.label}
                      className={`tv-nav-link${isActive ? ' is-active' : ''}${isLit ? ' is-lit' : ''}`}
                      onFocus={() => setHoveredHref(item.href)}
                      onBlur={() => setHoveredHref(null)}
                      onClick={() => handleNavClick(item.href)}
                    >
                      <span className="tv-spot-content">
                        <NavIcon kind={item.kind} />
                        <span className="tv-spot-label-clip" aria-hidden="true">
                          <span className="tv-spot-label">{item.label}</span>
                        </span>
                      </span>
                    </a>
                  );
                })}
              </div>
            </nav>
          </div>

          <div className="tv-nav-right">
            <button
              type="button"
              className={`tv-dots-trigger${mobileOpen ? ' is-open' : ''}`}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {Array.from({ length: 9 }).map((_, i) => (
                <span key={i} aria-hidden="true" />
              ))}
            </button>
            <button
              type="button"
              className={`tv-hamburger${mobileOpen ? ' is-open' : ''}`}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <span className="tv-ham-bar tv-ham-bar--top" />
              <span className="tv-ham-bar tv-ham-bar--bot" />
            </button>
          </div>
        </div>
      </header>

      {/* Fullscreen / Mobile More Sheet Drawer */}
      <div
        className={`tv-mobile-drawer${mobileOpen ? ' is-open' : ''}`}
        aria-hidden={!mobileOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget) setMobileOpen(false);
        }}
      >
        <div className="tv-mobile-sheet" role="dialog" aria-modal="true" aria-label="More navigation">
          <div className="tv-mobile-sheet-head">
            <span className="tv-mobile-sheet-title">Explore Technovation</span>
            <button
              type="button"
              className="tv-mobile-sheet-close"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
            >
              ×
            </button>
          </div>
          <nav className="tv-mobile-nav" aria-label="Mobile sections">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="tv-mobile-link"
                onClick={() => {
                  handleNavClick(item.href);
                  setMobileOpen(false);
                }}
              >
                {item.label}
              </a>
            ))}
            <div className="tv-cta-rim tv-mobile-cta">
              <a
                href="#departmentsSection"
                className="tv-btn-reactor"
                onClick={() => {
                  handleNavClick('#departmentsSection');
                  setMobileOpen(false);
                }}
              >
                Join Us
              </a>
            </div>
          </nav>
        </div>
      </div>

      {/* Mobile-only Slim Floating Liquid-Glass Spotlight Tab Bar */}
      <nav
        className="tv-mobile-tabbar"
        id="mobileTabBar"
        ref={mobileBarRef}
        aria-label="Quick section tabs"
      >
        <div className="tv-nav-glass-stage" aria-hidden="true">
          <div className="tv-nav-glass-sheen" />
          <div className="tv-nav-glass-grain" />
          <div className="tv-nav-beam-track" ref={mobileBeamTrackRef}>
            <span className="tv-nav-beam-cone" />
            <span className="tv-nav-beam-pool" />
            <span className="tv-nav-beam-rim" />
          </div>
        </div>
        <div className="tv-nav-lamp-track" ref={mobileLampTrackRef} aria-hidden="true">
          <span className="tv-nav-lamp-bar" />
          <span className="tv-nav-lamp-halo" />
        </div>

        {TAB_ITEMS.map((item) => {
          const isActive = !mobileOpen && activeHref === item.href;
          return (
            <a
              key={item.href}
              ref={(el) => {
                mobileItemRefs.current[item.href] = el;
              }}
              href={item.href}
              aria-label={item.label}
              aria-current={isActive ? 'location' : undefined}
              className={`tv-tab-btn${isActive ? ' is-active is-lit' : ''}`}
              onClick={() => {
                handleNavClick(item.href);
                setMobileOpen(false);
              }}
            >
              <span className="tv-spot-content">
                <NavIcon kind={item.kind} className="tv-tab-icon" />
                <span className="tv-spot-label-clip" aria-hidden="true">
                  <span className="tv-tab-label">{item.label}</span>
                </span>
              </span>
            </a>
          );
        })}
        <button
          type="button"
          ref={(el) => {
            mobileItemRefs.current.__more__ = el;
          }}
          className={`tv-tab-btn${mobileOpen || !activeTabMatchesMobile ? ' is-active is-lit' : ''}`}
          aria-expanded={mobileOpen}
          aria-label="More sections"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <span className="tv-spot-content">
            <NavIcon kind="more" className="tv-tab-icon" />
            <span className="tv-spot-label-clip" aria-hidden="true">
              <span className="tv-tab-label">More</span>
            </span>
          </span>
        </button>
      </nav>
    </>
  );
}
