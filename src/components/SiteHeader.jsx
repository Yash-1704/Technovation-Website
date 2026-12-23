export default function SiteHeader() {
  return (
    <header className="site-header" id="siteHeader" aria-label="Primary navigation">
      <div className="tv-nav-inner">
        <a href="#mainSite" className="tv-header-brand" aria-label="Technovation top">
          <svg
            className="tv-brand-t"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <polygon points="52,11 64,23 52,35 40,23" fill="#3ba5d8" />
            <polygon points="8,39 48,39 41,51 15,51" fill="#f4821f" />
            <polygon points="55,39 92,39 85,51 63,51 41,89 32,80" fill="#3ba5d8" />
          </svg>
          <span className="tv-brand-name">echnovation</span>
        </a>

        <nav className="tv-nav-links" aria-label="Sections">
          <a href="#departmentsSection" className="tv-nav-link">departments</a>
          <a href="#projectsSection" className="tv-nav-link">projects</a>
          <a href="#eventsSection" className="tv-nav-link">events</a>
          <a href="#legacySection" className="tv-nav-link">legacy</a>
          <a href="#teamSection" className="tv-nav-link">team</a>
        </nav>

        <div className="tv-nav-right">
          <a href="#join" className="tv-btn-reactor">join us</a>
        </div>
      </div>
    </header>
  );
}
