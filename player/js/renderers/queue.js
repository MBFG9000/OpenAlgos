// player/js/renderers/queue.js
//
// Рендерер очереди: горизонтальный ряд, крайние элементы подписаны
// «начало» и «конец». Пустая очередь показывает «пусто».
//
// Состояние: { values: [начало … конец], highlight: { роль: [индексы] }, pointers: { имя: индекс } }
// Ключ элемента — индекс в массиве values.

import { register } from "./registry.js";
import { root, box, text } from "./svg.js";

const CELL_W = 56;
const CELL_H = 44;
const GAP = 6;
const LABEL_H = 20; // полоса под «начало» и «конец»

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

  const width = values.length * CELL_W + (values.length - 1) * GAP;
  const height = CELL_H + LABEL_H;
  const svg = root(width, height, { width, height, class: "queue-svg" });

  const colors = colorByIndex(state.highlight, ctx);
  const marks = pointersByIndex(state.pointers);
  const last = values.length - 1;

  values.forEach((value, i) => {
    const x = i * (CELL_W + GAP);
    const roleClass = colors.get(i);

    svg.append(box(x, 0, CELL_W, CELL_H, {
      class: roleClass ? `queue-cell ${roleClass}` : "queue-cell",
    }));
    svg.append(text(value, x + CELL_W / 2, CELL_H / 2, { class: "queue-value" }));

    const labels = [];
    if (i === 0) labels.push("начало");
    if (i === last && last !== 0) labels.push("конец");
    labels.push(...(marks.get(i) ?? []));
    if (labels.length > 0) {
      svg.append(text(labels.join(", "), x + CELL_W / 2, CELL_H + LABEL_H / 2, {
        class: "queue-label",
      }));
    }
  });

  return svg;
}

register("queue", {
  create(host, def, ctx) {
    const wrap = document.createElement("div");
    wrap.className = "renderer-queue";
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