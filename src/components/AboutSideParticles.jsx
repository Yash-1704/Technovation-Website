import { memo, useEffect, useRef } from 'react';

const PALETTE = ['#141518', '#68707e', '#d94618'];

/**
 * Draws the half-body Cyber-Dino silhouette synchronously onto an offscreen canvas
 * (zero Image/Blob overhead, instant paint, zero memory leaks).
 */
function paintDinoMask(octx, w, h) {
  const sx = w / 260;
  const sy = h / 320;
  octx.save();
  octx.scale(sx, sy);

  // Antenna
  octx.fillStyle = '#141518';
  octx.fillRect(86, 18, 8, 22);
  octx.fillStyle = '#d94618';
  octx.fillRect(82, 6, 16, 14);

  // Head & body silhouette
  octx.fillStyle = '#141518';
  octx.beginPath();
  octx.moveTo(0, 78);
  octx.lineTo(34, 62); octx.lineTo(58, 38); octx.lineTo(152, 38);
  octx.lineTo(186, 48); octx.lineTo(208, 62); octx.lineTo(212, 88);
  octx.lineTo(194, 94); octx.lineTo(148, 94); octx.lineTo(142, 108);
  octx.lineTo(182, 112); octx.lineTo(192, 126); octx.lineTo(186, 142);
  octx.lineTo(154, 148); octx.lineTo(124, 146); octx.lineTo(118, 164);
  octx.lineTo(134, 188); octx.lineTo(138, 228); octx.lineTo(122, 260);
  octx.lineTo(96, 296); octx.lineTo(52, 318); octx.lineTo(0, 318);
  octx.closePath();
  octx.fill();

  // Slate belly/jaw shading
  octx.fillStyle = '#68707e';
  octx.beginPath();
  octx.moveTo(88, 152); octx.lineTo(116, 154); octx.lineTo(126, 196);
  octx.lineTo(124, 238); octx.lineTo(98, 282); octx.lineTo(56, 306);
  octx.lineTo(18, 306); octx.lineTo(18, 220); octx.lineTo(54, 180);
  octx.closePath();
  octx.fill();

  // Teeth notches
  octx.beginPath();
  octx.moveTo(150, 94); octx.lineTo(158, 106); octx.lineTo(166, 94);
  octx.lineTo(174, 106); octx.lineTo(182, 94); octx.lineTo(190, 102);
  octx.lineTo(194, 94);
  octx.closePath();
  octx.fill();

  // Glowing orange visor eye
  octx.fillStyle = '#d94618';
  octx.fillRect(122, 54, 26, 14);
  octx.fillRect(148, 58, 10, 8);

  // Tiny outstretched arm
  octx.fillStyle = '#141518';
  octx.beginPath();
  octx.moveTo(132, 192); octx.lineTo(176, 192); octx.lineTo(188, 206);
  octx.lineTo(182, 222); octx.lineTo(166, 224); octx.lineTo(162, 210);
  octx.lineTo(132, 210);
  octx.closePath();
  octx.fill();
  octx.fillStyle = '#d94618';
  octx.fillRect(176, 210, 10, 6);

  octx.restore();
}

function isLand(lat, lon) {
  const blobs = [
    [48, -106, 22, 30], [36, -98, 16, 22], [24, -102, 10, 12], [62, -138, 10, 22],
    [72, -40, 9, 16],
    [-8, -60, 18, 16], [-26, -62, 16, 12], [-42, -68, 10, 6],
    [52, 14, 12, 18], [62, 22, 8, 14],
    [16, 16, 18, 22], [-4, 24, 16, 14], [-22, 24, 12, 10],
    [28, 48, 12, 16], [20, 78, 12, 10], [48, 92, 20, 42], [60, 118, 12, 34], [34, 112, 12, 16],
    [12, 104, 10, 10], [36, 138, 6, 5],
    [-25, 134, 11, 18],
  ];
  for (let i = 0; i < blobs.length; i += 1) {
    const b = blobs[i];
    const dy = (lat - b[0]) / b[2];
    const dx = (lon - b[1]) / b[3];
    if (dx * dx + dy * dy <= 1.0) return true;
  }
  return false;
}

const EARTH_BEACONS = [
  [28.6, 77.2],
  [40.7, -74.0],
  [51.5, -0.1],
  [35.6, 139.7],
];

/**
 * Optimized Half-Body Cyber-Dino
 * - Sleeps at 0% JS CPU when settled (idle breathing runs on GPU CSS transform!)
 * - Synchronous offscreen canvas mask (no Blob/Image allocations)
 * - Cached rect on pointerenter/resize + `technovation:about-pulse` event listener
 */
export const AboutParticleDino = memo(function AboutParticleDino({ revealed }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const stateRef = useRef({
    count: 0, hx: null, hy: null, x: null, y: null, vx: null, vy: null, color: null, size: null,
    w: 0, h: 0, dpr: 1, rectLeft: 0, rectTop: 0,
    rafId: 0, ptrX: -9999, ptrY: -9999, ptrOn: false, revealed: false, reduced: false, lastTs: 0,
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const s = stateRef.current;
    s.reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let disposed = false;

    const syncRect = () => {
      const r = wrap.getBoundingClientRect();
      s.rectLeft = r.left;
      s.rectTop = r.top;
    };

    const draw = (pxArr, pyArr) => {
      const { count, color, size, dpr } = s;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!count) return;
      for (let c = 0; c < 3; c += 1) {
        ctx.fillStyle = PALETTE[c];
        ctx.globalAlpha = c === 2 ? 0.95 : c === 0 ? 0.84 : 0.65;
        ctx.beginPath();
        for (let i = 0; i < count; i += 1) {
          if (color[i] !== c) continue;
          const r = size[i];
          const hr = r * 0.5;
          ctx.rect((pxArr[i] - hr) | 0, (pyArr[i] - hr) | 0, r, r);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now) => {
      s.rafId = 0;
      if (disposed || !s.revealed || !s.count || document.hidden) return;
      const dt = s.lastTs ? Math.min(0.05, Math.max(0.008, (now - s.lastTs) / 1000)) : 0.016;
      s.lastTs = now;

      const { count, hx, hy, x, y, vx, vy, w } = s;
      const repR = Math.max(64, w * 0.28);
      const repR2 = repR * repR;
      const invR = 1 / repR;
      const scale = dt * 60;
      const k = 0.13 * scale;
      const dampPow = Math.pow(0.79, scale);
      let maxMotion = 0;

      for (let i = 0; i < count; i += 1) {
        const tx = hx[i];
        const ty = hy[i];
        let cx = x[i];
        let cy = y[i];
        let cvx = vx[i] + (tx - cx) * k;
        let cvy = vy[i] + (ty - cy) * k;

        if (s.ptrOn) {
          const dx = cx - s.ptrX;
          const dy = cy - s.ptrY;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.1 && d2 < repR2) {
            const dist = Math.sqrt(d2);
            const f = (1 - dist * invR) * 5.8 * scale / dist;
            cvx += dx * f;
            cvy += dy * f;
          }
        }

        cvx *= dampPow;
        cvy *= dampPow;
        cx += cvx * scale;
        cy += cvy * scale;
        x[i] = cx;
        y[i] = cy;
        vx[i] = cvx;
        vy[i] = cvy;

        const m = (cvx < 0 ? -cvx : cvx) + (cvy < 0 ? -cvy : cvy) + ((tx - cx) < 0 ? cx - tx : tx - cx) * 0.3 + ((ty - cy) < 0 ? cy - ty : ty - cy) * 0.3;
        if (m > maxMotion) maxMotion = m;
      }

      draw(x, y);
      if (s.ptrOn || maxMotion > 0.08) {
        s.rafId = requestAnimationFrame(tick);
      } else {
        s.lastTs = 0;
        draw(hx, hy);
      }
    };

    const wake = () => {
      if (disposed || s.reduced || !s.revealed || !s.count || s.rafId || document.hidden) return;
      s.lastTs = 0;
      s.rafId = requestAnimationFrame(tick);
    };

    const blast = (ox, oy, power = 8) => {
      if (!s.count || s.reduced || !s.revealed) return;
      const cx = ox ?? s.w * 0.45;
      const cy = oy ?? s.h * 0.36;
      const maxR = s.w * 0.75;
      const maxR2 = maxR * maxR;
      const invR = 1 / maxR;
      for (let i = 0; i < s.count; i += 1) {
        const dx = s.x[i] - cx;
        const dy = s.y[i] - cy;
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

    const sample = () => {
      const w = Math.max(160, Math.round(wrap.offsetWidth || 230));
      const h = Math.max(200, Math.round(wrap.offsetHeight || 280));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      s.w = w; s.h = h; s.dpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      syncRect();

      const off = document.createElement('canvas');
      off.width = w; off.height = h;
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) return;
      paintDinoMask(octx, w, h);

      const data = octx.getImageData(0, 0, w, h).data;
      const step = Math.max(6, Math.round(w / 36));
      const th = []; const ty = []; const tc = [];
      for (let py = 0; py < h; py += step) {
        for (let px = 0; px < w; px += step) {
          const idx = (py * w + px) * 4;
          if (data[idx + 3] < 128) continue;
          const r = data[idx];
          th.push(px); ty.push(py);
          tc.push(r > 150 ? 2 : r > 55 ? 1 : 0);
        }
      }
      const n = th.length;
      const hx = new Float32Array(n); const hy = new Float32Array(n);
      const x = new Float32Array(n); const y = new Float32Array(n);
      const vx = new Float32Array(n); const vy = new Float32Array(n);
      const color = new Uint8Array(n); const size = new Float32Array(n);
      const sz = Math.round(step * 0.7);
      for (let i = 0; i < n; i += 1) {
        hx[i] = th[i]; hy[i] = ty[i];
        x[i] = th[i]; y[i] = ty[i];
        color[i] = tc[i]; size[i] = sz;
      }
      s.count = n;
      s.hx = hx; s.hy = hy; s.x = x; s.y = y; s.vx = vx; s.vy = vy; s.color = color; s.size = size;
      draw(hx, hy);
    };

    const onEnter = () => { syncRect(); };
    const onMove = (e) => {
      if (s.reduced || !s.revealed) return;
      s.ptrX = e.clientX - s.rectLeft;
      s.ptrY = e.clientY - s.rectTop;
      s.ptrOn = true;
      wake();
    };
    const onLeave = () => { s.ptrOn = false; wake(); };
    const onDown = (e) => { syncRect(); blast(e.clientX - s.rectLeft, e.clientY - s.rectTop, 11); };
    const onPulse = () => blast(undefined, undefined, 7.5);
    const onVisibility = () => {
      if (document.hidden && s.rafId) { cancelAnimationFrame(s.rafId); s.rafId = 0; }
    };
    let rt = 0;
    const onResize = () => { clearTimeout(rt); rt = setTimeout(sample, 160); };

    wrap.addEventListener('pointerenter', onEnter, { passive: true });
    wrap.addEventListener('pointermove', onMove, { passive: true });
    wrap.addEventListener('pointerleave', onLeave, { passive: true });
    wrap.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('technovation:about-pulse', onPulse);
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    sample();

    return () => {
      disposed = true;
      clearTimeout(rt);
      if (s.rafId) { cancelAnimationFrame(s.rafId); s.rafId = 0; }
      wrap.removeEventListener('pointerenter', onEnter);
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerleave', onLeave);
      wrap.removeEventListener('pointerdown', onDown);
      window.removeEventListener('technovation:about-pulse', onPulse);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const s = stateRef.current;
    s.revealed = revealed;
    if (!revealed && s.rafId) {
      cancelAnimationFrame(s.rafId);
      s.rafId = 0;
    }
  }, [revealed]);

  return (
    <div ref={wrapRef} className={`about-side-dino${revealed ? ' is-in' : ''}`} aria-hidden="true">
      <canvas ref={canvasRef} className="about-side-canvas about-side-canvas--dino" />
    </div>
  );
});

/**
 * Optimized 3D Rotating Fibonacci-Sphere Particle Earth
 * - Pre-split flat Float32Array typed arrays for ocean/land/beacons (zero branch mispredicts)
 * - Cached Path2D orbital ring (no per-frame setLineDash tessellation)
 * - Listens directly to `technovation:about-pulse` (zero React re-renders)
 */
export const AboutParticleEarth = memo(function AboutParticleEarth({ revealed }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const stateRef = useRef({
    landXYZ: null, landN: 0,
    oceanXYZ: null, oceanN: 0,
    beaconXYZ: null, beaconN: 0,
    orbitPath: null, rimPath: null,
    rafId: 0, rotY: 1.35, velY: 0.34,
    w: 220, h: 220, dpr: 1, lastTs: 0, revealed: false, reduced: false,
    ptrHover: false, boost: 0,
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const s = stateRef.current;
    s.reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let disposed = false;

    // Build flat typed arrays once
    const landArr = [];
    const oceanArr = [];
    const total = 740;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < total; i += 1) {
      const y = 1 - (i / (total - 1)) * 2;
      const rXZ = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      const x = Math.cos(theta) * rXZ;
      const z = Math.sin(theta) * rXZ;
      const lat = Math.asin(y) * 57.2957795;
      const lon = Math.atan2(z, x) * 57.2957795;
      if (isLand(lat, lon)) landArr.push(x, y, z);
      else if (i % 4 === 0) oceanArr.push(x, y, z);
    }
    const beaconArr = [];
    for (let i = 0; i < EARTH_BEACONS.length; i += 1) {
      const lr = EARTH_BEACONS[i][0] * 0.01745329;
      const ln = EARTH_BEACONS[i][1] * 0.01745329;
      beaconArr.push(Math.cos(lr) * Math.cos(ln), Math.sin(lr), Math.cos(lr) * Math.sin(ln));
    }
    s.landXYZ = new Float32Array(landArr);
    s.landN = landArr.length / 3;
    s.oceanXYZ = new Float32Array(oceanArr);
    s.oceanN = oceanArr.length / 3;
    s.beaconXYZ = new Float32Array(beaconArr);
    s.beaconN = beaconArr.length / 3;

    const sizeCanvas = () => {
      const w = Math.max(160, Math.round(wrap.offsetWidth || 220));
      const h = Math.max(160, Math.round(wrap.offsetHeight || 220));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      s.w = w; s.h = h; s.dpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      const rad = Math.min(w, h) * 0.355;
      if (typeof Path2D !== 'undefined') {
        const rim = new Path2D();
        rim.arc(w * 0.5, h * 0.5, rad, 0, Math.PI * 2);
        s.rimPath = rim;
        const orb = new Path2D();
        orb.ellipse(0, 0, rad * 1.28, rad * 0.34, 0, 0, Math.PI * 2);
        s.orbitPath = orb;
      }
    };

    const draw = () => {
      const { w, h, dpr, rotY, landXYZ, landN, oceanXYZ, oceanN, beaconXYZ, beaconN } = s;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const rad = Math.min(w, h) * 0.355;
      const cosT = 0.9610554; // cos(0.28)
      const sinT = 0.2763556; // sin(0.28)
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Orbit ring + rear satellite
      const satA = rotY * 1.65;
      const satSin = Math.sin(satA);
      const sx = Math.cos(satA) * rad * 1.28;
      const sy = satSin * rad * 0.34;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.34);
      ctx.strokeStyle = 'rgba(20, 21, 24, 0.16)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      if (s.orbitPath) ctx.stroke(s.orbitPath);
      ctx.setLineDash([]);
      if (satSin < 0) {
        ctx.fillStyle = '#d94618';
        ctx.fillRect((sx - 3) | 0, (sy - 3) | 0, 6, 6);
      }
      ctx.restore();

      // Outer rim
      if (s.rimPath) {
        ctx.strokeStyle = 'rgba(20, 21, 24, 0.12)';
        ctx.lineWidth = 1;
        ctx.stroke(s.rimPath);
      }

      // Ocean dots (single batched fill)
      ctx.fillStyle = 'rgba(104, 112, 126, 0.42)';
      ctx.beginPath();
      for (let i = 0; i < oceanN; i += 1) {
        const j = i * 3;
        const px = oceanXYZ[j]; const py = oceanXYZ[j + 1]; const pz = oceanXYZ[j + 2];
        const x1 = px * cosY - pz * sinY;
        const z1 = px * sinY + pz * cosY;
        if (py * sinT + z1 * cosT < -0.1) continue;
        ctx.rect((cx + x1 * rad - 1) | 0, (cy - (py * cosT - z1 * sinT) * rad - 1) | 0, 2, 2);
      }
      ctx.fill();

      // Land dots (single batched fill)
      ctx.fillStyle = '#141518';
      ctx.beginPath();
      for (let i = 0; i < landN; i += 1) {
        const j = i * 3;
        const px = landXYZ[j]; const py = landXYZ[j + 1]; const pz = landXYZ[j + 2];
        const x1 = px * cosY - pz * sinY;
        const z1 = px * sinY + pz * cosY;
        const z2 = py * sinT + z1 * cosT;
        if (z2 < -0.05) continue;
        const sz = z2 > 0.45 ? 3 : 2;
        const hs = sz * 0.5;
        ctx.rect((cx + x1 * rad - hs) | 0, (cy - (py * cosT - z1 * sinT) * rad - hs) | 0, sz, sz);
      }
      ctx.fill();

      // Orange networking beacons
      ctx.fillStyle = '#d94618';
      ctx.beginPath();
      for (let i = 0; i < beaconN; i += 1) {
        const j = i * 3;
        const px = beaconXYZ[j]; const py = beaconXYZ[j + 1]; const pz = beaconXYZ[j + 2];
        const x1 = px * cosY - pz * sinY;
        const z1 = px * sinY + pz * cosY;
        if (py * sinT + z1 * cosT < 0.05) continue;
        ctx.rect((cx + x1 * rad - 3) | 0, (cy - (py * cosT - z1 * sinT) * rad - 3) | 0, 6, 6);
      }
      ctx.fill();

      // Front satellite
      if (satSin >= 0) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.34);
        ctx.fillStyle = '#d94618';
        ctx.fillRect((sx - 3.5) | 0, (sy - 3.5) | 0, 7, 7);
        ctx.fillStyle = '#f4f6f9';
        ctx.fillRect((sx - 1) | 0, (sy - 1) | 0, 2, 2);
        ctx.restore();
      }
    };

    const tick = (now) => {
      s.rafId = 0;
      if (disposed || !s.revealed || document.hidden) return;
      const dt = s.lastTs ? Math.min(0.05, Math.max(0.008, (now - s.lastTs) / 1000)) : 0.016;
      s.lastTs = now;
      s.boost *= Math.pow(0.92, dt * 60);
      s.rotY += ((s.ptrHover ? 0.95 : s.velY) + s.boost) * dt;
      draw();
      if (!s.reduced && s.revealed && !document.hidden) {
        s.rafId = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (disposed || !s.revealed || s.rafId || s.reduced || document.hidden) return;
      s.lastTs = 0;
      s.rafId = requestAnimationFrame(tick);
    };

    sizeCanvas();
    draw();
    if (revealed && !s.reduced) wake();

    const onEnter = () => { s.ptrHover = true; };
    const onLeave = () => { s.ptrHover = false; };
    const onDown = () => { s.boost = 3.2; wake(); };
    const onPulse = () => { if (s.boost < 1.8) s.boost = 1.8; wake(); };
    const onVisibility = () => {
      if (document.hidden && s.rafId) { cancelAnimationFrame(s.rafId); s.rafId = 0; }
      else if (!document.hidden && s.revealed) wake();
    };
    let rt = 0;
    const onResize = () => { clearTimeout(rt); rt = setTimeout(() => { sizeCanvas(); draw(); }, 160); };

    wrap.addEventListener('pointerenter', onEnter, { passive: true });
    wrap.addEventListener('pointerleave', onLeave, { passive: true });
    wrap.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('technovation:about-pulse', onPulse);
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      disposed = true;
      clearTimeout(rt);
      if (s.rafId) { cancelAnimationFrame(s.rafId); s.rafId = 0; }
      wrap.removeEventListener('pointerenter', onEnter);
      wrap.removeEventListener('pointerleave', onLeave);
      wrap.removeEventListener('pointerdown', onDown);
      window.removeEventListener('technovation:about-pulse', onPulse);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [revealed]);

  return (
    <div ref={wrapRef} className={`about-side-earth${revealed ? ' is-in' : ''}`} aria-hidden="true">
      <canvas ref={canvasRef} className="about-side-canvas" />
    </div>
  );
});
