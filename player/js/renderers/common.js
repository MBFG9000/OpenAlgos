// Helpers shared by the renderers: element creation, roles, pointers, values and captions.
// SVG elements themselves are created with svg.js; the SVG part below only adds labels on top of it.
//
// ctx comes from the scene (views/scene-view.js):
//   ctx.roleClass(role)  CSS class of the role's color, e.g. "role-yellow"
//   ctx.roles            role names in declaration order = color priority when roles overlap
//   ctx.roleLabel(role)  the role's label for the legend, e.g. "Сравниваем"   (optional)
//   ctx.locale           language of the lesson: "ru", "kk" or "en"           (optional)
// The optional fields have fallbacks, so a renderer also works with a minimal ctx.

import { root, text } from "./svg.js";

const CAPTIONS = {
  ru: { empty: "пусто", top: "вершина", front: "начало", back: "конец", changed: "изменилась" },
  kk: { empty: "бос", top: "төбесі", front: "басы", back: "соңы", changed: "өзгерді" },
  en: { empty: "empty", top: "top", front: "front", back: "back", changed: "changed" },
};

/** A short caption in the lesson's language ("пусто", "вершина" …). */
export function caption(ctx, key) {
  return (CAPTIONS[ctx?.locale] ?? CAPTIONS.ru)[key];
}

/** Create an HTML element: h("div", { className: "x" }, "text", child, [more children]). */
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "className") node.className = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else node.setAttribute(key, value === true ? "" : String(value));
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

/** How a value from a lesson is shown in a cell. Text is always set with textContent. */
export function formatValue(value) {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/**
 * Roles of every element on this step.
 * Returns `rolesOf(...keys)`: the roles of the elements with these keys, sorted by priority,
 * so rolesOf(key)[0] is the role that decides the color. Keys are compared as strings,
 * so 4 and "4" are the same element.
 */
export function roleIndex(highlight, ctx) {
  const byKey = new Map();
  if (isObject(highlight)) {
    for (const [role, keys] of Object.entries(highlight)) {
      if (!Array.isArray(keys)) continue;
      for (const key of keys) {
        const k = String(key);
        if (!byKey.has(k)) byKey.set(k, new Set());
        byKey.get(k).add(role);
      }
    }
  }
  const declared = Array.isArray(ctx?.roles) ? ctx.roles : [];
  const rank = (role) => {
    const i = declared.indexOf(role);
    return i === -1 ? declared.length : i;
  };
  return (...keys) => {
    const roles = new Set();
    for (const key of keys) for (const role of byKey.get(String(key)) ?? []) roles.add(role);
    return [...roles].sort((a, b) => rank(a) - rank(b));
  };
}

/** Pointer names per element key: { i: 0, j: 0 } → "0" → ["i", "j"]. */
export function pointerIndex(pointers) {
  const byKey = new Map();
  if (isObject(pointers)) {
    for (const [name, key] of Object.entries(pointers)) {
      if (key === null || key === undefined) continue;
      const k = String(key);
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k).push(name);
    }
  }
  return (key) => byKey.get(String(key)) ?? [];
}

/** Role labels for text alternatives: ["compare"] → "Сравниваем". */
export function roleText(roles, ctx) {
  return roles.map((role) => (typeof ctx?.roleLabel === "function" ? ctx.roleLabel(role) : role)).join(", ");
}

/**
 * Paint an HTML element with its roles: the first role gives the color, a thick outline and bold
 * text show the mark without relying on color, and the role names are added for screen readers.
 */
export function markRoles(node, roles, ctx) {
  if (!roles.length) return;
  node.classList.add("oa-marked", ctx.roleClass(roles[0]));
  node.dataset.roles = roles.join(" ");
  const text = roleText(roles, ctx);
  node.title = text;
  node.append(h("span", { className: "visually-hidden" }, ` (${text})`));
}

/** Text shown instead of an empty structure. */
export function emptyNote(ctx) {
  return h("p", { className: "oa-empty" }, caption(ctx, "empty"));
}

/** A horizontal row of cells with pointers above and indexes below (array, queue). */
export function cellRow(values, state, ctx, { edges = false } = {}) {
  const rolesOf = roleIndex(state?.highlight, ctx);
  const pointersAt = pointerIndex(state?.pointers);
  const last = values.length - 1;

  return h(
    "ol",
    { className: "oa-row", start: 0 },
    values.map((value, i) => {
      const cell = h("span", { className: "oa-cell" }, formatValue(value));
      markRoles(cell, rolesOf(i), ctx);
      return h(
        "li",
        { className: "oa-col", dataset: { key: String(i) } },
        h("span", { className: "oa-ptrs" }, pointersAt(i).map((name) => h("span", { className: "oa-ptr" }, name))),
        cell,
        h("span", { className: "oa-idx", "aria-hidden": "true" }, String(i)),
        edges ? h("span", { className: "oa-edge" }, edgeCaption(i, last, ctx)) : null,
      );
    }),
  );
}

function edgeCaption(i, last, ctx) {
  const parts = [];
  if (i === 0) parts.push(caption(ctx, "front"));
  if (i === last) parts.push(caption(ctx, "back"));
  return parts.join(" · ");
}

export function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ---------- SVG (tree, graph) ----------

/** Height of one pointer label line, in drawing units. */
export const POINTER_LINE = 16;

/**
 * The root <svg> of a drawing `width` × `height` units, with a text alternative. It is drawn at its
 * natural size and shrinks with the panel (max-width: 100% in renderers.css), so a small tree is not
 * blown up to the full width and a large one never needs horizontal scrolling.
 */
export function canvas(width, height, label) {
  const w = round(width);
  const h = round(height);
  return root(w, h, { class: "oa-svg", width: w, height: h, role: "img", "aria-label": label });
}

/** Pointer names stacked above a point (`bottom` is the baseline of the lowest one, which gets the arrow). */
export function pointerLabels(x, bottom, names) {
  return names.map((name, i) =>
    text(i === names.length - 1 ? `${name} ↓` : name, round(x), round(bottom - (names.length - 1 - i) * POINTER_LINE), {
      class: "oa-svg-ptr",
      "dominant-baseline": "auto",
    }),
  );
}

/** A small label (edge weight) centred on x, y, with a halo so it stays readable on top of lines. */
export function svgLabel(value, x, y, className) {
  return text(value, round(x), round(y), { class: className });
}

/** Font size that keeps `value` inside a circle of radius r. */
export function fitFont(value, r) {
  const len = String(value).length;
  if (len <= 2) return 15;
  if (len === 3) return 13;
  return Math.max(9, Math.floor((r * 2.6) / len));
}

export function round(n) {
  return Math.round(n * 10) / 10;
}
