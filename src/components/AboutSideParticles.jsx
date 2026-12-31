import { memo, useEffect, useRef } from 'react';

const PALETTE = ['#141518', '#68707e', '#d94618'];

// Zero-GC shared meteor coordinate buffer for live Pretext line carving
export const METEOR_FIELD = {
  count: 0,
  coords: new Float32Array(28),
};
const meteorListeners = new Set();
export function subscribeMeteorField(fn) {
  meteorListeners.add(fn);
  return () => {
    meteorListeners.delete(fn);
  };
}
function notifyMeteorListeners() {
  meteorListeners.forEach((fn) => fn());
}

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
    w: 0, h: 0, dpr: 1, rectLeft: 0, rectTop: 0, dirtyRect: true,
    rafId: 0, ptrX: -9999, ptrY: -9999, ptrOn: false, revealed: false, reduced: false, lastTs: 0,
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const s = stateRef.current;
    s.revealed = revealed;
    s.reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let disposed = false;

    const syncRect = () => {
      const r = wrap.getBoundingClientRect();
      s.rectLeft = r.left;
      s.rectTop = r.top;
      s.dirtyRect = false;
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
      if (s.dirtyRect) syncRect();
      s.ptrX = e.clientX - s.rectLeft;
      s.ptrY = e.clientY - s.rectTop;
      s.ptrOn = true;
      wake();
    };
    const onLeave = () => { s.ptrOn = false; wake(); };
    const onTransitionEnd = () => { s.dirtyRect = true; };
    const onDown = (e) => { syncRect(); blast(e.clientX - s.rectLeft, e.clientY - s.rectTop, 11); };
    const onScroll = () => { s.dirtyRect = true; };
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
    wrap.addEventListener('transitionend', onTransitionEnd, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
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
      wrap.removeEventListener('transitionend', onTransitionEnd);
      window.removeEventListener('scroll', onScroll);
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
 * Pure 100% Dot-Matrix 3D Particle Earth (zero solid lines/strokes!)
 * - Dense Fibonacci sphere (~1,150 dots) + dotted orbital ring particles
 * - Interactive magnetic cursor repulsion + spring return onto the rotating 3D sphere
 * - Flat Float32Array buffers, batched Canvas2D fills, listens to `technovation:about-pulse`
 */
export const AboutParticleEarth = memo(function AboutParticleEarth({ revealed }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const stateRef = useRef({
    // All sphere dots: flat xyz + color (0=ocean, 1=land, 2=beacon) + 2D spring offsets
    xyz: null, color: null, size: null,
    ox: null, oy: null, vx: null, vy: null,
    projX: null, projY: null, vis: null,
    count: 0,
    ringAngles: null, ringCount: 54,
    rafId: 0, rotY: 1.35, velY: 0.34,
    w: 220, h: 220, dpr: 1,
    rectLeft: 0, rectTop: 0, dirtyRect: true, settled: true,
    lastTs: 0, revealed: false, reduced: false,
    ptrX: -9999, ptrY: -9999, ptrOn: false, boost: 0,
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const s = stateRef.current;
    s.revealed = revealed;
    s.reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let disposed = false;

    const syncRect = () => {
      const r = wrap.getBoundingClientRect();
      s.rectLeft = r.left;
      s.rectTop = r.top;
      s.dirtyRect = false;
    };

    const xyzArr = [];
    const colArr = [];
    const szArr = [];
    const total = 1120;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < total; i += 1) {
      const y = 1 - (i / (total - 1)) * 2;
      const rXZ = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      const x = Math.cos(theta) * rXZ;
      const z = Math.sin(theta) * rXZ;
      const lat = Math.asin(y) * 57.2957795;
      const lon = Math.atan2(z, x) * 57.2957795;
      if (isLand(lat, lon)) {
        xyzArr.push(x, y, z);
        colArr.push(1);
        szArr.push(3);
      } else if ((i & 1) === 0) {
        xyzArr.push(x, y, z);
        colArr.push(0);
        szArr.push(2);
      }
    }
    for (let i = 0; i < EARTH_BEACONS.length; i += 1) {
      const lr = EARTH_BEACONS[i][0] * 0.01745329;
      const ln = EARTH_BEACONS[i][1] * 0.01745329;
      xyzArr.push(Math.cos(lr) * Math.cos(ln), Math.sin(lr), Math.cos(lr) * Math.sin(ln));
      colArr.push(2);
      szArr.push(5);
    }
    const n = colArr.length;
    s.xyz = new Float32Array(xyzArr);
    s.color = new Uint8Array(colArr);
    s.size = new Float32Array(szArr);
    s.ox = new Float32Array(n);
    s.oy = new Float32Array(n);
    s.vx = new Float32Array(n);
    s.vy = new Float32Array(n);
    s.projX = new Float32Array(n);
    s.projY = new Float32Array(n);
    s.vis = new Uint8Array(n);
    s.count = n;

    const ringAngles = new Float32Array(s.ringCount);
    for (let i = 0; i < s.ringCount; i += 1) {
      ringAngles[i] = (Math.PI * 2 * i) / s.ringCount;
    }
    s.ringAngles = ringAngles;

    const sizeCanvas = () => {
      const w = Math.max(160, Math.round(wrap.offsetWidth || 220));
      const h = Math.max(160, Math.round(wrap.offsetHeight || 220));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      s.w = w; s.h = h; s.dpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      syncRect();
    };

    const drawAndStep = (dt) => {
      const { w, h, dpr, rotY, xyz, color, size, ox, oy, vx, vy, count, ringAngles, ringCount } = s;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const rad = Math.min(w, h) * 0.36;
      const cosT = 0.9610554;
      const sinT = 0.2763556;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosOrb = Math.cos(-0.34);
      const sinOrb = Math.sin(-0.34);
      const orbRx = rad * 1.28;
      const orbRy = rad * 0.32;

      const scale = dt * 60;
      const k = 0.12 * scale;
      const dampPow = Math.pow(0.80, scale);
      const repR = Math.max(70, w * 0.30);
      const repR2 = repR * repR;
      const invR = 1 / repR;
      const px = s.ptrX;
      const py = s.ptrY;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Rear dotted particle orbital ring
      ctx.fillStyle = 'rgba(82, 90, 104, 0.34)';
      ctx.beginPath();
      for (let i = 0; i < ringCount; i += 1) {
        const a = ringAngles[i] + rotY * 0.55;
        const sa = Math.sin(a);
        if (sa >= 0) continue;
        const lx = Math.cos(a) * orbRx;
        const ly = sa * orbRy;
        ctx.rect((cx + lx * cosOrb - ly * sinOrb - 1) | 0, (cy + lx * sinOrb + ly * cosOrb - 1) | 0, 2, 2);
      }
      ctx.fill();

      // Rear satellite particle
      const satA = rotY * 1.65;
      const satSin = Math.sin(satA);
      const slx = Math.cos(satA) * orbRx;
      const sly = satSin * orbRy;
      const satX = cx + slx * cosOrb - sly * sinOrb;
      const satY = cy + slx * sinOrb + sly * cosOrb;
      if (satSin < 0) {
        ctx.fillStyle = '#d94618';
        ctx.fillRect((satX - 3) | 0, (satY - 3) | 0, 6, 6);
      }

      // Reuse pre-allocated scratch buffers (zero per-frame GC!)
      const projX = s.projX;
      const projY = s.projY;
      const vis = s.vis;
      vis.fill(0);

      const runSpring = s.ptrOn || !s.settled;
      let maxMotion = 0;

      for (let i = 0; i < count; i += 1) {
        const j = i * 3;
        const bx = xyz[j];
        const by = xyz[j + 1];
        const bz = xyz[j + 2];
        const x1 = bx * cosY - bz * sinY;
        const z1 = bx * sinY + bz * cosY;
        const z2 = by * sinT + z1 * cosT;
        const c = color[i];
        const minZ = c === 2 ? 0.04 : c === 1 ? -0.05 : -0.14;
        if (z2 < minZ) {
          if (runSpring) {
            ox[i] *= dampPow; oy[i] *= dampPow;
            vx[i] *= dampPow; vy[i] *= dampPow;
          }
          continue;
        }
        vis[i] = 1;
        const homeX = cx + x1 * rad;
        const homeY = cy - (by * cosT - z1 * sinT) * rad;
        if (!runSpring) {
          projX[i] = homeX;
          projY[i] = homeY;
          continue;
        }
        let curOx = ox[i];
        let curOy = oy[i];
        let curVx = vx[i] - curOx * k;
        let curVy = vy[i] - curOy * k;

        if (s.ptrOn) {
          const dx = homeX + curOx - px;
          const dy = homeY + curOy - py;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.1 && d2 < repR2) {
            const dist = Math.sqrt(d2);
            const f = (1 - dist * invR) * 6.8 * scale / dist;
            curVx += dx * f;
            curVy += dy * f;
          }
        }

        curVx *= dampPow;
        curVy *= dampPow;
        curOx += curVx * scale;
        curOy += curVy * scale;
        ox[i] = curOx;
        oy[i] = curOy;
        vx[i] = curVx;
        vy[i] = curVy;
        projX[i] = homeX + curOx;
        projY[i] = homeY + curOy;
        const m = (curVx < 0 ? -curVx : curVx) + (curVy < 0 ? -curVy : curVy) + (curOx < 0 ? -curOx : curOx) * 0.3 + (curOy < 0 ? -curOy : curOy) * 0.3;
        if (m > maxMotion) maxMotion = m;
      }
      if (runSpring && !s.ptrOn && maxMotion < 0.04) {
        ox.fill(0); oy.fill(0); vx.fill(0); vy.fill(0);
        s.settled = true;
      }

      // 3 clean batched fills (ocean -> land -> beacons)
      ctx.fillStyle = 'rgba(104, 112, 126, 0.42)';
      ctx.beginPath();
      for (let i = 0; i < count; i += 1) {
        if (!vis[i] || color[i] !== 0) continue;
        const sz = size[i];
        ctx.rect((projX[i] - sz * 0.5) | 0, (projY[i] - sz * 0.5) | 0, sz, sz);
      }
      ctx.fill();

      ctx.fillStyle = '#141518';
      ctx.beginPath();
      for (let i = 0; i < count; i += 1) {
        if (!vis[i] || color[i] !== 1) continue;
        const sz = size[i];
        ctx.rect((projX[i] - sz * 0.5) | 0, (projY[i] - sz * 0.5) | 0, sz, sz);
      }
      ctx.fill();

      ctx.fillStyle = '#d94618';
      ctx.beginPath();
      for (let i = 0; i < count; i += 1) {
        if (!vis[i] || color[i] !== 2) continue;
        const sz = size[i];
        ctx.rect((projX[i] - sz * 0.5) | 0, (projY[i] - sz * 0.5) | 0, sz, sz);
      }
      ctx.fill();

      // Front dotted particle orbital ring
      ctx.fillStyle = 'rgba(20, 21, 24, 0.28)';
      ctx.beginPath();
      for (let i = 0; i < ringCount; i += 1) {
        const a = ringAngles[i] + rotY * 0.55;
        const sa = Math.sin(a);
        if (sa < 0) continue;
        const lx = Math.cos(a) * orbRx;
        const ly = sa * orbRy;
        ctx.rect((cx + lx * cosOrb - ly * sinOrb - 1) | 0, (cy + lx * sinOrb + ly * cosOrb - 1) | 0, 2.2, 2.2);
      }
      ctx.fill();

      // Front satellite dot
      if (satSin >= 0) {
        ctx.fillStyle = '#d94618';
        ctx.fillRect((satX - 3.5) | 0, (satY - 3.5) | 0, 7, 7);
        ctx.fillStyle = '#f4f6f9';
        ctx.fillRect((satX - 1) | 0, (satY - 1) | 0, 2, 2);
      }
    };

    const blast = (bx, by, power = 11.5) => {
      if (!s.revealed || s.reduced) return;
      s.settled = false;
      const ox = bx ?? s.w * 0.5;
      const oy = by ?? s.h * 0.5;
      const maxR = s.w * 0.78;
      const maxR2 = maxR * maxR;
      const invR = 1 / maxR;
      const { count, projX, projY, vis } = s;
      for (let i = 0; i < count; i += 1) {
        if (!vis[i]) continue;
        const dx = projX[i] - ox;
        const dy = projY[i] - oy;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0.1 && d2 < maxR2) {
          const dist = Math.sqrt(d2);
          const f = (1 - dist * invR) * power / dist;
          s.vx[i] += dx * f;
          s.vy[i] += dy * f;
        }
      }
      if (s.boost < 1.9) s.boost = 1.9;
    };

    const tick = (now) => {
      s.rafId = 0;
      if (disposed || !s.revealed || document.hidden) return;
      const dt = s.lastTs ? Math.min(0.033, Math.max(0.008, (now - s.lastTs) / 1000)) : 0.016;
      s.lastTs = now;
      s.boost *= Math.pow(0.92, dt * 60);
      // Gently slow rotation on hover so dots part cleanly around the cursor like the Dino!
      s.rotY += ((s.ptrOn ? 0.12 : s.velY) + s.boost) * dt;
      drawAndStep(dt);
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
    drawAndStep(0.016);
    if (revealed && !s.reduced) wake();

    const onEnter = () => { syncRect(); };
    const onMove = (e) => {
      if (s.reduced || !s.revealed) return;
      if (s.dirtyRect) syncRect();
      s.ptrX = e.clientX - s.rectLeft;
      s.ptrY = e.clientY - s.rectTop;
      s.ptrOn = true;
      s.settled = false;
      wake();
    };
    const onLeave = () => { s.ptrOn = false; };
    const onTransitionEnd = () => { s.dirtyRect = true; };
    const onDown = (e) => {
      syncRect();
      blast(e.clientX - s.rectLeft, e.clientY - s.rectTop, 12.5);
      s.boost = 2.6;
      wake();
    };
    const onScroll = () => { s.dirtyRect = true; };
    const onPulse = () => { blast(undefined, undefined, 7.5); wake(); };
    const onVisibility = () => {
      if (document.hidden && s.rafId) { cancelAnimationFrame(s.rafId); s.rafId = 0; }
      else if (!document.hidden && s.revealed) wake();
    };
    let rt = 0;
    const onResize = () => { clearTimeout(rt); rt = setTimeout(() => { sizeCanvas(); drawAndStep(0.016); }, 160); };

    wrap.addEventListener('pointerenter', onEnter, { passive: true });
    wrap.addEventListener('pointermove', onMove, { passive: true });
    wrap.addEventListener('pointerleave', onLeave, { passive: true });
    wrap.addEventListener('pointerdown', onDown, { passive: true });
    wrap.addEventListener('transitionend', onTransitionEnd, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('technovation:about-pulse', onPulse);
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      disposed = true;
      clearTimeout(rt);
      if (s.rafId) { cancelAnimationFrame(s.rafId); s.rafId = 0; }
      wrap.removeEventListener('pointerenter', onEnter);
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerleave', onLeave);
      wrap.removeEventListener('pointerdown', onDown);
      wrap.removeEventListener('transitionend', onTransitionEnd);
      window.removeEventListener('scroll', onScroll);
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

/**
 * Pure background particle-drawn Meteor Shower across the entire About Us section
 * Activates automatically whenever Packet Runner score >= 500 (zero effect on gameplay!)
 * Sleeps at 0% CPU when inactive or tab hidden.
 */
export const AboutMeteorShower = memo(function AboutMeteorShower({ revealed }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let disposed = false;
    let active = false;
    let rafId = 0;
    let lastTs = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let rectLeft = 0;
    let rectTop = 0;
    let dirtyRect = true;
    let hadMeteors = false;
    let spawnT = 0;

    const meteors = [];
    const embers = [];

    const syncRect = () => {
      const r = canvas.getBoundingClientRect();
      rectLeft = r.left;
      rectTop = r.top;
      dirtyRect = false;
    };

    const size = () => {
      w = Math.max(320, Math.round(canvas.offsetWidth || window.innerWidth));
      h = Math.max(240, Math.round(canvas.offsetHeight || window.innerHeight));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      syncRect();
    };

    const spawnMeteor = () => {
      if (meteors.length >= 14) return;
      const startX = w * (0.28 + Math.random() * 0.92);
      const startY = -20 - Math.random() * 60;
      const speed = 290 + Math.random() * 240;
      const ang = Math.PI * (0.68 + Math.random() * 0.08); // sleek top-right -> bottom-left angle
      const vx = Math.cos(ang) * speed;
      const vy = Math.sin(ang) * speed;
      const invSpd = 1 / speed;
      meteors.push({
        x: startX,
        y: startY,
        vx,
        vy,
        dirX: -vx * invSpd,
        dirY: -vy * invSpd,
        len: 7 + Math.floor(Math.random() * 6),
        sz: Math.random() > 0.45 ? 4 : 3,
        emberT: 0,
      });
    };

    const tick = (now) => {
      rafId = 0;
      if (disposed || document.hidden) return;
      const dt = lastTs ? Math.min(0.033, Math.max(0.008, (now - lastTs) / 1000)) : 0.016;
      lastTs = now;

      if (active && revealed) {
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnMeteor();
          spawnT = 0.24 + Math.random() * 0.36;
        }
      }

      if (dirtyRect) syncRect();

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Move meteors & publish viewport coordinates to Pretext zero-GC buffer
      for (let i = meteors.length - 1; i >= 0; i -= 1) {
        const m = meteors[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;

        const { dirX, dirY } = m;

        // Occasional trailing ember spark
        m.emberT -= dt;
        if (m.emberT <= 0 && embers.length < 48) {
          m.emberT = 0.08 + Math.random() * 0.08;
          embers.push({
            x: m.x,
            y: m.y,
            vx: dirX * 35 + (Math.random() - 0.5) * 32,
            vy: dirY * 35 + (Math.random() - 0.5) * 32,
            life: 0.45 + Math.random() * 0.3,
            maxLife: 0.75,
            c: Math.random() > 0.45 ? 1 : 0,
          });
        }

        if (m.x < -120 || m.y > h + 80) {
          if (m.y > h - 10 && embers.length < 44) {
            for (let k = 0; k < 4; k += 1) {
              embers.push({
                x: m.x,
                y: h - 4,
                vx: (Math.random() - 0.5) * 90,
                vy: -40 - Math.random() * 70,
                life: 0.38,
                maxLife: 0.38,
                c: 1,
              });
            }
          }
          meteors.splice(i, 1);
        }
      }

      // Batched 3-color trail rendering (reduces ~140 fill state switches -> 3 fills/frame!)
      const mCount = meteors.length;
      if (mCount) {
        for (let band = 0; band < 3; band += 1) {
          ctx.fillStyle = band === 0 ? '#d94618' : band === 1 ? '#141518' : '#68707e';
          ctx.globalAlpha = band === 0 ? 0.88 : band === 1 ? 0.58 : 0.32;
          ctx.beginPath();
          for (let i = 0; i < mCount; i += 1) {
            const m = meteors[i];
            const { dirX, dirY } = m;
            const tStart = band === 0 ? 0 : band === 1 ? 3 : 6;
            const tEnd = band === 0 ? Math.min(3, m.len) : band === 1 ? Math.min(6, m.len) : m.len;
            for (let t = tStart; t < tEnd; t += 1) {
              const dist = t * (m.sz * 2.1);
              const sz = t === 0 ? m.sz + 1 : Math.max(2, m.sz - (t > 4 ? 1 : 0));
              ctx.rect((m.x + dirX * dist) | 0, (m.y + dirY * dist) | 0, sz, sz);
            }
          }
          ctx.fill();
        }
      }

      // Batched 2-color ember rendering
      for (let i = embers.length - 1; i >= 0; i -= 1) {
        const e = embers[i];
        e.life -= dt;
        if (e.life <= 0) { embers.splice(i, 1); continue; }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      }
      if (embers.length) {
        ctx.globalAlpha = 0.62;
        ctx.fillStyle = '#d94618';
        ctx.beginPath();
        for (let i = 0; i < embers.length; i += 1) {
          const e = embers[i];
          if (e.c === 1) ctx.rect(e.x | 0, e.y | 0, 2, 2);
        }
        ctx.fill();
        ctx.fillStyle = '#141518';
        ctx.beginPath();
        for (let i = 0; i < embers.length; i += 1) {
          const e = embers[i];
          if (e.c === 0) ctx.rect(e.x | 0, e.y | 0, 2, 2);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Update shared Pretext meteor field only when active or just cleared
      const capped = Math.min(14, mCount);
      METEOR_FIELD.count = capped;
      for (let i = 0; i < capped; i += 1) {
        METEOR_FIELD.coords[i * 2] = meteors[i].x + rectLeft;
        METEOR_FIELD.coords[i * 2 + 1] = meteors[i].y + rectTop;
      }
      if (capped > 0 || hadMeteors) {
        hadMeteors = capped > 0;
        notifyMeteorListeners();
      }

      if ((active && revealed) || meteors.length || embers.length) {
        rafId = requestAnimationFrame(tick);
      } else {
        lastTs = 0;
      }
    };

    const wake = () => {
      if (disposed || reduced || rafId || document.hidden) return;
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    };

    const onMeteorEvent = (e) => {
      active = Boolean(e.detail && e.detail.active);
      if (active && revealed) {
        spawnMeteor();
        spawnT = 0.16;
        wake();
      }
    };

    const onVisibility = () => {
      if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      else if (!document.hidden && (active || meteors.length)) wake();
    };

    const onScroll = () => { dirtyRect = true; };

    size();
    window.addEventListener('technovation:meteor-shower', onMeteorEvent);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', size, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (hadMeteors) {
        METEOR_FIELD.count = 0;
        notifyMeteorListeners();
      }
      window.removeEventListener('technovation:meteor-shower', onMeteorEvent);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', size);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [revealed]);

  return <canvas ref={canvasRef} className="about-meteor-canvas" aria-hidden="true" />;
});
