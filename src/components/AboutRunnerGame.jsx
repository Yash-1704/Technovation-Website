import { memo, useEffect, useRef, useState } from 'react';

const DINO_FRAMES = [
  [
    '0000000100000000',
    '0000000200000000',
    '0000001111111000',
    '0000011112211100',
    '0000011111111100',
    '0000011111000000',
    '0000011111110000',
    '1000111111000000',
    '1101111111100000',
    '1111111311000000',
    '0111111111000000',
    '0011111110000000',
    '0001100110000000',
    '0001000010000000',
    '0001100011000000',
  ],
  [
    '0000000100000000',
    '0000000200000000',
    '0000001111111000',
    '0000011112211100',
    '0000011111111100',
    '0000011111000000',
    '0000011111110000',
    '1000111111000000',
    '1101111111100000',
    '1111111311000000',
    '0111111111000000',
    '0011111110000000',
    '0000110100000000',
    '0000100100000000',
    '0000110110000000',
  ],
];

const DINO_DUCK = [
  '000000000000000000',
  '000000000000001000',
  '000000000000002000',
  '100000111111111110',
  '110111111111122111',
  '111111111311111111',
  '011111111111111000',
  '001100110000000000',
  '001100110000000000',
];

const BUG_FRAMES = [
  [
    '00200000200',
    '00010001000',
    '11011111011',
    '01112121110',
    '00111111100',
    '00010101000',
  ],
  [
    '00010001000',
    '00211111200',
    '00112121100',
    '01111111110',
    '11010101011',
    '00010001000',
  ],
];

const CRASH_TOASTS = [
  { code: 'HTTP 418', msg: 'teapot exception' },
  { code: 'SIGSEGV', msg: 'coffee_not_found' },
  { code: 'AWS BILL', msg: '$42,069.00 oops' },
  { code: 'CORS ERR', msg: 'blocked by vibes' },
  { code: 'GIT PUSH', msg: '--force on main' },
  { code: 'PANIC', msg: 'deployed on Friday' },
];

const CLEAR_TAGS = ['200 OK', 'ACK', 'TLS 1.3', 'SYN-ACK', 'EC2 UP', 'SSH OK', 'BGP +1'];
const HEX_TICKS = ['0x00', '10.0.0.1', '0x3F', '::1', '0x7E', '443/tcp', '0xA4', 'us-east-1'];
const PIXEL_COLORS = { 1: '#141518', 2: '#d94618', 3: '#646d7c' };

function makeSpriteCanvas(rows, px) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(rows[0].length * px);
  c.height = Math.ceil(rows.length * px);
  const cx = c.getContext('2d');
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r];
    for (let col = 0; col < row.length; col += 1) {
      const ch = row[col];
      if (ch === '0') continue;
      cx.fillStyle = PIXEL_COLORS[ch];
      cx.fillRect(Math.round(col * px), Math.round(r * px), Math.ceil(px), Math.ceil(px));
    }
  }
  return c;
}

const fmt5 = (n) => {
  const v = Math.floor(n);
  if (v < 10) return `0000${v}`;
  if (v < 100) return `000${v}`;
  if (v < 1000) return `00${v}`;
  if (v < 10000) return `0${v}`;
  return String(v);
};

const emitAboutPulse = () => {
  window.dispatchEvent(new Event('technovation:about-pulse'));
};

/**
 * Ultra-fast Technical "Packet Runner"
 * - Pre-baked offscreen sprite bitmaps (1 drawImage vs 96 fillRect calls/frame!)
 * - Direct DOM ref updates for PKT/HI/RTT/COMBO (ZERO React re-renders during gameplay!)
 * - Dispatches `technovation:about-pulse` imperatively (zero parent tree re-renders!)
 * - Sleeps at 0% CPU outside Story 01 or when tab is hidden
 */
const AboutRunnerGame = memo(function AboutRunnerGame({ active = false, compact = false }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const audioRef = useRef(null);
  const scoreValRef = useRef(null);
  const hiWrapRef = useRef(null);
  const hiValRef = useRef(null);
  const rttValRef = useRef(null);
  const comboRef = useRef(null);

  const [hudMode, setHudMode] = useState('auto');
  const [crashObj, setCrashObj] = useState(null);
  const [sfxOn, setSfxOn] = useState(false);
  const [turboOn, setTurboOn] = useState(false);

  const gameRef = useRef({
    mode: 'auto',
    rafId: 0,
    lastTs: 0,
    speed: 310,
    dist: 0,
    score: 0,
    hi: 0,
    combo: 0,
    dinoY: 0,
    dinoVy: 0,
    ducking: false,
    onGround: true,
    legT: 0,
    obstacles: [],
    packets: [],
    sparks: [],
    popups: [],
    groundOffset: 0,
    nextSpawnIn: 0.68,
    nextPktIn: 1.35,
    shakeT: 0,
    width: 900,
    height: 152,
    dpr: 1,
    groundY: 118,
    dinoX: 74,
    active: false,
    reduced: false,
    uiThrottleT: 0,
    tagIdx: 0,
    sfx: false,
    turbo: false,
    sprites: null,
  });

  useEffect(() => { gameRef.current.sfx = sfxOn; }, [sfxOn]);
  useEffect(() => { gameRef.current.turbo = turboOn; }, [turboOn]);

  const playTone = (kind) => {
    if (!gameRef.current.sfx) return;
    try {
      if (!audioRef.current) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioRef.current = new Ctx();
      }
      const ctx = audioRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'crash' ? 'sawtooth' : 'square';
      if (kind === 'jump') {
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now); osc.stop(now + 0.1);
      } else if (kind === 'pkt') {
        osc.frequency.setValueAtTime(580, now);
        osc.frequency.setValueAtTime(840, now + 0.045);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now); osc.stop(now + 0.14);
      } else if (kind === 'crash') {
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(58, now + 0.22);
        gain.gain.setValueAtTime(0.075, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now); osc.stop(now + 0.25);
      }
    } catch {
      // ignore audio block
    }
  };

  useEffect(() => {
    gameRef.current.active = active;
    if (compact) return undefined;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;

    const g = gameRef.current;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    if (!g.sprites) {
      g.sprites = {
        dino0: makeSpriteCanvas(DINO_FRAMES[0], 3.2),
        dino1: makeSpriteCanvas(DINO_FRAMES[1], 3.2),
        duck: makeSpriteCanvas(DINO_DUCK, 3.2),
        bug0: makeSpriteCanvas(BUG_FRAMES[0], 3.2),
        bug1: makeSpriteCanvas(BUG_FRAMES[1], 3.2),
      };
    }

    g.reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let disposed = false;

    const syncHudDOM = () => {
      if (scoreValRef.current) scoreValRef.current.textContent = fmt5(g.score);
      if (hiValRef.current && hiWrapRef.current) {
        hiValRef.current.textContent = fmt5(g.hi);
        hiWrapRef.current.style.display = g.hi > 0 ? 'inline-flex' : 'none';
      }
      if (comboRef.current) {
        if (g.combo >= 2 && g.mode === 'live') {
          comboRef.current.textContent = `×${g.combo}`;
          comboRef.current.style.display = 'inline-block';
        } else {
          comboRef.current.style.display = 'none';
        }
      }
    };

    const sizeCanvas = () => {
      const w = Math.max(300, Math.round(wrap.offsetWidth || 880));
      const h = Math.max(122, Math.round(wrap.offsetHeight || 152));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      g.width = w; g.height = h; g.dpr = dpr;
      g.groundY = h - 32;
      g.dinoX = Math.max(46, Math.min(92, Math.round(w * 0.082)));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };

    const spawnBurst = (x, y, count, color) => {
      const maxAdd = Math.max(0, 28 - g.sparks.length);
      const n = count < maxAdd ? count : maxAdd;
      for (let i = 0; i < n; i += 1) {
        const ang = (Math.PI * 2 * i) / Math.max(1, n) + (Math.random() - 0.5) * 0.5;
        const spd = 68 + Math.random() * 145;
        g.sparks.push({
          x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 42,
          life: 0.4 + Math.random() * 0.25, maxLife: 0.65,
          sz: Math.random() > 0.45 ? 4 : 3,
          color: Math.random() > 0.4 ? color : '#141518',
        });
      }
    };

    const spawnPopup = (x, y, text, color = '#d94618') => {
      if (g.popups.length >= 6) g.popups.shift();
      g.popups.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
    };

    const spawnObstacle = () => {
      const r = Math.random();
      let kind = '404'; let w = 48; let h = 36; let yOffset = 0;
      if (r < 0.20) { kind = '404'; w = 48; h = 36; }
      else if (r < 0.36) { kind = '502'; w = 52; h = 40; }
      else if (r < 0.54) { kind = 'cors'; w = 42; h = 42; }
      else if (r < 0.72) { kind = 'aws'; w = 50; h = 34; }
      else if (r < 0.85) { kind = 'dhcp'; w = 32; h = 42; }
      else { kind = 'bug'; w = 36; h = 20; yOffset = Math.random() > 0.45 ? 46 : 22; }
      g.obstacles.push({ x: g.width + 24, w, h, yOffset, kind, cleared: false });
    };

    const spawnPacket = () => {
      g.packets.push({ x: g.width + 40, yOffset: 44 + Math.round(Math.random() * 36), bob: Math.random() * 6.28 });
    };

    const resetToLive = (label) => {
      g.mode = 'live'; g.score = 0; g.dist = 0; g.combo = 0;
      g.speed = g.turbo ? 430 : 330;
      g.dinoY = 0; g.dinoVy = 0; g.ducking = false; g.onGround = true;
      g.obstacles.length = 0; g.packets.length = 0; g.sparks.length = 0;
      g.nextSpawnIn = 0.52;
      syncHudDOM();
      setHudMode('live');
      setCrashObj(null);
      spawnPopup(g.dinoX + 30, g.groundY - 94, label, '#141518');
      emitAboutPulse();
    };

    const jump = () => {
      if (g.mode === 'auto') resetToLive('MANUAL');
      else if (g.mode === 'dead') { resetToLive('REBOOT 0ms'); return; }
      if (g.onGround) {
        g.dinoVy = g.turbo ? -555 : -530;
        g.onGround = false; g.ducking = false;
        spawnBurst(g.dinoX + 18, g.groundY - 4, 5, '#8a93a3');
        playTone('jump');
      }
    };

    const drawObstacle = (o) => {
      const top = (g.groundY - o.h - o.yOffset) | 0;
      const ox = o.x | 0;
      if (o.kind === '404' || o.kind === '502') {
        ctx.fillStyle = '#141518';
        ctx.fillRect(ox, top, o.w, o.h);
        ctx.fillStyle = o.kind === '502' ? '#234b8a' : '#d94618';
        ctx.fillRect(ox, top, o.w, 4);
        ctx.fillStyle = '#e5e9ef';
        ctx.font = '700 13px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(o.kind, ox + (o.w >> 1), top + ((o.h * 0.56) | 0));
      } else if (o.kind === 'cors') {
        ctx.fillStyle = '#d94618';
        ctx.fillRect(ox, top, o.w, o.h);
        ctx.fillStyle = '#141518';
        ctx.fillRect(ox - 2, top - 3, o.w + 4, 4);
        ctx.fillRect(ox, top + 10, o.w, 2);
        ctx.fillRect(ox, top + 20, o.w, 2);
        ctx.fillRect(ox, top + 30, o.w, 2);
        ctx.fillStyle = '#f5f7fa';
        ctx.font = '700 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('CORS', ox + (o.w >> 1), top + ((o.h * 0.55) | 0));
      } else if (o.kind === 'aws') {
        ctx.fillStyle = '#141518';
        ctx.fillRect(ox + 6, top + 8, 10, o.h - 8);
        ctx.fillRect(ox + 22, top, 12, o.h);
        ctx.fillRect(ox + 38, top + 12, 10, o.h - 12);
        ctx.fillStyle = '#d94618';
        ctx.fillRect(ox + 22, top - 4, 12, 4);
        ctx.fillStyle = '#141518';
        ctx.font = '700 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('$', ox + 28, top - 8);
      } else if (o.kind === 'dhcp') {
        const cx = ox + (o.w >> 1);
        ctx.fillStyle = '#141518';
        ctx.fillRect(cx - 3, top + 10, 6, o.h - 10);
        ctx.fillRect(cx - 10, g.groundY - 6, 20, 6);
        ctx.fillStyle = (Math.floor(g.legT * 0.8) & 1) === 0 ? '#d94618' : '#234b8a';
        ctx.fillRect(cx - 6, top + 2, 12, 6);
        ctx.fillStyle = '#141518';
        ctx.fillRect(cx - 12, top - 6, 4, 4);
        ctx.fillRect(cx + 8, top - 6, 4, 4);
      } else if (o.kind === 'bug') {
        ctx.drawImage((Math.floor(g.legT * 1.4) & 1) === 0 ? g.sprites.bug0 : g.sprites.bug1, ox, top);
      }
    };

    const drawStatic = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);

      // Deep parallax server racks & cloud glyphs
      const rackSpan = 260;
      const rackShift = (g.groundOffset * 0.14) % rackSpan;
      for (let rx = -rackShift; rx < g.width + rackSpan; rx += rackSpan) {
        const idx = Math.abs(Math.round((rx + g.groundOffset * 0.14) / rackSpan));
        const bx = (rx + 60) | 0;
        if ((idx & 1) === 0) {
          ctx.fillStyle = 'rgba(20, 21, 24, 0.065)';
          ctx.fillRect(bx, g.groundY - 56, 22, 56);
          ctx.fillStyle = 'rgba(217, 70, 24, 0.18)';
          ctx.fillRect(bx + 4, g.groundY - 46, 4, 2);
          ctx.fillRect(bx + 4, g.groundY - 34, 4, 2);
        } else {
          ctx.fillStyle = 'rgba(20, 21, 24, 0.075)';
          ctx.fillRect(bx, 24, 34, 5);
          ctx.fillRect(bx + 7, 19, 20, 5);
        }
      }

      // Dashed ground line
      ctx.fillStyle = 'rgba(20, 21, 24, 0.30)';
      ctx.beginPath();
      const dashOff = g.groundOffset % 28;
      for (let gx = -dashOff; gx < g.width + 28; gx += 14) {
        ctx.rect(gx | 0, g.groundY, 7, 2);
      }
      ctx.fill();
      ctx.fillStyle = 'rgba(20, 21, 24, 0.12)';
      ctx.fillRect(0, g.groundY + 1, g.width, 1);

      // Hex address ruler ticks
      const tickSpan = 160;
      const tickOffset = g.groundOffset % tickSpan;
      ctx.font = '600 9px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(20, 21, 24, 0.28)';
      const baseIdx = Math.floor(g.groundOffset / tickSpan);
      for (let i = 0; i * tickSpan - tickOffset < g.width + 60; i += 1) {
        const tx = (i * tickSpan - tickOffset) | 0;
        ctx.fillRect(tx, g.groundY + 2, 1, 5);
        ctx.fillText(HEX_TICKS[(baseIdx + i) % HEX_TICKS.length], tx + 5, g.groundY + 9);
      }

      // Signal pulse
      const sigX = (((g.groundOffset * 1.4) % (g.width + 120)) - 60) | 0;
      ctx.fillStyle = 'rgba(217, 70, 24, 0.45)';
      ctx.fillRect(sigX, g.groundY - 1, 24, 3);

      for (let i = 0; i < g.obstacles.length; i += 1) drawObstacle(g.obstacles[i]);

      for (let i = 0; i < g.packets.length; i += 1) {
        const p = g.packets[i];
        const py = (g.groundY - p.yOffset + Math.sin(p.bob) * 4) | 0;
        const px = p.x | 0;
        ctx.fillStyle = '#d94618';
        ctx.fillRect(px, py, 12, 12);
        ctx.fillStyle = '#e8edf3';
        ctx.fillRect(px + 4, py + 4, 4, 4);
      }

      // Single drawImage call for pre-baked Cyber-Dino sprite!
      const isDuck = g.ducking && g.onGround && g.mode !== 'dead';
      const spr = isDuck ? g.sprites.duck : (g.onGround && g.mode !== 'dead' && (Math.floor(g.legT) & 1) === 1 ? g.sprites.dino1 : g.sprites.dino0);
      ctx.drawImage(spr, g.dinoX, (g.groundY - spr.height + g.dinoY) | 0);

      for (let i = 0; i < g.sparks.length; i += 1) {
        const sp = g.sparks[i];
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x | 0, sp.y | 0, sp.sz, sp.sz);
      }
      ctx.globalAlpha = 1;

      if (g.popups.length) {
        ctx.font = '700 10.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        for (let i = 0; i < g.popups.length; i += 1) {
          const pp = g.popups[i];
          const t = Math.max(0, pp.life / pp.maxLife);
          ctx.globalAlpha = t > 0.7 ? 1 : t * 1.4;
          ctx.fillStyle = pp.color;
          ctx.fillText(pp.text, pp.x | 0, pp.y | 0);
        }
        ctx.globalAlpha = 1;
      }
    };

    const tick = (now) => {
      g.rafId = 0;
      if (disposed || !g.active || document.hidden) return;
      const dt = g.lastTs ? Math.min(0.05, Math.max(0.004, (now - g.lastTs) / 1000)) : 0.016;
      g.lastTs = now;

      if (g.shakeT > 0) g.shakeT = Math.max(0, g.shakeT - dt);

      if (g.mode !== 'dead') {
        const base = g.turbo ? 430 : g.mode === 'live' ? 330 : 285;
        g.dist += g.speed * dt;
        g.groundOffset += g.speed * dt;
        g.speed = Math.min(g.turbo ? 680 : 540, base + (g.dist / 900) * 14);
        g.legT += dt * (g.speed / 28);

        if (g.mode === 'auto') {
          let shouldDuck = false;
          for (let i = 0; i < g.obstacles.length; i += 1) {
            const o = g.obstacles[i];
            const distAhead = o.x - (g.dinoX + 46);
            if (distAhead > -12 && distAhead < Math.max(76, g.speed * 0.25)) {
              if (o.kind === 'bug' && o.yOffset >= 38) shouldDuck = true;
              else if (g.onGround) {
                g.dinoVy = -520; g.onGround = false;
                spawnBurst(g.dinoX + 18, g.groundY - 4, 4, '#8a93a3');
              }
            }
          }
          g.ducking = shouldDuck;
        }

        g.dinoVy += (g.ducking && !g.onGround ? 2350 : 1520) * dt;
        g.dinoY += g.dinoVy * dt;
        if (g.dinoY >= 0) { g.dinoY = 0; g.dinoVy = 0; g.onGround = true; }

        g.nextSpawnIn -= dt;
        if (g.nextSpawnIn <= 0) {
          spawnObstacle();
          const minGap = Math.max(g.turbo ? 0.65 : 0.84, 1.62 - (g.speed - 280) / 520);
          g.nextSpawnIn = minGap + Math.random() * 0.68;
        }
        g.nextPktIn -= dt;
        if (g.nextPktIn <= 0) {
          spawnPacket();
          g.nextPktIn = 1.7 + Math.random() * 1.9;
        }

        const dH = g.ducking && g.onGround ? 24 : 42;
        const dL = g.dinoX + 10; const dR = g.dinoX + 36;
        const dB = g.groundY + g.dinoY - 2; const dT = dB - dH;

        for (let i = g.obstacles.length - 1; i >= 0; i -= 1) {
          const o = g.obstacles[i];
          o.x -= g.speed * dt;
          if (!o.cleared && o.x + o.w < g.dinoX) {
            o.cleared = true;
            if (g.mode === 'live') {
              g.combo += 1;
              g.score += 10 + Math.min(g.combo, 5) * 2;
              if (g.score > g.hi) g.hi = g.score;
              syncHudDOM();
              if (g.combo % 3 === 0) emitAboutPulse();
            }
            if (g.mode === 'live' || Math.random() < 0.55) {
              const tag = CLEAR_TAGS[g.tagIdx % CLEAR_TAGS.length];
              g.tagIdx += 1;
              spawnPopup(g.dinoX + 30, g.groundY - 90 + g.dinoY, g.combo >= 3 && g.mode === 'live' ? `${tag} ×${g.combo}` : tag, tag.includes('EC2') || tag.includes('SSH') ? '#d94618' : '#234b8a');
            }
          }
          if (o.x + o.w < -48) { g.obstacles.splice(i, 1); continue; }
          if (g.mode === 'live') {
            const oL = o.x + 5; const oR = o.x + o.w - 5;
            const oB = g.groundY - o.yOffset - 2; const oT = oB - o.h + 6;
            if (dR > oL && dL < oR && dB > oT && dT < oB) {
              const crash = CRASH_TOASTS[Math.floor(Math.random() * CRASH_TOASTS.length)];
              g.mode = 'dead'; g.shakeT = 0.22; g.combo = 0;
              if (g.score > g.hi) g.hi = g.score;
              spawnBurst(g.dinoX + 24, g.groundY - 24 + g.dinoY, 20, '#d94618');
              syncHudDOM();
              setHudMode('dead');
              setCrashObj(crash);
              playTone('crash');
              emitAboutPulse();
            }
          }
        }

        for (let i = g.packets.length - 1; i >= 0; i -= 1) {
          const p = g.packets[i];
          p.x -= g.speed * dt;
          p.bob += dt * 5;
          if (p.x < -30) { g.packets.splice(i, 1); continue; }
          const py = g.groundY - p.yOffset;
          if (dR > p.x - 4 && dL < p.x + 16 && dB > py - 4 && dT < py + 16) {
            g.packets.splice(i, 1);
            if (g.mode === 'live') {
              g.score += 25;
              if (g.score > g.hi) g.hi = g.score;
              syncHudDOM();
            }
            spawnBurst(p.x + 6, py + 6, 10, '#d94618');
            spawnPopup(p.x + 6, py - 10, '+25 PKT', '#d94618');
            playTone('pkt');
            emitAboutPulse();
          }
        }

        g.uiThrottleT += dt;
        if (g.uiThrottleT > 0.16) {
          g.uiThrottleT = 0;
          if (rttValRef.current) rttValRef.current.textContent = `${Math.max(1, Math.round(g.turbo ? 4 + Math.random() * 5 : 10 + Math.random() * 9))}ms`;
          if (g.mode === 'live') {
            g.score += 1;
            if (g.score > g.hi) g.hi = g.score;
            syncHudDOM();
          }
        }
      }

      for (let i = g.sparks.length - 1; i >= 0; i -= 1) {
        const sp = g.sparks[i];
        sp.life -= dt;
        if (sp.life <= 0) { g.sparks.splice(i, 1); continue; }
        sp.vy += 420 * dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt;
      }
      for (let i = g.popups.length - 1; i >= 0; i -= 1) {
        const pp = g.popups[i];
        pp.life -= dt;
        if (pp.life <= 0) { g.popups.splice(i, 1); continue; }
        pp.y -= 28 * dt;
      }

      if (g.shakeT > 0) {
        ctx.save();
        ctx.translate((Math.random() - 0.5) * 9 * (g.shakeT / 0.22), (Math.random() - 0.5) * 6 * (g.shakeT / 0.22));
        drawStatic();
        ctx.restore();
      } else {
        drawStatic();
      }

      if (g.active && !document.hidden) g.rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (disposed || g.reduced || !g.active || g.rafId) return;
      g.lastTs = 0;
      g.rafId = requestAnimationFrame(tick);
    };

    sizeCanvas();
    syncHudDOM();
    drawStatic();
    if (active) startLoop();

    const isSpaceKey = (e) => e.code === 'Space' || e.key === ' ' || e.key === 'Space' || e.key === 'Spacebar' || e.keyCode === 32;
    const isUpKey = (e) => e.code === 'ArrowUp' || e.key === 'ArrowUp';
    const isDownKey = (e) => e.code === 'ArrowDown' || e.key === 'ArrowDown';

    const onKeyDown = (e) => {
      if (!g.active) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (isSpaceKey(e) || isUpKey(e)) {
        e.preventDefault(); e.stopPropagation();
        if (!e.repeat) jump();
      } else if (isDownKey(e)) {
        e.preventDefault(); e.stopPropagation();
        g.ducking = true;
      }
    };
    const onKeyUp = (e) => {
      if (!g.active) return;
      if (isSpaceKey(e)) e.preventDefault();
      else if (isDownKey(e)) g.ducking = false;
    };
    const onPointerDown = (e) => { e.stopPropagation(); jump(); };
    const onExternalPing = (e) => {
      if (!g.active) return;
      const label = (e.detail && e.detail.label) || 'PING';
      const color = (e.detail && e.detail.color) || '#d94618';
      spawnPopup(g.dinoX + 52 + Math.random() * 140, g.groundY - 94, label, color);
      spawnBurst(g.dinoX + 26, g.groundY - 30 + g.dinoY, 6, color);
    };
    let rt = 0;
    const onResize = () => { clearTimeout(rt); rt = setTimeout(() => { sizeCanvas(); drawStatic(); }, 140); };
    const onVisibility = () => {
      if (document.hidden && g.rafId) { cancelAnimationFrame(g.rafId); g.rafId = 0; }
      else if (!document.hidden && g.active) startLoop();
    };

    wrap.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, { capture: true, passive: false });
    window.addEventListener('keyup', onKeyUp, { capture: true });
    window.addEventListener('technovation:runner-ping', onExternalPing);
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      disposed = true;
      clearTimeout(rt);
      if (g.rafId) { cancelAnimationFrame(g.rafId); g.rafId = 0; }
      wrap.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp, { capture: true });
      window.removeEventListener('technovation:runner-ping', onExternalPing);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [active, compact]);

  if (compact) {
    return (
      <div className="about-runner-compact" aria-hidden="true">
        <svg viewBox="0 0 160 28" className="about-runner-compact-svg" preserveAspectRatio="xMidYMax meet">
          <g transform="translate(18 4) scale(1.35)">
            <rect x="7" y="0" width="1.2" height="1.2" fill="#141518" />
            <rect x="7" y="1.2" width="1.2" height="1.2" fill="#d94618" />
            <rect x="6" y="2.4" width="7" height="4" fill="#141518" />
            <rect x="9" y="3.5" width="2" height="1.2" fill="#d94618" />
            <rect x="2" y="7" width="8" height="5" fill="#141518" />
            <rect x="3" y="12" width="2" height="4" fill="#141518" />
            <rect x="7" y="12" width="2" height="4" fill="#141518" />
          </g>
          <g transform="translate(106 8)">
            <rect x="0" y="0" width="24" height="16" fill="#141518" />
            <rect x="0" y="0" width="24" height="2.5" fill="#d94618" />
            <text x="12" y="11.5" textAnchor="middle" fill="#e5e9ef" fontSize="7" fontFamily="IBM Plex Mono, monospace" fontWeight="700">404</text>
          </g>
          <line x1="0" y1="25" x2="160" y2="25" stroke="rgba(20,21,24,0.34)" strokeWidth="1.5" strokeDasharray="4 4" />
        </svg>
      </div>
    );
  }

  return (
    <div className="about-runner" aria-label="Interactive Packet Runner mini-game">
      <div className="about-runner-hud">
        <div className="about-runner-left">
          <span className={`about-runner-badge is-${hudMode}`}>
            <i className="about-runner-dot" />
            {hudMode === 'dead' && crashObj ? crashObj.code : hudMode === 'live' ? 'LIVE' : 'AUTO'}
          </span>

          {hudMode === 'dead' && crashObj ? (
            <span className="about-runner-crash">{crashObj.msg}</span>
          ) : (
            <span className="about-runner-keys" aria-hidden="true">
              <kbd>SPACE</kbd>
              <kbd>↑</kbd>
              <kbd>↓</kbd>
            </span>
          )}

          <button
            type="button"
            className={`about-runner-toggle${turboOn ? ' is-on' : ''}`}
            onClick={(e) => { e.stopPropagation(); setTurboOn((v) => !v); }}
          >
            {turboOn ? 'TURBO 2×' : 'TURBO'}
          </button>

          <button
            type="button"
            className={`about-runner-toggle${sfxOn ? ' is-on' : ''}`}
            onClick={(e) => { e.stopPropagation(); setSfxOn((v) => !v); }}
          >
            {sfxOn ? 'SFX ON' : 'SFX OFF'}
          </button>
        </div>

        <div className="about-runner-right">
          <span ref={comboRef} className="about-runner-combo" style={{ display: 'none' }}>×2</span>
          <span className="about-runner-metric">
            <small>RTT</small>
            <span ref={rttValRef}>12ms</span>
          </span>
          <span ref={hiWrapRef} className="about-runner-metric is-muted" style={{ display: 'none' }}>
            <small>HI</small>
            <span ref={hiValRef}>00000</span>
          </span>
          <span className="about-runner-metric is-primary">
            <small>PKT</small>
            <span ref={scoreValRef}>00000</span>
          </span>
        </div>
      </div>

      <div
        ref={wrapRef}
        className="about-runner-stage"
        role="button"
        tabIndex={0}
        aria-label="Tap or press Space to make the cyber dino jump"
        onKeyDown={(e) => {
          if (e.code === 'Space' || e.key === ' ' || e.key === 'Space' || e.keyCode === 32) {
            e.preventDefault();
          }
        }}
      >
        <canvas ref={canvasRef} className="about-runner-canvas" />
      </div>
    </div>
  );
});

export default AboutRunnerGame;
