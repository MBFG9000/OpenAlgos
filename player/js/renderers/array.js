// player/js/renderers/array.js
//
// Рендерер массива: ячейки со значениями, индексы под ними, указатели
// подписанными стрелками сверху. Два указателя на одной ячейке встают
// друг над другом.
//
// Состояние: { values: [5, 3, 8], highlight: { роль: [индексы] }, pointers: { имя: индекс } }
// Ключ элемента — индекс.

import { register } from "./registry.js";
import { root, box, text, el } from "./svg.js";

const CELL_W = 56;   // ширина ячейки
const CELL_H = 48;   // высота ячейки
const GAP = 8;       // зазор между ячейками
const INDEX_H = 22;  // полоса под индексами
const ROW_H = 20;    // высота строки подписей указателей
const ARROW_H = 8;   // высота стрелки над ячейкой

const cellX = (i) => i * (CELL_W + GAP);

/**
 * Индекс → класс цвета первой роли из ctx.roles, которая его содержит.
 * Порядок ролей в уроке задаёт приоритет цвета при наложении.
 */
function colorByIndex(highlight, ctx) {
  const map = new Map();
  if (!highlight) return map;
  for (const role of ctx.roles) {
    const indices = highlight[role];
    if (!Array.isArray(indices)) continue;
    for (const i of indices) {
      if (!map.has(i)) map.set(i, ctx.roleClass(role));
    }
  }
  return map;
}

/** Указатели, сгруппированные по ячейкам, и максимальная глубина стопки. */
function layoutPointers(pointers) {
  const perCell = new Map();
  for (const [name, index] of Object.entries(pointers ?? {})) {
    if (!Number.isInteger(index)) continue;
    if (!perCell.has(index)) perCell.set(index, []);
    perCell.get(index).push(name);
  }
  const depth = perCell.size === 0
    ? 0
    : Math.max(...[...perCell.values()].map((names) => names.length));
  return { perCell, depth };
}

function draw(state, ctx) {
  const values = Array.isArray(state?.values) ? state.values : [];

  if (values.length === 0) {
    const empty = document.createElement("p");
    empty.className = "renderer-empty";
    empty.textContent = "пусто";
    return empty;
  }

  const { perCell, depth } = layoutPointers(state.pointers);
  const topH = depth > 0 ? depth * ROW_H + ARROW_H : 0;
  const width = values.length * CELL_W + (values.length - 1) * GAP;
  const height = topH + CELL_H + INDEX_H;

  // width и height атрибутами: так svg не растягивается на весь блок,
  // а max-width в CSS ужимает его, если ячеек много
  const svg = root(width, height, { width, height, class: "array-svg" });
  const colors = colorByIndex(state.highlight, ctx);

  values.forEach((value, i) => {
    const x = cellX(i);
    const roleClass = colors.get(i);
    svg.append(box(x, topH, CELL_W, CELL_H, {
      class: roleClass ? `array-cell ${roleClass}` : "array-cell",
    }));
    svg.append(text(value, x + CELL_W / 2, topH + CELL_H / 2, { class: "array-value" }));
    svg.append(text(i, x + CELL_W / 2, topH + CELL_H + INDEX_H / 2, { class: "array-index" }));
  });

  for (const [index, names] of perCell) {
    const cx = cellX(index) + CELL_W / 2;
    svg.append(el("polygon", {
      points: `${cx - 5},${topH - ARROW_H} ${cx + 5},${topH - ARROW_H} ${cx},${topH - 1}`,
      class: "array-arrow",
    }));
    // последняя подпись стоит ближе всего к ячейке
    names.forEach((name, k) => {
      const fromBottom = names.length - 1 - k;
      const y = topH - ARROW_H - fromBottom * ROW_H - ROW_H / 2;
      svg.append(text(name, cx, y, { class: "array-pointer" }));
    });
  }

  return svg;
}

register("array", {
  create(host, def, ctx) {
    const wrap = document.createElement("div");
    wrap.className = "renderer-array";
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