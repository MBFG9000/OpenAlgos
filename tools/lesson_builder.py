"""Генератор уроков OpenAlgos: пишешь обычный алгоритм на Python, а снимки шагов собираются сами.

Пример (полностью см. tools/lessons_src/bubble_sort.py):

    from lesson_builder import LessonBuilder, array, variables

    lesson = LessonBuilder(
        {"id": "my-lesson", "title": "...", "description": "...",
         "topic": "sorting", "difficulty": "easy", "locale": "ru"},
        code_lines=["def f(a):", "    return a"],
        roles={"compare": ("Сравниваем", "yellow")},
    )
    lesson.structure("a", "array", "a")
    lesson.step(lesson.line("return a"), "Возвращаем массив", a=array([1, 2]))
    lesson.save()   # lessons/my-lesson.json, перед записью урок проверяется валидатором

Состояние каждой структуры удобно собирать помощниками array(), variables(), stack(),
queue(), tree(), graph(): они сами выкидывают пустые highlight и pointers.
"""

from __future__ import annotations

import copy
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LESSONS_DIR = ROOT / "lessons"

sys.path.insert(0, str(ROOT / "scripts"))
from validate import validate_lesson  # noqa: E402  (scripts/ не пакет)

META_DEFAULTS = {"authors": ["OpenAlgos Team"], "license": "CC-BY-4.0"}
META_REQUIRED = ("id", "title", "description", "topic", "difficulty", "locale")


class LessonError(Exception):
    """Урок собран неправильно: текст ошибки объясняет, что поправить."""


# --- помощники для состояния структур ------------------------------------------------


def _extras(highlight, pointers) -> dict:
    out = {}
    highlight = {role: list(keys) for role, keys in (highlight or {}).items() if keys}
    pointers = {name: key for name, key in (pointers or {}).items() if key is not None}
    if highlight:
        out["highlight"] = highlight
    if pointers:
        out["pointers"] = pointers
    return out


def array(values, highlight=None, pointers=None) -> dict:
    """Массив: ключ элемента — индекс."""
    return {"values": list(values), **_extras(highlight, pointers)}


def variables(values: dict, highlight=None) -> dict:
    """Табличка «имя = значение»: ключ — имя переменной."""
    return {"values": dict(values), **_extras(highlight, None)}


def stack(values, highlight=None, pointers=None) -> dict:
    """Стек: values от низа к вершине, ключ — индекс."""
    return {"values": list(values), **_extras(highlight, pointers)}


def queue(values, highlight=None, pointers=None) -> dict:
    """Очередь: values от начала к концу, ключ — индекс."""
    return {"values": list(values), **_extras(highlight, pointers)}


def tree(root, nodes, highlight=None, pointers=None) -> dict:
    """Двоичное дерево: nodes — список {id, value, left, right}, ключ — id узла."""
    return {"root": root, "nodes": [dict(n) for n in nodes], **_extras(highlight, pointers)}


def graph(nodes, edges, directed=False, highlight=None, pointers=None) -> dict:
    """Граф: nodes — {id, label, x, y} (x, y от 0 до 100), edges — {from, to[, weight]}.
    Ключ — id узла или ребро "A-B"."""
    return {
        "directed": directed,
        "nodes": [dict(n) for n in nodes],
        "edges": [dict(e) for e in edges],
        **_extras(highlight, pointers),
    }


# --- сам генератор --------------------------------------------------------------------


class LessonBuilder:
    def __init__(self, meta: dict, code_lines: list[str], roles: dict, language: str = "python"):
        missing = [k for k in META_REQUIRED if k not in meta]
        if missing:
            raise LessonError(f"в meta не хватает полей: {', '.join(missing)}")
        self.meta = {**META_DEFAULTS, **meta}
        self.code_lines = list(code_lines)
        self.language = language
        # роль можно задать как ("Подпись", "цвет") или как {"label": ..., "color": ...}
        self.roles = {
            name: (dict(r) if isinstance(r, dict) else {"label": r[0], "color": r[1]})
            for name, r in roles.items()
        }
        self.structures: list[dict] = []
        self.steps: list[dict] = []

    def structure(self, id: str, type: str, label: str) -> "LessonBuilder":
        """Добавить структуру на сцену. Порядок вызовов = порядок сверху вниз."""
        self.structures.append({"id": id, "type": type, "label": label})
        return self

    def line(self, text: str) -> int:
        """Номер строки кода (с 1), в которой встречается text. Так номера не съезжают,
        если в код добавили строку."""
        found = [n for n, code in enumerate(self.code_lines, start=1) if text in code]
        if len(found) != 1:
            where = "не найдена" if not found else f"встречается в строках {found}"
            raise LessonError(f"строка кода с {text!r} {where}")
        return found[0]

    def step(self, line: int, comment: str, **state) -> "LessonBuilder":
        """Добавить шаг. state — состояние каждой структуры по её id, например a=array([...]).
        Состояние копируется, поэтому дальнейшие изменения списков не попадут в этот шаг."""
        ids = [s["id"] for s in self.structures]
        missing = [i for i in ids if i not in state]
        if missing:
            raise LessonError(f"шаг {len(self.steps) + 1}: нет состояния для {missing}")
        self.steps.append({
            "line": line,
            "comment": comment,
            "state": {i: copy.deepcopy(state[i]) for i in ids},
        })
        return self

    def to_dict(self) -> dict:
        m = self.meta
        return {
            "schemaVersion": "1.0",
            "id": m["id"],
            "title": m["title"],
            "description": m["description"],
            "topic": m["topic"],
            "difficulty": m["difficulty"],
            "locale": m["locale"],
            "authors": m["authors"],
            "license": m["license"],
            "code": {"language": self.language, "lines": self.code_lines},
            "roles": self.roles,
            "structures": self.structures,
            "steps": self.steps,
        }

    def to_json(self) -> str:
        return dump_lesson(self.to_dict())

    def save(self, path: str | Path | None = None) -> Path:
        """Проверить урок валидатором и записать JSON (по умолчанию lessons/<id>.json)."""
        path = Path(path) if path else LESSONS_DIR / f"{self.meta['id']}.json"
        errors = validate_lesson(self.to_dict(), path.name)
        if errors:
            raise LessonError(f"{path.name}: урок не прошёл проверку:\n  " + "\n  ".join(errors))
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(self.to_json(), encoding="utf-8", newline="\n")
        if hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8")
        print(f"Записан {path.relative_to(ROOT) if path.is_relative_to(ROOT) else path}: шагов {len(self.steps)}")
        return path


# --- запись JSON в том же виде, что и уроки, написанные руками ------------------------


def _compact(value) -> str:
    return json.dumps(value, ensure_ascii=False)


def dump_lesson(lesson: dict) -> str:
    """Короткие объекты в одну строку, шаги — по одной структуре на строку:
    так диф урока в PR читается глазами."""
    out = ["{"]
    keys = list(lesson)
    for k, key in enumerate(keys):
        value = lesson[key]
        comma = "," if k < len(keys) - 1 else ""
        if key == "code":
            lines = ",\n".join(f"      {_compact(x)}" for x in value["lines"])
            out.append(f'  "code": {{\n    "language": {_compact(value["language"])},\n'
                       f'    "lines": [\n{lines}\n    ]\n  }}{comma}')
        elif key == "roles":
            items = ",\n".join(f"    {_compact(r)}: {_compact(v)}" for r, v in value.items())
            out.append(f'  "roles": {{\n{items}\n  }}{comma}')
        elif key == "structures":
            items = ",\n".join(f"    {_compact(s)}" for s in value)
            out.append(f'  "structures": [\n{items}\n  ]{comma}')
        elif key == "steps":
            blocks = []
            for step in value:
                state = ",\n".join(f"        {_compact(sid)}: {_compact(s)}" for sid, s in step["state"].items())
                blocks.append(f'    {{\n      "line": {step["line"]},\n'
                              f'      "comment": {_compact(step["comment"])},\n'
                              f'      "state": {{\n{state}\n      }}\n    }}')
            out.append('  "steps": [\n' + ",\n".join(blocks) + f"\n  ]{comma}")
        else:
            out.append(f"  {_compact(key)}: {_compact(value)}{comma}")
    out.append("}")
    return "\n".join(out) + "\n"
