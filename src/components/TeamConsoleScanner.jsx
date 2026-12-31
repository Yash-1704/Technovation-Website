import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import TeamAvatar from './TeamAvatar';
import '../styles/teamConsole.css';

const SIDE_CABLES_SVG = (
  <svg className="tc-side-cables" viewBox="0 0 44 360" fill="none" aria-hidden="true">
    <path d="M40 32 C10 56, 8 118, 40 144" stroke="#181c24" strokeWidth="9" strokeLinecap="round" />
    <path d="M40 32 C10 56, 8 118, 40 144" stroke="#475569" strokeWidth="2.5" strokeDasharray="4 6" strokeLinecap="round" />
    <path d="M40 198 C6 226, 6 286, 40 318" stroke="#141820" strokeWidth="7" strokeLinecap="round" />
    <path d="M40 198 C6 226, 6 286, 40 318" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const VENT_SLITS = (
  <div className="tc-vents" aria-hidden="true">
    <span /><span /><span /><span />
  </div>
);

const OPT_PADS = (
  <div className="tc-bay-back" aria-hidden="true">
    <span className="tc-opt-pad" />
    <span className="tc-opt-pad" />
    <span className="tc-opt-pad" />
    <span className="tc-opt-pad" />
  </div>
);

const GOLD_PINS = (
  <div className="tc-gold-pins" aria-hidden="true">
    <span /><span /><span /><span /><span />
    <span /><span /><span /><span /><span />
  </div>
);

const FRAME_LOUVERS = (
  <div className="tc-frame-louvers" aria-hidden="true">
    <span /><span /><span /><span /><span />
  </div>
);

const FRAME_LED_STRIP = (
  <div className="tc-frame-led-strip" aria-hidden="true">
    <span /><span /><span /><span /><span />
    <span /><span /><span /><span /><span />
    <span /><span />
  </div>
);

const FRAME_SIGIL_SVG = (
  <svg viewBox="0 0 40 40" fill="none">
    <rect x="2" y="2" width="36" height="36" rx="2" fill="#181b20" stroke="#7f8791" strokeWidth="1.2" />
    <path d="M8 8L20 18L32 8M8 32L20 22L32 32M12 6V34M28 6V34M6 20H34" stroke="#b8c0c9" strokeWidth="1.4" opacity="0.85" />
    <polygon points="20,12 26,20 20,28 14,20" fill="#2c313a" stroke="#e2e8f0" strokeWidth="1.2" />
    <circle cx="20" cy="20" r="2.5" fill="#e2e8f0" />
  </svg>
);

const DOSSIER_BARCODE_SVG = (
  <svg className="tc-dossier-barcode" viewBox="0 0 140 22" aria-hidden="true">
    <path
      d="M2 0h3v22H2zm5 0h1v22H7zm3 0h4v22h-4zm6 0h2v22h-2zm4 0h1v22h-1zm3 0h5v22h-5zm7 0h2v22h-2zm4 0h3v22h-3zm5 0h1v22h-1zm3 0h4v22h-4zm6 0h2v22h-2zm4 0h3v22h-3zm5 0h1v22h-1zm3 0h2v22h-2zm4 0h5v22h-5zm7 0h2v22h-2zm4 0h1v22h-1zm3 0h4v22h-4zm6 0h2v22h-2zm4 0h3v22h-3zm5 0h2v22h-2zm4 0h4v22h-4zm6 0h1v22h-1zm3 0h3v22h-3zm5 0h2v22h-2z"
      fill="currentColor"
    />
  </svg>
);

const BACK_ARROW_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5M11 18l-6-6 6-6" />
  </svg>
);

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

const INITIAL_LEDS = ['red', '', '', ''];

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

const CardFace = memo(function CardFace({ member, indexLabel }) {
  return (
    <div className="tc-card-shell">
      <div className="tc-card-top">
        <span className="tc-card-num">{member.num || indexLabel}</span>
        <span className="tc-card-dept">{member.department || member.group}</span>
      </div>
      <div className="tc-card-media">
        {member.photo ? (
          <img
            src={member.photo}
            alt=""
            className="tc-card-img"
            decoding="async"
            width="440"
            height="520"
          />
        ) : (
          <TeamAvatar member={member} />
        )}
      </div>
      <div className="tc-card-foot">
        <span className="tc-card-name">{member.name}</span>
        <span className="tc-card-role">{member.role}</span>
      </div>
    </div>
  );
});

/**
 * TV-26 ARC-DECK Mechanical Card Scanner & Unlocked Member Dossier.
 * State machine:
 *   idle -> card-selected -> console-entering -> card-inserting
 *        -> scanning -> profile-revealed -> ejecting -> idle
 *
 * Uses live getBoundingClientRect() matching and a seamless two-layer handoff
 * (fixed flying card -> slot-clipped bay card positioned physically underneath
 * the raised brushed-aluminum clamp shroud) for true mechanical card insertion
 * and reverse eject animation across desktop, tablet, and mobile.
 *
 * Performance: transient hardware indicator updates (LEDs, status text, button
 * press, power/slot/reader flags) mutate DOM refs directly during GSAP playback
 * to avoid ~12 unnecessary full-tree React re-renders per card open.
 */
function TeamConsoleScanner({
  member,
  memberIndex,
  totalCount,
  sourceRect,
  getReturnRect,
  onStepMember,
  onPhaseChange,
  onCompleteClose,
  onMounted,
}) {
  const [phase, setPhase] = useState('card-selected');

  const backdropRef = useRef(null);
  const stageGlowRef = useRef(null);
  const consoleRef = useRef(null);
  const clampTopRef = useRef(null);
  const clampBotRef = useRef(null);
  const dialKnobRef = useRef(null);
  const oledContentRef = useRef(null);
  const progressFillRef = useRef(null);
  const captionRef = useRef(null);
  const captionTextRef = useRef(null);
  const bayCardRef = useRef(null);
  const bayTargetRef = useRef(null);
  const slotLipRef = useRef(null);
  const laserRef = useRef(null);
  const scanWashRef = useRef(null);
  const flyingRef = useRef(null);
  const dossierRef = useRef(null);
  const dossierCardRef = useRef(null);
  const backBtnRef = useRef(null);
  const btnSelectRef = useRef(null);
  const btnStartRef = useRef(null);
  const ledRefs = useRef([null, null, null, null]);

  const tlRef = useRef(null);
  const geomRef = useRef(null);
  const ejectingRef = useRef(false);
  const mountedRef = useRef(true);
  const phaseRef = useRef('card-selected');
  const handleCloseRef = useRef(null);
  const onStepMemberRef = useRef(onStepMember);
  const onPhaseRef = useRef(onPhaseChange);
  const onMountedRef = useRef(onMounted);
  const initRectRef = useRef(sourceRect);

  onStepMemberRef.current = onStepMember;
  onPhaseRef.current = onPhaseChange;
  onMountedRef.current = onMounted;

  const {
    indexLabel,
    totalLabel,
    cardCode,
    shortName,
    roleCode,
    serialCode,
    deptUpper,
    socials,
  } = useMemo(() => {
    const idxStr = String(memberIndex + 1).padStart(2, '0');
    const code = `TV-26-${member.num || idxStr}`;
    return {
      indexLabel: idxStr,
      totalLabel: String(totalCount).padStart(2, '0'),
      cardCode: code,
      shortName: `(${(member.name || '').split(' ')[0].toUpperCase()})`,
      roleCode: `TV${member.year || '26'}/${idxStr}:0/0 · ${String(member.group || 'CORE').slice(0, 4).toUpperCase()}`,
      serialCode: `No:${String(member.num || memberIndex + 1).replace(/\D/g, '').padStart(7, '0') || '0000001'}`,
      deptUpper: String(member.department || member.group || 'MEMBER').toUpperCase(),
      socials: getSocialEntries(member),
    };
  }, [member, memberIndex, totalCount]);

  const initCodeRef = useRef(cardCode);

  const setStatusTextDirect = useCallback((text) => {
    if (captionTextRef.current && captionTextRef.current.textContent !== text) {
      captionTextRef.current.textContent = text;
    }
  }, []);

  const setLedStatesDirect = useCallback((states) => {
    const nodes = ledRefs.current;
    for (let i = 0; i < 4; i += 1) {
      const node = nodes[i];
      if (!node) continue;
      const st = states[i] || '';
      node.className = st ? `tc-status-led is-${st}` : 'tc-status-led';
    }
  }, []);

  const setConsoleFlag = useCallback((cls, on) => {
    consoleRef.current?.classList.toggle(cls, Boolean(on));
  }, []);

  const setBtnPressedDirect = useCallback((selectOn, startOn) => {
    btnSelectRef.current?.classList.toggle('is-pressed', Boolean(selectOn));
    btnStartRef.current?.classList.toggle('is-pressed', Boolean(startOn));
  }, []);

  const resetHardwareDom = useCallback(() => {
    setStatusTextDirect('CARD SELECTED');
    setLedStatesDirect(INITIAL_LEDS);
    setConsoleFlag('is-powered', false);
    setConsoleFlag('is-reader-lit', false);
    setConsoleFlag('is-slot-lit', false);
    setBtnPressedDirect(false, false);
  }, [setBtnPressedDirect, setConsoleFlag, setLedStatesDirect, setStatusTextDirect]);

  const reportPhase = useCallback((next) => {
    if (!mountedRef.current) return;
    phaseRef.current = next;
    setPhase(next);
    onPhaseRef.current?.(next);
  }, []);

  // Build exact desktop (horizontal side-loader) vs mobile (vertical top-loader) coordinates
  const measureGeometry = useCallback(() => {
    const bayRect = bayCardRef.current?.getBoundingClientRect();
    const lipRect = slotLipRef.current?.getBoundingClientRect();
    const isMobile = window.innerWidth <= 768;

    const w = bayRect?.width || 240;
    const h = bayRect?.height || 310;
    const finalX = bayRect?.left || window.innerWidth * 0.55;
    const finalY = bayRect?.top || window.innerHeight * 0.25;

    // Exact staging coordinate sitting cleanly RIGHT OUTSIDE the slot mouth
    const stageX = isMobile ? finalX : (lipRect ? lipRect.right + 18 : finalX + w + 26);
    const stageY = isMobile ? (lipRect ? lipRect.top - h - 18 : finalY - h - 24) : finalY;

    // Offset inside bayCardRef so the seated card slides along the exact same line
    const slideOffsetX = isMobile ? 0 : stageX - finalX;
    const slideOffsetY = isMobile ? stageY - finalY : 0;

    return {
      isMobile,
      w,
      h,
      finalX,
      finalY,
      stageX,
      stageY,
      slideOffsetX,
      slideOffsetY,
    };
  }, []);

  // Forward Entry Choreography (StrictMode-safe via gsap.context!)
  // idle -> card-selected -> console-entering -> card-inserting -> scanning -> profile-revealed
  useLayoutEffect(() => {
    mountedRef.current = true;
    ejectingRef.current = false;
    resetHardwareDom();

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      gsap.set(backdropRef.current, { opacity: 1 });
      gsap.set(consoleRef.current, { opacity: 0, pointerEvents: 'none' });
      gsap.set(dossierRef.current, { opacity: 1, scale: 1 });
      setConsoleFlag('is-powered', true);
      setConsoleFlag('is-reader-lit', true);
      setConsoleFlag('is-slot-lit', true);
      onMountedRef.current?.();
      reportPhase('profile-revealed');
      requestAnimationFrame(() => backBtnRef.current?.focus());
      return () => {
        mountedRef.current = false;
      };
    }

    const activeCode = initCodeRef.current;
    const ctx = gsap.context(() => {
      const g = measureGeometry();
      geomRef.current = g;
      const flying = flyingRef.current;
      const bayCard = bayCardRef.current;
      const startRect = initRectRef.current || {
        left: window.innerWidth / 2 - 126,
        top: window.innerHeight / 2 - 170,
        width: 252,
        height: 340,
      };

      const uniformScale = Math.min(
        startRect.width / Math.max(1, g.w),
        startRect.height / Math.max(1, g.h)
      );
      const startLeft = startRect.left + (startRect.width - g.w) / 2;
      const startTop = startRect.top + (startRect.height - g.h) / 2;

      // Position elements cleanly at exact Frame 0 coordinates (uniform scale — zero stretching!)
      gsap.set(flying, {
        width: g.w,
        height: g.h,
        x: startLeft,
        y: startTop,
        scaleX: uniformScale,
        scaleY: uniformScale,
        rotateY: 0,
        rotateZ: 0,
        opacity: 1,
      });
      gsap.set(bayCard, {
        x: g.slideOffsetX,
        y: g.slideOffsetY,
        opacity: 0,
      });
      gsap.set(consoleRef.current, {
        x: g.isMobile ? 0 : 120,
        y: g.isMobile ? 90 : 10,
        scale: 0.90,
        rotateY: g.isMobile ? 0 : -14,
        rotateX: g.isMobile ? 10 : 4,
        opacity: 0,
      });
      gsap.set(clampTopRef.current, { x: 0, y: 0 });
      gsap.set(clampBotRef.current, { x: 0, y: 0 });
      gsap.set(captionRef.current, { opacity: 0, y: 12 });
      gsap.set(dossierRef.current, { opacity: 0, scale: 0.92, y: 14 });
      gsap.set(oledContentRef.current, { opacity: 0 });
      gsap.set(progressFillRef.current, { scaleX: 0 });
      gsap.set(laserRef.current, { opacity: 0, y: 0 });
      gsap.set(scanWashRef.current, { opacity: 0 });

      // Notify parent only once Frame 0 flying clone is precisely positioned (zero flash)
      onMountedRef.current?.();

      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
      });
      tlRef.current = tl;

      // Phase A: Card selection — darken stage, lift card forward with crisp 3D depth
      tl.to(backdropRef.current, { opacity: 1, duration: 0.34 }, 0)
        .to(
          flying,
          {
            y: startTop - (g.isMobile ? 18 : 26),
            scaleX: uniformScale * 1.04,
            scaleY: uniformScale * 1.04,
            rotateY: g.isMobile ? 0 : 10,
            rotateZ: g.isMobile ? 0 : -2,
            duration: 0.32,
            ease: 'back.out(1.2)',
          },
          0
        )
        // Phase B: Console arrives from right (or rises smoothly on mobile)
        .call(() => {
          reportPhase('console-entering');
          setStatusTextDirect('INITIALIZING TV-26 READER');
        }, null, 0.24)
        .to(stageGlowRef.current, { opacity: 0.65, scale: 1.0, duration: 0.56 }, 0.24)
        .to(
          consoleRef.current,
          {
            x: 0,
            y: 0,
            scale: 1,
            rotateY: g.isMobile ? 0 : -4,
            rotateX: 0,
            opacity: 1,
            duration: 0.54,
            ease: 'power3.out',
          },
          0.24
        )
        .to(captionRef.current, { opacity: 1, y: 0, duration: 0.32 }, 0.42)
        // Phase C: Flying card aligns cleanly to console slot mouth & hands off to occluded bay card
        .call(() => {
          reportPhase('card-inserting');
          setStatusTextDirect('ALIGNING CARD TO SLOT');
          setConsoleFlag('is-slot-lit', true);
          setLedStatesDirect(['amber', '', '', '']);
        }, null, 0.58)
        .to(
          flying,
          {
            x: g.stageX,
            y: g.stageY,
            scaleX: 1,
            scaleY: 1,
            rotateY: 0,
            rotateZ: 0,
            duration: 0.46,
            ease: 'power2.inOut',
          },
          0.58
        )
        // Recenter console face straight-on as card slips into slot
        .to(
          consoleRef.current,
          {
            rotateY: 0,
            duration: 0.44,
            ease: 'power2.inOut',
          },
          0.62
        )
        // Invisible zero-seam handoff to slot-clipped bayCard underneath front clamp shroud!
        .set(bayCard, { opacity: 1 }, 1.04)
        .set(flying, { opacity: 0 }, 1.04)
        // Physical slide horizontally LEFT (or vertically DOWN on mobile) straight UNDER the metal lip!
        .call(() => {
          setStatusTextDirect('INSERTING CARTRIDGE');
          setConsoleFlag('is-reader-lit', true);
          setLedStatesDirect(['amber', 'cyan', '', '']);
        }, null, 1.05)
        .to(
          bayCard,
          {
            x: 0,
            y: 0,
            duration: 0.50,
            ease: 'power3.inOut',
          },
          1.05
        )
        // Mechanical clamp rails physically slide inward to lock the card tight!
        .to(
          clampTopRef.current,
          g.isMobile ? { x: 8, duration: 0.22, ease: 'power3.out' } : { y: 7, duration: 0.22, ease: 'power3.out' },
          1.50
        )
        .to(
          clampBotRef.current,
          g.isMobile ? { x: -8, duration: 0.22, ease: 'power3.out' } : { y: -7, duration: 0.22, ease: 'power3.out' },
          1.50
        )
        // Phase D: Console powers up, dial rotates, buttons tap, OLED activates, laser scans portrait!
        .call(() => {
          reportPhase('scanning');
          setConsoleFlag('is-powered', true);
          setBtnPressedDirect(false, true);
          setStatusTextDirect(`SCANNING ${activeCode}`);
          setLedStatesDirect(['cyan', 'cyan', 'cyan', '']);
        }, null, 1.56)
        .to(dialKnobRef.current, { rotation: 54, duration: 0.42, ease: 'back.out(1.4)' }, 1.56)
        .to(stageGlowRef.current, { opacity: 1, scale: 1.12, duration: 0.45 }, 1.56)
        .to(oledContentRef.current, { opacity: 1, duration: 0.24 }, 1.62)
        .to(progressFillRef.current, { scaleX: 1, duration: 0.88, ease: 'power1.inOut' }, 1.64)
        .to(scanWashRef.current, { opacity: 0.65, duration: 0.18 }, 1.66)
        .fromTo(
          laserRef.current,
          { opacity: 1, y: 0 },
          { y: g.h * 0.96, duration: 0.50, ease: 'sine.inOut' },
          1.66
        )
        .to(laserRef.current, { y: 0, duration: 0.36, ease: 'sine.inOut' }, 2.16)
        .to(laserRef.current, { opacity: 0, duration: 0.12 }, 2.48)
        .to(scanWashRef.current, { opacity: 0, duration: 0.20 }, 2.48)
        // Lock confirmed pulse!
        .call(() => {
          setBtnPressedDirect(false, false);
          setStatusTextDirect('ACCESS GRANTED · UNLOCKING');
          setLedStatesDirect(['white', 'white', 'cyan', 'cyan']);
        }, null, 2.48)
        // Phase E: Console expands seamlessly into full character dossier!
        .to(captionRef.current, { opacity: 0, y: 10, duration: 0.20 }, 2.66)
        .to(
          consoleRef.current,
          {
            scale: 1.16,
            opacity: 0,
            duration: 0.38,
            ease: 'power2.inOut',
          },
          2.68
        )
        .to(stageGlowRef.current, { opacity: 0.35, duration: 0.38 }, 2.68)
        .to(
          dossierRef.current,
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.44,
            ease: 'power3.out',
          },
          2.78
        )
        .call(() => {
          reportPhase('profile-revealed');
          requestAnimationFrame(() => backBtnRef.current?.focus());
        }, null, 3.04);
    });

    return () => {
      mountedRef.current = false;
      if (tlRef.current) {
        tlRef.current.kill();
        tlRef.current = null;
      }
      ctx.revert();
      resetHardwareDom();
    };
  }, [
    measureGeometry,
    reportPhase,
    resetHardwareDom,
    setBtnPressedDirect,
    setConsoleFlag,
    setLedStatesDirect,
    setStatusTextDirect,
  ]);

  // Pause active GSAP timeline while tab is hidden
  useEffect(() => {
    let pausedByVisibility = false;
    const onVisibility = () => {
      const tl = tlRef.current;
      if (!tl) return;
      if (document.hidden) {
        if (tl.isActive?.()) {
          pausedByVisibility = true;
          tl.pause();
        }
      } else if (pausedByVisibility) {
        pausedByVisibility = false;
        tl.resume();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Reverse Eject Sequence: profile-revealed -> ejecting -> idle
  const handleClose = useCallback(() => {
    if (ejectingRef.current) return;
    const currentPhase = phaseRef.current;
    if (
      currentPhase === 'card-selected' ||
      currentPhase === 'console-entering' ||
      currentPhase === 'card-inserting' ||
      currentPhase === 'scanning'
    ) {
      // Allow immediate safe cancel/exit if user presses Escape mid-sequence
      tlRef.current?.kill();
      ejectingRef.current = true;
      tlRef.current = gsap.to(
        [
          backdropRef.current,
          stageGlowRef.current,
          consoleRef.current,
          flyingRef.current,
          captionRef.current,
          dossierRef.current,
        ],
        {
          opacity: 0,
          duration: 0.22,
          ease: 'power2.in',
          onComplete: () => {
            if (mountedRef.current) onCompleteClose();
          },
        }
      );
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      ejectingRef.current = true;
      onCompleteClose();
      return;
    }

    ejectingRef.current = true;
    tlRef.current?.kill();
    reportPhase('ejecting');
    setStatusTextDirect('EJECTING CARTRIDGE');
    setBtnPressedDirect(true, false);

    // Reset console transform momentarily so eject slot rect is unscaled & exact
    gsap.set(consoleRef.current, { scale: 1, x: 0, y: 0, rotateY: 0, rotateX: 0 });
    const g = measureGeometry();
    const targetRect = getReturnRect?.() || sourceRect || {
      left: window.innerWidth / 2 - 126,
      top: window.innerHeight / 2 - 170,
      width: 252,
      height: 340,
    };
    const endScaleX = targetRect.width / Math.max(1, g.w);
    const endScaleY = targetRect.height / Math.max(1, g.h);
    const endLeft = targetRect.left + (targetRect.width - g.w) / 2;
    const endTop = targetRect.top + (targetRect.height - g.h) / 2;

    const tl = gsap.timeline({
      onComplete: () => {
        if (mountedRef.current) onCompleteClose();
      },
    });
    tlRef.current = tl;

    // 1) Dossier collapses cleanly back into the console
    tl.to(dossierRef.current, { opacity: 0, scale: 0.94, y: 12, duration: 0.24, ease: 'power2.in' }, 0)
      .set(bayCardRef.current, { x: 0, y: 0, opacity: 1 }, 0.14)
      .fromTo(
        consoleRef.current,
        { scale: 1.08, opacity: 0, x: 0, y: 0, rotateY: 0 },
        { scale: 1, opacity: 1, duration: 0.30, ease: 'power3.out' },
        0.14
      )
      .to(captionRef.current, { opacity: 1, y: 0, duration: 0.20 }, 0.22)
      // 2) Power down indicators, release dial & unclamp rails
      .call(() => {
        setConsoleFlag('is-powered', false);
        setLedStatesDirect(['amber', '', '', '']);
      }, null, 0.34)
      .to(oledContentRef.current, { opacity: 0, duration: 0.18 }, 0.34)
      .to(dialKnobRef.current, { rotation: 0, duration: 0.26, ease: 'power2.out' }, 0.34)
      .to([clampTopRef.current, clampBotRef.current], { x: 0, y: 0, duration: 0.18, ease: 'power2.out' }, 0.36)
      // 3) Card physically slides OUT of the slot mouth
      .to(
        bayCardRef.current,
        {
          x: g.slideOffsetX,
          y: g.slideOffsetY,
          duration: 0.34,
          ease: 'power3.inOut',
        },
        0.46
      )
      .call(() => {
        setConsoleFlag('is-reader-lit', false);
        setConsoleFlag('is-slot-lit', false);
        setBtnPressedDirect(false, false);
        setLedStatesDirect(['red', '', '', '']);
      }, null, 0.72)
      // Zero-seam handoff back to flying card -> glides home to carousel slot!
      .set(
        flyingRef.current,
        {
          width: g.w,
          height: g.h,
          x: g.stageX,
          y: g.stageY,
          scaleX: 1,
          scaleY: 1,
          rotateY: 0,
          rotateZ: 0,
          opacity: 1,
        },
        0.80
      )
      .set(bayCardRef.current, { opacity: 0 }, 0.80)
      .to(captionRef.current, { opacity: 0, y: 8, duration: 0.16 }, 0.80)
      .to(
        consoleRef.current,
        {
          x: g.isMobile ? 0 : -80,
          y: g.isMobile ? 70 : 0,
          scale: 0.9,
          opacity: 0,
          duration: 0.32,
          ease: 'power2.in',
        },
        0.82
      )
      .to(
        flyingRef.current,
        {
          x: endLeft,
          y: endTop,
          scaleX: endScaleX,
          scaleY: endScaleY,
          rotateY: 0,
          rotateZ: 0,
          duration: 0.44,
          ease: 'power3.inOut',
        },
        0.82
      )
      .to([backdropRef.current, stageGlowRef.current], { opacity: 0, duration: 0.34, ease: 'power2.in' }, 0.92)
      .set(flyingRef.current, { opacity: 0 }, 1.26);
  }, [
    getReturnRect,
    measureGeometry,
    onCompleteClose,
    reportPhase,
    setBtnPressedDirect,
    setConsoleFlag,
    setLedStatesDirect,
    setStatusTextDirect,
    sourceRect,
  ]);

  handleCloseRef.current = handleClose;

  // Bind keyboard navigation once via refs
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCloseRef.current?.();
      } else if (e.key === 'ArrowRight' && phaseRef.current === 'profile-revealed') {
        onStepMemberRef.current?.(1);
      } else if (e.key === 'ArrowLeft' && phaseRef.current === 'profile-revealed') {
        onStepMemberRef.current?.(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Subtle reveal animation when stepping prev/next inside dossier
  useEffect(() => {
    if (phase !== 'profile-revealed' || !dossierCardRef.current) return;
    gsap.fromTo(
      dossierCardRef.current,
      { opacity: 0.65, y: 8 },
      { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' }
    );
  }, [member.id, phase]);

  const handlePortalWheel = useCallback((e) => {
    if (phaseRef.current !== 'profile-revealed') e.preventDefault();
  }, []);

  const handleBackdropClick = useCallback(() => {
    if (phaseRef.current === 'profile-revealed') handleCloseRef.current?.();
  }, []);

  const handleDossierWrapClick = useCallback((e) => {
    if (e.target === e.currentTarget && phaseRef.current === 'profile-revealed') {
      handleCloseRef.current?.();
    }
  }, []);

  const handlePrevClick = useCallback(() => onStepMemberRef.current?.(-1), []);
  const handleNextClick = useCallback(() => onStepMemberRef.current?.(1), []);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="tc-portal"
      id="teamCandidatePage"
      role="dialog"
      aria-modal="true"
      aria-labelledby="candidateProfileName"
      data-lenis-prevent
      data-phase={phase}
      onWheel={handlePortalWheel}
    >
      <div
        className="tc-backdrop"
        ref={backdropRef}
        onClick={handleBackdropClick}
      />
      <div className="tc-stage-glow" ref={stageGlowRef} aria-hidden="true" />

      {/* ============================================================
          TV-26 ARC-DECK MECHANICAL CARD SCANNER
          ============================================================ */}
      <div className="tc-console-wrap" aria-hidden={phase === 'profile-revealed'}>
        <div className="tc-console" ref={consoleRef}>
          {/* Braided left-side armored cables */}
          {SIDE_CABLES_SVG}

          {/* Top & Bottom (or Left & Right on mobile) Armored Clamp Brackets */}
          <div className="tc-clamp tc-clamp--top" ref={clampTopRef}>
            <span className="tc-clamp-rib" />
            <span className="tc-clamp-engrave">Technovation</span>
            <span className="tc-clamp-rib" />
          </div>
          <div className="tc-clamp tc-clamp--bot" ref={clampBotRef}>
            <span className="tc-clamp-rib" />
            <span className="tc-clamp-engrave">Archive · 2026</span>
            <span className="tc-clamp-rib" />
          </div>

          <div className="tc-chassis">
            {/* Machined corner socket screws */}
            <span className="tc-screw tc-screw--tl" aria-hidden="true" />
            <span className="tc-screw tc-screw--bl" aria-hidden="true" />
            <span className="tc-screw tc-screw--tr" aria-hidden="true" />
            <span className="tc-screw tc-screw--br" aria-hidden="true" />
            <span className="tc-screw tc-screw--ml" aria-hidden="true" />
            <span className="tc-screw tc-screw--mbl" aria-hidden="true" />

            {/* Left Control Module */}
            <div className="tc-left-deck">
              <div className="tc-brand-engrave">TV-26</div>

              <div>
                <div className="tc-oled-bezel">
                  <div className="tc-oled-screen">
                    <div className="tc-oled-content" ref={oledContentRef}>
                      {member.photo ? (
                        <img
                          src={member.photo}
                          alt=""
                          className="tc-oled-photo"
                          decoding="async"
                        />
                      ) : (
                        <TeamAvatar member={member} />
                      )}
                      <div className="tc-oled-grid" />
                      <div className="tc-oled-vignette" />
                      <div className="tc-oled-hud">
                        <span className="tc-oled-readout">{cardCode}</span>
                        <span className="tc-oled-progress">
                          <span className="tc-oled-progress-fill" ref={progressFillRef} />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                {VENT_SLITS}
                <div className="tc-model-label">Member Scanner</div>
              </div>

              <div className="tc-deck-controls">
                <div className="tc-buttons-row">
                  <div className="tc-hw-btn" ref={btnSelectRef}>
                    <span className="tc-hw-cap" />
                    <span className="tc-hw-lbl">EJECT</span>
                  </div>
                  <div className="tc-hw-btn" ref={btnStartRef}>
                    <span className="tc-hw-cap" />
                    <span className="tc-hw-lbl">SCAN</span>
                  </div>
                </div>

                <div className="tc-dial-row">
                  <div className="tc-dial-well">
                    <div className="tc-dial-knob" ref={dialKnobRef}>
                      <span className="tc-dial-tick" />
                    </div>
                  </div>

                  <div className="tc-status-strip">
                    {INITIAL_LEDS.map((st, idx) => (
                      <span
                        key={idx}
                        ref={(el) => {
                          ledRefs.current[idx] = el;
                        }}
                        className={`tc-status-led${st ? ` is-${st}` : ''}`}
                      />
                    ))}
                    <span className="tc-status-tag">STATUS</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Multi-Plane Card Insertion Bay */}
            <div className="tc-right-bay">
              <div className="tc-frame-rail tc-frame-rail--top" aria-hidden="true" />
              <div className="tc-frame-rail tc-frame-rail--bot" aria-hidden="true" />

              <div className="tc-bay-cavity">
                {/* Back Optical Sensor Array (visible BEFORE card slides in) */}
                {OPT_PADS}
                <div className="tc-bay-lens" aria-hidden="true" />
                {GOLD_PINS}

                {/* Slot-clipped card track (card enters physically UNDER the raised slot lip!) */}
                <div className="tc-card-clip">
                  <div className="tc-bay-slot-inner">
                    <div className="tc-bay-card" ref={bayCardRef}>
                      <CardFace member={member} indexLabel={indexLabel} />
                      <div className="tc-scan-wash" ref={scanWashRef} />
                      <div className="tc-scan-laser" ref={laserRef} />
                    </div>
                  </div>
                </div>

                {/* Exact slot target marker */}
                <div className="tc-slot-target" ref={bayTargetRef} aria-hidden="true" />

                {/* Front Raised Metallic Slot Mouth Lip */}
                <div className="tc-slot-lip" ref={slotLipRef} aria-hidden="true">
                  <span className="tc-slot-seam" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Status Caption */}
      <div className="tc-console-caption" ref={captionRef} aria-live="polite">
        <span className="tc-caption-dot" aria-hidden="true" />
        <span ref={captionTextRef}>CARD SELECTED</span>
      </div>

      {/* Free-flying Card Clone (seamless zero-gap handoff into tc-bay-card at slot mouth) */}
      <div className="tc-flying-card" ref={flyingRef} aria-hidden="true">
        <CardFace member={member} indexLabel={indexLabel} />
      </div>

      {/* ============================================================
          UNLOCKED LARGE CHARACTER DOSSIER
          ============================================================ */}
      <div
        className={`tc-dossier-wrap${phase === 'profile-revealed' ? ' is-interactive' : ''}`}
        ref={dossierRef}
        onClick={handleDossierWrapClick}
      >
        <div className="tc-dossier-shell">
          <header className="tc-dossier-topbar">
            <button
              ref={backBtnRef}
              type="button"
              className="tc-dossier-back"
              aria-label="Eject card and return to exhibition"
              onClick={handleClose}
            >
              {BACK_ARROW_ICON}
              <span>Eject &amp; Return</span>
            </button>

            <div className="tc-dossier-nav">
              <button
                type="button"
                className="tc-dossier-step"
                aria-label="Previous team member"
                onClick={handlePrevClick}
              >
                {PREV_ARROW_ICON}
              </button>
              <span className="tc-dossier-counter">
                {indexLabel} / {totalLabel}
              </span>
              <button
                type="button"
                className="tc-dossier-step"
                aria-label="Next team member"
                onClick={handleNextClick}
              >
                {NEXT_ARROW_ICON}
              </button>
            </div>
          </header>

          <article className="tc-dossier-card" ref={dossierCardRef}>
            <div className="tc-dossier-portrait-col">
              <div className="tc-dossier-portrait-frame">
                <div className="tc-frame-side-fin" aria-hidden="true" />
                <div className="tc-frame-edge-glow tc-frame-edge-glow--left" aria-hidden="true" />
                <div className="tc-frame-edge-glow tc-frame-edge-glow--bottom" aria-hidden="true" />

                <div className="tc-frame-header">
                  <div className="tc-frame-brand">
                    <span className="tc-frame-tag">#{member.department || member.group}</span>
                    <span className="tc-frame-subtag">TECHNOVATION · {cardCode}</span>
                  </div>
                  {FRAME_LOUVERS}
                </div>

                <div className="tc-dossier-portrait-well">
                  <div className="tc-frame-halftone" aria-hidden="true" />
                  {member.photo ? (
                    <img
                      src={member.photo}
                      alt={member.name}
                      className="tc-dossier-photo"
                      decoding="async"
                      width="560"
                      height="680"
                    />
                  ) : (
                    <TeamAvatar member={member} />
                  )}
                </div>

                <div className="tc-frame-plate">
                  {FRAME_LED_STRIP}

                  <div className="tc-frame-plate-main">
                    <div className="tc-frame-plate-top">
                      <span className="tc-frame-shortname">{shortName}</span>
                      <div className="tc-frame-role-block">
                        <span className="tc-frame-role">{member.role}</span>
                        <span className="tc-frame-role-code">{roleCode}</span>
                      </div>
                    </div>

                    <div className="tc-frame-dotted-line" aria-hidden="true" />

                    <div className="tc-frame-telemetry">
                      <span className="tc-frame-telemetry-strong">
                        TECHNOVATION [TV] %100 · {member.year || '2026'}
                      </span>
                      <span>
                        AUTHENTICATED // ID: {cardCode}
                      </span>
                      <span className="tc-frame-telemetry-micro">
                        VERIFIED: {deptUpper} · BATCH {member.year || '2026'}
                      </span>
                    </div>
                  </div>

                  <div className="tc-frame-serial-col">
                    <span className="tc-frame-serial">{serialCode}</span>
                    <div className="tc-frame-sigil" aria-hidden="true">
                      {FRAME_SIGIL_SVG}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="tc-dossier-info-col">
              <div className="tc-dossier-badge-row">
                <span className="tc-dossier-dept-pill">
                  {member.department || member.group}
                </span>
                {member.group && member.group !== member.department && (
                  <span className="tc-dossier-group-pill">
                    {member.group}
                  </span>
                )}
              </div>

              <h2 className="tc-dossier-name" id="candidateProfileName">
                {member.name}
              </h2>
              <p className="tc-dossier-role">{member.role}</p>

              <div className="tc-dossier-divider" aria-hidden="true" />

              <p className="tc-dossier-bio">{member.bio}</p>

              <dl className="tc-dossier-specs">
                <div className="tc-dossier-spec">
                  <dt>ID NUMBER</dt>
                  <dd>{cardCode}</dd>
                </div>
                <div className="tc-dossier-spec">
                  <dt>DEPARTMENT</dt>
                  <dd>{member.department || member.group}</dd>
                </div>
                <div className="tc-dossier-spec">
                  <dt>DESIGNATION</dt>
                  <dd>{member.role}</dd>
                </div>
                <div className="tc-dossier-spec">
                  <dt>BATCH</dt>
                  <dd>{member.year || '2026'}</dd>
                </div>
              </dl>

              {socials.length > 0 && (
                <div className="tc-dossier-socials" aria-label="Member social links">
                  {socials.map((s) => (
                    <a
                      key={s.label}
                      href={s.url}
                      target={s.url.startsWith('mailto:') ? undefined : '_blank'}
                      rel={s.url.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                      className="tc-dossier-social-link"
                    >
                      {s.label} ↗
                    </a>
                  ))}
                </div>
              )}

              <div className="tc-dossier-footer">
                {DOSSIER_BARCODE_SVG}
                <span className="tc-dossier-footer-label">
                  THE NETWORKING CLUB · ARCHIVE
                </span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default memo(TeamConsoleScanner);
