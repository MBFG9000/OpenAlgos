// Player page entry point: the only place that connects core/, views/ and renderers/.
//
//   player.html?lesson=bubble-sort           lesson from the API or lessons/bubble-sort.json
//   player.html?lesson=bubble-sort&step=12   the same, opened on step 12
//   player.html?source=local                 a file the user opened (kept in sessionStorage)

import { loadLesson, loadFromFile, parseLessonText, LessonError } from "./core/loader.js";
import { Timeline } from "./core/timeline.js";
import { readProgress, saveProgress, clearProgress, stashLocalLesson, readLocalLesson } from "./core/storage.js";
import { createCodeView } from "./views/code-view.js";
import { createCommentView } from "./views/comment-view.js";
import { createControls } from "./views/controls.js";
import { createSceneView } from "./views/scene-view.js";
import { bindFileOpening } from "./views/file-open.js";
import { TOPICS, DIFFICULTIES, LOCALES, label } from "./views/labels.js";

const $ = (id) => document.getElementById(id);

const getRenderer = await loadRenderers();
let session = null;   // the lesson currently on screen
let noticeKind = null;

bindFileOpening({
  buttons: [$("open-file"), $("error-open-file")],
  input: $("file-input"),
  overlay: $("drop-overlay"),
  onFile: openFile,
});

await start();

async function start() {
  const params = new URLSearchParams(location.search);
  const startStep = parseStep(params.get("step"));
  try {
    if (params.get("source") === "local") {
      const text = readLocalLesson();
      if (text == null) {
        throw new LessonError("not-found",
          "Файл, который вы открывали, больше не доступен. Откройте его снова кнопкой «Открыть свой урок».");
      }
      showLesson(parseLessonText(text), { local: true, startStep });
    } else if (params.has("lesson")) {
      showLesson(await loadLesson(params.get("lesson")), { local: false, startStep });
    } else {
      throw new LessonError("not-found", "В адресе не указан урок. Выберите урок в каталоге или откройте свой файл.");
    }
  } catch (err) {
    showError(err);
  }
}

async function openFile(file) {
  try {
    const lesson = await loadFromFile(file);
    // Keep the file for this tab, so a reload shows the same lesson.
    const kept = stashLocalLesson(JSON.stringify(lesson));
    history.replaceState(null, "", kept ? "?source=local" : location.pathname);
    showLesson(lesson, { local: true, startStep: null });
    notify(`Открыт файл «${file.name}». Он остаётся только в этом браузере.`);
  } catch (err) {
    if (session) notify(errorText(err), { error: true }); // keep the open lesson, show what went wrong
    else showError(err);
  }
}

function showLesson(lesson, { local, startStep }) {
  session?.destroy();
  hideNotice();
  $("error").hidden = true;
  $("player").hidden = false;

  document.title = `${lesson.title} · OpenAlgos`;
  const title = $("lesson-title");
  title.textContent = lesson.title;
  title.lang = lesson.locale ?? "";
  $("lesson-meta").textContent = [
    label(TOPICS, lesson.topic),
    label(DIFFICULTIES, lesson.difficulty),
    label(LOCALES, lesson.locale),
    Array.isArray(lesson.authors) ? lesson.authors.join(", ") : "",
    lesson.license === "CC-BY-4.0" ? "CC BY 4.0" : lesson.license,
    local ? "свой файл" : "",
  ].filter(Boolean).join(" · ");
  $("code-language").textContent = lesson.code.language ?? "";

  const timeline = new Timeline(lesson.steps);
  const code = createCodeView($("code"), lesson.code);
  const comment = createCommentView($("comment"), { locale: lesson.locale });
  const scene = createSceneView($("scene"), $("legend"), lesson, { getRenderer });
  const controls = createControls($("controls"), {
    total: timeline.total,
    commands: {
      first: () => timeline.first(),
      prev: () => timeline.prev(),
      next: () => timeline.next(),
      last: () => timeline.last(),
      toggle: () => timeline.toggle(),
      go: (index) => timeline.go(index),
      setSpeed: (speed) => timeline.setSpeed(speed),
      // A link needs a lesson id the server knows, so it is offered only for catalog lessons.
      copyLink: local ? undefined : () => copyStepLink(lesson.id, timeline.index + 1),
    },
  });

  let firstStep = true;
  timeline.addEventListener("step", (event) => {
    const { index, step, prev } = event.detail;
    code.show(step.line);
    comment.show(step.comment);
    scene.update(step, prev);
    controls.show(index);
    if (firstStep) {
      firstStep = false; // opening the lesson is not progress: keep the saved step until the learner moves
      return;
    }
    if (noticeKind === "resume") hideNotice();
    if (!local) saveProgress(lesson.id, index + 1);
  });
  timeline.addEventListener("play-state", (event) => controls.setPlaying(event.detail.playing));

  session = {
    destroy() {
      timeline.destroy();
      controls.destroy();
      scene.destroy();
      code.destroy();
      comment.destroy();
    },
  };

  controls.setPlaying(false);
  if (startStep) {
    timeline.go(startStep - 1);
    return;
  }
  timeline.go(0);
  const saved = local ? null : readProgress(lesson.id);
  if (saved && saved > 1 && saved < timeline.total) offerResume(lesson.id, saved, timeline);
}

function offerResume(lessonId, step, timeline) {
  const resume = button(`Продолжить с шага ${step}`, () => {
    hideNotice();
    timeline.go(step - 1);
    $("comment").focus();
  }, "btn btn-primary");
  const restart = button("Начать сначала", () => {
    clearProgress(lessonId);
    hideNotice();
  });
  notify(`В прошлый раз вы остановились на шаге ${step} из ${timeline.total}.`, { kind: "resume", actions: [resume, restart] });
}

async function copyStepLink(lessonId, step) {
  const url = new URL(location.href);
  url.search = new URLSearchParams({ lesson: lessonId, step: String(step) }).toString();
  url.hash = "";
  try {
    await navigator.clipboard.writeText(url.href);
    notify(`Ссылка на шаг ${step} скопирована: ${url.href}`);
  } catch {
    window.prompt("Скопируйте ссылку на этот шаг:", url.href);
  }
}

function showError(err) {
  if (!(err instanceof LessonError)) console.error(err);
  session?.destroy();
  session = null;
  hideNotice();
  $("player").hidden = true;
  $("error").hidden = false;

  const message = err instanceof LessonError ? err.message : "Не удалось открыть урок";
  const detail = err instanceof LessonError ? err.detail : String(err?.message ?? err);
  $("error-title").textContent = message;
  $("error-text").textContent = detail;
  $("lesson-title").textContent = message;
  $("lesson-meta").textContent = "";
  document.title = `${message} · OpenAlgos`;
}

function notify(text, { error = false, kind = "info", actions = [] } = {}) {
  const notice = $("notice");
  const p = document.createElement("p");
  p.textContent = text;
  const nodes = [p];
  if (actions.length) {
    const box = document.createElement("div");
    box.className = "notice-actions";
    box.append(...actions);
    nodes.push(box);
  }
  notice.replaceChildren(...nodes);
  notice.classList.toggle("is-error", error);
  notice.setAttribute("role", error ? "alert" : "status");
  notice.hidden = false;
  noticeKind = kind;
}

function hideNotice() {
  $("notice").hidden = true;
  $("notice").replaceChildren();
  noticeKind = null;
}

function button(text, onClick, className = "btn") {
  const el = document.createElement("button");
  el.type = "button";
  el.className = className;
  el.textContent = text;
  el.addEventListener("click", onClick);
  return el;
}

function errorText(err) {
  return err instanceof LessonError ? `${err.message}. ${err.detail}` : `Не удалось открыть урок: ${err?.message ?? err}`;
}

function parseStep(value) {
  const step = Number.parseInt(value ?? "", 10);
  return Number.isInteger(step) && step >= 1 ? step : null;
}

// Renderers are plugins (role 3). If they fail to load, the player still works and shows every
// structure as a note with its raw state, instead of a blank page.
async function loadRenderers() {
  try {
    const registry = await import("./renderers/registry.js");
    await import("./renderers/index.js");
    return (type) => registry.get(type);
  } catch (err) {
    console.warn("OpenAlgos: рендереры не загрузились, структуры показаны как JSON.", err);
    return () => null;
  }
}
