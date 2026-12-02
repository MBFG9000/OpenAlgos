import json
from pathlib import Path

import pytest

from scripts import build_index, validate

FIXTURES = Path(__file__).parent / "fixtures"


@pytest.fixture(scope="module")
def schema():
    return validate.load_schema()


@pytest.mark.parametrize("path", validate.lesson_files(), ids=lambda p: p.name)
def test_real_lessons_are_valid(path, schema):
    assert validate.validate_file(path, schema) == []


def test_there_is_at_least_one_lesson():
    assert validate.lesson_files()


def test_fixture_with_all_six_types_is_valid(schema):
    path = FIXTURES / "valid" / "all-types.json"
    assert validate.validate_file(path, schema) == []
    types = {s["type"] for s in json.loads(path.read_text(encoding="utf-8"))["structures"]}
    assert types == {"array", "variables", "stack", "queue", "tree", "graph"}


@pytest.mark.parametrize(
    ("name", "expected"),
    [
        ("bad-graph-pointer", 'bad-graph-pointer.json, шаг 2: pointers.u = "Z", такого узла нет'),
        ("bad-index", "pointers.j = 5, индекс вне массива"),
        ("bad-line", "line = 99"),
        ("bad-missing-state", 'нет состояния для структуры "vars"'),
        ("bad-role", "highlight.swap: роль не объявлена в roles"),
        ("bad-schema", "topic: 'cooking' is not one of"),
        ("bad-tree-child", "left = 99, такого узла нет"),
    ],
)
def test_broken_fixtures_fail_with_clear_message(name, expected, schema):
    errors = validate.validate_file(FIXTURES / "invalid" / f"{name}.json", schema)
    assert errors, f"{name} should be rejected"
    assert any(expected in e for e in errors), errors


def test_id_must_match_file_name(schema):
    lesson = json.loads((FIXTURES / "valid" / "all-types.json").read_text(encoding="utf-8"))
    errors = validate.validate_lesson(lesson, "other-name.json", schema)
    assert any("не совпадает с именем файла" in e for e in errors)


def test_newer_major_version_is_rejected(schema):
    errors = validate.validate_lesson({"schemaVersion": "2.0"}, "x.json", schema)
    assert errors == ['schemaVersion = "2.0", поддерживается только 1.x']


def test_invalid_json_is_reported(tmp_path, schema):
    bad = tmp_path / "broken.json"
    bad.write_text("{ not json", encoding="utf-8")
    errors = validate.validate_file(bad, schema)
    assert errors and "некорректный JSON" in errors[0]


def test_main_exit_codes():
    assert validate.main([]) == 0
    assert validate.main([str(FIXTURES / "invalid" / "bad-line.json")]) == 1


def test_index_is_up_to_date():
    assert build_index.main(["--check"]) == 0


def test_index_check_catches_missing_lesson(tmp_path):
    lesson = json.loads((FIXTURES / "valid" / "all-types.json").read_text(encoding="utf-8"))
    (tmp_path / "all-types.json").write_text(json.dumps(lesson), encoding="utf-8")
    entries = build_index.build_index(tmp_path)
    assert [e["id"] for e in entries] == ["all-types"]
    assert set(entries[0]) == {"id", "title", "description", "topic", "difficulty", "locale"}


def test_help_prints_usage(capsys):
    with pytest.raises(SystemExit) as exit_info:
        validate.main(["--help"])
    assert exit_info.value.code == 0
    assert "usage:" in capsys.readouterr().out


def test_missing_file_is_reported_without_traceback(capsys):
    assert validate.main(["lessons/nope.json"]) == 1
    out = capsys.readouterr().out
    assert out.startswith("nope.json: файл не найден")  # only the name, as in other errors


def test_directory_is_not_a_lesson(tmp_path):
    assert validate.validate_file(tmp_path) == [f"{tmp_path.name}: это не файл"]


def test_non_utf8_file_is_reported(tmp_path, schema):
    bad = tmp_path / "utf16.json"
    bad.write_bytes(b"\xff\xfe{}")
    assert validate.validate_file(bad, schema) == ["utf16.json: файл не в кодировке UTF-8"]


def test_utf8_with_bom_is_accepted(tmp_path, schema):
    # Notepad and PowerShell on Windows save UTF-8 with a BOM; such a lesson is still valid
    source = FIXTURES / "valid" / "all-types.json"
    with_bom = tmp_path / "all-types.json"
    with_bom.write_bytes(b"\xef\xbb\xbf" + source.read_bytes())
    assert validate.validate_file(with_bom, schema) == []
    assert [e["id"] for e in build_index.build_index(tmp_path)] == ["all-types"]
