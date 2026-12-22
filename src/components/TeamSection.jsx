export default function TeamSection() {
  return (
    <section className="team-section" id="teamSection" aria-label="Meet the Team 3D Gallery">
      <div className="team-veil" aria-hidden="true"></div>
      <div className="team-canvas-wrap" id="teamCanvasWrap">
        <div className="team-pill tv-pill tv-pill--dark" id="teamPill" role="button" tabIndex={0}>open profile</div>
      </div>

      <div className="team-gui" id="teamGui">
        <div className="team-arrows">
          <button className="tv-pill tv-pill--dark tv-pill--icon" id="teamPrevBtn" type="button" aria-label="Previous member">
            <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5M11 18l-6-6 6-6"/>
            </svg>
          </button>
          <button className="tv-pill tv-pill--peach tv-pill--icon" id="teamNextBtn" type="button" aria-label="Next member">
            <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6"/>
            </svg>
          </button>
        </div>

        <div className="team-hint" id="teamHint">
          <div>drag or use ← → to walk</div>
          <div>click a portrait to inspect</div>
        </div>

        <div className="team-toggle" role="group" aria-label="Team view mode">
          <button className="tv-pill team-toggle-btn" id="teamGalleryBtn" type="button" aria-pressed="true">gallery</button>
          <button className="tv-pill team-toggle-btn" id="teamListBtn" type="button" aria-pressed="false">list</button>
        </div>

        <div className="team-caption">
          <p className="team-kicker">2026 edition · technovation</p>
          <div className="team-headline-row">
            <h2 className="team-headline">Meet the Team</h2>
            <button className="tv-pill tv-pill--peach" id="teamEnterList" type="button">view all members</button>
          </div>
        </div>
      </div>

      <div className="team-list" id="teamList" aria-hidden="true" data-lenis-prevent>
        <div className="team-list-inner">
          <div className="team-list-top">
            <h2 className="team-list-title">Technovation 2026 Roster</h2>
            <div className="team-filter-row" id="teamFilters">
              <button className="tv-pill team-chip" type="button" data-group="ALL" aria-pressed="true">all</button>
              <button className="tv-pill team-chip" type="button" data-group="Advisory" aria-pressed="false">advisory</button>
              <button className="tv-pill team-chip" type="button" data-group="Core Team" aria-pressed="false">core team</button>
              <button className="tv-pill team-chip" type="button" data-group="Teams" aria-pressed="false">teams</button>
              <button className="tv-pill tv-pill--dark" type="button" id="teamBackToHall">← 3d hall</button>
            </div>
          </div>
          <div className="team-grid" id="teamGrid"></div>
        </div>
      </div>

      <div className="team-page" id="teamPage" aria-hidden="true" data-lenis-prevent>
        <div className="team-page-inner">
          <div className="team-page-portrait"><img id="teamPageImg" src="" alt="" /></div>
          <div>
            <button className="tv-pill tv-pill--dark team-page-back" id="teamPageBack" type="button">← back to gallery</button>
            <h2 className="team-page-name" id="teamPageName"></h2>
            <p className="team-page-role" id="teamPageRole"></p>
            <p className="team-page-bio" id="teamPageBio"></p>
            <div className="team-page-meta" id="teamPageMeta"></div>
          </div>
        </div>
      </div>
    </section>
  );
}
