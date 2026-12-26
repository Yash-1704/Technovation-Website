import { memo, useEffect, useRef } from 'react';
import gsap from 'gsap';

const KEY_ROWS = [
  [
    { label: 'F11', w: 1 },
    { label: 'F12', w: 1 },
    { label: 'prt sc', w: 1 },
    { label: 'del', w: 1 },
  ],
  [
    { label: '=', w: 1 },
    { label: 'backspace', w: 1.55 },
    { label: 'home', w: 0.95 },
  ],
  [
    { label: '[', w: 0.95 },
    { label: ']', w: 0.95 },
    { label: '\\', w: 0.95 },
    { label: 'pg up', w: 0.95 },
  ],
  [
    { label: "'", w: 0.95 },
    { label: 'enter', w: 1.75, accent: true },
    { label: 'pg dn', w: 0.95 },
  ],
  [
    { label: '/', w: 0.95 },
    { label: 'shift', w: 1.75 },
    { label: '▲', w: 0.95 },
    { label: 'end', w: 0.95 },
  ],
  [
    { label: 'ctrl', w: 1.15 },
    { label: '◄', w: 0.95 },
    { label: '▼', w: 0.95 },
    { label: '►', w: 0.95 },
  ],
];

/**
 * Interactive Laptop Edge + Extending Optical Drive Tray holding the active Department Disc.
 * Inspired by overhead mechanical optical-bay photography, crafted with zero watermarks.
 */
function DeptDiscDrive({ dept, onStepNext, onInspect, discTriggerRef }) {
  const trayRef = useRef(null);
  const discRef = useRef(null);
  const ledRef = useRef(null);
  const isFirstRenderRef = useRef(true);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !trayRef.current || !discRef.current) return undefined;

    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      gsap.fromTo(
        trayRef.current,
        { xPercent: -34, opacity: 0.4 },
        { xPercent: 0, opacity: 1, duration: 0.62, ease: 'back.out(1.25)' }
      );
      return undefined;
    }

    const tl = gsap.timeline();
    tl.to(trayRef.current, {
      xPercent: -26,
      duration: 0.16,
      ease: 'power2.in',
    })
      .fromTo(
        discRef.current,
        { scale: 0.86, rotate: -110, opacity: 0.2 },
        { scale: 1, rotate: 0, opacity: 1, duration: 0.46, ease: 'back.out(1.3)' },
        0.14
      )
      .to(
        trayRef.current,
        {
          xPercent: 0,
          duration: 0.42,
          ease: 'back.out(1.22)',
        },
        0.14
      );

    if (ledRef.current) {
      tl.fromTo(
        ledRef.current,
        { scale: 1.5, opacity: 1 },
        { scale: 1, opacity: 0.72, duration: 0.55, ease: 'power2.out' },
        0.16
      );
    }

    return () => tl.kill();
  }, [dept.id]);

  return (
    <div className="dept-drive-stage" aria-label={`${dept.name} optical drive bay`}>
      {/* Overhead Brushed-Charcoal Laptop Right Edge & Keyboard Chassis (Left Half) */}
      <div className="dept-laptop-chassis">
        <div className="dept-laptop-deck">
          <div className="dept-laptop-speaker" aria-hidden="true" />

          <div className="dept-kbd-grid" aria-hidden="true">
            {KEY_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="dept-kbd-row">
                {row.map((key) => (
                  <span
                    key={key.label}
                    className={`dept-kbd-key${key.accent ? ' is-accent' : ''}`}
                    style={{ '--key-grow': key.w }}
                  >
                    {key.label}
                  </span>
                ))}
              </div>
            ))}
          </div>

          <div className="dept-palm-grip" aria-hidden="true">
            <span className="dept-palm-tag">TNV · OPTIC-BAY · {dept.num}</span>
          </div>
        </div>

        {/* Right Optical Seam & Activity LED */}
        <div className="dept-laptop-bezel">
          <span className="dept-drive-led" ref={ledRef} />
          <span className="dept-drive-pinhole" />
        </div>
      </div>

      {/* Extended Optical Drive Tray Emerging Rightward From Under Laptop Edge */}
      <div className="dept-tray-bay">
        <div className="dept-tray-sled" ref={trayRef}>
          {/* Stamped Steel Carriage & Laser Lens Assembly SVG */}
          <svg className="dept-tray-chassis-svg" viewBox="0 0 280 248" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="trayDarkFrame" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#090c14" />
                <stop offset="85%" stopColor="#141b2d" />
                <stop offset="100%" stopColor="#1e293b" />
              </linearGradient>
              <linearGradient id="steelPlate" x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#e2e8f0" />
                <stop offset="45%" stopColor="#94a3b8" />
                <stop offset="100%" stopColor="#cbd5e1" />
              </linearGradient>
            </defs>

            {/* Outer Black Polymer Tray Bed With Crisp Mechanical Rim */}
            <rect x="0" y="14" width="246" height="220" rx="10" fill="url(#trayDarkFrame)" stroke="#64748b" strokeWidth="1.8" />
            <line x1="2" y1="16" x2="240" y2="16" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
            {/* Guide Rails */}
            <rect x="0" y="7" width="224" height="7" rx="2" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
            <rect x="0" y="234" width="224" height="7" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="1.2" />

            {/* Circular Disc Recess Cavity */}
            <circle cx="128" cy="124" r="98" fill="#060911" stroke="#475569" strokeWidth="1.8" />

            {/* Brushed Steel Internal Pickup Plate */}
            <path
              d="M40 54 C64 28, 140 24, 186 58 L218 108 C222 124, 218 146, 196 168 L150 206 C98 218, 46 188, 34 140 Z"
              fill="url(#steelPlate)"
              fillOpacity="0.92"
              stroke="rgba(255,255,255,0.48)"
              strokeWidth="1.1"
            />
            {/* Flex Ribbon Track & Optical Laser Lens Window */}
            <path d="M140 134 L190 176 L166 196 L118 154 Z" fill="#0f172a" stroke="#475569" strokeWidth="1" />
            <rect x="126" y="122" width="24" height="18" rx="3" fill="#1e293b" stroke="#94a3b8" strokeWidth="1" />
            <circle cx="138" cy="131" r="4.8" fill="#1e40af" stroke="#93c5fd" strokeWidth="1.2" />
            <circle cx="138" cy="131" r="2" fill="#e0f2fe" />

            {/* Corner Phillips Micro Screws */}
            <circle cx="100" cy="46" r="3.4" fill="#475569" stroke="#e2e8f0" strokeWidth="0.8" />
            <circle cx="64" cy="176" r="3.4" fill="#475569" stroke="#e2e8f0" strokeWidth="0.8" />
            <circle cx="202" cy="112" r="3.2" fill="#475569" stroke="#e2e8f0" strokeWidth="0.8" />

            {/* Outer Drive Bezel Faceplate */}
            <rect x="242" y="2" width="32" height="244" rx="5" fill="#131b2c" stroke="#64748b" strokeWidth="2" />
            <line x1="244" y1="5" x2="244" y2="243" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <rect x="248" y="8" width="4" height="232" rx="2" fill="#020617" />
          </svg>

          {/* Tray Front Eject Button */}
          <button
            type="button"
            className="dept-tray-eject-btn"
            title="Switch to next department disc"
            aria-label="Eject and load next department disc"
            onClick={onStepNext}
          >
            <span className="dept-eject-tri" />
            <span className="dept-eject-bar" />
          </button>

          {/* Loaded Holographic Department Optical Disc */}
          <button
            type="button"
            className="dept-disc-rotor"
            ref={(el) => {
              discRef.current = el;
              if (discTriggerRef) discTriggerRef.current = el;
            }}
            aria-label={`Inspect loaded ${dept.name} disc dossier`}
            onClick={onInspect}
          >
            <div className="dept-disc-spin">
              <div className="dept-disc-hologram" />
              <div className="dept-disc-art-ring">
                <img
                  src={dept.image}
                  alt=""
                  width="180"
                  height="180"
                  loading="eager"
                  decoding="async"
                />
              </div>
              <div className="dept-disc-label-ring">
                <span className="dept-disc-top-code">DISC · {dept.num}</span>
                <span className="dept-disc-title">{dept.name}</span>
                <span className="dept-disc-sub">{dept.code}</span>
              </div>
              {/* Center Spindle Clamping Hub */}
              <div className="dept-disc-spindle" aria-hidden="true">
                <span className="dept-spindle-ring" />
                <span className="dept-spindle-hole" />
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(DeptDiscDrive);
