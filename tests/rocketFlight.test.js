import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceFlightProgress,
  createFlightTimeline,
  flightApproach,
  hyperdriveStrength,
  FULL_HYPERDRIVE,
  WORDMARK_START,
} from '../src/engine/rocketFlight.js';
import { smoothstep } from '../src/utils/device.js';

test('the deployed bank leads the right exit, with streaks and a hidden reversal', () => {
  let previous = flightApproach(0);
  for (let i = 0; i <= 1000; i++) {
    const p = i / 1000;
    const pose = flightApproach(p);
    const { turn, exit, hidden, returning, glide } = pose;
    assert.ok(turn >= previous.turn && exit >= previous.exit && glide >= previous.glide);
    if (p >= 0.50 && p <= 0.61) assert.equal(hyperdriveStrength(p), 1);
    if (p <= 0.52) assert.equal(turn, 0);
    if (exit > 0) assert.ok(turn >= 0.5);
    assert.equal(hidden, p >= 0.64 && p < 0.715);
    assert.equal(returning, p >= 0.715);
    if (hidden) assert.equal(exit, 1);
    if (p >= 0.85) assert.equal(glide, 1);
    previous = pose;
  }
});

for (const mode of ['enter', 'fast scroll']) {
  test(mode + ' preserves the cruise and smooth return at different frame rates', () => {
    const timeline = createFlightTimeline(0, 1, 14000);
    for (const fps of [10, 20, 30, 60, 120, 144]) {
      let p = 0;
      let cruise, visible, turn, hidden, returning, docked;
      for (let frame = 0; frame < 17 * fps; frame++) {
        const t = frame / fps;
        const target = mode === 'enter' ? timeline(t * 1000) : 1;
        p = advanceFlightProgress(p, target, 1 / fps, false);
        const pose = flightApproach(p);
        if (p >= FULL_HYPERDRIVE) cruise ??= t;
        if (smoothstep(WORDMARK_START, 0.74, p) > 0.01) visible ??= t;
        if (pose.turn > 0) turn ??= t;
        if (pose.hidden) hidden ??= t;
        if (pose.returning) returning ??= t;
        if (pose.glide === 1) docked ??= t;
      }
      assert.ok(Math.abs(turn - cruise - 1.7) <= 1 / fps + 1e-6);
      assert.ok(visible - cruise >= 1.2 && visible - cruise <= 2.4 + 1 / fps);
      assert.ok(hidden - turn >= 1.4);
      assert.ok(returning - hidden >= 0.85);
      assert.ok(docked - returning >= 1.6);
      assert.equal(p, 1);
    }
  });
}

test('the launch and reverse scroll retain their original timing', () => {
  const forward = createFlightTimeline(0, 1, 14000);
  const reverse = createFlightTimeline(1, 0, 14000);
  const resumed = createFlightTimeline(0.51, 1, 6860);
  assert.equal(forward(3500), reverse(3500));
  assert.ok(forward(14000) < 1);
  assert.equal(forward(15500), 1);
  assert.equal(reverse(14000), 1);
  assert.ok(Math.abs(0.51 + 0.49 * resumed(850) - 0.52) < 1e-6);
});

test('cruise does not force motion on pause, rewind or reduced motion', () => {
  const p = 0.51;
  assert.equal(advanceFlightProgress(p, p, 1 / 60, false), p);
  assert.equal(advanceFlightProgress(p, 0, 1 / 60, false), p - 0.58 / 60);
  assert.equal(advanceFlightProgress(p, 1, 1 / 60, true), p + 0.58 / 60);
});
