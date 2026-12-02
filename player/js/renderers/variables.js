// player/js/renderers/variables.js
//
// Рендерер переменных: табличка «имя = значение». Значение, изменившееся
// с прошлого шага, коротко подсвечивается — сравнение идёт с prevState.
//
// Состояние: { values: { "i": 0, "j": 1 }, highlight: { роль: ["i"] } }
// Ключ элемента — имя переменной.

import { register } from "./registry.js";

/** Имя переменной → класс цвета первой роли из ctx.roles, которая её содержит. */
function colorByName(highlight, ctx) {
  const map = new Map();
  if (!highlight) return map;
  for (const role of ctx.roles) {
    const names = highlight[role];
    if (!Array.isArray(names)) continue;
    for (const name of names) {
      if (!map.has(name)) map.set(name, ctx.roleClass(role));
    }
  }
  return map;
}

function draw(state, prevState, ctx) {
  const values = state?.values;
  if (!values || typeof values !== "object" || Object.keys(values).length === 0) {
    const empty = document.createElement("p");
    empty.className = "renderer-empty";
    empty.textContent = "пусто";
    return empty;
  }

  const prev = prevState?.values ?? {};
  const colors = colorByName(state.highlight, ctx);

  const list = document.createElement("dl");
  list.className = "vars";

  for (const [name, value] of Object.entries(values)) {
    const row = document.createElement("div");
    row.className = "vars-row";

    const roleClass = colors.get(name);
    if (roleClass) row.classList.add(roleClass);

    // Object.is, а не !==: корректно сравнивает NaN сам с собой
    if (name in prev && !Object.is(prev[name], value)) {
      row.classList.add("vars-changed");
    }

    const key = document.createElement("dt");
    key.className = "vars-name";
    key.textContent = name;

    const val = document.createElement("dd");
    val.className = "vars-value";
    val.textContent = String(value);

    row.append(key, val);
    list.append(row);
  }

  return list;
}

register("variables", {
  create(host, def, ctx) {
    const wrap = document.createElement("div");
    wrap.className = "renderer-variables";
    host.replaceChildren(wrap);

    return {
      update(state, prevState) {
        wrap.replaceChildren(draw(state, prevState, ctx));
      },
      destroy() {
        host.replaceChildren();
      },
    };
  },
});