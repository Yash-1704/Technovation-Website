let activeToken = 0;
let delayTimer = 0;
let minHideTimer = 0;
let visibleSince = 0;

function getLoaderEl() {
  return typeof document !== 'undefined' ? document.getElementById('tvBootLoader') : null;
}

function waitCriticalHeroImage() {
  const img = document.querySelector('.tw-front');
  if (!img) return Promise.resolve();
  if (img.complete && img.naturalWidth > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      img.removeEventListener('load', done);
      img.removeEventListener('error', done);
      resolve();
    };
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  });
}

/**
 * Only displays the overlay when genuine initial resource/route loading
 * exceeds the grace window (`180ms` on `/`, `80ms` on `/admin`), so fast
 * cached visits render directly with zero unnecessary loading interruption.
 */
export function startBootLoader({ isAdmin = false, hasScrollBoot = false } = {}) {
  if (typeof document === 'undefined') return;
  const root = getLoaderEl();
  if (!root) return;

  // For deep-scrolled reloads or /admin route hydration, cover immediately so unsettled layouts never bleed through
  const token = showDataLoader(isAdmin || hasScrollBoot ? 0 : 180);

  if (isAdmin || hasScrollBoot) {
    window.__tvFinishRouteBoot = () => {
      hideDataLoader(token);
      delete window.__tvFinishRouteBoot;
    };
    window.setTimeout(() => {
      if (typeof window.__tvFinishRouteBoot === 'function') {
        window.__tvFinishRouteBoot();
      }
    }, 3000);
    return;
  }

  const fontPromise =
    document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  const finish = () => hideDataLoader(token);

  Promise.all([fontPromise, waitCriticalHeroImage()]).then(finish);
  window.setTimeout(finish, 2600);
}

/**
 * Shows the compact Arc Reactor overlay if an async operation stays pending
 * past `delayMs` (defaults to `160ms` so fast local reads never flash).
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

export function hideDataLoader(token) {
  if (typeof document === 'undefined') return;
  if (token !== undefined && token !== activeToken) return;
  activeToken++;
  window.clearTimeout(delayTimer);

  const root = getLoaderEl();
  if (!root || root.classList.contains('is-ready')) return;

  // Avoid sub-260ms flicker only if the loader already became visible
  const elapsed = visibleSince ? performance.now() - visibleSince : 300;
  const remaining = Math.max(0, 260 - elapsed);
  const dismiss = () => {
    root.classList.add('is-ready');
    visibleSince = 0;
  };

  if (remaining > 16) {
    minHideTimer = window.setTimeout(dismiss, remaining);
  } else {
    dismiss();
  }
}
