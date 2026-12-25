import { useEffect, useRef } from 'react';
import { isLowEndDevice } from '../../utils/device';

/**
 * Minimalistic futuristic corridor backdrop with subtle cursor parallax
 * and lightweight atmospheric light-shaft motes on desktop GPUs.
 */
export default function FuturisticWorldCanvas() {
  const bgImgRef = useRef(null);
  const dustCanvasRef = useRef(null);

  useEffect(() => {
    const bgImg = bgImgRef.current;
    const canvas = dustCanvasRef.current;
    const mainSite = document.getElementById('mainSite');
    if (!bgImg || !canvas || !mainSite) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const disableCanvasAnim = reducedMotion || isLowEndDevice() || window.innerWidth <= 900;
    if (disableCanvasAnim) {
      return undefined;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const pointer = {
      tx: 0,
      ty: 0,
      cx: 0,
      cy: 0,
      px: 0,
      py: 0,
      cpx: 0,
      cpy: 0,
      active: 0,
      cActive: 0,
    };
    let rafId = 0;
    let isInView = true;
    let isHeroVisible = mainSite.classList.contains('is-revealed');
    let w = 1;
    let h = 1;
    let dpr = 1;

    const motes = Array.from({ length: 32 }, () => {
      const far = Math.random() > 0.48;
      return {
        x: 0.08 + Math.random() * 0.84,
        y: Math.random(),
        r: far ? 0.55 + Math.random() * 0.95 : 1.0 + Math.random() * 1.65,
        vy: (far ? 0.006 : 0.014) + Math.random() * 0.016,
        vx: (Math.random() - 0.5) * 0.007,
        phase: Math.random() * Math.PI * 2,
        warm: !far || Math.random() > 0.42,
        far,
      };
    });

    const shafts = [
      { xFrac: 0.24, width: 0.16, tilt: 0.26, speed: 0.22, phase: 0.4, warm: true },
      { xFrac: 0.49, width: 0.22, tilt: 0.08, speed: 0.17, phase: 1.9, warm: true },
      { xFrac: 0.72, width: 0.18, tilt: -0.22, speed: 0.2, phase: 3.3, warm: false },
      { xFrac: 0.86, width: 0.13, tilt: -0.3, speed: 0.26, phase: 4.8, warm: true },
    ];

    function resize() {
      const rect = mainSite.getBoundingClientRect();
      w = Math.max(1, rect.width || window.innerWidth);
      h = Math.max(1, rect.height || window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function onPointerMove(e) {
      const rect = mainSite.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      pointer.tx = (lx / Math.max(1, rect.width) - 0.5) * 2;
      pointer.ty = (ly / Math.max(1, rect.height) - 0.5) * 2;
      pointer.px = lx;
      pointer.py = ly;
      if (pointer.cActive < 0.02) {
        pointer.cpx = lx;
        pointer.cpy = ly;
      }
      pointer.active = 1;
    }

    function onPointerLeave() {
      pointer.tx = 0;
      pointer.ty = 0;
      pointer.active = 0;
    }

    function tick(timeMs) {
      if (!isInView || !isHeroVisible) {
        rafId = 0;
        return;
      }

      const t = timeMs * 0.001;
      pointer.cx += (pointer.tx - pointer.cx) * 0.05;
      pointer.cy += (pointer.ty - pointer.cy) * 0.05;
      pointer.cpx += (pointer.px - pointer.cpx) * 0.14;
      pointer.cpy += (pointer.py - pointer.cpy) * 0.14;
      pointer.cActive += (pointer.active - pointer.cActive) * 0.08;

      if (!reducedMotion) {
        const px = -pointer.cx * 14;
        const py = pointer.cy * 9;
        bgImg.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(1.05)`;
        mainSite.style.setProperty('--hero-px', pointer.cx.toFixed(4));
        mainSite.style.setProperty('--hero-py', pointer.cy.toFixed(4));
      }

      ctx.clearRect(0, 0, w, h);
      if (!reducedMotion) {
        const minDim = Math.min(w, h);
        const centerX = w * 0.5 + pointer.cx * 18;
        const centerY = h * 0.49 + pointer.cy * 11;

        // 1. Grand Volumetric Light Shafts (soft architectural cathedral beams)
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < shafts.length; i++) {
          const s = shafts[i];
          const breathe = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
          const topX = w * s.xFrac + Math.sin(t * 0.14 + s.phase) * w * 0.03 - pointer.cx * 22;
          const botX = topX + h * s.tilt;
          const halfW = w * s.width * (0.55 + 0.18 * breathe);
          const beamGrad = ctx.createLinearGradient(topX, 0, botX, h * 0.96);
          const peakAlpha = (s.warm ? 0.042 : 0.022) * (0.55 + 0.45 * breathe);
          if (s.warm) {
            beamGrad.addColorStop(0, `rgba(255, 134, 48, ${peakAlpha.toFixed(3)})`);
            beamGrad.addColorStop(0.45, `rgba(255, 112, 34, ${(peakAlpha * 0.65).toFixed(3)})`);
            beamGrad.addColorStop(1, 'rgba(255, 112, 34, 0)');
          } else {
            beamGrad.addColorStop(0, `rgba(210, 224, 245, ${peakAlpha.toFixed(3)})`);
            beamGrad.addColorStop(0.5, `rgba(180, 200, 230, ${(peakAlpha * 0.45).toFixed(3)})`);
            beamGrad.addColorStop(1, 'rgba(180, 200, 230, 0)');
          }
          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(topX - halfW * 0.45, 0);
          ctx.lineTo(topX + halfW * 0.45, 0);
          ctx.lineTo(botX + halfW, h);
          ctx.lineTo(botX - halfW, h);
          ctx.closePath();
          ctx.fill();
        }

        // 2. Central Grand Architectural Corona Glow behind Arc Reactor & Corridor
        const coronaR = minDim * 0.62;
        const coronaPulse = 0.86 + 0.14 * Math.sin(t * 0.85);
        const corona = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, coronaR);
        corona.addColorStop(0, `rgba(255, 128, 42, ${(0.11 * coronaPulse).toFixed(3)})`);
        corona.addColorStop(0.32, `rgba(223, 90, 18, ${(0.055 * coronaPulse).toFixed(3)})`);
        corona.addColorStop(0.7, 'rgba(223, 90, 18, 0.014)');
        corona.addColorStop(1, 'rgba(8, 9, 12, 0)');
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(centerX, centerY, coronaR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 3. Monumental Concentric Orbital Horizon Rings (ultra-subtle hairline geometry)
        const rings = [
          { r: minDim * 0.25, speed: 0.055, segs: [0.65, 1.1, 0.55], dash: [4, 14], alpha: 0.11, warm: true },
          { r: minDim * 0.37, speed: -0.038, segs: [0.85, 0.7, 0.9], dash: [1, 18], alpha: 0.075, warm: false },
          { r: minDim * 0.50, speed: 0.024, segs: [0.5, 0.8, 0.6, 0.45], dash: [], alpha: 0.06, warm: true },
        ];
        for (let ri = 0; ri < rings.length; ri++) {
          const ring = rings[ri];
          const baseAngle = t * ring.speed + ri * 1.1;
          const arcStep = (Math.PI * 2) / ring.segs.length;
          ctx.save();
          ctx.lineWidth = ri === 0 ? 1.0 : 0.75;
          ctx.setLineDash(ring.dash);
          ctx.strokeStyle = ring.warm
            ? `rgba(255, 138, 56, ${ring.alpha})`
            : `rgba(226, 232, 240, ${ring.alpha})`;
          for (let si = 0; si < ring.segs.length; si++) {
            const startA = baseAngle + si * arcStep;
            const spanA = arcStep * 0.62 * ring.segs[si];
            ctx.beginPath();
            ctx.arc(centerX, centerY, ring.r, startA, startA + spanA);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 4. Cursor ambient copper spotlight + proximity micro-grid dots
        if (pointer.cActive > 0.015) {
          const spotR = 230;
          const spot = ctx.createRadialGradient(pointer.cpx, pointer.cpy, 0, pointer.cpx, pointer.cpy, spotR);
          spot.addColorStop(0, `rgba(255, 134, 52, ${(0.11 * pointer.cActive).toFixed(3)})`);
          spot.addColorStop(0.42, `rgba(255, 122, 41, ${(0.042 * pointer.cActive).toFixed(3)})`);
          spot.addColorStop(1, 'rgba(255, 122, 41, 0)');
          ctx.fillStyle = spot;
          ctx.beginPath();
          ctx.arc(pointer.cpx, pointer.cpy, spotR, 0, Math.PI * 2);
          ctx.fill();

          const gridStep = 34;
          const dotRadius = 165;
          const minGx = Math.floor((pointer.cpx - dotRadius) / gridStep) * gridStep;
          const maxGx = Math.ceil((pointer.cpx + dotRadius) / gridStep) * gridStep;
          const minGy = Math.floor((pointer.cpy - dotRadius) / gridStep) * gridStep;
          const maxGy = Math.ceil((pointer.cpy + dotRadius) / gridStep) * gridStep;

          for (let gx = minGx; gx <= maxGx; gx += gridStep) {
            for (let gy = minGy; gy <= maxGy; gy += gridStep) {
              const dx = gx - pointer.cpx;
              const dy = gy - pointer.cpy;
              const dist = Math.hypot(dx, dy);
              if (dist < dotRadius) {
                const falloff = 1 - dist / dotRadius;
                const dotAlpha = falloff * falloff * 0.36 * pointer.cActive;
                ctx.fillStyle = dist < 62
                  ? `rgba(255, 152, 76, ${(dotAlpha * 1.45).toFixed(3)})`
                  : `rgba(244, 241, 234, ${dotAlpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(gx, gy, 1.05, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }

        // 5. Dual-depth floating architectural embers + cursor tether lines
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          const parallaxShift = m.far ? 0.008 : 0.018;
          const yPos = ((m.y - t * m.vy) % 1 + 1) % 1;
          const xPos = m.x + Math.sin(t * 0.5 + m.phase) * 0.012 + m.vx * t * 0.2 - pointer.cx * parallaxShift;
          let screenX = ((xPos % 1) + 1) % 1 * w;
          let screenY = yPos * h;
          let boost = 0;

          if (!m.far && pointer.cActive > 0.02) {
            const dx = screenX - pointer.cpx;
            const dy = screenY - pointer.cpy;
            const dist = Math.hypot(dx, dy);
            if (dist < 135 && dist > 1) {
              const f = 1 - dist / 135;
              boost = f * pointer.cActive;
              screenX += (dx / dist) * f * 11 * pointer.cActive;
              screenY += (dy / dist) * f * 11 * pointer.cActive;
              ctx.beginPath();
              ctx.moveTo(screenX, screenY);
              ctx.lineTo(pointer.cpx, pointer.cpy);
              ctx.strokeStyle = `rgba(255, 134, 56, ${(f * 0.17 * pointer.cActive).toFixed(3)})`;
              ctx.lineWidth = 0.7;
              ctx.stroke();
            }
          }

          const baseWave = m.far ? 0.22 + 0.24 * Math.sin(t * 1.1 + m.phase) : 0.30 + 0.34 * Math.sin(t * 1.45 + m.phase);
          const alpha = baseWave * Math.sin(yPos * Math.PI) + boost * 0.36;
          if (alpha > 0.02) {
            ctx.beginPath();
            ctx.arc(screenX, screenY, m.r + boost * 0.7, 0, Math.PI * 2);
            ctx.fillStyle = m.warm || boost > 0.15
              ? `rgba(255, 168, 92, ${Math.min(0.95, alpha * 0.82).toFixed(3)})`
              : `rgba(235, 238, 245, ${Math.min(0.85, alpha * 0.52).toFixed(3)})`;
            ctx.fill();
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (!rafId && isInView && isHeroVisible) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function syncVisibility() {
      isHeroVisible =
        mainSite.classList.contains('is-revealed') &&
        mainSite.style.visibility !== 'hidden' &&
        mainSite.style.opacity !== '0';
      if (isInView && isHeroVisible) {
        startLoop();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isInView = entries.some((e) => e.isIntersecting);
        syncVisibility();
      },
      { threshold: 0.05 }
    );
    observer.observe(mainSite);

    const stateObs = new MutationObserver(syncVisibility);
    stateObs.observe(mainSite, { attributes: true, attributeFilter: ['class', 'style'] });

    resize();
    syncVisibility();
    window.addEventListener('resize', resize, { passive: true });
    mainSite.addEventListener('pointermove', onPointerMove, { passive: true });
    mainSite.addEventListener('pointerleave', onPointerLeave, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      stateObs.disconnect();
      window.removeEventListener('resize', resize);
      mainSite.removeEventListener('pointermove', onPointerMove);
      mainSite.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div className="tv-world-backdrop" aria-hidden="true">
      <img
        ref={bgImgRef}
        className="tv-corridor-img"
        src="/assets/hero-corridor.jpg"
        alt=""
        loading="lazy"
        decoding="async"
        fetchpriority="low"
      />
      <div className="tv-corridor-scrim" />
      <div className="tv-grand-aura" />
      <canvas ref={dustCanvasRef} className="tv-world-webgl" />
    </div>
  );
}
