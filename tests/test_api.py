import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.main import app

ROOT = Path(__file__).resolve().parent.parent


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_list_lessons_matches_index(client):
    r = client.get("/api/lessons")
    assert r.status_code == 200
    index = json.loads((ROOT / "lessons" / "index.json").read_text(encoding="utf-8"))
    assert r.json() == index
    assert any(item["id"] == "bubble-sort" for item in r.json())


def test_get_one_lesson(client):
    r = client.get("/api/lessons/bubble-sort")
    assert r.status_code == 200
    lesson = r.json()
    assert lesson["id"] == "bubble-sort"
    assert lesson["schemaVersion"] == "1.0"
    assert lesson["steps"]


def test_unknown_lesson_is_404(client):
    r = client.get("/api/lessons/no-such-lesson")
    assert r.status_code == 404


def test_index_file_is_not_a_lesson(client):
    assert client.get("/api/lessons/index").status_code == 404


@pytest.mark.parametrize(
    "path",
    [
        "/api/lessons/..%2Fbackend%2Fmain",
        "/api/lessons/%2E%2E%2Fbackend%2Fmain",
        "/api/lessons/..%5Cbackend%5Cmain",
        "/api/lessons/Bubble-Sort",
        "/api/lessons/bubble-sort.json",
    ],
)
def test_path_traversal_and_bad_ids_are_rejected(client, path):
    r = client.get(path)
    assert r.status_code == 404
    assert "def " not in r.text and "import" not in r.text


def test_static_lessons_are_served(client):
    r = client.get("/lessons/bubble-sort.json")
    assert r.status_code == 200
    assert r.json()["id"] == "bubble-sort"


def test_root_redirects_to_player(client):
    r = client.get("/", follow_redirects=False)
    assert r.status_code in (302, 307)
    assert r.headers["location"] == "/player/"


def test_swagger_docs(client):
    assert client.get("/docs").status_code == 200


def test_lesson_saved_with_bom_is_served(tmp_path, monkeypatch, client):
    from backend import main

    lesson = (ROOT / "lessons" / "bubble-sort.json").read_bytes()
    (tmp_path / "bubble-sort.json").write_bytes(b"\xef\xbb\xbf" + lesson)
    monkeypatch.setattr(main, "LESSONS_DIR", tmp_path)
    r = client.get("/api/lessons/bubble-sort")
    assert r.status_code == 200
    assert r.json()["id"] == "bubble-sort"
