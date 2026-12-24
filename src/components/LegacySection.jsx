import { LEGACY_MILESTONES } from '../constants/legacy';

export default function LegacySection() {
  return (
    <div className="leg-track" id="legacyTrack">
      <section className="leg-section" id="legacySection" aria-label="Our Legacy Print Archive">
        <div className="leg-veil" aria-hidden="true"></div>

        <div className="leg-canvas-wrap" id="legacyCanvasWrap">
          <canvas
            id="legacyCanvas"
            tabIndex={0}
            aria-label="A ring of archival photographs. Left and right arrows turn it, up and down tilt it, Enter opens the front print."
          />
        </div>

        <div className="leg-numbers" id="legacyNumbers" aria-hidden="true">
          {LEGACY_MILESTONES.map((m) => (
            <span key={m.id} className="leg-num">{m.num}</span>
          ))}
        </div>

        <article
          className="leg-project"
          id="legacyProject"
          inert=""
          aria-hidden="true"
        >
          <div className="leg-proj-card">
            <header className="leg-proj-head">
              <div className="leg-mask">
                <span className="leg-mask-in leg-proj-no" id="legProjNo">NO 03 / 14</span>
              </div>
              <h2 className="leg-proj-title">
                <span className="leg-mask">
                  <span className="leg-mask-in" id="legProjTitle">PACKETSTORM 1.0</span>
                </span>
              </h2>
            </header>

            <dl className="leg-proj-facts" id="legProjFacts">
              <dt className="leg-fact-key"><span className="leg-mask"><span className="leg-mask-in">SERIES</span></span></dt>
              <dd className="leg-fact-val"><span className="leg-mask"><span className="leg-mask-in" id="legFactSeries">GLASS &amp; RAIN</span></span></dd>

              <dt className="leg-fact-key"><span className="leg-mask"><span className="leg-mask-in">MOOD</span></span></dt>
              <dd className="leg-fact-val"><span className="leg-mask"><span className="leg-mask-in" id="legFactMood">ARCHITECTURAL</span></span></dd>

              <dt className="leg-fact-key"><span className="leg-mask"><span className="leg-mask-in">SHOT</span></span></dt>
              <dd className="leg-fact-val"><span className="leg-mask"><span className="leg-mask-in" id="legFactShot">2024</span></span></dd>

              <dt className="leg-fact-key"><span className="leg-mask"><span className="leg-mask-in">WORK</span></span></dt>
              <dd className="leg-fact-val"><span className="leg-mask"><span className="leg-mask-in" id="legFactWork">PORTRAITS AND LIGHTING</span></span></dd>
            </dl>

            <div className="leg-proj-note" id="legProjNote">
              <span className="leg-mask"><span className="leg-mask-in" id="legNote1">Seen from the dry side of the lab window,</span></span>
              <span className="leg-mask"><span className="leg-mask-in" id="legNote2">where every drop bends the copper street lamps,</span></span>
              <span className="leg-mask"><span className="leg-mask-in" id="legNote3">and silhouettes stay half etched in shadow.</span></span>
            </div>

            <button type="button" className="leg-proj-back tv-pill tv-pill--peach" id="legBackBtn">
              <span className="leg-mask"><span className="leg-mask-in">← Return to Prints</span></span>
            </button>
          </div>
        </article>

        <div className="leg-thumbs" id="legacyThumbs" inert="" aria-hidden="true" role="group" aria-label="Related prints">
          {[0, 1, 2, 3].map((slot) => (
            <button
              key={slot}
              type="button"
              className="leg-thumb"
              data-slot={slot}
              aria-label={`Preview print ${slot + 1}`}
            />
          ))}
        </div>

        <header className="leg-header-wrap" id="legWordmark">
          <p className="leg-eyebrow">OUR ARCHIVE · ROOM 402</p>
          <h2 className="leg-wordmark">Our <span className="leg-wordmark-accent">Legacy</span><span className="leg-wordmark-dot">.</span></h2>
        </header>

        <div className="leg-controls" id="legControls">
          <button type="button" className="leg-ctrl tv-pill tv-pill--dark" id="legThemeBtn">Light</button>
          <button type="button" className="leg-ctrl tv-pill tv-pill--dark" id="legFrontBtn">Front View</button>
          <button type="button" className="leg-ctrl tv-pill tv-pill--peach" id="legLoadBtn">+ Load Photos</button>
        </div>

        <p className="leg-foot-hint" aria-hidden="true">DRAG OR SCROLL TO ROTATE · CLICK PRINT TO OPEN</p>

        <div className="leg-caption" id="legCaption">
          <span className="leg-cap-count" id="legCapCount">03 / 14</span>
          <span className="leg-cap-sep" aria-hidden="true">·</span>
          <span className="leg-cap-mask">
            <span className="leg-cap-title" id="legCapTitle">PACKETSTORM 1.0</span>
          </span>
        </div>

        <input
          type="file"
          id="legFileInput"
          className="leg-file-input"
          accept="image/*"
          multiple
          tabIndex={-1}
          aria-hidden="true"
        />

        <p className="leg-fallback" id="legFallback" hidden>
          These prints need WebGL2. Please open the page in a current browser.
        </p>
      </section>
    </div>
  );
}
