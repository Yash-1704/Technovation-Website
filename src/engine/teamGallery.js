import '../styles/team.css';
import * as THREE from 'three';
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
      const c = document.createElement('canvas');
      c.width = isLowEnd ? 378 : 567;
      c.height = isLowEnd ? 508 : 763;
      drawPortraitToCanvas(c, member, idx);
      return c.toDataURL('image/png');
    }

    function drawPortraitToCanvas(c, member, idx) {
      const w = c.width;
      const sc = w / 567;
      const ctx = c.getContext('2d');
      ctx.save();
      ctx.setTransform(sc, 0, 0, sc, 0, 0);
      ctx.fillStyle = '#fffaf4';
      ctx.fillRect(0, 0, 567, 763);
      ctx.strokeStyle = 'rgba(35, 33, 31, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(28, 28, 511, 707);

      const num = String(idx + 1).padStart(2, '0');
      ctx.fillStyle = 'rgba(35, 33, 31, 0.56)';
      ctx.font = '500 17px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(num, 54, 70);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#df5a12';
      ctx.fillText(member.group.toUpperCase(), 513, 70);

      ctx.fillStyle = '#eae2d3';
      ctx.fillRect(54, 98, 459, 396);
      ctx.strokeStyle = 'rgba(35, 33, 31, 0.34)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(54, 494); ctx.lineTo(54, 98); ctx.lineTo(513, 98);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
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

      ctx.fillStyle = '#23211f';
      ctx.font = 'italic 400 124px "Instrument Serif", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(initials, 283, 296);

      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#23211f';
      ctx.font = '700 31px "Space Grotesk", sans-serif';
      ctx.fillText(member.name, 283, 566);

      ctx.fillStyle = '#5a5045';
      ctx.font = 'italic 400 25px "Instrument Serif", Georgia, serif';
      ctx.fillText(member.role, 283, 608);

      ctx.fillStyle = 'rgba(35, 33, 31, 0.56)';
      ctx.font = '500 15px "IBM Plex Mono", monospace';
      ctx.fillText(member.year, 283, 676);
      ctx.restore();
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
    scene.background = new THREE.Color('#08090c');
    scene.fog = new THREE.Fog('#08090c', 14, 48);

    const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 100);
    const R = 18;
    const RIN = 12.2;
    const H = 6.2;

    function makeWallTex(baseCol, repeatX) {
      const w = isLowEnd ? 256 : 512, h = isLowEnd ? 256 : 512;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      if (isLowEnd) ctx.scale(0.5, 0.5);
      const lw = 512, lh = 512;
      const wainscotY = Math.round(lh * (1 - 0.98 / H));

      // Crisp, flat matte architectural wall (no blotchy gradients or procedural ovals)
      ctx.fillStyle = baseCol;
      ctx.fillRect(0, 0, lw, wainscotY);

      // Fine tactile grain matching website dark charcoal texture
      const grainCount = isLowEnd ? 500 : 1200;
      for (let i = 0; i < grainCount; i++) {
        const gx = ((Math.sin(i * 91.7) * 15731.7) % 1 + 1) % 1 * lw;
        const gy = ((Math.sin(i * 37.3) * 28411.3) % 1 + 1) % 1 * wainscotY;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 250, 240, 0.025)' : 'rgba(0, 0, 0, 0.08)';
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }

      const isAccentPillar = baseCol.toLowerCase() === '#d95410';

      // Architectural cornice molding + dark ink shadow lip + subtle copper trim
      ctx.fillStyle = isAccentPillar ? '#e3631f' : '#181c24';
      ctx.fillRect(0, 0, lw, 14);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(0, 14, lw, 6);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(0, 20, lw, 6);
      ctx.fillStyle = isAccentPillar ? '#f4c089' : '#df5a12';
      ctx.fillRect(0, 26, lw, 3);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.fillRect(0, 29, lw, 4);

      // Crisp wainscoting dado rail + deep overhang drop shadow
      ctx.fillStyle = isAccentPillar ? '#e3631f' : '#202530';
      ctx.fillRect(0, wainscotY - 11, lw, 11);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.fillRect(0, wainscotY, lw, 7);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.fillRect(0, wainscotY + 7, lw, 6);

      // Flat matte architectural wainscoting surface
      ctx.fillStyle = isAccentPillar ? '#b9440a' : '#11141b';
      ctx.fillRect(0, wainscotY + 4, lw, lh - wainscotY - 22);

      // Sharp framed recessed wainscot panels with crisp shadow/highlight bevel
      const panelTop = wainscotY + 15;
      const panelH = lh - wainscotY - 42;
      [20, lw / 2 + 20].forEach((px) => {
        const pw = lw / 2 - 40;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.lineWidth = 3;
        ctx.strokeRect(px, panelTop, pw, panelH);
        ctx.strokeStyle = isAccentPillar ? 'rgba(255, 210, 175, 0.25)' : 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 2, panelTop + 2, pw - 4, panelH - 4);
      });

      // Obsidian baseboard + crisp floor contact shadow
      ctx.fillStyle = '#07080b';
      ctx.fillRect(0, lh - 18, lw, 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.fillRect(0, lh - 18, lw, 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
      ctx.fillRect(0, lh - 4, lw, 4);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, 1);
      return tex;
    }

    // Outer wall: Matte Obsidian Charcoal; Inner pillar: Solid Technovation Burnt Orange
    const outerWallSegs = isLowEnd ? 72 : 160;
    const innerPillarSegs = isLowEnd ? 56 : 120;
    const outerWall = new THREE.Mesh(
      new THREE.CylinderGeometry(R, R, H, outerWallSegs, 1, true),
      new THREE.MeshBasicMaterial({
        map: makeWallTex('#151820', 14),
        side: THREE.BackSide
      })
    );
    outerWall.position.y = H / 2;
    scene.add(outerWall);

    const innerPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(RIN, RIN, H, innerPillarSegs, 1, true),
      new THREE.MeshBasicMaterial({
        map: makeWallTex('#d95410', 10),
        side: THREE.FrontSide
      })
    );
    innerPillar.position.y = H / 2;
    scene.add(innerPillar);

    // Flat matte #0d0f14 floor with sharp baseboard AO & crisp architectural joint lines
    const floorSize = isLowEnd ? 512 : 1024;
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = floorSize; floorCanvas.height = floorSize;
    const fctx = floorCanvas.getContext('2d');
    if (isLowEnd) fctx.scale(0.5, 0.5);
    const rInPx = 512 * (RIN / R);
    fctx.fillStyle = '#0d0f14';
    fctx.fillRect(0, 0, 1024, 1024);

    // Tight architectural contact shadows at inner pillar & outer wall seams
    const innerAO = fctx.createRadialGradient(512, 512, rInPx, 512, 512, rInPx + 24);
    innerAO.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    innerAO.addColorStop(0.45, 'rgba(0, 0, 0, 0.25)');
    innerAO.addColorStop(1, 'rgba(0, 0, 0, 0)');
    fctx.fillStyle = innerAO;
    fctx.fillRect(0, 0, 1024, 1024);

    const outerAO = fctx.createRadialGradient(512, 512, 488, 512, 512, 512);
    outerAO.addColorStop(0, 'rgba(0, 0, 0, 0)');
    outerAO.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
    outerAO.addColorStop(1, 'rgba(0, 0, 0, 0.68)');
    fctx.fillStyle = outerAO;
    fctx.fillRect(0, 0, 1024, 1024);

    // Clean subtle architectural floor seams
    fctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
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
      new THREE.MeshBasicMaterial({ color: '#0a0c10', side: THREE.BackSide })
    );
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.y = H;
    scene.add(ceiling);

    // Subtle crisp warm wash below fixture (no blurry saturated yellow blobs)
    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = 256; haloCanvas.height = 512;
    const hctx = haloCanvas.getContext('2d');
    hctx.save();
    hctx.translate(128, 172);
    hctx.scale(1, 1.38);
    const hg = hctx.createRadialGradient(0, 0, 0, 0, 0, 124);
    hg.addColorStop(0, 'rgba(255, 250, 236, 0.44)');
    hg.addColorStop(0.35, 'rgba(255, 242, 212, 0.16)');
    hg.addColorStop(1, 'rgba(255, 242, 212, 0)');
    hctx.fillStyle = hg;
    hctx.fillRect(-130, -180, 260, 400);
    hctx.restore();
    hctx.globalCompositeOperation = 'destination-in';
    const maskG = hctx.createLinearGradient(0, 0, 0, 512);
    maskG.addColorStop(0, 'rgba(0,0,0,0.65)');
    maskG.addColorStop(0.35, 'rgba(0,0,0,1)');
    maskG.addColorStop(0.76, 'rgba(0,0,0,0.2)');
    maskG.addColorStop(0.94, 'rgba(0,0,0,0)');
    hctx.fillStyle = maskG;
    hctx.fillRect(0, 0, 256, 512);
    const haloTex = new THREE.CanvasTexture(haloCanvas);
    haloTex.colorSpace = THREE.SRGBColorSpace;

    // Two-stage directional architectural shadow (sharp umbra + oblique penumbra)
    const shCanvas = document.createElement('canvas');
    shCanvas.width = 256; shCanvas.height = 256;
    const sctx = shCanvas.getContext('2d');
    sctx.fillStyle = 'rgba(18, 14, 10, 0.34)';
    sctx.filter = 'blur(14px)';
    sctx.fillRect(40, 34, 184, 198);
    sctx.fillStyle = 'rgba(12, 9, 6, 0.68)';
    sctx.filter = 'blur(4px)';
    sctx.fillRect(44, 34, 172, 188);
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

    function makeBentGeo(w, h, rr, sign) {
      const geo = new THREE.PlaneGeometry(w, h, isLowEnd ? 12 : 32, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = sign * (rr - Math.sqrt(Math.max(0.01, rr * rr - x * x)));
        pos.setZ(i, z);
      }
      geo.computeVertexNormals();
      return geo;
    }

    const outerGlowGeo = makeBentGeo(1.75 * PW, 1.6 * PH, 17.98, 1);
    const innerGlowGeo = makeBentGeo(1.75 * PW, 1.6 * PH, 12.22, -1);
    const outerShadowGeo = makeBentGeo(1.44 * PW, 1.32 * PH, 17.97, 1);
    const innerShadowGeo = makeBentGeo(1.44 * PW, 1.32 * PH, 12.23, -1);
    const glowMat = new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, fog: true });
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, fog: true });
    const glassMat = new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false });
    const frameMat = new THREE.MeshBasicMaterial({ color: '#1b1815' });
    const brassMat = new THREE.MeshBasicMaterial({ color: '#8f6e34' });
    const lampBulbMat = new THREE.MeshBasicMaterial({ color: '#fff3cf' });
    const frameGeo = new THREE.BoxGeometry(PW + 0.09, PH + 0.09, 0.08);
    const lampBarGeo = new THREE.BoxGeometry(PW * 0.58, 0.038, 0.16);
    const lampArmGeo = new THREE.BoxGeometry(0.028, 0.028, 0.12);
    const lampBulbGeo = new THREE.BoxGeometry(PW * 0.5, 0.014, 0.06);
    const printGeo = new THREE.PlaneGeometry(PW, PH);
    const labelGeo = new THREE.PlaneGeometry(0.94, 0.94 * 260 / 640);

    const memberTextures = TEAM_MEMBERS.map((m, i) => {
      const tex = new THREE.Texture(document.createElement('canvas'));
      const c = tex.image;
      c.width = isLowEnd ? 378 : 567;
      c.height = isLowEnd ? 508 : 763;
      drawPortraitToCanvas(c, m, i);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    });

    function makeLabelTex(member) {
      const c = document.createElement('canvas');
      c.width = 640; c.height = 260;
      const ctx = c.getContext('2d');
      const draw = () => {
        ctx.clearRect(0, 0, 640, 260);
        ctx.fillStyle = '#f4f1ea';
        ctx.font = '700 46px "Space Grotesk", sans-serif';
        ctx.fillText(member.name, 28, 80);
        ctx.fillStyle = 'rgba(244, 241, 234, 0.72)';
        ctx.font = 'italic 400 42px "Instrument Serif", Georgia, serif';
        ctx.fillText(member.role, 28, 144);
        ctx.fillStyle = '#ff7a29';
        ctx.font = '500 24px "IBM Plex Mono", monospace';
        ctx.fillText(`${member.year} · ${member.group.toUpperCase()}`, 28, 206);
      };
      draw();
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return { tex, draw };
    }

    const labelRecords = TEAM_MEMBERS.map(makeLabelTex);
    const labelTextures = labelRecords.map((r) => r.tex);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        memberTextures.forEach((tex, i) => {
          drawPortraitToCanvas(tex.image, TEAM_MEMBERS[i], i);
          tex.needsUpdate = true;
          TEAM_MEMBERS[i].photo = tex.image.toDataURL('image/png');
        });
        labelRecords.forEach((r) => { r.draw(); r.tex.needsUpdate = true; });
        renderGrid();
        needsRender = true;
      });
    }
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
      glow.position.set(0, PY + 0.276 * PH, 0.004);
      g.add(glow);

      // Curved wall drop shadow flush ahead of cylinder wall surface (no Z-clipping)
      const shadow = new THREE.Mesh(isOuter ? outerShadowGeo : innerShadowGeo, shadowMat);
      shadow.position.set(0.055, PY - 0.085, isOuter ? 0.022 : -0.022);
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
        return;
      }
      if (!galleryVisible || listEl.classList.contains('is-open') || pageEl.classList.contains('is-open')) return;
      if (e.key === 'ArrowLeft') stepSlot(-1);
      else if (e.key === 'ArrowRight') stepSlot(1);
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
