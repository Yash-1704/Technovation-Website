import { useEffect, useState } from 'react';

const NAV_ITEMS = [
  { href: '#introTrack', label: 'Home' },
  { href: '#aboutSection', label: 'About' },
  { href: '#departmentsSection', label: 'Domains' },
  { href: '#legacySection', label: 'Events' },
  { href: '#projectsSection', label: 'Projects' },
  { href: '#teamSection', label: 'Team' },
  { href: '#siteFooter', label: 'Contact' },
];

const TAB_ITEMS = [
  { href: '#introTrack', label: 'Home', kind: 'home' },
  { href: '#aboutSection', label: 'About', kind: 'about' },
  { href: '#departmentsSection', label: 'Depts', kind: 'depts' },
  { href: '#projectsSection', label: 'Projects', kind: 'projects' },
];

function TabIcon({ kind }) {
  switch (kind) {
    case 'home':
      return (
        <svg className="tv-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20h5v-6h4v6h5V9.5" />
        </svg>
      );
    case 'about':
      return (
        <svg className="tv-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 16v-4M12 8h.01" />
        </svg>
      );
    case 'depts':
      return (
        <svg className="tv-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'projects':
      return (
        <svg className="tv-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z" />
        </svg>
      );
    default:
      return (
        <svg className="tv-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="5" cy="12" r="1.5" fill="currentColor" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
          <circle cx="19" cy="12" r="1.5" fill="currentColor" />
        </svg>
      );
  }
}

function RollText({ children }) {
  return (
    <span className="tv-roll-wrap">
      <span className="tv-roll-primary">{children}</span>
      <span className="tv-roll-hover" aria-hidden="true">{children}</span>
    </span>
  );
}

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('#introTrack');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const sections = NAV_ITEMS
      .map((item) => ({ href: item.href, el: document.querySelector(item.href) }))
      .filter((entry) => entry.el);
    if (!sections.length) return undefined;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) {
          const match = sections.find((s) => s.el === visible.target);
          if (match) setActiveHref(match.href);
        }
      },
      { rootMargin: '-28% 0px -52% 0px', threshold: [0.05, 0.25, 0.5] }
    );
    sections.forEach((s) => io.observe(s.el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <>
      <header className="site-header" id="siteHeader" aria-label="Primary navigation">
        <div className="tv-nav-inner">
          {/* Minimal editorial desktop wordmark (shown strictly in metallic hero mode) */}
          <a href="#introTrack" className="tv-nav-minimal-brand" aria-label="Technovation home">
            Technovation
          </a>

          {/* Mobile-only compact brand mark (hidden on desktop > 768px) */}
          <a href="#introTrack" className="tv-mobile-brand" aria-label="Technovation home">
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

          {/* Centered Apple-style Dynamic Island Floating Pill (Brand + Links + CTA in ONE capsule!) */}
          <div className="tv-nav-capsule-wrap">
            <nav className="tv-nav-capsule" aria-label="Sections">
              <a href="#introTrack" className="tv-island-brand" aria-label="Technovation home">
                <img
                  src="/assets/technovation-crest.png"
                  alt=""
                  width="28"
                  height="28"
                  className="tv-island-logo"
                  decoding="async"
                />
                <span className="tv-island-name">Technovation</span>
              </a>

              <span className="tv-island-sep" aria-hidden="true" />

              <div className="tv-island-links">
                {NAV_ITEMS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className={`tv-nav-link${activeHref === item.href ? ' is-active' : ''}`}
                    onClick={() => setActiveHref(item.href)}
                  >
                    <RollText>{item.label}</RollText>
                  </a>
                ))}
              </div>

              <span className="tv-island-sep" aria-hidden="true" />

              <a href="#departmentsSection" className="tv-btn-reactor tv-island-cta">
                <RollText>
                  Join Us
                  <svg className="tv-btn-arrow" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3.5 10.5L10.5 3.5M5 3.5h5.5V9" />
                  </svg>
                </RollText>
              </a>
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

      {/* Fullscreen / Mobile More Sheet Drawer (outside <header> so transform/backdrop-filter never traps position: fixed) */}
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
                onClick={() => setMobileOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <a
              href="#footerContact"
              className="tv-mobile-link"
              onClick={() => setMobileOpen(false)}
            >
              Contact
            </a>
            <div className="tv-cta-rim tv-mobile-cta">
              <a
                href="#departmentsSection"
                className="tv-btn-reactor"
                onClick={() => setMobileOpen(false)}
              >
                Join Us
              </a>
            </div>
          </nav>
        </div>
      </div>

      {/* Mobile-only Sticky Bottom Tab Bar (hidden > 768px) */}
      <nav className="tv-mobile-tabbar" id="mobileTabBar" aria-label="Quick section tabs">
        {TAB_ITEMS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="tv-tab-btn"
            onClick={() => setMobileOpen(false)}
          >
            <TabIcon kind={item.kind} />
            <span className="tv-tab-label">{item.label}</span>
          </a>
        ))}
        <button
          type="button"
          className={`tv-tab-btn${mobileOpen ? ' is-active' : ''}`}
          aria-expanded={mobileOpen}
          aria-label="More sections"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <TabIcon kind="more" />
          <span className="tv-tab-label">More</span>
        </button>
      </nav>
    </>
  );
}
