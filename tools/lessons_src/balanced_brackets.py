"""Урок «Проверка скобок»: lessons/balanced-brackets.json.

Запуск из корня репозитория:  python tools/lessons_src/balanced_brackets.py
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lesson_builder import LessonBuilder, array, stack, variables  # noqa: E402

CODE = [
    "def is_balanced(s):",
    "    pairs = {')': '(', ']': '[', '}': '{'}",
    "    stack = []",
    "    for ch in s:",
    "        if ch in '([{':",
    "            stack.append(ch)",
    "        elif not stack or stack.pop() != pairs[ch]:",
    "            return False",
    "    return not stack",
]
TEXT = "{[()()]}"
PAIRS = {")": "(", "]": "[", "}": "{"}


def build() -> LessonBuilder:
    lesson = LessonBuilder(
        {
            "id": "balanced-brackets",
            "title": "Проверка скобок",
            "description": "Проверяем, правильно ли расставлены скобки: каждая открывающая "
                           "кладётся в стек, а закрывающая должна совпасть с вершиной стека.",
            "topic": "stack-queue",
            "difficulty": "easy",
            "locale": "ru",
        },
        CODE,
        roles={
            "current": ("Текущий символ", "yellow"),
            "match": ("Пара совпала", "green"),
            "done": ("Проверено", "gray"),
            "push": ("Положили", "blue"),
        },
    )
    lesson.structure("s", "array", "s").structure("stack", "stack", "Стек").structure("vars", "variables", "Переменные")
    s = list(TEXT)
    st: list[str] = []

    def snap(line, comment, pos=None, s_role="current", st_hl=None, ch=None):
        done = [k for k in range(len(s)) if pos is None or k < pos]
        if pos is None and ch is None:
            done = []
        hl = {"done": done}
        if pos is not None:
            hl[s_role] = [pos]
        lesson.step(lesson.line(line), comment,
                    s=array(s, highlight=hl, pointers={"ch": pos}),
                    stack=stack(st, highlight=st_hl),
                    vars=variables({"ch": "—" if ch is None else ch}))

    snap("stack = []", f"Строка «{TEXT}». Стек пока пуст: в нём будем держать открытые, но ещё не закрытые скобки.")
    for pos, ch in enumerate(s):
        if ch in "([{":
            snap("if ch in", f"Символ «{ch}» — открывающая скобка.", pos, ch=ch)
            st.append(ch)
            snap("stack.append(ch)", f"Кладём «{ch}» на вершину стека: её должна закрыть парная «"
                 f"{next(k for k, v in PAIRS.items() if v == ch)}».", pos, st_hl={"push": [len(st) - 1]}, ch=ch)
        else:
            snap("elif not stack", f"Символ «{ch}» — закрывающая. Ей нужна пара «{PAIRS[ch]}» на вершине стека, "
                 f"а там «{st[-1]}».", pos, st_hl={"current": [len(st) - 1]}, ch=ch)
            top = st.pop()
            assert top == PAIRS[ch], "в этом уроке строка правильная"
            snap("elif not stack", f"«{top}» и «{ch}» — пара. Снимаем «{top}» со стека и идём дальше.",
                 pos, s_role="match", ch=ch)
    snap("return not stack", "Строка закончилась, и стек пуст: каждая скобка нашла пару. Ответ: True.",
         None, ch=s[-1])
    return lesson


def build_all() -> list[LessonBuilder]:
    return [build()]


if __name__ == "__main__":
    for lesson in build_all():
        lesson.save()
