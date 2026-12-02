// variables: a table "name = value". A value that changed since the previous step is marked.
//
// state: { values: { name: value }, highlight: { role: [name…] } }

import { register } from "./registry.js";
import { caption, emptyNote, formatValue, h, isObject, markRoles, roleIndex } from "./common.js";

register("variables", {
  create(el, def, ctx) {
    return {
      update(state, prevState) {
        const values = isObject(state?.values) ? state.values : {};
        const before = isObject(prevState?.values) ? prevState.values : null;
        const names = Object.keys(values);
        el.replaceChildren(names.length ? table(names, values, before, state, ctx) : emptyNote(ctx));
      },
      destroy() {
        el.replaceChildren();
      },
    };
  },
});

function table(names, values, before, state, ctx) {
  const rolesOf = roleIndex(state?.highlight, ctx);
  return h(
    "dl",
    { className: "oa-vars" },
    names.map((name) => {
      const value = h("dd", { className: "oa-var-value" }, formatValue(values[name]));
      const changed = before !== null && Object.hasOwn(before, name) && !same(before[name], values[name]);
      if (changed) {
        value.classList.add("oa-changed");
        value.append(h("span", { className: "visually-hidden" }, ` (${caption(ctx, "changed")})`));
      }
      markRoles(value, rolesOf(name), ctx);
      return h(
        "div",
        { className: "oa-var", dataset: { key: name } },
        h("dt", { className: "oa-var-name" }, name),
        value,
      );
    }),
  );
}

function same(a, b) {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}
