// stack: a vertical pile, the top on top with a "вершина" caption.
//
// state: { values: [bottom … top], highlight: { role: [index…] }, pointers: { name: index } }
// Keys are indexes from the bottom (0), as in the lesson file.

import { register } from "./registry.js";
import { caption, emptyNote, formatValue, h, markRoles, pointerIndex, roleIndex } from "./common.js";

register("stack", {
  create(el, def, ctx) {
    return {
      update(state) {
        const values = Array.isArray(state?.values) ? state.values : [];
        el.replaceChildren(values.length ? pile(values, state, ctx) : emptyNote(ctx));
      },
      destroy() {
        el.replaceChildren();
      },
    };
  },
});

function pile(values, state, ctx) {
  const rolesOf = roleIndex(state?.highlight, ctx);
  const pointersAt = pointerIndex(state?.pointers);
  const top = values.length - 1;

  // Top first, so the list reads from the top down, as the stack is used.
  const items = values
    .map((value, i) => {
      const cell = h("span", { className: "oa-cell" }, formatValue(value));
      markRoles(cell, rolesOf(i), ctx);
      const notes = [...pointersAt(i).map((name) => `← ${name}`)];
      if (i === top) notes.unshift(`← ${caption(ctx, "top")}`);
      return h(
        "li",
        { className: "oa-stack-item", dataset: { key: String(i) } },
        cell,
        h("span", { className: "oa-stack-note" }, notes.join("  ")),
      );
    })
    .reverse();

  return h("ul", { className: "oa-stack" }, items);
}
