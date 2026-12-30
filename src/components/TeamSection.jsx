import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TEAM_MEMBERS } from '../constants/team';
import TeamAvatar from './TeamAvatar';

const DEPARTMENTS = [
  { id: 'ALL', label: 'ALL' },
  { id: 'Core Team', label: 'CORE TEAM' },
  { id: 'Advisory Board', label: 'ADVISORY BOARD' },
  { id: 'Technical', label: 'TECHNICAL' },
  { id: 'Graphics', label: 'GRAPHICS' },
  { id: 'Production', label: 'PRODUCTION' },
  { id: 'PR & Outreach', label: 'PR & OUTREACH' },
  { id: 'Events', label: 'EVENTS' },
  { id: 'Content', label: 'CONTENT' },
];

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function getSocialEntries(member) {
  if (!member) return [];
  const entries = [];
  if (member.socials && typeof member.socials === 'object') {
    Object.entries(member.socials).forEach(([key, url]) => {
      if (typeof url === 'string' && url.trim()) {
        entries.push({ label: key.toUpperCase(), url });
      }
    });
  }
  if (member.linkedin) entries.push({ label: 'LINKEDIN', url: member.linkedin });
  if (member.github) entries.push({ label: 'GITHUB', url: member.github });
  if (member.instagram) entries.push({ label: 'INSTAGRAM', url: member.instagram });
  if (member.twitter || member.x) entries.push({ label: 'X', url: member.twitter || member.x });
  if (member.email) entries.push({ label: 'EMAIL', url: `mailto:${member.email}` });
  return entries;
}

export default function TeamSection() {
  const [activeGroup, setActiveGroup] = useState('ALL');
  const [centeredIndex, setCenteredIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isZoneActive, setIsZoneActive] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  // Activation & Dossier state: 'idle' | 'scanning' | 'open'
  const [dossierPhase, setDossierPhase] = useState('idle');
  const [selectedMemberId, setSelectedMemberId] = useState(null);

  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const navScrollRef = useRef(null);
  const backBtnRef = useRef(null);
  const openerRef = useRef(null);
  const rafRef = useRef(0);
  const transitionTimerRef = useRef(0);
  const centerDelayTimerRef = useRef(0);
  const scanTimerRef = useRef(0);
  const centeredIndexRef = useRef(0);

  const departmentCounts = useMemo(() => {
    const counts = { ALL: TEAM_MEMBERS.length };
    DEPARTMENTS.forEach((dept) => {
      if (dept.id === 'ALL') return;
      counts[dept.id] = TEAM_MEMBERS.filter(
        (m) => m.group === dept.id || m.department === dept.id
      ).length;
    });
    return counts;
  }, []);

  const filteredMembers = useMemo(() => {
    if (activeGroup === 'ALL') return TEAM_MEMBERS;
    return TEAM_MEMBERS.filter(
      (m) => m.group === activeGroup || m.department === activeGroup
    );
  }, [activeGroup]);

  const activeIndex = useMemo(
    () => (selectedMemberId ? filteredMembers.findIndex((m) => m.id === selectedMemberId) : -1),
    [selectedMemberId, filteredMembers]
  );

  const activeMember = activeIndex >= 0 ? filteredMembers[activeIndex] : null;
  const activeSocials = useMemo(() => getSocialEntries(activeMember), [activeMember]);

  // Semi-circular exhibition curve + continuous spotlight math
  const syncArcTransforms = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const vpWidth = vp.clientWidth;
    if (!vpWidth) return;

    const vpCenter = vp.scrollLeft + vpWidth / 2;
    const cards = cardRefs.current;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let closestIdx = 0;
    let closestDist = Infinity;

    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      if (!card) continue;

      const cardWidth = card.offsetWidth || 246;
      const cardCenter = card.offsetLeft + cardWidth / 2;
      const step = Math.max(cardWidth * 0.94, 200);
      const rawDelta = (cardCenter - vpCenter) / step;
      const clampedDelta = Math.max(-3.6, Math.min(3.6, rawDelta));
      const absDelta = Math.abs(clampedDelta);

      if (absDelta < closestDist) {
        closestDist = absDelta;
        closestIdx = i;
      }

      if (reducedMotion) {
        const isCenter = absDelta < 0.45;
        card.style.setProperty('--scale', isCenter ? '1.04' : '0.94');
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--rz', '0deg');
        card.style.setProperty('--tz', '0px');
        card.style.setProperty('--ty', '0px');
        card.style.setProperty('--card-bright', isCenter ? '1.04' : '0.74');
        card.style.setProperty('--card-sat', isCenter ? '1.04' : '0.84');
        card.style.setProperty('--z-idx', String(Math.round(60 - absDelta * 12)));
        card.classList.toggle('is-centered', isCenter);
      } else {
        const scale = Math.max(0.74, 1.11 - absDelta * 0.13);
        const rotateY = Math.max(-28, Math.min(28, clampedDelta * -13));
        const rotateZ = Math.max(-8, Math.min(8, clampedDelta * 2.8));
        const translateZ = Math.max(-180, 84 - absDelta * 80);
        const translateY = Math.min(72, absDelta * absDelta * 15);
        const brightness = Math.max(0.48, 1.05 - absDelta * 0.19);
        const saturate = Math.max(0.66, 1.06 - absDelta * 0.13);

        card.style.setProperty('--scale', scale.toFixed(3));
        card.style.setProperty('--ry', `${rotateY.toFixed(2)}deg`);
        card.style.setProperty('--rz', `${rotateZ.toFixed(2)}deg`);
        card.style.setProperty('--tz', `${translateZ.toFixed(1)}px`);
        card.style.setProperty('--ty', `${translateY.toFixed(1)}px`);
        card.style.setProperty('--card-bright', brightness.toFixed(3));
        card.style.setProperty('--card-sat', saturate.toFixed(3));
        card.style.setProperty('--z-idx', String(Math.round(70 - absDelta * 14)));
        card.classList.toggle('is-centered', absDelta < 0.42);
      }
    }

    if (closestIdx !== centeredIndexRef.current) {
      centeredIndexRef.current = closestIdx;
      setCenteredIndex(closestIdx);
    }
  }, []);

  const scheduleSync = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      syncArcTransforms();
    });
  }, [syncArcTransforms]);

  const scrollToIndex = useCallback((idx, behavior = 'smooth') => {
    const vp = viewportRef.current;
    const card = cardRefs.current[idx];
    if (!vp || !card) return;
    const targetLeft = card.offsetLeft + card.offsetWidth / 2 - vp.clientWidth / 2;
    const maxScroll = Math.max(0, vp.scrollWidth - vp.clientWidth);
    vp.scrollTo({
      left: Math.max(0, Math.min(maxScroll, targetLeft)),
      behavior,
    });
  }, []);

  // Always initialize & reset department carousel to the MIDDLE member
  // so members appear on BOTH the left and right sides.
  useIsomorphicLayoutEffect(() => {
    cardRefs.current.length = filteredMembers.length;
    const middleIdx = Math.floor(filteredMembers.length / 2);
    centeredIndexRef.current = middleIdx;
    setCenteredIndex(middleIdx);

    const frameId = requestAnimationFrame(() => {
      scrollToIndex(middleIdx, 'auto');
      syncArcTransforms();
    });
    return () => cancelAnimationFrame(frameId);
  }, [activeGroup, filteredMembers.length, scrollToIndex, syncArcTransforms]);

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return undefined;

    const onScroll = () => {
      scheduleSync();
      if (!hasInteracted && Math.abs(vp.scrollLeft - (vp.scrollWidth - vp.clientWidth) / 2) > 40) {
        setHasInteracted(true);
      }
    };
    const onResize = () => scheduleSync();

    // Horizontal wheel scrolling strictly inside the expanded interactive zone
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        if (!hasInteracted) setHasInteracted(true);
        return;
      }

      const deltaY = e.deltaY;
      if (Math.abs(deltaY) < 0.5) return;

      const maxScroll = Math.max(0, vp.scrollWidth - vp.clientWidth);
      if (maxScroll <= 4) return;

      const atLeft = vp.scrollLeft <= 2;
      const atRight = vp.scrollLeft >= maxScroll - 2;

      if ((deltaY < 0 && atLeft) || (deltaY > 0 && atRight)) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      if (!hasInteracted) setHasInteracted(true);
      vp.scrollLeft = Math.max(0, Math.min(maxScroll, vp.scrollLeft + deltaY * 0.92));
      scheduleSync();
    };

    vp.addEventListener('scroll', onScroll, { passive: true });
    vp.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(onResize);
      ro.observe(vp);
    }

    return () => {
      vp.removeEventListener('scroll', onScroll);
      vp.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      if (ro) ro.disconnect();
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [scheduleSync, hasInteracted]);

  const stepCarousel = useCallback((delta) => {
    if (!filteredMembers.length) return;
    setHasInteracted(true);
    const nextIdx = Math.max(
      0,
      Math.min(filteredMembers.length - 1, centeredIndexRef.current + delta)
    );
    scrollToIndex(nextIdx, 'smooth');
  }, [filteredMembers.length, scrollToIndex]);

  const handleGroupChange = (groupId, btnEl) => {
    if (groupId === activeGroup) return;
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    if (centerDelayTimerRef.current) clearTimeout(centerDelayTimerRef.current);
    if (scanTimerRef.current) clearTimeout(scanTimerRef.current);

    setDossierPhase('idle');
    setSelectedMemberId(null);
    setIsTransitioning(true);

    if (btnEl && navScrollRef.current) {
      btnEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    transitionTimerRef.current = window.setTimeout(() => {
      setActiveGroup(groupId);
      setIsTransitioning(false);
    }, 140);
  };

  const launchConsoleScan = useCallback((memberId, triggerEl) => {
    if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    openerRef.current = triggerEl || document.activeElement;
    setSelectedMemberId(memberId);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setDossierPhase('open');
      return;
    }

    setDossierPhase('scanning');
    scanTimerRef.current = window.setTimeout(() => {
      setDossierPhase('open');
    }, 680);
  }, []);

  // Clicking ANY visible member card centres it smoothly, then launches the console scan & dossier
  const handleCardClick = (memberId, idx, triggerEl) => {
    setHasInteracted(true);
    if (centerDelayTimerRef.current) clearTimeout(centerDelayTimerRef.current);

    if (idx !== centeredIndexRef.current) {
      scrollToIndex(idx, 'smooth');
      centerDelayTimerRef.current = window.setTimeout(() => {
        launchConsoleScan(memberId, triggerEl);
      }, 260);
    } else {
      launchConsoleScan(memberId, triggerEl);
    }
  };

  const handleCloseDossier = useCallback(() => {
    if (centerDelayTimerRef.current) clearTimeout(centerDelayTimerRef.current);
    if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    setDossierPhase('idle');
    setSelectedMemberId(null);
  }, []);

  const stepDossierMember = useCallback((delta) => {
    if (activeIndex < 0 || !filteredMembers.length) return;
    const nextIdx = (activeIndex + delta + filteredMembers.length) % filteredMembers.length;
    setSelectedMemberId(filteredMembers[nextIdx].id);
    scrollToIndex(nextIdx, 'smooth');
  }, [activeIndex, filteredMembers, scrollToIndex]);

  useEffect(() => () => {
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    if (centerDelayTimerRef.current) clearTimeout(centerDelayTimerRef.current);
    if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
  }, []);

  useEffect(() => {
    if (dossierPhase === 'idle') {
      document.body.style.overflow = '';
      if (openerRef.current && typeof openerRef.current.focus === 'function') {
        openerRef.current.focus({ preventScroll: true });
        openerRef.current = null;
      }
      return undefined;
    }

    document.body.style.overflow = 'hidden';
    if (dossierPhase === 'open' && backBtnRef.current) {
      backBtnRef.current.focus();
    }

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleCloseDossier();
      } else if (e.key === 'ArrowRight' && dossierPhase === 'open') {
        stepDossierMember(1);
      } else if (e.key === 'ArrowLeft' && dossierPhase === 'open') {
        stepDossierMember(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [dossierPhase, handleCloseDossier, stepDossierMember]);

  const cardNumber = (member, idx) =>
    `TV-26-${member.num || String(idx + 1).padStart(2, '0')}`;

  const focusedMember = filteredMembers[centeredIndex] || filteredMembers[0] || null;

  return (
    <section className="team-section" id="teamSection" aria-label="Meet the Team">
      <div className="team-ambient-grid" aria-hidden="true" />

      <div className="team-shell">
        {/* Header */}
        <header className="team-header">
          <div className="team-header-top">
            <span className="team-eyebrow">
              <span className="team-eyebrow-dot" aria-hidden="true" />
              TECHNOVATION · ROSTER 2026
            </span>
            <span className="team-count-readout" aria-live="polite">
              {String(Math.min(centeredIndex + 1, filteredMembers.length)).padStart(2, '0')} / {String(filteredMembers.length).padStart(2, '0')}
            </span>
          </div>

          <h2 className="team-headline">
            The People <span className="team-headline-muted">Behind the Build</span>
          </h2>
        </header>

        {/* Department Navigation */}
        <nav className="team-dept-nav" aria-label="Filter members by department">
          <div
            ref={navScrollRef}
            className="team-dept-track"
            role="tablist"
            aria-label="Departments"
          >
            {DEPARTMENTS.map((dept) => {
              const isActive = activeGroup === dept.id;
              const count = departmentCounts[dept.id] ?? 0;
              return (
                <button
                  key={dept.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`team-dept-tab${isActive ? ' is-active' : ''}`}
                  onClick={(e) => handleGroupChange(dept.id, e.currentTarget)}
                >
                  <span className="team-dept-label">{dept.label}</span>
                  <span className="team-dept-count">{String(count).padStart(2, '0')}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Expanded Interactive Semi-Circular Exhibition Zone */}
        <div
          className={`team-inner-zone${isZoneActive ? ' is-active-zone' : ''}${isTransitioning ? ' is-switching' : ''}${dossierPhase === 'scanning' ? ' is-isolating' : ''}`}
          data-lenis-prevent-wheel
          onPointerEnter={() => setIsZoneActive(true)}
          onPointerLeave={() => setIsZoneActive(false)}
        >
          <div className="team-zone-spotlight" aria-hidden="true" />

          {/* Subtle Curved Exhibition Wire */}
          <svg
            className="team-arc-wire"
            viewBox="0 0 1440 200"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M -40 190 Q 720 -20 1480 190"
              fill="none"
              stroke="rgba(207, 213, 223, 0.2)"
              strokeWidth="1.25"
            />
          </svg>

          {/* Prev / Next Controls */}
          <button
            type="button"
            className="team-carousel-arrow team-carousel-arrow--prev"
            aria-label="Previous member"
            disabled={centeredIndex <= 0}
            onClick={() => stepCarousel(-1)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>

          <button
            type="button"
            className="team-carousel-arrow team-carousel-arrow--next"
            aria-label="Next member"
            disabled={centeredIndex >= filteredMembers.length - 1}
            onClick={() => stepCarousel(1)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>

          <div
            ref={viewportRef}
            className="team-carousel-viewport"
            role="region"
            aria-roledescription="carousel"
            aria-label={`${activeGroup} member spotlight carousel`}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                stepCarousel(1);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                stepCarousel(-1);
              }
            }}
          >
            <div ref={trackRef} className="team-carousel-track" key={activeGroup}>
              {filteredMembers.map((member, idx) => {
                const isCentered = idx === centeredIndex;
                const isSelected = selectedMemberId === member.id && dossierPhase === 'scanning';
                return (
                  <button
                    key={member.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    type="button"
                    className={`team-spot-card${isSelected ? ' is-selected-card' : ''}`}
                    aria-current={isCentered ? 'true' : undefined}
                    aria-label={`${member.name}, ${member.role}. Click to open member dossier`}
                    onClick={(e) => handleCardClick(member.id, idx, e.currentTarget)}
                  >
                    <div className="team-spot-topbar">
                      <span className="team-spot-num">{member.num || String(idx + 1).padStart(2, '0')}</span>
                      <span className="team-spot-dept">{member.department || member.group}</span>
                    </div>

                    <div className="team-spot-media">
                      {member.photo ? (
                        <img
                          src={member.photo}
                          alt={member.name}
                          className="team-spot-img"
                          loading={idx < 12 ? 'eager' : 'lazy'}
                          decoding="async"
                          width="440"
                          height="520"
                        />
                      ) : (
                        <TeamAvatar member={member} />
                      )}
                      <div className="team-spot-sheen" aria-hidden="true" />
                      <div className="team-spot-prompt" aria-hidden="true">
                        <span>SCAN &amp; OPEN</span>
                        <span>↗</span>
                      </div>
                    </div>

                    <div className="team-spot-footer">
                      <div className="team-spot-identity">
                        <span className="team-spot-name">{member.name}</span>
                        <span className="team-spot-role">{member.role}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Zone Footer Caption & Scroll Indicator */}
          {focusedMember && (
            <div className="team-carousel-caption" aria-live="polite">
              <div className="team-carousel-caption-left">
                <span className="team-carousel-caption-dept">
                  {activeGroup === 'ALL' ? (focusedMember.department || focusedMember.group) : activeGroup}
                </span>
                <span className="team-carousel-caption-sep" aria-hidden="true">·</span>
                <span className="team-carousel-caption-name">{focusedMember.name}</span>
              </div>
              <div className={`team-carousel-hint${hasInteracted ? ' is-hidden' : ''}`}>
                <span>SCROLL TO EXPLORE</span>
                <span className="team-carousel-hint-arrow" aria-hidden="true">→</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Gaming-Console Card Scanning & Expanded Member Dossier */}
      {activeMember && dossierPhase !== 'idle' && typeof document !== 'undefined' && createPortal(
        <div
          className={`team-dossier-backdrop${dossierPhase === 'scanning' ? ' is-scanning' : ' is-open'}`}
          id="teamCandidatePage"
          role="dialog"
          aria-modal="true"
          aria-labelledby="candidateProfileName"
          data-lenis-prevent
          onClick={(e) => {
            if (e.target === e.currentTarget && dossierPhase === 'open') {
              handleCloseDossier();
            }
          }}
        >
          {/* Futuristic Handheld Console Card-Reader Animation */}
          {dossierPhase === 'scanning' && (
            <div className="team-console-stage" aria-hidden="true">
              {/* Selected Card Gliding Into Reader Slot */}
              <div className="team-console-card-in">
                <div className="team-console-card-well">
                  {activeMember.photo ? (
                    <img src={activeMember.photo} alt="" className="team-console-photo" />
                  ) : (
                    <TeamAvatar member={activeMember} />
                  )}
                  <div className="team-console-scan-beam" />
                </div>
                <span className="team-console-card-name">{activeMember.name}</span>
              </div>

              {/* Futuristic Dark Metallic Handheld Console Reader */}
              <div className="team-console-device">
                <div className="team-console-slot" />
                <div className="team-console-screen">
                  <span className="team-console-led" />
                  <span className="team-console-status">READING {cardNumber(activeMember, activeIndex)}</span>
                  <span className="team-console-bar">
                    <span className="team-console-bar-fill" />
                  </span>
                </div>
                <div className="team-console-controls">
                  <span className="team-console-dpad" />
                  <span className="team-console-btns">
                    <span /><span />
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Unlocked Large Landscape Member Dossier */}
          {dossierPhase === 'open' && (
            <div className="team-dossier-shell">
              <header className="team-dossier-topbar">
                <button
                  ref={backBtnRef}
                  type="button"
                  className="team-dossier-back"
                  aria-label="Close dossier and return to exhibition"
                  onClick={handleCloseDossier}
                >
                  <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M19 12H5M11 18l-6-6 6-6" />
                  </svg>
                  <span>Back to Exhibition</span>
                </button>

                <div className="team-dossier-nav">
                  <button
                    type="button"
                    className="team-dossier-step"
                    aria-label="Previous team member"
                    onClick={() => stepDossierMember(-1)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                  </button>
                  <span className="team-dossier-counter">
                    {String(activeIndex + 1).padStart(2, '0')} / {String(filteredMembers.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    className="team-dossier-step"
                    aria-label="Next team member"
                    onClick={() => stepDossierMember(1)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </button>
                </div>
              </header>

              <article className="team-dossier-card" key={activeMember.id}>
                <div className="team-dossier-portrait-col">
                  <div className="team-dossier-portrait-frame">
                    <div className="team-dossier-portrait-meta">
                      <span>{cardNumber(activeMember, activeIndex)}</span>
                      <span>BATCH {activeMember.year || '2026'}</span>
                    </div>
                    <div className="team-dossier-portrait-well">
                      {activeMember.photo ? (
                        <img
                          src={activeMember.photo}
                          alt={activeMember.name}
                          className="team-dossier-photo"
                          decoding="async"
                          width="560"
                          height="680"
                        />
                      ) : (
                        <TeamAvatar member={activeMember} />
                      )}
                    </div>
                    <div className="team-dossier-portrait-foot">
                      <span>{activeMember.department || activeMember.group}</span>
                      <span>VERIFIED</span>
                    </div>
                  </div>
                </div>

                <div className="team-dossier-info-col">
                  <div className="team-dossier-badge-row">
                    <span className="team-dossier-dept-pill">
                      {activeMember.department || activeMember.group}
                    </span>
                    {activeMember.group && activeMember.group !== activeMember.department && (
                      <span className="team-dossier-group-pill">
                        {activeMember.group}
                      </span>
                    )}
                  </div>

                  <h2 className="team-dossier-name" id="candidateProfileName">
                    {activeMember.name}
                  </h2>
                  <p className="team-dossier-role">{activeMember.role}</p>

                  <div className="team-dossier-divider" aria-hidden="true" />

                  <p className="team-dossier-bio">{activeMember.bio}</p>

                  <dl className="team-dossier-specs">
                    <div className="team-dossier-spec">
                      <dt>ID NUMBER</dt>
                      <dd>{cardNumber(activeMember, activeIndex)}</dd>
                    </div>
                    <div className="team-dossier-spec">
                      <dt>DEPARTMENT</dt>
                      <dd>{activeMember.department || activeMember.group}</dd>
                    </div>
                    <div className="team-dossier-spec">
                      <dt>DESIGNATION</dt>
                      <dd>{activeMember.role}</dd>
                    </div>
                    <div className="team-dossier-spec">
                      <dt>BATCH</dt>
                      <dd>{activeMember.year || '2026'}</dd>
                    </div>
                  </dl>

                  {activeSocials.length > 0 && (
                    <div className="team-dossier-socials" aria-label="Member social links">
                      {activeSocials.map((s) => (
                        <a
                          key={s.label}
                          href={s.url}
                          target={s.url.startsWith('mailto:') ? undefined : '_blank'}
                          rel={s.url.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                          className="team-dossier-social-link"
                        >
                          {s.label} ↗
                        </a>
                      ))}
                    </div>
                  )}

                  <div className="team-dossier-footer">
                    <svg className="team-dossier-barcode" viewBox="0 0 140 22" aria-hidden="true">
                      <path
                        d="M2 0h3v22H2zm5 0h1v22H7zm3 0h4v22h-4zm6 0h2v22h-2zm4 0h1v22h-1zm3 0h5v22h-5zm7 0h2v22h-2zm4 0h3v22h-3zm5 0h1v22h-1zm3 0h4v22h-4zm6 0h2v22h-2zm4 0h3v22h-3zm5 0h1v22h-1zm3 0h2v22h-2zm4 0h5v22h-5zm7 0h2v22h-2zm4 0h1v22h-1zm3 0h4v22h-4zm6 0h2v22h-2zm4 0h3v22h-3zm5 0h2v22h-2zm4 0h4v22h-4zm6 0h1v22h-1zm3 0h3v22h-3zm5 0h2v22h-2z"
                        fill="currentColor"
                      />
                    </svg>
                    <span className="team-dossier-footer-label">
                      THE NETWORKING CLUB · ARCHIVE
                    </span>
                  </div>
                </div>
              </article>
            </div>
          )}
        </div>,
        document.body
      )}
    </section>
  );
}
