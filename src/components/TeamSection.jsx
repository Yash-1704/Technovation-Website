export default function TeamSection() {
  return (
    <section className="team-section" id="teamSection" aria-label="Meet the Team 3D Gallery">
      <div className="team-canvas-wrap" id="teamCanvasWrap">
        <div className="team-pill" id="teamPill" role="button" tabIndex={0}>OPEN PROFILE</div>
      </div>

      <div className="team-gui" id="teamGui">
        <div className="team-arrows">
          <button className="team-arrow-btn" id="teamPrevBtn" type="button" aria-label="Previous member">
            <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5M11 18l-6-6 6-6"/>
            </svg>
          </button>
          <button className="team-arrow-btn" id="teamNextBtn" type="button" aria-label="Next member">
            <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6"/>
            </svg>
          </button>
        </div>

        <div className="team-hint" id="teamHint">
          <div>Drag or use ← → to walk round</div>
          <div>Click a portrait to look closer</div>
        </div>

        <div className="team-toggle" role="group" aria-label="Team view mode">
          <button className="team-toggle-btn" id="teamGalleryBtn" type="button" aria-pressed="true">GALLERY</button>
          <button className="team-toggle-btn" id="teamListBtn" type="button" aria-pressed="false">LIST</button>
        </div>

        <div className="team-caption">
          <p className="team-kicker">2026 EDITION</p>
          <div className="team-headline-row">
            <h2 className="team-headline">MEET THE TEAM</h2>
            <button className="team-roster-link" id="teamEnterList" type="button">VIEW ALL MEMBERS →</button>
          </div>
        </div>
      </div>

      <div className="team-list" id="teamList" aria-hidden="true">
        <div className="team-list-inner">
          <div className="team-list-top">
            <h2 className="team-list-title">TECHNOVATION 2026 — CORE, ADVISORY &amp; TEAMS</h2>
            <div className="team-filter-row" id="teamFilters">
              <button className="team-chip" type="button" data-group="ALL" aria-pressed="true">All</button>
              <button className="team-chip" type="button" data-group="Advisory" aria-pressed="false">Advisory</button>
              <button className="team-chip" type="button" data-group="Core Team" aria-pressed="false">Core Team</button>
              <button className="team-chip" type="button" data-group="Teams" aria-pressed="false">Teams</button>
              <button className="team-chip" type="button" id="teamBackToHall">← 3D Hall</button>
            </div>
          </div>
          <div className="team-grid" id="teamGrid"></div>
        </div>
      </div>

      <div className="team-page" id="teamPage" aria-hidden="true">
        <div className="team-page-inner">
          <div className="team-page-portrait"><img id="teamPageImg" src="" alt="" /></div>
          <div>
            <button className="team-page-back" id="teamPageBack" type="button">← Back to Gallery</button>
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
