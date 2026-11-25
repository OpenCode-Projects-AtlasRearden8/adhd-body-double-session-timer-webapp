import { CountdownTimer, formatTime, TIMER_STATE } from "./timer.js";
import {
  addSession,
  clearSessions,
  isSameLocalDay,
  readSessions,
  SESSION_STORAGE_KEY,
  summarizeDay,
} from "./sessions.js";
import { playSoftChime, primeAudio } from "./chime.js";

const WARMUP_DURATION_MS = 60_000;
const SOUND_STORAGE_KEY = "soft-sprint.sound.v1";
const DURATION_OPTIONS = [5, 10, 15, 25];

const byId = (id) => {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing element #${id}`);
  }

  return element;
};

const screens = new Map(
  [...document.querySelectorAll("[data-screen]")].map((element) => [
    element.dataset.screen,
    element,
  ]),
);

const brandHome = byId("brand-home");
const soundToggle = byId("sound-toggle");
const soundLabel = byId("sound-label");
const openLogButton = byId("open-log");
const logCount = byId("log-count");

const startWarmupButton = byId("start-warmup");
const skipWarmupButton = byId("skip-warmup");
const breathOrb = byId("breath-orb");
const breathLabel = byId("breath-label");
const warmupTime = byId("warmup-time");
const warmupHint = byId("warmup-hint");

const checkinForm = byId("checkin-form");
const taskInput = byId("task");
const firstStepInput = byId("first-step");
const taskCount = byId("task-count");
const taskError = byId("task-error");
const backWarmupButton = byId("back-warmup");

const focusMinutes = byId("focus-minutes");
const focusTask = byId("focus-title");
const focusStep = byId("focus-step");
const focusTime = byId("focus-time");
const focusState = byId("focus-state");
const focusSupport = byId("focus-support");
const ringWrap = byId("ring-wrap");
const progressRing = byId("progress-ring");
const pauseFocusButton = byId("pause-focus");
const endFocusButton = byId("end-focus");

const doneEyebrow = byId("done-eyebrow");
const doneTitle = byId("done-title");
const doneMessage = byId("done-message");
const doneTime = byId("done-time");
const doneTask = byId("done-task");
const doneNote = byId("done-note");
const sprintAgainButton = byId("sprint-again");
const restHomeButton = byId("rest-home");

const todayMinutes = byId("today-minutes");
const todaySummary = byId("today-summary");
const recentList = byId("recent-list");
const openLogLink = byId("open-log-link");

const logDialog = byId("log-dialog");
const closeLogButton = byId("close-log");
const logList = byId("log-list");
const logTotal = byId("log-total");
const clearLogButton = byId("clear-log");

const endDialog = byId("end-dialog");
const keepGoingButton = byId("keep-going");
const confirmEndButton = byId("confirm-end");

const toast = byId("toast");

let currentScreen = "warmup";
let soundEnabled = readSoundPreference();
let warmupTimer = null;
let warmupPhase = "idle";
let warmupLoop = null;
let focusTimer = null;
let focusLoop = null;
let activeSession = null;
let endDialogWasRunning = false;
let toastTimeout = null;

const shortDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});
const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

function readSoundPreference() {
  try {
    return globalThis.localStorage.getItem(SOUND_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

function writeSoundPreference(value) {
  try {
    globalThis.localStorage.setItem(SOUND_STORAGE_KEY, value ? "on" : "off");
  } catch {
    return;
  }
}

function renderSoundState() {
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.setAttribute(
    "aria-label",
    `Soft chime ${soundEnabled ? "on" : "off"}`,
  );
  soundToggle.title = soundEnabled
    ? "Turn soft chime off"
    : "Turn soft chime on";
  soundLabel.textContent = soundEnabled ? "Sound on" : "Sound off";
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;

  if (toastTimeout) {
    globalThis.clearTimeout(toastTimeout);
  }

  toastTimeout = globalThis.setTimeout(() => {
    toast.hidden = true;
    toastTimeout = null;
  }, 3200);
}

function showScreen(name, { focusHeading = true, scroll = true } = {}) {
  const target = screens.get(name);
  if (!target) {
    return;
  }

  for (const [screenName, element] of screens) {
    element.hidden = screenName !== name;
  }

  currentScreen = name;

  if (scroll) {
    const reduceMotion = globalThis.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    globalThis.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  if (focusHeading) {
    globalThis.requestAnimationFrame(() => {
      const heading = target.querySelector("h1");
      heading?.focus({ preventScroll: true });
    });
  }
}

function openDialog(dialog) {
  if (typeof dialog.showModal === "function") {
    dialog.showModal();
    return;
  }

  dialog.setAttribute("open", "");
}

function closeDialog(dialog) {
  if (typeof dialog.close === "function") {
    dialog.close();
    return;
  }

  dialog.removeAttribute("open");
  dialog.dispatchEvent(new Event("close"));
}

function resetWarmupView() {
  if (warmupLoop) {
    globalThis.clearInterval(warmupLoop);
    warmupLoop = null;
  }

  warmupTimer = null;
  warmupPhase = "idle";
  breathOrb.classList.remove("is-breathing", "is-paused");
  breathLabel.textContent = "Ready";
  warmupTime.textContent = formatTime(WARMUP_DURATION_MS);
  warmupHint.textContent =
    "A slow inhale, a softer exhale. That is the whole warm-up.";
  startWarmupButton.textContent = "Start 1-minute warm-up";
  startWarmupButton.disabled = false;
  skipWarmupButton.hidden = false;
  skipWarmupButton.textContent = "Skip — I'm settled";
}

function beginWarmup() {
  if (warmupLoop) {
    globalThis.clearInterval(warmupLoop);
  }

  warmupTimer = new CountdownTimer(WARMUP_DURATION_MS);
  warmupTimer.start();
  warmupPhase = "running";
  breathOrb.classList.add("is-breathing");
  breathOrb.classList.remove("is-paused");
  startWarmupButton.textContent = "Pause warm-up";
  skipWarmupButton.textContent = "Skip to check-in";
  warmupHint.textContent = "Follow the circle. Let your shoulders drop.";
  renderWarmup();
  warmupLoop = globalThis.setInterval(updateWarmup, 200);
  primeAudio();
}

function updateWarmup() {
  if (!warmupTimer) {
    return;
  }

  const snapshot = warmupTimer.tick();
  renderWarmup(snapshot);

  if (snapshot.state === TIMER_STATE.COMPLETE) {
    finishWarmup();
  }
}

function renderWarmup(snapshot = warmupTimer?.getSnapshot()) {
  if (!snapshot) {
    return;
  }

  warmupTime.textContent = formatTime(snapshot.remainingMs);

  if (snapshot.state === TIMER_STATE.PAUSED) {
    breathLabel.textContent = "Paused";
    return;
  }

  const breathingIn = Math.floor(snapshot.elapsedMs / 4000) % 2 === 0;
  breathLabel.textContent = breathingIn ? "Breathe in" : "Breathe out";
}

function pauseWarmup() {
  if (!warmupTimer) {
    return;
  }

  const snapshot = warmupTimer.pause();

  if (snapshot.state === TIMER_STATE.COMPLETE) {
    finishWarmup();
    return;
  }

  if (warmupLoop) {
    globalThis.clearInterval(warmupLoop);
    warmupLoop = null;
  }

  warmupPhase = "paused";
  breathOrb.classList.add("is-paused");
  startWarmupButton.textContent = "Resume warm-up";
  warmupHint.textContent =
    "The minute will wait. Resume whenever you are ready.";
  renderWarmup(snapshot);
}

function resumeWarmup() {
  if (!warmupTimer || warmupTimer.state !== TIMER_STATE.PAUSED) {
    return;
  }

  warmupTimer.resume();
  warmupPhase = "running";
  breathOrb.classList.remove("is-paused");
  startWarmupButton.textContent = "Pause warm-up";
  warmupHint.textContent = "Follow the circle. Let your shoulders drop.";
  renderWarmup();
  warmupLoop = globalThis.setInterval(updateWarmup, 200);
  primeAudio();
}

function finishWarmup() {
  if (warmupLoop) {
    globalThis.clearInterval(warmupLoop);
    warmupLoop = null;
  }

  warmupTimer = null;
  warmupPhase = "complete";
  breathOrb.classList.remove("is-breathing", "is-paused");
  breathLabel.textContent = "Settled";
  warmupTime.textContent = "00:00";
  warmupHint.textContent =
    "That is the warm-up. Choose one thing whenever you are ready.";
  startWarmupButton.textContent = "Choose my one thing";
  skipWarmupButton.hidden = true;
}

function handleWarmupButton() {
  if (warmupPhase === "complete") {
    goToCheckin();
    return;
  }

  if (warmupPhase === "running") {
    pauseWarmup();
    return;
  }

  if (warmupPhase === "paused") {
    resumeWarmup();
    return;
  }

  beginWarmup();
}

function goToCheckin() {
  if (warmupLoop) {
    globalThis.clearInterval(warmupLoop);
    warmupLoop = null;
  }

  warmupTimer = null;
  warmupPhase = "idle";
  breathOrb.classList.remove("is-breathing", "is-paused");
  showScreen("checkin", { focusHeading: false });

  globalThis.setTimeout(() => {
    taskInput.focus({ preventScroll: true });
  }, 40);
}

function updateTaskCount() {
  taskCount.textContent = `${taskInput.value.length} / ${taskInput.maxLength}`;
}

function clearTaskError() {
  taskError.hidden = true;
  taskInput.removeAttribute("aria-invalid");
}

function resetCheckinForm() {
  checkinForm.reset();
  taskInput.value = "";
  firstStepInput.value = "";
  clearTaskError();
  updateTaskCount();
}

function beginFocusSession({ task, firstStep, minutes }) {
  activeSession = { task, firstStep, minutes };
  focusMinutes.textContent = `${minutes} min`;
  focusTask.textContent = task;
  focusStep.hidden = !firstStep;
  focusStep.textContent = firstStep ? `First tiny step: ${firstStep}` : "";
  focusTime.textContent = formatTime(minutes * 60_000);
  focusState.textContent = "Settling in";
  focusSupport.textContent =
    "Breathe out. You only need the next small step.";
  pauseFocusButton.textContent = "Pause";
  ringWrap.classList.remove("is-paused");
  progressRing.style.strokeDashoffset = "100";

  focusTimer = new CountdownTimer(minutes * 60_000);
  focusTimer.start();

  showScreen("focus");
  startFocusTicker();
  primeAudio();
}

function updateFocus() {
  if (!focusTimer) {
    return;
  }

  const snapshot = focusTimer.tick();
  renderFocus(snapshot);

  if (snapshot.state === TIMER_STATE.COMPLETE) {
    finishSprint({ early: false });
  }
}

function renderFocus(snapshot = focusTimer?.getSnapshot()) {
  if (!snapshot) {
    return;
  }

  focusTime.textContent = formatTime(snapshot.remainingMs);
  progressRing.style.strokeDashoffset = String(
    Math.max(0, 100 - snapshot.progress * 100),
  );

  const paused = snapshot.state === TIMER_STATE.PAUSED;
  ringWrap.classList.toggle("is-paused", paused);

  if (paused) {
    pauseFocusButton.textContent = "Resume";
    focusState.textContent = "Paused, no rush";
    focusSupport.textContent =
      "Take the moment. Resume whenever it feels doable.";
    return;
  }

  pauseFocusButton.textContent = "Pause";

  if (snapshot.progress < 0.08) {
    focusState.textContent = "Settling in";
    focusSupport.textContent =
      "Breathe out. You only need the next small step.";
  } else if (snapshot.progress >= 0.88) {
    focusState.textContent = "A soft finish line";
    focusSupport.textContent =
      "Almost there. Let the finish be gentle.";
  } else {
    focusState.textContent = "One thing at a time";
    focusSupport.textContent =
      "Nothing else needs your attention right now.";
  }
}

function startFocusTicker() {
  if (focusLoop) {
    globalThis.clearInterval(focusLoop);
  }

  updateFocus();
  if (!focusTimer) {
    return;
  }

  focusLoop = globalThis.setInterval(updateFocus, 200);
}

function stopFocusTicker() {
  if (focusLoop) {
    globalThis.clearInterval(focusLoop);
    focusLoop = null;
  }
}

function toggleFocusPause() {
  if (!focusTimer) {
    return;
  }

  if (focusTimer.state === TIMER_STATE.RUNNING) {
    const snapshot = focusTimer.pause();

    if (snapshot.state === TIMER_STATE.COMPLETE) {
      finishSprint({ early: false });
      return;
    }

    stopFocusTicker();
    renderFocus(snapshot);
    return;
  }

  if (focusTimer.state === TIMER_STATE.PAUSED) {
    focusTimer.resume();
    startFocusTicker();
    primeAudio();
  }
}

function formatFocusedShort(seconds) {
  const safeSeconds = Math.max(0, Number(seconds) || 0);

  if (safeSeconds === 0) {
    return "0 min";
  }

  if (safeSeconds < 60) {
    return "<1 min";
  }

  return `${Math.round(safeSeconds / 60)} min`;
}

function formatFocusWords(seconds) {
  const safeSeconds = Math.max(0, Number(seconds) || 0);

  if (safeSeconds === 0) {
    return "0 minutes";
  }

  if (safeSeconds < 60) {
    return "under a minute";
  }

  const minutes = Math.round(safeSeconds / 60);
  return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

function formatTodayMinutes(seconds) {
  const safeSeconds = Math.max(0, Number(seconds) || 0);

  if (safeSeconds === 0) {
    return "0 min";
  }

  if (safeSeconds < 60) {
    return "<1 min";
  }

  return `${Math.round(safeSeconds / 60)} min`;
}

function getDayLabel(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return "Unknown day";
  }

  const now = new Date();
  if (isSameLocalDay(date, now)) {
    return "Today";
  }

  const yesterday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1,
  );
  if (isSameLocalDay(date, yesterday)) {
    return "Yesterday";
  }

  return shortDateFormatter.format(date);
}

function formatFriendlyDate(isoValue, includeTime = true) {
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  const day = getDayLabel(date);
  return includeTime ? `${day} at ${timeFormatter.format(date)}` : day;
}

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }

  return element;
}

function renderRecentSessions(sessions) {
  recentList.replaceChildren();

  if (sessions.length === 0) {
    recentList.append(
      createElement(
        "p",
        "recent-empty",
        "Your first gentle sprint will land here.",
      ),
    );
    return;
  }

  sessions.slice(0, 3).forEach((session) => {
    const item = createElement("div", "recent-item");
    const dot = createElement(
      "span",
      session.completed ? "recent-dot" : "recent-dot recent-dot--partial",
    );
    const copy = createElement("div", "recent-copy");
    const task = createElement("p", "recent-task", session.task);
    const meta = createElement(
      "p",
      "recent-meta",
      `${formatFriendlyDate(session.completedAt, false)} · ${session.completed ? "complete" : "partial"} · ${formatFocusedShort(session.focusedSeconds)}`,
    );

    dot.setAttribute("aria-hidden", "true");
    copy.append(task, meta);
    item.append(dot, copy);
    recentList.append(item);
  });
}

function renderLog(sessions) {
  logList.replaceChildren();

  if (sessions.length === 0) {
    const empty = createElement("div", "empty-log");
    empty.append(
      createElement("strong", "", "Nothing here yet."),
      document.createTextNode(
        "Finished and partial sprints will be saved here, only on this device.",
      ),
    );
    logList.append(empty);
  } else {
    sessions.forEach((session) => {
      const item = createElement("article", "log-item");
      const badge = createElement(
        "span",
        session.completed ? "log-badge" : "log-badge log-badge--partial",
        session.completed ? "✓" : "–",
      );
      const main = createElement("div", "log-main");
      const task = createElement("p", "log-task", session.task);
      const meta = createElement(
        "p",
        "log-meta",
        `${formatFriendlyDate(session.completedAt)} · ${session.plannedMinutes} min planned · ${formatFocusedShort(session.focusedSeconds)} focused`,
      );

      badge.setAttribute("aria-hidden", "true");
      main.append(task, meta);

      if (session.firstStep) {
        main.append(
          createElement("p", "log-step", `First step: ${session.firstStep}`),
        );
      }

      item.append(
        badge,
        main,
        createElement(
          "span",
          session.completed
            ? "log-status"
            : "log-status log-status--partial",
          session.completed ? "Complete" : "Partial",
        ),
      );
      logList.append(item);
    });
  }

  const totalSeconds = sessions.reduce(
    (total, session) => total + session.focusedSeconds,
    0,
  );

  clearLogButton.disabled = sessions.length === 0;
  logTotal.textContent =
    sessions.length === 0
      ? ""
      : `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"} · ${formatFocusWords(totalSeconds)} focused`;
}

function refreshHistory() {
  const sessions = readSessions();
  const summary = summarizeDay(sessions);

  todayMinutes.textContent = formatTodayMinutes(summary.focusedSeconds);

  if (summary.count === 0) {
    todaySummary.textContent = "No sprints yet. That is okay.";
  } else {
    const sprintWord = summary.count === 1 ? "sprint" : "sprints";
    todaySummary.textContent = `${summary.count} ${sprintWord} · ${formatFocusWords(summary.focusedSeconds)} of focus`;
  }

  logCount.textContent = String(sessions.length);
  logCount.hidden = sessions.length === 0;
  openLogButton.setAttribute(
    "aria-label",
    sessions.length === 0
      ? "Open session log, no saved sessions"
      : `Open session log, ${sessions.length} saved ${sessions.length === 1 ? "session" : "sessions"}`,
  );
  renderRecentSessions(sessions);
  renderLog(sessions);
}

function showDone(session, early, saved) {
  doneEyebrow.textContent = early ? "A partial sprint" : "Session complete";

  doneTitle.replaceChildren();
  doneTitle.append(
    document.createTextNode(early ? "You showed " : "That was "),
  );
  const emphasized = document.createElement("em");
  emphasized.textContent = early ? "up." : "enough.";
  doneTitle.append(emphasized);

  if (early) {
    const length =
      session.focusedSeconds < 60
        ? "Under a minute"
        : `${Math.round(session.focusedSeconds / 60)} ${Math.round(session.focusedSeconds / 60) === 1 ? "minute" : "minutes"}`;
    doneMessage.textContent = `${length} on one thing. You listened to your energy. That counts too.`;
  } else {
    doneMessage.textContent = `${session.plannedMinutes} quiet ${session.plannedMinutes === 1 ? "minute" : "minutes"} on one thing. Let that count.`;
  }

  doneTime.textContent = formatFocusedShort(session.focusedSeconds);
  doneTask.textContent = session.task;

  if (!saved) {
    doneNote.textContent =
      "This browser could not save the session. Your focus still counts.";
  } else if (early) {
    doneNote.textContent = "Partial session saved only in this browser.";
  } else {
    doneNote.textContent = "Saved only in this browser.";
  }

  showScreen("done");
}

function finishSprint({ early }) {
  if (!activeSession || !focusTimer) {
    return;
  }

  stopFocusTicker();

  const snapshot = focusTimer.getSnapshot();
  const plannedSeconds = activeSession.minutes * 60;
  const focusedSeconds = early
    ? Math.min(plannedSeconds, Math.floor(snapshot.elapsedMs / 1000))
    : plannedSeconds;
  const session = {
    task: activeSession.task,
    firstStep: activeSession.firstStep,
    plannedMinutes: activeSession.minutes,
    focusedSeconds,
    completed: !early,
    completedAt: new Date().toISOString(),
  };

  activeSession = null;
  focusTimer = null;
  endDialogWasRunning = false;
  const result = addSession(session);
  showDone(session, early, result.saved);
  refreshHistory();

  if (!result.saved) {
    showToast("This browser could not save the session.");
  }

  if (!early && soundEnabled) {
    playSoftChime().catch(() => {});
  }
}

function openEndDialog() {
  if (!focusTimer || currentScreen !== "focus") {
    return;
  }

  endDialogWasRunning = focusTimer.state === TIMER_STATE.RUNNING;

  if (endDialogWasRunning) {
    const snapshot = focusTimer.pause();

    if (snapshot.state === TIMER_STATE.COMPLETE) {
      finishSprint({ early: false });
      return;
    }

    stopFocusTicker();
    renderFocus(snapshot);
  }

  if (!endDialog.hasAttribute("open")) {
    openDialog(endDialog);
  }
}

function goHome() {
  if (currentScreen === "focus" && focusTimer) {
    showToast("Finish or end this sprint first.");
    return;
  }

  activeSession = null;
  focusTimer = null;
  stopFocusTicker();

  if (endDialog.hasAttribute("open")) {
    closeDialog(endDialog);
  }

  resetCheckinForm();
  resetWarmupView();
  showScreen("warmup");
}

function startAnotherSprint() {
  showScreen("checkin", { focusHeading: false });
  globalThis.setTimeout(() => {
    taskInput.focus({ preventScroll: true });
    taskInput.select();
  }, 40);
}

brandHome.addEventListener("click", goHome);

soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  writeSoundPreference(soundEnabled);
  renderSoundState();

  if (soundEnabled) {
    primeAudio();
  }
});

openLogButton.addEventListener("click", () => {
  refreshHistory();
  if (!logDialog.hasAttribute("open")) {
    openDialog(logDialog);
  }
});

openLogLink.addEventListener("click", () => {
  refreshHistory();
  if (!logDialog.hasAttribute("open")) {
    openDialog(logDialog);
  }
});

closeLogButton.addEventListener("click", () => closeDialog(logDialog));

logDialog.addEventListener("click", (event) => {
  if (event.target === logDialog) {
    closeDialog(logDialog);
  }
});

clearLogButton.addEventListener("click", () => {
  if (clearLogButton.disabled) {
    return;
  }

  const confirmed = globalThis.confirm(
    "Clear your local session history? This cannot be undone.",
  );

  if (!confirmed) {
    return;
  }

  clearSessions();
  refreshHistory();
  showToast("Session history cleared.");
});

startWarmupButton.addEventListener("click", handleWarmupButton);

skipWarmupButton.addEventListener("click", goToCheckin);

function bindEvents() {
  backWarmupButton.addEventListener("click", () => {
    resetWarmupView();
    showScreen("warmup");
  });

  taskInput.addEventListener("input", () => {
    updateTaskCount();
    clearTaskError();
  });

  checkinForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const task = taskInput.value.replace(/\s+/g, " ").trim();
    if (!task) {
      taskError.hidden = false;
      taskInput.setAttribute("aria-invalid", "true");
      taskInput.focus();
      return;
    }

    const firstStep = firstStepInput.value.replace(/\s+/g, " ").trim();
    const submittedDuration = Number(
      new FormData(checkinForm).get("duration"),
    );
    const minutes = DURATION_OPTIONS.includes(submittedDuration)
      ? submittedDuration
      : 10;

    taskInput.value = task;
    updateTaskCount();
    clearTaskError();
    beginFocusSession({ task, firstStep, minutes });
  });

  pauseFocusButton.addEventListener("click", toggleFocusPause);
  endFocusButton.addEventListener("click", openEndDialog);

  keepGoingButton.addEventListener("click", () => closeDialog(endDialog));

  endDialog.addEventListener("close", () => {
    const shouldResume =
      endDialogWasRunning &&
      currentScreen === "focus" &&
      focusTimer?.state === TIMER_STATE.PAUSED;

    endDialogWasRunning = false;

    if (shouldResume) {
      focusTimer.resume();
      startFocusTicker();
    }
  });

  confirmEndButton.addEventListener("click", () => {
    endDialogWasRunning = false;
    closeDialog(endDialog);
    finishSprint({ early: true });
  });

  sprintAgainButton.addEventListener("click", startAnotherSprint);
  restHomeButton.addEventListener("click", goHome);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      return;
    }

    if (warmupPhase === "running") {
      updateWarmup();
    }

    if (currentScreen === "focus" && focusTimer?.state === TIMER_STATE.RUNNING) {
      updateFocus();
    }
  });

  globalThis.addEventListener("keydown", () => primeAudio(), { once: true });
  globalThis.addEventListener("pointerdown", () => primeAudio(), {
    once: true,
  });

  globalThis.addEventListener("storage", (event) => {
    if (event.key === SESSION_STORAGE_KEY || event.key === null) {
      refreshHistory();
    }
  });
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  globalThis.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

bindEvents();
renderSoundState();
updateTaskCount();
refreshHistory();
resetWarmupView();
showScreen("warmup", { focusHeading: false, scroll: false });
registerServiceWorker();
