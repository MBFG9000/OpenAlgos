// queue: a horizontal row, the front (next to leave) on the left and the back on the right.
//
// state: { values: [front … back], highlight: { role: [index…] }, pointers: { name: index } }

import { register } from "./registry.js";
import { cellRow, emptyNote } from "./common.js";

register("queue", {
  create(el, def, ctx) {
    return {
      update(state) {
        const values = Array.isArray(state?.values) ? state.values : [];
        el.replaceChildren(values.length ? cellRow(values, state, ctx, { edges: true }) : emptyNote(ctx));
      },
      destroy() {
        el.replaceChildren();
      },
    };
  },
});
