const rootEl = document.getElementById('root');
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

if (window.scrollY > 4 || window.location.hash) {
  mountApp();
} else {
  bootEvents.forEach((ev) =>
    window.addEventListener(ev, onFirstEvent, { passive: true, once: true })
  );
}
