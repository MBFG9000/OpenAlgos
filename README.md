# OpenAlgos

OpenAlgos is a free, open-source tool for learning algorithms and data structures.
Each lesson is a plain JSON file that holds the algorithm's code, the data structures it works on,
and a list of steps. A visual web interface plays the lesson step by step: the current line of code
is highlighted while arrays, stacks, queues, trees and graphs change on screen.

Anyone can write a new lesson by adding a JSON file, so teachers and students can build and share
their own courses without programming the interface.

> **Status:** concept and design stage. This repository holds the project documentation and governance
> files; the code is being built by the team in the next iterations.

## Contents

- [Mission](#mission)
- [How It Works](#how-it-works)
- [Lesson Format](#lesson-format)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Privacy and Security](#privacy-and-security)
- [Contributing](#contributing)
- [Team](#team)
- [License](#license)

## Mission

Algorithms are a core skill for every computing career, but they are usually taught with static slides,
or on paid platforms where learners cannot change the material. OpenAlgos makes algorithm lessons
**visual, free and open**, so that any student can see how an algorithm works step by step and any
teacher can create a lesson for their own class.

OpenAlgos supports the UN Sustainable Development Goals:

- **SDG 4: Quality Education**, target **4.4**: more youth and adults with technical and ICT skills.
- Target **4.1**: inclusive and equitable education. Lessons are free, and because they are plain files,
  they can be translated into any language.

## How It Works

1. A lesson author writes a JSON file: the code, the data structures and the steps.
2. The OpenAlgos player loads the file in the browser.
3. The learner presses **Next** / **Previous** (or the arrow keys). On each step the player highlights
   the current line of code, redraws the data structures and shows a short explanation.

## Lesson Format

A lesson is one JSON file. A shortened example:

```json
{
  "id": "bubble-sort",
  "title": "Bubble Sort",
  "language": "python",
  "license": "CC-BY-4.0",
  "code": [
    "for i in range(n - 1):",
    "    for j in range(n - 1 - i):",
    "        if a[j] > a[j + 1]:",
    "            a[j], a[j + 1] = a[j + 1], a[j]"
  ],
  "structures": [
    { "id": "a", "type": "array", "initial": [5, 3, 8, 1] }
  ],
  "steps": [
    { "line": 3, "highlight": { "a": [0, 1] }, "note": "Compare 5 and 3: wrong order." },
    { "line": 4, "set": { "a": [3, 5, 8, 1] }, "note": "Swap them." }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `code` | The algorithm, one string per line |
| `structures` | Data structures to draw: `array`, `stack`, `queue`, `tree`, `graph` |
| `steps[].line` | Line of `code` to highlight (1-based) |
| `steps[].set` | New value of a structure; it stays until the next `set` |
| `steps[].highlight` | Elements to highlight on this step only |
| `steps[].note` | Explanation shown to the learner |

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

## Getting Started

The code is not published yet. The planned setup, which this section will document step by step, is:

```bash
git clone https://github.com/MBFG9000/OpenAlgos.git
cd OpenAlgos
pip install -r requirements.txt
uvicorn app.main:app --reload
# open http://localhost:8000 in a browser
```

## Privacy and Security

- OpenAlgos collects **no personal data**: no accounts, no analytics, no third-party trackers.
- Lesson progress stays in the learner's own browser. Lessons a user creates stay on their device until
  they choose to share them.
- If accounts are ever added (for example, for teachers to follow a class), we will store only an email
  and a hashed password, use HTTPS only, let users export or delete their data, and publish a privacy
  policy before release.
- To report a security problem, please do **not** open a public issue: contact the project lead
  [@MBFG9000](https://github.com/MBFG9000) privately on GitHub.

## Contributing

We welcome lessons, bug reports, translations and code. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get
started. Everyone taking part must follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Team

OpenAlgos is owned and maintained by the **OpenAlgos student team**. The team has five roles:

- Team lead: backend, repository and CI/CD
- Frontend: visual lesson player
- Lesson format, validation and tests
- Lesson content and documentation
- Community, Code of Conduct, privacy and DPG/SDG research

## License

- **Code:** [MIT License](LICENSE), Copyright (c) 2026 OpenAlgos Team.
- **Lessons** (lesson JSON files and their texts): [Creative Commons Attribution 4.0 (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).
  You may share and adapt them for any purpose, as long as you credit the authors.

By contributing, you agree that your code is licensed under MIT and your lessons under CC BY 4.0
(see [CONTRIBUTING.md](CONTRIBUTING.md#licensing-of-contributions)).
