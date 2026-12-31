import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TEAM_MEMBERS } from '../constants/team';
import TeamAvatar from './TeamAvatar';
import TeamConsoleScanner from './TeamConsoleScanner';

const DEPARTMENTS = [
  { id: 'ALL', label: 'ALL' },
  { id: 'Core Team', label: 'CORE TEAM' },
  { id: 'Technical', label: 'TECHNICAL' },
  { id: 'Graphics', label: 'GRAPHICS' },
  { id: 'Production', label: 'PRODUCTION' },
  { id: 'Events', label: 'EVENTS' },
  { id: 'Content', label: 'CONTENT' },
  { id: 'PR & Outreach', label: 'PR & OUTREACH' },
  { id: 'Advisory Board', label: 'ADVISORY BOARD' },
];

const DEPARTMENT_ORDER = ['Core Team', 'Technical', 'Graphics', 'Production', 'Events', 'Content', 'PR & Outreach', 'Advisory Board'];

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
  const dragRef = useRef({ active: false, x: 0, y: 0, startLeft: 0, moved: false, suppressClickUntil: 0 });
  const momentumRef = useRef({ frame: 0, velocity: 0 });

  const filteredMembers = useMemo(() => {
    if (activeGroup === 'ALL') {
      return TEAM_MEMBERS.map((member, index) => ({ member, index }))
        .sort((a, b) => {
          const rank = (member) => {
            if (member.group === 'Core Team') return 0;
            return DEPARTMENT_ORDER.indexOf(member.department || member.group);
          };
          return rank(a.member) - rank(b.member) || a.index - b.index;
        })
        .map(({ member }) => member);
    }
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
        const scale = Math.max(0.76, 1 - absDelta * 0.12);
        const rotateY = Math.max(-28, Math.min(28, clampedDelta * 18));
        const rotateZ = 0;
        const translateZ = Math.min(0, -absDelta * 34);
        const translateY = 0;
        const brightness = Math.max(0.48, 1 - absDelta * 0.22);
        const saturate = Math.max(0.68, 1 - absDelta * 0.14);

        card.style.setProperty('--scale', scale.toFixed(3));
        card.style.setProperty('--ry', `${rotateY.toFixed(2)}deg`);
        card.style.setProperty('--rz', `${rotateZ}deg`);
        card.style.setProperty('--tz', `${translateZ.toFixed(1)}px`);
        card.style.setProperty('--ty', `${translateY}px`);
        card.style.setProperty('--card-bright', brightness.toFixed(3));
        card.style.setProperty('--card-sat', saturate.toFixed(3));
        card.style.setProperty('--card-blur', '0px');
        card.style.setProperty('--z-idx', String(Math.round(90 - absDelta * 20)));
        card.style.setProperty('--card-opacity', Math.max(0.58, 1 - absDelta * 0.12).toFixed(3));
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
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      if (Math.abs(e.deltaX) < 0.5) return;

      const maxScroll = Math.max(0, vp.scrollWidth - vp.clientWidth);
      if (maxScroll <= 4) return;

      const atLeft = vp.scrollLeft <= 2;
      const atRight = vp.scrollLeft >= maxScroll - 2;
      const deltaX = e.deltaX;
      if ((deltaX < 0 && atLeft) || (deltaX > 0 && atRight)) return;

      e.preventDefault();
      if (!hasInteracted) setHasInteracted(true);
      vp.scrollLeft = Math.max(0, Math.min(maxScroll, vp.scrollLeft + deltaX));
      const momentum = momentumRef.current;
      momentum.velocity += deltaX * 0.72;
      if (momentum.frame) cancelAnimationFrame(momentum.frame);
      const glide = () => {
        const state = momentumRef.current;
        state.velocity *= 0.9;
        if (Math.abs(state.velocity) < 0.35) {
          state.frame = 0;
          scrollToIndex(centeredIndexRef.current, 'smooth');
          return;
        }
        const limit = Math.max(0, vp.scrollWidth - vp.clientWidth);
        vp.scrollLeft = Math.max(0, Math.min(limit, vp.scrollLeft + state.velocity));
        scheduleSync();
        state.frame = requestAnimationFrame(glide);
      };
      momentum.frame = requestAnimationFrame(glide);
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
      if (momentumRef.current.frame) cancelAnimationFrame(momentumRef.current.frame);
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
  const focusedDepartment = focusedMember?.department || focusedMember?.group;

  return (
    <section className="team-section" id="teamSection" aria-label="Meet the Team">
      <div className="team-ambient-grid" aria-hidden="true" />

      <div className="team-shell">
        {/* Header */}
        <header className="team-header">
          <h2 className="team-headline">
            The People <span className="team-headline-muted">Behind the Build</span>
          </h2>
        </header>

        {/* Department Navigation */}
        <nav className="team-dept-nav" aria-label="Filter members by department">
          <div ref={navScrollRef} className="team-dept-track" role="tablist" aria-label="Departments">
            {DEPARTMENTS.map((dept) => {
              const isActive = activeGroup === dept.id || (activeGroup === 'ALL' && dept.id === focusedDepartment);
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
                </button>
              );
            })}
          </div>
        </nav>

        {/* Expanded Interactive Semi-Circular Exhibition Zone */}
        <div
          className={`team-inner-zone${isZoneActive ? ' is-active-zone' : ''}${isTransitioning ? ' is-switching' : ''}${dossierPhase !== 'idle' ? ' is-isolating' : ''}`}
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
            onPointerDown={(e) => {
              if (e.pointerType !== 'mouse' || e.button !== 0) return;
              const vp = viewportRef.current;
              if (!vp) return;
              dragRef.current = { active: true, x: e.clientX, y: e.clientY, startLeft: vp.scrollLeft, moved: false, suppressClickUntil: 0 };
            }}
            onPointerMove={(e) => {
              const d = dragRef.current;
              if (!d.active) return;
              const dx = e.clientX - d.x;
              const dy = e.clientY - d.y;
              if (Math.hypot(dx, dy) > 6) d.moved = true;
              if (d.moved && viewportRef.current) {
                const vp = viewportRef.current;
                const maxScroll = Math.max(0, vp.scrollWidth - vp.clientWidth);
                vp.scrollLeft = Math.max(0, Math.min(maxScroll, d.startLeft - dx * 1.15));
                if (!hasInteracted) setHasInteracted(true);
                scheduleSync();
              }
            }}
            onPointerUp={() => {
              const d = dragRef.current;
              if (d.active && d.moved) {
                d.suppressClickUntil = performance.now() + 80;
                scrollToIndex(centeredIndexRef.current, 'smooth');
              }
              d.active = false;
              d.moved = false;
            }}
            onPointerCancel={() => {
              dragRef.current.active = false;
              dragRef.current.moved = false;
            }}
            onPointerLeave={() => {
              const d = dragRef.current;
              if (d.active && d.moved) {
                d.suppressClickUntil = performance.now() + 80;
                scrollToIndex(centeredIndexRef.current, 'smooth');
              }
              d.active = false;
              d.moved = false;
            }}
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
                    onPointerDown={(e) => {
                      if (e.pointerType !== 'mouse' || e.button !== 0) return;
                      const vp = viewportRef.current;
                      dragRef.current = {
                        active: true,
                        x: e.clientX,
                        y: e.clientY,
                        startLeft: vp ? vp.scrollLeft : 0,
                        moved: false,
                        suppressClickUntil: 0,
                      };
                    }}
                    onClick={(e) => {
                      const d = dragRef.current;
                      const dragged = d.moved || performance.now() < d.suppressClickUntil;
                      d.moved = false;
                      d.active = false;
                      d.suppressClickUntil = 0;
                      if (!dragged) handleCardClick(member.id, idx, e.currentTarget);
                    }}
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

          {!hasInteracted && <div className="team-carousel-hint team-carousel-hint--stage"><span>SCROLL TO EXPLORE →</span></div>}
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
