/**
 * Shared device capability detection and easing helpers.
 */

export function isLowEndDevice() {
  if (typeof window === 'undefined') return false;
  const saveData =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.connection && navigator.connection.saveData);
  return (
    saveData ||
    window.innerWidth <= 768 ||
    (typeof navigator !== 'undefined' && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
    (typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4)
  );
}

export function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeInOutSine(t) {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}
