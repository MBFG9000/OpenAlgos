// graph: nodes at x, y from the lesson (0–100, scaled to the drawing), edges with optional weights,
// arrows when the graph is directed.
//
// state: { directed, nodes: [{ id, label, x, y }], edges: [{ from, to, weight }],
//          highlight: { role: [nodeId | "A-B"…] }, pointers: { name: nodeId } }
// An edge key is "from-to"; in an undirected graph "A-B" and "B-A" are the same edge.

import { register } from "./registry.js";
import { emptyNote, formatValue, isObject, pointerIndex, roleIndex, roleText } from "./common.js";
import { POINTER_LINE, canvas, fitFont, label, pointerLabels, round, s } from "./svg.js";

const WIDTH = 640;
const HEIGHT = 380;
const R = 20; // node radius
const ARROW = 11; // arrowhead length
const PAD = 14;

register("graph", {
  create(el, def, ctx) {
    return {
      update(state) {
        const nodes = Array.isArray(state?.nodes) ? state.nodes.filter(isObject) : [];
        el.replaceChildren(nodes.length ? draw(nodes, state, def, ctx) : emptyNote(ctx));
      },
      destroy() {
        el.replaceChildren();
      },
    };
  },
});

function draw(nodes, state, def, ctx) {
  const directed = state?.directed === true;
  const rolesOf = roleIndex(state?.highlight, ctx);
  const pointersAt = pointerIndex(state?.pointers);
  const edges = Array.isArray(state?.edges) ? state.edges.filter(isObject) : [];

  // Room above the highest node for its pointer labels.
  const maxPointers = Math.max(0, ...nodes.map((n) => pointersAt(n.id).length));
  const top = PAD + R + maxPointers * POINTER_LINE + (maxPointers ? 6 : 0);
  const left = PAD + R;
  const innerW = WIDTH - 2 * left;
  const innerH = HEIGHT - top - PAD - R;

  const pos = new Map(
    nodes.map((n) => [String(n.id), { x: left + (clamp(n.x) / 100) * innerW, y: top + (clamp(n.y) / 100) * innerH }]),
  );

  const summary = nodes.map((n) => describeNode(n, rolesOf(n.id), ctx)).join("; ");
  const svg = canvas(WIDTH, HEIGHT, `${def.label || def.id}: ${summary}`);
  const edgeLayer = s("g", { className: "oa-edges" });
  const nodeLayer = s("g", { className: "oa-nodes" });
  const labelLayer = s("g", { className: "oa-labels" });

  for (const edge of edges) {
    const a = pos.get(String(edge.from));
    const b = pos.get(String(edge.to));
    if (!a || !b || a === b) continue;

    const key = `${edge.from}-${edge.to}`;
    const roles = directed ? rolesOf(key) : rolesOf(key, `${edge.to}-${edge.from}`);
    const g = s("g", { className: "oa-edge-line", "data-key": key }, s("title", {}, describeEdge(edge, directed, roles, ctx)));
    if (roles.length) {
      g.classList.add("oa-marked", ctx.roleClass(roles[0]));
      g.dataset.roles = roles.join(" ");
    }

    // Lines stop at the circle's border, so arrows never go under a node.
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const start = { x: a.x + ux * R, y: a.y + uy * R };
    const tip = { x: b.x - ux * R, y: b.y - uy * R };
    const end = directed ? { x: tip.x - ux * ARROW, y: tip.y - uy * ARROW } : tip;

    g.append(s("line", { x1: round(start.x), y1: round(start.y), x2: round(end.x), y2: round(end.y) }));
    if (directed) {
      const w = ARROW * 0.55;
      const points = [
        [tip.x, tip.y],
        [end.x - uy * w, end.y + ux * w],
        [end.x + uy * w, end.y - ux * w],
      ];
      g.append(s("polygon", { className: "oa-arrow", points: points.map((p) => p.map(round).join(",")).join(" ") }));
    }
    edgeLayer.append(g);

    if (edge.weight !== undefined && edge.weight !== null) {
      // Beside the middle of the edge, on the side away from the line.
      const mx = (a.x + b.x) / 2 - uy * 11;
      const my = (a.y + b.y) / 2 + ux * 11 + 4;
      labelLayer.append(label(mx, my, formatValue(edge.weight), "oa-svg-weight"));
    }
  }

  for (const node of nodes) {
    const p = pos.get(String(node.id));
    const roles = rolesOf(node.id);
    const text = formatValue(node.label ?? node.id);
    const g = s(
      "g",
      { className: "oa-node", "data-key": String(node.id) },
      s("title", {}, describeNode(node, roles, ctx)),
      s("circle", { cx: round(p.x), cy: round(p.y), r: R }),
      s("text", { x: round(p.x), y: round(p.y), "font-size": fitFont(text, R) }, text),
    );
    if (roles.length) {
      g.classList.add("oa-marked", ctx.roleClass(roles[0]));
      g.dataset.roles = roles.join(" ");
    }
    nodeLayer.append(g);

    const names = pointersAt(node.id);
    if (names.length) labelLayer.append(...pointerLabels(p.x, p.y - R - 6, names));
  }

  svg.append(edgeLayer, nodeLayer, labelLayer);
  return svg;
}

function clamp(n) {
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 50;
}

function describeNode(node, roles, ctx) {
  const name = formatValue(node.label ?? node.id);
  return roles.length ? `${name} (${roleText(roles, ctx)})` : name;
}

function describeEdge(edge, directed, roles, ctx) {
  const arrow = directed ? "→" : "—";
  const weight = edge.weight === undefined || edge.weight === null ? "" : `, ${formatValue(edge.weight)}`;
  const text = `${edge.from} ${arrow} ${edge.to}${weight}`;
  return roles.length ? `${text} (${roleText(roles, ctx)})` : text;
}
