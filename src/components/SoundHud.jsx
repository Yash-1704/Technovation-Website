export default function SoundHud() {
  return (
    <>
      <div className="hud" aria-label="Sound control">
        <button id="soundToggle" className="hud-btn" type="button" aria-pressed="false" aria-label="Toggle sound" title="Toggle sound">
          <svg className="ui-icon sound-icon--off" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M11 5L6 9H2v6h4l5 4V5zm9.7 4.3-1.4-1.4L17 10.2l-2.3-2.3-1.4 1.4 2.3 2.3-2.3 2.3 1.4 1.4 2.3-2.3 2.3 2.3 1.4-1.4-2.3-2.3 2.3-2.3z"/>
          </svg>
          <svg className="ui-icon sound-icon--on" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M11 5L6 9H2v6h4l5 4V5zm4.5 2.5a6.5 6.5 0 0 1 0 9l-1.4-1.4a4.5 4.5 0 0 0 0-6.2l1.4-1.4zm2.8-2.8a10.5 10.5 0 0 1 0 14.6l-1.4-1.4a8.5 8.5 0 0 0 0-11.8l1.4-1.4z"/>
          </svg>
        </button>
      </div>

      <div className="edge-margin-note" id="edgeNote" aria-hidden="true">
        <span className="edge-note-brand">techies</span>
        field note // every keystroke <br />leaves a mark in the archive
      </div>
    </>
  );
}
