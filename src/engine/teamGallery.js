import '../styles/team.css';
import * as THREE from 'three';
import '@fontsource/dm-mono/latin-400.css';
import '@fontsource/dm-mono/latin-500.css';
import '@fontsource/newsreader/latin-400.css';
import '@fontsource/newsreader/latin-500.css';
import '@fontsource/newsreader/latin-400-italic.css';
import '@fontsource/oswald/latin-500.css';
import '@fontsource/oswald/latin-600.css';
import { isLowEndDevice } from '../utils/device';

export function initTeamGallery() {
const section = document.getElementById('teamSection');
    const wrap = document.getElementById('teamCanvasWrap');
    const gui = document.getElementById('teamGui');
    const hintEl = document.getElementById('teamHint');
    const pillEl = document.getElementById('teamPill');
    const prevBtn = document.getElementById('teamPrevBtn');
    const nextBtn = document.getElementById('teamNextBtn');
    const galleryBtn = document.getElementById('teamGalleryBtn');
    const listBtn = document.getElementById('teamListBtn');
    const enterListBtn = document.getElementById('teamEnterList');
    const listEl = document.getElementById('teamList');
    const gridEl = document.getElementById('teamGrid');
    const filtersEl = document.getElementById('teamFilters');
    const backToHallBtn = document.getElementById('teamBackToHall');
    const pageEl = document.getElementById('teamPage');
    const pageBackBtn = document.getElementById('teamPageBack');
    const pageImg = document.getElementById('teamPageImg');
    const pageName = document.getElementById('teamPageName');
    const pageRole = document.getElementById('teamPageRole');
    const pageBio = document.getElementById('teamPageBio');
    const pageMeta = document.getElementById('teamPageMeta');

    // Technovation 2026 Roster (replace photo URLs with uploaded Instagram 2026 portraits)
    const TEAM_MEMBERS = [
      { name: 'Ms. Babli Kumari', role: 'Faculty Coordinator', group: 'Advisory', year: '2026', bio: 'Guiding Technovation — The Networking Club at ABES Engineering College across technical workshops, research initiatives, and annual editions.' },
      { name: 'Vedansh Srivastava', role: 'General Secretary', group: 'Core Team', year: '2026', bio: 'Leading club strategy, cross-team coordination, and flagship engineering showcases for Technovation 2026.' },
      { name: 'Mudit Kumar Singh', role: 'Joint Secretary', group: 'Core Team', year: '2026', bio: 'Coordinating operations, speaker sessions, and member initiatives across all Technovation 2026 tracks.' },
      { name: 'Ayushmaan Singh', role: 'Treasurer', group: 'Core Team', year: '2026', bio: 'Managing club budgets, sponsorships, and event logistics for Technovation 2026.' },
      { name: 'Govind Mishra', role: 'Student Coordinator', group: 'Advisory', year: '2026', bio: 'Mentoring student leads and overseeing club continuity and campus community partnerships.' },
      { name: 'Keshav Upadhyay', role: 'Student Coordinator', group: 'Advisory', year: '2026', bio: 'Advising core teams on technical tracks, hackathons, and networking labs.' },
      { name: 'Archana Singh', role: 'Technical Lead', group: 'Teams', year: '2026', bio: 'Architecting hands-on networking, systems, and web engineering sessions for club builders.' },
      { name: 'Bhumi Goel', role: 'Graphics Lead', group: 'Teams', year: '2026', bio: 'Shaping the visual identity, posters, and editorial direction across Technovation 2026.' },
      { name: 'Vaibhav Kumar Singh', role: 'Graphics Lead', group: 'Teams', year: '2026', bio: 'Crafting 3D visuals, motion assets, and event branding for the 2026 edition.' },
      { name: 'Kirti Jain', role: 'Events Lead', group: 'Teams', year: '2026', bio: 'Designing and running flagship workshops, competitions, and community meetups.' },
      { name: 'Harshit Soni', role: 'Content Lead', group: 'Teams', year: '2026', bio: 'Writing technical narratives, editorial announcements, and documentation for the archive.' },
      { name: 'Harshit Gupta', role: 'Production Lead', group: 'Teams', year: '2026', bio: 'Directing media coverage, stage production, and digital storytelling for Technovation.' }
    ];

    const isLowEnd = isLowEndDevice();

    function makePortraitDataUrl(member, idx) {
      const w = isLowEnd ? 378 : 567;
      const h = isLowEnd ? 508 : 763;
      const sc = w / 567;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.scale(sc, sc);

      // Warm archival cotton-bond card background
      ctx.fillStyle = '#fbf7ee';
      ctx.fillRect(0, 0, 567, 763);

      // Subtle paper vignette
      const g = ctx.createRadialGradient(283, 320, 80, 283, 380, 480);
      g.addColorStop(0, 'rgba(255,255,255,0.45)');
      g.addColorStop(1, 'rgba(195,178,150,0.34)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 567, 763);

      // Crisp mat border
      ctx.strokeStyle = 'rgba(27, 24, 21, 0.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(28, 28, 511, 707);

      // Top index & group label
      const num = String(idx + 1).padStart(2, '0');
      ctx.fillStyle = 'rgba(27, 24, 21, 0.45)';
      ctx.font = '500 17px "DM Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(num, 54, 70);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#df5a12';
      ctx.fillText(member.group.toUpperCase(), 513, 70);

      // Portrait frame area with beveled archival mat
      ctx.fillStyle = '#ece3d2';
      ctx.fillRect(54, 98, 459, 396);
      // Inner mat bevel shadow (top & left) and highlight (bottom & right)
      ctx.strokeStyle = 'rgba(27, 24, 21, 0.28)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(54, 494); ctx.lineTo(54, 98); ctx.lineTo(513, 98);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 252, 246, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(513, 98); ctx.lineTo(513, 494); ctx.lineTo(54, 494);
      ctx.stroke();

      const initials = member.name
        .replace(/^(Ms\.|Mr\.|Dr\.)\s+/i, '')
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase();

      ctx.fillStyle = 'rgba(27, 24, 21, 0.85)';
      ctx.font = 'italic 400 136px "Instrument Serif", Newsreader, Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(initials, 283, 296);

      // Member name & role in editorial typography
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#1b1815';
      ctx.font = '500 34px Newsreader, Georgia, serif';
      ctx.fillText(member.name, 283, 566);

      ctx.fillStyle = '#5a5045';
      ctx.font = 'italic 400 24px Newsreader, Georgia, serif';
      ctx.fillText(member.role, 283, 608);

      ctx.fillStyle = 'rgba(27, 24, 21, 0.48)';
      ctx.font = '400 16px "DM Mono", monospace';
      ctx.fillText(member.year, 283, 676);

      return c.toDataURL('image/png');
    }

    TEAM_MEMBERS.forEach((m, i) => {
      if (!m.photo) m.photo = makePortraitDataUrl(m, i);
    });

    // Build List Grid
    let activeFilter = 'ALL';
    function renderGrid() {
      gridEl.innerHTML = '';
      TEAM_MEMBERS.forEach((m, idx) => {
        if (activeFilter !== 'ALL' && m.group !== activeFilter) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'team-card';
        btn.innerHTML = `
          <div class="team-card-frame"><img src="${m.photo}" alt="${m.name}" /></div>
          <p class="team-card-name">${m.name}</p>
          <p class="team-card-role">${m.role}</p>
          <div class="team-card-meta">${m.group} · ${m.year}</div>
        `;
        btn.addEventListener('click', () => openMemberPage(idx));
        gridEl.appendChild(btn);
      });
    }
    renderGrid();

    filtersEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.team-chip[data-group]');
      if (!btn) return;
      activeFilter = btn.dataset.group;
      filtersEl.querySelectorAll('.team-chip[data-group]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      renderGrid();
    });

    function openList() {
      listEl.classList.add('is-open');
      listEl.setAttribute('aria-hidden', 'false');
      listEl.inert = false;
      gui.classList.add('is-hidden');
      galleryBtn.setAttribute('aria-pressed', 'false');
      listBtn.setAttribute('aria-pressed', 'true');
    }

    function closeList() {
      listEl.classList.remove('is-open');
      listEl.setAttribute('aria-hidden', 'true');
      listEl.inert = true;
      if (!pageEl.classList.contains('is-open')) gui.classList.remove('is-hidden');
      galleryBtn.setAttribute('aria-pressed', 'true');
      listBtn.setAttribute('aria-pressed', 'false');
    }

    function openMemberPage(idx) {
      const m = TEAM_MEMBERS[idx % TEAM_MEMBERS.length];
      pageImg.src = m.photo;
      pageImg.alt = m.name;
      pageName.textContent = m.name;
      pageRole.textContent = m.role;
      pageBio.textContent = m.bio;
      pageMeta.textContent = `${m.group} · Technovation ${m.year}`;
      pageEl.classList.add('is-open');
      pageEl.setAttribute('aria-hidden', 'false');
      pageEl.inert = false;
      gui.classList.add('is-hidden');
    }

    function closeMemberPage() {
      pageEl.classList.remove('is-open');
      pageEl.setAttribute('aria-hidden', 'true');
      pageEl.inert = true;
      if (!listEl.classList.contains('is-open')) gui.classList.remove('is-hidden');
    }

    listBtn.addEventListener('click', openList);
    enterListBtn.addEventListener('click', openList);
    galleryBtn.addEventListener('click', () => { closeMemberPage(); closeList(); });
    backToHallBtn.addEventListener('click', closeList);
    pageBackBtn.addEventListener('click', closeMemberPage);

    // Three.js 3D Curved Gallery Hall
    const smallMQ = window.matchMedia('(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)');
    const reducedMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

    const renderer = new THREE.WebGLRenderer({
      antialias: !isLowEnd,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowEnd ? 1.25 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    wrap.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dad0c0');
    scene.fog = new THREE.Fog('#dad0c0', 13, 48);

    const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 100);
    const R = 18;
    const RIN = 12.2;
    const H = 6.2;

    function makeWallTex(topCol, midCol, botCol, repeatX) {
      const w = isLowEnd ? 256 : 512, h = isLowEnd ? 256 : 512;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      if (isLowEnd) ctx.scale(0.5, 0.5);
      const lw = 512, lh = 512;
      const wainscotY = Math.round(lh * (1 - 0.98 / H));

      // Upper coloured Venetian limewash plaster wall
      const g = ctx.createLinearGradient(0, 0, 0, wainscotY);
      g.addColorStop(0, topCol);
      g.addColorStop(0.32, midCol);
      g.addColorStop(0.85, botCol);
      g.addColorStop(1, topCol);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, lw, wainscotY);

      // Multi-layered limewash mineral clouds & brush texture
      const cloudCount = isLowEnd ? 240 : 680;
      for (let i = 0; i < cloudCount; i++) {
        const px = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * lw;
        const py = ((Math.sin(i * 78.233) * 19341.123) % 1 + 1) % 1 * wainscotY;
        const rx = 18 + (i % 38);
        const ry = 10 + (i % 20);
        ctx.fillStyle = i % 3 === 0
          ? 'rgba(255, 246, 228, 0.032)'
          : (i % 3 === 1 ? 'rgba(18, 14, 10, 0.036)' : 'rgba(255, 238, 210, 0.018)');
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, (i % 7) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fine stucco plaster grain
      const stuccoCount = isLowEnd ? 450 : 1400;
      for (let i = 0; i < stuccoCount; i++) {
        const gx = ((Math.sin(i * 91.7) * 15731.7) % 1 + 1) % 1 * lw;
        const gy = ((Math.sin(i * 37.3) * 28411.3) % 1 + 1) % 1 * wainscotY;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 250, 240, 0.045)' : 'rgba(15, 12, 8, 0.05)';
        ctx.fillRect(gx, gy, 2, 2);
      }

      // Crown cornice molding + brushed brass picture rail
      ctx.fillStyle = '#efe7d8';
      ctx.fillRect(0, 0, lw, 14);
      ctx.fillStyle = 'rgba(25, 20, 14, 0.28)';
      ctx.fillRect(0, 14, lw, 5);
      ctx.fillStyle = '#c8a366';
      ctx.fillRect(0, 23, lw, 3);
      ctx.fillStyle = 'rgba(20, 14, 8, 0.22)';
      ctx.fillRect(0, 26, lw, 3);

      // Limestone dado rail & shadow lip
      ctx.fillStyle = '#f2ebdd';
      ctx.fillRect(0, wainscotY - 10, lw, 11);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(0, wainscotY - 10, lw, 2);
      ctx.fillStyle = 'rgba(25, 20, 14, 0.28)';
      ctx.fillRect(0, wainscotY + 1, lw, 6);

      // Lower warm limestone wainscoting
      const wg = ctx.createLinearGradient(0, wainscotY + 1, 0, lh - 18);
      wg.addColorStop(0, '#e5dccb');
      wg.addColorStop(1, '#cfc2ad');
      ctx.fillStyle = wg;
      ctx.fillRect(0, wainscotY + 4, lw, lh - wainscotY - 22);

      // Framed recessed wainscot paneling (2 panels per tile)
      const panelTop = wainscotY + 14;
      const panelH = lh - wainscotY - 40;
      [20, lw / 2 + 20].forEach((px) => {
        const pw = lw / 2 - 40;
        ctx.strokeStyle = 'rgba(32, 24, 16, 0.18)';
        ctx.lineWidth = 3;
        ctx.strokeRect(px, panelTop, pw, panelH);
        ctx.strokeStyle = 'rgba(255, 252, 245, 0.42)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 3, panelTop + 3, pw - 6, panelH - 6);
      });

      // Warm bronze-walnut baseboard + floor contact AO
      ctx.fillStyle = '#534334';
      ctx.fillRect(0, lh - 18, lw, 16);
      ctx.fillStyle = 'rgba(255, 240, 220, 0.16)';
      ctx.fillRect(0, lh - 18, lw, 2);
      ctx.fillStyle = 'rgba(14, 10, 6, 0.42)';
      ctx.fillRect(0, lh - 4, lw, 4);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, 1);
      return tex;
    }

    // Outer wall: Deep Archival Olive-Sage; Inner pillar: Warm Terracotta Clay
    const outerWallSegs = isLowEnd ? 72 : 160;
    const innerPillarSegs = isLowEnd ? 56 : 120;
    const outerWall = new THREE.Mesh(
      new THREE.CylinderGeometry(R, R, H, outerWallSegs, 1, true),
      new THREE.MeshBasicMaterial({
        map: makeWallTex('#3f4f44', '#516457', '#3a493e', 14),
        side: THREE.BackSide
      })
    );
    outerWall.position.y = H / 2;
    scene.add(outerWall);

    const innerPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(RIN, RIN, H, innerPillarSegs, 1, true),
      new THREE.MeshBasicMaterial({
        map: makeWallTex('#9c563f', '#b3674d', '#8e4c37', 10),
        side: THREE.FrontSide
      })
    );
    innerPillar.position.y = H / 2;
    scene.add(innerPillar);

    // Honed travertine stone gallery floor with radial slab joints & wall AO
    const floorSize = isLowEnd ? 512 : 1024;
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = floorSize; floorCanvas.height = floorSize;
    const fctx = floorCanvas.getContext('2d');
    if (isLowEnd) fctx.scale(0.5, 0.5);
    const rInPx = 512 * (RIN / R);
    const fg = fctx.createRadialGradient(512, 512, rInPx, 512, 512, 512);
    fg.addColorStop(0, '#a89880');
    fg.addColorStop(0.08, '#c8bba6');
    fg.addColorStop(0.5, '#d8cebc');
    fg.addColorStop(0.92, '#c8bba6');
    fg.addColorStop(1, '#a5947c');
    fctx.fillStyle = fg;
    fctx.fillRect(0, 0, 1024, 1024);

    // Subtle concentric & radial travertine tile seams
    fctx.strokeStyle = 'rgba(65, 54, 42, 0.14)';
    fctx.lineWidth = 1.5;
    for (let ring = 1; ring <= 4; ring++) {
      const rr = rInPx + ((512 - rInPx) * ring) / 5;
      fctx.beginPath();
      fctx.arc(512, 512, rr, 0, Math.PI * 2);
      fctx.stroke();
    }
    for (let seg = 0; seg < 48; seg++) {
      const a = (seg / 48) * Math.PI * 2;
      fctx.beginPath();
      fctx.moveTo(512 + Math.cos(a) * rInPx, 512 + Math.sin(a) * rInPx);
      fctx.lineTo(512 + Math.cos(a) * 512, 512 + Math.sin(a) * 512);
      fctx.stroke();
    }
    const floorTex = new THREE.CanvasTexture(floorCanvas);
    floorTex.colorSpace = THREE.SRGBColorSpace;

    const circleSegs = isLowEnd ? 64 : 160;
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(R, circleSegs),
      new THREE.MeshBasicMaterial({ map: floorTex })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const ceiling = new THREE.Mesh(
      new THREE.CircleGeometry(R, circleSegs),
      new THREE.MeshBasicMaterial({ color: '#e9e2d5', side: THREE.BackSide })
    );
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.y = H;
    scene.add(ceiling);

    // Rich warm yellow-gold museum halogen picture-light cone
    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = 256; haloCanvas.height = 512;
    const hctx = haloCanvas.getContext('2d');
    hctx.save();
    hctx.translate(128, 172);
    hctx.scale(1, 1.48);
    const hg = hctx.createRadialGradient(0, 0, 0, 0, 0, 134);
    hg.addColorStop(0, 'rgba(255,228,138,0.98)');
    hg.addColorStop(0.28, 'rgba(255,208,92,0.72)');
    hg.addColorStop(0.62, 'rgba(246,182,66,0.28)');
    hg.addColorStop(1, 'rgba(240,168,60,0)');
    hctx.fillStyle = hg;
    hctx.fillRect(-134, -200, 268, 440);
    hctx.restore();
    hctx.globalCompositeOperation = 'destination-in';
    const maskG = hctx.createLinearGradient(0, 0, 0, 512);
    maskG.addColorStop(0, 'rgba(0,0,0,0.72)');
    maskG.addColorStop(0.32, 'rgba(0,0,0,1)');
    maskG.addColorStop(0.72, 'rgba(0,0,0,0.24)');
    maskG.addColorStop(0.92, 'rgba(0,0,0,0)');
    hctx.fillStyle = maskG;
    hctx.fillRect(0, 0, 256, 512);
    const haloTex = new THREE.CanvasTexture(haloCanvas);
    haloTex.colorSpace = THREE.SRGBColorSpace;

    // Deep multi-layer cast shadow behind frames on plaster wall
    const shCanvas = document.createElement('canvas');
    shCanvas.width = 256; shCanvas.height = 256;
    const sctx = shCanvas.getContext('2d');
    sctx.fillStyle = 'rgba(14, 10, 6, 0.42)';
    sctx.filter = 'blur(18px)';
    sctx.fillRect(30, 24, 196, 208);
    sctx.fillStyle = 'rgba(10, 7, 4, 0.62)';
    sctx.filter = 'blur(6px)';
    sctx.fillRect(42, 34, 172, 188);
    sctx.filter = 'none';
    const shadowTex = new THREE.CanvasTexture(shCanvas);

    // Subtle museum glass specular reflection sheen
    const glassCanvas = document.createElement('canvas');
    glassCanvas.width = 128; glassCanvas.height = 128;
    const gctx = glassCanvas.getContext('2d');
    const glg = gctx.createLinearGradient(0, 0, 128, 128);
    glg.addColorStop(0, 'rgba(255, 248, 228, 0.12)');
    glg.addColorStop(0.38, 'rgba(255, 248, 228, 0.04)');
    glg.addColorStop(0.45, 'rgba(255, 248, 228, 0)');
    glg.addColorStop(1, 'rgba(255, 248, 228, 0)');
    gctx.fillStyle = glg;
    gctx.fillRect(0, 0, 128, 128);
    const glassTex = new THREE.CanvasTexture(glassCanvas);

    const PW = 1.36;
    const PH = 1.36 * 763 / 567;
    const PY = 1.95;

    function makeBentGlowGeo(rr, sign) {
      const geo = new THREE.PlaneGeometry(1.75 * PW, 1.6 * PH, isLowEnd ? 12 : 32, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = sign * (rr - Math.sqrt(Math.max(0.01, rr * rr - x * x)));
        pos.setZ(i, z);
      }
      geo.computeVertexNormals();
      return geo;
    }

    const outerGlowGeo = makeBentGlowGeo(17.98, 1);
    const innerGlowGeo = makeBentGlowGeo(12.22, -1);
    const glowMat = new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, fog: true });
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
    const glassMat = new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false });
    const frameMat = new THREE.MeshBasicMaterial({ color: '#1f1914' });
    const brassMat = new THREE.MeshBasicMaterial({ color: '#a88344' });
    const lampBulbMat = new THREE.MeshBasicMaterial({ color: '#ffe59c' });
    const frameGeo = new THREE.BoxGeometry(PW + 0.09, PH + 0.09, 0.08);
    const lampBarGeo = new THREE.BoxGeometry(PW * 0.58, 0.038, 0.16);
    const lampArmGeo = new THREE.BoxGeometry(0.028, 0.028, 0.12);
    const lampBulbGeo = new THREE.BoxGeometry(PW * 0.5, 0.014, 0.06);
    const printGeo = new THREE.PlaneGeometry(PW, PH);
    const shadowGeo = new THREE.PlaneGeometry(1.36 * PW, 1.28 * PH);
    const labelGeo = new THREE.PlaneGeometry(0.92, 0.92 * 260 / 640);

    const loader = new THREE.TextureLoader();
    const memberTextures = TEAM_MEMBERS.map((m) => {
      const tex = loader.load(m.photo);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });

    function makeLabelTex(member) {
      const c = document.createElement('canvas');
      c.width = 640; c.height = 260;
      const ctx = c.getContext('2d');
      const draw = () => {
        ctx.clearRect(0, 0, 640, 260);
        ctx.fillStyle = '#1b1815';
        ctx.font = '500 54px Newsreader, Georgia, serif';
        ctx.fillText(member.name, 30, 82);
        ctx.fillStyle = '#5a5045';
        ctx.font = 'italic 400 46px Newsreader, Georgia, serif';
        ctx.fillText(member.role, 30, 148);
        ctx.fillStyle = 'rgba(27,24,21,0.62)';
        ctx.font = '400 28px "DM Mono", monospace';
        ctx.fillText(`${member.year} · ${member.group.toUpperCase()}`, 30, 212);
      };
      draw();
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      document.fonts.ready.then(() => { draw(); tex.needsUpdate = true; });
      return tex;
    }

    const labelTextures = TEAM_MEMBERS.map(makeLabelTex);
    const hitMeshes = [];

    function addPrint(angle, radius, isOuter, memberIdx) {
      const g = new THREE.Group();
      g.position.set(radius * Math.cos(angle), 0, radius * Math.sin(angle));
      if (isOuter) {
        g.lookAt(0, 0, 0);
      } else {
        g.lookAt(2 * g.position.x, 0, 2 * g.position.z);
      }

      const glow = new THREE.Mesh(isOuter ? outerGlowGeo : innerGlowGeo, glowMat);
      glow.position.set(0, PY + 0.276 * PH, 0.005);
      g.add(glow);

      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.set(-0.07, PY - 0.08, 0.01);
      g.add(shadow);

      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.set(0, PY, 0.05);
      g.add(frame);

      const lampBar = new THREE.Mesh(lampBarGeo, brassMat);
      lampBar.position.set(0, PY + PH / 2 + 0.14, 0.13);
      g.add(lampBar);

      const armL = new THREE.Mesh(lampArmGeo, brassMat);
      armL.position.set(-PW * 0.18, PY + PH / 2 + 0.14, 0.05);
      g.add(armL);

      const armR = new THREE.Mesh(lampArmGeo, brassMat);
      armR.position.set(PW * 0.18, PY + PH / 2 + 0.14, 0.05);
      g.add(armR);

      const lampBulb = new THREE.Mesh(lampBulbGeo, lampBulbMat);
      lampBulb.position.set(0, PY + PH / 2 + 0.118, 0.14);
      g.add(lampBulb);

      const plane = new THREE.Mesh(
        printGeo,
        new THREE.MeshBasicMaterial({ map: memberTextures[memberIdx] })
      );
      plane.position.set(0, PY, 0.095);
      plane.userData = { angle, isOuter, memberIdx };
      g.add(plane);
      hitMeshes.push(plane);

      const glass = new THREE.Mesh(printGeo, glassMat);
      glass.position.set(0, PY, 0.097);
      g.add(glass);

      const label = new THREE.Mesh(
        labelGeo,
        new THREE.MeshBasicMaterial({ map: labelTextures[memberIdx], transparent: true, depthWrite: false })
      );
      label.position.set(-PW / 2 + 0.46, PY - PH / 2 - 0.42, 0.02);
      g.add(label);

      scene.add(g);
    }

    for (let s = 0; s < 36; s++) {
      addPrint(s * (2 * Math.PI / 36), 17.98, true, s % TEAM_MEMBERS.length);
    }
    for (let k = 0; k < 24; k++) {
      addPrint((k + 0.5) * (2 * Math.PI / 24), 12.22, false, (k + 4) % TEAM_MEMBERS.length);
    }

    // Camera pose & walk/focus state
    const STEP = (2 * Math.PI) / 36;
    function getWalkOffset() {
      return (smallMQ.matches && window.innerHeight > window.innerWidth) ? 0.14 + 0.9 * STEP : 0.14;
    }
    function getWalkPose(th) {
      return smallMQ.matches && window.innerHeight > window.innerWidth
        ? { th, r: 15.4, yaw: -0.42, y: 1.90, pitch: -0.10 }
        : { th, r: 15.6, yaw: -0.30, y: 1.92, pitch: -0.12 };
    }
    function getFocusPose(angle, isOuter) {
      const portrait = smallMQ.matches && window.innerHeight > window.innerWidth;
      const dist = portrait ? 5.2 : 4.26;
      const yOff = portrait ? 1.05 : 0.52;
      return {
        th: angle,
        r: isOuter ? R - dist : RIN + dist,
        yaw: isOuter ? Math.PI / 2 : -Math.PI / 2,
        y: PY - yOff,
        pitch: 0
      };
    }

    let walkD = getWalkOffset();
    let targetTh = walkD;
    let pose = getWalkPose(walkD - 0.16);
    let focused = null; // { angle, isOuter, memberIdx }
    let glide = null;   // { from, to, start, dur, isStepBack }

    // Trigger a gentle camera sweep when Meet the Team enters view
    if ('IntersectionObserver' in window) {
      let hasSweptIn = false;
      const camObs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasSweptIn && !focused) {
            hasSweptIn = true;
            pose = getWalkPose(targetTh - 0.18);
          }
        });
      }, { threshold: 0.25 });
      camObs.observe(section);
    }

    function applyCamera(p) {
      const px = p.r * Math.cos(p.th);
      const pz = p.r * Math.sin(p.th);
      camera.position.set(px, p.y, pz);
      const tx = Math.sin(p.th), tz = -Math.cos(p.th);
      const nx = Math.cos(p.th), nz = Math.sin(p.th);
      const dx = Math.cos(p.yaw) * tx + Math.sin(p.yaw) * nx;
      const dz = Math.cos(p.yaw) * tz + Math.sin(p.yaw) * nz;
      camera.lookAt(px + dx, p.y + p.pitch, pz + dz);
    }

    function shortestAngle(target, ref) {
      let a = target;
      while (a - ref > Math.PI) a -= 2 * Math.PI;
      while (a - ref < -Math.PI) a += 2 * Math.PI;
      return a;
    }

    let needsRender = true;
    function startFocus(item) {
      focused = item;
      const to = getFocusPose(shortestAngle(item.angle, pose.th), item.isOuter);
      glide = { from: { ...pose }, to, start: performance.now(), dur: reducedMQ.matches ? 0 : 950, isStepBack: false };
      needsRender = true;
      hintEl.innerHTML = '<div>Click the portrait to open bio</div><div>Esc or click away to step back</div>';
    }

    function stepBack() {
      if (!focused) return;
      focused = null;
      pillEl.classList.remove('is-visible');
      const backTh = pose.th + walkD;
      targetTh = backTh;
      const to = getWalkPose(backTh);
      glide = { from: { ...pose }, to, start: performance.now(), dur: reducedMQ.matches ? 0 : 950, isStepBack: true };
      needsRender = true;
      hintEl.innerHTML = '<div>Drag or use ← → to walk round</div><div>Click a portrait to look closer</div>';
    }

    function stepSlot(dir) {
      if (focused) { stepBack(); return; }
      targetTh = (Math.round((targetTh - walkD) / STEP) - dir) * STEP + walkD;
      needsRender = true;
    }

    prevBtn.addEventListener('click', () => stepSlot(-1));
    nextBtn.addEventListener('click', () => stepSlot(1));

    const raycaster = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    let dragStart = null;
    let dragMoved = false;
    let dragStartTh = 0;

    function hitAt(clientX, clientY) {
      const rect = renderer.domElement.getBoundingClientRect();
      ptr.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      return hits.length ? hits[0].object : null;
    }

    wrap.addEventListener('pointerdown', (e) => {
      if (e.target === pillEl) return;
      dragStart = { x: e.clientX, y: e.clientY };
      dragMoved = false;
      dragStartTh = targetTh;
      wrap.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', (e) => {
      if (dragStart) {
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        if (!dragMoved && Math.hypot(dx, dy) > 6) {
          dragMoved = true;
          if (focused) stepBack();
        }
        if (dragMoved && !focused) {
          const sens = smallMQ.matches ? 0.0042 : 0.0022;
          const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
          targetTh = dragStartTh + delta * sens;
          needsRender = true;
        }
        return;
      }
      if (e.pointerType === 'touch') return;
      if (focused && !listEl.classList.contains('is-open') && !pageEl.classList.contains('is-open')) {
        const hit = hitAt(e.clientX, e.clientY);
        if (hit && hit.userData.memberIdx === focused.memberIdx && Math.abs(shortestAngle(hit.userData.angle, focused.angle)) < 0.01) {
          const rect = wrap.getBoundingClientRect();
          pillEl.style.left = `${e.clientX - rect.left}px`;
          pillEl.style.top = `${e.clientY - rect.top}px`;
          pillEl.classList.add('is-visible');
          wrap.classList.add('is-hover');
        } else {
          pillEl.classList.remove('is-visible');
          wrap.classList.remove('is-hover');
        }
      } else {
        const hit = hitAt(e.clientX, e.clientY);
        wrap.classList.toggle('is-hover', Boolean(hit));
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!dragStart) return;
      const wasDrag = dragMoved;
      dragStart = null;
      wrap.classList.remove('is-dragging');
      if (wasDrag || e.target === pillEl) return;

      const hit = hitAt(e.clientX, e.clientY);
      if (hit) {
        const item = hit.userData;
        if (focused && item.memberIdx === focused.memberIdx && Math.abs(shortestAngle(item.angle, focused.angle)) < 0.01) {
          openMemberPage(item.memberIdx);
        } else {
          startFocus(item);
        }
      } else if (focused) {
        stepBack();
      }
    });

    pillEl.addEventListener('click', () => {
      if (focused) openMemberPage(focused.memberIdx);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (pageEl.classList.contains('is-open')) closeMemberPage();
        else if (listEl.classList.contains('is-open')) closeList();
        else if (focused) stepBack();
      }
    });

    function resizeGallery() {
      const w = wrap.clientWidth || window.innerWidth;
      const h = wrap.clientHeight || window.innerHeight;
      camera.fov = w >= h ? 56 : 70;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      walkD = getWalkOffset();
      needsRender = true;
    }
    window.addEventListener('resize', resizeGallery);
    resizeGallery();

    let galleryVisible = true;
    if (section && 'IntersectionObserver' in window) {
      const visObs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          galleryVisible = entry.isIntersecting;
          if (galleryVisible) needsRender = true;
        });
      }, { rootMargin: '120px 0px' });
      visObs.observe(section);
    }

    let lastT = performance.now();
    function tick(now) {
      requestAnimationFrame(tick);
      if (!galleryVisible) {
        lastT = now;
        return;
      }
      const dt = Math.min(0.1, (now - lastT) / 1000);
      lastT = now;

      let moving = false;
      if (glide) {
        moving = true;
        const rawT = glide.dur === 0 ? 1 : Math.min(1, (now - glide.start) / glide.dur);
        const eTh = 1 - Math.pow(1 - rawT, 4);
        const eYaw = 1 - Math.pow(1 - rawT, 2);
        const eCub = 1 - Math.pow(1 - rawT, 3);
        pose.th = glide.from.th + (glide.to.th - glide.from.th) * eTh;
        pose.yaw = glide.from.yaw + (glide.to.yaw - glide.from.yaw) * eYaw;
        pose.r = glide.from.r + (glide.to.r - glide.from.r) * eCub;
        pose.y = glide.from.y + (glide.to.y - glide.from.y) * eCub;
        pose.pitch = glide.from.pitch + (glide.to.pitch - glide.from.pitch) * eCub;
        if (rawT >= 1) glide = null;
      } else if (!focused) {
        const wp = getWalkPose(targetTh);
        const diff = Math.abs(wp.th - pose.th) + Math.abs(wp.r - pose.r) + Math.abs(wp.yaw - pose.yaw) + Math.abs(wp.y - pose.y) + Math.abs(wp.pitch - pose.pitch);
        if (diff > 0.0004) {
          moving = true;
          const k = reducedMQ.matches ? 1 : 1 - Math.exp(-dt / 0.36);
          pose.th += (wp.th - pose.th) * k;
          pose.r += (wp.r - pose.r) * k;
          pose.yaw += (wp.yaw - pose.yaw) * k;
          pose.y += (wp.y - pose.y) * k;
          pose.pitch += (wp.pitch - pose.pitch) * k;
        }
      }

      if (!moving && !needsRender) return;
      needsRender = false;
      applyCamera(pose);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(tick);
}
