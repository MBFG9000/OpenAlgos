// Catalog page entry point (index.html): lesson cards with filters by topic, difficulty and
// language, plus "Открыть свой урок". Lessons come from /api/lessons or lessons/index.json.

import { loadCatalog, loadFromFile, LessonError } from "./core/loader.js";
import { readProgress, stashLocalLesson } from "./core/storage.js";
import { bindFileOpening } from "./views/file-open.js";
import { TOPICS, DIFFICULTIES, LOCALES, label } from "./views/labels.js";

const $ = (id) => document.getElementById(id);
const filters = {
  topic: { el: $("filter-topic"), labels: TOPICS },
  difficulty: { el: $("filter-difficulty"), labels: DIFFICULTIES },
  locale: { el: $("filter-locale"), labels: LOCALES },
};

bindFileOpening({
  buttons: [$("open-file")],
  input: $("file-input"),
  overlay: $("drop-overlay"),
  onFile: openFile,
});

let lessons = [];
try {
  lessons = await loadCatalog();
  setupFilters();
  render();
} catch (err) {
  const status = $("catalog-status");
  status.textContent = err instanceof LessonError ? `${err.message}. ${err.detail}` : String(err);
  status.setAttribute("role", "alert");
  $("filters").hidden = true;
}

async function openFile(file) {
  try {
    const lesson = await loadFromFile(file);
    if (!stashLocalLesson(JSON.stringify(lesson))) {
      throw new Error("Браузер не дал сохранить файл для плеера (хранилище сайта отключено).");
    }
    location.href = "player.html?source=local";
  } catch (err) {
    const notice = $("notice");
    const p = document.createElement("p");
    p.textContent = err instanceof LessonError ? `${err.message}. ${err.detail}` : err.message;
    notice.replaceChildren(p);
    notice.classList.add("is-error");
    notice.setAttribute("role", "alert");
    notice.hidden = false;
  }
}

function setupFilters() {
  const params = new URLSearchParams(location.search);
  for (const [field, { el, labels }] of Object.entries(filters)) {
    // Offer only values that some lesson has, in the order of the label list.
    const present = new Set(lessons.map((l) => l[field]));
    const values = [...Object.keys(labels).filter((v) => present.has(v)),
      ...[...present].filter((v) => v && !(v in labels))];
    for (const value of values) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label(labels, value);
      el.append(option);
    }
    if (values.includes(params.get(field))) el.value = params.get(field);
    el.addEventListener("change", () => {
      render();
      saveFiltersInUrl();
    });
  }
}

function render() {
  const chosen = Object.fromEntries(Object.entries(filters).map(([field, { el }]) => [field, el.value]));
  const shown = lessons.filter((lesson) =>
    Object.entries(chosen).every(([field, value]) => !value || lesson[field] === value));

  $("cards").replaceChildren(...shown.map(card));
  $("catalog-count").textContent = `Показано уроков: ${shown.length} из ${lessons.length}`;
  $("catalog-status").textContent = lessons.length === 0
    ? "Уроков пока нет."
    : shown.length === 0 ? "Нет уроков с такими фильтрами. Сбросьте один из них." : "";
}

function card(lesson) {
  const item = document.createElement("li");
  const article = document.createElement("article");
  article.className = "card";

  const title = document.createElement("h2");
  title.className = "card-title";
  const link = document.createElement("a");
  link.href = `player.html?lesson=${encodeURIComponent(lesson.id)}`;
  link.textContent = lesson.title ?? lesson.id;
  if (lesson.locale) link.lang = lesson.locale;
  title.append(link);

  const text = document.createElement("p");
  text.className = "card-text";
  text.textContent = lesson.description ?? "";
  if (lesson.locale) text.lang = lesson.locale;

  const tags = document.createElement("ul");
  tags.className = "tags";
  tags.setAttribute("aria-label", "Тема, сложность и язык");
  for (const [field, labels] of [["topic", TOPICS], ["difficulty", DIFFICULTIES], ["locale", LOCALES]]) {
    if (!lesson[field]) continue;
    const tag = document.createElement("li");
    tag.className = "tag";
    tag.textContent = label(labels, lesson[field]);
    if (field === "locale") tag.lang = lesson.locale;
    tags.append(tag);
  }

  article.append(title, text, tags);

  const step = readProgress(lesson.id);
  if (step && step > 1) {
    const progress = document.createElement("p");
    progress.className = "card-progress";
    progress.textContent = `Вы остановились на шаге ${step}`;
    article.append(progress);
  }

  item.append(article);
  return item;
}

function saveFiltersInUrl() {
  const params = new URLSearchParams();
  for (const [field, { el }] of Object.entries(filters)) {
    if (el.value) params.set(field, el.value);
  }
  const query = params.toString();
  history.replaceState(null, "", query ? `?${query}` : location.pathname);
}
