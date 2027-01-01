import { startBootLoader } from './engine/appLoader.js';

const rootEl = document.getElementById('root');
const rawPath = typeof window !== 'undefined' ? window.location.pathname : '/';
const isAdminRoute = rawPath === '/admin' || rawPath.startsWith('/admin/');

const navEntry =
  typeof performance !== 'undefined' && typeof performance.getEntriesByType === 'function'
    ? performance.getEntriesByType('navigation')[0]
    : null;
const isReload =
  navEntry?.type === 'reload' ||
  (typeof performance !== 'undefined' && performance.navigation?.type === 1);

if (typeof window !== 'undefined' && !isAdminRoute) {
  if ('scrollRestoration' in window.history) {
    window.history.scrollRestoration = 'manual';
  }
  if (isReload) {
    if (typeof window.history?.replaceState === 'function') {
      window.history.replaceState(null, '', '/');
    }
    window.scrollTo(0, 0);
  }
}

if (typeof window !== 'undefined' && typeof window.history?.replaceState === 'function') {
  if (rawPath !== '/admin' && isAdminRoute) {
    window.history.replaceState(null, '', `/admin${window.location.hash || ''}`);
  } else if (rawPath !== '/' && !isAdminRoute && !isReload) {
    window.history.replaceState(null, '', `/${window.location.hash || ''}`);
  }
}

const hasDeepScroll =
  typeof window !== 'undefined' &&
  (Boolean(window.location.hash) || (navEntry?.type === 'back_forward' && window.scrollY > 4));

startBootLoader({ isAdmin: isAdminRoute, hasScrollBoot: hasDeepScroll });

let mounted = false;

const bootEvents = [
  'scroll',
  'wheel',
  'touchstart',
  'pointerdown',
  'click',
  'keydown',
  'hashchange',
];

function mountAdminApp() {
  if (mounted) return;
  mounted = true;
  if (rootEl) rootEl.replaceChildren();
  Promise.all([
    import('react'),
    import('react-dom/client'),
    import('./pages/AdminPage.jsx'),
  ]).then(([{ StrictMode, createElement }, { createRoot }, { default: AdminPage }]) => {
    createRoot(rootEl).render(createElement(StrictMode, null, createElement(AdminPage)));
    if (typeof window.__tvFinishRouteBoot === 'function') {
      window.__tvFinishRouteBoot();
    }
  });
}

function mountApp() {
  if (mounted) return;
  mounted = true;
  bootEvents.forEach((ev) => window.removeEventListener(ev, onFirstEvent));

  Promise.all([
    import('react'),
    import('react-dom/client'),
    import('./App.jsx'),
  ]).then(([{ StrictMode, createElement }, { createRoot, hydrateRoot }, { default: App }]) => {
    const tree = createElement(StrictMode, null, createElement(App));
    if (rootEl.hasChildNodes()) {
      hydrateRoot(rootEl, tree);
    } else {
      createRoot(rootEl).render(tree);
    }
  });
}

function onFirstEvent(e) {
  if (
    (e.type === 'pointerdown' || e.type === 'click') &&
    e.target &&
    typeof e.target.closest === 'function'
  ) {
    const btn = e.target.closest('#scrollCue, #soundToggle, a[href^="#"]');
    if (btn) window.__pendingClickEl = btn;
  }
  mountApp();
}

if (isAdminRoute) {
  mountAdminApp();
} else if (
  hasDeepScroll ||
  document.getElementById('arcRocketHero') ||
  document.getElementById('metallicReactorHero') ||
  document.getElementById('reactorHeroStage')
) {
  mountApp();
} else {
  bootEvents.forEach((ev) =>
    window.addEventListener(ev, onFirstEvent, { passive: true, once: true })
  );
}
