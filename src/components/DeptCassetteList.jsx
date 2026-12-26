import { memo } from 'react';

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

/**
 * Interactive Vertical Cassette Spine + Expandable Jewel-Case Cover Shelf.
 * Idle departments stand vertically showing their molded acrylic edge/spine;
 * clicking any spine smoothly opens its full J-card cover side-by-side while
 * loading the matching disc into the laptop optical drive above.
 */
function DeptCassetteList({ departments, selectedIdx, onSelect, onOpenActive }) {
  const handleKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      onSelect(idx + 1, true);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      onSelect(idx - 1, true);
    }
  };

  return (
    <div
      className="dept-cassette-shelf"
      role="tablist"
      aria-label="Vertical department cassette rack"
    >
      {departments.map((dept, idx) => {
        const isActive = idx === selectedIdx;
        return (
          <button
            key={dept.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={
              isActive
                ? `${dept.name} cassette open and active — click to inspect dossier`
                : `Open and load ${dept.name} cassette`
            }
            className={`dept-jewel-item${isActive ? ' is-active' : ''}`}
            onClick={() => (isActive ? onOpenActive() : onSelect(idx, true))}
            onKeyDown={(e) => handleKeyDown(e, idx)}
          >
            {/* Molded Clear-Plastic Top/Bottom Case Hinges & Vertical Edge Spine */}
            <span className="dept-jewel-spine">
              <span className="dept-jewel-cap dept-jewel-cap--top" aria-hidden="true" />
              <span className="dept-spine-card">
                <span className="dept-spine-mark" aria-hidden="true">
                  {dept.num}
                </span>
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
                  <span className="dept-jcard-subbar">
                    <span className="dept-jcard-swatch-row" aria-hidden="true">
                      {BAR_SHADES.map((shade, sIdx) => (
                        <span key={sIdx} style={{ background: shade }} />
                      ))}
                    </span>
                    <span className="dept-jcard-code">{dept.code}</span>
                  </span>
                  <span className="dept-jcard-focus">{dept.focusLine}</span>
                </span>

                <span className="dept-jcard-art">
                  <img
                    src={dept.image}
                    alt=""
                    width="220"
                    height="220"
                    loading="eager"
                    decoding="async"
                  />
                  <span className="dept-jcard-advisory">
                    <span>TNV</span>
                    <span>ARCHIVE</span>
                  </span>
                  <span className="dept-jcard-num">{dept.num}</span>
                </span>
              </span>
              <span className="dept-jewel-glass" aria-hidden="true" />
              <span className="dept-jewel-cap dept-jewel-cap--bottom" aria-hidden="true" />
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default memo(DeptCassetteList);
