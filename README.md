# OpenAlgos

[![CI](https://github.com/MBFG9000/OpenAlgos/actions/workflows/ci.yml/badge.svg)](https://github.com/MBFG9000/OpenAlgos/actions/workflows/ci.yml) [![Code license: MIT](https://img.shields.io/badge/code-MIT-blue)](LICENSE)

OpenAlgos is a free, open-source tool for learning algorithms and data structures.
Each lesson is a plain JSON file that holds the algorithm's code, the data structures it works on,
and a list of steps. A visual web interface plays the lesson step by step: the current line of code
is highlighted while arrays, stacks, queues, trees and graphs change on screen.

Anyone can write a new lesson by adding a JSON file, so teachers and students can build and share
their own courses without programming the interface.

> **Status:** prototype in progress (v0.1). The lesson format, validator, backend API, lesson catalog and
> player are ready. The player includes renderers for arrays, variables, stacks, queues, trees and graphs.

## Contents

- [Mission](#mission)
- [How It Works](#how-it-works)
- [Lesson Format](#lesson-format)
- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Using the Player](#using-the-player)
- [Privacy and Security](#privacy-and-security)
- [Contributing](#contributing)
- [Team](#team)
- [AI usage](#ai-usage)
- [License](#license)
- [Roadmap](#roadmap)

## Mission

Algorithms are a core skill for every computing career, but they are usually taught with static slides,
or on paid platforms where learners cannot change the material. OpenAlgos makes algorithm lessons
**visual, free and open**, so that any student can see how an algorithm works step by step and any
teacher can create a lesson for their own class.

OpenAlgos supports the UN Sustainable Development Goals:

- **SDG 4: Quality Education**, target **4.4**: more youth and adults with technical and ICT skills.
- Target **4.1**: inclusive and equitable education. Lessons are free, and because they are plain files,
  they can be translated into any language.

Documented JSON, attribution for translated lessons and account-free local hosting support digital public goods principles. See our [comparison of four teaching tools](docs/market.md).

## How It Works

1. A lesson author writes a JSON file: the code, the data structures and the steps.
2. The OpenAlgos player loads the file in the browser.
3. The learner presses **Next** / **Previous** (or the arrow keys). On each step the player highlights
   the current line of code, redraws the data structures and shows a short explanation.

## Lesson Format

A lesson is one JSON file in [`lessons/`](lessons/). Every step stores the **full state** of every data
structure (a snapshot), so the player can jump to any step instantly. A shortened example:

```json
{
  "schemaVersion": "1.0",
  "id": "bubble-sort",
  "title": "Сортировка пузырьком",
  "topic": "sorting",
  "difficulty": "easy",
  "locale": "ru",
  "license": "CC-BY-4.0",
  "code": { "language": "python", "lines": ["def bubble_sort(a):", "..."] },
  "roles": { "compare": { "label": "Сравниваем", "color": "yellow" } },
  "structures": [ { "id": "a", "type": "array", "label": "a" } ],
  "steps": [
    {
      "line": 5,
      "comment": "Сравниваем a[0] = 5 и a[1] = 3",
      "state": { "a": { "values": [5, 3, 8, 1], "highlight": { "compare": [0, 1] }, "pointers": { "j": 0 } } }
    }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `code.lines` | The algorithm, one string per line |
| `roles` | Why an element is highlighted: role → label and palette color (`gray`, `blue`, `green`, `yellow`, `red`, `purple`) |
| `structures` | What to draw: `array`, `variables`, `stack`, `queue`, `tree`, `graph` |
| `steps[].line` | Line of code to highlight (1-based) |
| `steps[].comment` | Explanation shown to the learner |
| `steps[].state` | Snapshot of every structure: values, `highlight` (role → elements) and `pointers` (name → element) |

- Full reference with an example for each of the 6 structure types: [docs/lesson-format.md](docs/lesson-format.md).
- JSON Schema: [schema/lesson.schema.json](schema/lesson.schema.json).
- Check your lesson: `python scripts/validate.py lessons/my-lesson.json`.

Lessons are open data in an open format (JSON), so they can be exported, imported, edited in any text
editor and reused by other tools.

## Architecture

| Component | Technology | License |
| --- | --- | --- |
| Backend API (serves lessons) | Python 3, FastAPI | PSF License, MIT |
| Visual interface (lesson player) | HTML, CSS, JavaScript | Open web standards |
| Lesson storage | JSON files | Open format |
| Deployment (optional) | Docker | Apache 2.0 |

There are no proprietary dependencies. OpenAlgos runs in any modern browser on Windows, macOS, Linux or
a Chromebook, and does not need a paid cloud service or an account. GitHub hosts the repository only for
convenience; the project can be mirrored to GitLab, Codeberg or a school server without changes.

## Quick Start

**Online, nothing to install:** <https://mbfg9000.github.io/OpenAlgos/player/>. GitHub Actions publishes
the player and the lessons to GitHub Pages after every merge into `main`
([`.github/workflows/pages.yml`](.github/workflows/pages.yml)), and only if all lessons pass validation.

To run it on your own computer you need **Python 3.12** and Git. Clone the repository first:

```bash
git clone https://github.com/MBFG9000/OpenAlgos.git
cd OpenAlgos
```

### Option 1: without the backend (fastest)

The player is plain HTML/JS and lessons are static files, so any static server works:

```bash
python -m http.server 8000
```

Open <http://localhost:8000/player/>.

### Option 2: with the backend (FastAPI)

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

Open <http://localhost:8000/player/> (the same address). The interactive API docs are at
<http://localhost:8000/docs>.

| Endpoint | Returns |
| --- | --- |
| `GET /api/health` | `{"status": "ok", "version": "0.1.0"}` |
| `GET /api/lessons` | Lesson list: `id`, `title`, `description`, `topic`, `difficulty`, `locale` |
| `GET /api/lessons/{id}` | One full lesson, or `404` |

The player first asks `/api/lessons/{id}` and falls back to `/lessons/{id}.json`, so the same code works
with the backend, without it, and on GitHub Pages.

### Option 3: Docker

```bash
docker build -t openalgos .
docker run -p 8000:8000 openalgos
```

Open <http://localhost:8000/player/>.

### Checks and tests

```bash
python scripts/validate.py         # check every lesson in lessons/
python scripts/build_index.py      # rebuild lessons/index.json after adding a lesson
pytest                             # API and validator tests
```

CI runs the same three commands (`build_index.py --check` instead of rebuilding) on every pull request.

## Using the Player

### Catalog

<http://localhost:8000/player/> opens the lesson catalog. Filter lessons by topic, difficulty and language,
then click a card to open the lesson. A card shows the step you stopped on last time.

![Lesson catalog](docs/screenshots/catalog.png)

### Player

The player shows the data structures on the left, the code on the right with the current line highlighted,
and an explanation of the step below. On a phone the code moves under the structures, and the explanation
and buttons stay at the bottom of the screen.

| Key | Action |
| --- | --- |
| `→` / `←` | Next / previous step |
| `Space` | Play / pause |
| `Home` / `End` | First / last step |

The buttons do the same, and the slider jumps to any step. Playback runs at 0.5×, 1× or 2× and stops on the
last step. Shortcuts are off while you type in a field. When a button has keyboard focus, `Space` presses
that button, as usual in the browser.

### Progress and links to a step

- The player remembers the last step of every lesson **in your browser only** (`localStorage`). When you
  come back, it offers **Continue from step N** or **Start over**.
- `player.html?lesson=bfs&step=12` opens a lesson directly on step 12. **Link to this step** copies such
  a link, so a teacher can point students to the exact moment.

![Offer to continue a lesson](docs/screenshots/player-resume.png)

### Open your own lesson

Press **Open your own lesson** (in the catalog or the player) and pick a `.json` file, or drag the file
onto the page. The file is not uploaded anywhere: it stays in your browser, so a teacher can check a new
lesson before opening a pull request. If the file is not a valid lesson, the player says what is wrong
instead of showing a blank page:

| Message | Meaning |
| --- | --- |
| Lesson not found (*Урок не найден*) | No lesson with this `id` in `lessons/` |
| This is not an OpenAlgos lesson file (*Это не файл урока OpenAlgos*) | Not JSON, or required fields are missing; the details name the field |
| The lesson needs a newer player (*Урок сделан для более новой версии плеера*) | `schemaVersion` has a major version above 1 |

![Error for a broken file](docs/screenshots/player-error.png)

For a full check of a lesson, run `python scripts/validate.py my-lesson.json`.

> Without the backend, the browser console shows one `404` for `/api/lessons/...` when a lesson opens.
> This is expected: the player then reads `lessons/{id}.json` instead.

## Privacy and Security

- OpenAlgos collects **no personal data**: no accounts, no analytics, no third-party trackers.
- Lesson progress stays in the learner's own browser. Lessons a user creates stay on their device until
  they choose to share them.
- If accounts are ever added (for example, for teachers to follow a class), we will store only an email
  and a hashed password, use HTTPS only, let users export or delete their data, and publish a privacy
  policy before release.
- Follow the [security reporting policy](SECURITY.md) to share security concerns privately.

## Contributing

We welcome lessons, bug reports, translations and code. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get
started. Everyone taking part must follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Team

| Role | Contributor | Work |
| --- | --- | --- |
| 1 | Dastan (@OpabekDastan) | Lesson schema, validator, catalog index, backend and tests |
| 2 | Mirkhat Kuljatayev (@MBFG9000) | Player, catalog, progress and deployment |
| 3 | Birzhan Orynbasar (@birzhaaan) | Renderers, theme and accessibility |
| 4 | Daryn (@darneo) | Lesson builder, sample content and Kazakh translation |
| 5 | Asem Damirova (@asss7) | CI, dependency updates, community templates and market comparison |

## AI usage

Claude assisted with the architecture, division of work and project guide. Codex assisted with repository configuration, market research and documentation for role 5. The comparison links its sources, and the automated checks run on GitHub. Contributors can add their own disclosures here.

## License

- **Code:** [MIT License](LICENSE), Copyright (c) 2026 OpenAlgos Team.
- **Lessons** (lesson JSON files and their texts): [Creative Commons Attribution 4.0 (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).
  You may share and adapt them for any purpose, as long as you credit the authors.

MIT permits reuse and modification of the software. CC BY 4.0 lets teachers adapt and translate lessons while crediting their authors.

By contributing, you agree that your code is licensed under MIT and your lessons under CC BY 4.0
(see [CONTRIBUTING.md](CONTRIBUTING.md#licensing-of-contributions)).

## Roadmap

Ideas for after v0.1, roughly in order:

- **Steps as patches.** Store each step as a [JSON Patch](https://jsonpatch.com/) against the previous one
  instead of a full snapshot, so long lessons stay small. The player would rebuild snapshots on load.
- **Animated transitions.** Move cells, nodes and pointers smoothly between steps instead of redrawing.
- **New structure types:** matrix, hash table and call stack, each as one renderer plugin.
- **Code in several languages.** The same lesson with Python, C++ and Java tabs, each with its own line numbers.
- **Community forum** as a separate service where learners discuss lessons and authors propose new ones.
  A forum needs user accounts, moderation and a privacy policy. OpenAlgos has none of these today, and our
  privacy and content-safety commitments rely on that, so the forum must be a separate service with its
  own policies and must not add accounts or tracking to the player.
