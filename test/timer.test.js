import assert from "node:assert/strict";
import test from "node:test";
import { CountdownTimer, formatTime, TIMER_STATE } from "../src/timer.js";

function createClock(start = 1_000_000) {
  let current = start;

  return {
    now: () => current,
    advance(ms) {
      current += ms;
    },
  };
}

test("a new timer is idle with its full duration remaining", () => {
  const clock = createClock();
  const timer = new CountdownTimer(10_000, { now: clock.now });
  const snapshot = timer.getSnapshot();

  assert.equal(timer.state, TIMER_STATE.IDLE);
  assert.equal(snapshot.state, TIMER_STATE.IDLE);
  assert.equal(snapshot.remainingMs, 10_000);
  assert.equal(snapshot.elapsedMs, 0);
  assert.equal(snapshot.progress, 0);
  assert.equal(snapshot.isComplete, false);
});

test("start and tick track elapsed time and progress", () => {
  const clock = createClock();
  const timer = new CountdownTimer(10_000, { now: clock.now });

  timer.start();
  clock.advance(2_500);
  const snapshot = timer.tick();

  assert.equal(snapshot.state, TIMER_STATE.RUNNING);
  assert.equal(snapshot.remainingMs, 7_500);
  assert.equal(snapshot.elapsedMs, 2_500);
  assert.equal(snapshot.progress, 0.25);
});

test("pause freezes the clock and resume continues from the same point", () => {
  const clock = createClock();
  const timer = new CountdownTimer(20_000, { now: clock.now });

  timer.start();
  clock.advance(4_000);
  timer.tick();

  const paused = timer.pause();
  assert.equal(paused.state, TIMER_STATE.PAUSED);
  assert.equal(paused.remainingMs, 16_000);

  clock.advance(30_000);
  assert.equal(timer.tick().remainingMs, 16_000);
  assert.equal(timer.state, TIMER_STATE.PAUSED);

  timer.resume();
  clock.advance(6_000);
  const running = timer.tick();

  assert.equal(running.state, TIMER_STATE.RUNNING);
  assert.equal(running.remainingMs, 10_000);
  assert.equal(running.progress, 0.5);
});

test("pausing at the exact end completes the timer", () => {
  const clock = createClock();
  const timer = new CountdownTimer(5_000, { now: clock.now });

  timer.start();
  clock.advance(5_000);
  const snapshot = timer.pause();

  assert.equal(snapshot.state, TIMER_STATE.COMPLETE);
  assert.equal(snapshot.remainingMs, 0);
  assert.equal(snapshot.progress, 1);
});

test("a timer clamps at zero and completes", () => {
  const clock = createClock();
  const timer = new CountdownTimer(3_000, { now: clock.now });

  timer.start();
  clock.advance(8_000);
  const snapshot = timer.tick();

  assert.equal(snapshot.state, TIMER_STATE.COMPLETE);
  assert.equal(snapshot.isComplete, true);
  assert.equal(snapshot.remainingMs, 0);
  assert.equal(snapshot.elapsedMs, 3_000);
  assert.equal(snapshot.progress, 1);

  clock.advance(50_000);
  const afterCompletion = timer.tick();
  assert.equal(afterCompletion.state, TIMER_STATE.COMPLETE);
  assert.equal(afterCompletion.remainingMs, 0);
});

test("a long background gap is applied without losing time", () => {
  const clock = createClock();
  const timer = new CountdownTimer(60_000, { now: clock.now });

  timer.start();
  clock.advance(41_250);
  const snapshot = timer.tick();

  assert.equal(snapshot.remainingMs, 18_750);
  assert.equal(formatTime(snapshot.remainingMs), "00:19");
});

test("start is idempotent while running and cannot revive a completed timer", () => {
  const clock = createClock();
  const timer = new CountdownTimer(2_000, { now: clock.now });

  timer.start();
  clock.advance(1_000);
  const secondStart = timer.start();
  assert.equal(secondStart.remainingMs, 2_000);

  timer.tick();
  clock.advance(1_000);
  timer.tick();
  assert.equal(timer.state, TIMER_STATE.COMPLETE);

  const restarted = timer.start();
  assert.equal(restarted.state, TIMER_STATE.COMPLETE);
  assert.equal(restarted.remainingMs, 0);
});

test("invalid durations are rejected", () => {
  assert.throws(() => new CountdownTimer(0), RangeError);
  assert.throws(() => new CountdownTimer(-1), RangeError);
  assert.throws(() => new CountdownTimer(Number.NaN), RangeError);
});

test("formatTime rounds up partial seconds and handles invalid input", () => {
  assert.equal(formatTime(0), "00:00");
  assert.equal(formatTime(-500), "00:00");
  assert.equal(formatTime(Number.NaN), "00:00");
  assert.equal(formatTime(1), "00:01");
  assert.equal(formatTime(999), "00:01");
  assert.equal(formatTime(1_000), "00:01");
  assert.equal(formatTime(59_001), "01:00");
  assert.equal(formatTime(60_000), "01:00");
  assert.equal(formatTime(600_000), "10:00");
  assert.equal(formatTime(1_500_000), "25:00");
});
