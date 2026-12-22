# Technovation Website — Project Context

Living reference for the Technovation 2026 website repository. **Update this file after every meaningful change.**

---

## Tech Stack
- **Framework:** React 18 (`react`, `react-dom`)
- **Build tool:** Vite 6 (`@vitejs/plugin-react`)
- **Animation / Smooth Scroll:** `gsap` (ScrollTrigger) + `lenis` (`autoRaf: false`, synced via `gsap.ticker`)
- **3D Rendering:** `three` (`^0.160.0`)
- **Icons / Fonts:** Self-hosted `@fontsource` latin fonts + 3 preloaded critical `.woff2` files in `public/fonts/` (`IBM Plex Mono` 400/700, `Instrument Serif` 400 italic, `font-display: block`). Inline SVGs replace Font Awesome CDN — **zero external CDN requests**.

## Commands
- `npm run dev` — start local Vite dev server
- `npm run build` — build production bundle into `dist/`
- `npm run preview` — preview `dist/` locally

## Project Structure
```text
├── assets/                     # Original source PNG/GLB assets (untouched backups)
├── public/
│   ├── assets/                 # Served static assets at /assets/* (includes optimized .webp)
│   └── fonts/                  # 3 preloaded critical latin .woff2 fonts (50.4 KB total)
├── index.html                  # Vite entry HTML with <link rel="preload"> for hero WebP assets
├── vite.config.js              # Vite + React plugin config
├── package.json                # Dependencies and scripts
├── Project_Idea.md             # Raw club ideas (e.g., Smriti music/playlist theme note)
├── PROJECT_CONTEXT.md          # This file
└── src/
    ├── main.jsx                # React root mount + imports styles.css
    ├── styles.css              # Global stylesheet (paper themes, typewriter, hero, team gallery)
    ├── App.jsx                 # Full page JSX; initializes all modules once via useRef guard
    └── scripts/
        ├── smoothScroll.js     # Lenis smooth scroll synced with GSAP ticker + ScrollTrigger
        ├── typewriterIntro.js  # Scroll-driven typewriter intro, audio clacks, tear, hero wipe
        ├── origamiCanvas.js    # Three.js 4-fold paper -> dart airplane sequence
        └── teamGallery.js      # Three.js 3D team gallery hall, list view, and profile view
```

## Key Technical Notes
- **Cross-module bridge:** `window.__origamiBridge = { update }` connects `typewriterIntro.js` to `origamiCanvas.js`.
- **Single RAF loop for scroll:** `lenis` drives wheel/trackpad smoothing (`lerp: 0.1`), `gsap.ticker` calls `lenis.raf(time * 1000)` with `lagSmoothing(0)`, and `ScrollTrigger` uses `scrub: true` when Lenis is active (no double-smoothing).
- **Layout thrash prevention:** `typewriterIntro.js` caches `trackTop`, `scrollable`, and `paperMatch` rather than calling `getBoundingClientRect()` on every scroll frame.
- **3D & Scroll code-splitting / lazy init:** `smoothScroll.js` (`lenis`), `typewriterIntro.js` (`gsap` + `ScrollTrigger`), `origamiCanvas.js`, and `teamGallery.js` (`three`) are dynamically `import()`ed out of the critical initial bundle. `smoothScroll` + `typewriterIntro` load immediately after frame-0 paint; `origamiCanvas` warms up on first interaction (or `3.5s` fallback, or `p >= 0.04`); `teamGallery` initializes when `#teamSection` comes within `1000px` of the viewport (or on clicking a `#teamSection` link). Initial critical JS bundle is **`183.38 kB` (`55.58 kB` gzip)**, down from `809.65 kB` (`234.82 kB` gzip), with zero Vite chunk warnings.
- **Instant frame-0 typewriter paint:** All 30 typewriter keys (`Q`–`/`) are rendered directly in JSX inside `App.jsx` (bound via `initTypewriterIntro()` instead of created in `useEffect`). Initial CSS transforms for `.desk-props` (`scale(0.86)`) and `.paper` (`translate3d(0, 62%, 0)`) match `p = 0` exactly (including `max-width: 900px` and `640px` breakpoints) so props, keys, and paper are visible immediately on first paint.
- **Off-screen WebGL gating:** `teamGallery.js` uses an `IntersectionObserver` (`rootMargin: '120px 0px'`) to skip rendering while scrolled away in the intro/hero.
- **Origami render deduplication:** `origamiCanvas.js` checks a serialized `stateKey` before re-rendering.
- **Asset optimization:**
  - Responsive WebP typewriter layers (`1200w` desktop / `800w` tablet / `560w` mobile via `srcSet` + `imagesrcset` preloads): `typewriter-front-textured` (`80.97 KB` / `43.75 KB` / `28.30 KB`) & `typewriter-back-textured` (`19.02 KB` / `9.16 KB` / `6.31 KB`), plus `paper-page.webp` (`6.93 KB`) and grayscale-optimized `grain.webp` (`2.61 KB`).
  - Replaced the 7 heavy antique raster props (~`113 KB`) with lightweight pure CSS/inline-SVG **classroom / maker-desk props** (engineering notebook margin + grid, pencil, ruler).
  - Total above-the-fold image payload: **`109.53 KB` desktop / `62.45 KB` tablet / `44.15 KB` mobile** (down from **`2,827.2 KB`** originally — **-96.1% to -98.4%**).
- **SEO / Best Practices / Accessibility / Agentic Browsing:** `public/robots.txt`, `public/favicon.svg`, `public/llms.txt`, `public/.well-known/ard.json`, `<meta name="description">`, `<link rel="ard">`, lowercase `fetchpriority="high"` (zero React console warnings), `tabIndex={-1}` on `.tw-key` buttons inside `aria-hidden` `#keyOverlay`, `inert` toggled on `#teamList` / `#teamPage`, and WCAG AA contrast upgrades on `--tm-ink-60` and `--tm-chip-on`.
- **Lazy fonts & interaction-deferred 3D:** Team Gallery fonts (`dm-mono`, `newsreader`, `oswald`) are code-split into `teamGallery.js` (`teamGallery-*.css` lazy chunk); critical fonts use `font-display: swap`; `origamiCanvas` warms up on first user interaction (or `3.5s` fallback) to keep initial TBT near `0 ms`.

## Unused Assets in `public/assets/` (kept for future use)
- `cyberpunk_typewriter.glb` (1,466 KB)
- `typewriter-front.png`, `typewriter-back.png`
- `prop-letter.png`, `prop-confidential.png`, `prop-chapter.png`, `prop-notes.png`, `prop-paper-cascade.png`
- Original PNG versions of the converted WebP assets remain in `assets/` and `public/assets/`.

## Known Follow-Ups / Ideas
- Consider removing the unused PNG/GLB duplicates from `public/assets/` once confirmed not needed (reduces `dist/` size, does not affect initial page load).
- Optionally split `App.jsx` into smaller components (`TypewriterIntro`, `Hero`, `TeamGallery`, `SoundHud`).
- Revisit `Project_Idea.md` when ready to update content/theme.

## Change Log
- **2026-12-21 — React + Vite migration:** Converted standalone 4,175-line `index.html` into React 18 + Vite 6 with zero visual/behavioral changes; copied `assets/` to `public/assets/`.
- **2026-12-21 — Smooth scroll & jitter fixes:** Added `lenis`, synced with `gsap.ticker` + `ScrollTrigger`, switched to `scrub: true`, cached layout reads in `typewriterIntro.js`, increased transform/clipPath precision, deduplicated `origamiCanvas.js` renders, gated off-screen `teamGallery.js` WebGL loop, and removed continuous `drop-shadow` filter churn on `.bg-ship`.
- **2026-12-21 — Instant asset loading:** Converted all 10 active intro PNGs in `public/assets/` to WebP (`2,827.2 KB → 281.6 KB`, `-90.0%`), switched `App.jsx` and `styles.css` to `.webp` with `decoding="sync"`, added `<link rel="preload" as="image" type="image/webp">` tags in `index.html`, and created `PROJECT_CONTEXT.md`.
- **2026-12-21 — Frame-0 keys, props, and Three.js code-splitting:** Rendered all 30 `.tw-key` buttons directly in React JSX (instead of imperative `useEffect` creation), synced initial CSS transforms for `.desk-props` (`scale(0.86)`) and `.paper` (`translate3d(0, 62%, 0)`) with `p = 0` across desktop/tablet/mobile, and dynamically `import()`ed `origamiCanvas.js` (idle warm-up) and `teamGallery.js` (`IntersectionObserver` near `#teamSection`). Critical JS dropped `809.65 kB → 327.26 kB` (`-60%`), eliminating the 1–2s key/prop delay.
- **2026-12-21 — Zero external CDNs & instant self-hosted fonts:** Replaced Google Fonts & Font Awesome 6.5.2 CDNs with self-hosted `@fontsource` latin fonts (3 critical above-the-fold `.woff2` files preloaded from `public/fonts/` with `font-display: block`) and inline SVG icons. Zero external network requests on load.
- **2026-12-21 — Lighthouse polish & classroom maker-desk theme:** Added `public/robots.txt`, `public/favicon.svg`, and `<meta name="description">`; fixed `[aria-hidden]` focusable warnings (`tabIndex={-1}` on `.tw-key`, `inert` toggled on `#teamList` / `#teamPage`); generated responsive `800w`/`1200w` WebP typewriter assets with `srcSet` + `imagesrcset`; swapped the 7 antique raster props for lightweight inline-SVG classroom/maker-desk props + notebook grid CSS (above-the-fold images now `122.3 KB` desktop / `75.8 KB` mobile); moved Team Gallery fonts into `teamGallery.js`; switched critical `@font-face` to `font-display: swap`; deferred `origamiCanvas` warmup until first user interaction (`3.5s` fallback).
- **2026-12-21 — Bulletin sticky notes & pushpins:** Replaced the 6 plain floating `.bg-tech-chip` labels with 4 angled, uncongested pure-CSS sticky notes / ruled index card (fixed text overflow via `width: fit-content`, organic `rotate` angles kept intact during float sway), 2 origami planes, and 4 subtle low-opacity notebook ink doodles (curly arrow, lightbulb, `</>` brackets, sparkles), while removing duplicate inner sticky note and protractor for generous breathing room (`0` extra assets).
- **2026-12-22 — Single-source-of-truth plane trail, persistent zip props & native extending `"T"`:** Fixed all 7 flaws from user screenshots: (1–2) 3D plane world coords and tangent now project directly from `launchTrailPath.getPointAtLength()` (`M 500 500 C 605 390, 665 215, 700 0`) so the trail emerges from the plane's tail tip with zero drift; (3) removed pink/red origin dot; (4–5) eliminated duplicate overlapping seam strokes — ONE dotted classroom trail unzips from its start `(500, 500)` upward to `(700, 0)` and drops off; (6) split `.bg-space-tech` into `#bgSideLeft` / `#bgSideRight` at `z-index: 9` so bulletin sticky notes, doodles & corner planes persist and physically ride away on each zip curtain half; (7) rebuilt capital `T` in `Technovation` as a native-weight geometric stem + extending flat crossbar (`border-radius: 0`, `.sr-only` `T` for a11y) with unstretched `clip-path`-masked runway dashes that shrinks seamlessly into the actual `T` crossbar as the plane lands.
- **2026-12-22 — Smooth progressive V-unzip reveal & extended scroll pacing:** Extended `.intro-track` from `760vh` to `980vh` and rebalanced scroll phases so the zipper sequence spans `~211vh` (`p = 0.665 → 0.905`, >4× longer than the previous `~49.5vh`). Added staggered interlocking zipper teeth (`#zipTeethLeft` / `#zipTeethRight`) on kraft tape (`#zipTapeLeft` / `#zipTapeRight`) along the full S-curve (`#zipSeamPath`), an upgraded sculpted orange/ink slider carriage (`#zipCurvedTab`), progressive curved V-opening geometry (`updateProgressiveZipGeometry`) that peels open strictly behind the descending slider with peeled-edge cast shadows (`#zipShadowLeft` / `#zipShadowRight`), depth push-in on `.tv-shell` (`scale(0.962 → 1.0)` + early `is-revealed` peek inside the widening V-slit), and subtle optional Web Audio zipper tooth ticks (`playZipperTick`).
- **2026-12-22 — Lighthouse 100 polish (Performance, A11y, Best Practices, Agentic Browsing):** Fixed React 18 `fetchPriority` → `fetchpriority="high"` console error; generated `560w` mobile WebP typewriter variants (`28.30 KB` front / `6.31 KB` back), updated `srcSet` + `sizes` (`(max-width: 640px) 100vw, (max-width: 900px) 88vw, 940px`), and compressed `grain.webp` (`9.93 KB → 2.61 KB`); code-split `smoothScroll.js` + `typewriterIntro.js` (`gsap`, `ScrollTrigger`, `lenis`) out of the critical bundle (`343.17 kB → 183.38 kB`, `55.58 kB` gzip); upgraded `--tm-ink-60` and `--tm-chip-on` (`#b94204`) for WCAG AA contrast; added `public/llms.txt` and `public/.well-known/ard.json` (`<link rel="ard">`).
