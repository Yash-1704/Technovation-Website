import '../styles/legacy.css';
import * as THREE from 'three';
import { LEGACY_MILESTONES } from '../constants/legacy';
import { isLowEndDevice, clamp } from '../utils/device';
import { renderLegacyPosterToCanvas } from '../utils/legacyPoster';

export function initLegacyGallery() {
  const section = document.getElementById('legacySection');
  const wrap = document.getElementById('legacyCanvasWrap');
  const hoverPill = document.getElementById('legacyHoverPill');
  const hoverDot = document.getElementById('legacyHoverDot');
  const hoverLabel = document.getElementById('legacyHoverLabel');
  const counterEl = document.getElementById('legacyActiveCounter');
  const titleEl = document.getElementById('legacyActiveTitle');
  const dotEl = document.getElementById('legacyActiveDot');
  const prevBtn = document.getElementById('legacyPrevBtn');
  const nextBtn = document.getElementById('legacyNextBtn');

  if (!section || !wrap || wrap.dataset.mounted === 'true') return;
  wrap.dataset.mounted = 'true';

  const isLowEnd = isLowEndDevice();
  const N = LEGACY_MILESTONES.length;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isLowEnd,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowEnd ? 1.25 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  wrap.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#e7dfd1', 6.5, 17);

  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 40);
  camera.position.set(0, 0, 7.2);

  // Soft radiant white vanishing core over light parchment stage
  const flareCanvas = document.createElement('canvas');
  flareCanvas.width = 256;
  flareCanvas.height = 256;
  const fctx = flareCanvas.getContext('2d');
  const fg = fctx.createRadialGradient(128, 128, 2, 128, 128, 128);
  fg.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
  fg.addColorStop(0.28, 'rgba(255, 252, 244, 0.72)');
  fg.addColorStop(0.6, 'rgba(255, 248, 232, 0.24)');
  fg.addColorStop(1, 'rgba(231, 223, 209, 0)');
  fctx.fillStyle = fg;
  fctx.fillRect(0, 0, 256, 256);
  const flareTex = new THREE.CanvasTexture(flareCanvas);
  const coreSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: flareTex, transparent: true, depthWrite: false, fog: false })
  );
  coreSprite.position.set(0.25, -0.1, -5.2);
  coreSprite.scale.set(6.2, 6.2, 1);
  scene.add(coreSprite);

  // Curved milestone card geometry + soft shadow backing card
  const CW = 2.14;
  const CH = 1.47;
  const cardGeo = new THREE.PlaneGeometry(CW, CH, isLowEnd ? 10 : 20, 1);
  const posAttr = cardGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    posAttr.setZ(i, -(x * x) * 0.085);
  }
  cardGeo.computeVertexNormals();

  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d');
  shCtx.fillStyle = 'rgba(27, 24, 21, 0.22)';
  shCtx.filter = 'blur(12px)';
  shCtx.fillRect(16, 16, 96, 96);
  shCtx.filter = 'none';
  const cardShadowTex = new THREE.CanvasTexture(shCanvas);
  const cardShadowGeo = new THREE.PlaneGeometry(CW * 1.12, CH * 1.14, isLowEnd ? 8 : 16, 1);
  const spAttr = cardShadowGeo.attributes.position;
  for (let i = 0; i < spAttr.count; i++) {
    const x = spAttr.getX(i);
    spAttr.setZ(i, -(x * x) * 0.085);
  }
  cardShadowGeo.computeVertexNormals();

  const cardTexW = isLowEnd ? 384 : 640;
  const cardTexH = isLowEnd ? 264 : 440;

  const cards = LEGACY_MILESTONES.map((m, idx) => {
    const group = new THREE.Group();
    const shMat = new THREE.MeshBasicMaterial({ map: cardShadowTex, transparent: true, depthWrite: false, fog: true, opacity: 1 });
    const shMesh = new THREE.Mesh(cardShadowGeo, shMat);
    shMesh.position.set(0.05, -0.07, -0.04);
    group.add(shMesh);

    const c = document.createElement('canvas');
    c.width = cardTexW;
    c.height = cardTexH;
    renderLegacyPosterToCanvas(c, m);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.08, opacity: 1 });
    const mesh = new THREE.Mesh(cardGeo, mat);
    mesh.userData = { index: idx };
    group.add(mesh);
    scene.add(group);
    return { group, mesh, mat, shMat, tex, canvas: c, milestone: m };
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      cards.forEach((c) => {
        renderLegacyPosterToCanvas(c.canvas, c.milestone);
        c.tex.needsUpdate = true;
      });
      needsRender = true;
    });
  }

  let targetPos = 0;
  let scrollPos = 0;
  let needsRender = true;
  let activeShown = -1;
  let hoveredIdx = null;
  let isVisible = true;

  function updateHud(idx) {
    if (idx === activeShown) return;
    activeShown = idx;
    const m = LEGACY_MILESTONES[idx];
    if (counterEl) counterEl.textContent = `${m.num} / ${String(N).padStart(2, '0')}`;
    if (titleEl) {
      titleEl.textContent = m.title;
      titleEl.dataset.activeIndex = String(idx);
    }
    if (dotEl) dotEl.style.setProperty('--leg-dot-col', m.color);
    window.dispatchEvent(new CustomEvent('legacy:active', { detail: { index: idx } }));
  }

  function layoutSpiral() {
    const w = wrap.clientWidth || window.innerWidth;
    const h = wrap.clientHeight || window.innerHeight;
    const portrait = h > w;

    // Pick closest foreground card along periodic 360-deg orbit
    let bestIdx = 0;
    let bestDepth = -Infinity;

    cards.forEach((item, i) => {
      // Closed 2*PI circular phase: 0 = hero foreground upper-left, evenly spaced every 45 deg
      const phase = ((i - scrollPos) / N) * Math.PI * 2;
      const theta = 2.34 - phase;
      const depthCos = Math.cos(phase); // +1 at front, -1 at far opposite side
      if (depthCos > bestDepth) {
        bestDepth = depthCos;
        bestIdx = i;
      }

      const orbitFocus = 0.5 + 0.5 * depthCos; // 0..1 smooth frontness
      const rx = (portrait ? 1.18 : 2.38) * (0.76 + 0.24 * orbitFocus);
      const ry = (portrait ? 1.30 : 1.50) * (0.76 + 0.24 * orbitFocus);
      const x = Math.cos(theta) * rx + (portrait ? 0 : 0.14);
      const y = Math.sin(theta) * ry + (portrait ? 0.08 : 0.04);
      const z = -0.85 + depthCos * 2.2;

      const scale = 0.52 + 0.48 * orbitFocus;
      const alpha = 0.38 + 0.62 * orbitFocus;

      item.group.position.set(x, y, z);
      item.group.scale.setScalar(scale);
      item.group.rotation.set(
        -y * 0.06,
        -x * 0.12,
        -0.05 + Math.cos(theta) * 0.04
      );
      item.mat.opacity = alpha;
      item.shMat.opacity = alpha;
      item.group.visible = true;
    });

    updateHud(bestIdx);
  }

  function stepEra(delta) {
    targetPos += delta;
    needsRender = true;
  }

  if (prevBtn) prevBtn.addEventListener('click', () => stepEra(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => stepEra(1));

  // Allow Index / Modal navigation to spin spiral smoothly to chosen milestone
  const onJump = (e) => {
    const idx = e.detail?.index;
    if (typeof idx !== 'number') return;
    const curMod = ((targetPos % N) + N) % N;
    let delta = idx - curMod;
    if (delta > N / 2) delta -= N;
    if (delta < -N / 2) delta += N;
    targetPos += delta;
    needsRender = true;
  };
  window.addEventListener('legacy:focus', onJump);

  const raycaster = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  const hitMeshes = cards.map((c) => c.mesh);
  let dragStart = null;
  let dragMoved = false;
  let dragStartTarget = 0;

  function pickCard(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    ptr.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ptr.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ptr, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    if (!hits.length) return null;
    // Closest front hit with visible opacity
    return hits.find((h) => h.object.material.opacity > 0.25)?.object || null;
  }

  wrap.addEventListener('pointerdown', (e) => {
    dragStart = { x: e.clientX, y: e.clientY };
    dragMoved = false;
    dragStartTarget = targetPos;
    wrap.classList.add('is-dragging');
  });

  window.addEventListener('pointermove', (e) => {
    if (dragStart) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (!dragMoved && Math.hypot(dx, dy) > 6) dragMoved = true;
      if (dragMoved) {
        const delta = Math.abs(dx) > Math.abs(dy) ? -dx : -dy;
        targetPos = dragStartTarget + delta * 0.008;
        needsRender = true;
      }
      return;
    }

    if (e.pointerType === 'touch' || !isVisible) return;
    const modalOpen = Boolean(document.getElementById('legacyDetailModal'));
    if (modalOpen) {
      if (hoverPill) hoverPill.classList.remove('is-visible');
      return;
    }

    const hit = pickCard(e.clientX, e.clientY);
    if (hit) {
      const idx = hit.userData.index;
      const m = LEGACY_MILESTONES[idx];
      hoveredIdx = idx;
      if (hoverPill && hoverDot && hoverLabel) {
        const rect = wrap.getBoundingClientRect();
        hoverPill.style.left = `${e.clientX - rect.left}px`;
        hoverPill.style.top = `${e.clientY - rect.top}px`;
        hoverDot.style.background = m.color;
        hoverLabel.textContent = m.title;
        hoverPill.classList.add('is-visible');
      }
      wrap.classList.add('is-hover');
    } else {
      hoveredIdx = null;
      if (hoverPill) hoverPill.classList.remove('is-visible');
      wrap.classList.remove('is-hover');
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!dragStart) return;
    const moved = dragMoved;
    dragStart = null;
    wrap.classList.remove('is-dragging');
    if (moved) return;

    const hit = pickCard(e.clientX, e.clientY);
    if (hit) {
      window.dispatchEvent(new CustomEvent('legacy:open', { detail: { index: hit.userData.index } }));
    }
  });

  if (hoverPill) {
    hoverPill.addEventListener('click', () => {
      if (hoveredIdx !== null) {
        window.dispatchEvent(new CustomEvent('legacy:open', { detail: { index: hoveredIdx } }));
      }
    });
  }

  window.addEventListener('keydown', (e) => {
    if (!isVisible) return;
    if (document.getElementById('legacyDetailModal') || document.querySelector('.leg-index-overlay.is-open')) return;
    if (e.key === 'ArrowRight') stepEra(1);
    else if (e.key === 'ArrowLeft') stepEra(-1);
  });

  function resize() {
    const w = wrap.clientWidth || window.innerWidth;
    const h = wrap.clientHeight || window.innerHeight;
    camera.fov = w >= h ? 46 : 62;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    needsRender = true;
  }
  window.addEventListener('resize', resize);
  resize();

  if ('IntersectionObserver' in window) {
    const visObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        isVisible = entry.isIntersecting;
        if (isVisible) needsRender = true;
      });
    }, { rootMargin: '120px 0px' });
    visObs.observe(section);
  }

  let lastT = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    if (!isVisible) {
      lastT = now;
      return;
    }
    const dt = Math.min(0.1, (now - lastT) / 1000);
    lastT = now;

    const diff = targetPos - scrollPos;
    if (Math.abs(diff) > 0.0005) {
      scrollPos += diff * (1 - Math.exp(-dt / 0.16));
      needsRender = true;
    } else if (diff !== 0) {
      scrollPos = targetPos;
      needsRender = true;
    }

    if (!needsRender) return;
    needsRender = false;
    layoutSpiral();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
}
