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

## Licensing of Contributions

OpenAlgos uses two licenses (see [README: License](README.md#license)):

- **Code** contributions are licensed under the [MIT License](LICENSE).
- **Lessons** are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

You keep authorship of your contribution, and you are credited in the `author` field and in the Git history.
By opening a pull request, you confirm that you wrote the contribution yourself (or have the right to share it)
and that you agree to publish it under these licenses.

## Questions

Open an issue with the `question` label, and the team will answer.
