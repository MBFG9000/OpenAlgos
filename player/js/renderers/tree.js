// player/js/renderers/tree.js
//
// Рендерер двоичного дерева. Раскладка: x — порядковый номер узла при
// симметричном обходе, y — глубина. Простое правило, при котором рёбра
// никогда не пересекаются.
//
// Состояние: { root, nodes: [{ id, value, left, right }], highlight, pointers }
// Ключ элемента — id узла; left и right содержат id ребёнка или null.

import { register } from "./registry.js";
import { root as svgRoot, line, circle, text } from "./svg.js";

const NODE_R = 18;  // радиус кружка
const COL_W = 52;   // шаг по горизонтали между соседями в обходе
const ROW_H = 64;   // шаг по вертикали между уровнями
const PAD = 26;     // поля, чтобы кружки и подписи не срезались

/** id узла → класс цвета первой роли из ctx.roles, которая его содержит. */
function colorById(highlight, ctx) {
  const map = new Map();
  if (!highlight) return map;
  for (const role of ctx.roles) {
    const ids = highlight[role];
    if (!Array.isArray(ids)) continue;
    for (const id of ids) if (!map.has(id)) map.set(id, ctx.roleClass(role));
  }
  return map;
}

/** id узла → подписи указателей, стоящих на нём. */
function pointersById(pointers) {
  const map = new Map();
  for (const [name, id] of Object.entries(pointers ?? {})) {
    if (id == null) continue;
    if (!map.has(id)) map.set(id, []);
    map.get(id).push(name);
  }
  return map;
}

/**
 * Симметричный обход без рекурсии: на вырожденном дереве (цепочке)
 * рекурсия могла бы упереться в глубину стека.
 */
function layout(rootId, nodes) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const pos = new Map();
  let order = 0;
  let maxDepth = 0;

  const stack = [{ id: rootId, depth: 0, phase: "left" }];
  while (stack.length > 0) {
    const frame = stack.pop();
    const node = byId.get(frame.id);
    if (!node) continue;

    if (frame.phase === "left") {
      stack.push({ id: frame.id, depth: frame.depth, phase: "self" });
      if (node.left != null) stack.push({ id: node.left, depth: frame.depth + 1, phase: "left" });
    } else {
      pos.set(frame.id, { col: order++, depth: frame.depth });
      maxDepth = Math.max(maxDepth, frame.depth);
      if (node.right != null) stack.push({ id: node.right, depth: frame.depth + 1, phase: "left" });
    }
  }

  return { byId, pos, cols: order, maxDepth };
}

const cx = (col) => PAD + col * COL_W;
const cy = (depth) => PAD + depth * ROW_H;

function draw(state, ctx) {
  const nodes = Array.isArray(state?.nodes) ? state.nodes : [];

  if (nodes.length === 0 || state?.root == null) {
    const empty = document.createElement("p");
    empty.className = "renderer-empty";
    empty.textContent = "пусто";
    return empty;
  }

  const { byId, pos, cols, maxDepth } = layout(state.root, nodes);
  const width = PAD * 2 + Math.max(0, cols - 1) * COL_W;
  const height = PAD * 2 + maxDepth * ROW_H;
  const svg = svgRoot(width, height, { width, height, class: "tree-svg" });

  const colors = colorById(state.highlight, ctx);
  const marks = pointersById(state.pointers);

  // рёбра рисуются первыми, чтобы кружки закрыли их концы
  for (const node of nodes) {
    const from = pos.get(node.id);
    if (!from) continue;
    for (const childId of [node.left, node.right]) {
      const to = childId != null ? pos.get(childId) : undefined;
      if (!to) continue;
      svg.append(line(cx(from.col), cy(from.depth), cx(to.col), cy(to.depth), {
        class: "tree-edge",
      }));
    }
  }

  for (const node of nodes) {
    const p = pos.get(node.id);
    if (!p) continue;
    const x = cx(p.col);
    const y = cy(p.depth);
    const roleClass = colors.get(node.id);

    svg.append(circle(x, y, NODE_R, {
      class: roleClass ? `tree-node ${roleClass}` : "tree-node",
    }));
    svg.append(text(node.value ?? node.id, x, y, { class: "tree-value" }));

    const labels = marks.get(node.id);
    if (labels) {
      svg.append(text(labels.join(", "), x, y - NODE_R - 9, { class: "tree-pointer" }));
    }
  }

  return svg;
}

register("tree", {
  create(host, def, ctx) {
    const wrap = document.createElement("div");
    wrap.className = "renderer-tree";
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