/**
 * Renders crisp architectural & hardware schematic exhibition posters sized dynamically
 * to the milestone's exact aspect ratio so WebGL textures never clip or stretch.
 * Offscreen poster bitmaps are cached in a bounded module-level Map to prevent regeneration.
 */
const MAX_POSTER_CACHE = 32;
const posterCache = new Map();

function seeded(idx, offset) {
  const x = Math.sin(idx * 127.1 + offset * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function makeCacheKey(milestone, index, w, h) {
  return `${milestone?.id || milestone?.scene || ''}|${index}|${w}x${h}|${milestone?.year || ''}|${milestone?.title || ''}|${milestone?.subtitle || ''}`;
}

export function clearLegacyPosterCache() {
  posterCache.clear();
}

function drawPoster(ctx, w, h, milestone, index) {
  const unit = h / 900;
  const W = w / unit; // Logical width at 900px height (varies cleanly with aspect ratio)
  const cx = W * 0.5;
  const padX = Math.max(42, W * 0.085);
  const innerW = W - padX * 2;

  ctx.save();
  ctx.scale(unit, unit);

  // Obsidian gallery plate ground
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 900);
  bgGrad.addColorStop(0, '#1e1c24');
  bgGrad.addColorStop(0.5, '#15141a');
  bgGrad.addColorStop(1, '#100f14');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, 900);

  const focalX = W * (0.34 + seeded(index, 1) * 0.32);
  const focalY = 260 + seeded(index, 2) * 160;

  // Ambient keylight wash
  const glow = ctx.createRadialGradient(focalX, focalY, 8, focalX, focalY, Math.min(W, 560) * 0.72);
  glow.addColorStop(0, 'rgba(174, 181, 191, 0.28)');
  glow.addColorStop(0.45, 'rgba(174, 181, 191, 0.11)');
  glow.addColorStop(1, 'rgba(16, 15, 20, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 900);

  // Precision drafting grid inside safe frame
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 1;
  for (let gx = padX; gx <= W - padX; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, 48);
    ctx.lineTo(gx, 720);
    ctx.stroke();
  }
  for (let gy = 48; gy <= 720; gy += 40) {
    ctx.beginPath();
    ctx.moveTo(padX, gy);
    ctx.lineTo(W - padX, gy);
    ctx.stroke();
  }

  ctx.save();
  switch (milestone.scene) {
    case 'network_mesh': {
      const nodes = [];
      for (let i = 0; i < 10; i++) {
        nodes.push([
          padX + 24 + seeded(index, 10 + i) * (innerW - 48),
          140 + seeded(index, 30 + i) * 460,
        ]);
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dist = Math.hypot(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1]);
          if (dist < Math.max(175, innerW * 0.56)) {
            ctx.strokeStyle = i % 3 === 0 ? 'rgba(174, 181, 191, 0.52)' : 'rgba(255, 255, 255, 0.16)';
            ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.2;
            ctx.beginPath();
            ctx.moveTo(nodes[i][0], nodes[i][1]);
            ctx.lineTo(nodes[j][0], nodes[j][1]);
            ctx.stroke();
          }
        }
      }
      nodes.forEach(([nx, ny], idx) => {
        ctx.fillStyle = idx % 3 === 0 ? '#aeb5bf' : '#1b1a22';
        ctx.strokeStyle = idx % 3 === 0 ? '#cfd5df' : 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(nx, ny, idx % 3 === 0 ? 10 : 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      break;
    }

    case 'pcb_traces': {
      const boxW = Math.min(165, innerW * 0.42);
      const bx = cx - boxW * 0.5;
      const by = 295;
      ctx.fillStyle = '#0e0e12';
      ctx.strokeStyle = 'rgba(174, 181, 191, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.fillRect(bx, by, boxW, boxW);
      ctx.strokeRect(bx, by, boxW, boxW);

      ctx.strokeStyle = 'rgba(174, 181, 191, 0.65)';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 5; i++) {
        const y = by + 22 + i * ((boxW - 44) / 4);
        const leg = 34 + i * 10;
        ctx.beginPath();
        ctx.moveTo(bx, y);
        ctx.lineTo(bx - leg, y);
        ctx.lineTo(bx - leg - 26, y - 26);
        ctx.lineTo(padX + 12, y - 26);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(bx + boxW, y);
        ctx.lineTo(bx + boxW + leg, y);
        ctx.lineTo(bx + boxW + leg + 26, y + 26);
        ctx.lineTo(W - padX - 12, y + 26);
        ctx.stroke();

        ctx.fillStyle = '#cfd5df';
        ctx.beginPath();
        ctx.arc(padX + 12, y - 26, 4.5, 0, Math.PI * 2);
        ctx.arc(W - padX - 12, y + 26, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let p = 0; p < 4; p++) {
        const px = bx + 22 + p * ((boxW - 44) / 3);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, by);
        ctx.lineTo(px, 145 + (p % 2) * 30);
        ctx.moveTo(px, by + boxW);
        ctx.lineTo(px, 605 - (p % 2) * 28);
        ctx.stroke();
      }
      break;
    }

    case 'rover_lidar': {
      const cy = 385;
      const maxR = Math.min(220, innerW * 0.45);
      [0.26, 0.5, 0.76, 1].forEach((f, idx) => {
        ctx.strokeStyle = idx === 2 ? 'rgba(174, 181, 191, 0.65)' : 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = idx === 2 ? 2 : 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * f, 0, Math.PI * 2);
        ctx.stroke();
      });
      const sweep = ctx.createRadialGradient(cx, cy, 8, cx, cy, maxR);
      sweep.addColorStop(0, 'rgba(174, 181, 191, 0.42)');
      sweep.addColorStop(1, 'rgba(174, 181, 191, 0.02)');
      ctx.fillStyle = sweep;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, -Math.PI * 0.65, -Math.PI * 0.15);
      ctx.closePath();
      ctx.fill();

      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const dist = maxR * (0.45 + seeded(index, 70 + i) * 0.48);
        ctx.fillStyle = dist < maxR * 0.72 ? '#cfd5df' : 'rgba(255, 255, 255, 0.62)';
        ctx.fillRect(cx + Math.cos(a) * dist - 3, cy + Math.sin(a) * dist - 3, 5.5, 5.5);
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'oscilloscope': {
      const xStart = padX + 8;
      const xEnd = W - padX - 8;
      const span = Math.max(80, xEnd - xStart);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(xStart, 385);
      ctx.lineTo(xEnd, 385);
      ctx.stroke();

      ctx.strokeStyle = '#cfd5df';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = xStart; x <= xEnd; x += 4) {
        const t = (x - xStart) / span;
        const y = 385 - Math.sin(t * Math.PI * 6 + index) * 112 * Math.exp(-Math.pow((t - 0.5) * 1.9, 2));
        if (x === xStart) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let x = xStart; x <= xEnd; x += 5) {
        const t = (x - xStart) / span;
        const y = 385 + Math.cos(t * Math.PI * 10 + index * 0.7) * 48;
        if (x === xStart) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      break;
    }

    case 'terminal_rack': {
      const rackW = innerW - 24;
      const rx = padX + 12;
      for (let row = 0; row < 6; row++) {
        const y = 165 + row * 78;
        ctx.fillStyle = '#1b1a22';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 1.5;
        ctx.fillRect(rx, y, rackW, 54);
        ctx.strokeRect(rx, y, rackW, 54);

        const active = (row + index) % 3 === 0;
        ctx.fillStyle = active ? '#aeb5bf' : 'rgba(255, 255, 255, 0.32)';
        ctx.fillRect(rx + 16, y + 21, 11, 11);

        const maxBars = Math.max(4, Math.floor((rackW - 60) / 17));
        const bars = Math.min(maxBars, 6 + Math.round(seeded(index, 90 + row) * (maxBars - 6)));
        for (let b = 0; b < bars; b++) {
          ctx.fillStyle = b > bars - 3 ? '#cfd5df' : 'rgba(255, 255, 255, 0.22)';
          ctx.fillRect(rx + 46 + b * 17, y + 18, 10, 18);
        }
      }
      break;
    }

    case 'stage_beams': {
      const trussW = innerW - 24;
      const trussX = padX + 12;
      for (let i = 0; i < 4; i++) {
        const sx = trussX + ((i + 0.5) / 4) * trussW;
        const beam = ctx.createLinearGradient(sx, 105, cx, 645);
        beam.addColorStop(0, i % 2 === 0 ? 'rgba(174, 181, 191, 0.36)' : 'rgba(255, 255, 255, 0.14)');
        beam.addColorStop(1, 'rgba(16, 15, 20, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(sx - 10, 105);
        ctx.lineTo(sx + 10, 105);
        ctx.lineTo(cx + (i - 1.5) * (innerW * 0.25) + 64, 645);
        ctx.lineTo(cx + (i - 1.5) * (innerW * 0.25) - 64, 645);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(trussX, 100, trussW, 14);
      break;
    }

    default: {
      const cy = 365;
      const outerR = Math.min(165, innerW * 0.38);
      ctx.strokeStyle = 'rgba(174, 181, 191, 0.58)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - outerR * 1.2, cy);
      ctx.lineTo(cx + outerR * 1.2, cy);
      ctx.moveTo(cx, cy - outerR * 1.2);
      ctx.lineTo(cx, cy + outerR * 1.2);
      ctx.stroke();
      ctx.fillStyle = '#aeb5bf';
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Outer frame & subtle exhibition mat inset safely within card bounds
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, W - 4, 896);

  const mat = 22;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(mat, mat, W - mat * 2, 900 - mat * 2);

  // Year badge aligned inside safe horizontal bounds
  const badgeX = padX;
  const badgeY = 38;
  ctx.fillStyle = 'rgba(14, 13, 17, 0.86)';
  ctx.fillRect(badgeX, badgeY, 80, 32);
  ctx.strokeStyle = 'rgba(174, 181, 191, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(badgeX, badgeY, 80, 32);
  ctx.font = '700 13.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#cfd5df';
  ctx.fillText(String(milestone.year), badgeX + 20, badgeY + 21);

  // Bottom frosted label plate cleanly inside safe margin
  const footerGrad = ctx.createLinearGradient(0, 718, 0, 876);
  footerGrad.addColorStop(0, 'rgba(16, 15, 20, 0)');
  footerGrad.addColorStop(0.35, 'rgba(16, 15, 20, 0.88)');
  footerGrad.addColorStop(1, 'rgba(16, 15, 20, 0.98)');
  ctx.fillStyle = footerGrad;
  ctx.fillRect(mat + 1, 718, W - mat * 2 - 2, 158);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, 764);
  ctx.lineTo(W - padX, 764);
  ctx.stroke();

  let titleSize = 26;
  ctx.font = `700 ${titleSize}px "Manrope Variable", system-ui, sans-serif`;
  while (titleSize > 16 && ctx.measureText(milestone.title).width > innerW) {
    titleSize -= 1;
    ctx.font = `700 ${titleSize}px "Manrope Variable", system-ui, sans-serif`;
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillText(milestone.title, padX, 806);

  const rawSub = milestone.subtitle || 'Technovation Archive';
  ctx.font = '500 13.5px "Manrope Variable", system-ui, sans-serif';
  let cleanSub = rawSub;
  while (cleanSub.length > 10 && ctx.measureText(cleanSub).width > innerW) {
    cleanSub = `${cleanSub.slice(0, -4).trim()}...`;
  }
  ctx.fillStyle = 'rgba(174, 181, 191, 0.92)';
  ctx.fillText(cleanSub, padX, 840);

  ctx.restore();
}

export function renderLegacyPlateToCanvas(canvas, milestone, index) {
  if (typeof document === 'undefined' || !canvas || typeof canvas.getContext !== 'function' || !milestone) {
    return;
  }
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx || w <= 0 || h <= 0) return;

  const key = makeCacheKey(milestone, index, w, h);
  const cached = posterCache.get(key);
  if (cached) {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(cached, 0, 0);
    return;
  }

  const offscreen = document.createElement('canvas');
  offscreen.width = w;
  offscreen.height = h;
  const offCtx = offscreen.getContext('2d');
  if (!offCtx) {
    drawPoster(ctx, w, h, milestone, index);
    return;
  }

  drawPoster(offCtx, w, h, milestone, index);
  if (posterCache.size >= MAX_POSTER_CACHE) {
    const oldestKey = posterCache.keys().next().value;
    if (oldestKey !== undefined) posterCache.delete(oldestKey);
  }
  posterCache.set(key, offscreen);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(offscreen, 0, 0);
}
