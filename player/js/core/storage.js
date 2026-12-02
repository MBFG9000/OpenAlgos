// Storage: lesson progress and a lesson the user opened from their own file.
//
// Everything stays in the learner's browser: progress in localStorage, an opened file in
// sessionStorage (only for this tab). Nothing is sent anywhere. Browsers may block storage
// (private mode, disabled cookies), so every access is wrapped in try/catch and simply
// does nothing when storage is unavailable.
//
// Core module: imports nothing.

const PROGRESS_PREFIX = "openalgos:progress:";
const LOCAL_LESSON_KEY = "openalgos:local-lesson";

/** Last step the learner saw, as a 1-based step number, or null. */
export function readProgress(lessonId, storage = local()) {
  try {
    const raw = storage?.getItem(PROGRESS_PREFIX + lessonId);
    if (raw == null) return null;
    const step = Number.parseInt(raw, 10);
    return Number.isInteger(step) && step >= 1 ? step : null;
  } catch {
    return null;
  }
}

/** Remember the step the learner is on (1-based). */
export function saveProgress(lessonId, step, storage = local()) {
  try {
    storage?.setItem(PROGRESS_PREFIX + lessonId, String(step));
  } catch {
    // storage full or blocked: progress is a convenience, not required
  }
}

export function clearProgress(lessonId, storage = local()) {
  try {
    storage?.removeItem(PROGRESS_PREFIX + lessonId);
  } catch {
    // ignore
  }
}

/** Keep the text of a lesson file so the player page (and a reload) can open it. */
export function stashLocalLesson(text, storage = session()) {
  try {
    storage?.setItem(LOCAL_LESSON_KEY, text);
    return true;
  } catch {
    return false;
  }
}

export function readLocalLesson(storage = session()) {
  try {
    return storage?.getItem(LOCAL_LESSON_KEY) ?? null;
  } catch {
    return null;
  }
}

// Reading window.localStorage itself can throw (SecurityError), so it is wrapped too.
function local() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function session() {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}
