import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TEAM_MEMBERS } from '../constants/team';
import TeamAvatar from './TeamAvatar';

const GROUPS = [
  'ALL',
  'Core Team',
  'Advisory Board',
  'Technical',
  'Events',
  'PR & Outreach',
  'Production',
  'Content',
  'Graphics',
];
const PHOTO_TONES = ['ivory', 'stone', 'kraft', 'sage'];

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export default function TeamSection() {
  const [activeGroup, setActiveGroup] = useState('ALL');
  const [detachingId, setDetachingId] = useState(null);
  const [activeMemberId, setActiveMemberId] = useState(null);
  const backBtnRef = useRef(null);
  const openerRef = useRef(null);
  const detachTimerRef = useRef(0);
  const trackViewportRef = useRef(null);
  const cardsRowRef = useRef(null);
  const wireSvgRef = useRef(null);
  const wirePathRef = useRef(null);
  const slotRefs = useRef([]);
  const wireRafRef = useRef(0);

  const filteredMembers = useMemo(() => {
    if (activeGroup === 'ALL') return TEAM_MEMBERS;
    return TEAM_MEMBERS.filter(
      (m) => m.group === activeGroup || m.department === activeGroup
    );
  }, [activeGroup]);

  // Sync the SVG semi-arc wire and every badge's position/tilt along a true circular arc
  const syncWireCurves = () => {
    const vp = trackViewportRef.current;
    const row = cardsRowRef.current;
    if (!vp) return;
    const W = vp.clientWidth;
    if (!W) return;

    const halfW = W / 2;
    const sag = Math.round(Math.min(204, Math.max(72, W * 0.14)));
    const yEdge = 12;
    const R = (halfW * halfW + sag * sag) / (2 * sag);
    const yc = yEdge + sag - R;
    const svgH = Math.ceil(yEdge + sag + 18);

    const svgEl = wireSvgRef.current;
    const pathEl = wirePathRef.current;
    if (svgEl && pathEl) {
      svgEl.setAttribute('viewBox', `0 0 ${W} ${svgH}`);
      svgEl.style.height = `${svgH}px`;
      pathEl.setAttribute(
        'd',
        `M 0 ${yEdge} A ${R.toFixed(1)} ${R.toFixed(1)} 0 0 0 ${W} ${yEdge}`
      );
    }

    // If stylesheet hasn't switched .team-cards-row to flex yet, wait for ResizeObserver
    if (row && getComputedStyle(row).display !== 'flex') return;

    const scrollLeft = vp.scrollLeft;
    const slots = slotRefs.current;
    for (let i = 0; i < slots.length; i += 1) {
      const slot = slots[i];
      if (!slot) continue;
      const centerX = slot.offsetLeft + slot.offsetWidth / 2 - scrollLeft;
      const dx = Math.max(-halfW * 1.18, Math.min(halfW * 1.18, centerX - halfW));
      const underRoot = Math.max(0, R * R - dx * dx);
      const dy = Math.sqrt(underRoot);
      const arcY = yc + dy;
      const arcTilt = Math.atan2(-dx, Math.max(1, dy)) * (180 / Math.PI) * 0.92;
      slot.style.setProperty('--wire-y', `${(arcY - 4.5).toFixed(1)}px`);
      slot.style.setProperty('--arc-tilt', `${arcTilt.toFixed(2)}deg`);
    }
  };

  useIsomorphicLayoutEffect(() => {
    slotRefs.current.length = filteredMembers.length;
    syncWireCurves();
    const id = requestAnimationFrame(syncWireCurves);
    return () => cancelAnimationFrame(id);
  }, [activeGroup, filteredMembers.length]);

  useEffect(() => {
    const vp = trackViewportRef.current;
    const row = cardsRowRef.current;
    if (!vp) return undefined;

    const onSchedule = () => {
      if (wireRafRef.current) return;
      wireRafRef.current = requestAnimationFrame(() => {
        wireRafRef.current = 0;
        syncWireCurves();
      });
    };

    vp.addEventListener('scroll', onSchedule, { passive: true });
    window.addEventListener('resize', onSchedule);
    window.addEventListener('load', onSchedule);

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(onSchedule);
      ro.observe(vp);
      if (row) ro.observe(row);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(onSchedule).catch(() => {});
    }

    // Extra micro-sync right after mount catches async CSS chunk injection in lazy bundles
    const t1 = window.setTimeout(onSchedule, 60);
    const t2 = window.setTimeout(onSchedule, 240);

    return () => {
      vp.removeEventListener('scroll', onSchedule);
      window.removeEventListener('resize', onSchedule);
      window.removeEventListener('load', onSchedule);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (ro) ro.disconnect();
      if (wireRafRef.current) {
        cancelAnimationFrame(wireRafRef.current);
        wireRafRef.current = 0;
      }
    };
  }, []);

  const activeIndex = useMemo(
    () => (activeMemberId ? filteredMembers.findIndex((m) => m.id === activeMemberId) : -1),
    [activeMemberId, filteredMembers]
  );
  const activeMember = activeIndex >= 0 ? filteredMembers[activeIndex] : null;
  const activeTone = activeIndex >= 0 ? PHOTO_TONES[activeIndex % PHOTO_TONES.length] : 'ivory';

  const handleGroupChange = (group) => {
    setActiveGroup(group);
    setDetachingId(null);
    setActiveMemberId(null);
    if (trackViewportRef.current) {
      trackViewportRef.current.scrollLeft = 0;
    }
  };

  const scrollWireBy = (direction) => {
    const vp = trackViewportRef.current;
    if (!vp) return;
    const maxScroll = Math.max(0, vp.scrollWidth - vp.clientWidth);
    if (maxScroll <= 4) return;
    const step = Math.max(280, Math.round(vp.clientWidth * 0.72));
    if (direction > 0) {
      const next = vp.scrollLeft >= maxScroll - 8 ? 0 : Math.min(maxScroll, vp.scrollLeft + step);
      vp.scrollTo({ left: next, behavior: 'smooth' });
    } else {
      const next = vp.scrollLeft <= 8 ? maxScroll : Math.max(0, vp.scrollLeft - step);
      vp.scrollTo({ left: next, behavior: 'smooth' });
    }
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
    const rx = ((py - 50) / 50) * -5;
    const ry = ((px - 50) / 50) * 6;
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
          <div
            className="team-filter-strip"
            role="tablist"
            aria-label="Filter team group"
          >
            {GROUPS.map((group) => {
              const isActive = activeGroup === group;
              return (
                <button
                  key={group}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`team-filter-pill${isActive ? ' is-active' : ''}`}
                  onClick={() => handleGroupChange(group)}
                >
                  {group === 'ALL' ? 'All' : group}
                </button>
              );
            })}
          </div>

          <h2 className="team-headline">
            <span className="team-headline-accent">The People</span> Behind the Work
          </h2>
        </header>

        <div className="team-wire-stage">
          {/* Continuous Edge-to-Edge Circular Semi-Arc Wire */}
          <svg
            ref={wireSvgRef}
            className="team-wire-svg"
            viewBox="0 0 1440 232"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              ref={wirePathRef}
              d="M 0 12 A 1384.2 1384.2 0 0 0 1440 12"
              fill="none"
              stroke="rgba(255, 255, 255, 0.36)"
              strokeWidth="2.2"
              strokeLinecap="square"
            />
          </svg>

          <button
            type="button"
            className="team-side-arrow team-side-arrow--prev"
            aria-label="Scroll team left"
            onClick={() => scrollWireBy(-1)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>

          <button
            type="button"
            className="team-side-arrow team-side-arrow--next"
            aria-label="Scroll team right"
            onClick={() => scrollWireBy(1)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>

          <div className="team-track-viewport" ref={trackViewportRef}>
            <div className="team-cards-row" ref={cardsRowRef}>
              {filteredMembers.map((member, slotIdx) => {
                const isDetaching = detachingId === member.id || activeMemberId === member.id;
                const tone = PHOTO_TONES[slotIdx % PHOTO_TONES.length];
                return (
                  <div
                    key={member.id}
                    ref={(el) => {
                      slotRefs.current[slotIdx] = el;
                    }}
                    className={`team-hang-slot${isDetaching ? ' is-detaching' : ''}`}
                    style={{
                      '--card-tilt': `${member.tilt}deg`,
                      '--slot-delay': `${Math.min(slotIdx, 5) * 0.05}s`,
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
                      data-tone={tone}
                      aria-label={`${member.name}, ${member.role}. Click to detach card and open full profile`}
                      onClick={(e) => handleDetachAndOpen(member.id, e.currentTarget)}
                      onPointerMove={handleCardPointerMove}
                      onPointerLeave={handleCardPointerLeave}
                    >
                      <div className="team-badge-inner">
                        <div className="team-badge-face team-badge-front">
                          <span className="team-badge-slot-hole" aria-hidden="true"></span>

                          <div className="team-badge-top">
                            <span>{member.department || member.group}</span>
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
        </div>
      </div>

      {activeMember && typeof document !== 'undefined' && createPortal(
        <div
          className="team-profile-page"
          id="teamCandidatePage"
          role="dialog"
          aria-modal="true"
          aria-labelledby="candidateProfileName"
          data-lenis-prevent
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseProfile();
          }}
        >
          <div className="team-profile-spread">
            <header className="team-profile-topbar">
              <button
                ref={backBtnRef}
                type="button"
                className="team-profile-back"
                aria-label="Re-attach card and return to wire"
                onClick={handleCloseProfile}
              >
                <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 12H5M11 18l-6-6 6-6" />
                </svg>
                <span>Return to Wire</span>
              </button>

              <div className="team-profile-nav">
                <button
                  type="button"
                  className="team-profile-step"
                  aria-label="Previous team member"
                  onClick={() => stepCandidate(-1)}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
                <span className="team-profile-count">
                  {activeIndex + 1} of {filteredMembers.length}
                </span>
                <button
                  type="button"
                  className="team-profile-step"
                  aria-label="Next team member"
                  onClick={() => stepCandidate(1)}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>
              </div>
            </header>

            <div className="team-archive-stage" data-tone={activeTone} key={activeMember.id}>
              {/* Dual Woven Lanyard Ribbons + Metal Clasps & Mini Tags Draping Over Folder Top */}
              <div className="team-archive-ribbons" aria-hidden="true">
                <div className="team-ribbon team-ribbon--left">
                  <span className="team-ribbon-strap" />
                  <span className="team-ribbon-clasp" />
                  <span className="team-ribbon-charm">
                    {activeMember.photo ? (
                      <img src={activeMember.photo} alt="" loading="lazy" />
                    ) : (
                      <span className="team-ribbon-charm-mono">N</span>
                    )}
                  </span>
                </div>
                <div className="team-ribbon team-ribbon--right">
                  <span className="team-ribbon-strap" />
                  <span className="team-ribbon-clasp" />
                  <span className="team-ribbon-charm team-ribbon-charm--seal">
                    <span className="team-ribbon-charm-mono">26</span>
                  </span>
                </div>
              </div>

              {/* Back Layer: Die-Cut Tabbed Archival Club Folder */}
              <article className="team-archive-folder">
                <div className="team-archive-tab" aria-hidden="true">
                  <span className="team-archive-tab-title">ARCHIVE</span>
                  <span className="team-archive-tab-sub">technovation</span>
                </div>

                {/* Supporting Taped Film Contact Strip Specimen on Upper-Right Edge */}
                <div className="team-archive-contact-patch" aria-hidden="true">
                  <span className="team-archive-tape" />
                  <div className="team-archive-film">
                    <span className="team-archive-sprockets" />
                    <div className="team-archive-film-frame">
                      {activeMember.photo ? (
                        <img src={activeMember.photo} alt="" loading="lazy" />
                      ) : (
                        <span className="team-ribbon-charm-mono">TV</span>
                      )}
                    </div>
                    <span className="team-archive-sprockets" />
                  </div>
                </div>

                {/* Left Protruding Slot: Paperclipped Horizontal Member ID Pass */}
                <div className="team-id-col">
                  <div className="team-id-card">
                    {/* Crisp Metallic Wire Paperclip Binding ID Card onto Left Rim */}
                    <svg
                      className="team-id-paperclip"
                      viewBox="0 0 64 112"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M19 86V32C19 16 45 16 45 32V80C45 91 29 91 29 80V37C29 29 37 29 37 37V74"
                        stroke="#191512"
                        strokeWidth="6.4"
                        strokeLinecap="round"
                        opacity="0.34"
                        transform="translate(2, 3)"
                      />
                      <path
                        d="M19 86V32C19 16 45 16 45 32V80C45 91 29 91 29 80V37C29 29 37 29 37 37V74"
                        stroke="#d8d3ca"
                        strokeWidth="4.4"
                        strokeLinecap="round"
                      />
                      <path
                        d="M19 86V32C19 16 45 16 45 32V80C45 91 29 91 29 80V37C29 29 37 29 37 37V74"
                        stroke="#ffffff"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        opacity="0.55"
                      />
                    </svg>

                    <div className="team-id-body">
                      <div className="team-id-photo">
                        {activeMember.photo ? (
                          <img
                            src={activeMember.photo}
                            alt={activeMember.name}
                            className="team-id-photo-img"
                            decoding="async"
                            width="440"
                            height="480"
                          />
                        ) : (
                          <TeamAvatar member={activeMember} />
                        )}
                      </div>

                      <div className="team-id-meta">
                        <div className="team-id-head">
                          <h2 className="team-id-org" id="candidateProfileName">
                            <span className="team-id-org-top">{activeMember.department || activeMember.group}</span>
                            <span>TECHNOVATION</span>
                          </h2>
                        </div>

                        <div className="team-id-fields-row">
                          <dl className="team-id-fields">
                            <div>
                              <dt>CARD NO.</dt>
                              <dd>TV-2026-{activeMember.num || String(activeIndex + 1).padStart(2, '0')}</dd>
                            </div>
                            <div>
                              <dt>NAME</dt>
                              <dd>{activeMember.name}</dd>
                            </div>
                            <div>
                              <dt>POSITION</dt>
                              <dd>{activeMember.role}</dd>
                            </div>
                          </dl>

                          <div className="team-id-auth">
                            <span className="team-id-sig-label">SIGNATURE</span>
                            <div className="team-id-seal-stack">
                              <svg className="team-id-stamp" viewBox="0 0 92 92" aria-hidden="true">
                                <circle cx="46" cy="46" r="41" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 2" />
                                <circle cx="46" cy="46" r="33" fill="none" stroke="currentColor" strokeWidth="1" />
                                <circle cx="46" cy="46" r="14" fill="none" stroke="currentColor" strokeWidth="1.2" />
                                <path d="M46 32 L49 43 L60 46 L49 49 L46 60 L43 49 L32 46 L43 43 Z" fill="currentColor" opacity="0.72" />
                                <defs>
                                  <path id="tvSealArcTop" d="M 15,46 A 31,31 0 1,1 77,46" />
                                  <path id="tvSealArcBot" d="M 77,46 A 31,31 0 1,1 15,46" />
                                </defs>
                                <text fill="currentColor" fontSize="7.4" fontWeight="700" letterSpacing="1.8">
                                  <textPath href="#tvSealArcTop" startOffset="50%" textAnchor="middle">TECHNOVATION</textPath>
                                </text>
                                <text fill="currentColor" fontSize="6.6" fontWeight="700" letterSpacing="1.6">
                                  <textPath href="#tvSealArcBot" startOffset="50%" textAnchor="middle">CLUB ARCHIVE</textPath>
                                </text>
                              </svg>

                              <svg className="team-id-signature" viewBox="0 0 96 28" fill="none" aria-hidden="true">
                                <path
                                  d="M6 21 C 14 7, 21 6, 22 19 C 23 23, 30 9, 36 14 C 39 17, 41 19, 46 12 C 50 7, 52 21, 59 14 C 65 8, 72 18, 90 13"
                                  stroke="currentColor"
                                  strokeWidth="1.6"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </div>

                            <svg className="team-id-barcode" viewBox="0 0 140 24" aria-hidden="true">
                              <path
                                d="M2 0h3v24H2zm5 0h1v24H7zm3 0h4v24h-4zm6 0h2v24h-2zm4 0h1v24h-1zm3 0h5v24h-5zm7 0h2v24h-2zm4 0h3v24h-3zm5 0h1v24h-1zm3 0h4v24h-4zm6 0h2v24h-2zm4 0h3v24h-3zm5 0h1v24h-1zm3 0h2v24h-2zm4 0h5v24h-5zm7 0h2v24h-2zm4 0h1v24h-1zm3 0h4v24h-4zm6 0h2v24h-2zm4 0h3v24h-3zm5 0h2v24h-2zm4 0h4v24h-4zm6 0h1v24h-1zm3 0h3v24h-3zm5 0h2v24h-2z"
                                fill="currentColor"
                              />
                            </svg>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="team-id-footer">
                      <span>THE NETWORKING CLUB</span>
                      <span className="team-id-footer-dot" aria-hidden="true" />
                    </div>
                  </div>
                </div>

                {/* Right Folder Interior: Structured Member Details */}
                <div className="team-archive-notes">
                  <div className="team-archive-meta-kicker">
                    <span>{activeMember.department || activeMember.group}</span>
                    <span aria-hidden="true">·</span>
                    <span>BATCH {activeMember.year || '2026'}</span>
                  </div>

                  <h3 className="team-archive-member-name">{activeMember.name}</h3>
                  <p className="team-archive-member-role">{activeMember.role}</p>

                  <div className="team-archive-focus-plate">
                    <span className="team-archive-focus-label">DOMAIN</span>
                    <p className="team-archive-focus">{activeMember.focus}</p>
                  </div>

                  <p className="team-archive-bio">{activeMember.bio}</p>

                  <div className="team-archive-meta-foot">
                    <span>PASS TV-2026-{activeMember.num || String(activeIndex + 1).padStart(2, '0')}</span>
                    <span>TECHNOVATION ARCHIVE</span>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}
