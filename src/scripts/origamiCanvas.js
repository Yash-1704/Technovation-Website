import * as THREE from 'three';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initOrigamiCanvas() {
const canvas = document.getElementById('origamiCanvas');
    if (canvas) {
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.toneMapping = THREE.NoToneMapping;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
      camera.position.set(0, 0, 6.2);

      // Studio lighting calibrated for crisp dart airplane keel shading (safe on both file:// and http://)
      const ambient = new THREE.AmbientLight(0xffffff, 1.45);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xfffdf8, 0.72);
      keyLight.position.set(4.2, 4.5, 4.8);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xe8dfd0, 0.35);
      rimLight.position.set(-4.5, -2.0, 2.5);
      scene.add(rimLight);

      // Procedural Cotton-Bond Paper Texture (100% pure canvas — zero external Image taint on file://)
      const paperCanvas = document.createElement('canvas');
      paperCanvas.width = 1200;
      paperCanvas.height = 1000;
      const paperCtx = paperCanvas.getContext('2d');
      const paperTex = new THREE.CanvasTexture(paperCanvas);
      paperTex.colorSpace = THREE.SRGBColorSpace;

      // Precompute deterministic fine grain speckles once so font redraws stay identical
      const grainDots = [];
      for (let i = 0; i < 14000; i++) {
        grainDots.push([
          Math.random() * 1200,
          Math.random() * 1000,
          Math.random() > 0.5 ? 'rgba(120, 96, 62, 0.045)' : 'rgba(255, 255, 255, 0.065)'
        ]);
      }

      let lastFontKey = '';

      function paintPaperTexture(fontRatio = 0.0584, trackingRatio = 0.00817) {
        const c = paperCanvas;
        const ctx = paperCtx;

        const fontPx = Math.max(40, Math.round(c.width * fontRatio));
        const tracking = c.width * trackingRatio;
        lastFontKey = `${fontPx}:${tracking.toFixed(1)}`;

        // Base warm archival bond paper matching DOM #fbf7ee
        ctx.fillStyle = '#fbf7ee';
        ctx.fillRect(0, 0, c.width, c.height);

        // Fine cotton-bond grain speckles matching DOM grain.png
        for (let i = 0; i < grainDots.length; i++) {
          ctx.fillStyle = grainDots[i][2];
          ctx.fillRect(grainDots[i][0], grainDots[i][1], 2, 2);
        }

        // Subtle paper edge border matching DOM .paper (rgba(128, 105, 76, 0.38))
        ctx.strokeStyle = 'rgba(128, 105, 76, 0.38)';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, c.width - 4, c.height - 4);

        // Draw "TECHNOVATION" at exact DOM proportion so handoff has ZERO shrink/jump
        const label = 'TECHNOVATION';
        ctx.font = `700 ${fontPx}px "IBM Plex Mono", monospace`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const widths = Array.from(label).map((ch) => ctx.measureText(ch).width);
        const totalW = widths.reduce((a, b) => a + b, 0) + tracking * (label.length - 1);
        let curX = (c.width - totalW) * 0.5;
        const textY = c.height * 0.42;

        ctx.fillStyle = '#1b1815';
        ctx.shadowColor = 'rgba(27, 24, 21, 0.42)';
        ctx.shadowOffsetY = 1.2;
        ctx.shadowBlur = 0.5;
        for (let i = 0; i < label.length; i++) {
          ctx.fillText(label[i], curX, textY);
          curX += widths[i] + tracking;
        }
        ctx.shadowColor = 'transparent';
        paperTex.needsUpdate = true;
        if (lastVisible) renderer.render(scene, camera);
      }

      let lastVisible = false;
      let latestRatios = { fontRatio: 0.0584, trackingRatio: 0.00817 };
      paintPaperTexture(latestRatios.fontRatio, latestRatios.trackingRatio);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => paintPaperTexture(latestRatios.fontRatio, latestRatios.trackingRatio));
      }

      // Procedural Bottom Zig-Zag Tear Alpha Mask (clean straight top/left/right, torn zig-zag teeth along bottom)
      function createZigZagBottomAlphaTexture() {
        const c = document.createElement('canvas');
        c.width = 600;
        c.height = 500;
        const ctx = c.getContext('2d');

        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, c.width, c.height);

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(c.width, 0);
        ctx.lineTo(c.width, c.height * 0.968);

        // 10 crisp zig-zag sawtooth teeth across the bottom edge (matching CSS .paper.is-torn)
        const teeth = 10;
        const step = c.width / teeth;
        for (let i = teeth; i > 0; i--) {
          const midX = (i - 0.5) * step;
          const leftX = (i - 1) * step;
          ctx.lineTo(midX, c.height * 0.998);
          ctx.lineTo(leftX, c.height * (i === 1 ? 0.968 : 0.964));
        }

        ctx.closePath();
        ctx.fill();

        const tex = new THREE.CanvasTexture(c);
        return tex;
      }

      const tearAlpha = createZigZagBottomAlphaTexture();

      const paperMat = new THREE.MeshStandardMaterial({
        map: paperTex,
        emissiveMap: paperTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.42,
        color: new THREE.Color('#ffffff'),
        alphaMap: tearAlpha,
        alphaTest: 0.45,
        roughness: 0.85,
        metalness: 0.02,
        side: THREE.DoubleSide
      });

      const keelMatL = new THREE.MeshStandardMaterial({
        map: paperTex,
        emissiveMap: paperTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.42,
        color: new THREE.Color('#ffffff'),
        alphaMap: tearAlpha,
        alphaTest: 0.45,
        roughness: 0.88,
        metalness: 0.02,
        side: THREE.DoubleSide
      });

      const keelMatR = new THREE.MeshStandardMaterial({
        map: paperTex,
        emissiveMap: paperTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.42,
        color: new THREE.Color('#ffffff'),
        alphaMap: tearAlpha,
        alphaTest: 0.45,
        roughness: 0.88,
        metalness: 0.02,
        side: THREE.DoubleSide
      });

      const W = 2.0;
      const H = 2.0 * (5 / 6);
      const topY = H * 0.5;
      const botY = -H * 0.5;
      const midY = topY - 1.0; // -0.1667 (exact 45deg corner fold hit on left/right edges)
      const splitX = Math.SQRT2 - 1; // 0.41421: 22.5deg bisector hit at y = midY
      const dartX = H * (Math.SQRT2 - 1); // 0.69036: 22.5deg bisector hit at y = botY
      const keelX = 0.26; // crisp V-keel width at bottom

      function makeSheetPolygon(pts, pivot = [0, 0, 0], mat = paperMat, uvPts = null) {
        const positions = [];
        const uvs = [];
        const srcUvs = uvPts || pts;
        for (let i = 1; i < pts.length - 1; i++) {
          const tri = [pts[0], pts[i], pts[i + 1]];
          const uvTri = [srcUvs[0], srcUvs[i], srcUvs[i + 1]];
          for (let j = 0; j < 3; j++) {
            const [x, y] = tri[j];
            const [ux, uy] = uvTri[j];
            positions.push(x - pivot[0], y - pivot[1], 0 - pivot[2]);
            uvs.push((ux + W * 0.5) / W, (uy + H * 0.5) / H);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.computeVertexNormals();
        return new THREE.Mesh(geo, mat);
      }

      const origamiRoot = new THREE.Group();
      scene.add(origamiRoot);

      // Rigid-body spine groups hinged along x = 0 (Fold 4 center V-keel)
      const leftSpine = new THREE.Group();
      const rightSpine = new THREE.Group();
      origamiRoot.add(leftSpine, rightSpine);

      // Keel walls: (0, topY) -> (±keelX, botY) -> (0, botY)
      leftSpine.add(makeSheetPolygon([[0, topY], [-keelX, botY], [0, botY]], [0, 0, 0], keelMatL));
      rightSpine.add(makeSheetPolygon([[0, topY], [0, botY], [keelX, botY]], [0, 0, 0], keelMatR));

      // Wing hinge groups along (0, topY) -> (±keelX, botY)
      const axisWingL = new THREE.Vector3(-keelX, botY - topY, 0).normalize();
      const axisWingR = new THREE.Vector3(keelX, botY - topY, 0).normalize();

      const leftWing = new THREE.Group();
      leftWing.position.set(0, topY, 0);
      leftSpine.add(leftWing);

      const rightWing = new THREE.Group();
      rightWing.position.set(0, topY, 0);
      rightSpine.add(rightWing);

      // Wing base triangles: (0, topY), (±dartX, botY), (±keelX, botY)
      leftWing.add(makeSheetPolygon([[0, topY], [-dartX, botY], [-keelX, botY]], [0, topY, 0]));
      rightWing.add(makeSheetPolygon([[0, topY], [keelX, botY], [dartX, botY]], [0, topY, 0]));

      // Fold 3: Outer 22.5deg dart flaps hinged along (0, topY) -> (±dartX, botY)
      const axisDartL = new THREE.Vector3(-dartX, botY - topY, 0).normalize();
      const axisDartR = new THREE.Vector3(dartX, botY - topY, 0).normalize();

      const dartFlapL = new THREE.Group();
      dartFlapL.position.set(0, 0, 0.002);
      dartFlapL.add(makeSheetPolygon([[0, topY], [-1.0, midY], [-1.0, botY], [-dartX, botY]], [0, topY, 0]));
      leftWing.add(dartFlapL);

      const dartFlapR = new THREE.Group();
      dartFlapR.position.set(0, 0, 0.002);
      dartFlapR.add(makeSheetPolygon([[0, topY], [dartX, botY], [1.0, botY], [1.0, midY]], [0, topY, 0]));
      rightWing.add(dartFlapR);

      // Fold 1 & 2: Top 45deg corner flaps hinged along (0, topY) -> (±1, midY)
      const axisDiagL = new THREE.Vector3(-1.0, midY - topY, 0).normalize();
      const axisDiagR = new THREE.Vector3(1.0, midY - topY, 0).normalize();

      const cornerPivotL = new THREE.Group();
      cornerPivotL.position.set(0, 0, 0.003);
      cornerPivotL.add(makeSheetPolygon([[0, topY], [-1.0, topY], [-1.0, midY]], [0, topY, 0]));
      leftWing.add(cornerPivotL);

      const cornerPivotR = new THREE.Group();
      cornerPivotR.position.set(0, 0, 0.003);
      cornerPivotR.add(makeSheetPolygon([[0, topY], [1.0, midY], [1.0, topY]], [0, topY, 0]));
      rightWing.add(cornerPivotR);

      // Exact split of folded corner along 22.5deg crease once Fold 3 begins (preserving reflected UVs & exact z = 0.044 height!)
      const foldedInnerL = makeSheetPolygon(
        [[0, topY], [-splitX, midY], [0, midY]],
        [0, topY, 0],
        paperMat,
        [[0, topY], [-1.0, topY - splitX], [-1.0, topY]]
      );
      foldedInnerL.position.set(0, 0, 0.044);
      foldedInnerL.visible = false;
      leftWing.add(foldedInnerL);

      const foldedOuterL = makeSheetPolygon(
        [[0, topY], [-1.0, midY], [-splitX, midY]],
        [0, topY, 0],
        paperMat,
        [[0, topY], [-1.0, midY], [-1.0, topY - splitX]]
      );
      foldedOuterL.position.set(0, 0, 0.044);
      foldedOuterL.visible = false;
      dartFlapL.add(foldedOuterL);

      const foldedInnerR = makeSheetPolygon(
        [[0, topY], [0, midY], [splitX, midY]],
        [0, topY, 0],
        paperMat,
        [[0, topY], [1.0, topY], [1.0, topY - splitX]]
      );
      foldedInnerR.position.set(0, 0, 0.044);
      foldedInnerR.visible = false;
      rightWing.add(foldedInnerR);

      const foldedOuterR = makeSheetPolygon(
        [[0, topY], [splitX, midY], [1.0, midY]],
        [0, topY, 0],
        paperMat,
        [[0, topY], [1.0, topY - splitX], [1.0, midY]]
      );
      foldedOuterR.position.set(0, 0, 0.044);
      foldedOuterR.visible = false;
      dartFlapR.add(foldedOuterR);

      const whiteCol = new THREE.Color('#ffffff');
      const keelShadeL = new THREE.Color('#e3dacb');
      const keelShadeR = new THREE.Color('#cbbda8');
      let lastKey = '';

      window.__origamiBridge.update = (state) => {
        if (!state || !state.visible) {
          if (lastVisible) {
            renderer.clear();
            lastVisible = false;
            lastKey = '';
          }
          return;
        }
        lastVisible = true;

        const { settleT: settleInput, fold1, fold2, fold3, fold4, flyT, paperMatch, flightPoint } = state;

        // Keep 3D canvas font & tracking strictly locked to DOM .paper ratios (no shrink at handoff)
        if (paperMatch && paperMatch.fontRatio > 0) {
          latestRatios = {
            fontRatio: paperMatch.fontRatio,
            trackingRatio: paperMatch.trackingRatio
          };
          const fPx = Math.max(40, Math.round(paperCanvas.width * paperMatch.fontRatio));
          const tr = paperCanvas.width * paperMatch.trackingRatio;
          const nextFontKey = `${fPx}:${tr.toFixed(1)}`;
          if (nextFontKey !== lastFontKey) {
            paintPaperTexture(paperMatch.fontRatio, paperMatch.trackingRatio);
          }
        }

        const fpKey = flightPoint ? `${flightPoint.x.toFixed(1)}:${flightPoint.y.toFixed(1)}:${flightPoint.angleRad.toFixed(3)}` : '';
        const pmKey = paperMatch ? `${paperMatch.width.toFixed(1)}:${paperMatch.cx.toFixed(1)}:${paperMatch.cy.toFixed(1)}:${lastFontKey}` : '';
        const stateKey = `${(settleInput || 0).toFixed(4)}|${fold1.toFixed(4)}|${fold2.toFixed(4)}|${fold3.toFixed(4)}|${fold4.toFixed(4)}|${flyT.toFixed(4)}|${pmKey}|${fpKey}`;
        if (stateKey === lastKey) return;
        lastKey = stateKey;

        // Smooth transition to crisp trailing edge on the folded paper plane
        const hideTear = fold4 > 0.35;
        if (hideTear !== (paperMat.alphaMap === null)) {
          [paperMat, keelMatL, keelMatR].forEach((m) => {
            m.alphaMap = hideTear ? null : tearAlpha;
            m.alphaTest = hideTear ? 0 : 0.45;
            m.needsUpdate = true;
          });
        }

        // Split folded corners cleanly along the 22.5deg bisector during Fold 3
        const useSplit = fold3 > 0.005;
        cornerPivotL.visible = !useSplit;
        cornerPivotR.visible = !useSplit;
        foldedInnerL.visible = useSplit;
        foldedOuterL.visible = useSplit;
        foldedInnerR.visible = useSplit;
        foldedOuterR.visible = useSplit;

        // Rigid Fold 1 & 2: Top corners fold inward around 45deg creases (0 -> 176deg)
        cornerPivotL.setRotationFromAxisAngle(axisDiagL, -fold1 * Math.PI * 0.98);
        cornerPivotR.setRotationFromAxisAngle(axisDiagR, fold2 * Math.PI * 0.98);

        // Rigid Fold 3: Outer 22.5deg dart flaps fold inward onto center spine (0 -> 176deg)
        dartFlapL.setRotationFromAxisAngle(axisDartL, -fold3 * Math.PI * 0.98);
        dartFlapR.setRotationFromAxisAngle(axisDartR, fold3 * Math.PI * 0.98);

        // Rigid Fold 4: Center spine folds down into V-keel and wings spread flat
        leftSpine.rotation.y = fold4 * 1.18;
        rightSpine.rotation.y = -fold4 * 1.18;
        leftWing.setRotationFromAxisAngle(axisWingL, fold4 * 1.38);
        rightWing.setRotationFromAxisAngle(axisWingR, -fold4 * 1.38);

        // Safe white base albedo (never black) + balanced emissive fill for 1:1 flat paper match & crisp 3D fold shading
        const foldActivity = Math.min(1, fold1 + fold2 + fold3 + fold4);
        const flatEmissive = 0.42 - foldActivity * 0.24;
        paperMat.emissiveIntensity = flatEmissive;
        paperMat.color.copy(whiteCol);

        keelMatL.emissiveIntensity = flatEmissive * (1 - fold4 * 0.45);
        keelMatR.emissiveIntensity = flatEmissive * (1 - fold4 * 0.65);
        keelMatL.color.copy(whiteCol).lerp(keelShadeL, fold4);
        keelMatR.color.copy(whiteCol).lerp(keelShadeR, fold4);
        keyLight.intensity = 0.72 + foldActivity * 0.48;

        // Keep sheet size consistent from DOM handoff through all 4 folds (no sudden shrink)
        const visibleWorldH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI / 180) / 2);
        const pxToWorld = visibleWorldH / Math.max(1, window.innerHeight);
        const maxSafeScale = Math.min(0.88, (window.innerHeight * 0.68 * pxToWorld) / H, (window.innerWidth * 0.68 * pxToWorld) / W);
        let handoffScale = maxSafeScale;
        let handoffX = 0;
        let handoffY = 0;
        if (paperMatch) {
          handoffScale = (paperMatch.width * pxToWorld) / W;
          handoffX = (paperMatch.cx - window.innerWidth * 0.5) * pxToWorld;
          handoffY = -(paperMatch.cy - window.innerHeight * 0.5) * pxToWorld;
        }
        const targetRestScale = Math.min(maxSafeScale, handoffScale);
        const settleT = settleInput || 0;
        const currentRestScale = handoffScale + settleT * (targetRestScale - handoffScale);
        const baseScale = currentRestScale + fold4 * 0.08 - flyT * 0.52;
        origamiRoot.scale.setScalar(Math.max(0.18, baseScale));

        // Exact single-source-of-truth flight sync: plane locks pixel-for-pixel onto SVG launchTrailPath!
        const startX = handoffX * (1 - settleT);
        const startY = handoffY * (1 - settleT);
        const flyEase = flyT * flyT * (3 - 2 * flyT);
        const foldTilt = Math.min(1, fold1 * 1.4) * (1 - fold4);

        if (flyT > 0.001 && flightPoint) {
          const flyZ = -flyT * 1.1;
          const camDist = camera.position.z - flyZ;
          const visHAtZ = 2 * camDist * Math.tan((camera.fov * Math.PI / 180) / 2);
          const pxToWorldAtZ = visHAtZ / Math.max(1, window.innerHeight);

          // Exact world coords matching the trailing tip of the SVG dotted line
          const trailWorldX = (flightPoint.x - window.innerWidth * 0.5) * pxToWorldAtZ;
          const trailWorldY = -(flightPoint.y - window.innerHeight * 0.5) * pxToWorldAtZ;

          // Push plane slightly forward along its tangent so the trail emerges right from the tail tip!
          const noseOffset = 0.42 * Math.max(0.24, baseScale);
          const forwardX = Math.cos(flightPoint.angleRad) * noseOffset;
          const forwardY = Math.sin(flightPoint.angleRad) * noseOffset;

          origamiRoot.position.set(trailWorldX + forwardX, trailWorldY + forwardY, flyZ);

          // Orient dart nose straight along curve tangent (dart local nose points +Y)
          const tangentZ = flightPoint.angleRad - Math.PI * 0.5;
          origamiRoot.rotation.set(
            -fold4 * 0.84 * (1 - flyEase * 0.65),
            fold4 * 0.46 * (1 - flyEase * 0.72),
            -fold4 * 0.56 * (1 - flyEase) + tangentZ * flyEase
          );
        } else {
          origamiRoot.position.set(startX, startY, 0);
          origamiRoot.rotation.set(
            -foldTilt * 0.24 - fold4 * 0.84,
            foldTilt * 0.14 + fold4 * 0.46,
            -fold4 * 0.56
          );
        }

        renderer.render(scene, camera);
      };

      window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      }, { passive: true });

      ScrollTrigger.update();
    }
}
