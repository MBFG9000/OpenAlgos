"""Урок «Сортировка пузырьком» на русском и казахском: lessons/bubble-sort.json и bubble-sort-kk.json.

Запуск из корня репозитория:  python tools/lessons_src/bubble_sort.py
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lesson_builder import LessonBuilder, array, variables  # noqa: E402

CODE = [
    "def bubble_sort(a):",
    "    n = len(a)",
    "    for i in range(n):",
    "        for j in range(n - 1 - i):",
    "            if a[j] > a[j + 1]:",
    "                a[j], a[j + 1] = a[j + 1], a[j]",
]
DATA = [5, 3, 8, 1]

# Все тексты урока по языкам. Перевод = новый словарь, код алгоритма не меняется.
TEXTS = {
    "ru": {
        "id": "bubble-sort",
        "title": "Сортировка пузырьком",
        "description": "Соседние элементы сравниваются и меняются местами, пока массив не станет упорядоченным.",
        "roles": {"compare": "Сравниваем", "swap": "Меняем", "sorted": "На месте"},
        "vars": "Переменные",
        "intro": "Массив из {n} элементов. Будем сравнивать соседей и менять их местами, если они стоят не по порядку.",
        "gt": "Сравниваем a[{j}] = {x} и a[{j1}] = {y}: {x} > {y}, порядок неверный.",
        "le": "Сравниваем a[{j}] = {x} и a[{j1}] = {y}: {x} ≤ {y}, порядок верный, ничего не меняем.",
        "swap": "Меняем {x} и {y} местами: большее число сдвигается вправо.",
        "pass": "Проход i = {i} закончен: a[{k}] = {v} — самое большое из оставшихся, оно на своём месте.",
        "done": "Остался один элемент, ему не с кем сравниваться. Массив отсортирован: {a}.",
    },
    "kk": {
        "id": "bubble-sort-kk",
        "title": "Көпіршікті сұрыптау",
        "description": "Көршілес элементтер салыстырылып, массив реттелгенше олардың орындары ауыстырылады.",
        "roles": {"compare": "Салыстырамыз", "swap": "Ауыстырамыз", "sorted": "Өз орнында"},
        "vars": "Айнымалылар",
        "intro": "{n} элементтен тұратын массив. Көршілес элементтерді салыстырамыз, реті дұрыс болмаса, орындарын ауыстырамыз.",
        "gt": "a[{j}] = {x} және a[{j1}] = {y} салыстырамыз: {x} > {y}, реті дұрыс емес.",
        "le": "a[{j}] = {x} және a[{j1}] = {y} салыстырамыз: {x} ≤ {y}, реті дұрыс, ештеңе өзгертпейміз.",
        "swap": "{x} және {y} сандарының орындарын ауыстырамыз: үлкен сан оңға жылжиды.",
        "pass": "i = {i} өтуі аяқталды: a[{k}] = {v} — қалғандарының ең үлкені, ол өз орнында.",
        "done": "Бір ғана элемент қалды, оны салыстыратын ешкім жоқ. Массив сұрыпталды: {a}.",
    },
}


def build(locale: str) -> LessonBuilder:
    t = TEXTS[locale]
    lesson = LessonBuilder(
        {
            "id": t["id"],
            "title": t["title"],
            "description": t["description"],
            "topic": "sorting",
            "difficulty": "easy",
            "locale": locale,
        },
        CODE,
        roles={
            "compare": (t["roles"]["compare"], "yellow"),
            "swap": (t["roles"]["swap"], "red"),
            "sorted": (t["roles"]["sorted"], "green"),
        },
    )
    lesson.structure("a", "array", "a").structure("vars", "variables", t["vars"])
    L_LEN, L_IF, L_SWAP = lesson.line("n = len(a)"), lesson.line("if a[j]"), lesson.line("a[j], a[j + 1] =")
    L_FOR_I = lesson.line("for i in")

    a = list(DATA)
    n = len(a)
    done: set[int] = set()  # индексы, которые уже на своём месте

    def snap(line, comment, hl=None, ptr=None, **vars_):
        hl = dict(hl or {})
        busy = {k for keys in hl.values() for k in keys}
        # одна ячейка — одна роль: «на месте» не рисуем поверх сравнения или обмена
        hl["sorted"] = sorted(done - busy)
        lesson.step(line, comment,
                    a=array(a, highlight=hl, pointers={"j": ptr}),
                    vars=variables({"n": n, **vars_}))

    snap(L_LEN, t["intro"].format(n=n))
    for i in range(n):
        if n - 1 - i <= 0:
            break
        for j in range(n - 1 - i):
            x, y = a[j], a[j + 1]
            key = "gt" if x > y else "le"
            snap(L_IF, t[key].format(j=j, j1=j + 1, x=x, y=y), {"compare": [j, j + 1]}, j, i=i, j=j)
            if x > y:
                a[j], a[j + 1] = a[j + 1], a[j]
                snap(L_SWAP, t["swap"].format(x=x, y=y), {"swap": [j, j + 1]}, j, i=i, j=j)
        k = n - 1 - i
        done.add(k)
        if n - 2 - i > 0:
            snap(L_FOR_I, t["pass"].format(i=i, k=k, v=a[k]), i=i)
    done.update(range(n))
    snap(L_FOR_I, t["done"].format(a=", ".join(map(str, a))), i=n - 2)
    return lesson


def build_all() -> list[LessonBuilder]:
    return [build(locale) for locale in TEXTS]


if __name__ == "__main__":
    for lesson in build_all():
        lesson.save()
