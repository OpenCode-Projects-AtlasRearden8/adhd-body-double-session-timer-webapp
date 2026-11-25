import assert from "node:assert/strict";
import test from "node:test";
import {
  addSession,
  clearSessions,
  isSameLocalDay,
  MAX_STORED_SESSIONS,
  normalizeSession,
  readSessions,
  SESSION_STORAGE_KEY,
  summarizeDay,
} from "../src/sessions.js";

function createMemoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));

  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
    dump(key) {
      return values.get(key);
    },
  };
}

function makeSession(overrides = {}) {
  return {
    task: "Outline the first paragraph",
    firstStep: "Open the document",
    plannedMinutes: 10,
    focusedSeconds: 600,
    completed: true,
    completedAt: "2026-11-25T14:00:00.000Z",
    ...overrides,
  };
}

test("addSession stores a normalized session and reads it back", () => {
  const storage = createMemoryStorage();
  const result = addSession(
    makeSession({
      task: "  Write   the opening line  ",
      firstStep: "  Open   the doc ",
      focusedSeconds: 420,
      completed: false,
    }),
    storage,
  );

  const sessions = readSessions(storage);
  assert.equal(result.saved, true);
  assert.equal(result.session.task, "Write the opening line");
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].task, "Write the opening line");
  assert.equal(sessions[0].firstStep, "Open the doc");
  assert.equal(sessions[0].focusedSeconds, 420);
  assert.equal(sessions[0].completed, false);
  assert.ok(sessions[0].id);
});

test("new sessions are stored newest first", () => {
  const storage = createMemoryStorage();

  addSession(makeSession({ task: "First task" }), storage);
  addSession(makeSession({ task: "Second task" }), storage);

  const sessions = readSessions(storage);
  assert.deepEqual(
    sessions.map((session) => session.task),
    ["Second task", "First task"],
  );
});

test("the session log is capped at the maximum size", () => {
  const storage = createMemoryStorage();

  for (let index = 0; index < MAX_STORED_SESSIONS + 5; index += 1) {
    addSession(makeSession({ task: `Task ${index}` }), storage);
  }

  const sessions = readSessions(storage);
  assert.equal(sessions.length, MAX_STORED_SESSIONS);
  assert.equal(sessions[0].task, `Task ${MAX_STORED_SESSIONS + 4}`);
});

test("invalid stored data is ignored safely", () => {
  const corrupt = createMemoryStorage({
    [SESSION_STORAGE_KEY]: "{not-json",
  });
  assert.deepEqual(readSessions(corrupt), []);

  const notArray = createMemoryStorage({
    [SESSION_STORAGE_KEY]: JSON.stringify({ task: "Nope" }),
  });
  assert.deepEqual(readSessions(notArray), []);

  const mixed = createMemoryStorage({
    [SESSION_STORAGE_KEY]: JSON.stringify([
      makeSession({ task: "" }),
      makeSession({ task: "Keep me" }),
      null,
      "not a session",
    ]),
  });

  const sessions = readSessions(mixed);
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].task, "Keep me");
});

test("normalizeSession clamps numbers and rejects empty tasks", () => {
  assert.equal(normalizeSession(null), null);
  assert.equal(normalizeSession({ task: "   " }), null);

  const normalized = normalizeSession(
    makeSession({
      task: "A task",
      plannedMinutes: 9999,
      focusedSeconds: -50,
      completedAt: "not a date",
    }),
  );

  assert.equal(normalized.plannedMinutes, 180);
  assert.equal(normalized.focusedSeconds, 0);
  assert.notEqual(normalized.completedAt, "not a date");
  assert.equal(Number.isNaN(new Date(normalized.completedAt).getTime()), false);
});

test("clearing sessions removes only the app log", () => {
  const storage = createMemoryStorage();
  addSession(makeSession(), storage);
  storage.setItem("unrelated", "value");

  clearSessions(storage);

  assert.deepEqual(readSessions(storage), []);
  assert.equal(storage.dump("unrelated"), "value");
});

test("storage failures degrade without throwing", () => {
  const brokenStorage = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
    removeItem() {
      throw new Error("blocked");
    },
  };

  assert.deepEqual(readSessions(brokenStorage), []);
  assert.equal(addSession(makeSession(), brokenStorage).saved, false);
  assert.equal(addSession(makeSession(), null).saved, false);
  assert.doesNotThrow(() => clearSessions(brokenStorage));
});

test("an invalid session is not reported as saved", () => {
  const storage = createMemoryStorage();
  const result = addSession(makeSession({ task: "   " }), storage);

  assert.equal(result.session, null);
  assert.equal(result.saved, false);
  assert.deepEqual(readSessions(storage), []);
});

test("summarizeDay includes only sessions from the local reference day", () => {
  const reference = new Date(2026, 10, 25, 12, 0, 0);
  const todayMorning = new Date(2026, 10, 25, 9, 15, 0).toISOString();
  const todayEvening = new Date(2026, 10, 25, 18, 45, 0).toISOString();
  const yesterday = new Date(2026, 10, 24, 20, 0, 0).toISOString();

  const sessions = [
    makeSession({
      task: "Today one",
      completedAt: todayMorning,
      focusedSeconds: 300,
    }),
    makeSession({
      task: "Today two",
      completedAt: todayEvening,
      focusedSeconds: 600,
      completed: false,
    }),
    makeSession({
      task: "Yesterday",
      completedAt: yesterday,
      focusedSeconds: 900,
    }),
  ];

  const summary = summarizeDay(sessions, reference);
  assert.equal(summary.count, 2);
  assert.equal(summary.completedCount, 1);
  assert.equal(summary.focusedSeconds, 900);
  assert.equal(isSameLocalDay(new Date(todayMorning), reference), true);
  assert.equal(isSameLocalDay(new Date(yesterday), reference), false);
  assert.equal(isSameLocalDay(new Date("invalid"), reference), false);
});
