// tree: a binary tree laid out by itself: x = position in in-order traversal, y = depth.
// This layout never crosses edges and needs no coordinates in the lesson.
//
// state: { root, nodes: [{ id, value, left, right }], highlight: { role: [id…] }, pointers: { name: id } }

import { register } from "./registry.js";
import { emptyNote, formatValue, isObject, pointerIndex, roleIndex, roleText } from "./common.js";
import { POINTER_LINE, canvas, fitFont, pointerLabels, round, s } from "./svg.js";

const R = 19; // node radius
const STEP_X = 46; // distance between neighbours in in-order
const STEP_Y = 66; // distance between levels
const PAD = 12;

register("tree", {
  create(el, def, ctx) {
    return {
      update(state) {
        const layout = layOut(state);
        el.replaceChildren(layout.order.length ? draw(layout, state, def, ctx) : emptyNote(ctx));
      },
      destroy() {
        el.replaceChildren();
      },
    };
  },
});

/** In-order positions and depths of the nodes reachable from root. Bad links are skipped. */
function layOut(state) {
  const nodes = Array.isArray(state?.nodes) ? state.nodes.filter(isObject) : [];
  const byId = new Map(nodes.map((n) => [String(n.id), n]));
  const order = [];
  const depth = new Map();
  const seen = new Set();

  const walk = (id, d) => {
    if (id === null || id === undefined) return;
    const key = String(id);
    const node = byId.get(key);
    if (!node || seen.has(key)) return; // missing child or a cycle: draw what is valid
    seen.add(key);
    walk(node.left, d + 1);
    depth.set(key, d);
    order.push(node);
    walk(node.right, d + 1);
  };
  walk(state?.root, 0);

  return { order, depth, byId };
}

function draw({ order, depth, byId }, state, def, ctx) {
  const rolesOf = roleIndex(state?.highlight, ctx);
  const pointersAt = pointerIndex(state?.pointers);

  const maxPointers = Math.max(0, ...order.map((n) => pointersAt(n.id).length));
  const top = PAD + R + maxPointers * POINTER_LINE + (maxPointers ? 6 : 0);
  const maxDepth = Math.max(...depth.values());

  const pos = new Map();
  order.forEach((node, i) => {
    pos.set(String(node.id), { x: PAD + R + i * STEP_X, y: top + depth.get(String(node.id)) * STEP_Y });
  });

  const width = PAD * 2 + R * 2 + (order.length - 1) * STEP_X;
  const height = top + maxDepth * STEP_Y + R + PAD;
  const summary = order.map((n) => describe(n, rolesOf(n.id), ctx)).join("; ");
  const svg = canvas(width, height, `${def.label || def.id}: ${summary}`);

  const edges = s("g", { className: "oa-edges" });
  const nodes = s("g", { className: "oa-nodes" });
  const labels = s("g", { className: "oa-labels" });

  for (const node of order) {
    const p = pos.get(String(node.id));
    for (const child of [node.left, node.right]) {
      const c = child === null || child === undefined ? null : pos.get(String(child));
      if (c && byId.has(String(child))) {
        edges.append(s("line", { className: "oa-link", x1: p.x, y1: p.y, x2: round(c.x), y2: round(c.y) }));
      }
    }

    const roles = rolesOf(node.id);
    const text = formatValue(node.value);
    const g = s(
      "g",
      { className: "oa-node", "data-key": String(node.id) },
      s("title", {}, describe(node, roles, ctx)),
      s("circle", { cx: round(p.x), cy: round(p.y), r: R }),
      s("text", { x: round(p.x), y: round(p.y), "font-size": fitFont(text, R) }, text),
    );
    if (roles.length) {
      g.classList.add("oa-marked", ctx.roleClass(roles[0]));
      g.dataset.roles = roles.join(" ");
    }
    nodes.append(g);

    const names = pointersAt(node.id);
    if (names.length) labels.append(...pointerLabels(p.x, p.y - R - 6, names));
  }

  svg.append(edges, nodes, labels);
  return svg;
}

function describe(node, roles, ctx) {
  const value = formatValue(node.value);
  return roles.length ? `${value} (${roleText(roles, ctx)})` : value;
}
