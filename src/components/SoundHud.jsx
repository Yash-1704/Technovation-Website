import { memo, useEffect, useState } from 'react';

const SOUND_ICON_OFF = (
  <svg className="ui-icon sound-icon--off" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M11 5L6 9H2v6h4l5 4V5zm9.7 4.3-1.4-1.4L17 10.2l-2.3-2.3-1.4 1.4 2.3 2.3-2.3 2.3 1.4 1.4 2.3-2.3 2.3 2.3 1.4-1.4-2.3-2.3 2.3-2.3z"/>
  </svg>
);

const SOUND_ICON_ON = (
  <svg className="ui-icon sound-icon--on" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M11 5L6 9H2v6h4l5 4V5zm4.5 2.5a6.5 6.5 0 0 1 0 9l-1.4-1.4a4.5 4.5 0 0 0 0-6.2l1.4-1.4zm2.8-2.8a10.5 10.5 0 0 1 0 14.6l-1.4-1.4a8.5 8.5 0 0 0 0-11.8l1.4-1.4z"/>
  </svg>
);

function SoundHud() {
  const [volume, setVolume] = useState(() => {
    try {
      const saved = Number(window.localStorage.getItem('technovation:volume'));
      return Number.isFinite(saved) ? Math.min(100, Math.max(0, saved)) : 35;
    } catch {
      return 35;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('technovation:volume', String(volume));
    } catch {
      // Storage can be unavailable in privacy modes.
    }

    const scaledVolume = volume / 100;
    window.dispatchEvent(new CustomEvent('technovation:volume', {
      detail: { volume: scaledVolume },
    }));

    document.querySelectorAll('video').forEach((video) => {
      video.volume = scaledVolume;
    });
  }, [volume]);

  return (
    <div className="hud" aria-label="Sound control">
      <label className="hud-volume" title={`Volume ${volume}%`}>
        <span className="sr-only">Volume</span>
        <input
          type="range"
          min="0"
          max="100"
          value={volume}
          aria-label="Volume"
          onChange={(event) => setVolume(Number(event.target.value))}
          style={{ '--volume': `${volume}%` }}
        />
      </label>
      <button id="soundToggle" className="hud-btn" type="button" aria-pressed="false" aria-label="Toggle sound" title="Toggle sound">
        {SOUND_ICON_OFF}
        {SOUND_ICON_ON}
      </button>
    </div>
  );
}

export default memo(SoundHud);
