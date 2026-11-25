export const SESSION_STORAGE_KEY = "soft-sprint.sessions.v1";
export const MAX_STORED_SESSIONS = 40;

const MAX_TASK_LENGTH = 140;
const MAX_STEP_LENGTH = 180;
const MAX_PLANNED_MINUTES = 180;

function getDefaultStorage() {
  try {
    return typeof globalThis !== "undefined" ? globalThis.localStorage : null;
  } catch {
    return null;
  }
}

function makeSessionId() {
  try {
    if (globalThis.crypto?.randomUUID) {
      return globalThis.crypto.randomUUID();
    }
  } catch {
  }

  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function cleanText(value, maxLength) {
  if (typeof value !== "string") {
    return "";
  }

  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function clampInteger(value, minimum, maximum, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.min(maximum, Math.max(minimum, Math.round(number)));
}

function validDateOrFallback(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString();
  }

  return date.toISOString();
}

export function normalizeSession(session) {
  if (!session || typeof session !== "object") {
    return null;
  }

  const task = cleanText(session.task, MAX_TASK_LENGTH);
  if (!task) {
    return null;
  }

  const plannedMinutes = clampInteger(
    session.plannedMinutes,
    1,
    MAX_PLANNED_MINUTES,
    10,
  );
  const focusedSeconds = clampInteger(
    session.focusedSeconds,
    0,
    plannedMinutes * 60,
    0,
  );

  return {
    id:
      typeof session.id === "string" && session.id
        ? session.id.slice(0, 100)
        : makeSessionId(),
    task,
    firstStep: cleanText(session.firstStep, MAX_STEP_LENGTH),
    plannedMinutes,
    focusedSeconds,
    completed: Boolean(session.completed),
    completedAt: validDateOrFallback(session.completedAt),
  };
}

export function readSessions(storage = getDefaultStorage()) {
  if (!storage) {
    return [];
  }

  let rawValue;
  try {
    rawValue = storage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return [];
  }

  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((session) => normalizeSession(session))
      .filter(Boolean)
      .slice(0, MAX_STORED_SESSIONS);
  } catch {
    return [];
  }
}

export function addSession(session, storage = getDefaultStorage()) {
  const normalized = normalizeSession(session);
  const existing = readSessions(storage);

  if (!normalized) {
    return { session: null, saved: false };
  }

  const nextSessions = [normalized, ...existing].slice(
    0,
    MAX_STORED_SESSIONS,
  );

  if (!storage) {
    return { session: normalized, saved: false };
  }

  try {
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSessions));
    return { session: normalized, saved: true };
  } catch {
    return { session: normalized, saved: false };
  }
}

export function clearSessions(storage = getDefaultStorage()) {
  if (!storage) {
    return;
  }

  try {
    storage.removeItem(SESSION_STORAGE_KEY);
  } catch {
  }
}

export function isSameLocalDay(date, reference = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return false;
  }

  return (
    date.getFullYear() === reference.getFullYear() &&
    date.getMonth() === reference.getMonth() &&
    date.getDate() === reference.getDate()
  );
}

export function summarizeDay(sessions, reference = new Date()) {
  const todaysSessions = sessions.filter((session) =>
    isSameLocalDay(new Date(session.completedAt), reference),
  );

  return {
    count: todaysSessions.length,
    completedCount: todaysSessions.filter((session) => session.completed)
      .length,
    focusedSeconds: todaysSessions.reduce(
      (total, session) => total + session.focusedSeconds,
      0,
    ),
  };
}
