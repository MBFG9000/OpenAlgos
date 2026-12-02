// player/js/renderers/stack.js
//
// Рендерер стека: вертикальная стопка, верхний элемент подписан «вершина».
// Пустой стек показывает «пусто», а не исчезает.
//
// Состояние: { values: [низ … верх], highlight: { роль: [индексы] }, pointers: { имя: индекс } }
// Ключ элемента — индекс в массиве values.

import { register } from "./registry.js";
import { root, box, text } from "./svg.js";

const CELL_W = 96;
const CELL_H = 36;
const GAP = 4;
const LABEL_W = 78; // полоса справа под «вершина» и указатели

/** Индекс → класс цвета первой роли из ctx.roles, которая его содержит. */
function colorByIndex(highlight, ctx) {
  const map = new Map();
  if (!highlight) return map;
  for (const role of ctx.roles) {
    const indices = highlight[role];
    if (!Array.isArray(indices)) continue;
    for (const i of indices) if (!map.has(i)) map.set(i, ctx.roleClass(role));
  }
  return map;
}

/** Индекс → подписи указателей, стоящих на нём. */
function pointersByIndex(pointers) {
  const map = new Map();
  for (const [name, index] of Object.entries(pointers ?? {})) {
    if (!Number.isInteger(index)) continue;
    if (!map.has(index)) map.set(index, []);
    map.get(index).push(name);
  }
  return map;
}

function draw(state, ctx) {
  const values = Array.isArray(state?.values) ? state.values : [];

  if (values.length === 0) {
    const empty = document.createElement("p");
    empty.className = "renderer-empty";
    empty.textContent = "пусто";
    return empty;
  }

  const width = CELL_W + LABEL_W;
  const height = values.length * CELL_H + (values.length - 1) * GAP;
  const svg = root(width, height, { width, height, class: "stack-svg" });

  const colors = colorByIndex(state.highlight, ctx);
  const marks = pointersByIndex(state.pointers);
  const top = values.length - 1;

  values.forEach((value, i) => {
    // вершина сверху: дно (индекс 0) уходит вниз
    const y = (top - i) * (CELL_H + GAP);
    const roleClass = colors.get(i);

    svg.append(box(0, y, CELL_W, CELL_H, {
      class: roleClass ? `stack-cell ${roleClass}` : "stack-cell",
    }));
    svg.append(text(value, CELL_W / 2, y + CELL_H / 2, { class: "stack-value" }));

    const labels = [];
    if (i === top) labels.push("вершина");
    labels.push(...(marks.get(i) ?? []));
    if (labels.length > 0) {
      svg.append(text(labels.join(", "), CELL_W + 8, y + CELL_H / 2, {
        class: "stack-label",
        "text-anchor": "start",
      }));
    }
  });

  return svg;
}

register("stack", {
  create(host, def, ctx) {
    const wrap = document.createElement("div");
    wrap.className = "renderer-stack";
    host.replaceChildren(wrap);
    return {
      update(state) {
        wrap.replaceChildren(draw(state, ctx));
      },
      destroy() {
        host.replaceChildren();
      },
    };
  },
});