// Scene: one block per lesson structure, drawn by the renderer registered for its type.
//
// The scene does not import renderers. main.js passes `getRenderer(type)` (the registry's get),
// so the scene works with whatever renderers exist, and a missing one only affects its block.
//
// Renderer interface (see docs/lesson-format.md and the guide):
//   renderer.create(el, def, ctx) -> { update(state, prevState), destroy() }
//   ctx.roleClass(role)  CSS class of the role's color, e.g. "role-yellow"
//   ctx.roles            role names in declaration order = color priority when roles overlap
//   ctx.roleLabel(role)  the role's label, e.g. "Сравниваем" (for tooltips and screen readers)
//   ctx.locale           language of the lesson texts: "ru", "kk" or "en"

export function createSceneView(sceneEl, legendEl, lesson, { getRenderer }) {
  const roles = isObject(lesson.roles) ? lesson.roles : {};
  const ctx = Object.freeze({
    roleClass: (role) => `role-${roles[role]?.color ?? "gray"}`,
    roles: Object.freeze(Object.keys(roles)),
    roleLabel: (role) => roles[role]?.label ?? role,
    locale: typeof lesson.locale === "string" ? lesson.locale : "ru",
  });

  // Labels and captions in the scene are in the lesson's language.
  sceneEl.lang = ctx.locale;
  legendEl.lang = ctx.locale;
  renderLegend(legendEl, roles, ctx);
  const blocks = lesson.structures.map((def) => createBlock(def, ctx, getRenderer));
  sceneEl.replaceChildren(...blocks.map((b) => b.section));

  return {
    /** Draw `step`; `prev` is the step shown before it (used by renderers to mark changes). */
    update(step, prev) {
      for (const block of blocks) {
        block.update(step?.state?.[block.def.id], prev?.state?.[block.def.id]);
      }
    },

    destroy() {
      for (const block of blocks) block.destroy();
      sceneEl.replaceChildren();
      legendEl.replaceChildren();
      sceneEl.removeAttribute("lang");
      legendEl.removeAttribute("lang");
    },
  };
}

function createBlock(def, ctx, getRenderer) {
  const section = document.createElement("section");
  section.className = "structure";
  section.dataset.type = def.type;
  section.dataset.id = def.id;

  const label = document.createElement("h3");
  label.className = "structure-label";
  label.textContent = def.label || def.id;
  section.setAttribute("aria-label", def.label || def.id);

  const body = document.createElement("div");
  body.className = "structure-body";

  const error = document.createElement("p");
  error.className = "structure-error";
  error.hidden = true;

  section.append(label, body, error);

  const renderer = lookup(getRenderer, def.type);
  let instance = null;
  let fallback = null;

  if (!renderer) {
    fallback = createFallback(body, `Тип «${def.type}» пока не поддерживается`);
  } else {
    try {
      instance = renderer.create(body, def, ctx);
    } catch (err) {
      console.error(`OpenAlgos: рендерер «${def.type}» не создал структуру «${def.id}»`, err);
      fallback = createFallback(body, `Не удалось нарисовать «${def.label || def.id}» (тип «${def.type}»)`);
    }
  }

  return {
    def,
    section,
    update(state, prevState) {
      if (fallback) {
        fallback.update(state);
        return;
      }
      try {
        instance.update(state, prevState);
        error.hidden = true;
      } catch (err) {
        // One bad step must not break the whole lesson: show a note and try again on the next step.
        console.error(`OpenAlgos: рендерер «${def.type}» не смог нарисовать «${def.id}»`, err, state);
        error.textContent = "Этот шаг не удалось нарисовать. Проверьте урок командой python scripts/validate.py.";
        error.hidden = false;
      }
    },
    destroy() {
      try {
        instance?.destroy?.();
      } catch (err) {
        console.error(err);
      }
    },
  };
}

// Used when there is no renderer for the type yet: a note plus the raw state,
// so the lesson can still be followed and debugged.
function createFallback(body, message) {
  const note = document.createElement("p");
  note.className = "plaque";
  note.setAttribute("role", "note");
  note.textContent = message;

  const details = document.createElement("details");
  details.className = "raw-state";
  const summary = document.createElement("summary");
  summary.textContent = "Состояние на этом шаге (JSON)";
  const pre = document.createElement("pre");
  details.append(summary, pre);

  body.replaceChildren(note, details);
  return {
    update(state) {
      pre.textContent = state === undefined ? "нет состояния" : JSON.stringify(state, null, 2);
    },
  };
}

function renderLegend(legendEl, roles, ctx) {
  const items = Object.entries(roles).map(([role, info]) => {
    const item = document.createElement("li");
    item.className = "legend-item";
    const swatch = document.createElement("span");
    swatch.className = `legend-swatch ${ctx.roleClass(role)}`;
    swatch.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    text.textContent = info?.label ?? role;
    item.append(swatch, text);
    return item;
  });
  legendEl.replaceChildren(...items);
}

function lookup(getRenderer, type) {
  try {
    const renderer = getRenderer?.(type);
    return renderer && typeof renderer.create === "function" ? renderer : null;
  } catch {
    return null;
  }
}

function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
