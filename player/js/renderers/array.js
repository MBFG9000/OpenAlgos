// array: a row of cells with indexes below and pointers (i, j, mid …) above.
//
// state: { values: [5, 3, 8], highlight: { role: [index…] }, pointers: { name: index } }

import { register } from "./registry.js";
import { cellRow, emptyNote } from "./common.js";

register("array", {
  create(el, def, ctx) {
    return {
      update(state) {
        const values = Array.isArray(state?.values) ? state.values : [];
        el.replaceChildren(values.length ? cellRow(values, state, ctx) : emptyNote(ctx));
      },
      destroy() {
        el.replaceChildren();
      },
    };
  },
});
