// Keep in sync with the section media queries. The pinned scenes need
// room for both the controls and the content, including after rotation.
export const PINNED_LAYOUT = '(width > 1024px) and (height > 640px)';

export function usesStackedSections() {
  return !window.matchMedia(PINNED_LAYOUT).matches;
}
