import { memo, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { isLowEndDevice } from '../../utils/device';

const VERTEX_SHADER = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

// Lightweight analytic optical shader (zero recursive FBM octaves -> 60+ fps on laptop GPUs)
const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform vec2 u_res;
  uniform float u_time;
  uniform float u_domain;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 uv = v_uv;
    float aspect = u_res.x / max(1.0, u_res.y);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    vec3 obsidian = vec3(0.027, 0.023, 0.024);
    vec3 copper = vec3(0.910, 0.376, 0.180);
    vec3 amber = vec3(1.000, 0.604, 0.271);
    vec3 bone = vec3(1.000, 0.945, 0.878);

    float domShift = u_domain * 0.48;
    float t = u_time * 0.28;

    // Diagonal studio volumetric shaft
    float rayProj = p.x * 0.78 + p.y * 0.54 - 0.14;
    float shaft = exp(-rayProj * rayProj * 8.5) * smoothstep(-0.62, 0.58, p.y);
    float shaftB = exp(-pow(rayProj + 0.52, 2.0) * 18.0) * 0.42 * smoothstep(-0.5, 0.6, p.y);

    // Analytic silky long-exposure light ribbon along lower horizon
    float wave = sin(p.x * 2.1 - t + domShift) * 0.055 + sin(p.x * 4.3 + t * 0.7) * 0.022;
    float dRibbon = p.y + 0.15 + wave;
    float ribbonBand = exp(-dRibbon * dRibbon * 38.0);
    float ribbonCore = exp(-dRibbon * dRibbon * 210.0);
    float ribbonMask = smoothstep(-1.15, 0.15, p.x + 0.4) * smoothstep(1.22, -0.32, p.x);

    // Central warm corona behind lockup
    float distCenter = length(p * vec2(0.75, 1.15) - vec2(0.0, 0.06));
    float corona = exp(-distCenter * distCenter * 2.9);

    vec3 col = obsidian;
    col += mix(copper, amber, 0.45) * (shaft * 0.16 + shaftB * 0.08);
    col += mix(copper, amber, 0.65) * corona * 0.16;
    col += mix(copper, amber, 0.55) * ribbonBand * ribbonMask * 0.42;
    col += mix(amber, bone, 0.72) * ribbonCore * ribbonMask * 0.30;

    float vig = 1.0 - smoothstep(0.45, 1.38, length(p * vec2(0.68, 0.92)));
    col *= (0.76 + 0.24 * vig);
    col += (hash12(gl_FragCoord.xy + t * 13.0) - 0.5) * 0.014;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

/**
 * High-FPS optical obsidian backdrop + GSAP quickTo GPU compositor cursor tracking.
 * Zero root CSS custom property updates per frame; isolates transforms onto compositor refs.
 */
function FuturisticWorldCanvas({ activeDomain = 0 }) {
  const canvasRef = useRef(null);
  const cursorGlowRef = useRef(null);
  const targetDomainRef = useRef(activeDomain);

  useEffect(() => {
    targetDomainRef.current = activeDomain;
  }, [activeDomain]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const cursorGlow = cursorGlowRef.current;
    const mainSite = document.getElementById('mainSite');
    if (!canvas || !mainSite) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lowEnd = isLowEndDevice();
    const isDesktop = window.innerWidth > 900;

    // Fast compositor pointer tracking via GSAP quickTo (no style recalc cascade)
    const wordmarkEl = document.getElementById('tvWordmarkWrap');
    const frontRefractEl = mainSite.querySelector('.tv-front-refract');
    const orbitalRigEl = mainSite.querySelector('.tv-orbital-rig');

    let qGlowX = null;
    let qGlowY = null;
    let qGlowOpacity = null;
    let qWordmarkRY = null;
    let qWordmarkRX = null;
    let qRigX = null;
    let qRigY = null;
    let qRefractX = null;
    let qRefractY = null;

    if (!reducedMotion && isDesktop) {
      if (cursorGlow) {
        qGlowX = gsap.quickTo(cursorGlow, 'x', { duration: 0.14, ease: 'power3.out' });
        qGlowY = gsap.quickTo(cursorGlow, 'y', { duration: 0.14, ease: 'power3.out' });
        qGlowOpacity = gsap.quickTo(cursorGlow, 'opacity', { duration: 0.22, ease: 'power2.out' });
      }
      if (wordmarkEl) {
        gsap.set(wordmarkEl, { transformPerspective: 1200, z: 28 });
        qWordmarkRY = gsap.quickTo(wordmarkEl, 'rotationY', { duration: 0.26, ease: 'power2.out' });
        qWordmarkRX = gsap.quickTo(wordmarkEl, 'rotationX', { duration: 0.26, ease: 'power2.out' });
      }
      if (orbitalRigEl) {
        qRigX = gsap.quickTo(orbitalRigEl, 'x', { duration: 0.28, ease: 'power2.out' });
        qRigY = gsap.quickTo(orbitalRigEl, 'y', { duration: 0.28, ease: 'power2.out' });
      }
      if (frontRefractEl) {
        qRefractX = gsap.quickTo(frontRefractEl, 'x', { duration: 0.24, ease: 'power2.out' });
        qRefractY = gsap.quickTo(frontRefractEl, 'y', { duration: 0.24, ease: 'power2.out' });
      }
    }

    function onPointerMove(e) {
      const rect = mainSite.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      const nx = (lx / Math.max(1, rect.width) - 0.5) * 2;
      const ny = (ly / Math.max(1, rect.height) - 0.5) * 2;

      if (qGlowX && qGlowY && qGlowOpacity) {
        qGlowX(lx);
        qGlowY(ly);
        qGlowOpacity(1);
      }
      if (qWordmarkRY && qWordmarkRX) {
        qWordmarkRY(nx * 6.2);
        qWordmarkRX(ny * -5.2);
      }
      if (qRigX && qRigY) {
        qRigX(nx * -10);
        qRigY(ny * -7);
      }
      if (qRefractX && qRefractY) {
        qRefractX(nx * 16);
        qRefractY(ny * 9);
      }
    }

    function onPointerLeave() {
      if (qGlowOpacity) qGlowOpacity(0);
      if (qWordmarkRY && qWordmarkRX) {
        qWordmarkRY(0);
        qWordmarkRX(0);
      }
      if (qRigX && qRigY) {
        qRigX(0);
        qRigY(0);
      }
      if (qRefractX && qRefractY) {
        qRefractX(0);
        qRefractY(0);
      }
    }

    if (!reducedMotion && isDesktop) {
      mainSite.addEventListener('pointermove', onPointerMove, { passive: true });
      mainSite.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    const disableLiveShader = reducedMotion || lowEnd || !isDesktop;
    if (disableLiveShader) {
      return () => {
        mainSite.removeEventListener('pointermove', onPointerMove);
        mainSite.removeEventListener('pointerleave', onPointerLeave);
      };
    }

    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) {
      return () => {
        mainSite.removeEventListener('pointermove', onPointerMove);
        mainSite.removeEventListener('pointerleave', onPointerLeave);
      };
    }

    function compile(type, src) {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      return () => {
        mainSite.removeEventListener('pointermove', onPointerMove);
        mainSite.removeEventListener('pointerleave', onPointerLeave);
      };
    }

    const prog = gl.createProgram();
    if (!prog) {
      return () => {
        mainSite.removeEventListener('pointermove', onPointerMove);
        mainSite.removeEventListener('pointerleave', onPointerLeave);
      };
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      return () => {
        mainSite.removeEventListener('pointermove', onPointerMove);
        mainSite.removeEventListener('pointerleave', onPointerLeave);
      };
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(prog, 'a_pos');
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uDomain = gl.getUniformLocation(prog, 'u_domain');

    let rafId = 0;
    let isInView = true;
    let isHeroVisible = mainSite.classList.contains('is-revealed');
    let smoothDomain = targetDomainRef.current;
    let w = 1;
    let h = 1;

    function resize() {
      const rect = mainSite.getBoundingClientRect();
      // 0.45x logical resolution: ~80% fewer GPU fragment invocations while making glow creamier
      w = Math.max(320, Math.round((rect.width || window.innerWidth) * 0.45));
      h = Math.max(200, Math.round((rect.height || window.innerHeight) * 0.45));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }

    function tick(nowMs) {
      if (!isInView || !isHeroVisible) {
        rafId = 0;
        return;
      }

      smoothDomain += (targetDomainRef.current - smoothDomain) * 0.08;

      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uTime, nowMs * 0.001);
      gl.uniform1f(uDomain, smoothDomain);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (!rafId && isInView && isHeroVisible) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function syncVisibility() {
      isHeroVisible =
        mainSite.classList.contains('is-revealed') &&
        mainSite.style.visibility !== 'hidden' &&
        mainSite.style.opacity !== '0';
      if (isInView && isHeroVisible) {
        startLoop();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isInView = entries.some((e) => e.isIntersecting);
        syncVisibility();
      },
      { threshold: 0.05 }
    );
    observer.observe(mainSite);

    const stateObs = new MutationObserver(syncVisibility);
    stateObs.observe(mainSite, { attributes: true, attributeFilter: ['class', 'style'] });

    resize();
    syncVisibility();
    window.addEventListener('resize', resize, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      stateObs.disconnect();
      window.removeEventListener('resize', resize);
      mainSite.removeEventListener('pointermove', onPointerMove);
      mainSite.removeEventListener('pointerleave', onPointerLeave);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <div className="tv-world-backdrop" aria-hidden="true">
      <canvas ref={canvasRef} className="tv-world-webgl" />
      <div className="tv-corridor-scrim" />
      <div ref={cursorGlowRef} className="tv-cursor-glow" />
      <div className="tv-grand-aura" />
    </div>
  );
}

export default memo(FuturisticWorldCanvas);
