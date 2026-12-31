import { memo, useEffect, useRef } from 'react';

const PALETTE = ['#141518', '#525a68', '#d94618'];

/**
 * Ultra-optimized typed-array Canvas particle headline ("About Us.")
 * - Zero React re-renders on pulses (listens directly to `technovation:about-pulse`)
 * - Batched 3-path Canvas2D fill with integer snapping (fast blit path)
 * - Cached rect on pointerenter/resize (zero layout thrash on pointermove)
 * - Sleeps at 0% CPU when settled or when tab is hidden
 */
const AboutParticleTitle = memo(function AboutParticleTitle({ revealed, className = '' }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const wakeRef = useRef(() => {});
  const stateRef = useRef({
    count: 0,
    hx: null, hy: null, x: null, y: null, vx: null, vy: null, sx: null, sy: null,
    size: null, color: null,
    width: 0, height: 0, dpr: 1,
    rectLeft: 0, rectTop: 0, dirtyRect: true,
    rafId: 0,
    pointerX: -9999, pointerY: -9999, pointerActive: false,
    revealed: false, assembledT: 0, lastTs: 0, reduced: false,
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;

    const s = stateRef.current;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    s.reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let disposed = false;

    const syncRect = () => {
      const r = wrap.getBoundingClientRect();
      s.rectLeft = r.left;
      s.rectTop = r.top;
      s.dirtyRect = false;
    };

    const drawBatch = (pxArr, pyArr, alpha) => {
      const { count, size, color, dpr } = s;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!count) return;
      if (alpha !== 1) ctx.globalAlpha = alpha;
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
      if (alpha !== 1) ctx.globalAlpha = 1;
    };

    const tick = (now) => {
      s.rafId = 0;
      if (disposed || !s.count || document.hidden) return;
      const dt = s.lastTs ? Math.min(0.05, Math.max(0.008, (now - s.lastTs) / 1000)) : 0.016;
      s.lastTs = now;

      const { count, hx, hy, x, y, vx, vy, sx, sy, width } = s;
      const rev = s.revealed;
      const spring = rev ? 0.145 : 0.08;
      const dampPow = Math.pow(rev ? 0.77 : 0.82, dt * 60);
      const stepScale = dt * 60;
      const k = spring * stepScale;
      const repulseR = Math.max(72, width * 0.14);
      const repulseR2 = repulseR * repulseR;
      const invR = 1 / repulseR;
      const hasPtr = s.pointerActive && rev;
      const px = s.pointerX;
      const py = s.pointerY;

      if (rev && s.assembledT < 1) s.assembledT = Math.min(1, s.assembledT + dt * 1.25);
      else if (!rev && s.assembledT > 0) s.assembledT = Math.max(0, s.assembledT - dt * 1.8);

      let maxMotion = 0;
      for (let i = 0; i < count; i += 1) {
        const tx = rev ? hx[i] : sx[i];
        const ty = rev ? hy[i] : sy[i];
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
            const force = (1 - dist * invR) * 7.6 * stepScale / dist;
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

        const m = (cvx < 0 ? -cvx : cvx) + (cvy < 0 ? -cvy : cvy) + ((tx - cx) < 0 ? cx - tx : tx - cx) * 0.25 + ((ty - cy) < 0 ? cy - ty : ty - cy) * 0.25;
        if (m > maxMotion) maxMotion = m;
      }

      drawBatch(x, y, rev ? 0.22 + s.assembledT * 0.78 : 0.16);

      if (hasPtr || maxMotion > 0.08 || (rev && s.assembledT < 1)) {
        s.rafId = requestAnimationFrame(tick);
      } else {
        s.lastTs = 0;
        if (rev) drawBatch(hx, hy, 1);
      }
    };

    const wake = () => {
      if (disposed || s.reduced || !s.count || s.rafId || document.hidden) return;
      s.lastTs = 0;
      s.rafId = requestAnimationFrame(tick);
    };
    wakeRef.current = wake;

    const triggerBlast = (cx, cy, power = 10) => {
      if (disposed || s.reduced || !s.count || !s.revealed) return;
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
          const f = (1 - dist * invR) * power / dist;
          s.vx[i] += dx * f;
          s.vy[i] += dy * f;
        }
      }
      wake();
    };

    const sampleText = () => {
      if (disposed) return;
      const width = Math.max(260, Math.round(wrap.offsetWidth || 500));
      const height = Math.max(82, Math.round(wrap.offsetHeight || 120));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

      s.width = width;
      s.height = height;
      s.dpr = dpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      syncRect();

      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) return;

      const fontSize = Math.min(Math.max(Math.round(width * 0.2), 52), 114);
      octx.font = `700 ${fontSize}px "Manrope Variable", "Manrope", system-ui, sans-serif`;
      octx.textBaseline = 'middle';
      octx.textAlign = 'left';

      const runs = [
        { text: 'About', fill: 'rgb(82, 90, 104)' },
        { text: ' ', fill: '' },
        { text: 'Us', fill: 'rgb(20, 21, 24)' },
        { text: '.', fill: 'rgb(217, 70, 24)' },
      ];
      let totalW = 0;
      const measured = runs.map((r) => {
        const mw = octx.measureText(r.text).width;
        totalW += mw;
        return { fill: r.fill, text: r.text, mw };
      });
      let cursorX = Math.max(4, (width - totalW) * 0.5);
      const midY = height * 0.52;
      for (let i = 0; i < measured.length; i += 1) {
        const r = measured[i];
        if (r.fill) {
          octx.fillStyle = r.fill;
          octx.fillText(r.text, cursorX, midY);
        }
        cursorX += r.mw;
      }

      const img = octx.getImageData(0, 0, width, height).data;
      const step = width < 480 ? 3 : 4;
      const tmpHx = [];
      const tmpHy = [];
      const tmpC = [];
      for (let py = 0; py < height; py += step) {
        for (let px = 0; px < width; px += step) {
          const idx = (py * width + px) * 4;
          if (img[idx + 3] < 130) continue;
          const red = img[idx];
          tmpHx.push(px);
          tmpHy.push(py);
          tmpC.push(red > 150 ? 2 : red > 52 ? 1 : 0);
        }
      }

      const maxParticles = 1500;
      const stride = tmpHx.length > maxParticles ? tmpHx.length / maxParticles : 1;
      const n = stride > 1 ? maxParticles : tmpHx.length;

      const hx = new Float32Array(n);
      const hy = new Float32Array(n);
      const x = new Float32Array(n);
      const y = new Float32Array(n);
      const vx = new Float32Array(n);
      const vy = new Float32Array(n);
      const sx = new Float32Array(n);
      const sy = new Float32Array(n);
      const size = new Float32Array(n);
      const color = new Uint8Array(n);

      for (let i = 0; i < n; i += 1) {
        const src = Math.min(tmpHx.length - 1, Math.floor(i * stride));
        const tx = tmpHx[src];
        const ty = tmpHy[src];
        const h1 = Math.sin(src * 12.9898 + 78.233) * 43758.5453;
        const h2 = Math.sin(src * 93.989 + 67.345) * 24634.6345;
        const angle = (h1 - Math.floor(h1)) * Math.PI * 2;
        const dist = 36 + (h2 - Math.floor(h2)) * 124;
        const scX = tx + Math.cos(angle) * dist * 1.4;
        const scY = ty + Math.sin(angle) * dist * 0.6;
        hx[i] = tx;
        hy[i] = ty;
        sx[i] = scX;
        sy[i] = scY;
        x[i] = s.revealed || s.reduced ? tx : scX;
        y[i] = s.revealed || s.reduced ? ty : scY;
        size[i] = stride > 1.2 ? Math.round(step * 0.85) : Math.round(step * 0.75);
        color[i] = tmpC[src];
      }

      s.count = n;
      s.hx = hx; s.hy = hy; s.x = x; s.y = y; s.vx = vx; s.vy = vy;
      s.sx = sx; s.sy = sy; s.size = size; s.color = color;

      if (s.reduced || (s.revealed && s.assembledT >= 1)) drawBatch(hx, hy, 1);
      else if (s.revealed) wake();
      else drawBatch(sx, sy, 0.16);
    };

    const onPointerEnter = () => { syncRect(); };
    const onPointerMove = (e) => {
      if (s.reduced || !s.revealed) return;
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
    const onPulse = () => triggerBlast(undefined, undefined, 9.5);
    const onScroll = () => { s.dirtyRect = true; };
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

    wrap.addEventListener('pointerenter', onPointerEnter, { passive: true });
    wrap.addEventListener('pointermove', onPointerMove, { passive: true });
    wrap.addEventListener('pointerleave', onPointerLeave, { passive: true });
    wrap.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('technovation:about-pulse', onPulse);
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    (document.fonts?.ready || Promise.resolve()).then(() => {
      if (!disposed) sampleText();
    });

    return () => {
      disposed = true;
      wakeRef.current = () => {};
      clearTimeout(resizeTimer);
      if (s.rafId) { cancelAnimationFrame(s.rafId); s.rafId = 0; }
      wrap.removeEventListener('pointerenter', onPointerEnter);
      wrap.removeEventListener('pointermove', onPointerMove);
      wrap.removeEventListener('pointerleave', onPointerLeave);
      wrap.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('technovation:about-pulse', onPulse);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const s = stateRef.current;
    if (s.revealed === revealed) return;
    s.revealed = revealed;
    if (s.reduced || !s.count) return;
    if (revealed) {
      s.assembledT = 0;
      for (let i = 0; i < s.count; i += 1) {
        s.x[i] = s.sx[i];
        s.y[i] = s.sy[i];
        s.vx[i] = 0;
        s.vy[i] = 0;
      }
    }
    wakeRef.current();
  }, [revealed]);

  return (
    <div ref={wrapRef} className={`about-particle-wrap ${className}`}>
      <canvas ref={canvasRef} className="about-particle-canvas" aria-hidden="true" />
      <h3 className="about-particle-sr">About Us.</h3>
    </div>
  );
});

export default AboutParticleTitle;
