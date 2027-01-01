import {
  lazy,
  memo,
  Suspense,
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { TEAM_MEMBERS } from '../constants/team';
import TeamAvatar from './TeamAvatar';

const loadTeamConsoleScanner = () => import('./TeamConsoleScanner');
const LazyTeamConsoleScanner = lazy(loadTeamConsoleScanner);

const DEPARTMENTS = [
  { id: 'ALL', label: 'ALL' },
  { id: 'Core Team', label: 'CORE TEAM' },
  { id: 'Technical', label: 'TECHNICAL' },
  { id: 'Content', label: 'CONTENT' },
  { id: 'Graphics', label: 'GRAPHICS' },
  { id: 'Production', label: 'PRODUCTION' },
  { id: 'Events', label: 'EVENTS' },
  { id: 'PR & Outreach', label: 'PR & OUTREACH' },
  { id: 'Advisory Board', label: 'ADVISORY BOARD' },
];

const DEPARTMENT_ORDER = [
  'Core Team',
  'Technical',
  'Content',
  'Graphics',
  'Production',
  'Events',
  'PR & Outreach',
  'Advisory Board',
];

const DEPARTMENT_RANK = new Map(DEPARTMENT_ORDER.map((dept, idx) => [dept, idx]));

const ALL_MEMBERS_SORTED = TEAM_MEMBERS.map((member, index) => ({ member, index }))
  .sort((a, b) => {
    const rank = (member) => {
      if (member.group === 'Core Team') return 0;
      const found = DEPARTMENT_RANK.get(member.department || member.group);
      return found !== undefined ? found : -1;
    };
    return rank(a.member) - rank(b.member) || a.index - b.index;
  })
  .map(({ member }) => member);

const MEMBERS_BY_GROUP = new Map();
MEMBERS_BY_GROUP.set('ALL', ALL_MEMBERS_SORTED);
for (const dept of DEPARTMENTS) {
  if (dept.id === 'ALL') continue;
  MEMBERS_BY_GROUP.set(
    dept.id,
    TEAM_MEMBERS.filter((m) => m.group === dept.id || m.department === dept.id)
  );
}

const PREV_ARROW_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 18l-6-6 6-6" />
  </svg>
);

const NEXT_ARROW_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 18l6-6-6-6" />
  </svg>
);

const HIDDEN_CARD_STYLE = { visibility: 'hidden' };

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const TeamDeptTab = memo(function TeamDeptTab({ dept, isActive, onSelect }) {
  const handleClick = useCallback(
    (e) => onSelect(dept.id, e.currentTarget),
    [dept.id, onSelect]
  );

  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      className={`team-dept-tab${isActive ? ' is-active' : ''}`}
      onClick={handleClick}
    >
      <span className="team-dept-label">{dept.label}</span>
    </button>
  );
});

const TeamMemberCard = memo(function TeamMemberCard({
  member,
  idx,
  isCentered,
  isSelected,
  hideForScanner,
  registerRef,
  onCardPointerDown,
  onCardClick,
}) {
  const setRef = useCallback(
    (el) => registerRef(idx, el),
    [idx, registerRef]
  );

  const handleClick = useCallback(
    (e) => onCardClick(member.id, idx, e.currentTarget),
    [idx, member.id, onCardClick]
  );

  const departmentLabel = member.department || member.group;

  return (
    <button
      ref={setRef}
      type="button"
      className={`team-spot-card${isSelected ? ' is-selected-card' : ''}`}
      style={hideForScanner ? HIDDEN_CARD_STYLE : undefined}
      aria-current={isCentered ? 'true' : undefined}
      aria-label={`${member.name}, ${member.role}. Click to open member dossier`}
      onClick={handleClick}
    >
      <div className="team-spot-topbar">
        <span className="team-spot-dept">{departmentLabel}</span>
      </div>

      <div className="team-spot-media">
        <div className="team-spot-frame" aria-hidden="true" />
        {member.photo ? (
          <img
            src={member.photo}
            alt={member.name}
            className="team-spot-img"
            loading="lazy"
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
});

function TeamSection() {
  const [activeGroup, setActiveGroup] = useState('ALL');
  const [centeredIndex, setCenteredIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isZoneActive, setIsZoneActive] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [carouselReady, setCarouselReady] = useState(false);

  // Full console-reader state machine managed by TeamConsoleScanner:
  // 'idle' | 'card-selected' | 'console-entering' | 'card-inserting' | 'scanning' | 'profile-revealed' | 'ejecting'
  const [dossierPhase, setDossierPhase] = useState('idle');
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [sourceRect, setSourceRect] = useState(null);
  const [scanSessionId, setScanSessionId] = useState(0);
  const [scannerMounted, setScannerMounted] = useState(false);

  const sectionRef = useRef(null);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const navScrollRef = useRef(null);
  const openerRef = useRef(null);
  const rafRef = useRef(0);
  const transitionTimerRef = useRef(0);
  const centeredIndexRef = useRef(0);
  const hasInteractedRef = useRef(false);
  const isInViewRef = useRef(false);
  const scannerPreloadedRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const metricsRef = useRef([]);
  const vpWidthRef = useRef(0);
  const cardVisualCacheRef = useRef([]);
  const overflowLockedRef = useRef(false);
  const activeGroupRef = useRef(activeGroup);
  const dossierPhaseRef = useRef(dossierPhase);
  const lockRef = useRef(false);
  const dragRef = useRef({ active: false, x: 0, y: 0, startLeft: 0, moved: false, suppressClickUntil: 0 });
  const momentumRef = useRef({ frame: 0, velocity: 0 });

  activeGroupRef.current = activeGroup;
  dossierPhaseRef.current = dossierPhase;

  const filteredMembers = useMemo(
    () => MEMBERS_BY_GROUP.get(activeGroup) || ALL_MEMBERS_SORTED,
    [activeGroup]
  );

  const memberIndexById = useMemo(() => {
    const map = new Map();
    for (let i = 0; i < filteredMembers.length; i += 1) {
      map.set(filteredMembers[i].id, i);
    }
    return map;
  }, [filteredMembers]);

  const activeIndex = useMemo(
    () => (selectedMemberId && memberIndexById.has(selectedMemberId) ? memberIndexById.get(selectedMemberId) : -1),
    [selectedMemberId, memberIndexById]
  );

  const activeMember = activeIndex >= 0 ? filteredMembers[activeIndex] : null;

  const preloadScanner = useCallback(() => {
    if (scannerPreloadedRef.current) return;
    scannerPreloadedRef.current = true;
    loadTeamConsoleScanner().catch(() => {
      scannerPreloadedRef.current = false;
    });
  }, []);

  const markInteracted = useCallback(() => {
    if (hasInteractedRef.current) return;
    hasInteractedRef.current = true;
    startTransition(() => setHasInteracted(true));
  }, []);

  const registerCardRef = useCallback((idx, el) => {
    cardRefs.current[idx] = el;
  }, []);

  // Read-only geometry snapshot (prevents interleaved read/write layout thrash per scroll frame)
  const measureMetrics = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) {
      vpWidthRef.current = 0;
      metricsRef.current = [];
      return false;
    }
    const vpWidth = vp.clientWidth;
    if (!vpWidth) {
      vpWidthRef.current = 0;
      metricsRef.current = [];
      return false;
    }

    const cards = cardRefs.current;
    const nextMetrics = new Array(cards.length);
    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      if (!card) {
        nextMetrics[i] = null;
        continue;
      }
      const width = card.offsetWidth || 246;
      nextMetrics[i] = {
        center: card.offsetLeft + width / 2,
        step: Math.max(width * 0.94, 200),
      };
    }

    vpWidthRef.current = vpWidth;
    metricsRef.current = nextMetrics;
    return true;
  }, []);

  // Semi-circular exhibition curve + continuous spotlight math (zero DOM layout reads inside loop!)
  const syncArcTransforms = useCallback((forceMeasure = false) => {
    const vp = viewportRef.current;
    if (!vp) return;

    const cards = cardRefs.current;
    if (
      forceMeasure ||
      !vpWidthRef.current ||
      metricsRef.current.length !== cards.length
    ) {
      if (!measureMetrics()) return;
    }

    const vpWidth = vpWidthRef.current;
    const metrics = metricsRef.current;
    const cache = cardVisualCacheRef.current;
    const vpCenter = vp.scrollLeft + vpWidth / 2;
    const reducedMotion = reducedMotionRef.current;

    let closestIdx = 0;
    let closestDist = Infinity;

    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      const metric = metrics[i];
      if (!card || !metric) continue;

      const rawDelta = (metric.center - vpCenter) / metric.step;
      const clampedDelta = Math.max(-3.6, Math.min(3.6, rawDelta));
      const absDelta = Math.abs(clampedDelta);

      if (absDelta < closestDist) {
        closestDist = absDelta;
        closestIdx = i;
      }

      if (reducedMotion) {
        const isCenter = absDelta < 0.45;
        const key = isCenter ? 'rm-1' : 'rm-0';
        if (cache[i] === key) {
          continue;
        }
        cache[i] = key;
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
        const scale = Math.max(0.76, 1 - absDelta * 0.12).toFixed(3);
        const rotateY = `${Math.max(-28, Math.min(28, clampedDelta * 18)).toFixed(2)}deg`;
        const translateZ = `${Math.min(0, -absDelta * 34).toFixed(1)}px`;
        const brightness = Math.max(0.48, 1 - absDelta * 0.22).toFixed(3);
        const saturate = Math.max(0.68, 1 - absDelta * 0.14).toFixed(3);
        const zIdx = String(Math.round(90 - absDelta * 20));
        const cardOpacity = Math.max(0.58, 1 - absDelta * 0.12).toFixed(3);
        const isCenter = absDelta < 0.42;
        const prev = cache[i];

        if (prev && prev.s === scale && prev.ry === rotateY && prev.tz === translateZ && prev.c === isCenter && prev.z === zIdx) {
          continue;
        }

        if (!prev) {
          card.style.setProperty('--rz', '0deg');
          card.style.setProperty('--ty', '0px');
          card.style.setProperty('--card-blur', '0px');
        }
        card.style.setProperty('--scale', scale);
        card.style.setProperty('--ry', rotateY);
        card.style.setProperty('--tz', translateZ);
        card.style.setProperty('--card-bright', brightness);
        card.style.setProperty('--card-sat', saturate);
        card.style.setProperty('--z-idx', zIdx);
        card.style.setProperty('--card-opacity', cardOpacity);
        if (!prev || prev.c !== isCenter) {
          card.classList.toggle('is-centered', isCenter);
        }
        cache[i] = { s: scale, ry: rotateY, tz: translateZ, z: zIdx, c: isCenter };
      }
    }

    if (closestIdx !== centeredIndexRef.current) {
      centeredIndexRef.current = closestIdx;
      startTransition(() => setCenteredIndex(closestIdx));
    }
  }, [measureMetrics]);

  const stopMotionLoops = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    const momentum = momentumRef.current;
    if (momentum.frame) {
      cancelAnimationFrame(momentum.frame);
      momentum.frame = 0;
      momentum.velocity = 0;
    }
  }, []);

  const scheduleSync = useCallback(() => {
    if (rafRef.current) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (!isInViewRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      syncArcTransforms(false);
    });
  }, [syncArcTransforms]);

  const scrollToIndex = useCallback((idx, behavior = 'smooth') => {
    const vp = viewportRef.current;
    const card = cardRefs.current[idx];
    if (!vp || !card) return;
    const metric = metricsRef.current[idx];
    const vpWidth = vpWidthRef.current || vp.clientWidth;
    const cardCenter = metric ? metric.center : card.offsetLeft + card.offsetWidth / 2;
    const targetLeft = cardCenter - vpWidth / 2;
    const maxScroll = Math.max(0, vp.scrollWidth - vpWidth);
    vp.scrollTo({
      left: Math.max(0, Math.min(maxScroll, targetLeft)),
      behavior,
    });
  }, []);

  // Track prefers-reduced-motion once with listener instead of calling matchMedia per scroll frame
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = (e) => {
      reducedMotionRef.current = e.matches;
      cardVisualCacheRef.current = [];
      syncArcTransforms(false);
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    if (typeof mq.addListener === 'function') {
      mq.addListener(onChange);
      return () => mq.removeListener(onChange);
    }
    return undefined;
  }, [syncArcTransforms]);

  // Pause rAF work and CSS hints when offscreen or tab is hidden; preload scanner once nearby
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof window === 'undefined') return undefined;

    const applyPauseState = () => {
      const shouldPause = document.hidden || !isInViewRef.current;
      section.classList.toggle('is-offscreen', shouldPause);
      if (shouldPause) {
        stopMotionLoops();
      } else {
        scheduleSync();
      }
    };

    let io = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isInViewRef.current = entry.isIntersecting;
          if (entry.isIntersecting) {
            setCarouselReady(true);
            preloadScanner();
          }
          applyPauseState();
        },
        { rootMargin: '500px 0px' }
      );
      io.observe(section);
    } else {
      isInViewRef.current = true;
      setCarouselReady(true);
    }

    document.addEventListener('visibilitychange', applyPauseState);
    return () => {
      if (io) io.disconnect();
      document.removeEventListener('visibilitychange', applyPauseState);
    };
  }, [preloadScanner, scheduleSync, stopMotionLoops]);

  // Always initialize & reset department carousel to the MIDDLE member
  // so members appear on BOTH the left and right sides.
  useIsomorphicLayoutEffect(() => {
    if (!carouselReady) return;
    cardRefs.current.length = filteredMembers.length;
    metricsRef.current = [];
    cardVisualCacheRef.current = [];
    vpWidthRef.current = 0;

    const middleIdx = Math.floor(filteredMembers.length / 2);
    centeredIndexRef.current = middleIdx;
    setCenteredIndex(middleIdx);

    const frameId = requestAnimationFrame(() => {
      measureMetrics();
      scrollToIndex(middleIdx, 'auto');
      syncArcTransforms(false);
    });
    return () => cancelAnimationFrame(frameId);
  }, [carouselReady, activeGroup, filteredMembers.length, measureMetrics, scrollToIndex, syncArcTransforms]);

  useEffect(() => {
    const vp = viewportRef.current;
    if (!carouselReady || !vp) return undefined;

    const onScroll = () => {
      scheduleSync();
      if (!hasInteractedRef.current && Math.abs(vp.scrollLeft - (vp.scrollWidth - vp.clientWidth) / 2) > 40) {
        markInteracted();
      }
    };

    const onResize = () => {
      measureMetrics();
      scheduleSync();
    };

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
      markInteracted();
      vp.scrollLeft = Math.max(0, Math.min(maxScroll, vp.scrollLeft + deltaX));
      const momentum = momentumRef.current;
      momentum.velocity += deltaX * 0.72;
      if (momentum.frame) cancelAnimationFrame(momentum.frame);
      const glide = () => {
        if (document.hidden || !isInViewRef.current) {
          momentumRef.current.frame = 0;
          momentumRef.current.velocity = 0;
          return;
        }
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
    window.addEventListener('resize', onResize, { passive: true });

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
      stopMotionLoops();
    };
  }, [carouselReady, markInteracted, measureMetrics, scheduleSync, scrollToIndex, stopMotionLoops]);

  const stepCarousel = useCallback((delta) => {
    if (!filteredMembers.length) return;
    markInteracted();
    const nextIdx = Math.max(
      0,
      Math.min(filteredMembers.length - 1, centeredIndexRef.current + delta)
    );
    scrollToIndex(nextIdx, 'smooth');
  }, [filteredMembers.length, markInteracted, scrollToIndex]);

  const handlePrevCarousel = useCallback(() => stepCarousel(-1), [stepCarousel]);
  const handleNextCarousel = useCallback(() => stepCarousel(1), [stepCarousel]);

  const handleGroupChange = useCallback((groupId, btnEl) => {
    if (groupId === activeGroupRef.current) return;
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);

    lockRef.current = false;
    setScannerMounted(false);
    setDossierPhase('idle');
    setSelectedMemberId(null);
    setSourceRect(null);
    setIsTransitioning(true);

    if (btnEl && navScrollRef.current) {
      btnEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    transitionTimerRef.current = window.setTimeout(() => {
      startTransition(() => {
        setActiveGroup(groupId);
        setIsTransitioning(false);
      });
    }, 140);
  }, []);

  const handleZonePointerEnter = useCallback(() => {
    preloadScanner();
    startTransition(() => setIsZoneActive(true));
  }, [preloadScanner]);

  const handleZonePointerLeave = useCallback(() => {
    startTransition(() => setIsZoneActive(false));
  }, []);

  const handleViewportPointerDown = useCallback((e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const vp = viewportRef.current;
    if (!vp) return;
    dragRef.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      startLeft: vp.scrollLeft,
      moved: false,
      suppressClickUntil: 0,
    };
  }, []);

  const handleViewportPointerMove = useCallback((e) => {
    const d = dragRef.current;
    if (!d.active) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) > 14) d.moved = true;
    if (d.moved && viewportRef.current) {
      const vp = viewportRef.current;
      const maxScroll = Math.max(0, vp.scrollWidth - vp.clientWidth);
      vp.scrollLeft = Math.max(0, Math.min(maxScroll, d.startLeft - dx * 1.15));
      markInteracted();
      scheduleSync();
    }
  }, [markInteracted, scheduleSync]);

  const handleViewportPointerEnd = useCallback(() => {
    const d = dragRef.current;
    if (d.active && d.moved) {
      d.suppressClickUntil = performance.now() + 80;
      scrollToIndex(centeredIndexRef.current, 'smooth');
    }
    d.active = false;
    d.moved = false;
  }, [scrollToIndex]);

  const handleViewportPointerCancel = useCallback(() => {
    dragRef.current.active = false;
    dragRef.current.moved = false;
  }, []);

  const handleViewportKeyDown = useCallback((e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepCarousel(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepCarousel(-1);
    }
  }, [stepCarousel]);

  // Capture exact clicked card rect immediately (left, center, OR right!) and launch the console reader
  const openMemberCard = useCallback((memberId, idx, triggerEl) => {
    if (lockRef.current || dossierPhaseRef.current !== 'idle') return;
    lockRef.current = true;
    preloadScanner();
    markInteracted();
    openerRef.current = triggerEl || document.activeElement;

    const r = triggerEl?.getBoundingClientRect();
    setSourceRect(
      r
        ? { left: r.left, top: r.top, width: r.width, height: r.height }
        : null
    );
    setScannerMounted(false);
    setSelectedMemberId(memberId);
    setScanSessionId((prev) => prev + 1);
    setDossierPhase('card-selected');

    // Smoothly scroll carousel behind backdrop so eject always returns to a clean centered slot
    if (idx !== centeredIndexRef.current) {
      scrollToIndex(idx, 'smooth');
    }
  }, [markInteracted, preloadScanner, scrollToIndex]);

  const handleCardClick = useCallback((memberId, idx, triggerEl) => {
    const d = dragRef.current;
    const dragged = d.moved || performance.now() < d.suppressClickUntil;
    d.moved = false;
    d.active = false;
    d.suppressClickUntil = 0;
    if (!dragged) openMemberCard(memberId, idx, triggerEl);
  }, [openMemberCard]);

  const handleScannerMounted = useCallback(() => {
    setScannerMounted(true);
  }, []);

  const handlePhaseChange = useCallback((nextPhase) => {
    setDossierPhase(nextPhase);
  }, []);

  const handleCompleteClose = useCallback(() => {
    lockRef.current = false;
    setScannerMounted(false);
    setDossierPhase('idle');
    setSelectedMemberId(null);
    setSourceRect(null);
  }, []);

  const getReturnRect = useCallback(() => {
    const idx = selectedMemberId && memberIndexById.has(selectedMemberId)
      ? memberIndexById.get(selectedMemberId)
      : centeredIndexRef.current;
    const el = cardRefs.current[idx >= 0 ? idx : centeredIndexRef.current];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }, [memberIndexById, selectedMemberId]);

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
      if (overflowLockedRef.current) {
        overflowLockedRef.current = false;
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
      }
      if (openerRef.current && typeof openerRef.current.focus === 'function') {
        openerRef.current.focus({ preventScroll: true });
        openerRef.current = null;
      }
      return undefined;
    }

    overflowLockedRef.current = true;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      overflowLockedRef.current = false;
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [dossierPhase]);

  const focusedMember = filteredMembers[centeredIndex] || filteredMembers[0] || null;
  const focusedDepartment = focusedMember?.department || focusedMember?.group;
  const isIsolating = dossierPhase !== 'idle' && scannerMounted;

  return (
    <div className="team-track" id="teamTrack">
      <section
        ref={sectionRef}
        className="team-section"
        id="teamSection"
        aria-label="Meet the Team"
      >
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
              const isActive =
                activeGroup === dept.id || (activeGroup === 'ALL' && dept.id === focusedDepartment);
              return (
                <TeamDeptTab
                  key={dept.id}
                  dept={dept}
                  isActive={isActive}
                  onSelect={handleGroupChange}
                />
              );
            })}
          </div>
        </nav>

        {/* Expanded Interactive Semi-Circular Exhibition Zone */}
        <div
          className={`team-inner-zone${isZoneActive ? ' is-active-zone' : ''}${isTransitioning ? ' is-switching' : ''}${isIsolating ? ' is-isolating' : ''}`}
          onPointerEnter={handleZonePointerEnter}
          onPointerLeave={handleZonePointerLeave}
        >
          <div className="team-zone-spotlight" aria-hidden="true" />

          {/* Prev / Next Controls */}
          <button
            type="button"
            className="team-carousel-arrow team-carousel-arrow--prev"
            aria-label="Previous member"
            disabled={centeredIndex <= 0}
            onClick={handlePrevCarousel}
          >
            {PREV_ARROW_ICON}
          </button>

          <button
            type="button"
            className="team-carousel-arrow team-carousel-arrow--next"
            aria-label="Next member"
            disabled={centeredIndex >= filteredMembers.length - 1}
            onClick={handleNextCarousel}
          >
            {NEXT_ARROW_ICON}
          </button>

          <div
            ref={viewportRef}
            className="team-carousel-viewport"
            role="region"
            aria-roledescription="carousel"
            aria-label={`${activeGroup} member spotlight carousel`}
            tabIndex={0}
            onPointerDown={handleViewportPointerDown}
            onPointerMove={handleViewportPointerMove}
            onPointerUp={handleViewportPointerEnd}
            onPointerCancel={handleViewportPointerCancel}
            onPointerLeave={handleViewportPointerEnd}
            onKeyDown={handleViewportKeyDown}
          >
            <div ref={trackRef} className="team-carousel-track" key={activeGroup}>
              {filteredMembers.map((member, idx) => {
                const isSelected = selectedMemberId === member.id && dossierPhase !== 'idle';
                return (
                  <TeamMemberCard
                    key={member.id}
                    member={member}
                    idx={idx}
                    isCentered={idx === centeredIndex}
                    isSelected={isSelected}
                    hideForScanner={isSelected && scannerMounted}
                    registerRef={registerCardRef}
                    onCardPointerDown={handleViewportPointerDown}
                    onCardClick={handleCardClick}
                  />
                );
              })}
            </div>
          </div>

          {!hasInteracted && (
            <div className="team-carousel-hint team-carousel-hint--stage">
              <span>SCROLL TO EXPLORE →</span>
            </div>
          )}
        </div>
      </div>

      {/* TV-26 ARC-DECK Mechanical Card Scanner & Unlocked Member Dossier */}
      {activeMember && dossierPhase !== 'idle' && (
        <Suspense fallback={null}>
          <LazyTeamConsoleScanner
            key={scanSessionId}
            member={activeMember}
            memberIndex={activeIndex}
            totalCount={filteredMembers.length}
            sourceRect={sourceRect}
            getReturnRect={getReturnRect}
            onStepMember={stepDossierMember}
            onPhaseChange={handlePhaseChange}
            onCompleteClose={handleCompleteClose}
            onMounted={handleScannerMounted}
          />
        </Suspense>
      )}
      </section>
    </div>
  );
}

export default memo(TeamSection);
