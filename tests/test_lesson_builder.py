"""Генератор уроков: снимки независимы, а lessons/*.json совпадают со своими исходниками."""

import importlib.util
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

from lesson_builder import LessonBuilder, LessonError, array  # noqa: E402

SOURCES = sorted((ROOT / "tools" / "lessons_src").glob("*.py"))
META = {"id": "t", "title": "T", "description": "D", "topic": "sorting", "difficulty": "easy", "locale": "ru"}


def load_source(path: Path):
    spec = importlib.util.spec_from_file_location(f"lesson_src_{path.stem}", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def built_lessons():
    for path in SOURCES:
        for lesson in load_source(path).build_all():
            yield pytest.param(lesson, id=lesson.meta["id"])


@pytest.mark.parametrize("lesson", built_lessons())
def test_lesson_file_matches_source(lesson):
    path = ROOT / "lessons" / f"{lesson.meta['id']}.json"
    assert path.exists(), f"нет {path.name}: запустите tools/lessons_src/*.py"
    assert path.read_text(encoding="utf-8") == lesson.to_json(), (
        f"{path.name} устарел: запустите python tools/lessons_src/<урок>.py и закоммитьте результат"
    )


def test_step_copies_state():
    lesson = LessonBuilder(META, ["x = 1"], {})
    lesson.structure("a", "array", "a")
    values = [1, 2]
    state = array(values)
    lesson.step(1, "первый", a=state)
    state["values"].append(3)
    assert lesson.steps[0]["state"]["a"]["values"] == [1, 2]


def test_line_lookup():
    lesson = LessonBuilder(META, ["def f(a):", "    return a", "    return a"], {})
    assert lesson.line("def f") == 1
    with pytest.raises(LessonError, match="не найдена"):
        lesson.line("while")
    with pytest.raises(LessonError, match="встречается"):
        lesson.line("return a")


def test_step_requires_every_structure():
    lesson = LessonBuilder(META, ["x = 1"], {})
    lesson.structure("a", "array", "a").structure("b", "stack", "b")
    with pytest.raises(LessonError, match="нет состояния"):
        lesson.step(1, "шаг", a=array([1]))


def test_save_refuses_invalid_lesson(tmp_path):
    lesson = LessonBuilder(META, ["x = 1"], {})
    lesson.structure("a", "array", "a")
    lesson.step(5, "строки 5 нет", a=array([1]))
    with pytest.raises(LessonError, match="line = 5"):
        lesson.save(tmp_path / "t.json")
    assert not (tmp_path / "t.json").exists()
