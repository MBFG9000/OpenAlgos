// player/js/renderers/registry.js
//
// Реестр рендереров. Каждый рендерер регистрирует себя сам при импорте,
// поэтому добавить новый тип структуры = добавить файл и одну строку в index.js.
// Реестр не знает ни о плеере, ни о конкретных типах структур.

const renderers = new Map();

/**
 * Зарегистрировать рендерер для типа структуры.
 * @param {string} type - значение lesson.structures[].type, например "array"
 * @param {{create: Function}} renderer - объект с методом create(el, def, ctx)
 */
export function register(type, renderer) {
  if (typeof type !== "string" || type === "") {
    console.error("OpenAlgos: register() ожидает непустую строку с типом, получено:", type);
    return;
  }
  if (!renderer || typeof renderer.create !== "function") {
    console.error(`OpenAlgos: рендерер «${type}» должен иметь метод create(el, def, ctx)`);
    return;
  }
  if (renderers.has(type)) {
    console.error(`OpenAlgos: рендерер «${type}» уже зарегистрирован, повторная регистрация пропущена`);
    return;
  }
  renderers.set(type, renderer);
}

/** Рендерер для типа, либо undefined — тогда сцена покажет плашку «тип не поддерживается». */
export function get(type) {
  return renderers.get(type);
}

/** Список зарегистрированных типов. Нужен тестовой странице и отладке. */
export function list() {
  return [...renderers.keys()];
}