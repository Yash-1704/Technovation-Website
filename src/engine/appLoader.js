let activeToken = 0;
let delayTimer = 0;
let minHideTimer = 0;
let visibleSince = 0;
let heroBootDispatched = false;
let heroReadyResolver = null;
let heroReadyPromise = null;

function getLoaderEl() {
  return typeof document !== 'undefined' ? document.getElementById('tvBootLoader') : null;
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
 * Coordinates the minimal monochrome dark-metallic loader overlay.
 * On `/`, keeps the screen calmly veiled until fonts & 3D Mk-I reactor compile
 * (with a tight 1800ms safety cap and 420ms minimum beat so the reveal never flashes),
 * then emits `technovation:hero-boot` so the cold-dark -> ignition -> ring-flicker
 * power-on sequence always runs cleanly from frame 0.
 */
export function startBootLoader({ isAdmin = false, hasScrollBoot = false } = {}) {
  if (typeof document === 'undefined') return;
  const root = getLoaderEl();
  if (!root) {
    dispatchHeroBootOnce();
    return;
  }

  // Deep-linked /admin or scrolled reload: hide loader cleanly once hydration finishes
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

  // Standard `/` arrival: loader starts visible in index.html so WebGL compiles behind it cleanly
  const token = ++activeToken;
  visibleSince = performance.now();
  root.classList.remove('is-ready');

  const fontPromise =
    document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  const readyPromise = ensureHeroReadyPromise();

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    hideDataLoader(token, { minMs: 420, onDismiss: dispatchHeroBootOnce });
  };

  Promise.all([fontPromise, readyPromise]).then(finish);
  // Safety cap so slow GPUs or headless environments never hang
  window.setTimeout(finish, 2800);
}

/**
 * Shows the minimal monochrome loader if an async operation stays pending past `delayMs`.
 */
export function showDataLoader(delayMs = 160) {
  if (typeof document === 'undefined') return 0;
  const token = ++activeToken;
  window.clearTimeout(delayTimer);
  window.clearTimeout(minHideTimer);

  const reveal = () => {
    if (token !== activeToken) return;
    const root = getLoaderEl();
    if (!root) return;
    visibleSince = performance.now();
    root.classList.remove('is-ready');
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

  const root = getLoaderEl();
  if (!root || root.classList.contains('is-ready')) {
    if (typeof onDismiss === 'function') onDismiss();
    return;
  }

  const elapsed = visibleSince ? performance.now() - visibleSince : minMs;
  const remaining = Math.max(0, minMs - elapsed);
  const dismiss = () => {
    root.classList.add('is-ready');
    visibleSince = 0;
    if (typeof onDismiss === 'function') {
      // Trigger cold-boot hero right as the loader opens up (instant cinematic handoff)
      requestAnimationFrame(onDismiss);
    }
  };

  if (remaining > 16) {
    minHideTimer = window.setTimeout(dismiss, remaining);
  } else {
    dismiss();
  }
}
