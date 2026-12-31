import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TEAM_MEMBERS } from '../constants/team';
import TeamAvatar from './TeamAvatar';
import TeamConsoleScanner from './TeamConsoleScanner';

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

export default function TeamSection() {
  const [activeGroup, setActiveGroup] = useState('ALL');
  const [centeredIndex, setCenteredIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isZoneActive, setIsZoneActive] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  // Full console-reader state machine managed by TeamConsoleScanner:
  // 'idle' | 'card-selected' | 'console-entering' | 'card-inserting' | 'scanning' | 'profile-revealed' | 'ejecting'
  const [dossierPhase, setDossierPhase] = useState('idle');
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [sourceRect, setSourceRect] = useState(null);
  const [scanSessionId, setScanSessionId] = useState(0);

  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const navScrollRef = useRef(null);
  const openerRef = useRef(null);
  const rafRef = useRef(0);
  const transitionTimerRef = useRef(0);
  const centeredIndexRef = useRef(0);
  const lockRef = useRef(false);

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
        const scale = Math.max(0.76, 1.08 - absDelta * 0.16);
        const rotateY = Math.max(-28, Math.min(28, clampedDelta * -18));
        const rotateZ = 0;
        const translateZ = Math.max(-180, 65 - absDelta * 95);
        const translateY = 0;
        const brightness = Math.max(0.42, 1.06 - absDelta * 0.24);
        const saturate = Math.max(0.68, 1.04 - absDelta * 0.14);
        const blur = absDelta <= 1.25 ? 0 : Math.min(5, (absDelta - 1.25) * 3.2);

        card.style.setProperty('--scale', scale.toFixed(3));
        card.style.setProperty('--ry', `${rotateY.toFixed(2)}deg`);
        card.style.setProperty('--rz', `${rotateZ}deg`);
        card.style.setProperty('--tz', `${translateZ.toFixed(1)}px`);
        card.style.setProperty('--ty', `${translateY}px`);
        card.style.setProperty('--card-bright', brightness.toFixed(3));
        card.style.setProperty('--card-sat', saturate.toFixed(3));
        card.style.setProperty('--card-blur', `${blur.toFixed(2)}px`);
        card.style.setProperty('--z-idx', String(Math.round(90 - absDelta * 20)));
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

    lockRef.current = false;
    setDossierPhase('idle');
    setSelectedMemberId(null);
    setSourceRect(null);
    setIsTransitioning(true);

    if (btnEl && navScrollRef.current) {
      btnEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    transitionTimerRef.current = window.setTimeout(() => {
      setActiveGroup(groupId);
      setIsTransitioning(false);
    }, 140);
  };

  // Capture exact clicked card rect immediately (left, center, OR right!) and launch the console reader
  const handleCardClick = (memberId, idx, triggerEl) => {
    if (lockRef.current || dossierPhase !== 'idle') return;
    lockRef.current = true;
    setHasInteracted(true);
    openerRef.current = triggerEl || document.activeElement;

    const r = triggerEl?.getBoundingClientRect();
    setSourceRect(
      r
        ? { left: r.left, top: r.top, width: r.width, height: r.height }
        : null
    );
    setSelectedMemberId(memberId);
    setScanSessionId((prev) => prev + 1);
    setDossierPhase('card-selected');

    // Smoothly scroll carousel behind backdrop so eject always returns to a clean centered slot
    if (idx !== centeredIndexRef.current) {
      scrollToIndex(idx, 'smooth');
    }
  };

  const handlePhaseChange = useCallback((nextPhase) => {
    setDossierPhase(nextPhase);
  }, []);

  const handleCompleteClose = useCallback(() => {
    lockRef.current = false;
    setDossierPhase('idle');
    setSelectedMemberId(null);
    setSourceRect(null);
  }, []);

  const getReturnRect = useCallback(() => {
    const idx = selectedMemberId
      ? filteredMembers.findIndex((m) => m.id === selectedMemberId)
      : centeredIndexRef.current;
    const el = cardRefs.current[idx >= 0 ? idx : centeredIndexRef.current];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }, [filteredMembers, selectedMemberId]);

  const stepDossierMember = useCallback((delta) => {
    if (activeIndex < 0 || !filteredMembers.length) return;
    const nextIdx = (activeIndex + delta + filteredMembers.length) % filteredMembers.length;
    setSelectedMemberId(filteredMembers[nextIdx].id);
    scrollToIndex(nextIdx, 'smooth');
  }, [activeIndex, filteredMembers, scrollToIndex]);

  useEffect(() => () => {
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
  }, []);

  useEffect(() => {
    if (dossierPhase === 'idle') {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      if (openerRef.current && typeof openerRef.current.focus === 'function') {
        openerRef.current.focus({ preventScroll: true });
        openerRef.current = null;
      }
      return undefined;
    }

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [dossierPhase]);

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
          className={`team-inner-zone${isZoneActive ? ' is-active-zone' : ''}${isTransitioning ? ' is-switching' : ''}${dossierPhase !== 'idle' ? ' is-isolating' : ''}`}
          data-lenis-prevent-wheel
          onPointerEnter={() => setIsZoneActive(true)}
          onPointerLeave={() => setIsZoneActive(false)}
        >
          <div className="team-zone-spotlight" aria-hidden="true" />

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
                const isSelected = selectedMemberId === member.id && dossierPhase !== 'idle';
                return (
                  <button
                    key={member.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    type="button"
                    className={`team-spot-card${isSelected ? ' is-selected-card' : ''}`}
                    style={isSelected ? { visibility: 'hidden' } : undefined}
                    aria-current={isCentered ? 'true' : undefined}
                    aria-label={`${member.name}, ${member.role}. Click to open member dossier`}
                    onClick={(e) => handleCardClick(member.id, idx, e.currentTarget)}
                  >
                    <div className="team-spot-topbar">
                      <span className="team-spot-dept">{member.department || member.group}</span>
                    </div>

                    <div className="team-spot-media">
                      <div className="team-spot-frame" aria-hidden="true" />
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
                    </div>

                    <div className="team-spot-footer">
                      <div className="team-spot-identity">
                        <span className="team-spot-name">{member.name}</span>
                        <span className="team-spot-role">{member.role}</span>
                      </div>
                      <span className="team-spot-scan-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M4 8V6a2 2 0 0 1 2-2h2" />
                          <path d="M16 4h2a2 2 0 0 1 2 2v2" />
                          <path d="M20 16v2a2 2 0 0 1-2 2h-2" />
                          <path d="M8 20H6a2 2 0 0 1-2-2v-2" />
                          <line x1="7" y1="12" x2="17" y2="12" />
                        </svg>
                      </span>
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
                <span className="team-carousel-caption-sep" aria-hidden="true">/</span>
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

      {/* TV-26 ARC-DECK Mechanical Card Scanner & Unlocked Member Dossier */}
      {activeMember && dossierPhase !== 'idle' && (
        <TeamConsoleScanner
          key={scanSessionId}
          member={activeMember}
          memberIndex={activeIndex}
          totalCount={filteredMembers.length}
          sourceRect={sourceRect}
          getReturnRect={getReturnRect}
          onStepMember={stepDossierMember}
          onPhaseChange={handlePhaseChange}
          onCompleteClose={handleCompleteClose}
        />
      )}
    </section>
  );
}
