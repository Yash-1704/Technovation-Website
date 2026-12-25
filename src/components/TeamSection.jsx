import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TEAM_MEMBERS } from '../constants/team';
import TeamAvatar from './TeamAvatar';

const GROUPS = [
  'ALL',
  'Advisory Board',
  'Core Team',
  'Technical',
  'Events',
  'Production',
  'PR & Outreach',
  'Graphics',
  'Content',
];
// Exact vertical Y offsets matching the quadratic curve M -20 14 Q 600 84 1220 14 across 4 columns
const WIRE_ANCHOR_Y = [24, 37, 37, 24];

export default function TeamSection() {
  const [activeGroup, setActiveGroup] = useState('ALL');
  const [pageIdx, setPageIdx] = useState(0);
  const [detachingId, setDetachingId] = useState(null);
  const [activeMemberId, setActiveMemberId] = useState(null);
  const backBtnRef = useRef(null);
  const openerRef = useRef(null);
  const detachTimerRef = useRef(0);

  const filteredMembers = useMemo(() => {
    if (activeGroup === 'ALL') return TEAM_MEMBERS;
    return TEAM_MEMBERS.filter(
      (m) => m.group === activeGroup || m.department === activeGroup
    );
  }, [activeGroup]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / 4));
  const safePage = Math.min(pageIdx, totalPages - 1);
  const visibleMembers = filteredMembers.slice(safePage * 4, safePage * 4 + 4);

  const activeIndex = useMemo(
    () => (activeMemberId ? filteredMembers.findIndex((m) => m.id === activeMemberId) : -1),
    [activeMemberId, filteredMembers]
  );
  const activeMember = activeIndex >= 0 ? filteredMembers[activeIndex] : null;

  const handleGroupChange = (group) => {
    setActiveGroup(group);
    setPageIdx(0);
    setDetachingId(null);
    setActiveMemberId(null);
  };

  const handleDetachAndOpen = (memberId, triggerEl) => {
    if (detachTimerRef.current) clearTimeout(detachTimerRef.current);
    openerRef.current = triggerEl || document.activeElement;
    setDetachingId(memberId);
    detachTimerRef.current = window.setTimeout(() => {
      setDetachingId(null);
      setActiveMemberId(memberId);
    }, 210);
  };

  const handleCloseProfile = () => {
    setActiveMemberId(null);
    setDetachingId(null);
  };

  const stepCandidate = (delta) => {
    if (activeIndex < 0 || !filteredMembers.length) return;
    const nextIdx = (activeIndex + delta + filteredMembers.length) % filteredMembers.length;
    setActiveMemberId(filteredMembers[nextIdx].id);
  };

  useEffect(() => () => {
    if (detachTimerRef.current) clearTimeout(detachTimerRef.current);
  }, []);

  useEffect(() => {
    if (!activeMember) {
      document.body.style.overflow = '';
      if (openerRef.current && typeof openerRef.current.focus === 'function') {
        openerRef.current.focus();
        openerRef.current = null;
      }
      return undefined;
    }

    document.body.style.overflow = 'hidden';
    if (backBtnRef.current) backBtnRef.current.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleCloseProfile();
      } else if (e.key === 'ArrowRight') {
        stepCandidate(1);
      } else if (e.key === 'ArrowLeft') {
        stepCandidate(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeMember, activeIndex, filteredMembers.length]);

  const handleCardPointerMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const rx = ((py - 50) / 50) * -6;
    const ry = ((px - 50) / 50) * 7;
    card.style.setProperty('--mx', `${px.toFixed(1)}%`);
    card.style.setProperty('--my', `${py.toFixed(1)}%`);
    card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
  };

  const handleCardPointerLeave = (e) => {
    const card = e.currentTarget;
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
  };

  return (
    <section className="team-section" id="teamSection" aria-label="Meet the Team">
      <div className="team-veil" aria-hidden="true"></div>

      <div className="team-shell">
        <header className="team-header-bar">
          <div className="team-header-left">
            <p className="team-eyebrow">THE BUILDERS</p>
            <h2 className="team-headline">
              <span>Meet the people</span>
              <span className="team-headline-accent">behind the work.</span>
            </h2>
          </div>

          <div className="team-header-right">
            <p className="team-blurb">
              Engineers, designers, and organizers running every project, workshop, and live showcase.
            </p>
            <div className="team-meta-controls">
              <p className="team-count-note">
                {TEAM_MEMBERS.length} Members · Core &amp; Departments
              </p>

              <div className="team-filter-pills" role="tablist" aria-label="Filter team group">
                {GROUPS.map((group) => (
                  <button
                    key={group}
                    type="button"
                    role="tab"
                    aria-selected={activeGroup === group}
                    className={`team-filter-pill${activeGroup === group ? ' is-active' : ''}`}
                    onClick={() => handleGroupChange(group)}
                  >
                    {group === 'ALL' ? 'All' : group}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>

        <div className="team-wire-stage">
          {/* Catenary Hanging Wire */}
          <svg className="team-wire-svg" viewBox="0 0 1200 96" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M -20 14 Q 600 84 1220 14"
              fill="none"
              stroke="rgba(255, 255, 255, 0.34)"
              strokeWidth="2.4"
            />
          </svg>

          <div className="team-cards-row">
            {visibleMembers.map((member, slotIdx) => {
              const isDetaching = detachingId === member.id || activeMemberId === member.id;
              const wireY = WIRE_ANCHOR_Y[slotIdx % WIRE_ANCHOR_Y.length];
              return (
                <div
                  key={member.id}
                  className={`team-hang-slot${isDetaching ? ' is-detaching' : ''}`}
                  style={{
                    '--card-tilt': `${member.tilt}deg`,
                    '--wire-y': `${wireY}px`,
                    '--cord-len': `${Math.max(30, (member.cordDrop || 28) + 12)}px`,
                    '--slot-delay': `${slotIdx * 0.06}s`,
                  }}
                >
                  <div className="team-cord-assembly" aria-hidden="true">
                    <span className="team-wire-knot"></span>
                    <span className="team-cord-line"></span>
                    <span className="team-clip-ring"></span>
                  </div>

                  <button
                    type="button"
                    className="team-badge"
                    aria-label={`${member.name}, ${member.role}. Click to detach card and open full profile`}
                    onClick={(e) => handleDetachAndOpen(member.id, e.currentTarget)}
                    onPointerMove={handleCardPointerMove}
                    onPointerLeave={handleCardPointerLeave}
                  >
                    <div className="team-badge-inner">
                      <div className="team-badge-face team-badge-front">
                        <span className="team-badge-slot-hole" aria-hidden="true"></span>
                        <div className="team-badge-shimmer" aria-hidden="true"></div>

                        <div className="team-badge-top">
                          <span>{member.department || member.group}</span>
                          <span>{member.year}</span>
                        </div>

                        <div className="team-badge-portrait">
                          {member.photo ? (
                            <img
                              src={member.photo}
                              alt={member.name}
                              className="team-photo-img"
                              loading="lazy"
                              decoding="async"
                              width="440"
                              height="480"
                            />
                          ) : (
                            <TeamAvatar member={member} />
                          )}
                        </div>

                        <div className="team-badge-info">
                          <h3 className="team-badge-name">{member.name}</h3>
                          <p className="team-badge-role">{member.role}</p>
                        </div>

                        <div className="team-badge-foot">
                          <span className="team-badge-cta">VIEW PROFILE</span>
                          <span className="team-badge-arrow" aria-hidden="true">↗</span>
                        </div>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <footer className="team-footer-bar">
          <p className="team-foot-note">THE PEOPLE MAKE THE WORK.</p>

          {totalPages > 1 && (
            <div className="team-pager" role="navigation" aria-label="Team pages">
              <button
                type="button"
                className="tv-pill tv-pill--dark tv-pill--icon"
                aria-label="Previous team group"
                onClick={() => {
                  setDetachingId(null);
                  setPageIdx((p) => (p - 1 + totalPages) % totalPages);
                }}
              >
                ←
              </button>
              <span className="team-pager-count">
                Page {safePage + 1} of {totalPages}
              </span>
              <button
                type="button"
                className="tv-pill tv-pill--peach tv-pill--icon"
                aria-label="Next team group"
                onClick={() => {
                  setDetachingId(null);
                  setPageIdx((p) => (p + 1) % totalPages);
                }}
              >
                →
              </button>
            </div>
          )}

          <p className="team-foot-note team-foot-hint">CLICK ANY BADGE TO DETACH &amp; OPEN PROFILE</p>
        </footer>
      </div>

      {activeMember && typeof document !== 'undefined' && createPortal(
        <div
          className="team-profile-page"
          id="teamCandidatePage"
          role="dialog"
          aria-modal="true"
          aria-labelledby="candidateProfileName"
          data-lenis-prevent
        >
          <div className="team-profile-spread">
            <header className="team-profile-topbar">
              <div className="team-profile-bar-left">
                <button
                  ref={backBtnRef}
                  type="button"
                  className="tv-pill tv-pill--dark tv-pill--icon"
                  aria-label="Re-attach card and return to team"
                  onClick={handleCloseProfile}
                >
                  <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M19 12H5M11 18l-6-6 6-6"/>
                  </svg>
                </button>
                <button
                  type="button"
                  className="tv-pill tv-pill--peach"
                  onClick={handleCloseProfile}
                >
                  Return to Wire
                </button>
              </div>

              <div className="team-profile-nav">
                <button
                  type="button"
                  className="tv-pill tv-pill--dark tv-pill--icon"
                  aria-label="Previous team member"
                  onClick={() => stepCandidate(-1)}
                >
                  ←
                </button>
                <span className="team-profile-count">
                  {activeIndex + 1} of {filteredMembers.length}
                </span>
                <button
                  type="button"
                  className="tv-pill tv-pill--peach tv-pill--icon"
                  aria-label="Next team member"
                  onClick={() => stepCandidate(1)}
                >
                  →
                </button>
              </div>
            </header>

            <article className="team-profile-grid" key={activeMember.id}>
              {/* Detached Full-Size Studio Badge Preview */}
              <div className="team-profile-card-col">
                <div className="team-profile-card-frame">
                  <span className="team-badge-slot-hole" aria-hidden="true"></span>
                  <div className="team-badge-top">
                    <span>{(activeMember.department || activeMember.group).toUpperCase()}</span>
                    <span className="team-badge-group-tag">{activeMember.group.toUpperCase()} · {activeMember.year}</span>
                  </div>

                  <div className="team-profile-avatar-box">
                    {activeMember.photo ? (
                      <img
                        src={activeMember.photo}
                        alt={activeMember.name}
                        className="team-photo-img"
                        decoding="async"
                        width="440"
                        height="480"
                      />
                    ) : (
                      <TeamAvatar member={activeMember} />
                    )}
                  </div>

                  <div className="team-profile-card-foot">
                    <span>TECHNOVATION</span>
                    <span>EDITION {activeMember.year}</span>
                  </div>
                </div>
              </div>

              {/* Candidate Dossier & Role Breakdown */}
              <div className="team-profile-dossier">
                <div className="team-profile-tags">
                  <span className="team-profile-pill">{activeMember.group}</span>
                  <span className="team-profile-pill team-profile-pill--muted">Edition {activeMember.year}</span>
                </div>

                <h2 className="team-profile-name" id="candidateProfileName">{activeMember.name}</h2>
                <p className="team-profile-role">{activeMember.role}</p>

                <div className="team-profile-block">
                  <span className="team-profile-label">KEY FOCUS &amp; TRACKS</span>
                  <p className="team-profile-focus">{activeMember.focus}</p>
                </div>

                <div className="team-profile-block">
                  <span className="team-profile-label">CANDIDATE OVERVIEW</span>
                  <p className="team-profile-bio">{activeMember.bio}</p>
                </div>

                <div className="team-profile-actions">
                  <button
                    type="button"
                    className="tv-pill tv-pill--dark"
                    onClick={handleCloseProfile}
                  >
                    Re-attach to Wire
                  </button>
                  <button
                    type="button"
                    className="tv-pill tv-pill--peach"
                    onClick={() => stepCandidate(1)}
                  >
                    Next Member →
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}
