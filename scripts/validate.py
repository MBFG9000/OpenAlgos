"""Check OpenAlgos lessons: JSON Schema first, then the rules a schema cannot express.

Usage:
    python scripts/validate.py                 # every lessons/*.json
    python scripts/validate.py path/to/a.json  # only the given files
    python scripts/validate.py --help          # usage

Prints one line per problem, e.g.
    bfs.json, шаг 12: pointers.u = "Z", такого узла нет
and exits with code 1 if anything is wrong.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parent.parent
LESSONS_DIR = ROOT / "lessons"
SCHEMA_PATH = ROOT / "schema" / "lesson.schema.json"
SUPPORTED_MAJOR = "1"

# Fields allowed in steps[].state[<id>] for each structure type.
COMMON_FIELDS = {"highlight", "pointers"}
TYPE_FIELDS = {
    "array": {"values"},
    "variables": {"values"},
    "stack": {"values"},
    "queue": {"values"},
    "tree": {"root", "nodes"},
    "graph": {"directed", "nodes", "edges"},
}


def fmt(value) -> str:
    return json.dumps(value, ensure_ascii=False)


def is_number(value) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def load_schema() -> Draft202012Validator:
    with SCHEMA_PATH.open(encoding="utf-8") as f:
        schema = json.load(f)
    Draft202012Validator.check_schema(schema)
    return Draft202012Validator(schema)


def schema_errors(lesson, validator: Draft202012Validator) -> list[str]:
    errors = []
    for err in sorted(validator.iter_errors(lesson), key=lambda e: list(e.absolute_path)):
        path = "".join(f"[{p}]" if isinstance(p, int) else f".{p}" for p in err.absolute_path)
        path = path.lstrip(".") or "корень"
        errors.append(f"{path}: {err.message}")
    return errors


# --- checks for each structure type -------------------------------------------------
# Each check returns (problems, keys): `keys` is the set of valid element keys that
# highlight and pointers may refer to, `node_keys` the keys valid for pointers.


def check_sequence(state, kind):
    values = state.get("values")
    if not isinstance(values, list):
        return [f"values должен быть списком ({kind})"], None, None
    keys = set(range(len(values)))
    return [], keys, keys


def check_variables(state):
    values = state.get("values")
    if not isinstance(values, dict):
        return ["values должен быть объектом {имя: значение}"], None, None
    keys = set(values)
    return [], keys, keys


def check_tree(state):
    problems = []
    nodes = state.get("nodes")
    if "root" not in state:
        problems.append("нет поля root")
    if not isinstance(nodes, list):
        return problems + ["nodes должен быть списком"], None, None

    ids = []
    for k, node in enumerate(nodes):
        if not isinstance(node, dict) or "id" not in node:
            problems.append(f"nodes[{k}]: узел должен быть объектом с полем id")
            continue
        extra = set(node) - {"id", "value", "left", "right"}
        if extra:
            problems.append(f"nodes[{k}]: лишние поля {sorted(extra)}")
        if "value" not in node:
            problems.append(f"nodes[{k}]: нет поля value")
        ids.append(node["id"])
    id_set = set(ids)
    if len(id_set) != len(ids):
        problems.append("id узлов дерева повторяются")

    parents: dict = {}
    for node in nodes:
        if not isinstance(node, dict) or "id" not in node:
            continue
        for side in ("left", "right"):
            child = node.get(side)
            if child is None:
                continue
            if child not in id_set:
                problems.append(f"узел {fmt(node['id'])}: {side} = {fmt(child)}, такого узла нет")
            elif child in parents:
                problems.append(f"у узла {fmt(child)} два родителя")
            else:
                parents[child] = node["id"]

    root = state.get("root")
    if root is None:
        if nodes:
            problems.append("root = null, но nodes не пустой")
    elif root not in id_set:
        problems.append(f"root = {fmt(root)}, такого узла нет")
    elif root in parents:
        problems.append(f"root = {fmt(root)} не может быть чьим-то ребёнком")
    elif not problems:
        # every node must hang off the root, otherwise the renderer cannot place it
        children = {n["id"]: (n.get("left"), n.get("right")) for n in nodes}
        seen, todo = set(), [root]
        while todo:
            cur = todo.pop()
            seen.add(cur)
            todo.extend(c for c in children[cur] if c is not None)
        lost = [i for i in ids if i not in seen]
        if lost:
            problems.append(f"узлы {fmt(lost)} не связаны с корнем")
    return problems, id_set, id_set


def check_graph(state):
    problems = []
    if not isinstance(state.get("directed"), bool):
        problems.append("directed должен быть true или false")
    nodes, edges = state.get("nodes"), state.get("edges")
    if not isinstance(nodes, list):
        return problems + ["nodes должен быть списком"], None, None
    if not isinstance(edges, list):
        return problems + ["edges должен быть списком"], None, None

    ids = []
    for k, node in enumerate(nodes):
        if not isinstance(node, dict) or "id" not in node:
            problems.append(f"nodes[{k}]: узел должен быть объектом с полем id")
            continue
        extra = set(node) - {"id", "label", "x", "y"}
        if extra:
            problems.append(f"nodes[{k}]: лишние поля {sorted(extra)}")
        if "-" in str(node["id"]):
            problems.append(f"nodes[{k}]: id {fmt(node['id'])} не должен содержать дефис (он разделяет ребро \"A-B\")")
        for axis in ("x", "y"):
            v = node.get(axis)
            if not is_number(v) or not 0 <= v <= 100:
                problems.append(f"nodes[{k}]: {axis} = {fmt(v)}, нужно число от 0 до 100")
        ids.append(node["id"])
    id_set = set(ids)
    if len(id_set) != len(ids):
        problems.append("id узлов графа повторяются")

    edge_keys = set()
    for k, edge in enumerate(edges):
        if not isinstance(edge, dict):
            problems.append(f"edges[{k}]: ребро должно быть объектом")
            continue
        extra = set(edge) - {"from", "to", "weight"}
        if extra:
            problems.append(f"edges[{k}]: лишние поля {sorted(extra)}")
        for end in ("from", "to"):
            if edge.get(end) not in id_set:
                problems.append(f"edges[{k}]: {end} = {fmt(edge.get(end))}, такого узла нет")
        w = edge.get("weight")
        if w is not None and not is_number(w):
            problems.append(f"edges[{k}]: weight = {fmt(w)}, нужно число")
        a, b = edge.get("from"), edge.get("to")
        edge_keys.add(f"{a}-{b}")
        if not state.get("directed"):
            edge_keys.add(f"{b}-{a}")

    # nodes are addressed by id, edges by "A-B"; JSON keys are strings, so compare as str
    node_keys = id_set | {str(i) for i in id_set}
    return problems, node_keys | edge_keys, node_keys


def check_structure_state(state, stype):
    if stype in ("array", "stack", "queue"):
        return check_sequence(state, stype)
    if stype == "variables":
        return check_variables(state)
    if stype == "tree":
        return check_tree(state)
    if stype == "graph":
        return check_graph(state)
    return [f"неизвестный тип {fmt(stype)}"], None, None


def describe_missing(stype) -> str:
    if stype in ("tree", "graph"):
        return "такого узла нет" if stype == "tree" else "такого узла или ребра нет"
    if stype == "variables":
        return "такой переменной нет"
    return "индекс вне массива"


def check_refs(state, stype, roles, keys, node_keys):
    problems = []
    highlight = state.get("highlight", {})
    pointers = state.get("pointers", {})
    if not isinstance(highlight, dict):
        return ["highlight должен быть объектом {роль: [ключи]}"]
    if not isinstance(pointers, dict):
        return ["pointers должен быть объектом {имя: ключ}"]

    for role, items in highlight.items():
        if role not in roles:
            problems.append(f"highlight.{role}: роль не объявлена в roles")
        if not isinstance(items, list):
            problems.append(f"highlight.{role} должен быть списком")
            continue
        if keys is None:
            continue
        for item in items:
            if item not in keys:
                problems.append(f"highlight.{role} = {fmt(item)}, {describe_missing(stype)}")

    if node_keys is not None:
        for name, key in pointers.items():
            if key not in node_keys:
                what = "такого узла нет" if stype in ("tree", "graph") else describe_missing(stype)
                problems.append(f"pointers.{name} = {fmt(key)}, {what}")
    return problems


def semantic_errors(lesson: dict, filename: str) -> list[str]:
    errors = []
    expected_id = Path(filename).stem
    if lesson.get("id") != expected_id:
        errors.append(f"id = {fmt(lesson.get('id'))} не совпадает с именем файла ({expected_id})")

    structures = lesson["structures"]
    types = {}
    for s in structures:
        if s["id"] in types:
            errors.append(f"structures: id {fmt(s['id'])} повторяется")
        types[s["id"]] = s["type"]

    roles = set(lesson["roles"])
    n_lines = len(lesson["code"]["lines"])

    for number, step in enumerate(lesson["steps"], start=1):
        where = f"шаг {number}"
        if not 1 <= step["line"] <= n_lines:
            errors.append(f"{where}: line = {step['line']}, а строк в коде: {n_lines}")
        state = step["state"]
        for sid in types:
            if sid not in state:
                errors.append(f"{where}: нет состояния для структуры {fmt(sid)}")
        for sid, sstate in state.items():
            if sid not in types:
                errors.append(f"{where}: state.{sid}, такой структуры нет в structures")
                continue
            stype = types[sid]
            extra = set(sstate) - COMMON_FIELDS - TYPE_FIELDS[stype]
            if extra:
                errors.append(f"{where}: state.{sid}: лишние поля {sorted(extra)} для типа {stype}")
            problems, keys, node_keys = check_structure_state(sstate, stype)
            problems += check_refs(sstate, stype, roles, keys, node_keys)
            # pointer/highlight problems read better without the "state.<id>" prefix,
            # matching the documented format: `шаг 12: pointers.u = "Z", такого узла нет`
            errors.extend(f"{where}: {p}" if p.startswith(("pointers.", "highlight."))
                          else f"{where}: state.{sid}: {p}" for p in problems)
    return errors


def validate_lesson(lesson, filename: str, validator: Draft202012Validator | None = None) -> list[str]:
    """Return a list of human-readable problems (empty if the lesson is valid)."""
    if not isinstance(lesson, dict):
        return ["это не файл урока OpenAlgos: ожидался JSON-объект"]
    version = lesson.get("schemaVersion")
    if isinstance(version, str) and version.split(".")[0] != SUPPORTED_MAJOR:
        return [f"schemaVersion = {fmt(version)}, поддерживается только {SUPPORTED_MAJOR}.x"]
    validator = validator or load_schema()
    errors = schema_errors(lesson, validator)
    if errors:  # semantic rules assume the shape is right
        return errors
    return semantic_errors(lesson, filename)


def validate_file(path: Path, validator: Draft202012Validator | None = None) -> list[str]:
    if not path.exists():
        return [f"{path.name}: файл не найден"]
    if not path.is_file():
        return [f"{path.name}: это не файл"]
    try:
        with path.open(encoding="utf-8-sig") as f:
            lesson = json.load(f)
    except UnicodeDecodeError:
        return [f"{path.name}: файл не в кодировке UTF-8"]
    except json.JSONDecodeError as e:
        return [f"{path.name}: некорректный JSON (строка {e.lineno}, столбец {e.colno}): {e.msg}"]
    return [f"{path.name}, {e}" if e.startswith("шаг ") else f"{path.name}: {e}"
            for e in validate_lesson(lesson, path.name, validator)]


def lesson_files() -> list[Path]:
    return sorted(p for p in LESSONS_DIR.glob("*.json") if p.name != "index.json")


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="python scripts/validate.py",
        description="Проверяет уроки OpenAlgos: схему lesson.schema.json и смысловые правила "
                    "(строки кода, роли, индексы, узлы дерева и графа).",
        epilog="Без аргументов проверяются все lessons/*.json. Код выхода 1, если есть ошибки.",
    )
    parser.add_argument("paths", nargs="*", type=Path, metavar="файл.json",
                        help="какие уроки проверить (по умолчанию все из lessons/)")
    return parser.parse_args(argv)


def main(argv: list[str]) -> int:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    paths = parse_args(argv).paths or lesson_files()
    if not paths:
        print("Уроков не найдено")
        return 1
    validator = load_schema()
    all_errors = []
    for path in paths:
        all_errors += validate_file(path, validator)
    for line in all_errors:
        print(line)
    if all_errors:
        print(f"\nОшибок: {len(all_errors)}")
        return 1
    print(f"OK: проверено уроков: {len(paths)}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
