/**
 * Renders rich, nocturnal high-contrast atmospheric photography-style plates
 * onto offscreen canvases (2:3 portrait aspect) matching Technovation's obsidian
 * & glowing copper studio lighting palette.
 */
function seeded(idx, offset) {
  const x = Math.sin(idx * 127.1 + offset * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function renderLegacyPlateToCanvas(canvas, milestone, index) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(w / 600, h / 900);

  // Lifted obsidian-slate plate surface so every print separates crisply from #070606
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 900);
  bgGrad.addColorStop(0, '#222028');
  bgGrad.addColorStop(0.5, '#19171e');
  bgGrad.addColorStop(1, '#141318');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 600, 900);

  const focalX = 180 + seeded(index, 1) * 240;
  const focalY = 200 + seeded(index, 2) * 210;

  // Primary atmospheric copper-amber street/lab light pool
  const glow = ctx.createRadialGradient(focalX, focalY, 8, focalX, focalY, 460);
  glow.addColorStop(0, 'rgba(255, 224, 184, 0.96)');
  glow.addColorStop(0.16, 'rgba(255, 142, 60, 0.68)');
  glow.addColorStop(0.42, 'rgba(232, 96, 46, 0.30)');
  glow.addColorStop(0.76, 'rgba(64, 34, 24, 0.12)');
  glow.addColorStop(1, 'rgba(20, 19, 24, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 600, 900);

  // Secondary cool studio fill bounce to keep lower shadow tones definitive
  const secX = 600 - focalX;
  const secY = 620 + seeded(index, 3) * 140;
  const coolBounce = ctx.createRadialGradient(secX, secY, 10, secX, secY, 360);
  coolBounce.addColorStop(0, 'rgba(156, 178, 220, 0.24)');
  coolBounce.addColorStop(0.55, 'rgba(84, 96, 130, 0.10)');
  coolBounce.addColorStop(1, 'rgba(20, 19, 24, 0)');
  ctx.fillStyle = coolBounce;
  ctx.fillRect(0, 0, 600, 900);

  // Architectural silhouette + moody nocturnal subject framing per scene
  ctx.save();
  switch (milestone.scene) {
    case 'rainy_glass': {
      // Blurred bokeh city lamps behind glass pane
      for (let i = 0; i < 18; i++) {
        const bx = 40 + seeded(index, 10 + i) * 520;
        const by = 60 + seeded(index, 40 + i) * 760;
        const br = 12 + seeded(index, 70 + i) * 44;
        const bg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
        const warm = i % 3 !== 0;
        bg.addColorStop(0, warm ? 'rgba(255, 166, 92, 0.52)' : 'rgba(218, 226, 245, 0.24)');
        bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle profile silhouette against warm backlit window frame
      ctx.fillStyle = '#09090c';
      ctx.beginPath();
      ctx.ellipse(295, 360, 88, 112, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(110, 900);
      ctx.quadraticCurveTo(160, 520, 295, 480);
      ctx.quadraticCurveTo(430, 520, 490, 900);
      ctx.closePath();
      ctx.fill();
      // Rim highlight on shoulder & cheek
      ctx.strokeStyle = 'rgba(255, 152, 74, 0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(295, 360, 88, -Math.PI * 0.42, Math.PI * 0.12);
      ctx.stroke();
      break;
    }
    case 'bench_lamp':
    case 'cafe_doorway': {
      // Glowing suspended lamp dome / doorway rectangle
      ctx.fillStyle = 'rgba(255, 198, 138, 0.22)';
      ctx.beginPath();
      ctx.moveTo(focalX - 18, 0);
      ctx.lineTo(focalX + 18, 0);
      ctx.lineTo(focalX + 240, 820);
      ctx.lineTo(focalX - 240, 820);
      ctx.closePath();
      ctx.fill();

      // Silhouette beneath warm pool
      ctx.fillStyle = '#08090c';
      ctx.beginPath();
      ctx.arc(focalX, 390, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(focalX - 155, 900);
      ctx.quadraticCurveTo(focalX - 115, 505, focalX, 470);
      ctx.quadraticCurveTo(focalX + 115, 505, focalX + 155, 900);
      ctx.closePath();
      ctx.fill();
      // Copper top rim
      ctx.strokeStyle = 'rgba(255, 174, 102, 0.78)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(focalX, 390, 68, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      break;
    }
    case 'wet_cobbles':
    case 'river_rail': {
      // Perspective horizon + shimmering wet surface streaks
      const hy = 460;
      const horizonGlow = ctx.createLinearGradient(0, hy - 80, 0, hy + 180);
      horizonGlow.addColorStop(0, 'rgba(255, 128, 42, 0)');
      horizonGlow.addColorStop(0.5, 'rgba(255, 134, 52, 0.34)');
      horizonGlow.addColorStop(1, 'rgba(223, 90, 18, 0)');
      ctx.fillStyle = horizonGlow;
      ctx.fillRect(0, hy - 80, 600, 260);

      for (let r = 0; r < 26; r++) {
        const y = hy + 20 + r * 16;
        const spread = 24 + (r * 7) * (0.4 + seeded(index, 90 + r));
        ctx.fillStyle = r % 2 === 0
          ? `rgba(255, 162, 88, ${(0.34 - r * 0.011).toFixed(3)})`
          : `rgba(244, 241, 234, ${(0.18 - r * 0.005).toFixed(3)})`;
        ctx.fillRect(focalX - spread * 0.5, y, spread, 2.5);
      }
      // Foreground railing / architectural silhouette
      ctx.fillStyle = '#07080b';
      ctx.fillRect(0, hy + 52, 600, 14);
      ctx.fillRect(0, hy + 128, 600, 8);
      break;
    }
    default: {
      // Moody dark coat / hooded figure lit against amber lamp arc
      const sx = 220 + seeded(index, 5) * 160;
      const sy = 315 + seeded(index, 6) * 85;
      // Overhead translucent canopy / rain arc
      ctx.strokeStyle = 'rgba(255, 194, 136, 0.52)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy - 64, 180, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      const domeGrad = ctx.createRadialGradient(sx, sy - 90, 10, sx, sy - 64, 190);
      domeGrad.addColorStop(0, 'rgba(255, 162, 88, 0.22)');
      domeGrad.addColorStop(1, 'rgba(255, 122, 41, 0)');
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.arc(sx, sy - 64, 180, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill();

      // Portrait silhouette
      ctx.fillStyle = '#08090c';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 66, 84, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx - 150, 900);
      ctx.quadraticCurveTo(sx - 125, sy + 120, sx, sy + 88);
      ctx.quadraticCurveTo(sx + 125, sy + 120, sx + 150, 900);
      ctx.closePath();
      ctx.fill();

      // Copper key-light rim
      ctx.strokeStyle = 'rgba(255, 146, 68, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 66, 84, 0, -Math.PI * 0.75, -Math.PI * 0.08);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Falling nocturnal rain streaks catching copper light
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 224, 192, 0.16)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 64; i++) {
    const rx = seeded(index, 200 + i) * 600;
    const ry = seeded(index, 300 + i) * 900;
    const len = 18 + seeded(index, 400 + i) * 44;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - len * 0.16, ry + len);
    ctx.stroke();
  }
  ctx.restore();

  // Light corner depth vignette keeping plate boundaries lifted above background
  const vig = ctx.createRadialGradient(300, 430, 220, 300, 450, 560);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(12, 11, 15, 0.26)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 600, 900);

  for (let g = 0; g < 900; g++) {
    const gx = seeded(index, 500 + g) * 600;
    const gy = seeded(index, 1400 + g) * 900;
    ctx.fillStyle = g % 2 === 0 ? 'rgba(255, 232, 205, 0.04)' : 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(gx, gy, 1.5, 1.5);
  }

  // Crisp studio glass border + hairline exhibition mat frame
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 596, 896);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, 560, 860);

  // Top milestone index badge inside plate
  ctx.fillStyle = 'rgba(14, 13, 17, 0.78)';
  ctx.fillRect(34, 34, 144, 34);
  ctx.strokeStyle = 'rgba(232, 96, 46, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(34, 34, 144, 34);
  ctx.font = '700 14px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#ff9a45';
  ctx.fillText(`ARCHIVE // ${milestone.num}`, 46, 56);

  // Bottom frosted dark label plate for sharp readability
  const footerGrad = ctx.createLinearGradient(0, 720, 0, 880);
  footerGrad.addColorStop(0, 'rgba(16, 15, 20, 0)');
  footerGrad.addColorStop(0.35, 'rgba(16, 15, 20, 0.86)');
  footerGrad.addColorStop(1, 'rgba(16, 15, 20, 0.96)');
  ctx.fillStyle = footerGrad;
  ctx.fillRect(21, 720, 558, 159);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(36, 766);
  ctx.lineTo(564, 766);
  ctx.stroke();

  ctx.font = '700 28px "Manrope Variable", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(milestone.title, 36, 808);

  ctx.font = '600 14px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(255, 154, 69, 0.92)';
  ctx.fillText(`TV-${milestone.num} · ${milestone.year}`, 36, 842);

  ctx.restore();
}
