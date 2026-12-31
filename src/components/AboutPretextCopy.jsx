import { memo, useEffect, useRef } from 'react';
import { layoutNextLine, prepareWithSegments } from '@chenglou/pretext';
import { METEOR_FIELD, subscribeMeteorField } from './AboutSideParticles.jsx';

const PARAGRAPHS = [
  {
    text: "We're Technovation, the Networking Club of ABES Engineering College, where connections spark ideas and ideas turn into opportunities.",
    highlights: [
      { phrase: 'Technovation', color: '#d94618', weight: 600 },
      { phrase: 'ABES Engineering College', color: '#141518', weight: 600 },
      { phrase: 'spark ideas', color: '#d94618', weight: 600 },
      { phrase: 'opportunities', color: '#d94618', weight: 600 },
    ],
  },
  {
    text: 'With a focus on Networking, Cybersecurity, Cloud Computing, and AWS, we bring together curious minds to explore technology, build skills, collaborate, and grow beyond the classroom.',
    highlights: [
      { phrase: 'Networking', color: '#141518', weight: 600 },
      { phrase: 'Cybersecurity', color: '#141518', weight: 600 },
      { phrase: 'Cloud Computing', color: '#141518', weight: 600 },
      { phrase: 'AWS', color: '#d94618', weight: 600 },
    ],
  },
  {
    text: "More than just a club, we're a community driven by learning, innovation, and the people who make it happen.",
    highlights: [
      { phrase: 'learning', color: '#141518', weight: 600 },
      { phrase: 'innovation', color: '#d94618', weight: 600 },
    ],
  },
];

// Pixel art Cyber-Dino drawn when soaring through the Pretext text in Zero-G mode!
const FLY_DINO = [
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
];
const PIX_C = { 1: '#141518', 2: '#d94618', 3: '#646d7c' };

function buildColorRuns(fullText, highlights) {
  const ranges = [];
  for (let i = 0; i < highlights.length; i += 1) {
    const h = highlights[i];
    const start = fullText.indexOf(h.phrase);
    if (start !== -1) {
      ranges.push({ start, end: start + h.phrase.length, color: h.color, weight: h.weight });
    }
  }
  ranges.sort((a, b) => a.start - b.start);
  return ranges;
}

/**
 * Draws a single Pretext-measured line with exact per-phrase charcoal/orange styling
 * while avoiding zero-DOM layout queries inside the hot path.
 */
function paintStyledLine(ctx, lineText, startX, baselineY, searchFrom, fullText, ranges, baseFont, boldFont) {
  const trimmed = lineText.trimEnd();
  if (!trimmed) return searchFrom;
  const lineStart = fullText.indexOf(trimmed, searchFrom);
  if (lineStart === -1) {
    ctx.font = baseFont;
    ctx.fillStyle = '#2f343d';
    ctx.fillText(trimmed, startX, baselineY);
    return searchFrom;
  }
  const lineEnd = Math.min(fullText.length, lineStart + lineText.length);
  let cursor = lineStart;
  let x = startX;

  for (let i = 0; i < ranges.length; i += 1) {
    const r = ranges[i];
    if (r.end <= cursor) continue;
    if (r.start >= lineEnd) break;
    if (r.start > cursor) {
      const seg = fullText.slice(cursor, r.start);
      ctx.font = baseFont;
      ctx.fillStyle = '#2f343d';
      ctx.fillText(seg, x, baselineY);
      x += ctx.measureText(seg).width;
      cursor = r.start;
    }
    const segEnd = Math.min(r.end, lineEnd);
    const seg = fullText.slice(cursor, segEnd);
    ctx.font = boldFont;
    ctx.fillStyle = r.color;
    ctx.fillText(seg, x, baselineY);
    x += ctx.measureText(seg).width;
    cursor = segEnd;
  }
  if (cursor < lineEnd) {
    const seg = fullText.slice(cursor, lineEnd);
    ctx.font = baseFont;
    ctx.fillStyle = '#2f343d';
    ctx.fillText(seg, x, baselineY);
  }
  return lineEnd;
}

/**
 * Real `@chenglou/pretext` Powered About Us Body Copy
 * - Uses `prepareWithSegments` once after fonts load, then `layoutNextLine` in pure JS math!
 * - Dynamically wraps & parts text lines around:
 *     1) The airborne Cyber-Dino when Zero-Gravity activates (PKT >= 700 or Magic Potion!)
 *     2) The user's mouse pointer when hovering over the paragraphs
 * - Sleeps at 0% CPU whenever no obstacle intersects the copy.
 */
const AboutPretextCopy = memo(function AboutPretextCopy({ revealed }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const dinoFloatRef = useRef(null);
  const stateRef = useRef({
    prepared: null,
    ranges: null,
    w: 680,
    h: 224,
    extraH: 48,
    dpr: 1,
    fontSize: 17,
    lineHeight: 28,
    baseFont: '',
    boldFont: '',
    rectLeft: 0,
    rectTop: 0,
    ptrX: -9999,
    ptrY: -9999,
    ptrOn: false,
    dinoActive: false,
    dinoX: -9999,
    dinoY: -9999,
    meteorInside: false,
    // Pre-allocated scratch buffers for multi-obstacle carving (pointer/dino + up to 4 meteors)
    obsX: new Float32Array(5),
    obsY: new Float32Array(5),
    obsR: new Float32Array(5),
    rafId: 0,
    needsDraw: true,
    dirtyRect: true,
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const s = stateRef.current;
    let disposed = false;

    // Pre-bake soaring Zero-G Cyber-Dino + dashed violet field ring onto floating GPU canvas once
    const floatCanvas = dinoFloatRef.current;
    if (floatCanvas) {
      const box = 92;
      const fdpr = Math.min(window.devicePixelRatio || 1, 2);
      floatCanvas.width = Math.round(box * fdpr);
      floatCanvas.height = Math.round(box * fdpr);
      floatCanvas.style.width = `${box}px`;
      floatCanvas.style.height = `${box}px`;
      const fctx = floatCanvas.getContext('2d');
      fctx.setTransform(fdpr, 0, 0, fdpr, 0, 0);
      fctx.strokeStyle = 'rgba(124, 58, 237, 0.36)';
      fctx.lineWidth = 1.5;
      fctx.setLineDash([4, 5]);
      fctx.beginPath();
      fctx.arc(box * 0.5, box * 0.5, 40, 0, Math.PI * 2);
      fctx.stroke();
      fctx.setLineDash([]);
      const px = 3.2;
      const sw = FLY_DINO[0].length * px;
      const sh = FLY_DINO.length * px;
      const ox = (box - sw) * 0.5;
      const oy = (box - sh) * 0.5;
      for (let r = 0; r < FLY_DINO.length; r += 1) {
        for (let c = 0; c < FLY_DINO[r].length; c += 1) {
          const ch = FLY_DINO[r][c];
          if (ch !== '0') {
            fctx.fillStyle = PIX_C[ch];
            fctx.fillRect(Math.round(ox + c * px), Math.round(oy + r * px), Math.ceil(px), Math.ceil(px));
          }
        }
      }
    }

    const syncRect = () => {
      const r = wrap.getBoundingClientRect();
      s.rectLeft = r.left;
      s.rectTop = r.top;
      s.dirtyRect = false;
    };

    const prepareAll = () => {
      const vw = window.innerWidth;
      const w = Math.max(300, Math.min(720, Math.round(wrap.offsetWidth || Math.min(680, vw * 0.88))));
      const fontSize = vw <= 640 ? 14 : vw <= 1024 ? 15.5 : 17;
      const lineHeight = Math.round(fontSize * 1.66);
      const baseFont = `400 ${fontSize}px "Manrope Variable", "Manrope", system-ui, sans-serif`;
      const boldFont = `600 ${fontSize}px "Manrope Variable", "Manrope", system-ui, sans-serif`;

      s.fontSize = fontSize;
      s.lineHeight = lineHeight;
      s.baseFont = baseFont;
      s.boldFont = boldFont;
      s.w = w;

      const prepared = PARAGRAPHS.map((p) => prepareWithSegments(p.text, baseFont));
      const ranges = PARAGRAPHS.map((p) => buildColorRuns(p.text, p.highlights));
      s.prepared = prepared;
      s.ranges = ranges;

      // Measure natural resting height using Pretext so canvas fits cleanly with zero jump!
      let totalLines = 0;
      for (let i = 0; i < prepared.length; i += 1) {
        let cur = { segmentIndex: 0, graphemeIndex: 0 };
        let safety = 0;
        while (safety < 12) {
          const line = layoutNextLine(prepared[i], w - 16, cur);
          if (!line) break;
          totalLines += 1;
          cur = line.end;
          safety += 1;
        }
      }
      const paraGap = 18;
      const h = totalLines * lineHeight + (prepared.length - 1) * paraGap + 24;
      const extraH = Math.ceil(lineHeight * 1.8);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      s.h = h;
      s.extraH = extraH;
      s.dpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round((h + extraH) * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h + extraH}px`;
      canvas.style.marginBottom = `-${extraH}px`;
      wrap.style.height = `${h}px`;
      syncRect();
      s.needsDraw = true;
    };

    const render = () => {
      s.rafId = 0;
      if (disposed || !s.prepared || !s.ranges) return;
      const { w, h, dpr, lineHeight, baseFont, boldFont, prepared, ranges } = s;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      // Gather active obstacles (zero allocations!): airborne Dino or cursor + penetrating meteors
      const { obsX, obsY, obsR } = s;
      let obsCount = 0;
      if (s.dinoActive && s.dinoY < h + 46 && s.dinoY > -46) {
        obsX[0] = s.dinoX; obsY[0] = s.dinoY; obsR[0] = 54; obsCount = 1;
      } else if (s.ptrOn) {
        obsX[0] = s.ptrX; obsY[0] = s.ptrY; obsR[0] = 26; obsCount = 1;
      }

      // Add up to 4 meteors currently intersecting the About Us text box
      let meteorCountHere = 0;
      const mTotal = METEOR_FIELD.count;
      const mCoords = METEOR_FIELD.coords;
      for (let i = 0; i < mTotal && obsCount < 5; i += 1) {
        const mx = mCoords[i * 2] - s.rectLeft;
        const my = mCoords[i * 2 + 1] - s.rectTop;
        if (mx > -44 && mx < w + 44 && my > -44 && my < h + 44) {
          obsX[obsCount] = mx;
          obsY[obsCount] = my;
          obsR[obsCount] = 34;
          obsCount += 1;
          meteorCountHere += 1;
        }
      }
      s.meteorInside = meteorCountHere > 0;

      const paraGap = 18;
      const padX = 12;
      const maxSlotW = w - padX * 2;
      const gap = 10;
      let y = 12 + lineHeight * 0.78;

      for (let p = 0; p < prepared.length; p += 1) {
        const prep = prepared[p];
        const pRanges = ranges[p];
        const fullText = PARAGRAPHS[p].text;
        let cur = { segmentIndex: 0, graphemeIndex: 0 };
        let searchFrom = 0;
        let safety = 0;

        while (safety < 16) {
          safety += 1;
          const lineMidY = y - lineHeight * 0.3;

          // Merge all obstacle chords overlapping this line vertically into one clean carved band
          let carveL = w;
          let carveR = -1;
          for (let k = 0; k < obsCount; k += 1) {
            const dy = lineMidY - obsY[k];
            const rad = obsR[k];
            if (Math.abs(dy) < rad) {
              const halfChord = Math.sqrt(rad * rad - dy * dy);
              const l = Math.max(padX, obsX[k] - halfChord - gap);
              const r = Math.min(w - padX, obsX[k] + halfChord + gap);
              if (l < carveL) carveL = l;
              if (r > carveR) carveR = r;
            }
          }

          if (carveR > carveL) {
            const leftW = carveL - padX;
            const rightW = (w - padX) - carveR;

            if (leftW >= 72) {
              const lLine = layoutNextLine(prep, leftW, cur);
              if (!lLine) break;
              const startX = padX + (leftW - lLine.width);
              searchFrom = paintStyledLine(ctx, lLine.text, startX, y, searchFrom, fullText, pRanges, baseFont, boldFont);
              cur = lLine.end;
            }

            if (rightW >= 72) {
              const rLine = layoutNextLine(prep, rightW, cur);
              if (!rLine) break;
              searchFrom = paintStyledLine(ctx, rLine.text, carveR, y, searchFrom, fullText, pRanges, baseFont, boldFont);
              cur = rLine.end;
            }

            if (leftW < 72 && rightW < 72) {
              y += lineHeight;
              continue;
            }
            y += lineHeight;
          } else {
            const line = layoutNextLine(prep, maxSlotW, cur);
            if (!line) break;
            const startX = (w - line.width) * 0.5;
            searchFrom = paintStyledLine(ctx, line.text, startX, y, searchFrom, fullText, pRanges, baseFont, boldFont);
            cur = line.end;
            y += lineHeight;
          }
        }
        y += paraGap;
      }

      // Draw subtle orange shock rings where meteors penetrate the paragraphs
      if (meteorCountHere > 0) {
        const mStart = obsCount - meteorCountHere;
        ctx.strokeStyle = 'rgba(217, 70, 24, 0.34)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        for (let k = mStart; k < obsCount; k += 1) {
          ctx.moveTo(obsX[k] + 24, obsY[k]);
          ctx.arc(obsX[k], obsY[k], 24, 0, Math.PI * 2);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Update floating Zero-G Dino sprite smoothly with zero gap over HUD & tagline
      if (floatCanvas) {
        if (s.dinoActive) {
          floatCanvas.style.display = 'block';
          floatCanvas.style.transform = `translate3d(${(s.dinoX - 46).toFixed(1)}px, ${(s.dinoY - 46).toFixed(1)}px, 0)`;
        } else {
          floatCanvas.style.display = 'none';
        }
      }

      if (!s.dinoActive && s.ptrOn) {
        // Subtle hairline halo under pointer when parting the Pretext lines
        ctx.strokeStyle = 'rgba(217, 70, 24, 0.22)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.arc(s.ptrX, s.ptrY, 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      s.needsDraw = false;
    };

    const schedule = () => {
      if (disposed || s.rafId) return;
      s.rafId = requestAnimationFrame(render);
    };

    const onEnter = () => { syncRect(); };
    const onMove = (e) => {
      if (s.dirtyRect) syncRect();
      s.ptrX = e.clientX - s.rectLeft;
      s.ptrY = e.clientY - s.rectTop;
      s.ptrOn = true;
      schedule();
    };
    const onLeave = () => {
      s.ptrOn = false;
      schedule();
    };
    const onDinoAir = (e) => {
      const d = e.detail;
      if (!d || !d.active) {
        if (s.dinoActive) {
          s.dinoActive = false;
          if (floatCanvas) floatCanvas.style.display = 'none';
          schedule();
        }
        return;
      }
      if (s.dirtyRect) syncRect();
      s.dinoActive = true;
      s.dinoX = d.vx - s.rectLeft;
      s.dinoY = d.vy - s.rectTop;
      if (floatCanvas) {
        floatCanvas.style.display = 'block';
        floatCanvas.style.transform = `translate3d(${(s.dinoX - 46).toFixed(1)}px, ${(s.dinoY - 46).toFixed(1)}px, 0)`;
      }
      schedule();
    };
    const onScroll = () => { s.dirtyRect = true; };
    const onMeteorFrame = () => {
      if (s.dirtyRect) syncRect();
      const mTotal = METEOR_FIELD.count;
      const mCoords = METEOR_FIELD.coords;
      let anyNear = false;
      for (let i = 0; i < mTotal; i += 1) {
        const mx = mCoords[i * 2] - s.rectLeft;
        const my = mCoords[i * 2 + 1] - s.rectTop;
        if (mx > -44 && mx < s.w + 44 && my > -44 && my < s.h + 44) {
          anyNear = true;
          break;
        }
      }
      if (anyNear || s.meteorInside) {
        schedule();
      }
    };
    const unsubscribeMeteors = subscribeMeteorField(onMeteorFrame);
    let rt = 0;
    const onResize = () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        prepareAll();
        schedule();
      }, 140);
    };

    wrap.addEventListener('pointerenter', onEnter, { passive: true });
    wrap.addEventListener('pointermove', onMove, { passive: true });
    wrap.addEventListener('pointerleave', onLeave, { passive: true });
    window.addEventListener('technovation:dino-air', onDinoAir);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    (document.fonts?.ready || Promise.resolve()).then(() => {
      if (disposed) return;
      prepareAll();
      render();
    });

    return () => {
      disposed = true;
      clearTimeout(rt);
      unsubscribeMeteors();
      if (s.rafId) cancelAnimationFrame(s.rafId);
      wrap.removeEventListener('pointerenter', onEnter);
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('technovation:dino-air', onDinoAir);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div ref={wrapRef} className={`about-pretext-wrap${revealed ? ' is-revealed' : ''}`}>
      <canvas ref={canvasRef} className="about-pretext-canvas" />
      <canvas ref={dinoFloatRef} className="about-zerog-dino" aria-hidden="true" style={{ display: 'none' }} />
      {/* Accessible semantic fallback for SEO, copy-paste & screen readers */}
      <div className="about-particle-sr">
        {PARAGRAPHS.map((p, i) => (
          <p key={i}>{p.text}</p>
        ))}
      </div>
    </div>
  );
});

export default AboutPretextCopy;
