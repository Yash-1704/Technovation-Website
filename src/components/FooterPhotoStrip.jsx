import { memo, startTransition, useCallback, useMemo, useState } from 'react';
import { FOOTER_CONTACT, FOOTER_SHELF_ITEMS } from '../constants/footer';

/**
 * Playful paper-plane envelope emblem revealed when
 * pulling up the dark Address & Contact card inside the tucked shelf.
 */
const DISPATCH_BADGE_SVG = (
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
      fill="#cfd5df"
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
      fill="#cfd5df"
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

function stopPropagation(e) {
  e.stopPropagation();
}

const AddressDeckCard = memo(function AddressDeckCard({
  item,
  slot,
  isActive,
  onHover,
  onFocus,
  onBlur,
  onToggle,
}) {
  const style = useMemo(
    () => ({
      '--ft-tilt': `${item.tilt}deg`,
      '--ft-rest-y': `${item.restOffset}px`,
      '--ft-slot': slot,
      '--ft-card-w': item.widthPx ? `${item.widthPx}px` : undefined,
      '--ft-card-h': item.heightPx ? `${item.heightPx}px` : undefined,
    }),
    [item.heightPx, item.restOffset, item.tilt, item.widthPx, slot]
  );

  const handleEnter = useCallback(() => onHover(item.id), [item.id, onHover]);
  const handleFocus = useCallback(() => onFocus(item.id), [item.id, onFocus]);
  const handleBlur = useCallback(() => onBlur(item.id), [item.id, onBlur]);
  const handleClick = useCallback(() => onToggle(item.id), [item.id, onToggle]);

  return (
    <figure
      className={`ft-deck-card ft-deck-card--address${isActive ? ' is-active' : ''}`}
      style={style}
      tabIndex={0}
      aria-label="Campus address and contact card — hover or tap to expand"
      onMouseEnter={handleEnter}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onClick={handleClick}
    >
      <div className="ft-address-card-body">
        <span className="ft-address-card-eyebrow">Campus Desk</span>
        <p className="ft-address-card-text">{FOOTER_CONTACT.address}</p>
        <a
          href={FOOTER_CONTACT.phoneHref}
          className="ft-address-card-link"
          onClick={stopPropagation}
        >
          {FOOTER_CONTACT.phoneDisplay}
        </a>
        <a
          href={FOOTER_CONTACT.emailHref}
          className="ft-address-card-link ft-address-card-link--accent"
          onClick={stopPropagation}
        >
          {FOOTER_CONTACT.email}
        </a>
      </div>
      <div className="ft-address-card-badge">
        {DISPATCH_BADGE_SVG}
      </div>
    </figure>
  );
});

const PhotoDeckCard = memo(function PhotoDeckCard({
  item,
  slot,
  isActive,
  onHover,
  onFocus,
  onBlur,
  onToggle,
}) {
  const style = useMemo(
    () => ({
      '--ft-tilt': `${item.tilt}deg`,
      '--ft-rest-y': `${item.restOffset}px`,
      '--ft-slot': slot,
      '--ft-card-w': item.widthPx ? `${item.widthPx}px` : undefined,
      '--ft-card-h': item.heightPx ? `${item.heightPx}px` : undefined,
    }),
    [item.heightPx, item.restOffset, item.tilt, item.widthPx, slot]
  );

  const imgStyle = useMemo(
    () => (item.objectPosition ? { objectPosition: item.objectPosition } : undefined),
    [item.objectPosition]
  );

  const handleEnter = useCallback(() => onHover(item.id), [item.id, onHover]);
  const handleFocus = useCallback(() => onFocus(item.id), [item.id, onFocus]);
  const handleBlur = useCallback(() => onBlur(item.id), [item.id, onBlur]);
  const handleClick = useCallback(() => onToggle(item.id), [item.id, onToggle]);

  return (
    <figure
      className={`ft-deck-card ft-deck-card--photo${isActive ? ' is-active' : ''}`}
      style={style}
      tabIndex={0}
      aria-label={item.caption}
      onMouseEnter={handleEnter}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onClick={handleClick}
    >
      <div className="ft-deck-frame">
        <img
          src={item.src}
          alt={item.alt}
          className="ft-deck-img"
          style={imgStyle}
          width={item.widthPx || 196}
          height={item.heightPx || 198}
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
});

/**
 * Upper tucked Polaroid shelf matching the pull-up drawer mechanic:
 * - Cards overlap slightly and sit tucked behind the lower footer horizon seam.
 * - Hovering (desktop) or tapping / focusing (mobile & keyboard) pulls a single
 *   card smoothly upward on a GPU-composited transform with zero layout thrash.
 */
function FooterPhotoStrip({ items = FOOTER_SHELF_ITEMS }) {
  const [activeId, setActiveId] = useState(null);

  const stripItems = useMemo(
    () =>
      items.length >= 10
        ? items
        : [
            ...items,
            ...items.slice(0, 5).map((item, index) => ({
              ...item,
              id: `${item.id}-placeholder-${index}`,
              caption: `${item.caption} · Archive`,
            })),
          ],
    [items]
  );

  const handleToggle = useCallback((id) => {
    setActiveId((prev) => (prev === id ? null : id));
  }, []);

  const handleHover = useCallback((id) => {
    startTransition(() => setActiveId(id));
  }, []);

  const handleFocus = useCallback((id) => {
    setActiveId(id);
  }, []);

  const handleBlur = useCallback((id) => {
    setActiveId((prev) => (prev === id ? null : prev));
  }, []);

  const handleRowLeave = useCallback(() => {
    startTransition(() => setActiveId(null));
  }, []);

  const handleBandClick = useCallback((e) => {
    if (e.target === e.currentTarget) setActiveId(null);
  }, []);

  return (
    <div
      className="ft-showcase-band"
      aria-label="Campus highlights and contact card"
      onClick={handleBandClick}
    >
      {/* Tucked Card Shelf — bottom edge clips cards behind the lower footer seam */}
      <div className="ft-shelf-clip">
        <div className="ft-shelf-row" onMouseLeave={handleRowLeave}>
          {stripItems.map((item, idx) =>
            item.type === 'address' ? (
              <AddressDeckCard
                key={item.id}
                item={item}
                slot={item.z ?? idx}
                isActive={activeId === item.id}
                onHover={handleHover}
                onFocus={handleFocus}
                onBlur={handleBlur}
                onToggle={handleToggle}
              />
            ) : (
              <PhotoDeckCard
                key={item.id}
                item={item}
                slot={item.z ?? idx}
                isActive={activeId === item.id}
                onHover={handleHover}
                onFocus={handleFocus}
                onBlur={handleBlur}
                onToggle={handleToggle}
              />
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default memo(FooterPhotoStrip);
