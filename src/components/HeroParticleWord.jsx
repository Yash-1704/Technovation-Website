import { memo, useEffect, useRef } from 'react';

// Strictly monochrome 3-color tonal palette (dark-mode mirror of AboutParticleTitle).
const PALETTE = ['#FFFFFF', '#E2E8F0', '#CBD5E1'];

/**
 * HeroParticleWord — exact mirror of AboutParticleTitle's typed-array Canvas2D
 * halftone grid sampling, particle size/spacing, and spring-damper physics.
 * - Zero React re-renders during animation
 * - Batched 3-path Canvas2D fill with integer snapping
 * - Cached rect on pointerenter/resize/scroll
 * - Sleeps at 0% CPU when settled or when tab is hidden
 * - Zero color shift on hover (pure monochrome white/silver)
 */
const HeroParticleWord = memo(function HeroParticleWord({
  text,
  active = false,
  className = '',
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const wakeRef = useRef(() => {});
  const stateRef = useRef({
    count: 0,
    hx: null,
    hy: null,
    x: null,
    y: null,
    vx: null,
    vy: null,
    size: null,
    color: null,
    width: 0,
    height: 0,
    dpr: 1,
    rectLeft: 0,
    rectTop: 0,
    dirtyRect: true,
    rafId: 0,
    pointerX: -9999,
    pointerY: -9999,
    pointerActive: false,
    active: false,
    lastTs: 0,
    reduced: false,
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;

    const s = stateRef.current;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    s.reduced = Boolean(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    let disposed = false;

    const syncRect = () => {
      const r = wrap.getBoundingClientRect();
      s.rectLeft = r.left;
      s.rectTop = r.top;
      s.dirtyRect = false;
    };

    const drawBatch = (pxArr, pyArr) => {
      const { count, size, color, dpr } = s;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!count) return;
      for (let c = 0; c < 3; c += 1) {
        ctx.fillStyle = PALETTE[c];
        ctx.beginPath();
        for (let i = 0; i < count; i += 1) {
          if (color[i] !== c) continue;
          const r = size[i];
          const hr = r * 0.5;
          ctx.rect((pxArr[i] - hr) | 0, (pyArr[i] - hr) | 0, r, r);
        }
        ctx.fill();
      }
    };

    const tick = (now) => {
      s.rafId = 0;
      if (disposed || !s.count || document.hidden) return;
      const dt = s.lastTs ? Math.min(0.05, Math.max(0.008, (now - s.lastTs) / 1000)) : 0.016;
      s.lastTs = now;

      const { count, hx, hy, x, y, vx, vy, width } = s;
      const spring = 0.145;
      const dampPow = Math.pow(0.77, dt * 60);
      const stepScale = dt * 60;
      const k = spring * stepScale;
      const repulseR = Math.max(72, width * 0.14);
      const repulseR2 = repulseR * repulseR;
      const invR = 1 / repulseR;
      const hasPtr = (s.pointerActive && s.active) || Boolean(s.wakeActive);
      const px = s.pointerX;
      const py = s.pointerY;

      let maxMotion = 0;
      for (let i = 0; i < count; i += 1) {
        const tx = hx[i];
        const ty = hy[i];
        let cx = x[i];
        let cy = y[i];
        let cvx = vx[i] + (tx - cx) * k;
        let cvy = vy[i] + (ty - cy) * k;

        if (hasPtr) {
          const dx = cx - px;
          const dy = cy - py;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.01 && d2 < repulseR2) {
            const dist = Math.sqrt(d2);
            const force = (((1 - dist * invR) * 7.6 * stepScale) / dist);
            cvx += dx * force;
            cvy += dy * force;
          }
        }

        cvx *= dampPow;
        cvy *= dampPow;
        cx += cvx * stepScale;
        cy += cvy * stepScale;
        x[i] = cx;
        y[i] = cy;
        vx[i] = cvx;
        vy[i] = cvy;

        const m =
          (cvx < 0 ? -cvx : cvx) +
          (cvy < 0 ? -cvy : cvy) +
          (tx - cx < 0 ? cx - tx : tx - cx) * 0.25 +
          (ty - cy < 0 ? cy - ty : ty - cy) * 0.25;
        if (m > maxMotion) maxMotion = m;
      }

      drawBatch(x, y);

      if (hasPtr || maxMotion > 0.08) {
        s.rafId = requestAnimationFrame(tick);
      } else {
        s.lastTs = 0;
        drawBatch(hx, hy);
      }
    };

    const wake = () => {
      if (disposed || s.reduced || !s.count || s.rafId || document.hidden) return;
      s.lastTs = 0;
      s.rafId = requestAnimationFrame(tick);
    };
    wakeRef.current = wake;

    const triggerBlast = (cx, cy, power = 14) => {
      if (disposed || s.reduced || !s.count || !s.active) return;
      const ox = cx ?? s.width * 0.5;
      const oy = cy ?? s.height * 0.5;
      const maxR = Math.max(180, s.width * 0.45);
      const maxR2 = maxR * maxR;
      const invR = 1 / maxR;
      for (let i = 0; i < s.count; i += 1) {
        const dx = s.x[i] - ox;
        const dy = s.y[i] - oy;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0.1 && d2 < maxR2) {
          const dist = Math.sqrt(d2);
          const f = (((1 - dist * invR) * power) / dist);
          s.vx[i] += dx * f;
          s.vy[i] += dy * f;
        }
      }
      wake();
    };

    const sampleText = () => {
      if (disposed) return;
      const parent = wrap.parentElement;
      const width = Math.max(60, Math.round((parent && parent.offsetWidth) || wrap.offsetWidth || 220));
      const height = Math.max(24, Math.round((parent && parent.offsetHeight) || wrap.offsetHeight || 100));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

      s.width = width;
      s.height = height;
      s.dpr = dpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      syncRect();

      const computed = parent ? window.getComputedStyle(parent) : window.getComputedStyle(wrap);
      const fontSize = computed.fontSize || '96px';
      const fontWeight = computed.fontWeight || '800';
      const fontFamily = computed.fontFamily || "'Space Grotesk', system-ui, sans-serif";
      const letterSpacing = computed.letterSpacing && computed.letterSpacing !== 'normal'
        ? computed.letterSpacing
        : '0.052em';

      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) return;

      octx.font = `${fontWeight} ${fontSize} ${fontFamily}`;
      octx.textBaseline = 'middle';
      octx.textAlign = 'center';
      if ('letterSpacing' in octx) {
        octx.letterSpacing = letterSpacing;
      }

      const grad = octx.createLinearGradient(0, height * 0.12, 0, height * 0.88);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.5, '#E2E8F0');
      grad.addColorStop(1, '#CBD5E1');
      octx.fillStyle = grad;
      octx.fillText(text, width * 0.5, height * 0.52);

      const img = octx.getImageData(0, 0, width, height).data;
      const step = width < 480 ? 3 : 4;
      // Symmetrically center the uniform integer grid within the canvas bounding box
      const cols = Math.floor((width - 1) / step) + 1;
      const rows = Math.floor((height - 1) / step) + 1;
      const gridW = (cols - 1) * step;
      const gridH = (rows - 1) * step;
      const offsetX = Math.floor((width - gridW) * 0.5);
      const offsetY = Math.floor((height - gridH) * 0.5);

      const tmpHx = [];
      const tmpHy = [];
      const tmpC = [];
      for (let row = 0; row < rows; row += 1) {
        const py = offsetY + row * step;
        for (let col = 0; col < cols; col += 1) {
          const px = offsetX + col * step;
          const idx = (py * width + px) * 4;
          if (img[idx + 3] <= 128) continue;
          const lum = img[idx];
          tmpHx.push(px);
          tmpHy.push(py);
          tmpC.push(lum > 235 ? 0 : lum > 210 ? 1 : 2);
        }
      }

      const n = tmpHx.length;
      const dotSize = Math.max(2, Math.round(step * 0.72));

      const hx = new Float32Array(n);
      const hy = new Float32Array(n);
      const x = new Float32Array(n);
      const y = new Float32Array(n);
      const vx = new Float32Array(n);
      const vy = new Float32Array(n);
      const size = new Float32Array(n);
      const color = new Uint8Array(n);

      for (let i = 0; i < n; i += 1) {
        const tx = tmpHx[i];
        const ty = tmpHy[i];
        hx[i] = tx;
        hy[i] = ty;
        x[i] = tx;
        y[i] = ty;
        size[i] = dotSize;
        color[i] = tmpC[i];
      }

      s.count = n;
      s.hx = hx;
      s.hy = hy;
      s.x = x;
      s.y = y;
      s.vx = vx;
      s.vy = vy;
      s.size = size;
      s.color = color;

      drawBatch(hx, hy);
    };

    const onPointerEnter = () => {
      syncRect();
    };
    const onPointerMove = (e) => {
      if (s.reduced || !s.active) return;
      if (s.dirtyRect) syncRect();
      s.pointerX = e.clientX - s.rectLeft;
      s.pointerY = e.clientY - s.rectTop;
      s.pointerActive = true;
      wake();
    };
    const onPointerLeave = () => {
      s.pointerActive = false;
      s.pointerX = -9999;
      s.pointerY = -9999;
      wake();
    };
    const onPointerDown = (e) => {
      syncRect();
      triggerBlast(e.clientX - s.rectLeft, e.clientY - s.rectTop, 14);
    };
    const onScroll = () => {
      s.dirtyRect = true;
    };
    const onVisibility = () => {
      if (document.hidden && s.rafId) {
        cancelAnimationFrame(s.rafId);
        s.rafId = 0;
      }
    };

    let resizeTimer = 0;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(sampleText, 140);
    };

    const onRocketWake = (e) => {
      if (s.reduced) return;
      const d = e.detail;
      const isTargeted = d && d.active && (!d.target || d.target === 'ALL' || d.target === text);
      if (!isTargeted) {
        if (s.wakeActive) {
          s.wakeActive = false;
          if (!s.pointerActive) {
            s.pointerX = -9999;
            s.pointerY = -9999;
          }
          wake();
        }
        return;
      }
      syncRect();
      s.wakeActive = true;
      s.pointerX = d.x - s.rectLeft;
      s.pointerY = d.y - s.rectTop;
      s.pointerActive = true;
      wake();
    };

    wrap.addEventListener('pointerenter', onPointerEnter, { passive: true });
    wrap.addEventListener('pointermove', onPointerMove, { passive: true });
    wrap.addEventListener('pointerleave', onPointerLeave, { passive: true });
    wrap.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('technovation:rocket-wake', onRocketWake);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    (document.fonts?.ready || Promise.resolve()).then(() => {
      if (!disposed) sampleText();
    });

    return () => {
      disposed = true;
      wakeRef.current = () => {};
      clearTimeout(resizeTimer);
      if (s.rafId) {
        cancelAnimationFrame(s.rafId);
        s.rafId = 0;
      }
      wrap.removeEventListener('pointerenter', onPointerEnter);
      wrap.removeEventListener('pointermove', onPointerMove);
      wrap.removeEventListener('pointerleave', onPointerLeave);
      wrap.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('technovation:rocket-wake', onRocketWake);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [text]);

  useEffect(() => {
    stateRef.current.active = active;
    if (!active) {
      stateRef.current.pointerActive = false;
      stateRef.current.pointerX = -9999;
      stateRef.current.pointerY = -9999;
    }
  }, [active]);

  return (
    <span ref={wrapRef} className={`ar-particle-word ${className}`}>
      <canvas ref={canvasRef} className="ar-particle-canvas" aria-hidden="true" />
    </span>
  );
});

export default HeroParticleWord;
