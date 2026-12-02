# Lesson format v1

An OpenAlgos lesson is **one JSON file** in `lessons/`. It holds the algorithm's code, the data
structures to draw, and a list of steps. Every step stores the **full state** of every structure
(a snapshot), so the player can jump to any step instantly without replaying the ones before it.

- Machine-readable definition: [`schema/lesson.schema.json`](../schema/lesson.schema.json) (JSON Schema draft 2020-12).
- Checker: `python scripts/validate.py` runs the schema and the extra rules listed at the end of this page.
- You do not have to write snapshots by hand: `tools/lesson_builder.py` generates them from a normal
  Python implementation of the algorithm (see [CONTRIBUTING.md](../CONTRIBUTING.md)).
- Lessons are licensed **CC BY 4.0** (`lessons/LICENSE`).

## Contents

- [Full example](#full-example)
- [Top-level fields](#top-level-fields)
- [Roles and colors](#roles-and-colors)
- [Structures and steps](#structures-and-steps)
- [State of each structure type](#state-of-each-structure-type):
  [array](#array) · [variables](#variables) · [stack](#stack) · [queue](#queue) · [tree](#tree) · [graph](#graph)
- [Validation rules](#validation-rules)
- [Versioning](#versioning)

## Full example

A shortened copy of [`lessons/bubble-sort.json`](../lessons/bubble-sort.json):

```json
{
  "schemaVersion": "1.0",
  "id": "bubble-sort",
  "title": "Сортировка пузырьком",
  "description": "Соседние элементы сравниваются и меняются местами, пока массив не станет упорядоченным.",
  "topic": "sorting",
  "difficulty": "easy",
  "locale": "ru",
  "authors": ["OpenAlgos Team"],
  "license": "CC-BY-4.0",
  "code": {
    "language": "python",
    "lines": [
      "def bubble_sort(a):",
      "    n = len(a)",
      "    for i in range(n):",
      "        for j in range(n - 1 - i):",
      "            if a[j] > a[j + 1]:",
      "                a[j], a[j + 1] = a[j + 1], a[j]"
    ]
  },
  "roles": {
    "compare": { "label": "Сравниваем", "color": "yellow" },
    "swap":    { "label": "Меняем",     "color": "red" },
    "sorted":  { "label": "На месте",   "color": "green" }
  },
  "structures": [
    { "id": "a",    "type": "array",     "label": "a" },
    { "id": "vars", "type": "variables", "label": "Переменные" }
  ],
  "steps": [
    {
      "line": 5,
      "comment": "Сравниваем a[0] = 5 и a[1] = 3: 5 > 3, порядок неверный.",
      "state": {
        "a":    { "values": [5, 3, 8, 1], "highlight": { "compare": [0, 1] }, "pointers": { "j": 0 } },
        "vars": { "values": { "n": 4, "i": 0, "j": 0 } }
      }
    }
  ]
}
```

## Top-level fields

All fields are required. Unknown top-level fields are rejected, which catches typos such as `"tittle"`.

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | string | Always `"1.0"`. The player refuses a file with a different major version and shows a clear error |
| `id` | string | Lowercase Latin letters, digits and `-` (`^[a-z0-9-]+$`). Must equal the file name: `bfs` → `lessons/bfs.json` |
| `title` | string | Lesson name shown in the catalog and player header (≤ 120 chars) |
| `description` | string | One or two sentences for the catalog card (≤ 500 chars) |
| `topic` | enum | `sorting`, `searching`, `stack-queue`, `trees`, `graphs` |
| `difficulty` | enum | `easy`, `medium`, `hard` |
| `locale` | enum | Language of the texts: `ru`, `kk`, `en` |
| `authors` | string[] | At least one author. Authors keep their authorship (CC BY 4.0) |
| `license` | string | Always `"CC-BY-4.0"` |
| `code.language` | string | Language of the code, e.g. `"python"` (used for the label and syntax hints) |
| `code.lines` | string[] | The code, one array item per line. Keep indentation inside the strings |
| `roles` | object | Highlight roles: name → `{label, color}`. See below |
| `structures` | object[] | Structures on the scene, drawn top to bottom |
| `steps` | object[] | At least one step |

## Roles and colors

A *role* says why an element is highlighted: "comparing", "visited", "in place". The lesson declares
its own roles; the player builds the legend from them.

```json
"roles": {
  "visited": { "label": "Посещён", "color": "green" },
  "current": { "label": "Текущий", "color": "yellow" }
}
```

- Role names: lowercase letters, digits and `-`, starting with a letter.
- `color` is one of the shared palette: `gray`, `blue`, `green`, `yellow`, `red`, `purple`.
  The exact shades (light and dark theme, contrast-checked) live in `player/css/theme.css`, so a lesson
  never contains hex codes.
- **Order matters.** The legend lists roles in the order they are declared, and that order is also the
  priority when one element has several roles on the same step (see below).

### When roles overlap

An element may appear under several roles on one step, for example a cell that is being swapped and is
already in its final place. Then:

- The element is painted with the color of the role that comes **first** in `roles`. Declare the most
  important or most short-lived role first (`swap`, `current`), and the background ones last
  (`sorted`, `visited`, `dropped`).
- A renderer may also show the other roles in a secondary way (outline, small marker), but the fill
  color always follows this rule, so every renderer draws the same lesson the same way.
- The validator allows overlaps. Still, one role per element is easier to read: prefer it when the
  algorithm allows.

```json
"roles": {
  "swap":   { "label": "Меняем",   "color": "red" },
  "sorted": { "label": "На месте", "color": "green" }
}
```

With these roles, `"highlight": { "swap": [0, 1], "sorted": [0, 1, 2, 3] }` paints cells 0 and 1 red
and cells 2 and 3 green.

## Structures and steps

```json
"structures": [ { "id": "g", "type": "graph", "label": "Граф" } ]
```

| Field | Meaning |
| --- | --- |
| `structures[].id` | Name used as the key in every `state`. Letters, digits, `_`, `-`; unique in the lesson |
| `structures[].type` | `array`, `variables`, `stack`, `queue`, `tree`, `graph` |
| `structures[].label` | Caption above the structure (may be empty) |
| `steps[].line` | Line of `code.lines` to highlight, counting from **1** |
| `steps[].comment` | What happens on this step and why. Written for a first-year student |
| `steps[].state` | Snapshot of **every** structure, keyed by structure `id` |

### Highlight and pointers

Every structure state may also have two optional fields:

- `highlight`: role → list of element keys. `{ "compare": [0, 1] }` paints elements 0 and 1 with the
  color of role `compare`. An element may appear under several roles: then the role declared first in
  `roles` decides the color (see [When roles overlap](#when-roles-overlap)).
- `pointers`: pointer name → element key. `{ "i": 0, "j": 3 }` draws labeled arrows `i` and `j`.

What an *element key* is depends on the type:

| `type` | State fields | Element key |
| --- | --- | --- |
| `array` | `values: [5, 3, 8]` | index (0-based) |
| `variables` | `values: {"i": 0, "j": 1}` | variable name |
| `stack` | `values: [bottom … top]` | index |
| `queue` | `values: [front … back]` | index |
| `tree` | `root`, `nodes: [{id, value, left, right}]` | node `id` |
| `graph` | `directed`, `nodes: [{id, label, x, y}]`, `edges: [{from, to, weight}]` | node `id`, or edge `"A-B"` (highlight only) |

## State of each structure type

### array

```json
"a": {
  "values": [1, 3, 5, 7, 9, 11],
  "highlight": { "range": [3, 4, 5], "current": [4] },
  "pointers": { "left": 3, "mid": 4, "right": 5 }
}
```

`values` can hold numbers or strings (a string as an array of characters works well). Highlight and
pointer keys must be valid indexes.

### variables

```json
"vars": {
  "values": { "left": 3, "mid": 4, "right": 5, "found": null },
  "highlight": { "current": ["mid"] }
}
```

`values` is an object name → value. Values may be numbers, strings, booleans or `null`. The player
briefly highlights a variable whose value changed since the previous step, so you do not need a role for that.

### stack

```json
"st": {
  "values": ["(", "["],
  "highlight": { "current": [1] }
}
```

The **last** item is the top. An empty stack is `"values": []` and is drawn as "empty", not hidden.

### queue

```json
"q": {
  "values": ["B", "C"],
  "highlight": { "current": [0] },
  "pointers": { "front": 0 }
}
```

The **first** item is the front (next to leave), the last item is the back.

### tree

A binary tree. `left` and `right` hold child `id`s or `null`.

```json
"t": {
  "root": 4,
  "nodes": [
    { "id": 4, "value": 4, "left": 2, "right": 6 },
    { "id": 2, "value": 2, "left": null, "right": null },
    { "id": 6, "value": 6, "left": null, "right": null }
  ],
  "highlight": { "visited": [2], "current": [4] },
  "pointers": { "cur": 4 }
}
```

- Node `id`s are strings or numbers, unique in the tree.
- Every node must be reachable from `root`, and no node may have two parents.
- An empty tree is `"root": null, "nodes": []`.
- The renderer lays the tree out itself (x = in-order position, y = depth), so no coordinates are needed.

### graph

```json
"g": {
  "directed": false,
  "nodes": [
    { "id": "A", "label": "A", "x": 10, "y": 50 },
    { "id": "B", "label": "B", "x": 50, "y": 10 },
    { "id": "C", "label": "C", "x": 90, "y": 50 }
  ],
  "edges": [
    { "from": "A", "to": "B", "weight": 3 },
    { "from": "B", "to": "C" }
  ],
  "highlight": { "visited": ["A"], "current": ["B"], "tree-edge": ["A-B"] },
  "pointers": { "u": "B" }
}
```

- `x` and `y` are in the range **0–100**; the renderer scales them to the screen.
- Node `id`s must not contain `-`, because `-` separates the two ends in an edge key `"A-B"`.
- `weight` is optional; when present it is drawn at the middle of the edge.
- With `"directed": true` edges get arrows and `"A-B"` means only the edge from A to B. In an undirected
  graph `"A-B"` and `"B-A"` are the same edge.
- Pointers point at nodes only.

## Validation rules

`scripts/validate.py` first checks the file against the schema, then these rules. Each problem is
printed as one line with the file and step number, for example:

```text
bfs.json, шаг 12: pointers.u = "Z", такого узла нет
```

| Rule | Example of a message |
| --- | --- |
| `id` equals the file name | `id = "bfs2" не совпадает с именем файла (bfs)` |
| `line` is between 1 and the number of code lines | `шаг 3: line = 99, а строк в коде: 6` |
| Every step has a state for every structure, and no unknown ones | `шаг 1: нет состояния для структуры "vars"` |
| No unknown fields inside a state | `шаг 2: state.a: лишние поля ['value'] для типа array` |
| Every role used in `highlight` is declared in `roles` | `шаг 4: highlight.swap: роль не объявлена в roles` |
| Highlight and pointer keys exist | `шаг 5: pointers.j = 5, индекс вне массива` |
| Tree: children and root exist, one parent per node, all nodes reachable | `шаг 1: state.t: узел 2: left = 99, такого узла нет` |
| Graph: edges join existing nodes, `x`/`y` in 0–100 | `шаг 1: state.g: edges[3]: to = "Z", такого узла нет` |

The script exits with code 1 if anything is wrong, so CI blocks a broken lesson from being merged.

## Versioning

- `schemaVersion` is `"MAJOR.MINOR"`. A **minor** bump (`1.1`) only adds optional fields; old players
  ignore them and old lessons stay valid.
- A **major** bump (`2.0`) may change the meaning of existing fields. The player refuses lessons with a
  major version it does not know and says "this lesson needs a newer player".
- Changing this format or the renderer interface needs a PR approved by roles 1, 2 and 3
  (lesson format, player engine, visualization).
