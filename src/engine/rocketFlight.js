import { clamp } from '../utils/device.js';

const FULL_HYPERDRIVE = 0.50;
const CRUISE_SECONDS = 0.55;
export const WORDMARK_START = 0.56;

export function advanceFlightProgress(current, target, dt, reducedMotion) {
  const maxStep = dt * 0.58;
  const step = clamp((target - current) * 0.11, -maxStep, maxStep);
  let next = current + step;

  // Keep the ship moving through the star tunnel even on a fast flick.
  // Slower scrolling and rewinding stay under the visitor's control.
  if (!reducedMotion && next > FULL_HYPERDRIVE && current < WORDMARK_START) {
    const cruiseStep = dt * (WORDMARK_START - FULL_HYPERDRIVE) / CRUISE_SECONDS;
    next = Math.min(next, Math.max(current, FULL_HYPERDRIVE) + cruiseStep);
  }
  return Math.abs(target - next) < 0.0004 ? target : next;
}
