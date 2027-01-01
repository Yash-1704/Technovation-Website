import { usesStackedSections } from './sectionLayout.js';

// Use the stationary scroll tracks as anchors. About and Domains share a
// positioned parent, and their sticky sections move relative to their tracks.
const routes = new Map([
  ['#introTrack', 'introTrack'],
  ['#mainSite', 'introTrack'],
  ['#aboutSection', 'aboutTrack'],
  ['#departmentsSection', 'deptTrack'],
  ['#projectsSection', 'projectsTrack'],
  ['#legacySection', 'legacyTrack'],
  ['#teamSection', 'teamTrack'],
  ['#siteFooter', 'siteFooter'],
  ['#footerContact', 'footerContact'],
]);

// The same order drives navigation and scroll restoration after a resize.
const sections = ['#introTrack', '#aboutSection', '#departmentsSection', '#projectsSection', '#legacySection', '#teamSection', '#siteFooter'];

// The header and rail track the same stationary anchors. Read layout on
// resize, so their scroll handlers do not force layout after GSAP writes.
export function observeTrackPositions(elements, onChange) {
  const tops = new Map();
  const tracks = [...new Set(elements.filter(Boolean))];
  const measure = () => {
    const y = window.scrollY;
    for (const track of tracks) tops.set(track, y + track.getBoundingClientRect().top);
  };
  measure();
  const observer = new ResizeObserver(() => {
    measure();
    onChange();
  });
  for (const track of tracks) observer.observe(track);
  return {
    top: el => (tops.get(el) ?? Infinity) - window.scrollY,
    measure,
    disconnect: () => observer.disconnect(),
  };
}

export function sectionTarget(hash, homeY, reducedMotion) {
  const id = routes.get(hash);
  if (!id) return null;
  if (id === 'introTrack') return homeY;
  const track = document.getElementById(id);
  const section = document.getElementById(hash.slice(1));
  const el = reducedMotion && id === 'aboutTrack' ? section : track || section;
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight;
  let offset = 0;
  if (id === 'aboutTrack' && !reducedMotion && track) {
    offset = Math.max(vh, rect.height - vh) * 0.40;
  } else if (id === 'footerContact') {
    offset = -68;
  } else if (!usesStackedSections()) {
    // Stacked sections already have enough padding to clear the header.
    if (id === 'deptTrack') offset = 16;
    if (id === 'projectsTrack' || id === 'legacyTrack') offset = vh * 0.18;
  }
  return Math.max(0, Math.round(window.scrollY + rect.top + offset));
}

// Ease between adjacent sections. Team always skips the scroll, even
// from Events, so the archive doesn't cycle through its entire deck.
export function sectionScrollDuration(hash, targetY) {
  if (hash === '#teamSection') return 0;
  const destination = sections.indexOf(hash === '#mainSite' ? '#introTrack' : hash === '#footerContact' ? '#siteFooter' : hash);
  if (destination < 0) return 0;

  // Match the navbar's active-section probe, even after manual scrolling.
  const vh = Math.max(1, window.innerHeight);
  const probe = vh * 0.36;
  let current = 0;
  for (let i = 1; i < sections.length; i++) {
    const track = document.getElementById(routes.get(sections[i]));
    if (track && track.getBoundingClientRect().top <= probe) current = i;
  }
  if (Math.abs(current - destination) !== 1) return 0;
  const screens = Math.abs(targetY - window.scrollY) / vh;
  return Math.min(2, 0.85 + screens * 0.34);
}

// Width changes can move a section by thousands of pixels because the
// intro and pinned tracks are measured in viewport heights. Remember
// progress between destinations, including manual scrolling between links.
export function sectionStops(homeY, reducedMotion) {
  const stops = sections.map(hash => sectionTarget(hash, homeY, reducedMotion));
  stops.push(document.documentElement.scrollHeight - window.innerHeight);
  return stops;
}

export function remapScroll(y, before, after) {
  if (y < before[0] - 2) return null; // An in-progress flight owns its scroll.
  for (let i = 1; i < before.length; i++) {
    if (y > before[i]) continue;
    const progress = Math.max(0, y - before[i - 1]) / Math.max(1, before[i] - before[i - 1]);
    return Math.round(after[i - 1] + (after[i] - after[i - 1]) * progress);
  }
  return after.at(-1);
}
