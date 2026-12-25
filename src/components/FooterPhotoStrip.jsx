import { useState } from 'react';
import { FOOTER_BRAND, FOOTER_CONTACT, FOOTER_SHELF_ITEMS } from '../constants/footer';

/**
 * Playful orange-accented paper-plane envelope emblem revealed when
 * pulling up the dark Address & Contact card inside the tucked shelf.
 */
function DispatchBadge() {
  return (
    <svg
      className="ft-dispatch-svg"
      viewBox="0 0 96 76"
      width="84"
      height="66"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M14 38L84 10L56 66L44 43L14 38Z"
        fill="#f5f5f5"
        stroke="#0b0b0c"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M44 43L84 10L52 49L44 43Z"
        fill="#f97316"
        stroke="#0b0b0c"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect
        x="10"
        y="40"
        width="30"
        height="22"
        rx="3"
        transform="rotate(-12 10 40)"
        fill="#f97316"
        stroke="#f5f5f5"
        strokeWidth="2.6"
      />
      <path
        d="M13 44L27 52L39 39"
        stroke="#0b0b0c"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Upper tucked Polaroid shelf matching the video's pull-up drawer mechanic:
 * - Cards overlap slightly and sit tucked behind the lower footer horizon seam.
 * - Hovering (desktop) or tapping / focusing (mobile & keyboard) pulls a single
 *   card smoothly upward on a GPU-composited transform with zero layout thrash.
 */
export default function FooterPhotoStrip({ items = FOOTER_SHELF_ITEMS }) {
  const [activeId, setActiveId] = useState(null);

  const handleToggle = (id) => {
    setActiveId((prev) => (prev === id ? null : id));
  };

  return (
    <div
      className="ft-showcase-band"
      aria-label="Campus highlights and contact card"
      onClick={(e) => {
        if (e.target === e.currentTarget) setActiveId(null);
      }}
    >
      {/* Upper Editorial Intro Copy (cards pull up cleanly in front of this space) */}
      <div className="ft-shelf-intro">
        <h2 className="ft-shelf-heading">
          {FOOTER_BRAND.shelfHeading.split('\n').map((line, i) => (
            <span key={i} className="ft-shelf-heading-line">
              {line}
            </span>
          ))}
        </h2>
        <p className="ft-shelf-copy">{FOOTER_BRAND.shelfCopy}</p>
      </div>

      {/* Tucked Card Shelf — bottom edge clips cards behind the lower footer seam */}
      <div className="ft-shelf-clip">
        <div
          className="ft-shelf-row"
          onMouseLeave={() => setActiveId(null)}
        >
          {items.map((item, idx) => {
            const isActive = activeId === item.id;
            const style = {
              '--ft-tilt': `${item.tilt}deg`,
              '--ft-rest-y': `${item.restOffset}px`,
              '--ft-slot': item.z ?? idx,
              '--ft-card-w': item.widthPx ? `${item.widthPx}px` : undefined,
              '--ft-card-h': item.heightPx ? `${item.heightPx}px` : undefined,
            };

            if (item.type === 'address') {
              return (
                <figure
                  key={item.id}
                  className={`ft-deck-card ft-deck-card--address${isActive ? ' is-active' : ''}`}
                  style={style}
                  tabIndex={0}
                  aria-label="Campus address and contact card — hover or tap to expand"
                  onMouseEnter={() => setActiveId(item.id)}
                  onFocus={() => setActiveId(item.id)}
                  onBlur={() => setActiveId((prev) => (prev === item.id ? null : prev))}
                  onClick={() => handleToggle(item.id)}
                >
                  <div className="ft-address-card-body">
                    <span className="ft-address-card-eyebrow">Campus Desk</span>
                    <p className="ft-address-card-text">{FOOTER_CONTACT.address}</p>
                    <a
                      href={FOOTER_CONTACT.phoneHref}
                      className="ft-address-card-link"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {FOOTER_CONTACT.phoneDisplay}
                    </a>
                    <a
                      href={FOOTER_CONTACT.emailHref}
                      className="ft-address-card-link ft-address-card-link--accent"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {FOOTER_CONTACT.email}
                    </a>
                  </div>
                  <div className="ft-address-card-badge">
                    <DispatchBadge />
                  </div>
                </figure>
              );
            }

            return (
              <figure
                key={item.id}
                className={`ft-deck-card ft-deck-card--photo${isActive ? ' is-active' : ''}`}
                style={style}
                tabIndex={0}
                aria-label={item.caption}
                onMouseEnter={() => setActiveId(item.id)}
                onFocus={() => setActiveId(item.id)}
                onBlur={() => setActiveId((prev) => (prev === item.id ? null : prev))}
                onClick={() => handleToggle(item.id)}
              >
                <div className="ft-deck-frame">
                  <img
                    src={item.src}
                    alt={item.alt}
                    className="ft-deck-img"
                    style={item.objectPosition ? { objectPosition: item.objectPosition } : undefined}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                  />
                </div>
                <figcaption className="ft-deck-caption">
                  <span className="ft-deck-caption-dot" aria-hidden="true" />
                  <span>{item.caption}</span>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </div>
  );
}
