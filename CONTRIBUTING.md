# Contributing to OpenAlgos

Thank you for helping make algorithms easier to learn! This guide explains how to propose changes.
Everyone who takes part must follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to Contribute

- **Report a bug or suggest an idea:** open an [issue](https://github.com/MBFG9000/OpenAlgos/issues)
  and describe what you expected and what happened.
- **Add a lesson:** write a JSON lesson for an algorithm that is not covered yet
  (see [Lesson Format](README.md#lesson-format)).
- **Translate a lesson:** copy an existing lesson and translate the `title`, `description` and `note` texts.
- **Improve the documentation or the code:** fix typos, clarify explanations, or pick an open issue.

## Workflow

1. **Fork** the repository and create a branch from `main`:
   `git checkout -b lesson/quick-sort` or `git checkout -b fix/typo-readme`.
2. Make your change. Keep one topic per pull request.
3. Write clear commit messages in the imperative mood, for example `Add quick sort lesson`.
4. Push the branch and open a **pull request** to `main`. Explain what you changed and why.
5. A maintainer reviews the pull request. When it is approved and all checks pass, it is merged.

## Rules for Lessons

Every lesson pull request is reviewed by a maintainer before it is merged. A lesson must:

- explain the algorithm correctly: the steps must match what the code really does;
- use clear, respectful language that is suitable for learners of all ages;
- contain no offensive, discriminatory, illegal or copyrighted third-party material;
- set `"license": "CC-BY-4.0"` and name its author in the `author` field.

Lessons that break these rules are not merged. If you find a problem in a published lesson, open an issue
titled **"Report a lesson: <lesson id>"**, and a maintainer will review it and fix or remove the lesson.

## Code Style

- Python: follow PEP 8; format with `black`.
- JavaScript: use modern ES modules and no frameworks without discussing them in an issue first.
- Add or update tests for every change in behaviour.

## Adding a Structure Type

The player draws every step through the renderer layer in `player/js/renderers/`.
One renderer owns exactly one structure type (`array`, `variables`, `stack`,
`queue`, `tree`, `graph`) and knows nothing about lessons, the timeline or the
player itself. Adding a new type means adding one file and one line.

### 1. Write the renderer

Create `player/js/renderers/<type>.js`:

```js
import { register } from "./registry.js";
import { root, box, text } from "./svg.js";

register("<type>", {
  create(host, def, ctx) {
    const wrap = document.createElement("div");
    wrap.className = "renderer-<type>";
    host.replaceChildren(wrap);

    return {
      update(state, prevState) {
        wrap.replaceChildren(draw(state, ctx));
      },
      destroy() {
        host.replaceChildren();
      },
    };
  },
});
```

- `host` — the element to draw into. Always use `replaceChildren`, never `innerHTML`.
- `def` — this instance's entry from the lesson's `structures[]`.
- `ctx` — `{ roleClass(role), roles }`. `ctx.roleClass("compare")` returns the CSS
  class that carries the role colour; `ctx.roles` lists the roles in the order the
  lesson declares them, which is the priority order when two roles mark the same
  element.
- `create` runs once, when the structure appears. `update` runs on every step and
  receives the previous state, so you can highlight what changed.
- Handle the empty state (`values: []`, no nodes): print a short placeholder
  instead of an empty frame.

Build the picture with the helpers in `svg.js` (`root`, `el`, `box`, `line`,
`circle`, `text`). `root(width, height)` sets a `viewBox`, so the drawing scales
with its container.

### 2. Register it

Add one line to `player/js/renderers/index.js`:

```js
import "./<type>.js";
```

Order does not matter. `registry.js` rejects a duplicate type with a console error
instead of overwriting the renderer that is already there.

### 3. Style it

Add the CSS to `player/css/theme.css` beside the other renderers, and add the
dark-theme values to the `@media (prefers-color-scheme: dark)` block at the end of
that file. Take every state colour from `var(--role-color)` — never hard-code a
colour in JavaScript.

### 4. Test it

Serve the repository (`python3 -m http.server 8000`) and open
`player/dev/renderers.html`. Choose your type from the dropdown, paste a step state
as JSON and press the draw button. The page lists every registered type, so if
yours is missing from that list, step 2 was skipped.

### Rules

- **Layer boundaries:** `renderers/` must not import from `core/` or `views/`.
  Only `main.js` wires the layers together.
- **Colour is never the only cue.** Put a letter, a label or a shape next to every
  highlighted element, so the state stays readable in greyscale and for colour-blind
  readers (WCAG 2.1, success criterion 1.4.1 "Use of Colour").
- **Respect `prefers-reduced-motion`.** Any animation needs a no-motion fallback in
  the same stylesheet.

## Licensing of Contributions

OpenAlgos uses two licenses (see [README: License](README.md#license)):

- **Code** contributions are licensed under the [MIT License](LICENSE).
- **Lessons** are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

You keep authorship of your contribution, and you are credited in the `author` field and in the Git history.
By opening a pull request, you confirm that you wrote the contribution yourself (or have the right to share it)
and that you agree to publish it under these licenses.

## Questions

Open an issue with the `question` label, and the team will answer.
