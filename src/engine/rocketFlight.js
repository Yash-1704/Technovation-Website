import { clamp, smoothstep } from '../utils/device.js';

export const FULL_HYPERDRIVE = 0.50;
// The bank adds about 0.68s before the wordmark clears its visibility threshold.
const CRUISE_SECONDS = 1.7;
const TURN_START = 0.52;
export const WORDMARK_START = 0.56;
const EXIT_END = 0.64;
const RETURN_START = 0.715;
const APPROACH_END = 0.85;

// Keep the existing scroll curve before and after the cruise. Stretch just
// the part of its clock where the ship is flying straight at full speed.
const easeScroll = u => 0.45 * u + 0.55 * (1 - (1 - u) ** 2);
const scrollTime = p => (1.55 - Math.sqrt(1.55 ** 2 - 2.2 * p)) / 1.1;

export function createFlightTimeline(start, end, durationMs) {
  if (end <= start || start >= TURN_START || end <= FULL_HYPERDRIVE) {
    return ms => easeScroll(clamp(ms / durationMs, 0, 1));
  }
  const from = Math.max(start, FULL_HYPERDRIVE);
  const to = Math.min(end, TURN_START);
  const beginMs = scrollTime((from - start) / (end - start)) * durationMs;
  const finishMs = scrollTime((to - start) / (end - start)) * durationMs;
  const cruiseMs = 1000 * CRUISE_SECONDS * (to - from) / (TURN_START - FULL_HYPERDRIVE);
  const extraMs = Math.max(0, cruiseMs - (finishMs - beginMs));
  return (ms) => {
    const fraction = clamp((ms - beginMs) / cruiseMs, 0, 1);
    return easeScroll(clamp((ms - fraction * extraMs) / durationMs, 0, 1));
  };
}

export function hyperdriveStrength(p) {
  return smoothstep(0.43, FULL_HYPERDRIVE, p) * (1 - smoothstep(0.61, 0.67, p));
}

export function flightApproach(p) {
  // Lead with the nose. Spread the bank and acceleration over the original
  // exit window, keeping the change of heading entirely offscreen.
  const turn = smoothstep(TURN_START, 0.595, p);
  const exit = smoothstep(0.56, EXIT_END, p) ** 1.5;
  const hidden = p >= EXIT_END && p < RETURN_START;
  const returning = p >= RETURN_START;
  const t = clamp((p - RETURN_START) / (APPROACH_END - RETURN_START), 0, 1);
  const glide = 1 - (1 - t) ** 4;
  return { turn, exit, hidden, returning, glide };
}

export function advanceFlightProgress(current, target, dt, reducedMotion) {
  const maxStep = dt * 0.58;
  // A fast scroll can leave the target far ahead after the cruise. Don't let
  // the ship catch up in a single burst through braking and the turn.
  const approaching = !reducedMotion && current >= TURN_START && current < 0.945;
  // Match the original 11% damping at 60 Hz, even on slower displays.
  const damping = 1 - 0.89 ** (60 * dt);
  const step = clamp((target - current) * damping, -maxStep, approaching ? dt * 0.075 : maxStep);
  let next = current + step;

  // Keep the ship moving through the star tunnel even on a fast flick.
  // Slower scrolling and rewinding stay under the visitor's control.
  if (!reducedMotion && next > FULL_HYPERDRIVE && current < TURN_START) {
    const cruiseStep = dt * (TURN_START - FULL_HYPERDRIVE) / CRUISE_SECONDS;
    next = Math.min(next, Math.max(current, FULL_HYPERDRIVE) + cruiseStep);
  }
  return Math.abs(target - next) < 0.0004 ? target : next;
}
