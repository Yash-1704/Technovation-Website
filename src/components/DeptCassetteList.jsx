import { memo, useCallback } from 'react';

const BAR_SHADES = [
  '#e2e8f0',
  '#cbd5e1',
  '#94a3b8',
  '#64748b',
  '#475569',
  '#3b82f6',
  '#2563eb',
  '#1d4ed8',
  '#0f172a',
];

const SWATCH_ROW = (
  <span className="dept-jcard-swatch-row" aria-hidden="true">
    {BAR_SHADES.map((shade, sIdx) => (
      <span key={sIdx} style={{ background: shade }} />
    ))}
  </span>
);

const CassetteItem = memo(function CassetteItem({ dept, idx, isActive, onSelect, onOpenActive }) {
  const handleClick = useCallback(() => {
    if (isActive) onOpenActive();
    else onSelect(idx, true);
  }, [isActive, idx, onOpenActive, onSelect]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        onSelect(idx + 1, true);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        onSelect(idx - 1, true);
      }
    },
    [idx, onSelect]
  );

  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      aria-label={
        isActive
          ? `${dept.name} cassette open and active — click to inspect dossier`
          : `Open and load ${dept.name} cassette`
      }
      className={`dept-jewel-item${isActive ? ' is-active' : ''}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {/* Molded Clear-Plastic Top/Bottom Case Hinges & Vertical Edge Spine */}
      <span className="dept-jewel-spine">
        <span className="dept-jewel-cap dept-jewel-cap--top" aria-hidden="true" />
        <span className="dept-spine-card">
          <span className="dept-spine-title">{dept.name}</span>
          <span className="dept-spine-diamond" aria-hidden="true" />
        </span>
        <span className="dept-jewel-cap dept-jewel-cap--bottom" aria-hidden="true" />
      </span>

      {/* Hinged Open Front Jewel Case Cover (Unfolds Next to Spine When Active) */}
      <span className="dept-jewel-cover" aria-hidden={!isActive}>
        <span className="dept-jewel-cap dept-jewel-cap--top" aria-hidden="true" />
        <span className="dept-jcard-sheet">
          <span className="dept-jcard-header">
            <span className="dept-jcard-title">{dept.name}</span>
            <span className="dept-jcard-subbar">{SWATCH_ROW}</span>
            <span className="dept-jcard-focus">{dept.focusLine}</span>
          </span>

          <span className="dept-jcard-art">
            <img
              src={dept.image}
              alt=""
              width="220"
              height="220"
              loading="lazy"
              decoding="async"
            />
          </span>
        </span>
        <span className="dept-jewel-glass" aria-hidden="true" />
        <span className="dept-jewel-cap dept-jewel-cap--bottom" aria-hidden="true" />
      </span>
    </button>
  );
});

/**
 * Interactive Vertical Cassette Spine + Expandable Jewel-Case Cover Shelf.
 * Idle departments stand vertically showing their molded acrylic edge/spine;
 * clicking any spine smoothly opens its full J-card cover side-by-side while
 * loading the matching disc into the laptop optical drive above.
 */
function DeptCassetteList({ departments, selectedIdx, onSelect, onOpenActive }) {
  return (
    <div
      className="dept-cassette-shelf"
      role="tablist"
      aria-label="Vertical department cassette rack"
    >
      {departments.map((dept, idx) => (
        <CassetteItem
          key={dept.id}
          dept={dept}
          idx={idx}
          isActive={idx === selectedIdx}
          onSelect={onSelect}
          onOpenActive={onOpenActive}
        />
      ))}
    </div>
  );
}

export default memo(DeptCassetteList);
