import '../styles/legacy.css';
import { LEGACY_MILESTONES, LEGACY_STORIES } from '../constants/legacy';
import { renderLegacyPlateToCanvas } from '../utils/legacyPoster';
import { isLowEndDevice, clamp } from '../utils/device';
import { LEGACY_FLAG_KEY, STORE_EVENT, hasCustomLegacyPhotos, loadLegacyPhotos } from '../utils/clubStore';
import { showDataLoader, hideDataLoader } from './appLoader';

/* ============================================================
   MATH, TIMING & CUBIC-BEZIER SOLVER
   ============================================================ */
function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function approach(cur, target, rate, dt) {
  if (dt <= 0) return cur;
  return cur + (target - cur) * (1 - Math.exp(-rate * dt));
}

function cubicBezier(x1, y1, x2, y2) {
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 14; i++) {
      const omt = 1 - t;
      const cx = 3 * omt * omt * t * x1 + 3 * omt * t * t * x2 + t * t * t;
      if (Math.abs(cx - x) < 1e-5) break;
      if (cx < x) lo = t;
      else hi = t;
      t = 0.5 * (lo + hi);
    }
    const omt = 1 - t;
    return 3 * omt * omt * t * y1 + 3 * omt * t * t * y2 + t * t * t;
  };
}

const BEZ_GLIDE = cubicBezier(0.45, 0, 0.12, 1);
const BEZ_OPEN_CAM = cubicBezier(0.25, 1, 0.5, 1);
const BEZ_ROLL_UP = cubicBezier(0.86, 0, 0.07, 1);
const BEZ_CLOSE = cubicBezier(0.65, 0.04, 0.4, 1);
const BEZ_SOAK = cubicBezier(0.22, 0.24, 0.6, 0.84);

function hexToRgbNorm(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function wrapSym(val, period) {
  let r = val % period;
  if (r > period * 0.5) r -= period;
  if (r < -period * 0.5) r += period;
  return r;
}

function mat4LookAt(out, eye, at, up) {
  let zx = eye[0] - at[0];
  let zy = eye[1] - at[1];
  let zz = eye[2] - at[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
  out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
  out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
  out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  out[15] = 1;
}

function mat4PerspectiveShift(out, fovyRad, aspect, near, far, shiftNDCY) {
  const f = 1 / Math.tan(fovyRad * 0.5);
  const nf = 1 / (near - far);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[9] = -shiftNDCY;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
}

const _mat4VecOut = new Float32Array(4);
function mulMat4Vec4(m, x, y, z, w = 1) {
  _mat4VecOut[0] = m[0] * x + m[4] * y + m[8] * z + m[12] * w;
  _mat4VecOut[1] = m[1] * x + m[5] * y + m[9] * z + m[13] * w;
  _mat4VecOut[2] = m[2] * x + m[6] * y + m[10] * z + m[14] * w;
  _mat4VecOut[3] = m[3] * x + m[7] * y + m[11] * z + m[15] * w;
  return _mat4VecOut;
}

function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    if (((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function pointPolySignedDist(px, py, poly) {
  const inside = pointInPoly(px, py, poly);
  let minD2 = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j][0];
    const ay = poly[j][1];
    const bx = poly[i][0];
    const by = poly[i][1];
    const abx = bx - ax;
    const aby = by - ay;
    const t = clamp(((px - ax) * abx + (py - ay) * aby) / (abx * abx + aby * aby + 1e-9), 0, 1);
    const dx = px - (ax + t * abx);
    const dy = py - (ay + t * aby);
    const d2 = dx * dx + dy * dy;
    if (d2 < minD2) minD2 = d2;
  }
  const d = Math.sqrt(minD2);
  return inside ? d : -d;
}

/* ============================================================
   WEBGL2 SHADERS (LIQUID DROP + DOTTED RAIL + SOAK PRINTS)
   ============================================================ */
const BG_VS = `#version 300 es
layout(location=0) in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.999, 1.0);
}`;

const BG_FS = `#version 300 es
precision highp float;
out vec4 fragColor;
uniform vec2 uRes;
uniform vec3 uOldPage;
uniform vec3 uNewPage;
uniform float uDropActive;
uniform vec2 uDropOrigin;
uniform float uDropRad;
uniform float uDropE;
uniform float uTime;

float hashNoise(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 renderPagePixel(vec3 baseCol, vec2 px) {
  // Exact WebGL match to unified --studio-bg (#070606 + glowing orange Hero aura)
  float darkFactor = 1.0 - smoothstep(0.08, 0.45, baseCol.r);
  if (darkFactor <= 0.001) return baseCol;
  vec2 uv = px / uRes;

  float d1 = length((uv - vec2(0.5, 0.48)) / vec2(0.64, 0.48));
  float a1 = d1 < 0.46
    ? mix(0.22, 0.08, clamp(d1 / 0.46, 0.0, 1.0))
    : mix(0.08, 0.0, smoothstep(0.46, 0.76, d1));
  vec3 col = mix(baseCol, vec3(0.91, 0.376, 0.18), a1 * darkFactor);

  float d2 = length((uv - vec2(0.5, 0.18)) / vec2(0.52, 0.36));
  float a2 = mix(0.08, 0.0, smoothstep(0.0, 0.64, d2));
  col = mix(col, vec3(1.0, 0.604, 0.27), a2 * darkFactor);

  float dRingShadow = length((uv - vec2(0.5, 0.76)) / vec2(0.40, 0.11));
  float ringShadow = (1.0 - smoothstep(0.18, 1.0, dRingShadow)) * 0.42 * darkFactor;
  col *= (1.0 - ringShadow);

  // Subtle darkroom background grain strictly behind the 3D prints (never washes across foreground cards)
  float grain = (hashNoise(floor(px * 0.75)) - 0.5) * 0.052 * darkFactor;
  return clamp(col + grain, 0.0, 1.0);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec3 cOld = renderPagePixel(uOldPage, px);
  vec3 cNew = renderPagePixel(uNewPage, px);
  if (uDropActive < 0.5) {
    fragColor = vec4(cNew, 1.0);
    return;
  }
  vec2 d = px - uDropOrigin;
  float dist = length(d);
  float ang = atan(d.y, d.x);
  float r = uDropRad * (1.0 + 0.05 * (1.0 - uDropE) * sin(3.0 * ang + uTime * 1.4));
  float mask = 1.0 - smoothstep(r - 1.0, r + 1.0, dist);
  fragColor = vec4(mix(cOld, cNew, mask), 1.0);
}`;

const RAIL_VS = `#version 300 es
layout(location=0) in vec2 aLocal; // unit shape coordinates
uniform mat4 uViewProj;
uniform vec3 uCenterWorld; // world position on rail / marker
uniform vec2 uTangent;     // (cos kx, -sin kx)
uniform vec2 uSize;        // (radiusX, radiusY) or (halfW, halfH)
uniform float uShear;      // ripple horizontal shear at top
uniform float uIsDot;
void main() {
  float lx = aLocal.x * uSize.x;
  float ly = aLocal.y * uSize.y;
  float shearX = (uIsDot > 0.5 && aLocal.y > 0.0) ? uShear * aLocal.y : 0.0;
  float along = lx + shearX;
  vec3 wp = vec3(
    uCenterWorld.x + uTangent.x * along,
    uCenterWorld.y + ly,
    uCenterWorld.z + uTangent.y * along
  );
  gl_Position = uViewProj * vec4(wp, 1.0);
}`;

const RAIL_FS = `#version 300 es
precision highp float;
out vec4 fragColor;
uniform vec2 uRes;
uniform vec3 uOldPage;
uniform vec3 uNewPage;
uniform vec3 uOldShape;
uniform vec3 uNewShape;
uniform float uMixPage;
uniform float uDropActive;
uniform vec2 uDropOrigin;
uniform float uDropRad;
uniform float uDropE;
uniform float uTime;
uniform float uClipMarker;
uniform vec4 uMarkerRect; // screen centerX, centerY, innerHalfW, innerHalfH

vec3 applyDrop(vec3 oldC, vec3 newC, vec2 px) {
  if (uDropActive < 0.5) return newC;
  vec2 d = px - uDropOrigin;
  float dist = length(d);
  float ang = atan(d.y, d.x);
  float r = uDropRad * (1.0 + 0.05 * (1.0 - uDropE) * sin(3.0 * ang + uTime * 1.4));
  float mask = 1.0 - smoothstep(r - 1.0, r + 1.0, dist);
  return mix(oldC, newC, mask);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  if (uClipMarker > 0.5) {
    if (abs(px.x - uMarkerRect.x) > uMarkerRect.z || abs(px.y - uMarkerRect.y) > uMarkerRect.w) {
      discard;
    }
  }
  vec3 colOld = mix(uOldShape, uOldPage, uMixPage);
  vec3 colNew = mix(uNewShape, uNewPage, uMixPage);
  fragColor = vec4(applyDrop(colOld, colNew, px), 1.0);
}`;

const PRINT_VS = `#version 300 es
layout(location=0) in vec2 aUV; // u in 0..1, v in 0..1
out vec2 vUV;
out vec3 vNormal;
out float vDepthZ;

uniform mat4 uViewProj;
uniform float uCenterArc;
uniform float uWidth;
uniform float uHeight;
uniform float uCurv;
uniform float uRingR;
uniform float uSway;
uniform float uFlare;
uniform float uHemLift;

vec3 placePoint(float s, float y, float fPush, out vec3 outN) {
  if (uCurv < 0.000001) {
    outN = vec3(0.0, 0.0, 1.0);
    return vec3(s, y, uRingR + fPush);
  }
  float a = uCurv * s;
  float sinA = sin(a);
  float cosA = cos(a);
  float sinHalf = sin(a * 0.5);
  float x = sinA / uCurv;
  float z = uRingR - 2.0 * (sinHalf * sinHalf) / uCurv;
  outN = vec3(sinA, 0.0, cosA);
  return vec3(x + sinA * fPush, y, z + cosA * fPush);
}

void main() {
  vUV = aUV;
  float u = aUV.x;
  float v = aUV.y;
  float loose = pow(v, 1.7);
  float s = uCenterArc + (u - 0.5) * uWidth + uSway * loose;
  float y = -uHeight * v + uHemLift * v * v;
  float fPush = uFlare * loose;

  vec3 n0;
  vec3 p = placePoint(s, y, fPush, n0);

  // Central/safe finite difference along v (never collapses to zero at v == 1.0)
  float dv = 0.01;
  float va = max(0.0, v - dv);
  float vb = min(1.0, v + dv);
  float la = pow(va, 1.7);
  float lb = pow(vb, 1.7);
  vec3 nDummy;
  vec3 pa = placePoint(uCenterArc + (u - 0.5) * uWidth + uSway * la, -uHeight * va + uHemLift * va * va, uFlare * la, nDummy);
  vec3 pb = placePoint(uCenterArc + (u - 0.5) * uWidth + uSway * lb, -uHeight * vb + uHemLift * vb * vb, uFlare * lb, nDummy);
  vec3 dvVec = pb - pa;
  float dvLen = length(dvVec);
  vec3 tangV = dvLen > 0.0001 ? (dvVec / dvLen) : vec3(0.0, -1.0, 0.0);
  vec3 tangU = vec3(n0.z, 0.0, -n0.x);
  vec3 nRaw = cross(tangU, tangV);
  vNormal = length(nRaw) > 0.0001 ? normalize(nRaw) : n0;
  vDepthZ = uCurv < 0.000001 ? 1.0 : clamp(p.z / max(uRingR, 1.0), -1.0, 1.0);

  gl_Position = uViewProj * vec4(p, 1.0);
}`;

const PRINT_FS = `#version 300 es
precision highp float;
in vec2 vUV;
in vec3 vNormal;
in float vDepthZ;
out vec4 fragColor;

uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform vec2 uKeepA;
uniform vec2 uKeepB;
uniform float uAspectA;
uniform float uAspectB;
uniform float uPrintW;
uniform float uPrintH;
uniform float uBorder;
uniform float uRoll;
uniform float uEffectiveRoll;

uniform float uSoakActive;
uniform float uSoakE;
uniform float uSoakElapsed;
uniform vec2 uSoakOrigin; // in print heights from top-left
uniform float uSoakFront;
uniform float uScreenH;
uniform float uTime;

uniform vec2 uRes;
uniform vec3 uOldPage;
uniform vec3 uNewPage;
uniform float uDropActive;
uniform vec2 uDropOrigin;
uniform float uDropRad;
uniform float uDropE;

vec2 coverUV(vec2 photoUV, float pAspect, float phAspect, vec2 keep) {
  vec2 uv = photoUV;
  if (pAspect > phAspect) {
    // Print wider than photo -> crop vertically
    float visH = phAspect / pAspect;
    float spare = 1.0 - visH;
    uv.y = uv.y * visH + spare * keep.y;
  } else {
    // Photo wider than print -> crop horizontally
    float visW = pAspect / phAspect;
    float spare = 1.0 - visW;
    uv.x = uv.x * visW + spare * keep.x;
  }
  return clamp(uv, 0.001, 0.999);
}

vec4 sampleTaps(sampler2D tex, vec2 baseUV, float pAspect, float phAspect, vec2 keep, float spread) {
  vec2 uv0 = coverUV(baseUV, pAspect, phAspect, keep);
  if (spread <= 1.02) {
    return texture(tex, uv0);
  }
  vec2 pxSize = vec2(1.0 / uPrintW, 1.0 / uPrintH);
  float rad = 0.62 * (spread - 1.0);
  vec2 dx = dFdx(uv0) * (1.0 + 0.42 * (spread - 1.0));
  vec2 dy = dFdy(uv0) * (1.0 + 0.42 * (spread - 1.0));
  vec4 acc = vec4(0.0);
  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    float ang = fi * 2.39996;
    float r = sqrt((fi + 0.5) / 10.0) * rad;
    vec2 off = vec2(cos(ang), sin(ang)) * r * pxSize;
    acc += textureGrad(tex, clamp(uv0 + off, 0.001, 0.999), dx, dy);
  }
  return acc * 0.1;
}

vec3 shadePageRef(vec3 baseCol, vec2 px) {
  float darkFactor = 1.0 - smoothstep(0.08, 0.45, baseCol.r);
  if (darkFactor <= 0.001) return baseCol;
  vec2 uv = px / uRes;
  float d1 = length((uv - vec2(0.5, 0.48)) / vec2(0.64, 0.48));
  float a1 = d1 < 0.44
    ? mix(0.20, 0.06, clamp(d1 / 0.44, 0.0, 1.0))
    : mix(0.06, 0.0, smoothstep(0.44, 0.74, d1));
  vec3 col = mix(baseCol, vec3(0.91, 0.376, 0.18), a1 * darkFactor);
  float d2 = length((uv - vec2(0.5, 0.0)) / vec2(0.72, 0.34));
  float a2 = mix(0.10, 0.0, smoothstep(0.0, 0.66, d2));
  col = mix(col, vec3(1.0, 0.604, 0.27), a2 * darkFactor);
  float d3 = length((uv - vec2(0.5, 0.5)) / vec2(0.88, 0.88));
  float a3 = mix(0.0, 0.90, smoothstep(0.40, 1.0, d3));
  col = mix(col, vec3(0.0), a3 * darkFactor);

  // Grounded studio drop shadow directly beneath the hanging 3D ring
  float dRingShadow = length((uv - vec2(0.5, 0.77)) / vec2(0.44, 0.13));
  float ringShadow = (1.0 - smoothstep(0.15, 1.0, dRingShadow)) * 0.68 * darkFactor;
  return col * (1.0 - ringShadow);
}

vec3 getPageColor(vec2 px) {
  vec3 cOld = shadePageRef(uOldPage, px);
  vec3 cNew = shadePageRef(uNewPage, px);
  if (uDropActive < 0.5) return cNew;
  vec2 d = px - uDropOrigin;
  float dist = length(d);
  float ang = atan(d.y, d.x);
  float r = uDropRad * (1.0 + 0.05 * (1.0 - uDropE) * sin(3.0 * ang + uTime * 1.4));
  float mask = 1.0 - smoothstep(r - 1.0, r + 1.0, dist);
  return mix(cOld, cNew, mask);
}

void main() {
  if (vUV.y > 1.0 - uEffectiveRoll) discard;

  vec2 uv = gl_FrontFacing ? vUV : vec2(1.0 - vUV.x, vUV.y);
  float printAspect = uPrintW / uPrintH;

  // Bordered rag paper inset (6.2% sides/top, 1.55x bottom)
  float padSide = uBorder > 0.5 ? 0.062 : 0.0;
  float padTop = uBorder > 0.5 ? (0.062 * uPrintW / uPrintH) : 0.0;
  float padBot = padTop * 1.55;

  float inX = smoothstep(padSide - fwidth(uv.x), padSide + fwidth(uv.x), uv.x)
            * (1.0 - smoothstep(1.0 - padSide - fwidth(uv.x), 1.0 - padSide + fwidth(uv.x), uv.x));
  float inY = smoothstep(padTop - fwidth(uv.y), padTop + fwidth(uv.y), uv.y)
            * (1.0 - smoothstep(1.0 - padBot - fwidth(uv.y), 1.0 - padBot + fwidth(uv.y), uv.y));
  float photoMask = uBorder > 0.5 ? (inX * inY) : 1.0;

  vec2 innerUV = uBorder > 0.5
    ? clamp((uv - vec2(padSide, padTop)) / vec2(1.0 - 2.0 * padSide, 1.0 - padTop - padBot), 0.0, 1.0)
    : uv;
  float innerAspect = uBorder > 0.5
    ? (uPrintW * (1.0 - 2.0 * padSide)) / (uPrintH * (1.0 - padTop - padBot))
    : printAspect;

  vec3 photoRGB;
  if (uSoakActive > 0.5 && gl_FrontFacing) {
    vec2 pInH = vec2(innerUV.x * printAspect, innerUV.y);
    vec2 delta = pInH - uSoakOrigin;
    float ang = atan(delta.y, delta.x);
    float wave = 0.03 * (1.0 - 0.7 * uSoakE);
    float d = length(delta) - uSoakFront - wave * sin(3.0 * ang + uTime * 0.7);
    float sBand = d >= 0.0 ? smoothstep(0.0, 0.5, d) : smoothstep(0.0, 0.34, -d);
    float wet = pow(1.0 - sBand, 2.0) * smoothstep(0.0, 0.14, uSoakElapsed);
    vec2 dir = length(delta) > 0.0001 ? normalize(delta) : vec2(0.0);
    vec2 pushedUV = clamp(innerUV + vec2(dir.x / printAspect, dir.y) * (wet * 0.02), 0.001, 0.999);
    float spread = 1.0 + (pow(2.0, 3.7 * wet) - 1.0) * (uScreenH / 600.0);
    vec3 colA = sampleTaps(uTexA, pushedUV, innerAspect, uAspectA, uKeepA, spread).rgb;
    vec3 colB = sampleTaps(uTexB, pushedUV, innerAspect, uAspectB, uKeepB, spread).rgb;
    float shareOld = smoothstep(-0.26, 0.26, d);
    photoRGB = mix(colB, colA, shareOld);
  } else {
    photoRGB = texture(uTexA, coverUV(innerUV, innerAspect, uAspectA, uKeepA)).rgb;
  }

  vec3 paperCol = vec3(0.922, 0.898, 0.863); // warm archival studio cotton
  vec3 col = mix(paperCol, photoRGB, photoMask);

  // Depth-separated 3D illumination: front prints pop crisply with warm copper rim light, rear ring recedes
  float frontFactor = smoothstep(-0.85, 0.78, vDepthZ);
  vec3 n = gl_FrontFacing ? normalize(vNormal) : -normalize(vNormal);
  vec3 lightDir = normalize(vec3(-0.45, 0.35, 0.82));
  float keyShade = 0.96 + 0.16 * max(0.0, dot(n, lightDir));
  float depthShade = mix(0.40, 1.12, frontFactor);
  col *= keyShade * depthShade;

  // Rear atmospheric shadow separation so overlapping front cards detach cleanly
  col = mix(col, vec3(0.035, 0.028, 0.030), (1.0 - frontFactor) * 0.46);

  // Soft overhead rail shadow cast across the top hanging edge
  float topShadow = mix(0.60, 1.0, smoothstep(0.0, 0.075, vUV.y));
  col *= topShadow;

  // Directional 3D beveled card rim with warm copper-orange catchlight on active front plates
  float rimW = 0.013;
  float edgeInner = smoothstep(rimW, rimW + max(fwidth(vUV.x), 0.003), vUV.x)
                  * smoothstep(rimW, rimW + max(fwidth(vUV.x), 0.003), 1.0 - vUV.x)
                  * smoothstep(rimW * 0.67, rimW * 0.67 + max(fwidth(vUV.y), 0.003), vUV.y)
                  * smoothstep(rimW * 0.67, rimW * 0.67 + max(fwidth(vUV.y), 0.003), 1.0 - vUV.y);
  float topLeftBias = clamp((1.0 - vUV.x) * 0.52 + (1.0 - vUV.y) * 0.48, 0.0, 1.0);
  vec3 darkGlassRim = mix(vec3(0.24, 0.18, 0.17), vec3(0.96, 0.56, 0.34), topLeftBias) * mix(0.42, 1.05, frontFactor);
  vec3 rimCol = uBorder > 0.5 ? paperCol * depthShade : darkGlassRim;
  col = mix(rimCol, col, edgeInner);

  // Crisp outer edge AA
  float edgeAA = smoothstep(0.0, max(fwidth(vUV.x), 0.002), vUV.x)
               * smoothstep(0.0, max(fwidth(vUV.x), 0.002), 1.0 - vUV.x)
               * smoothstep(0.0, max(fwidth(vUV.y), 0.002), vUV.y)
               * smoothstep(0.0, max(fwidth(vUV.y), 0.002), 1.0 - vUV.y);
  col = mix(col, rimCol, (1.0 - edgeAA) * 0.45);

  if (!gl_FrontFacing) {
    vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
    vec3 pageCol = getPageColor(px);
    float g = smoothstep(0.35, 0.9, pageCol.g);
    float mixAmt = mix(0.22, 0.70, g);
    col = mix(col, pageCol, mixAmt) + vec3((1.0 - g) * 0.09);
  }

  fragColor = vec4(col, 1.0);
}`;

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile failed');
  }
  return sh;
}

function linkProgram(gl, vsSrc, fsSrc) {
  const p = gl.createProgram();
  gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) || 'Program link failed');
  }
  return p;
}

function buildDotGeometry() {
  // Unit 10-sided polygon centered at (0, 0), radius 1
  const verts = [0, 0];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    verts.push(Math.cos(a), Math.sin(a));
  }
  return new Float32Array(verts);
}

function buildPrintGrid(cols = 12, rows = 14) {
  const uvs = [];
  const indices = [];
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      uvs.push(c / cols, r / rows);
    }
  }
  const stride = cols + 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;
      // Clockwise front-face winding on screen (+u right, +v down)
      indices.push(i00, i10, i01, i10, i11, i01);
    }
  }
  return {
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices),
    count: indices.length,
  };
}

const THEMES = {
  dark: {
    page: '#070606',
    ink: '#ffffff',
    muted: '#979797',
    dot: '#cfd5df',
  },
  light: {
    page: '#fcf7ee',
    ink: '#1b1815',
    muted: '#8a6d5c',
    dot: '#dccfc2',
  },
};

const THEMES_RGB = {
  dark: {
    page: new Float32Array(hexToRgbNorm(THEMES.dark.page)),
    ink: new Float32Array(hexToRgbNorm(THEMES.dark.ink)),
    dot: new Float32Array(hexToRgbNorm(THEMES.dark.dot)),
  },
  light: {
    page: new Float32Array(hexToRgbNorm(THEMES.light.page)),
    ink: new Float32Array(hexToRgbNorm(THEMES.light.ink)),
    dot: new Float32Array(hexToRgbNorm(THEMES.light.dot)),
  },
};

const _upVec = [0, 1, 0];

export function initLegacyGallery() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
  const section = document.getElementById('legacySection');
  const canvas = document.getElementById('legacyCanvas');
  const numbersLayer = document.getElementById('legacyNumbers');
  const projectEl = document.getElementById('legacyProject');
  const thumbsEl = document.getElementById('legacyThumbs');
  const wordmarkEl = document.getElementById('legWordmark');
  const controlsEl = document.getElementById('legControls');
  const captionEl = document.getElementById('legCaption');
  const capCountEl = document.getElementById('legCapCount');
  const capTitleEl = document.getElementById('legCapTitle');
  const themeBtn = document.getElementById('legThemeBtn');
  const frontBtn = document.getElementById('legFrontBtn');
  const backBtn = document.getElementById('legBackBtn');
  const fallbackEl = document.getElementById('legFallback');
  const videoStageEl = document.getElementById('legVideoStage');
  const openVideoEl = document.getElementById('legOpenVideo');

  const projNoEl = document.getElementById('legProjNo');
  const projTitleEl = document.getElementById('legProjTitle');
  const factSeriesEl = document.getElementById('legFactSeries');
  const factMoodEl = document.getElementById('legFactMood');
  const factShotEl = document.getElementById('legFactShot');
  const factWorkEl = document.getElementById('legFactWork');
  const noteLinesEl = [
    document.getElementById('legNote1'),
    document.getElementById('legNote2'),
    document.getElementById('legNote3'),
  ];

  if (!section || !canvas || canvas.dataset.mounted === 'true') return;
  canvas.dataset.mounted = 'true';

  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    depth: true,
    powerPreference: 'high-performance',
  });

  if (!gl) {
    if (fallbackEl) fallbackEl.hidden = false;
    return;
  }

  const isLowEnd = isLowEndDevice();
  const anisoExt = gl.getExtension('EXT_texture_filter_anisotropic');
  const maxAniso = anisoExt ? Math.min(8, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;

  const progBg = linkProgram(gl, BG_VS, BG_FS);
  const progRail = linkProgram(gl, RAIL_VS, RAIL_FS);
  const progPrint = linkProgram(gl, PRINT_VS, PRINT_FS);

  const bgU = {
    uRes: gl.getUniformLocation(progBg, 'uRes'),
    uOldPage: gl.getUniformLocation(progBg, 'uOldPage'),
    uNewPage: gl.getUniformLocation(progBg, 'uNewPage'),
    uDropActive: gl.getUniformLocation(progBg, 'uDropActive'),
    uDropOrigin: gl.getUniformLocation(progBg, 'uDropOrigin'),
    uDropRad: gl.getUniformLocation(progBg, 'uDropRad'),
    uDropE: gl.getUniformLocation(progBg, 'uDropE'),
    uTime: gl.getUniformLocation(progBg, 'uTime'),
  };

  const printU = {
    uVP: gl.getUniformLocation(progPrint, 'uViewProj'),
    uCA: gl.getUniformLocation(progPrint, 'uCenterArc'),
    uW: gl.getUniformLocation(progPrint, 'uWidth'),
    uH: gl.getUniformLocation(progPrint, 'uHeight'),
    uCurv: gl.getUniformLocation(progPrint, 'uCurv'),
    uRingR: gl.getUniformLocation(progPrint, 'uRingR'),
    uSw: gl.getUniformLocation(progPrint, 'uSway'),
    uFl: gl.getUniformLocation(progPrint, 'uFlare'),
    uHem: gl.getUniformLocation(progPrint, 'uHemLift'),
    uTexA: gl.getUniformLocation(progPrint, 'uTexA'),
    uTexB: gl.getUniformLocation(progPrint, 'uTexB'),
    uKeepA: gl.getUniformLocation(progPrint, 'uKeepA'),
    uKeepB: gl.getUniformLocation(progPrint, 'uKeepB'),
    uAspA: gl.getUniformLocation(progPrint, 'uAspectA'),
    uAspB: gl.getUniformLocation(progPrint, 'uAspectB'),
    uPW: gl.getUniformLocation(progPrint, 'uPrintW'),
    uPH: gl.getUniformLocation(progPrint, 'uPrintH'),
    uBdr: gl.getUniformLocation(progPrint, 'uBorder'),
    uERoll: gl.getUniformLocation(progPrint, 'uEffectiveRoll'),
    uSoakA: gl.getUniformLocation(progPrint, 'uSoakActive'),
    uSoakE: gl.getUniformLocation(progPrint, 'uSoakE'),
    uSoakEl: gl.getUniformLocation(progPrint, 'uSoakElapsed'),
    uSoakO: gl.getUniformLocation(progPrint, 'uSoakOrigin'),
    uSoakFr: gl.getUniformLocation(progPrint, 'uSoakFront'),
    uScrH: gl.getUniformLocation(progPrint, 'uScreenH'),
    uTm: gl.getUniformLocation(progPrint, 'uTime'),
    uRs: gl.getUniformLocation(progPrint, 'uRes'),
    uOP: gl.getUniformLocation(progPrint, 'uOldPage'),
    uNP: gl.getUniformLocation(progPrint, 'uNewPage'),
    uDA: gl.getUniformLocation(progPrint, 'uDropActive'),
    uDO: gl.getUniformLocation(progPrint, 'uDropOrigin'),
    uDR: gl.getUniformLocation(progPrint, 'uDropRad'),
    uDE: gl.getUniformLocation(progPrint, 'uDropE'),
  };

  const railU = {
    uRVP: gl.getUniformLocation(progRail, 'uViewProj'),
    uRCW: gl.getUniformLocation(progRail, 'uCenterWorld'),
    uRTg: gl.getUniformLocation(progRail, 'uTangent'),
    uRSz: gl.getUniformLocation(progRail, 'uSize'),
    uRSh: gl.getUniformLocation(progRail, 'uShear'),
    uRId: gl.getUniformLocation(progRail, 'uIsDot'),
    uRRes: gl.getUniformLocation(progRail, 'uRes'),
    uROP: gl.getUniformLocation(progRail, 'uOldPage'),
    uRNP: gl.getUniformLocation(progRail, 'uNewPage'),
    uROS: gl.getUniformLocation(progRail, 'uOldShape'),
    uRNS: gl.getUniformLocation(progRail, 'uNewShape'),
    uRMix: gl.getUniformLocation(progRail, 'uMixPage'),
    uRDA: gl.getUniformLocation(progRail, 'uDropActive'),
    uRDO: gl.getUniformLocation(progRail, 'uDropOrigin'),
    uRDR: gl.getUniformLocation(progRail, 'uDropRad'),
    uRDE: gl.getUniformLocation(progRail, 'uDropE'),
    uRTm: gl.getUniformLocation(progRail, 'uTime'),
    uRClip: gl.getUniformLocation(progRail, 'uClipMarker'),
    uRRect: gl.getUniformLocation(progRail, 'uMarkerRect'),
  };

  // Unit quad VAO
  const quadVao = gl.createVertexArray();
  gl.bindVertexArray(quadVao);
  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // Rail dot VAO (10-gon triangle fan)
  const dotVerts = buildDotGeometry();
  const dotVao = gl.createVertexArray();
  gl.bindVertexArray(dotVao);
  const dotBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dotVerts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // Square marker VAO (-1..1 strip)
  const markerVao = gl.createVertexArray();
  gl.bindVertexArray(markerVao);
  const markerBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, markerBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 1, 1, 1, -1, -1, 1, -1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // Print grid VAO
  const grid = buildPrintGrid(12, 14);
  const printVao = gl.createVertexArray();
  gl.bindVertexArray(printVao);
  const printVbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, printVbo);
  gl.bufferData(gl.ARRAY_BUFFER, grid.uvs, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const printIbo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, printIbo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, grid.indices, gl.STATIC_DRAW);

  gl.bindVertexArray(null);

  /* ============================================================
     PRINT ITEMS & HIGH-RES NOCTURNAL PLATES
     ============================================================ */
  const defaultItems = LEGACY_MILESTONES.map((m, i) => {
    const story = LEGACY_STORIES[m.storyKey] || LEGACY_STORIES.A;
    return {
      num: m.num,
      title: m.title,
      baseWidth: m.width,
      baseHeight: m.height,
      gapAfter: m.gapAfter,
      keep: m.keep,
      placeholder: m.placeholder,
      paperBorder: m.paperBorder,
      series: story.series,
      mood: story.mood,
      shot: m.year,
      work: 'Technovation Builders',
      lines: story.lines,
      milestone: m,
      index: i,
      texture: null,
      aspect: m.width / m.height,
      thumbUrl: '',
    };
  });

  let prints = defaultItems;
  let userMode = false;

  function createTextureFromCanvas(srcCanvas) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, srcCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (anisoExt && maxAniso > 1) {
      gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
    }
    return tex;
  }

  function createPlaceholderTex(hex) {
    const [r, g, b] = hexToRgbNorm(hex);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([
      Math.round(r * 255),
      Math.round(g * 255),
      Math.round(b * 255),
      255,
    ]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  }

  const plateH = isLowEnd ? 600 : 900;
  defaultItems.forEach((item, idx) => {
    item.texture = createPlaceholderTex(item.placeholder);
    const c = document.createElement('canvas');
    c.width = Math.max(320, Math.round(plateH * (item.baseWidth / item.baseHeight)));
    c.height = plateH;
    renderLegacyPlateToCanvas(c, item.milestone, idx);
    const tex = createTextureFromCanvas(c);
    gl.deleteTexture(item.texture);
    item.texture = tex;
    item.aspect = c.width / c.height;
    item.thumbUrl = c.toDataURL('image/webp', 0.88);
  });

  /* ============================================================
     LAYOUT & RING GEOMETRY (SECTIONS 7, 10, 19)
     ============================================================ */
  const reducedMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = 1;
  let tier = 'wide';
  let S = 1;
  let H0 = 504;
  let U = 1;
  let D = 1680;
  let R = 794;
  let circumference = 4990;
  let railCenters = [];
  let railDots = [];
  let hudExcludeRects = [];

  const numSpans = numbersLayer ? Array.from(numbersLayer.querySelectorAll('.leg-num')) : [];
  const numHidden = new Float32Array(24);
  const numStyleCache = [];
  const thumbBtns = thumbsEl ? Array.from(thumbsEl.querySelectorAll('.leg-thumb')) : [];
  let cachedThumbW = 72;
  let cachedThumbH = 54;
  let cachedThumbsRowW = 324;
  let lastThumbsTransform = '';
  let lastVideoTransform = '';
  let lastVideoWidth = '';
  let lastVideoHeight = '';
  let isDestroyed = false;
  let rafId = 0;
  let isTabVisible = !document.hidden;
  let wake = () => {};

  function syncNumberSpans() {
    if (!numbersLayer) return;
    while (numSpans.length < prints.length) {
      const sp = document.createElement('span');
      sp.className = 'leg-num';
      numbersLayer.appendChild(sp);
      numSpans.push(sp);
    }
    numSpans.forEach((sp, i) => {
      if (i < prints.length) {
        sp.textContent = String(i + 1);
        sp.style.display = '';
      } else {
        sp.style.display = 'none';
      }
    });
  }

  function computeLayout() {
    W = section.clientWidth || window.innerWidth;
    H = section.clientHeight || window.innerHeight;
    dpr = isLowEnd ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));

    const aspect = W / Math.max(1, H);
    if (aspect <= 1.05) {
      tier = 'tall';
      S = Math.min((0.46 * H) / 504, W / 430);
    } else if (H <= 520 || W <= 860) {
      tier = 'short';
      S = Math.min(W / 1180, Math.min(0.56 * H, Math.max(560, 0.315 * W)) / 504);
    } else {
      tier = 'wide';
      S = Math.min(W / 1180, Math.min(0.56 * H, Math.max(560, 0.315 * W)) / 504);
    }
    H0 = 504 * S;
    U = Math.max(S, 0.68);
    D = (H * 0.5) / Math.tan(Math.PI / 12);

    // Running print dimensions & rail circumference
    const widths = [];
    const heights = [];
    const gaps = [];
    if (userMode) {
      const hMultipliers = [1, 0.74, 0.88, 0.66, 0.82];
      prints.forEach((p, i) => {
        const h = Math.round((H0 * hMultipliers[i % 5]) / 4) * 4;
        const asp = clamp(p.aspect, 0.68, 1.5);
        const w = Math.round(Math.min(0.7 * W, h * asp) / 8) * 8;
        widths.push(Math.max(48, w));
        heights.push(Math.max(48, h));
        gaps.push(32);
      });
    } else {
      prints.forEach((p) => {
        widths.push(p.baseWidth * S);
        heights.push(p.baseHeight * S);
        gaps.push(p.gapAfter * S);
      });
    }

    let total = 0;
    for (let i = 0; i < prints.length; i++) {
      total += widths[i] + gaps[i];
    }
    circumference = Math.max(total, 2 * Math.PI * 420 * S);
    const scaleFill = circumference / Math.max(1, total);
    R = circumference / (2 * Math.PI);

    railCenters = [];
    let cursor = 0;
    for (let i = 0; i < prints.length; i++) {
      prints[i].w = widths[i];
      prints[i].h = heights[i];
      prints[i].gap = gaps[i] * scaleFill;
      const center = cursor + widths[i] * 0.5;
      railCenters.push(center);
      cursor += widths[i] + prints[i].gap;
    }

    // Evenly spaced rail dots with one directly over every print center
    railDots = [];
    const spacing = 16 * U;
    for (let i = 0; i < prints.length; i++) {
      const c0 = railCenters[i];
      const nextRaw = i + 1 < prints.length ? railCenters[i + 1] : railCenters[0] + circumference;
      const distPair = nextRaw - c0;
      const count = Math.max(1, Math.round(distPair / spacing));
      for (let m = 0; m < count; m++) {
        railDots.push((c0 + (distPair * m) / count) % circumference);
      }
    }

    // Cache HUD rectangles so floating numbers hide cleanly when overlapping them
    hudExcludeRects = [wordmarkEl, controlsEl, captionEl]
      .filter(Boolean)
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left - 8, right: r.right + 8, top: r.top - 6, bottom: r.bottom + 6 };
      });

    // Cache thumbnail dimensions outside per-frame render loop
    if (thumbBtns[0]) {
      cachedThumbW = thumbBtns[0].offsetWidth || 72;
      cachedThumbH = thumbBtns[0].offsetHeight || 54;
    }
    if (thumbsEl) {
      cachedThumbsRowW = thumbsEl.offsetWidth || 324;
    }
  }

  function arcPosFromPrintPos(posVal) {
    const N = prints.length;
    const wrapped = ((posVal % N) + N) % N;
    const i0 = Math.floor(wrapped) % N;
    const f = wrapped - Math.floor(wrapped);
    const i1 = (i0 + 1) % N;
    const c0 = railCenters[i0];
    const c1 = i1 === 0 ? railCenters[0] + circumference : railCenters[i1];
    return (c0 + (c1 - c0) * f) % circumference;
  }

  /* ============================================================
     SIMULATION STATE & PHYSICS SPRINGS
     ============================================================ */
  const REST_PRINT = 2; // 03 / 14
  let ringTarget = REST_PRINT;
  let ringGoal = REST_PRINT;
  const ringSpring = { val: REST_PRINT, vel: 0 };
  const glides = [];
  let wheelSnapTimer = null;
  let wheelIgnoreUntil = 0;

  let pitchTargetDeg = 0;
  const pitchSpring = { goal: 0, val: 0, vel: 0 };
  const liftSpring = { goal: -275, val: -275, vel: 0 };
  const distSpring = { goal: 2470, val: 2470, vel: 0 };
  const panSpring = { goal: 0, val: 0, vel: 0 };

  let currentCaptionIdx = REST_PRINT;
  let captionLockedDuringOpen = false;
  let firstPaintDone = false;

  // Paper sway & flare springs per print (max 24)
  const paperState = Array.from({ length: 24 }, () => ({
    sway: 0,
    swayVel: 0,
    flare: 0,
    flareVel: 0,
  }));
  const rollProgress = new Float32Array(24);
  let veilVal = 0;
  let veilInner = 0;
  let veilMinOnOpen = 0;

  // Rail ripple spring + 256 history slots
  let rippleVal = 0;
  let rippleVel = 0;
  const rippleHistory = new Float32Array(256);
  const rippleDtHistory = new Float32Array(256);
  let rippleHistHead = 0;

  let prevRailX = null;
  let prevRailX2 = null;

  // Open project & soak state
  let openState = 'closed'; // 'closed' | 'opening' | 'open' | 'closing'
  let openIndex = REST_PRINT;
  let openP = 0;
  let openElapsed = 0;
  let closeDelayTimer = 0;
  let openStartP = 0;
  let openPanOffset = 0; // horizontal drag while open
  let wordsRevealed = false;

  // Photo ink-soak transition
  const soak = {
    active: false,
    elapsed: 0,
    dur: 2.0,
    fromIdx: REST_PRINT,
    toIdx: REST_PRINT,
    slot: 0,
    queuedIdx: null,
    queuedSlot: 0,
  };

  // Liquid Drop theme state
  let currentTheme = 'dark';
  let drop = {
    active: false,
    elapsed: 0,
    dur: 1.9,
    originX: 0,
    originY: 0,
    maxR: 1200,
    oldTheme: 'dark',
    newTheme: 'dark',
    e: 0,
    baseRad: 0,
  };

  /* ============================================================
     INIT & LAYOUT SNAP
     ============================================================ */
  computeLayout();
  syncNumberSpans();

  function snapCameraToClosedRest() {
    const pRad = (pitchTargetDeg * Math.PI) / 180;
    const steep = 1 - Math.cos(pRad);
    const liftT = -H0 * (0.43 - 0.16 * steep);
    const sinP = Math.abs(Math.sin(pRad));
    const cosP = Math.cos(pRad);
    let distT = Math.max(
      R + D,
      (2 * R * sinP + H0 * cosP) / (0.92 * 2 * Math.tan(Math.PI / 12))
    );
    if (W < H) {
      distT = Math.max(distT, (2 * R * sinP) / (0.92 * 2 * Math.tan(Math.PI / 12) * (W / H)));
    }
    pitchSpring.goal = pitchSpring.val = pRad; pitchSpring.vel = 0;
    liftSpring.goal = liftSpring.val = liftT; liftSpring.vel = 0;
    distSpring.goal = distSpring.val = distT; distSpring.vel = 0;
    panSpring.goal = panSpring.val = 0; panSpring.vel = 0;
  }

  snapCameraToClosedRest();
  prevRailX = prevRailX2 = arcPosFromPrintPos(ringSpring.val);

  function setCaption(idx, animate) {
    const N = prints.length;
    const wrapped = ((idx % N) + N) % N;
    if (wrapped === currentCaptionIdx && firstPaintDone) return;
    currentCaptionIdx = wrapped;
    const item = prints[wrapped];
    if (capCountEl) capCountEl.textContent = `${item.shot}`;
    if (!capTitleEl) return;
    if (!animate || reducedMQ.matches) {
      capTitleEl.classList.remove('is-pre-rise', 'is-rising');
      capTitleEl.textContent = item.title;
      return;
    }
    capTitleEl.classList.remove('is-rising');
    capTitleEl.classList.add('is-pre-rise');
    capTitleEl.textContent = item.title;
    void capTitleEl.offsetWidth;
    capTitleEl.classList.remove('is-pre-rise');
    capTitleEl.classList.add('is-rising');
  }

  setCaption(REST_PRINT, false);
  firstPaintDone = true;

  /* ============================================================
     OPEN PRINT GEOMETRY BOX + THUMBNAILS (SECTION 13, 14, 19)
     ============================================================ */
  function getOpenPrintBox(idx) {
    const item = prints[idx];
    const pw = item.w;
    const ph = item.h;
    if (tier === 'wide') {
      const thH = 54;
      const room = Math.max(120, H - 56 - (thH + 28));
      const zoom = Math.max(1, Math.min((0.68 * H) / ph, room / ph, (0.38 * W) / pw));
      const centreX = 0.27 * W;
      const top = Math.max(54, H * 0.5 - zoom * (ph * 0.5 + 8 * U));
      return { zoom, centreX, top };
    }
    if (tier === 'short') {
      const thH = H <= 520 || W <= 860 ? 36 : 54;
      const room = H - 72 - (thH + 8) - 10;
      const zoom = Math.min(room / ph, (0.39 * W) / pw);
      const centreX = 0.235 * W;
      const top = 72 + Math.max(0, (room - zoom * ph) * 0.5);
      return { zoom, centreX, top };
    }
    // tall
    const ctrlBottom = controlsEl ? Math.round(controlsEl.getBoundingClientRect().bottom) : 0;
    const head = W <= 560 ? Math.max(154, ctrlBottom + 10) : Math.max(120, ctrlBottom + 10);
    const headEl = projectEl ? projectEl.querySelector('.leg-proj-head') : null;
    const measuredTop = headEl ? headEl.getBoundingClientRect().top : 0;
    const textTop = measuredTop > head + 80 ? measuredTop : Math.max(head + 160, H * 0.48);
    const thH = W <= 560 ? 39 : 45;
    const room = Math.max(40, textTop - 16 - (thH + 8) - head);
    const zoom = Math.min(room / ph, (0.78 * W) / pw);
    const centreX = W * 0.5;
    const top = head + Math.max(0, (room - zoom * ph) * 0.5);
    return { zoom, centreX, top };
  }

  function populateProjectCopy(idx) {
    const item = prints[idx];
    if (projNoEl) projNoEl.textContent = `${item.shot} · ${item.series}`;
    if (projTitleEl) projTitleEl.textContent = item.title;
    if (factSeriesEl) factSeriesEl.textContent = item.series;
    if (factMoodEl) factMoodEl.textContent = item.mood;
    if (factShotEl) factShotEl.textContent = String(item.shot);
    if (factWorkEl) factWorkEl.textContent = item.work;
    item.lines.forEach((line, k) => {
      if (noteLinesEl[k]) noteLinesEl[k].textContent = line;
    });

    // Apply DOM order line stagger (0.055s per line)
    if (projectEl) {
      const masks = projectEl.querySelectorAll('.leg-mask-in');
      masks.forEach((el, k) => {
        el.style.setProperty('--line-delay', `${(k * 0.055).toFixed(3)}s`);
      });
    }

    // Populate 4 wrapped thumbnail background crops
    const printCount = prints.length;
    thumbBtns.forEach((btn, slot) => {
      const tIdx = (idx + slot) % printCount;
      const tItem = prints[tIdx];
      btn.dataset.printIdx = String(tIdx);
      btn.classList.toggle('is-active', slot === 0);
      btn.style.setProperty('--thumb-delay', `${(0.3 + slot * 0.07).toFixed(3)}s`);
      const tw = cachedThumbW;
      const th = cachedThumbH;
      const bgW = tw;
      const cellH = tw * 1.5;
      const spareY = Math.max(0, cellH - th);
      const yOff = -clamp(0.7 * tItem.keep[1], 0, 1) * spareY;
      btn.style.backgroundImage = `url(${tItem.thumbUrl})`;
      btn.style.backgroundSize = `${bgW}px ${cellH.toFixed(1)}px`;
      btn.style.backgroundPosition = `0px ${yOff.toFixed(1)}px`;
    });

    syncOpenVideoBox();
  }

  let thumbHoverTimer = null;
  let lastThumbAnchorX = 0;
  let lastThumbAnchorY = 0;

  function syncOpenVideoBox() {
    if (!videoStageEl || !openVideoEl) return;
    const activeOpenItem = prints[soak.toIdx];
    const showVid =
      (openState === 'open' || (openState === 'opening' && openP >= 0.85)) &&
      activeOpenItem &&
      activeOpenItem.mediaType === 'video' &&
      activeOpenItem.videoUrl;
    if (showVid) {
      const box = getOpenPrintBox(openIndex);
      const pw = prints[openIndex].w * box.zoom;
      const ph = prints[openIndex].h * box.zoom;
      const vx = box.centreX - pw * 0.5 + openPanOffset;
      const vy = box.top;
      const tr = `translate3d(${vx.toFixed(1)}px, ${vy.toFixed(1)}px, 0)`;
      const wStr = `${pw.toFixed(1)}px`;
      const hStr = `${ph.toFixed(1)}px`;
      if (videoStageEl.hidden) videoStageEl.hidden = false;
      if (lastVideoTransform !== tr) {
        lastVideoTransform = tr;
        videoStageEl.style.transform = tr;
      }
      if (lastVideoWidth !== wStr) {
        lastVideoWidth = wStr;
        videoStageEl.style.width = wStr;
      }
      if (lastVideoHeight !== hStr) {
        lastVideoHeight = hStr;
        videoStageEl.style.height = hStr;
      }
      if (openVideoEl.getAttribute('src') !== activeOpenItem.videoUrl) {
        openVideoEl.src = activeOpenItem.videoUrl;
        const p = openVideoEl.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
      if (!videoStageEl.classList.contains('is-active')) {
        videoStageEl.classList.add('is-active');
      }
    } else {
      if (!videoStageEl.hidden) {
        videoStageEl.classList.remove('is-active');
        videoStageEl.hidden = true;
      }
      if (!openVideoEl.paused) openVideoEl.pause();
      if (openVideoEl.hasAttribute('src')) {
        openVideoEl.removeAttribute('src');
        openVideoEl.load();
      }
    }
  }

  function triggerSoak(targetIdx, slotIdx) {
    if (soak.active) {
      soak.queuedIdx = targetIdx;
      soak.queuedSlot = slotIdx;
      return;
    }
    if (soak.toIdx === targetIdx && openState === 'open') return;
    soak.active = true;
    soak.elapsed = 0;
    soak.fromIdx = soak.toIdx;
    soak.toIdx = targetIdx;
    soak.slot = slotIdx;
    thumbBtns.forEach((b, k) => b.classList.toggle('is-active', k === slotIdx));
    populateProjectCopy(targetIdx);
    syncOpenVideoBox();
    wake();
  }

  const thumbListeners = [];
  thumbBtns.forEach((btn, slot) => {
    const onEnter = () => {
      if (openState !== 'open' && openState !== 'opening') return;
      clearTimeout(thumbHoverTimer);
      const tIdx = Number(btn.dataset.printIdx);
      thumbHoverTimer = setTimeout(() => triggerSoak(tIdx, slot), 60);
    };
    const onLeave = () => {
      clearTimeout(thumbHoverTimer);
    };
    const onClick = (e) => {
      e.stopPropagation();
      if (openState !== 'open' && openState !== 'opening') return;
      clearTimeout(thumbHoverTimer);
      const tIdx = Number(btn.dataset.printIdx);
      triggerSoak(tIdx, slot);
    };
    btn.addEventListener('pointerenter', onEnter);
    btn.addEventListener('pointerleave', onLeave);
    btn.addEventListener('click', onClick);
    thumbListeners.push({ btn, onEnter, onLeave, onClick });
  });

  function updateThumbsPosition(idx) {
    if (!thumbsEl) return;
    const box = getOpenPrintBox(idx);
    const item = prints[idx];
    const halfW = item.w * 0.5 * box.zoom;
    let leftX = box.centreX - halfW + openPanOffset;
    const topY = box.top + item.h * box.zoom + (tier === 'wide' ? 16 : 8);
    const rowW = cachedThumbsRowW;
    if (tier === 'short') {
      leftX = clamp(leftX, 12, Math.max(12, W * 0.47 - rowW - 10));
    } else if (tier === 'tall') {
      leftX = clamp(leftX, 12, Math.max(12, W - rowW - 12));
    }
    lastThumbAnchorX = leftX;
    lastThumbAnchorY = topY;
    const tr = `translate3d(${leftX.toFixed(1)}px, ${topY.toFixed(1)}px, 0)`;
    if (lastThumbsTransform !== tr) {
      lastThumbsTransform = tr;
      thumbsEl.style.transform = tr;
    }
  }

  /* ============================================================
     OPEN / CLOSE PROJECT TRANSITIONS (SECTIONS 13, 15)
     ============================================================ */
  function startGlideTo(targetVal, dur) {
    const curTotal = ringSpring.val + glides.reduce((s, g) => s + g.applied, 0);
    const curMod = ((curTotal % prints.length) + prints.length) % prints.length;
    let delta = targetVal - curMod;
    if (delta > prints.length * 0.5) delta -= prints.length;
    if (delta < -prints.length * 0.5) delta += prints.length;
    glides.push({
      delta,
      dur,
      elapsed: 0,
      applied: 0,
      bezier: BEZ_GLIDE,
    });
    wake();
  }

  function openProject(idx) {
    if (openState === 'open' || openState === 'opening') return;
    openState = 'opening';
    openIndex = idx;
    openElapsed = 0;
    openStartP = openP;
    openPanOffset = 0;
    wordsRevealed = false;
    veilMinOnOpen = veilVal;
    soak.active = false;
    soak.fromIdx = idx;
    soak.toIdx = idx;
    soak.slot = 0;
    soak.queuedIdx = null;
    captionLockedDuringOpen = false;

    const curTotal = ringSpring.val + glides.reduce((s, g) => s + g.applied, 0);
    const curMod = ((curTotal % prints.length) + prints.length) % prints.length;
    let distPrints = Math.abs(idx - curMod);
    if (distPrints > prints.length * 0.5) distPrints = prints.length - distPrints;
    const glideDur = reducedMQ.matches ? 0.01 : Math.min(2.2, 1.5 + Math.max(0, distPrints - 1) * 0.2);
    startGlideTo(idx, glideDur);

    populateProjectCopy(idx);
    updateThumbsPosition(idx);
    section.classList.add('is-project-open');
    if (projectEl) {
      projectEl.removeAttribute('inert');
      projectEl.setAttribute('aria-hidden', 'false');
      projectEl.classList.remove('is-closing');
      projectEl.classList.add('is-open');
    }
    if (thumbsEl) {
      thumbsEl.removeAttribute('inert');
      thumbsEl.setAttribute('aria-hidden', 'false');
      thumbsEl.classList.remove('is-closing');
      thumbsEl.classList.add('is-open');
    }
    wake();
  }

  function closeProject() {
    if (openState === 'closed' || openState === 'closing') return;
    const wasFullyOpen = openState === 'open';
    openState = 'closing';
    closeDelayTimer = 0;
    openElapsed = 0;
    openStartP = openP;
    openPanOffset = 0;
    clearTimeout(thumbHoverTimer);

    if (soak.toIdx !== openIndex) {
      soak.queuedIdx = null;
      triggerSoak(openIndex, 0);
    }

    if (projectEl) {
      projectEl.classList.add('is-closing');
      projectEl.classList.remove('is-revealed', 'is-open');
      projectEl.setAttribute('inert', '');
      projectEl.setAttribute('aria-hidden', 'true');
    }
    if (thumbsEl) {
      thumbsEl.classList.add('is-closing');
      thumbsEl.classList.remove('is-revealed', 'is-open');
      thumbsEl.setAttribute('inert', '');
      thumbsEl.setAttribute('aria-hidden', 'true');
    }

    pitchTargetDeg = 0;
    if (wasFullyOpen) {
      snapCameraToClosedRest();
    }
    canvas.focus({ preventScroll: true });
    wake();
  }

  /* ============================================================
     INPUT: WHEEL, POINTER DRAG, KEYBOARD, DROP, FILE PICKER
     ============================================================ */
  function getStepPixelDist() {
    const N = prints.length;
    const pos = ringSpring.val + glides.reduce((s, g) => s + g.applied, 0);
    const i0 = ((Math.floor(pos) % N) + N) % N;
    const i1 = (i0 + 1) % N;
    const c0 = railCenters[i0];
    const c1 = i1 === 0 ? railCenters[0] + circumference : railCenters[i1];
    return Math.max(40, c1 - c0);
  }

  const onWheel = (e) => {
    if (e.ctrlKey || e.metaKey) return;
    const nowSec = performance.now() * 0.001;
    if (openState === 'open' || openState === 'opening') {
      e.preventDefault();
      closeProject();
      wheelIgnoreUntil = nowSec + 0.9;
      return;
    }
    if (nowSec < wheelIgnoreUntil) {
      e.preventDefault();
      wheelIgnoreUntil = nowSec + 0.25;
      return;
    }
    // Turn ring cleanly on horizontal wheel/trackpad swipe or Shift+Wheel, while vertical scroll navigates sections
    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);
    if (absX < 1 && !e.shiftKey) return;
    e.preventDefault();
    let dx = absX >= absY || !e.shiftKey ? e.deltaX : e.deltaY;
    if (e.deltaMode === 1) dx *= 33;
    else if (e.deltaMode === 2) dx *= H;
    ringTarget += dx / getStepPixelDist();
    clearTimeout(wheelSnapTimer);
    wheelSnapTimer = setTimeout(() => {
      ringTarget = Math.round(ringTarget);
      wake();
    }, 160);
    wake();
  };
  section.addEventListener('wheel', onWheel, { passive: false });

  // Drag & Click Hit-Test
  let dragInfo = null;
  let lastScreenPolys = [];
  let hoveredPrint = null;

  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    canvas.setPointerCapture(e.pointerId);
    const pos = ringSpring.val + glides.reduce((s, g) => s + g.applied, 0);
    dragInfo = {
      id: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      lx: e.clientX,
      moved: false,
      startTarget: ringTarget,
      startTilt: pitchTargetDeg,
      startPan: openPanOffset,
      pxDist: getStepPixelDist(),
      lastTime: performance.now(),
      velPrintsPerSec: 0,
      lastPos: pos,
    };
  };
  canvas.addEventListener('pointerdown', onPointerDown);

  const onPointerMove = (e) => {
    if (dragInfo && e.pointerId === dragInfo.id) {
      const dx = e.clientX - dragInfo.sx;
      const dy = e.clientY - dragInfo.sy;
      if (!dragInfo.moved && Math.hypot(dx, dy) > 6) {
        dragInfo.moved = true;
        canvas.classList.add('is-dragging');
      }
      if (!dragInfo.moved) return;

      if (openState === 'open' || openState === 'opening') {
        const box = getOpenPrintBox(openIndex);
        const item = prints[openIndex];
        const halfW = item.w * 0.5 * box.zoom;
        const minOff = 24 + halfW - box.centreX;
        const maxOff = W - 24 - halfW - box.centreX;
        openPanOffset = minOff > maxOff ? 0 : clamp(dragInfo.startPan + dx, minOff, maxOff);
        updateThumbsPosition(openIndex);
        wake();
        return;
      }

      const now = performance.now();
      const dtS = Math.max(0.008, (now - dragInfo.lastTime) / 1000);
      const nextTarget = dragInfo.startTarget - dx / dragInfo.pxDist;
      const stepDelta = -(e.clientX - dragInfo.lx) / dragInfo.pxDist;
      dragInfo.velPrintsPerSec = stepDelta / dtS;
      dragInfo.lx = e.clientX;
      dragInfo.lastTime = now;
      ringTarget = nextTarget;
      ringGoal = nextTarget;
      pitchTargetDeg = clamp(dragInfo.startTilt + dy * 0.28, -78, 84);
      wake();
      return;
    }

    if (e.pointerType !== 'mouse' || openState !== 'closed') return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    let hit = null;
    let bestZ = Infinity;
    for (let i = 0; i < lastScreenPolys.length; i++) {
      const p = lastScreenPolys[i];
      if (p && p.cos >= 0.15 && p.depth < bestZ && pointInPoly(px, py, p.poly)) {
        bestZ = p.depth;
        hit = i;
      }
    }
    if (hoveredPrint !== hit) {
      hoveredPrint = hit;
      canvas.classList.toggle('is-hover-print', hit !== null);
    }
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  function finishDrag(e) {
    if (!dragInfo || e.pointerId !== dragInfo.id) return;
    const info = dragInfo;
    dragInfo = null;
    canvas.classList.remove('is-dragging');

    if (info.moved) {
      if (openState === 'closed') {
        const sp = info.velPrintsPerSec;
        if (Math.abs(sp) > 0.4) {
          const carry = ringTarget + 0.3 * sp;
          let rounded = sp > 0 ? Math.ceil(carry) : Math.floor(carry);
          if (Math.abs(rounded - ringTarget) < 0.14 * Math.abs(sp)) {
            rounded += Math.sign(sp);
          }
          ringTarget = rounded;
        } else {
          ringTarget = Math.round(ringTarget);
        }
        ringGoal = ringTarget;
      }
      wake();
      return;
    }

    if (openState === 'open' || openState === 'opening') {
      closeProject();
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    let hit = null;
    let bestZ = Infinity;
    for (let i = 0; i < lastScreenPolys.length; i++) {
      const p = lastScreenPolys[i];
      if (p && p.cos >= 0.15 && p.depth < bestZ && pointInPoly(px, py, p.poly)) {
        bestZ = p.depth;
        hit = i;
      }
    }
    if (hit !== null) openProject(hit);
  }

  window.addEventListener('pointerup', finishDrag, { passive: true });
  window.addEventListener('pointercancel', finishDrag, { passive: true });

  const onKeyDown = (e) => {
    if (e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.key === 'Escape' && (openState === 'open' || openState === 'opening')) {
      e.preventDefault();
      closeProject();
      return;
    }
    if (openState === 'open' || openState === 'opening') {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        closeProject();
      }
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      startGlideTo(Math.round(ringSpring.val + glides.reduce((s, g) => s + g.applied, 0)) + 1, reducedMQ.matches ? 0.01 : 1.5);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      startGlideTo(Math.round(ringSpring.val + glides.reduce((s, g) => s + g.applied, 0)) - 1, reducedMQ.matches ? 0.01 : 1.5);
    } else if (e.key === 'ArrowUp' && e.target === canvas) {
      e.preventDefault();
      pitchTargetDeg = clamp(pitchTargetDeg - 12, -78, 84);
      wake();
    } else if (e.key === 'ArrowDown' && e.target === canvas) {
      e.preventDefault();
      pitchTargetDeg = clamp(pitchTargetDeg + 12, -78, 84);
      wake();
    } else if ((e.key === 'Enter' || e.key === ' ') && e.target === canvas) {
      e.preventDefault();
      openProject(currentCaptionIdx);
    }
  };
  section.addEventListener('keydown', onKeyDown);

  const onFrontClick = () => { pitchTargetDeg = 0; wake(); };
  if (backBtn) backBtn.addEventListener('click', closeProject);
  if (frontBtn) frontBtn.addEventListener('click', onFrontClick);

  /* ============================================================
     LIQUID DROP DARK / LIGHT BUTTON (SECTION 16)
     ============================================================ */
  const wordmarkHeadingEl = section.querySelector('.leg-wordmark');
  const dropTextNodes = [
    wordmarkHeadingEl,
    capCountEl,
    capTitleEl,
    projNoEl,
    projTitleEl,
    factSeriesEl,
    factMoodEl,
    factShotEl,
    factWorkEl,
    ...noteLinesEl,
    ...Array.from(section.querySelectorAll('.leg-fact-key .leg-mask-in')),
  ].filter(Boolean);

  let dropTextRects = [];

  function clearDropTextStyles() {
    dropTextRects = [];
    section.classList.remove('is-dropping');
    dropTextNodes.forEach((el) => {
      el.classList.remove('leg-drop-text');
      el.style.backgroundImage = '';
      el.style.backgroundSize = '';
      el.style.backgroundPosition = '';
    });
    numSpans.forEach((el) => {
      el.classList.remove('leg-drop-text');
      el.style.backgroundImage = '';
      el.style.backgroundSize = '';
      el.style.backgroundPosition = '';
    });
  }

  function snapshotDropTextRects() {
    dropTextRects = [];
    const allEls = [...dropTextNodes, ...numSpans.slice(0, prints.length)];
    for (let i = 0; i < allEls.length; i += 1) {
      const el = allEls[i];
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const isMuted =
        el.classList.contains('leg-cap-count') ||
        el.classList.contains('leg-proj-no') ||
        (el.classList.contains('leg-num') && !el.classList.contains('is-front')) ||
        Boolean(el.closest('.leg-fact-key'));
      dropTextRects.push({
        el,
        left: rect.left,
        top: rect.top,
        cx: rect.left + rect.width * 0.5,
        cy: rect.top + rect.height * 0.5,
        isMuted,
      });
    }
  }

  function updateDropTextEdge(nowTime) {
    const oldPal = THEMES[drop.oldTheme];
    const newPal = THEMES[drop.newTheme];
    for (let i = 0; i < dropTextRects.length; i += 1) {
      const rec = dropTextRects[i];
      const ang = Math.atan2(rec.cy - drop.originY, rec.cx - drop.originX);
      const r = drop.baseRad * (1 + 0.05 * (1 - drop.e) * Math.sin(3 * ang + nowTime * 1.4));
      const newCol = rec.isMuted ? newPal.muted : newPal.ink;
      const oldCol = rec.isMuted ? oldPal.muted : oldPal.ink;
      rec.el.classList.add('leg-drop-text');
      rec.el.style.backgroundSize = `${W}px ${H}px`;
      rec.el.style.backgroundPosition = `${-rec.left}px ${-rec.top}px`;
      rec.el.style.backgroundImage = `radial-gradient(circle at ${drop.originX}px ${drop.originY}px, ${newCol} 0px, ${newCol} ${r.toFixed(1)}px, ${oldCol} ${(r + 1.5).toFixed(1)}px, ${oldCol} 100%)`;
    }
  }

  const onThemeClick = () => {
    if (drop.active) return;
    const rect = themeBtn.getBoundingClientRect();
    const ox = rect.left + rect.width * 0.5;
    const oy = rect.top + rect.height * 0.5;
    const maxCorner = Math.max(
      Math.hypot(ox, oy),
      Math.hypot(W - ox, oy),
      Math.hypot(ox, H - oy),
      Math.hypot(W - ox, H - oy)
    );
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    drop = {
      active: true,
      elapsed: 0,
      dur: reducedMQ.matches ? 0.01 : 1.9,
      originX: ox,
      originY: oy,
      maxR: 1.12 * maxCorner + 8,
      oldTheme: currentTheme,
      newTheme: nextTheme,
      e: 0,
      baseRad: 0,
    };
    currentTheme = nextTheme;
    themeBtn.textContent = currentTheme === 'dark' ? 'Light' : 'Dark';
    snapshotDropTextRects();
    section.classList.add('is-dropping');
    wake();
  };
  if (themeBtn) {
    themeBtn.addEventListener('click', onThemeClick);
  }

  /* ============================================================
     ADMIN-PUBLISHED GALLERY HYDRATION (via /admin IndexedDB store)
     ============================================================ */
    let activeObjectUrls = [];

    function revokeAdminUrls() {
      activeObjectUrls.forEach((u) => { try { URL.revokeObjectURL(u); } catch {} });
      activeObjectUrls = [];
    }

    function hydrateAdminLegacyPhotos() {
      if (isDestroyed) return;
      if (!hasCustomLegacyPhotos()) {
        revokeAdminUrls();
        if (userMode) {
        prints.forEach((p) => { if (p.texture) gl.deleteTexture(p.texture); });
        userMode = false;
        prints = defaultItems;
        ringTarget = ringGoal = ringSpring.val = REST_PRINT;
        ringSpring.vel = 0;
        glides.length = 0;
        computeLayout();
        syncNumberSpans();
        snapCameraToClosedRest();
        setCaption(REST_PRINT, false);
        prevRailX = prevRailX2 = arcPosFromPrintPos(REST_PRINT);
        if (openState !== 'closed') closeProject();
        wake();
      }
      return;
    }

    const token = showDataLoader(220);
    loadLegacyPhotos().then((records) => {
      if (isDestroyed) {
        hideDataLoader(token);
        return;
      }
      if (!records || !records.length) {
        hideDataLoader(token);
        return;
      }
      Promise.all(records.map((rec) => new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const maxSide = isLowEnd ? 768 : 1280;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const cw = Math.max(2, Math.round(img.width * scale));
          const ch = Math.max(2, Math.round(img.height * scale));
          const c = document.createElement('canvas');
          c.width = cw;
          c.height = ch;
          c.getContext('2d').drawImage(img, 0, 0, cw, ch);
          const videoUrl = rec.mediaType === 'video' && rec.videoBlob ? URL.createObjectURL(rec.videoBlob) : '';
          if (videoUrl) activeObjectUrls.push(videoUrl);
          resolve({
            canvas: c,
            aspect: cw / ch,
            thumbUrl: rec.dataUrl,
            mediaType: rec.mediaType || 'image',
            videoUrl,
            title: rec.title || 'Club Moment',
            series: rec.series || 'Technovation Gallery',
            mood: rec.mood || 'Club Archive',
            shot: rec.shot || new Date().getFullYear(),
            subtitle: rec.subtitle || 'Technovation Gallery Archive.',
          });
        };
        img.onerror = () => resolve(null);
        img.src = rec.dataUrl;
      }))).then((loaded) => {
        if (isDestroyed) return;
        const valid = loaded.filter(Boolean);
        if (!valid.length) return;
        revokeAdminUrls();
        if (userMode) {
          prints.forEach((p) => { if (p.texture) gl.deleteTexture(p.texture); });
        }
        userMode = true;
        prints = valid.map((v, i) => ({
          num: String(i + 1),
          title: v.title,
          baseWidth: 320,
          baseHeight: 400,
          gapAfter: 32,
          keep: [0.5, 0.5],
          placeholder: '#1b1815',
          paperBorder: false,
          mediaType: v.mediaType,
          videoUrl: v.videoUrl,
          series: v.series,
          mood: v.mood,
          shot: v.shot,
          work: v.mediaType === 'video' ? 'ARCHIVE VIDEO' : 'ARCHIVE PHOTO',
          lines: [
            v.subtitle,
            v.mediaType === 'video' ? 'Interactive studio clip from the Technovation archive.' : 'Archived inside the Technovation Hardware & Software Showcase.',
            'Click thumbnails below or press Esc to return to the ring.',
          ],
          aspect: v.aspect,
          texture: createTextureFromCanvas(v.canvas),
          thumbUrl: v.thumbUrl,
        }));
        ringTarget = ringGoal = ringSpring.val = 0;
        ringSpring.vel = 0;
        glides.length = 0;
        computeLayout();
        syncNumberSpans();
        snapCameraToClosedRest();
        setCaption(0, false);
        prevRailX = prevRailX2 = arcPosFromPrintPos(0);
        if (openState !== 'closed') closeProject();
        wake();
      }).finally(() => {
        hideDataLoader(token);
      });
    }).catch(() => {
      hideDataLoader(token);
    });
  }

  hydrateAdminLegacyPhotos();
  const onStorage = (e) => {
    if (e.key === LEGACY_FLAG_KEY) hydrateAdminLegacyPhotos();
  };
  const onStore = (e) => {
    if (!e.detail?.scope || e.detail.scope === 'legacy') hydrateAdminLegacyPhotos();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(STORE_EVENT, onStore);

  /* ============================================================
     RESIZE, CONTEXT LOSS & VISIBILITY GATE
     ============================================================ */
  const onResize = () => {
    computeLayout();
    snapCameraToClosedRest();
    prevRailX = prevRailX2 = arcPosFromPrintPos(ringSpring.val + glides.reduce((s, g) => s + g.applied, 0));
    if (openState === 'open' || openState === 'opening') updateThumbsPosition(openIndex);
    wake();
  };
  window.addEventListener('resize', onResize, { passive: true });

  const onContextLost = (e) => e.preventDefault();
  const onContextRestored = () => window.location.reload();
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  let isVisible = true;
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        isVisible = entry.isIntersecting;
        if (isVisible && isTabVisible) wake();
      });
    }, { rootMargin: '480px 0px' });
    io.observe(section);
  }

  const onVisibilityChange = () => {
    isTabVisible = !document.hidden;
    if (isTabVisible && isVisible) {
      wake();
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  /* ============================================================
     MAIN RENDER & SIMULATION LOOP (2 SUB-STEPS / FRAME)
     ============================================================ */
  const viewMat = new Float32Array(16);
  const projMat = new Float32Array(16);
  const viewProjMat = new Float32Array(16);
  const eyeScratch = [0, 0, 0];
  const targetScratch = [0, 0, 0];
  const arcScratch = { x: 0, y: 0, z: 0, tx: 1, tz: 0, cos: 1 };
  const scrScratch = [0, 0, 0];
  const dotNearMarkerScratch = [];
  const soakCornersScratch = [[0, 0], [0, 0], [0, 0], [0, 0]];

  function mulMat4(out, a, b) {
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      out[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
  }

  let needsRender = true;
  let lastNow = performance.now();

  function stepSimulation(h, nowSec) {
    // Advance overlapping glides
    let glideSum = 0;
    for (let i = glides.length - 1; i >= 0; i--) {
      const g = glides[i];
      g.elapsed += h;
      const t = clamp(g.elapsed / g.dur, 0, 1);
      g.applied = g.bezier(t) * g.delta;
      if (t >= 1) {
        ringTarget += g.delta;
        ringGoal += g.delta;
        ringSpring.val += g.delta;
        glides.splice(i, 1);
      } else {
        glideSum += g.applied;
      }
    }

    // Ring position spring
    const stiffness = dragInfo?.moved ? 140 : 30;
    const omegaPos = Math.sqrt(stiffness);
    if (dragInfo?.moved) {
      ringGoal = ringTarget;
    } else {
      ringGoal = approach(ringGoal, ringTarget, 5, h);
    }
    const posAcc = omegaPos * omegaPos * (ringGoal - ringSpring.val) - 2 * omegaPos * ringSpring.vel;
    ringSpring.vel += posAcc * h;
    ringSpring.val += ringSpring.vel * h;

    const totalPos = ringSpring.val + glideSum;
    const railX = arcPosFromPrintPos(totalPos);

    // Rail acceleration & velocity for paper physics
    let railDelta = railX - prevRailX;
    if (railDelta > circumference * 0.5) railDelta -= circumference;
    if (railDelta < -circumference * 0.5) railDelta += circumference;
    const railXCont = prevRailX + railDelta;
    const rawAcc = (railXCont - 2 * prevRailX + prevRailX2) / (h * h);
    const acc = clamp(Number.isFinite(rawAcc) ? rawAcc : 0, -30000, 30000);
    const vel = railDelta / h;
    const spin = vel / R;
    prevRailX2 = prevRailX;
    prevRailX = railX;

    // Paper springs
    for (let i = 0; i < prints.length; i++) {
      const ph = prints[i].h;
      const w = 2 * Math.PI * Math.sqrt(H0 / ph);
      const ps = paperState[i];
      if (reducedMQ.matches) {
        ps.sway = ps.swayVel = ps.flare = ps.flareVel = 0;
      } else {
        const sAcc = 0.85 * acc - w * w * ps.sway - 2 * 0.34 * w * ps.swayVel;
        ps.swayVel += sAcc * h;
        ps.sway = clamp(ps.sway + ps.swayVel * h, -0.6 * ph, 0.6 * ph);

        const fAcc = spin * spin * R - w * w * ps.flare - 2 * 0.7 * w * ps.flareVel;
        ps.flareVel += fAcc * h;
        ps.flare = clamp(ps.flare + ps.flareVel * h, 0, 0.8 * ph);
      }
    }

    // Rail ripple spring + 256-entry ring buffer
    const wR = 2 * Math.PI * 2.4;
    rippleVel += (0.1 * acc - wR * wR * rippleVal - 2 * 0.3 * wR * rippleVel) * h;
    rippleVal += rippleVel * h;
    rippleHistHead = (rippleHistHead + 1) & 255;
    rippleHistory[rippleHistHead] = rippleVal;
    rippleDtHistory[rippleHistHead] = h;

    // Project open / close choreography (Sections 13, 15)
    const fast = reducedMQ.matches;
    if (openState === 'opening') {
      openElapsed += h;
      const durCam = fast ? 0.01 : 2.4;
      const tP = clamp(openElapsed / durCam, 0, 1);
      openP = openStartP + (1 - openStartP) * BEZ_OPEN_CAM(tP);

      const veilTarget = Math.max(veilMinOnOpen, smoothstep(0, 1.7, openElapsed));
      veilInner = approach(veilInner, veilTarget, 9, h);
      veilVal = approach(veilVal, veilInner, 9, h);

      // Neighbour roll-up staggered by shortest rank
      const N = prints.length;
      for (let i = 0; i < N; i++) {
        if (i === openIndex) {
          rollProgress[i] = 0;
          continue;
        }
        let rank = Math.abs(i - openIndex);
        if (rank > N * 0.5) rank = N - rank;
        rank = Math.min(8, rank);
        const startT = fast ? 0 : rank * 0.06;
        const durR = fast ? 0.01 : 1.75;
        rollProgress[i] = BEZ_ROLL_UP(clamp((openElapsed - startT) / durR, 0, 1));
      }

      if (!wordsRevealed && openElapsed >= (fast ? 0 : 0.22)) {
        wordsRevealed = true;
        if (projectEl) projectEl.classList.add('is-revealed');
        if (thumbsEl) thumbsEl.classList.add('is-revealed');
      }
      if (!captionLockedDuringOpen && openElapsed >= durCam) {
        captionLockedDuringOpen = true;
        setCaption(openIndex, true);
      }
      if (tP >= 1) openState = 'open';
      syncOpenVideoBox();
    } else if (openState === 'closing') {
      syncOpenVideoBox();
      closeDelayTimer += h;
      const pDelay = fast ? 0 : 0.15;
      const durCam = fast ? 0.01 : 2.8;
      if (closeDelayTimer >= pDelay) {
        const tC = clamp((closeDelayTimer - pDelay) / durCam, 0, 1);
        openP = openStartP * (1 - BEZ_CLOSE(tC));
      }
      const flat = openP * openP;
      const veilTarget = clamp(14 * flat, 0, 1);
      veilInner = approach(veilInner, veilTarget, 2.4, h);
      veilVal = approach(veilVal, veilInner, 2.4, h);

      const N = prints.length;
      const rDelay = fast ? 0 : 0.4;
      const rDur = fast ? 0.01 : 2.0;
      for (let i = 0; i < N; i++) {
        if (i === openIndex) {
          rollProgress[i] = 0;
          continue;
        }
        let rank = Math.abs(i - openIndex);
        if (rank > N * 0.5) rank = N - rank;
        rank = Math.min(8, rank);
        const startT = rDelay + (fast ? 0 : rank * 0.07);
        rollProgress[i] = 1 - BEZ_CLOSE(clamp((closeDelayTimer - startT) / rDur, 0, 1));
      }

      if (openP <= 0.0005 && closeDelayTimer >= rDelay + rDur + 8 * 0.07) {
        openP = 0;
        openState = 'closed';
        rollProgress.fill(0);
        veilVal = veilInner = 0;
        section.classList.remove('is-project-open');
      }
    } else if (openState === 'open') {
      openP = 1;
      veilVal = veilInner = 1;
      syncOpenVideoBox();
    } else {
      veilVal = veilInner = 0;
      rollProgress.fill(0);
    }

    // Camera goals blended by P
    const pRad = (pitchTargetDeg * Math.PI) / 180;
    const steep = 1 - Math.cos(pRad);
    const closedLift = -H0 * (0.43 - 0.16 * steep);
    const sinP = Math.abs(Math.sin(pRad));
    const cosP = Math.cos(pRad);
    let closedDist = Math.max(
      R + D,
      (2 * R * sinP + H0 * cosP) / (0.92 * 2 * Math.tan(Math.PI / 12))
    );
    if (W < H) {
      closedDist = Math.max(closedDist, (2 * R * sinP) / (0.92 * 2 * Math.tan(Math.PI / 12) * (W / H)));
    }

    const box = getOpenPrintBox(openIndex);
    const openDist = R + D / box.zoom;
    const openLift = (box.top - H * 0.5) / box.zoom;
    const openPan = (W * 0.5 - (box.centreX + openPanOffset)) / box.zoom;

    const pitchGoalVal = pRad * (1 - openP);
    const liftGoalVal = closedLift * (1 - openP) + openLift * openP;
    const distGoalVal = closedDist * (1 - openP) + openDist * openP;
    const panGoalVal = openPan * openP;

    function stepSoft(sp, target, omega) {
      if (reducedMQ.matches) {
        sp.goal = sp.val = target;
        sp.vel = 0;
        return;
      }
      sp.goal = approach(sp.goal, target, 5, h);
      const a = omega * omega * (sp.goal - sp.val) - 2 * omega * sp.vel;
      sp.vel += a * h;
      sp.val += sp.vel * h;
    }

    stepSoft(pitchSpring, pitchGoalVal, 5);
    stepSoft(liftSpring, liftGoalVal, 3.2);
    stepSoft(distSpring, distGoalVal, 3);
    stepSoft(panSpring, panGoalVal, 3.5);

    // Ink soak progression
    if (soak.active) {
      soak.elapsed += h;
      if (soak.elapsed >= (fast ? 0.01 : soak.dur)) {
        soak.active = false;
        soak.fromIdx = soak.toIdx;
        if (soak.queuedIdx !== null) {
          const qi = soak.queuedIdx;
          const qs = soak.queuedSlot;
          soak.queuedIdx = null;
          triggerSoak(qi, qs);
        }
      }
    }

    // Theme drop progression
    if (drop.active) {
      drop.elapsed += h;
      const tD = clamp(drop.elapsed / drop.dur, 0, 1);
      drop.e = BEZ_CLOSE(tD);
      drop.baseRad = drop.e * drop.maxR;
      updateDropTextEdge(nowSec);
      if (tD >= 1) {
        drop.active = false;
        section.setAttribute('data-leg-theme', drop.newTheme);
        clearDropTextStyles();
      }
    }

    // Caption updates
    if (openState === 'closed') {
      const roundIdx = Math.round(totalPos);
      setCaption(roundIdx, true);
    }

    return totalPos;
  }

  function renderFrame(totalPos, nowSec) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.frontFace(gl.CW);

    const flat = openP * openP;
    const curv = (1 - flat) / R;
    const pRad = pitchSpring.val;
    const lensShiftPx = 0;
    const shiftNDCY = 0;

    eyeScratch[0] = panSpring.val;
    eyeScratch[1] = liftSpring.val + Math.sin(pRad) * distSpring.val;
    eyeScratch[2] = Math.cos(pRad) * distSpring.val;
    targetScratch[0] = panSpring.val;
    targetScratch[1] = liftSpring.val;
    targetScratch[2] = 0;

    mat4LookAt(viewMat, eyeScratch, targetScratch, _upVec);
    mat4PerspectiveShift(projMat, Math.PI / 6, W / Math.max(1, H), 20, 16000, shiftNDCY);
    mulMat4(viewProjMat, projMat, viewMat);

    const oldRgb = THEMES_RGB[drop.active ? drop.oldTheme : currentTheme];
    const newRgb = THEMES_RGB[drop.active ? drop.newTheme : currentTheme];
    const oldPageRGB = oldRgb.page;
    const newPageRGB = newRgb.page;
    const oldInkRGB = oldRgb.ink;
    const newInkRGB = newRgb.ink;
    const oldDotRGB = oldRgb.dot;
    const newDotRGB = newRgb.dot;

    // 1. Draw Page Background Pass (no depth)
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(progBg);
    gl.bindVertexArray(quadVao);
    gl.uniform2f(bgU.uRes, W, H);
    gl.uniform3fv(bgU.uOldPage, oldPageRGB);
    gl.uniform3fv(bgU.uNewPage, newPageRGB);
    gl.uniform1f(bgU.uDropActive, drop.active ? 1 : 0);
    gl.uniform2f(bgU.uDropOrigin, drop.originX, drop.originY);
    gl.uniform1f(bgU.uDropRad, drop.baseRad);
    gl.uniform1f(bgU.uDropE, drop.e);
    gl.uniform1f(bgU.uTime, nowSec);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // 2. Enable Depth Testing for Prints + Rail
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearDepth(1.0);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    const ringCenterArc = arcPosFromPrintPos(totalPos);
    const N = prints.length;
    const avgStepDt = rippleDtHistory[rippleHistHead] || (1 / 120);

    // Helper: place arc s onto curve (X, Y, Z) reusing scratch object
    function placeArc(s, y) {
      if (curv < 1e-6) {
        arcScratch.x = s;
        arcScratch.y = y;
        arcScratch.z = R;
        arcScratch.tx = 1;
        arcScratch.tz = 0;
        arcScratch.cos = 1;
        return arcScratch;
      }
      const a = curv * s;
      const sinA = Math.sin(a);
      const cosA = Math.cos(a);
      const sh = Math.sin(a * 0.5);
      arcScratch.x = sinA / curv;
      arcScratch.y = y;
      arcScratch.z = R - (2 * sh * sh) / curv;
      arcScratch.tx = cosA;
      arcScratch.tz = -sinA;
      arcScratch.cos = cosA;
      return arcScratch;
    }

    function projectWorldToScreen(wx, wy, wz, out) {
      const vec = mulMat4Vec4(viewProjMat, wx, wy, wz, 1);
      const cw = vec[3];
      if (cw <= 1e-3) return null;
      const targetArr = out || scrScratch;
      targetArr[0] = ((vec[0] / cw) * 0.5 + 0.5) * W;
      targetArr[1] = (0.5 - (vec[1] / cw) * 0.5) * H;
      targetArr[2] = vec[2] / cw;
      return targetArr;
    }

    // Build screen outlines for occlusion & click hit-testing (reusing slots across frames)
    if (lastScreenPolys.length !== N) {
      lastScreenPolys = new Array(N);
    }
    gl.useProgram(progPrint);
    gl.bindVertexArray(printVao);

    const {
      uVP, uCA, uW, uH, uCurv, uRingR, uSw, uFl, uHem,
      uTexA, uTexB, uKeepA, uKeepB, uAspA, uAspB, uPW, uPH, uBdr, uERoll,
      uSoakA, uSoakE, uSoakEl, uSoakO, uSoakFr, uScrH,
      uTm, uRs, uOP, uNP, uDA, uDO, uDR, uDE,
    } = printU;

    gl.uniformMatrix4fv(uVP, false, viewProjMat);
    gl.uniform1f(uCurv, curv);
    gl.uniform1f(uRingR, R);
    gl.uniform1f(uTm, nowSec);
    gl.uniform2f(uRs, W, H);
    gl.uniform3fv(uOP, oldPageRGB);
    gl.uniform3fv(uNP, newPageRGB);
    gl.uniform1f(uDA, drop.active ? 1 : 0);
    gl.uniform2f(uDO, drop.originX, drop.originY);
    gl.uniform1f(uDR, drop.baseRad);
    gl.uniform1f(uDE, drop.e);

    for (let i = 0; i < N; i++) {
      const item = prints[i];
      const sCenter = wrapSym(railCenters[i] - ringCenterArc, circumference);
      const angle = sCenter / R;
      const farF = smoothstep(Math.PI * 0.5, Math.PI * 0.85, Math.abs(angle));
      const effRoll = Math.max(rollProgress[i], veilVal * farF);

      const ps = paperState[i];
      const dSway = 0.2 * item.h * Math.tanh(ps.sway / (0.2 * item.h));
      const dFlare = 0.34 * item.h * Math.tanh(ps.flare / (0.34 * item.h));
      const hem = ((dSway * dSway + dFlare * dFlare) / (2 * item.h)) * 0.7;

      // Project silhouette perimeter for click & number occlusion
      const cosAng = Math.cos(angle);
      const centerWorld = placeArc(sCenter, -item.h * 0.5);
      const depthFromEye = Math.hypot(
        centerWorld.x - eyeScratch[0],
        centerWorld.y - eyeScratch[1],
        centerWorld.z - eyeScratch[2]
      );

      let slot = lastScreenPolys[i];
      if (!slot) {
        slot = { cos: 0, depth: 0, poly: [], effRoll: 0 };
        lastScreenPolys[i] = slot;
      }
      const outline = slot.poly;
      let oIdx = 0;
      const pushScr = (wx, wy, wz) => {
        let ptArr = outline[oIdx];
        if (!ptArr) {
          ptArr = [0, 0, 0];
          outline[oIdx] = ptArr;
        }
        const res = projectWorldToScreen(wx, wy, wz, ptArr);
        if (res) oIdx += 1;
      };
      const steps = 5;
      // Top edge u 0->1
      for (let k = 0; k <= steps; k++) {
        const pt = placeArc(sCenter + (k / steps - 0.5) * item.w, 0);
        pushScr(pt.x, pt.y, pt.z);
      }
      // Right edge v 0->1
      for (let k = 1; k <= steps; k++) {
        const v = k / steps;
        const l = Math.pow(v, 1.7);
        const pt = placeArc(sCenter + 0.5 * item.w + dSway * l, -item.h * v + hem * v * v);
        const nX = pt.tz * -1; // outward normal along arc
        const nZ = pt.tx;
        pushScr(pt.x + nX * dFlare * l, pt.y, pt.z + nZ * dFlare * l);
      }
      // Bottom edge u 1->0
      for (let k = steps - 1; k >= 0; k--) {
        const pt = placeArc(sCenter + (k / steps - 0.5) * item.w + dSway, -item.h + hem);
        const nX = -pt.tz;
        const nZ = pt.tx;
        pushScr(pt.x + nX * dFlare, pt.y, pt.z + nZ * dFlare);
      }
      // Left edge v 1->0
      for (let k = steps - 1; k >= 1; k--) {
        const v = k / steps;
        const l = Math.pow(v, 1.7);
        const pt = placeArc(sCenter - 0.5 * item.w + dSway * l, -item.h * v + hem * v * v);
        const nX = -pt.tz;
        const nZ = pt.tx;
        pushScr(pt.x + nX * dFlare * l, pt.y, pt.z + nZ * dFlare * l);
      }
      outline.length = oIdx;
      slot.cos = cosAng;
      slot.depth = depthFromEye;
      slot.effRoll = effRoll;

      if (effRoll >= 0.993) continue;

      const isOpenPrint = (openState === 'open' || openState === 'opening' || openState === 'closing') && i === openIndex;
      const srcA = isOpenPrint ? prints[soak.fromIdx] : item;
      const srcB = isOpenPrint ? prints[soak.toIdx] : item;

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, srcA.texture);
      gl.uniform1i(uTexA, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, srcB.texture);
      gl.uniform1i(uTexB, 1);

      gl.uniform1f(uCA, sCenter);
      gl.uniform1f(uW, item.w);
      gl.uniform1f(uH, item.h);
      gl.uniform1f(uSw, dSway);
      gl.uniform1f(uFl, dFlare);
      gl.uniform1f(uHem, hem);
      gl.uniform2f(uKeepA, srcA.keep[0], srcA.keep[1]);
      gl.uniform2f(uKeepB, srcB.keep[0], srcB.keep[1]);
      gl.uniform1f(uAspA, srcA.aspect);
      gl.uniform1f(uAspB, srcB.aspect);
      gl.uniform1f(uPW, item.w);
      gl.uniform1f(uPH, item.h);
      gl.uniform1f(uBdr, item.paperBorder ? 1 : 0);
      gl.uniform1f(uERoll, effRoll);

      if (isOpenPrint && soak.active) {
        const box = getOpenPrintBox(openIndex);
        const tw = cachedThumbW;
        const th = cachedThumbH;
        const rowShift = lastThumbAnchorX - (box.centreX - item.w * 0.5 * box.zoom + openPanOffset);
        const ox = (rowShift + soak.slot * (tw + (tier === 'short' ? 6 : 12)) + tw * 0.5) / (box.zoom * item.h);
        const oy = 1 + ((tier === 'wide' ? 16 : 8) + th * 0.5) / (box.zoom * item.h);
        const wh = item.w / item.h;
        soakCornersScratch[0][0] = 0;  soakCornersScratch[0][1] = 0;
        soakCornersScratch[1][0] = wh; soakCornersScratch[1][1] = 0;
        soakCornersScratch[2][0] = 0;  soakCornersScratch[2][1] = 1;
        soakCornersScratch[3][0] = wh; soakCornersScratch[3][1] = 1;
        let nearD = Infinity;
        let farD = 0;
        for (let ci = 0; ci < 4; ci++) {
          const d = Math.hypot(soakCornersScratch[ci][0] - ox, soakCornersScratch[ci][1] - oy);
          if (d < nearD) nearD = d;
          if (d > farD) farD = d;
        }
        const eSoak = BEZ_SOAK(clamp(soak.elapsed / soak.dur, 0, 1));
        const frontMin = nearD - 0.5 * 0.56 - 0.03;
        const frontMax = farD + 0.34 + 0.03 + 0.01;
        gl.uniform1f(uSoakA, 1);
        gl.uniform1f(uSoakE, eSoak);
        gl.uniform1f(uSoakEl, soak.elapsed);
        gl.uniform2f(uSoakO, ox, oy);
        gl.uniform1f(uSoakFr, frontMin + (frontMax - frontMin) * eSoak);
        gl.uniform1f(uScrH, item.h * box.zoom);
      } else {
        gl.uniform1f(uSoakA, 0);
      }

      gl.drawElements(gl.TRIANGLES, grid.count, gl.UNSIGNED_SHORT, 0);
    }

    // 3. Draw Dotted Rail + Front Marker + Masked Overlap Dots
    gl.useProgram(progRail);
    const {
      uRVP, uRCW, uRTg, uRSz, uRSh, uRId, uRRes, uROP, uRNP, uROS, uRNS,
      uRMix, uRDA, uRDO, uRDR, uRDE, uRTm, uRClip, uRRect,
    } = railU;

    gl.uniformMatrix4fv(uRVP, false, viewProjMat);
    gl.uniform2f(uRRes, W, H);
    gl.uniform3fv(uROP, oldPageRGB);
    gl.uniform3fv(uRNP, newPageRGB);
    gl.uniform1f(uRDA, drop.active ? 1 : 0);
    gl.uniform2f(uRDO, drop.originX, drop.originY);
    gl.uniform1f(uRDR, drop.baseRad);
    gl.uniform1f(uRDE, drop.e);
    gl.uniform1f(uRTm, nowSec);

    const dotRadius = 3.3 * U;
    const dotCenterY = 12.5 * U;

    // 3a. Rail dots
    gl.bindVertexArray(dotVao);
    gl.uniform3fv(uROS, oldDotRGB);
    gl.uniform3fv(uRNS, newDotRGB);
    gl.uniform1f(uRId, 1);
    gl.uniform1f(uRClip, 0);
    gl.uniform2f(uRSz, dotRadius, dotRadius);

    dotNearMarkerScratch.length = 0;
    for (let i = 0; i < railDots.length; i++) {
      const sDot = wrapSym(railDots[i] - ringCenterArc, circumference);
      const ang = sDot / R;
      const farF = smoothstep(Math.PI * 0.5, Math.PI * 0.85, Math.abs(ang));
      const delaySec = (Math.abs(ang) / Math.PI) * 0.5;
      const stepsBack = Math.min(254, Math.round(delaySec / avgStepDt));
      const delayedR = rippleHistory[(rippleHistHead - stepsBack) & 255];
      const shear = Math.tanh(delayedR) * 0.9 * 0.6 * (dotRadius * 2);

      const pt = placeArc(sDot, dotCenterY);
      gl.uniform3f(uRCW, pt.x, pt.y, pt.z);
      gl.uniform2f(uRTg, pt.tx, pt.tz);
      gl.uniform1f(uRSh, shear);
      gl.uniform1f(uRMix, veilVal * farF);
      gl.drawArrays(gl.TRIANGLE_FAN, 0, 12);

      if (Math.abs(sDot) < 16 * U) {
        dotNearMarkerScratch.push({ x: pt.x, y: pt.y, tx: pt.tx, tz: pt.tz, shear });
      }
    }

    // 3b. Fixed Front Hollow Square Marker at s = 0
    const mHalf = 8 * U;
    const mInnerHalf = 4.5 * U;
    const fc = placeArc(0, dotCenterY);
    const fcX = fc.x;
    const fcY = fc.y;
    const fcZ = fc.z;
    gl.bindVertexArray(markerVao);
    gl.uniform1f(uRId, 0);
    gl.uniform1f(uRSh, 0);
    gl.uniform1f(uRMix, 0);
    gl.uniform1f(uRClip, 0);

    // Outer marker in ink (+1.5 ahead of rail)
    gl.uniform3fv(uROS, oldInkRGB);
    gl.uniform3fv(uRNS, newInkRGB);
    gl.uniform3f(uRCW, fcX, fcY, fcZ + 1.5);
    gl.uniform2f(uRTg, 1, 0);
    gl.uniform2f(uRSz, mHalf, mHalf);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Inner hollow cutout in page color (+2.5 ahead of rail)
    gl.uniform3fv(uROS, oldPageRGB);
    gl.uniform3fv(uRNS, newPageRGB);
    gl.uniform3f(uRCW, fcX, fcY, fcZ + 2.5);
    gl.uniform2f(uRSz, mInnerHalf, mInnerHalf);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Redraw dots overlapping inside marker (+3.5 ahead) in page color clipped strictly to inner hollow
    const scrMarkCenter = projectWorldToScreen(fcX, fcY, fcZ + 2.5, [0, 0, 0]);
    const scrMarkEdge = projectWorldToScreen(fcX + mInnerHalf, fcY + mInnerHalf, fcZ + 2.5);
    if (scrMarkCenter && scrMarkEdge && dotNearMarkerScratch.length) {
      const mScreenHalfW = Math.abs(scrMarkEdge[0] - scrMarkCenter[0]);
      const mScreenHalfH = Math.abs(scrMarkEdge[1] - scrMarkCenter[1]);
      gl.bindVertexArray(dotVao);
      gl.uniform1f(uRId, 1);
      gl.uniform1f(uRClip, 1);
      gl.uniform4f(uRRect, scrMarkCenter[0], scrMarkCenter[1], mScreenHalfW, mScreenHalfH);
      gl.uniform2f(uRSz, dotRadius, dotRadius);
      for (let dmi = 0; dmi < dotNearMarkerScratch.length; dmi++) {
        const dm = dotNearMarkerScratch[dmi];
        gl.uniform3f(uRCW, dm.x, dm.y, fcZ + 3.5);
        gl.uniform2f(uRTg, dm.tx, dm.tz);
        gl.uniform1f(uRSh, dm.shear);
        gl.drawArrays(gl.TRIANGLE_FAN, 0, 12);
      }
    }

    // 4. Update Floating DOM Print Numbers (Section 10, dirty-checked)
    const frontRounded = ((Math.round(totalPos) % N) + N) % N;
    for (let i = 0; i < N; i++) {
      const sp = numSpans[i];
      if (!sp) continue;
      let nCache = numStyleCache[i];
      if (!nCache) {
        nCache = { opacity: '', transform: '', isFront: false };
        numStyleCache[i] = nCache;
      }
      const item = prints[i];
      const sCenter = wrapSym(railCenters[i] - ringCenterArc, circumference);
      const sLead = sCenter - item.w * 0.5 + 8 * U;
      const anchor = placeArc(sLead, 30 * U);
      const scr = projectWorldToScreen(anchor.x, anchor.y, anchor.z);
      if (!scr) {
        if (nCache.opacity !== '0') {
          nCache.opacity = '0';
          sp.style.opacity = '0';
        }
        continue;
      }
      const nx = scr[0];
      const ny = scr[1] - 8;

      if (nx < 0 || nx > W - 24 || ny < 0 || ny > H - 16) {
        if (nCache.opacity !== '0') {
          nCache.opacity = '0';
          sp.style.opacity = '0';
        }
        continue;
      }

      let hitsHud = false;
      for (let hi = 0; hi < hudExcludeRects.length; hi++) {
        const r = hudExcludeRects[hi];
        if (nx >= r.left && nx <= r.right && ny >= r.top && ny <= r.bottom) {
          hitsHud = true;
          break;
        }
      }
      if (hitsHud) {
        if (nCache.opacity !== '0') {
          nCache.opacity = '0';
          sp.style.opacity = '0';
        }
        continue;
      }

      // Compute occlusion against nearer front-facing prints
      let maxHidden = 0;
      const anchorDepth = Math.hypot(
        anchor.x - eyeScratch[0],
        anchor.y - eyeScratch[1],
        anchor.z - eyeScratch[2]
      );
      for (let j = 0; j < N; j++) {
        if (j === i) continue;
        const pj = lastScreenPolys[j];
        if (!pj || !pj.poly.length || pj.effRoll >= 0.99) continue;
        const depthDiff = anchorDepth - pj.depth;
        if (depthDiff <= 4) continue;
        const facing = clamp((pj.cos - 0.08) / 0.3, 0, 1);
        if (facing <= 0) continue;
        const sDist = pointPolySignedDist(nx, ny, pj.poly);
        const insideF = smoothstep(-6, 10, sDist);
        const occ = insideF * facing * clamp((depthDiff - 4) / 60, 0, 1);
        if (occ > maxHidden) maxHidden = occ;
      }

      numHidden[i] = approach(numHidden[i], maxHidden, 11, avgStepDt * 2);
      const ang = sCenter / R;
      const frontWeight = 0.28 + 0.72 * smoothstep(-0.2, 0.5, Math.cos(ang * (1 - flat)));
      const op = frontWeight * (1 - rollProgress[i]) * (1 - numHidden[i]);
      const opStr = op.toFixed(3);
      const trStr = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0)`;
      const isFront = i === frontRounded;
      if (nCache.isFront !== isFront) {
        nCache.isFront = isFront;
        sp.classList.toggle('is-front', isFront);
      }
      if (nCache.transform !== trStr) {
        nCache.transform = trStr;
        sp.style.transform = trStr;
      }
      if (nCache.opacity !== opStr) {
        nCache.opacity = opStr;
        sp.style.opacity = opStr;
      }
    }

    if (openState === 'opening' || openState === 'closing') {
      updateThumbsPosition(openIndex);
    }
  }

  function isAtRest() {
    if (dragInfo?.moved || drop.active || soak.active || glides.length > 0) return false;
    if (openState === 'opening' || openState === 'closing') return false;
    if (Math.abs(ringGoal - ringTarget) > 1e-4 || Math.abs(ringSpring.val - ringGoal) > 1e-4 || Math.abs(ringSpring.vel) > 1e-3) return false;
    if (Math.abs(pitchSpring.vel) > 1e-4 || Math.abs(liftSpring.vel) > 1e-3 || Math.abs(distSpring.vel) > 1e-3 || Math.abs(panSpring.vel) > 1e-3) return false;
    if (Math.abs(pitchSpring.val - pitchSpring.goal) > 1e-4 || Math.abs(liftSpring.val - liftSpring.goal) > 0.05 || Math.abs(distSpring.val - distSpring.goal) > 0.05) return false;
    if (Math.abs(rippleVal) > 1e-4 || Math.abs(rippleVel) > 1e-3) return false;
    for (let i = 0; i < prints.length; i++) {
      const ps = paperState[i];
      if (Math.abs(ps.sway) > 0.02 || Math.abs(ps.swayVel) > 0.05 || Math.abs(ps.flare) > 0.02 || Math.abs(ps.flareVel) > 0.05) return false;
    }
    return true;
  }

  // Re-run layout cleanly once fonts are ready
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (isDestroyed) return;
      computeLayout();
      if (openState === 'open' || openState === 'opening') updateThumbsPosition(openIndex);
      wake();
    });
  }

  // Initial synchronous frame (nothing moves on load, Section 22)
  renderFrame(REST_PRINT, 0);
  needsRender = false;

  function frame(now) {
    rafId = 0;
    if (isDestroyed || !isVisible || !isTabVisible) {
      lastNow = now;
      return;
    }
    const rawDt = (now - lastNow) * 0.001;
    lastNow = now;
    if (!needsRender && isAtRest()) return;

    const dt = clamp(rawDt, 1 / 240, 1 / 30);
    const h = dt * 0.5;
    const nowSec = now * 0.001;
    stepSimulation(h, nowSec);
    const totalPos = stepSimulation(h, nowSec + h);
    renderFrame(totalPos, nowSec);
    const active = !isAtRest();
    needsRender = active;
    if (active) {
      rafId = requestAnimationFrame(frame);
    }
  }

  wake = () => {
    if (isDestroyed) return;
    needsRender = true;
    if (!isVisible || !isTabVisible || rafId) return;
    lastNow = performance.now();
    rafId = requestAnimationFrame(frame);
  };

  return function disposeLegacyGallery() {
    isDestroyed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    clearTimeout(wheelSnapTimer);
    clearTimeout(thumbHoverTimer);
    if (io) {
      io.disconnect();
      io = null;
    }
    thumbListeners.forEach(({ btn, onEnter, onLeave, onClick }) => {
      btn.removeEventListener('pointerenter', onEnter);
      btn.removeEventListener('pointerleave', onLeave);
      btn.removeEventListener('click', onClick);
    });
    section.removeEventListener('wheel', onWheel);
    section.removeEventListener('keydown', onKeyDown);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', finishDrag);
    window.removeEventListener('pointercancel', finishDrag);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(STORE_EVENT, onStore);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (backBtn) backBtn.removeEventListener('click', closeProject);
    if (frontBtn) frontBtn.removeEventListener('click', onFrontClick);
    if (themeBtn) themeBtn.removeEventListener('click', onThemeClick);
    if (openVideoEl) {
      openVideoEl.pause();
      if (openVideoEl.hasAttribute('src')) {
        openVideoEl.removeAttribute('src');
        openVideoEl.load();
      }
    }
    revokeAdminUrls();
    prints.forEach((p) => { if (p.texture) gl.deleteTexture(p.texture); });
    defaultItems.forEach((p) => { if (p.texture && !prints.includes(p)) gl.deleteTexture(p.texture); });
    gl.deleteBuffer(quadBuf);
    gl.deleteBuffer(dotBuf);
    gl.deleteBuffer(markerBuf);
    gl.deleteBuffer(printVbo);
    gl.deleteBuffer(printIbo);
    gl.deleteVertexArray(quadVao);
    gl.deleteVertexArray(dotVao);
    gl.deleteVertexArray(markerVao);
    gl.deleteVertexArray(printVao);
    gl.deleteProgram(progBg);
    gl.deleteProgram(progRail);
    gl.deleteProgram(progPrint);
    delete canvas.dataset.mounted;
  };
}
