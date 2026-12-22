/**
 * Progressive V-unzip SVG geometry builder along #zipSeamPath.
 * Uses pre-allocated Float32Arrays to avoid per-frame GC allocations on low-end mobile devices.
 */
export function createZipGeometryController(els, isLowEnd) {
  const {
    zipSeamPath,
    zipPaperPattern,
    zipPatRect,
    zipPatLineH,
    zipPatLineV,
    zipShadowLeft,
    zipCurtainLeft,
    zipTapeLeft,
    zipTeethLeft,
    zipShadowRight,
    zipCurtainRight,
    zipTapeRight,
    zipTeethRight,
  } = els;

  const sampleCount = isLowEnd ? 28 : 40;
  const len = sampleCount + 1;
  const seamLen = zipSeamPath && typeof zipSeamPath.getTotalLength === 'function'
    ? zipSeamPath.getTotalLength()
    : 1120;

  const seamS = new Float32Array(len);
  const seamX = new Float32Array(len);
  const seamY = new Float32Array(len);
  const leftX = new Float32Array(len);
  const rightX = new Float32Array(len);
  const leftToothX = new Float32Array(len);
  const rightToothX = new Float32Array(len);

  let initialized = false;
  if (zipSeamPath && typeof zipSeamPath.getPointAtLength === 'function') {
    for (let i = 0; i < len; i++) {
      const s = i / sampleCount;
      const pt = zipSeamPath.getPointAtLength(s * seamLen);
      seamS[i] = s;
      seamX[i] = pt.x;
      seamY[i] = pt.y;
    }
    initialized = true;
  }

  let lastKey = '';

  return {
    seamLen,
    syncPattern() {
      if (!zipPaperPattern) return;
      const vw = Math.max(320, window.innerWidth);
      const vh = Math.max(320, window.innerHeight);
      const pw = ((36 / vw) * 1000).toFixed(2);
      const ph = ((36 / vh) * 1000).toFixed(2);
      zipPaperPattern.setAttribute('width', pw);
      zipPaperPattern.setAttribute('height', ph);
      if (zipPatRect) {
        zipPatRect.setAttribute('width', pw);
        zipPatRect.setAttribute('height', ph);
      }
      if (zipPatLineH) {
        zipPatLineH.setAttribute('y1', ph);
        zipPatLineH.setAttribute('x2', pw);
        zipPatLineH.setAttribute('y2', ph);
      }
      if (zipPatLineV) {
        zipPatLineV.setAttribute('x1', pw);
        zipPatLineV.setAttribute('x2', pw);
        zipPatLineV.setAttribute('y2', ph);
      }
    },
    update(u, isPortrait) {
      if (!initialized) return;
      const key = u <= 0 ? '0' : `${u.toFixed(isLowEnd ? 3 : 4)}:${isPortrait ? 1 : 0}`;
      if (key === lastKey) return;
      lastKey = key;

      const maxOpenW = isPortrait ? 310 : 250;
      const openPow = isPortrait ? 1.22 : 1.32;

      for (let i = 0; i < len; i++) {
        const dist = u > seamS[i] ? u - seamS[i] : 0;
        const openW = dist > 0 ? maxOpenW * Math.pow(dist, openPow) : 0;
        leftX[i] = seamX[i] - openW;
        rightX[i] = seamX[i] + openW;
        leftToothX[i] = leftX[i] - 3.0;
        rightToothX[i] = rightX[i] + 3.0;
      }

      const last = len - 1;
      let leftSeamD = '';
      let rightSeamD = '';
      let leftTeethD = `M ${leftToothX[last].toFixed(1)} ${(seamY[last] + 60).toFixed(1)} L ${leftToothX[last].toFixed(1)} ${seamY[last].toFixed(1)}`;
      let rightTeethD = `M ${rightToothX[last].toFixed(1)} ${(seamY[last] + 60).toFixed(1)} L ${rightToothX[last].toFixed(1)} ${seamY[last].toFixed(1)}`;

      for (let i = last - 1; i >= 0; i--) {
        const yStr = seamY[i].toFixed(1);
        leftTeethD += ` L ${leftToothX[i].toFixed(1)} ${yStr}`;
        rightTeethD += ` L ${rightToothX[i].toFixed(1)} ${yStr}`;
      }
      leftTeethD += ` L ${leftToothX[0].toFixed(1)} -120`;
      rightTeethD += ` L ${rightToothX[0].toFixed(1)} -120`;

      for (let i = 0; i < len; i++) {
        if (rightX[i] - leftX[i] > 6) {
          const cmd = leftSeamD ? ' L' : 'M';
          const yStr = seamY[i].toFixed(1);
          leftSeamD += `${cmd} ${leftX[i].toFixed(1)} ${yStr}`;
          rightSeamD += `${cmd} ${rightX[i].toFixed(1)} ${yStr}`;
        }
      }

      let leftCurtainD = `M -600 -400 L ${leftX[0].toFixed(1)} -400`;
      let rightCurtainD = `M 1600 -400 L ${rightX[0].toFixed(1)} -400`;
      for (let i = 0; i < len; i++) {
        const yStr = seamY[i].toFixed(1);
        leftCurtainD += ` L ${leftX[i].toFixed(1)} ${yStr}`;
        rightCurtainD += ` L ${rightX[i].toFixed(1)} ${yStr}`;
      }
      leftCurtainD += ` L ${leftX[last].toFixed(1)} 1400 L -600 1400 Z`;
      rightCurtainD += ` L ${rightX[last].toFixed(1)} 1400 L 1600 1400 Z`;

      if (zipShadowLeft) zipShadowLeft.setAttribute('d', leftSeamD || 'M -999 -999');
      if (zipCurtainLeft) zipCurtainLeft.setAttribute('d', leftCurtainD);
      if (zipTapeLeft) zipTapeLeft.setAttribute('d', leftTeethD);
      if (zipTeethLeft) zipTeethLeft.setAttribute('d', leftTeethD);

      if (zipShadowRight) zipShadowRight.setAttribute('d', rightSeamD || 'M -999 -999');
      if (zipCurtainRight) zipCurtainRight.setAttribute('d', rightCurtainD);
      if (zipTapeRight) zipTapeRight.setAttribute('d', rightTeethD);
      if (zipTeethRight) zipTeethRight.setAttribute('d', rightTeethD);
    },
  };
}
