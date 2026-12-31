import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import TeamAvatar from './TeamAvatar';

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

function CardFace({ member, indexLabel }) {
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
}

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
 */
export default function TeamConsoleScanner({
  member,
  memberIndex,
  totalCount,
  sourceRect,
  getReturnRect,
  onStepMember,
  onPhaseChange,
  onCompleteClose,
}) {
  const [phase, setPhase] = useState('card-selected');
  const [statusText, setStatusText] = useState('CARD SELECTED');
  const [ledStates, setLedStates] = useState(['red', '', '', '']);
  const [powered, setPowered] = useState(false);
  const [readerLit, setReaderLit] = useState(false);
  const [slotLit, setSlotLit] = useState(false);
  const [btnPressed, setBtnPressed] = useState({ select: false, start: false });

  const backdropRef = useRef(null);
  const stageGlowRef = useRef(null);
  const consoleRef = useRef(null);
  const clampTopRef = useRef(null);
  const clampBotRef = useRef(null);
  const dialKnobRef = useRef(null);
  const oledContentRef = useRef(null);
  const progressFillRef = useRef(null);
  const captionRef = useRef(null);
  const bayCardRef = useRef(null);
  const bayTargetRef = useRef(null);
  const slotLipRef = useRef(null);
  const laserRef = useRef(null);
  const scanWashRef = useRef(null);
  const flyingRef = useRef(null);
  const dossierRef = useRef(null);
  const dossierCardRef = useRef(null);
  const backBtnRef = useRef(null);

  const tlRef = useRef(null);
  const geomRef = useRef(null);
  const ejectingRef = useRef(false);
  const mountedRef = useRef(true);
  const dossierHoverRafRef = useRef(0);
  const dossierTargetRef = useRef({ mx: 82, my: 20, tx: 0, ty: 0, px: 0, py: 0 });
  const dossierCurrentRef = useRef({ mx: 82, my: 20, tx: 0, ty: 0, px: 0, py: 0 });
  const cardCode = `TV-26-${member.num || String(memberIndex + 1).padStart(2, '0')}`;
  const indexLabel = String(memberIndex + 1).padStart(2, '0');
  const socials = getSocialEntries(member);
  const initRectRef = useRef(sourceRect);
  const initCodeRef = useRef(cardCode);
  const onPhaseRef = useRef(onPhaseChange);
  onPhaseRef.current = onPhaseChange;

  const reportPhase = useCallback((next) => {
    if (!mountedRef.current) return;
    setPhase(next);
    onPhaseRef.current?.(next);
  }, []);

  // Smooth spring-lerp rAF loop for the dossier card spotlight, 3D tilt, and badge parallax
  const kickDossierMotion = useCallback(() => {
    if (dossierHoverRafRef.current) return;
    const step = () => {
      const card = dossierCardRef.current;
      if (!card) {
        dossierHoverRafRef.current = 0;
        return;
      }
      const cur = dossierCurrentRef.current;
      const tgt = dossierTargetRef.current;
      const k = 0.11; // smooth responsive easing
      cur.mx += (tgt.mx - cur.mx) * k;
      cur.my += (tgt.my - cur.my) * k;
      cur.tx += (tgt.tx - cur.tx) * k;
      cur.ty += (tgt.ty - cur.ty) * k;
      cur.px += (tgt.px - cur.px) * k;
      cur.py += (tgt.py - cur.py) * k;

      card.style.setProperty('--mx', `${cur.mx.toFixed(2)}%`);
      card.style.setProperty('--my', `${cur.my.toFixed(2)}%`);
      card.style.setProperty('--tilt-x', `${cur.tx.toFixed(3)}deg`);
      card.style.setProperty('--tilt-y', `${cur.ty.toFixed(3)}deg`);
      card.style.setProperty('--px', `${cur.px.toFixed(2)}px`);
      card.style.setProperty('--py', `${cur.py.toFixed(2)}px`);

      const settled =
        Math.abs(tgt.mx - cur.mx) < 0.08 &&
        Math.abs(tgt.my - cur.my) < 0.08 &&
        Math.abs(tgt.tx - cur.tx) < 0.01 &&
        Math.abs(tgt.ty - cur.ty) < 0.01 &&
        Math.abs(tgt.px - cur.px) < 0.04 &&
        Math.abs(tgt.py - cur.py) < 0.04;

      if (settled) {
        dossierHoverRafRef.current = 0;
        return;
      }
      dossierHoverRafRef.current = requestAnimationFrame(step);
    };
    dossierHoverRafRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => () => {
    if (dossierHoverRafRef.current) {
      cancelAnimationFrame(dossierHoverRafRef.current);
      dossierHoverRafRef.current = 0;
    }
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

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      gsap.set(backdropRef.current, { opacity: 1 });
      gsap.set(consoleRef.current, { opacity: 0, pointerEvents: 'none' });
      gsap.set(dossierRef.current, { opacity: 1, scale: 1 });
      setPowered(true);
      setReaderLit(true);
      setSlotLit(true);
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
          setStatusText('INITIALIZING TV-26 READER');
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
          setStatusText('ALIGNING CARD TO SLOT');
          setSlotLit(true);
          setLedStates(['amber', '', '', '']);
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
          setStatusText('INSERTING CARTRIDGE');
          setReaderLit(true);
          setLedStates(['amber', 'cyan', '', '']);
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
          setPowered(true);
          setBtnPressed({ select: false, start: true });
          setStatusText(`SCANNING ${activeCode}`);
          setLedStates(['cyan', 'cyan', 'cyan', '']);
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
          setBtnPressed({ select: false, start: false });
          setStatusText('ACCESS GRANTED · UNLOCKING');
          setLedStates(['white', 'white', 'cyan', 'cyan']);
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
      ctx.revert();
    };
  }, [measureGeometry, reportPhase]);

  // Reverse Eject Sequence: profile-revealed -> ejecting -> idle
  const handleClose = useCallback(() => {
    if (ejectingRef.current) return;
    if (phase === 'card-selected' || phase === 'console-entering' || phase === 'card-inserting' || phase === 'scanning') {
      // Allow immediate safe cancel/exit if user presses Escape mid-sequence
      tlRef.current?.kill();
      ejectingRef.current = true;
      gsap.to([backdropRef.current, stageGlowRef.current, consoleRef.current, flyingRef.current, captionRef.current, dossierRef.current], {
        opacity: 0,
        duration: 0.22,
        ease: 'power2.in',
        onComplete: () => onCompleteClose(),
      });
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
    setStatusText('EJECTING CARTRIDGE');
    setBtnPressed({ select: true, start: false });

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
        setPowered(false);
        setLedStates(['amber', '', '', '']);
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
        setReaderLit(false);
        setSlotLit(false);
        setBtnPressed({ select: false, start: false });
        setLedStates(['red', '', '', '']);
      }, null, 0.72)
      // Zero-seam handoff back to flying card -> glides home to carousel slot!
      .set(flyingRef.current, {
        width: g.w,
        height: g.h,
        x: g.stageX,
        y: g.stageY,
        scaleX: 1,
        scaleY: 1,
        rotateY: 0,
        rotateZ: 0,
        opacity: 1,
      }, 0.80)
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
  }, [getReturnRect, measureGeometry, onCompleteClose, phase, reportPhase, sourceRect]);

  // Keyboard navigation & focus management
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      } else if (e.key === 'ArrowRight' && phase === 'profile-revealed') {
        onStepMember?.(1);
      } else if (e.key === 'ArrowLeft' && phase === 'profile-revealed') {
        onStepMember?.(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleClose, onStepMember, phase]);

  // Subtle reveal animation when stepping prev/next inside dossier
  useEffect(() => {
    if (phase !== 'profile-revealed' || !dossierCardRef.current) return;
    gsap.fromTo(
      dossierCardRef.current,
      { opacity: 0.65, y: 8 },
      { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' }
    );
  }, [member.id, phase]);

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
      onWheel={(e) => {
        if (phase !== 'profile-revealed') e.preventDefault();
      }}
    >
      <div
        className="tc-backdrop"
        ref={backdropRef}
        onClick={() => {
          if (phase === 'profile-revealed') handleClose();
        }}
      />
      <div className="tc-stage-glow" ref={stageGlowRef} aria-hidden="true" />

      {/* ============================================================
          TV-26 ARC-DECK MECHANICAL CARD SCANNER
          ============================================================ */}
      <div className="tc-console-wrap" aria-hidden={phase === 'profile-revealed'}>
        <div
          className={`tc-console${powered ? ' is-powered' : ''}${readerLit ? ' is-reader-lit' : ''}${slotLit ? ' is-slot-lit' : ''}`}
          ref={consoleRef}
        >
          {/* Braided left-side armored cables */}
          <svg className="tc-side-cables" viewBox="0 0 44 360" fill="none" aria-hidden="true">
            <path d="M40 32 C10 56, 8 118, 40 144" stroke="#181c24" strokeWidth="9" strokeLinecap="round" />
            <path d="M40 32 C10 56, 8 118, 40 144" stroke="#475569" strokeWidth="2.5" strokeDasharray="4 6" strokeLinecap="round" />
            <path d="M40 198 C6 226, 6 286, 40 318" stroke="#141820" strokeWidth="7" strokeLinecap="round" />
            <path d="M40 198 C6 226, 6 286, 40 318" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="1.5" strokeLinecap="round" />
          </svg>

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
                        <img src={member.photo} alt="" className="tc-oled-photo" />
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
                <div className="tc-vents" aria-hidden="true">
                  <span /><span /><span /><span />
                </div>
                <div className="tc-model-label">Member Scanner</div>
              </div>

              <div className="tc-deck-controls">
                <div className="tc-buttons-row">
                  <div className={`tc-hw-btn${btnPressed.select ? ' is-pressed' : ''}`}>
                    <span className="tc-hw-cap" />
                    <span className="tc-hw-lbl">EJECT</span>
                  </div>
                  <div className={`tc-hw-btn${btnPressed.start ? ' is-pressed' : ''}`}>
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
                    {ledStates.map((st, idx) => (
                      <span
                        key={idx}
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
                <div className="tc-bay-back" aria-hidden="true">
                  <span className="tc-opt-pad" />
                  <span className="tc-opt-pad" />
                  <span className="tc-opt-pad" />
                  <span className="tc-opt-pad" />
                </div>
                <div className="tc-bay-lens" aria-hidden="true" />
                <div className="tc-gold-pins" aria-hidden="true">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <span key={i} />
                  ))}
                </div>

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
        <span>{statusText}</span>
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
        onClick={(e) => {
          if (e.target === e.currentTarget && phase === 'profile-revealed') {
            handleClose();
          }
        }}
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
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5M11 18l-6-6 6-6" />
              </svg>
              <span>Eject &amp; Return</span>
            </button>

            <div className="tc-dossier-nav">
              <button
                type="button"
                className="tc-dossier-step"
                aria-label="Previous team member"
                onClick={() => onStepMember?.(-1)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <span className="tc-dossier-counter">
                {String(memberIndex + 1).padStart(2, '0')} / {String(totalCount).padStart(2, '0')}
              </span>
              <button
                type="button"
                className="tc-dossier-step"
                aria-label="Next team member"
                onClick={() => onStepMember?.(1)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            </div>
          </header>

          <article
            className={`tc-dossier-card${member.favoriteCharacterImage ? ' has-favorite-avatar' : ''}`}
            ref={dossierCardRef}
            onPointerMove={(e) => {
              const card = dossierCardRef.current;
              if (!card) return;
              const rect = card.getBoundingClientRect();
              const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
              const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
              dossierTargetRef.current = {
                mx: nx * 100,
                my: ny * 100,
                tx: (0.5 - ny) * 2.6,
                ty: (nx - 0.5) * 3.0,
                px: (nx - 0.5) * 14,
                py: (ny - 0.5) * 10,
              };
              kickDossierMotion();
            }}
            onPointerLeave={() => {
              dossierTargetRef.current = { mx: 82, my: 20, tx: 0, ty: 0, px: 0, py: 0 };
              kickDossierMotion();
            }}
          >
            <div className="tc-dossier-ring-inner" aria-hidden="true" />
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
                  <div className="tc-frame-louvers" aria-hidden="true">
                    <span /><span /><span /><span /><span />
                    <span /><span /><span /><span /><span />
                  </div>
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
                  <div className="tc-frame-led-strip" aria-hidden="true">
                    <span /><span /><span /><span /><span />
                    <span /><span /><span /><span /><span />
                    <span /><span />
                  </div>

                  <div className="tc-frame-plate-main">
                    <div className="tc-frame-plate-top">
                      <span className="tc-frame-shortname">
                        ({(member.name || '').split(' ')[0].toUpperCase()})
                      </span>
                      <div className="tc-frame-role-block">
                        <span className="tc-frame-role">{member.role}</span>
                        <span className="tc-frame-role-code">
                          TV{member.year || '26'}/{String(memberIndex + 1).padStart(2, '0')}:0/0 · {String(member.group || 'CORE').slice(0, 4).toUpperCase()}
                        </span>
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
                        VERIFIED: {String(member.department || member.group || 'MEMBER').toUpperCase()} · BATCH {member.year || '2026'}
                      </span>
                    </div>
                  </div>

                  <div className="tc-frame-serial-col">
                    <span className="tc-frame-serial">
                      No:{String(member.num || memberIndex + 1).replace(/\D/g, '').padStart(7, '0') || '0000001'}
                    </span>
                    <div className="tc-frame-sigil" aria-hidden="true">
                      <svg viewBox="0 0 40 40" fill="none">
                        <rect x="2" y="2" width="36" height="36" rx="2" fill="#181b20" stroke="#7f8791" strokeWidth="1.2" />
                        <path d="M8 8L20 18L32 8M8 32L20 22L32 32M12 6V34M28 6V34M6 20H34" stroke="#b8c0c9" strokeWidth="1.4" opacity="0.85" />
                        <polygon points="20,12 26,20 20,28 14,20" fill="#2c313a" stroke="#e2e8f0" strokeWidth="1.2" />
                        <circle cx="20" cy="20" r="2.5" fill="#e2e8f0" />
                      </svg>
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

              <p className="tc-dossier-greeting">Hello, I&apos;m</p>
              <h2 className="tc-dossier-name" id="candidateProfileName">
                {member.name}
              </h2>
              <p className="tc-dossier-role-line">
                <span className="tc-dossier-role-prefix">And I&apos;m a </span>
                <span className="tc-dossier-role">{member.role}</span>
                <span className="tc-dossier-cursor" aria-hidden="true">|</span>
              </p>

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
                <svg className="tc-dossier-barcode" viewBox="0 0 140 22" aria-hidden="true">
                  <path
                    d="M2 0h3v22H2zm5 0h1v22H7zm3 0h4v22h-4zm6 0h2v22h-2zm4 0h1v22h-1zm3 0h5v22h-5zm7 0h2v22h-2zm4 0h3v22h-3zm5 0h1v22h-1zm3 0h4v22h-4zm6 0h2v22h-2zm4 0h3v22h-3zm5 0h1v22h-1zm3 0h2v22h-2zm4 0h5v22h-5zm7 0h2v22h-2zm4 0h1v22h-1zm3 0h4v22h-4zm6 0h2v22h-2zm4 0h3v22h-3zm5 0h2v22h-2zm4 0h4v22h-4zm6 0h1v22h-1zm3 0h3v22h-3zm5 0h2v22h-2z"
                    fill="currentColor"
                  />
                </svg>
                <span className="tc-dossier-footer-label">
                  THE NETWORKING CLUB · ARCHIVE
                </span>
              </div>
            </div>
            {member.favoriteCharacterImage && (
              <div className="tc-dossier-favorite-avatar" aria-label={`Favorite character: ${member.favoriteCharacter}`}>
                <div className="tc-dossier-favorite-avatar-glow" aria-hidden="true" />
                <img
                  src={member.favoriteCharacterImage}
                  alt={member.favoriteCharacter}
                  className="tc-dossier-favorite-avatar-image"
                />
              </div>
            )}
          </article>
        </div>
      </div>
    </div>,
    document.body
  );
}
