// player/js/renderers/svg.js
//
// Маленькие помощники для рисования SVG. Их используют все рендереры,
// чтобы не повторять document.createElementNS в каждом файле.
// Модуль ничего не импортирует и ничего не знает о плеере.

const NS = "http://www.w3.org/2000/svg";

/**
 * Создать SVG-элемент.
 * @param {string} tag - имя тега, например "rect" или "text"
 * @param {Object} [attrs] - атрибуты элемента; null и undefined пропускаются
 * @param {Array} [children] - дочерние узлы
 */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === undefined) continue;
    node.setAttribute(name, String(value));
  }
  node.append(...children);
  return node;
}

/**
 * Корневой <svg>. viewBox задаёт свою систему координат, поэтому рендерер
 * рисует в удобных числах, а preserveAspectRatio держит рисунок по центру
 * при любом размере блока на странице.
 */
export function root(width, height, attrs = {}) {
  return el("svg", {
    viewBox: `0 0 ${width} ${height}`,
    preserveAspectRatio: "xMidYMid meet",
    ...attrs,
  });
}

/** Текст, выровненный по центру и по горизонтали, и по вертикали. */
export function text(value, x, y, attrs = {}) {
  return el("text", {
    x, y,
    "text-anchor": "middle",
    "dominant-baseline": "middle",
    ...attrs,
  }, [document.createTextNode(String(value))]);
}

/** Прямоугольник со скруглением: ячейка массива, элемент стека или очереди. */
export function box(x, y, w, h, attrs = {}) {
  return el("rect", { x, y, width: w, height: h, rx: 4, ...attrs });
}

/** Прямая линия: ребро дерева или графа. */
export function line(x1, y1, x2, y2, attrs = {}) {
  return el("line", { x1, y1, x2, y2, ...attrs });
}

/** Кружок: узел дерева или графа. */
export function circle(cx, cy, r, attrs = {}) {
  return el("circle", { cx, cy, r, ...attrs });
}