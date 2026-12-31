let activeToken = 0;
let delayTimer = 0;
let minHideTimer = 0;
let progressRaf = 0;
let seqTimers = [];
let visibleSince = 0;
let heroBootDispatched = false;
let heroReadyResolver = null;
let heroReadyPromise = null;

function getLoaderEl() {
  return typeof document !== 'undefined' ? document.getElementById('tvBootLoader') : null;
}

function clearSequenceTimers() {
  if (progressRaf) {
    cancelAnimationFrame(progressRaf);
    progressRaf = 0;
  }
  while (seqTimers.length) {
    window.clearTimeout(seqTimers.pop());
  }
}

function ensureHeroReadyPromise() {
  if (!heroReadyPromise) {
    heroReadyPromise = new Promise((resolve) => {
      heroReadyResolver = resolve;
    });
  }
  return heroReadyPromise;
}

export function signalHeroReady() {
  if (typeof heroReadyResolver === 'function') {
    const fn = heroReadyResolver;
    heroReadyResolver = null;
    fn();
  }
}

function dispatchHeroBootOnce() {
  if (heroBootDispatched || typeof window === 'undefined') return;
  heroBootDispatched = true;
  window.__tvHeroBooted = true;
  window.dispatchEvent(new CustomEvent('technovation:hero-boot'));
}

/**
 * Coordinates the minimal Lusion-inspired "T" morph loader (zero numbers):
 * 1. Smooth bar fills left -> right synced to fonts + WebGL hero readiness.
 * 2. At 100%, splits cleanly down the center & hinges into the architectural "T" (.is-morphing).
 * 3. Locks with a subtle icy-white/cool-blue technical glow + sheen sweep (.is-glowing).
 * 4. Exits with a soft iOS button-style scale + blur + fade dissolve (.is-ready) and triggers hero boot.
 */
export function startBootLoader({ isAdmin = false, hasScrollBoot = false } = {}) {
  if (typeof document === 'undefined') return;
  const root = getLoaderEl();
  if (!root) {
    dispatchHeroBootOnce();
    return;
  }

  // Deep-linked /admin or scrolled reload: skip choreographed morph, dissolve cleanly once hydrated
  if (isAdmin || hasScrollBoot) {
    const token = showDataLoader(0);
    window.__tvFinishRouteBoot = () => {
      hideDataLoader(token);
      dispatchHeroBootOnce();
      delete window.__tvFinishRouteBoot;
    };
    window.setTimeout(() => {
      if (typeof window.__tvFinishRouteBoot === 'function') {
        window.__tvFinishRouteBoot();
      }
    }, 2600);
    return;
  }

  const reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const token = ++activeToken;
  clearSequenceTimers();
  visibleSince = performance.now();
  root.classList.remove('is-ready', 'is-morphing', 'is-glowing', 'is-collapsing', 'is-iris-open');
  root.style.setProperty('--tv-load-p', '0');
  root.style.setProperty('--tv-iris-r', '-20px');

  let curP = 0;
  let assetsReady = false;
  let morphStarted = false;

  const easeInOutQuart = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);

  const startMorphExit = () => {
    if (morphStarted || token !== activeToken) return;
    morphStarted = true;
    root.style.setProperty('--tv-load-p', '1');

    if (reducedMotion) {
      root.classList.add('is-morphing', 'is-glowing', 'is-ready');
      dispatchHeroBootOnce();
      seqTimers.push(window.setTimeout(() => {
        if (token === activeToken && root.parentNode) root.remove();
      }, 120));
      return;
    }

    // Step 1: Hold full bar briefly so "Jai Saajan" reads clearly, then hinge mechanically into "T"
    seqTimers.push(window.setTimeout(() => {
      if (token !== activeToken) return;
      root.classList.add('is-morphing');

      // Step 2: Ignite subtle technical glow + CAD corner registration ticks + sheen sweep
      seqTimers.push(window.setTimeout(() => {
        if (token !== activeToken) return;
        root.classList.add('is-glowing');

        // Step 3: Collapse "T" cleanly inward into a crisp center optical spark
        seqTimers.push(window.setTimeout(() => {
          if (token !== activeToken) return;
          root.classList.add('is-collapsing');

          // Step 4: Expand razor-thin white optical iris straight onto the floating Arc Reactor!
          seqTimers.push(window.setTimeout(() => {
            if (token !== activeToken) return;
            root.classList.add('is-iris-open');
            visibleSince = 0;

            // Ignite reactor core right as the optical iris opens from dead center
            seqTimers.push(window.setTimeout(() => {
              if (token !== activeToken) return;
              dispatchHeroBootOnce();
            }, 90));

            const irisStart = performance.now();
            const irisDur = 860;
            const stepIris = (now) => {
              if (token !== activeToken) return;
              const u = Math.min(1, (now - irisStart) / irisDur);
              const eased = easeInOutQuart(u);
              const rPx = eased * Math.hypot(window.innerWidth, window.innerHeight) * 0.56;
              root.style.setProperty('--tv-iris-r', `${rPx.toFixed(1)}px`);
              if (u < 1) {
                progressRaf = requestAnimationFrame(stepIris);
              } else {
                progressRaf = 0;
                root.classList.add('is-ready');
                if (root.parentNode) root.remove();
              }
            };
            progressRaf = requestAnimationFrame(stepIris);
          }, 340));
        }, 560));
      }, 680));
    }, 440));
  };

  const tickProgress = (now) => {
    progressRaf = 0;
    if (token !== activeToken || morphStarted) return;
    const elapsed = (now - visibleSince) * 0.001;
    // Deliberate, unhurried sweep (~1.85s min) so the white bar & black "Jai Saajan" unveil gracefully
    const timeFill = Math.min(1, elapsed / 1.85);
    const easedTime = 1 - Math.pow(1 - timeFill, 2.2);
    const targetP = assetsReady ? easedTime : Math.min(0.88, easedTime * 0.92);
    curP += (targetP - curP) * (assetsReady ? 0.12 : 0.08);
    if (assetsReady && elapsed >= 1.90 && curP >= 0.985) {
      curP = 1;
      root.style.setProperty('--tv-load-p', '1');
      startMorphExit();
      return;
    }
    root.style.setProperty('--tv-load-p', curP.toFixed(4));
    progressRaf = requestAnimationFrame(tickProgress);
  };
  progressRaf = requestAnimationFrame(tickProgress);

  const fontPromise =
    document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  const readyPromise = ensureHeroReadyPromise();

  Promise.all([fontPromise, readyPromise]).then(() => {
    assetsReady = true;
  });

  // Safety cap raised to 6.5s so slow GPUs finish compiling behind the loader instead of revealing an empty black screen
  seqTimers.push(window.setTimeout(() => {
    assetsReady = true;
  }, 6500));
}

/**
 * Shows the minimal loader if an async operation stays pending past `delayMs`.
 */
export function showDataLoader(delayMs = 160) {
  if (typeof document === 'undefined') return 0;
  const token = ++activeToken;
  window.clearTimeout(delayTimer);
  window.clearTimeout(minHideTimer);
  clearSequenceTimers();

  const reveal = () => {
    if (token !== activeToken) return;
    const root = getLoaderEl();
    if (!root) return;
    visibleSince = performance.now();
    root.style.setProperty('--tv-load-p', '0.68');
    root.classList.remove('is-ready', 'is-morphing', 'is-glowing');
  };

  if (delayMs > 0) {
    delayTimer = window.setTimeout(reveal, delayMs);
  } else {
    reveal();
  }
  return token;
}

export function hideDataLoader(token, { minMs = 260, onDismiss } = {}) {
  if (typeof document === 'undefined') return;
  if (token !== undefined && token !== activeToken) return;
  activeToken++;
  window.clearTimeout(delayTimer);
  clearSequenceTimers();

  const root = getLoaderEl();
  if (!root || root.classList.contains('is-ready')) {
    if (typeof onDismiss === 'function') onDismiss();
    return;
  }

  const elapsed = visibleSince ? performance.now() - visibleSince : minMs;
  const remaining = Math.max(0, minMs - elapsed);
  const dismiss = () => {
    root.style.setProperty('--tv-load-p', '1');
    root.classList.add('is-morphing', 'is-glowing');
    seqTimers.push(window.setTimeout(() => {
      root.classList.add('is-ready');
      visibleSince = 0;
      if (typeof onDismiss === 'function') {
        requestAnimationFrame(onDismiss);
      }
    }, 240));
  };

  if (remaining > 16) {
    minHideTimer = window.setTimeout(dismiss, remaining);
  } else {
    dismiss();
  }
}
