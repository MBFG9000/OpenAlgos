// Registry of structure renderers: one renderer per structure type.
//
// Renderers import nothing from core/ or views/. Each renderer file registers itself:
//
//   import { register } from "./registry.js";
//   register("array", {
//     create(el, def, ctx) {
//       return { update(state, prevState) { … }, destroy() { el.replaceChildren(); } };
//     },
//   });
//
// The scene (views/scene-view.js) receives `get` from main.js and never imports this file.

const renderers = new Map();

/** Register a renderer for a structure type. A second renderer for the same type is refused. */
export function register(type, renderer) {
  if (typeof type !== "string" || type === "") {
    console.error("OpenAlgos: register() needs the type name as a string", type);
    return;
  }
  if (!renderer || typeof renderer.create !== "function") {
    console.error(`OpenAlgos: рендерер «${type}» должен иметь метод create(el, def, ctx)`);
    return;
  }
  if (renderers.has(type)) {
    console.error(`OpenAlgos: тип «${type}» уже зарегистрирован, второй рендерер пропущен`);
    return;
  }
  renderers.set(type, renderer);
}

/** The renderer for `type`, or null if there is none. */
export function get(type) {
  return renderers.get(type) ?? null;
}

/** Registered type names, in registration order. */
export function list() {
  return [...renderers.keys()];
}
