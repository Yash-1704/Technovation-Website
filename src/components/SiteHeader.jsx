import { useEffect, useState } from 'react';

const NAV_ITEMS = [
  { href: '#mainSite', label: 'Home' },
  { href: '#departmentsSection', label: 'Departments' },
  { href: '#projectsSection', label: 'Projects' },
  { href: '#eventsSection', label: 'Events' },
  { href: '#legacySection', label: 'Legacy' },
  { href: '#teamSection', label: 'Team' },
];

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

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <header className="site-header" id="siteHeader" aria-label="Primary navigation">
      <div className="tv-nav-inner">
        <a href="#mainSite" className="tv-header-brand" aria-label="Technovation home">
          <svg
            className="tv-brand-t"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <polygon points="52,11 64,23 52,35 40,23" fill="#e8602e" />
            <polygon points="8,39 48,39 41,51 15,51" fill="#e8602e" />
            <polygon points="55,39 92,39 85,51 63,51 41,89 32,80" fill="#ffffff" />
          </svg>
          <span className="tv-brand-name">echnovation</span>
          <span className="tv-brand-dot" aria-hidden="true">.</span>
        </a>

        {/* Centered Sheryians-style Metallic Rim Capsule Navigation */}
        <div className="tv-nav-capsule-wrap">
          <nav className="tv-nav-capsule" aria-label="Sections">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href} className="tv-nav-link">
                <RollText>{item.label}</RollText>
              </a>
            ))}
          </nav>
        </div>

        <div className="tv-nav-right">
          <div className="tv-cta-rim">
            <a href="#eventsSection" className="tv-btn-reactor">
              <RollText>Join Us</RollText>
            </a>
          </div>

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

      {/* Fullscreen Mobile Drawer */}
      <div
        className={`tv-mobile-drawer${mobileOpen ? ' is-open' : ''}`}
        aria-hidden={!mobileOpen}
      >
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
          <div className="tv-cta-rim tv-mobile-cta">
            <a
              href="#eventsSection"
              className="tv-btn-reactor"
              onClick={() => setMobileOpen(false)}
            >
              Join Us
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
