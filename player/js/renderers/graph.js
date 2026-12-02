// player/js/renderers/graph.js
//
// Рендерер графа. Координаты узлов приходят в состоянии в диапазоне 0–100,
// рендерер сам масштабирует их под размер сцены — так урок задаёт раскладку,
// не зная ничего про пиксели.
//
// Состояние: { directed, nodes: [{ id, label, x, y }], edges: [{ from, to, weight }], highlight, pointers }
// Ключ элемента — id узла либо ребро в виде "A-B".

import { register } from "./registry.js";
import { root as svgRoot, el, line, circle, text } from "./svg.js";

const NODE_R = 20;   // радиус кружка
const PAD = 32;      // поля под подписи указателей
const SCALE = 3.4;   // из единиц 0–100 в единицы viewBox
const ARROW = 10;    // длина наконечника стрелки
const WEIGHT_OFF = 11; // насколько отодвинуть вес от линии ребра

/** Ключ → класс цвета первой роли из ctx.roles, которая его содержит. */
function colorByKey(highlight, ctx) {
  const map = new Map();
  if (!highlight) return map;
  for (const role of ctx.roles) {
    const keys = highlight[role];
    if (!Array.isArray(keys)) continue;
    for (const key of keys) if (!map.has(key)) map.set(key, ctx.roleClass(role));
  }
  return map;
}

function pointersById(pointers) {
  const map = new Map();
  for (const [name, id] of Object.entries(pointers ?? {})) {
    if (id == null) continue;
    if (!map.has(id)) map.set(id, []);
    map.get(id).push(name);
  }
  return map;
}

/** Укоротить отрезок с конца на `by`, чтобы линия и стрелка не заходили на кружок. */
function trim(x1, y1, x2, y2, by) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  return {
    x1: x1 + ux * by,
    y1: y1 + uy * by,
    x2: x2 - ux * by,
    y2: y2 - uy * by,
    ux,
    uy,
  };
}

/** Треугольник-наконечник в точке (x, y), смотрящий по направлению (ux, uy). */
function arrowHead(x, y, ux, uy) {
  const bx = x - ux * ARROW;
  const by = y - uy * ARROW;
  const px = -uy * (ARROW * 0.45);
  const py = ux * (ARROW * 0.45);
  return el("polygon", {
    points: `${x},${y} ${bx + px},${by + py} ${bx - px},${by - py}`,
    class: "graph-arrow",
  });
}

function draw(state, ctx) {
  const nodes = Array.isArray(state?.nodes) ? state.nodes : [];

  if (nodes.length === 0) {
    const empty = document.createElement("p");
    empty.className = "renderer-empty";
    empty.textContent = "пусто";
    return empty;
  }

  const edges = Array.isArray(state.edges) ? state.edges : [];
  const directed = state.directed === true;

  // рамка по реальным координатам узлов, а не по всему диапазону 0–100:
  // иначе вокруг компактного графа остаётся много пустого места
  const xs = nodes.map((n) => Number(n.x) || 0);
  const ys = nodes.map((n) => Number(n.y) || 0);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const width = PAD * 2 + Math.max(1, Math.max(...xs) - minX) * SCALE;
  const height = PAD * 2 + Math.max(1, Math.max(...ys) - minY) * SCALE;

  const svg = svgRoot(width, height, { width, height, class: "graph-svg" });

  const pos = new Map(
    nodes.map((n) => [n.id, {
      x: PAD + ((Number(n.x) || 0) - minX) * SCALE,
      y: PAD + ((Number(n.y) || 0) - minY) * SCALE,
    }])
  );

  const colors = colorByKey(state.highlight, ctx);
  const marks = pointersById(state.pointers);

  // рёбра первыми, чтобы кружки закрыли их концы
  for (const edge of edges) {
    const a = pos.get(edge.from);
    const b = pos.get(edge.to);
    if (!a || !b) continue;

    // у неориентированного графа ребро ищется в обе стороны
    const roleClass =
      colors.get(`${edge.from}-${edge.to}`) ??
      (directed ? undefined : colors.get(`${edge.to}-${edge.from}`));

    const seg = trim(a.x, a.y, b.x, b.y, NODE_R);
    const cls = ["graph-edge"];
    if (roleClass) cls.push("graph-edge-marked", roleClass);
    svg.append(line(seg.x1, seg.y1, seg.x2, seg.y2, { class: cls.join(" ") }));

    if (directed) {
      svg.append(arrowHead(seg.x2, seg.y2, seg.ux, seg.uy));
    }

    if (edge.weight != null) {
      // вес сдвинут перпендикулярно линии, чтобы не лежать поверх неё
      const mx = (seg.x1 + seg.x2) / 2;
      const my = (seg.y1 + seg.y2) / 2;
      svg.append(text(edge.weight, mx - seg.uy * WEIGHT_OFF, my + seg.ux * WEIGHT_OFF, {
        class: "graph-weight",
      }));
    }
  }

  for (const node of nodes) {
    const p = pos.get(node.id);
    if (!p) continue;
    const roleClass = colors.get(node.id);

    svg.append(circle(p.x, p.y, NODE_R, {
      class: roleClass ? `graph-node ${roleClass}` : "graph-node",
    }));
    svg.append(text(node.label ?? node.id, p.x, p.y, { class: "graph-label" }));

    const labels = marks.get(node.id);
    if (labels) {
      svg.append(text(labels.join(", "), p.x, p.y - NODE_R - 10, { class: "graph-pointer" }));
    }
  }

  return svg;
}

register("graph", {
  create(host, def, ctx) {
    const wrap = document.createElement("div");
    wrap.className = "renderer-graph";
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