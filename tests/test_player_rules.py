"""Architecture rules of the player, checked on every PR.

- core/ imports nothing from views/ or renderers/ and never names a structure type.
- renderers/ imports nothing from core/ or views/.
- player.html loads exactly one script: js/main.js as an ES module.
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JS = ROOT / "player" / "js"
SCHEMA = ROOT / "schema" / "lesson.schema.json"

# `import x from "./a.js"`, `export … from "./a.js"`, `import("./a.js")`
IMPORT = re.compile(r"""(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']""")
COMMENT = re.compile(r"//[^\n]*|/\*.*?\*/", re.S)


def js_files(folder: str) -> list[Path]:
    return sorted((JS / folder).glob("**/*.js"))


def code_of(path: Path) -> str:
    return COMMENT.sub("", path.read_text(encoding="utf-8"))


def imports_of(path: Path) -> list[str]:
    return IMPORT.findall(code_of(path))


def structure_types() -> list[str]:
    schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    return schema["$defs"]["structure"]["properties"]["type"]["enum"]


def test_core_exists():
    assert {p.name for p in js_files("core")} >= {"loader.js", "timeline.js"}


def test_core_does_not_import_views_or_renderers():
    for path in js_files("core"):
        for target in imports_of(path):
            assert "views/" not in target and "renderers/" not in target, \
                f"{path.name} imports {target}: core/ must not depend on views/ or renderers/"


def test_core_does_not_name_structure_types():
    for path in js_files("core"):
        code = code_of(path)
        for name in structure_types():
            assert not re.search(rf"""["'`]{name}["'`]""", code), \
                f'{path.name} mentions "{name}": core/ must not know structure types'


def test_renderers_do_not_import_core_or_views():
    for path in js_files("renderers"):
        for target in imports_of(path):
            assert "core/" not in target and "views/" not in target, \
                f"{path.name} imports {target}: renderers/ must not depend on core/ or views/"


def test_player_page_has_one_module_script():
    html = (ROOT / "player" / "player.html").read_text(encoding="utf-8")
    scripts = re.findall(r"<script\b[^>]*>", html)
    assert scripts == ['<script type="module" src="js/main.js">']
