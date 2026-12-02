// Test page for renderers: draws one structure from pasted JSON, without the player.
// Imports only renderers/, like the scene does through main.js.

import { get, list } from "../js/renderers/registry.js";
import "../js/renderers/index.js";

const ROLES = {
  current: { label: "Текущий", color: "yellow" },
  neighbor: { label: "Сосед", color: "blue" },
  visited: { label: "Посещён", color: "green" },
  swap: { label: "Меняем", color: "red" },
  path: { label: "Путь", color: "purple" },
  dropped: { label: "Отброшен", color: "gray" },
};

const EXAMPLES = {
  array: {
    values: [5, 3, 8, 1, 9, 2, 7, 4, 6, 0, 11, 15, 13, 12, 10, 14, 19, 17, 16, 18],
    highlight: { swap: [0, 1], visited: [17, 18, 19], current: [1] },
    pointers: { i: 0, j: 0, n: 19 },
  },
  variables: { values: { i: 2, j: 0, n: 20, found: null, "порядок": "A, B" }, highlight: { current: ["j"] } },
  stack: { values: ["(", "[", "{"], highlight: { current: [2] } },
  queue: { values: ["B", "C", "D"], highlight: { current: [0] }, pointers: { front: 0 } },
  tree: {
    root: 8,
    nodes: [
      { id: 8, value: 8, left: 4, right: 12 },
      { id: 4, value: 4, left: 2, right: 6 },
      { id: 12, value: 12, left: 10, right: 14 },
      { id: 2, value: 2, left: 1, right: 3 },
      { id: 6, value: 6, left: 5, right: 7 },
      { id: 10, value: 10, left: 9, right: 11 },
      { id: 14, value: 14, left: 13, right: 15 },
      { id: 1, value: 1, left: null, right: null },
      { id: 3, value: 3, left: null, right: null },
      { id: 5, value: 5, left: null, right: null },
      { id: 7, value: 7, left: null, right: null },
      { id: 9, value: 9, left: null, right: null },
      { id: 11, value: 11, left: null, right: null },
      { id: 13, value: 13, left: null, right: null },
      { id: 15, value: 15, left: null, right: null },
    ],
    highlight: { current: [6], visited: [1, 2, 3, 4, 5] },
    pointers: { cur: 6, root: 8 },
  },
  graph: {
    directed: true,
    nodes: [
      { id: "A", label: "A", x: 10, y: 50 },
      { id: "B", label: "B", x: 40, y: 10 },
      { id: "C", label: "C", x: 40, y: 90 },
      { id: "D", label: "D", x: 70, y: 50 },
      { id: "E", label: "E", x: 95, y: 15 },
    ],
    edges: [
      { from: "A", to: "B", weight: 4 },
      { from: "A", to: "C", weight: 2 },
      { from: "C", to: "B", weight: 1 },
      { from: "B", to: "D", weight: 5 },
      { from: "C", to: "D", weight: 8 },
      { from: "D", to: "E", weight: 3 },
    ],
    highlight: { visited: ["A", "C"], current: ["B"], path: ["A-C", "C-B"] },
    pointers: { u: "B", start: "A" },
  },
};

const $ = (id) => document.getElementById(id);
let instance = null;
let shownType = null;

for (const type of list()) $("type").append(new Option(type, type));
$("roles").value = JSON.stringify(ROLES, null, 2);
loadExample($("type").value);

$("type").addEventListener("change", () => loadExample($("type").value));
$("form").addEventListener("input", (e) => {
  if (e.target.id !== "type") draw();
});

function loadExample(type) {
  $("state").value = JSON.stringify(EXAMPLES[type] ?? { values: [] }, null, 2);
  $("prev").value = "";
  draw();
}

function draw() {
  const type = $("type").value;
  let roles, state, prev;
  try {
    roles = parse("roles", {});
    state = parse("state", undefined);
    prev = parse("prev", undefined);
  } catch (err) {
    $("error").textContent = err.message;
    return;
  }
  $("error").textContent = "";

  const ctx = {
    roleClass: (role) => `role-${roles[role]?.color ?? "gray"}`,
    roles: Object.keys(roles),
    roleLabel: (role) => roles[role]?.label ?? role,
    locale: "ru",
  };
  $("legend").replaceChildren(
    ...Object.entries(roles).map(([role, info]) => {
      const item = document.createElement("li");
      item.className = "legend-item";
      const swatch = document.createElement("span");
      swatch.className = `legend-swatch ${ctx.roleClass(role)}`;
      item.append(swatch, info?.label ?? role);
      return item;
    }),
  );

  // Roles may have changed, so the structure is created again on every edit.
  instance?.destroy();
  shownType = type;
  $("label").textContent = type;
  try {
    instance = get(type).create($("body"), { id: type, type, label: type }, ctx);
    instance.update(state, prev);
  } catch (err) {
    $("error").textContent = `Рендерер «${shownType}» упал: ${err.message}`;
    console.error(err);
  }
}

function parse(id, empty) {
  const text = $(id).value.trim();
  if (!text) return empty;
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`${id}: это не JSON (${err.message})`);
  }
}
