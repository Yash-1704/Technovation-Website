export function renderLegacyPosterToCanvas(c, m) {
  const ctx = c.getContext('2d');
  const cw = c.width;
  const ch = c.height;
  ctx.save();
  ctx.scale(cw / 640, ch / 440);

  // Colored outer editorial frame (matches blue/orange/green poster border in reference)
  ctx.fillStyle = m.color;
  ctx.beginPath();
  ctx.roundRect(0, 0, 640, 440, 18);
  ctx.fill();

  // Inner dark charcoal illustration stage
  const px = 22;
  const py = 22;
  const pw = 596;
  const ph = 396;
  ctx.fillStyle = '#1b1815';
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 12);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 12);
  ctx.clip();

  // Subtle colored radial studio highlight inside poster window
  const wg = ctx.createRadialGradient(px + pw * 0.56, py + ph * 0.42, 16, px + pw * 0.54, py + ph * 0.46, 360);
  wg.addColorStop(0, m.color);
  wg.addColorStop(0.58, '#28221d');
  wg.addColorStop(1, '#161310');
  ctx.globalAlpha = 0.48;
  ctx.fillStyle = wg;
  ctx.fillRect(px, py, pw, ph);
  ctx.globalAlpha = 1;

  // Fine architectural blueprint grid inside window
  ctx.strokeStyle = 'rgba(255, 250, 244, 0.08)';
  ctx.lineWidth = 1;
  for (let gx = px + 44; gx < px + pw; gx += 44) {
    ctx.beginPath(); ctx.moveTo(gx, py); ctx.lineTo(gx, py + ph); ctx.stroke();
  }
  for (let gy = py + 44; gy < py + ph; gy += 44) {
    ctx.beginPath(); ctx.moveTo(px, gy); ctx.lineTo(px + pw, gy); ctx.stroke();
  }

  // Geometric artwork emblem centered slightly right
  const cx = px + pw * 0.56;
  const cy = py + ph * 0.48;
  ctx.strokeStyle = m.accent;
  ctx.fillStyle = m.color;
  ctx.lineWidth = 3.2;

  if (m.pattern === 'nodes') {
    const pts = [[-130, -50], [-40, 45], [50, -65], [140, 20], [-20, -105], [90, 95]];
    ctx.beginPath();
    pts.forEach(([x1, y1], i) => {
      pts.slice(i + 1).forEach(([x2, y2]) => {
        if (Math.hypot(x2 - x1, y2 - y1) < 185) {
          ctx.moveTo(cx + x1, cy + y1);
          ctx.lineTo(cx + x2, cy + y2);
        }
      });
    });
    ctx.stroke();
    pts.forEach(([x, y]) => {
      ctx.beginPath(); ctx.arc(cx + x, cy + y, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.stroke();
    });
  } else if (m.pattern === 'circuit') {
    ctx.strokeRect(cx - 86, cy - 66, 172, 132);
    ctx.strokeRect(cx - 50, cy - 38, 100, 76);
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 22, cy - 66); ctx.lineTo(cx + i * 22, cy - 112);
      ctx.moveTo(cx + i * 22, cy + 66); ctx.lineTo(cx + i * 22, cy + 112);
      ctx.stroke();
    }
  } else if (m.pattern === 'waves') {
    for (let w = 0; w < 4; w++) {
      ctx.beginPath();
      for (let x = -190; x <= 190; x += 8) {
        const y = Math.sin(x * 0.032 + w * 0.9) * (34 + w * 12);
        if (x === -190) ctx.moveTo(cx + x, cy + y);
        else ctx.lineTo(cx + x, cy + y);
      }
      ctx.stroke();
    }
  } else if (m.pattern === 'radar' || m.pattern === 'spiral') {
    for (let r = 30; r <= 145; r += 30) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 128, cy - 62); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 76, cy - 42, 8, 0, Math.PI * 2); ctx.fill();
    ctx.stroke();
  } else {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.strokeRect(
        cx + Math.cos(a) * 66 - 44,
        cy + Math.sin(a) * 48 - 30,
        88,
        60
      );
    }
  }

  // Top-right colored pill badge matching "● Lido Swim" in reference screenshots
  const pillLabel = `${m.year} · ${m.title}`;
  ctx.font = '700 16px "Space Grotesk", sans-serif';
  const tw = ctx.measureText(pillLabel).width;
  const pillW = tw + 40;
  const pillX = px + pw - pillW - 18;
  const pillY = py + 18;
  ctx.fillStyle = m.color;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, 32, 16);
  ctx.fill();
  ctx.fillStyle = m.ink;
  ctx.beginPath();
  ctx.arc(pillX + 16, pillY + 16, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.textBaseline = 'middle';
  ctx.fillText(pillLabel, pillX + 27, pillY + 17);

  // Stacked editorial display headline at bottom-left (matching "Dive into summer")
  ctx.textBaseline = 'alphabetic';
  const lines = m.verticalTitle.split('\n');
  ctx.font = '700 40px "Space Grotesk", sans-serif';
  const baseLineY = py + ph - 28;
  lines.forEach((line, idx) => {
    const y = baseLineY - (lines.length - 1 - idx) * 42;
    ctx.fillStyle = '#fffaf4';
    ctx.fillText(line, px + 24, y);
  });

  // Metric stamp bottom-right
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(255, 250, 244, 0.72)';
  ctx.textAlign = 'right';
  ctx.fillText(`${m.metricA.value} ${m.metricA.label}`, px + pw - 22, py + ph - 26);

  ctx.restore();
  ctx.restore();
}
