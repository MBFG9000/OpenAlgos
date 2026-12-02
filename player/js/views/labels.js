// Human-readable names for lesson metadata, shared by the catalog and the player header.

export const TOPICS = Object.freeze({
  sorting: "Сортировка",
  searching: "Поиск",
  "stack-queue": "Стек и очередь",
  trees: "Деревья",
  graphs: "Графы",
});

export const DIFFICULTIES = Object.freeze({
  easy: "Лёгкий",
  medium: "Средний",
  hard: "Сложный",
});

// Each language in its own name, so a learner finds theirs.
export const LOCALES = Object.freeze({
  ru: "Русский",
  kk: "Қазақша",
  en: "English",
});

export function label(map, key) {
  return map[key] ?? key ?? "";
}
