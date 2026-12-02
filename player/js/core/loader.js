// Loader: gets a lesson (or the lesson catalog) and checks that the player can open it.
//
// Core module: imports nothing and knows nothing about structure types. It checks only what
// the player needs to start; the full check is scripts/validate.py.
//
// Every failure is a LessonError with a short message for the learner (`message`) and a
// technical explanation (`detail`) for the lesson author.

export const SUPPORTED_MAJOR = 1;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

const LESSON_ID = /^[a-z0-9-]+$/;
const VERSION = /^(\d+)\.(\d+)$/;

export const MESSAGES = Object.freeze({
  "not-found": "Урок не найден",
  "not-a-lesson": "Это не файл урока OpenAlgos",
  "newer-version": "Урок сделан для более новой версии плеера",
  "catalog-unavailable": "Не удалось загрузить список уроков",
});

export class LessonError extends Error {
  /**
   * @param {keyof MESSAGES} kind
   * @param {string} [detail]  what exactly is wrong, for the lesson author
   */
  constructor(kind, detail = "") {
    super(MESSAGES[kind] ?? kind);
    this.name = "LessonError";
    this.kind = kind;
    this.detail = detail;
  }
}

/**
 * Load a lesson by id: first from the backend (/api/lessons/{id}), then from the static file
 * (/lessons/{id}.json). URLs are relative to `base` (the player page), so the same code works
 * with the backend, with `python -m http.server` and on GitHub Pages.
 */
export async function loadLesson(id, { base = globalThis.location?.href, fetch: fetchImpl = globalThis.fetch } = {}) {
  if (typeof id !== "string" || !LESSON_ID.test(id) || id === "index") {
    throw new LessonError("not-found", `Неверный идентификатор урока: «${String(id)}». ` +
      "Допустимы строчные латинские буквы, цифры и дефис.");
  }
  const sources = [
    new URL(`../api/lessons/${id}`, base),
    new URL(`../lessons/${id}.json`, base),
  ];
  let brokenJson = null;
  for (const url of sources) {
    const data = await fetchJson(url, fetchImpl);
    if (data.ok) return checkLesson(data.value);
    if (data.brokenJson) brokenJson = data.brokenJson;
  }
  if (brokenJson) throw new LessonError("not-a-lesson", `Файл урока не читается как JSON: ${brokenJson}`);
  throw new LessonError("not-found", `Нет урока с идентификатором «${id}».`);
}

/** Load the catalog: [{id, title, description, topic, difficulty, locale}]. */
export async function loadCatalog({ base = globalThis.location?.href, fetch: fetchImpl = globalThis.fetch } = {}) {
  const sources = [new URL("../api/lessons", base), new URL("../lessons/index.json", base)];
  for (const url of sources) {
    const data = await fetchJson(url, fetchImpl);
    if (data.ok && Array.isArray(data.value)) {
      return data.value.filter((entry) => isObject(entry) && typeof entry.id === "string" && LESSON_ID.test(entry.id));
    }
  }
  throw new LessonError("catalog-unavailable",
    "Ни /api/lessons, ни /lessons/index.json не ответили. Запустите сервер из корня репозитория.");
}

/** Open a lesson the user picked or dropped (a File or Blob). */
export async function loadFromFile(file) {
  if (!file || typeof file.text !== "function") {
    throw new LessonError("not-a-lesson", "Файл не выбран.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new LessonError("not-a-lesson", `Файл слишком большой (${Math.round(file.size / 1024)} КБ), ` +
      `урок должен быть меньше ${MAX_FILE_BYTES / 1024 / 1024} МБ.`);
  }
  let text;
  try {
    text = await file.text();
  } catch {
    throw new LessonError("not-a-lesson", "Файл не удалось прочитать.");
  }
  return parseLessonText(text);
}

/** Parse lesson JSON text (a UTF-8 BOM is allowed) and check it. */
export function parseLessonText(text) {
  let data;
  try {
    data = JSON.parse(String(text).replace(/^﻿/, ""));
  } catch (err) {
    throw new LessonError("not-a-lesson", `Файл не читается как JSON: ${err.message}`);
  }
  return checkLesson(data);
}

/**
 * Check the fields the player relies on. Returns the lesson unchanged or throws LessonError.
 * The version is checked first, so a lesson for a newer player says so instead of
 * complaining about fields this player does not know.
 */
export function checkLesson(data) {
  if (!isObject(data)) {
    throw new LessonError("not-a-lesson", "Ожидался JSON-объект с полями урока.");
  }
  if (typeof data.schemaVersion !== "string") {
    throw new LessonError("not-a-lesson", "Нет поля schemaVersion.");
  }
  const version = VERSION.exec(data.schemaVersion);
  if (!version) {
    throw new LessonError("not-a-lesson", `schemaVersion = «${data.schemaVersion}», ожидалось вида «1.0».`);
  }
  const major = Number(version[1]);
  if (major > SUPPORTED_MAJOR) {
    throw new LessonError("newer-version",
      `Версия урока ${data.schemaVersion}, этот плеер открывает уроки версии ${SUPPORTED_MAJOR}.x. ` +
      "Обновите OpenAlgos.");
  }
  if (major < SUPPORTED_MAJOR) {
    throw new LessonError("not-a-lesson", `Версия урока ${data.schemaVersion} не поддерживается.`);
  }

  const problems = [];
  if (typeof data.id !== "string" || !LESSON_ID.test(data.id)) problems.push("id");
  if (typeof data.title !== "string") problems.push("title");
  if (!isObject(data.code) || !Array.isArray(data.code.lines) ||
      !data.code.lines.every((line) => typeof line === "string")) problems.push("code.lines");
  if (!isObject(data.roles)) problems.push("roles");
  if (!Array.isArray(data.structures) ||
      !data.structures.every((s) => isObject(s) && typeof s.id === "string" && typeof s.type === "string")) {
    problems.push("structures");
  }
  if (!Array.isArray(data.steps) || data.steps.length === 0) {
    problems.push("steps");
  } else {
    const bad = data.steps.findIndex((s) => !isObject(s) || !Number.isInteger(s.line) || !isObject(s.state));
    if (bad !== -1) problems.push(`шаг ${bad + 1}: нужны line и state`);
  }
  if (problems.length) {
    throw new LessonError("not-a-lesson", `Нет или неверно заполнены поля: ${problems.join(", ")}. ` +
      "Проверьте урок командой python scripts/validate.py.");
  }
  return data;
}

async function fetchJson(url, fetchImpl) {
  let response;
  try {
    response = await fetchImpl(url, { headers: { Accept: "application/json" } });
  } catch {
    return { ok: false }; // offline or no such server: try the next source
  }
  if (!response.ok) return { ok: false };
  try {
    return { ok: true, value: await response.json() };
  } catch (err) {
    return { ok: false, brokenJson: err.message };
  }
}

function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
