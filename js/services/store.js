import { normalizeTools } from "../core/tools.js";
import { normalizeBooks } from "../core/books.js";
import { normalizeMemos } from "../core/memo.js";
import { normalizeDock } from "../core/dock.js";
import { normalizeAnki, normalizeAnkiGoal } from "../core/anki.js";
import { fresh } from "../core/default-state.js";
import { newId } from "../shared/format.js";
export const STORAGE_KEY = "mahir-focus-v1";
export const SCHEMA_VERSION = 1;

export function migrateState(input, now = Date.now()) {
  const valid =
    input && input.timer && input.durations && Array.isArray(input.sessions);
  const state = { ...fresh(), ...(valid ? structuredClone(input) : {}) };
  state.schemaVersion = SCHEMA_VERSION;
  state.ambientMode = state.ambientMode === true || state.theme === "dynamic";
  if(state.theme === "dynamic") state.theme = "dark";
  if (!["flip", "crescent"].includes(state.clockFace)) state.clockFace="flip";
  if (!["dark", "nature", "neumorphism", "academic"].includes(state.theme)) state.theme = "neumorphism";
  state.dock = normalizeDock(state.dock);
  state.ankiGoal = normalizeAnkiGoal(state.ankiGoal);
  try { state.anki = normalizeAnki(state.anki); } catch { state.anki = null; }
  // Licensing is deliberately outside study data, including legacy/imported payloads.
  for (const key of ["isPro", "plan", "entitlements", "license"])
    delete state[key];
  state.durations = { ...fresh().durations, ...state.durations };
  // Older versions treated the clock as a timer mode and cleared its timer.
  if (state.mode === "clock") {
    state.mode = "focus";
    state.clockView = true;
    state.timer = { ...fresh().timer, remaining: state.durations.focus * 60 };
  }
  state.focusStyle = state.focusStyle === "stopwatch" ? "stopwatch" : "countdown";
  state.pendingFocus = Array.isArray(state.pendingFocus) ? state.pendingFocus : [];
  const activeId = state.timer.focusSessionId;
  if (activeId && !state.sessions.some(s => s.focusSessionId === activeId && s.complete)) {
    const fragments = state.sessions.filter(s => s.focusSessionId === activeId);
    state.pendingFocus.push(...fragments);
    state.sessions = state.sessions.filter(s => s.focusSessionId !== activeId);
  }
  state.clockView = !!state.clockView;
  state.subjectColors ||= {};
  for (const key of ["tasks", "sessions", "prayers"]) {
    state[key] = (Array.isArray(state[key]) ? state[key] : []).map((item) => ({
      ...item,
      id: item.id ?? newId(),
    }));
  }
  state.subjects = Array.isArray(state.subjects) ? state.subjects : [];
  state.archivedSubjects = Array.isArray(state.archivedSubjects)
    ? state.archivedSubjects
    : [];
  if (!state.subjects.includes(state.subject))
    state.subject = state.subjects[0] || "";
  state.prayerPeek = false;
  // Prayer entry is temporarily unavailable; retain completed records and settings.
  state.prayerView = false;
  state.prayerHub = false;
  state.memoView = false;
  state.flashcardsView = false;
  state.anatomyView = false;
  if(!state.anatomyProgress || typeof state.anatomyProgress!=="object" || Array.isArray(state.anatomyProgress))state.anatomyProgress={};
  state.memos = normalizeMemos(state.memos);
  state.books = normalizeBooks(state.books);
  state.tools = normalizeTools(state.tools);
  state.prayerTimer = null;
  if (!["light", "dark", "nature", "neumorphism", "academic"].includes(state.theme))
    state.theme = state.theme === "rose" ? "light" : "neumorphism";
  return state;
}
function freeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
}
export function createStore({ storage, now = Date.now, onError = () => {} }) {
  const listeners = new Set();
  let initial;
  try {
    initial = JSON.parse(storage.getItem(STORAGE_KEY));
  } catch {}
  let state = freeze(migrateState(initial, now()));
  function commit(
    next,
    { persist = true, notify = true, backup = false } = {},
  ) {
    if (persist) {
      // Persist before publishing new state: failed writes never partially replace it.
      if (backup)
        storage.setItem(STORAGE_KEY + "-before-import", JSON.stringify(state));
      storage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
    state = freeze(next);
    if (notify) for (const listener of listeners) listener(state);
  }
  return Object.freeze({
    get state() {
      return state;
    },
    update(mutator, options) {
      const next = structuredClone(state);
      const result = mutator(next);
      commit(next, options);
      return result;
    },
    previewTimer(field, mutator) {
      if (!["timer", "prayerTimer"].includes(field))
        throw Error("Unknown timer");
      const timer = structuredClone(state[field]);
      mutator(timer);
      // Reuse frozen history arrays on every tick; no cloning entire study history.
      commit({ ...state, [field]: timer }, { persist: false, notify: false });
    },
    replace(next, options) {
      commit(migrateState(next, now()), options);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    attempt(action) {
      try {
        return action();
      } catch (error) {
        onError(error);
        return false;
      }
    },
  });
}

