"""Урок «Бинарный поиск»: lessons/binary-search.json.

Запуск из корня репозитория:  python tools/lessons_src/binary_search.py
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lesson_builder import LessonBuilder, array, variables  # noqa: E402

CODE = [
    "def binary_search(a, target):",
    "    left, right = 0, len(a) - 1",
    "    while left <= right:",
    "        mid = (left + right) // 2",
    "        if a[mid] == target:",
    "            return mid",
    "        if a[mid] < target:",
    "            left = mid + 1",
    "        else:",
    "            right = mid - 1",
    "    return -1",
]
DATA = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91]
TARGET = 23


def build() -> LessonBuilder:
    lesson = LessonBuilder(
        {
            "id": "binary-search",
            "title": "Бинарный поиск",
            "description": "Ищем число в отсортированном массиве: каждый раз смотрим в середину "
                           "и отбрасываем половину, где искомого быть не может.",
            "topic": "searching",
            "difficulty": "easy",
            "locale": "ru",
        },
        CODE,
        roles={
            "range": ("Ещё ищем здесь", "blue"),
            "mid": ("Середина", "yellow"),
            "found": ("Нашли", "green"),
            "dropped": ("Отброшено", "gray"),
        },
    )
    lesson.structure("a", "array", "a").structure("vars", "variables", "Переменные")
    a, target = DATA, TARGET

    def snap(line, comment, left, right, mid=None, found=None):
        rng = [k for k in range(len(a)) if left <= k <= right and k not in (mid, found)]
        dropped = [k for k in range(len(a)) if not left <= k <= right and k != found]
        hl = {"range": rng, "mid": [mid] if mid is not None and found is None else [],
              "found": [found] if found is not None else [], "dropped": dropped}
        lesson.step(lesson.line(line), comment,
                    a=array(a, highlight=hl, pointers={"left": left, "mid": mid, "right": right}),
                    vars=variables({"target": target, "left": left, "right": right,
                                    "mid": "—" if mid is None else mid}))

    left, right = 0, len(a) - 1
    checks = 0
    snap("left, right = 0", f"Ищем {target} в отсортированном массиве из {len(a)} чисел. "
         f"Сначала подходит весь массив: left = 0, right = {right}.", left, right)
    while left <= right:
        snap("while left <= right", f"left = {left} ≤ right = {right}: в отрезке ещё есть числа, продолжаем.",
             left, right)
        mid = (left + right) // 2
        checks += 1
        snap("mid = (left", f"Середина отрезка: mid = ({left} + {right}) // 2 = {mid}, там a[{mid}] = {a[mid]}.",
             left, right, mid)
        if a[mid] == target:
            snap("if a[mid] == target", f"a[{mid}] = {a[mid]} — это и есть {target}. Нашли!",
                 left, right, mid, found=mid)
            snap("return mid", f"Возвращаем индекс {mid}. Хватило {checks} проверок середины, "
                 f"а поиск подряд проверил бы {a.index(target) + 1} чисел.", left, right, mid, found=mid)
            break
        snap("if a[mid] == target", f"a[{mid}] = {a[mid]} ≠ {target}, ищем дальше.", left, right, mid)
        if a[mid] < target:
            snap("if a[mid] < target", f"{a[mid]} < {target}: искомое правее середины. "
                 f"Всё слева от mid вместе с ним можно отбросить.", left, right, mid)
            left = mid + 1
            snap("left = mid + 1", f"Сдвигаем левую границу: left = {left}.", left, right)
        else:
            snap("if a[mid] < target", f"{a[mid]} > {target}: искомое левее середины. "
                 f"Всё справа от mid вместе с ним можно отбросить.", left, right, mid)
            right = mid - 1
            snap("right = mid - 1", f"Сдвигаем правую границу: right = {right}.", left, right)
    return lesson


def build_all() -> list[LessonBuilder]:
    return [build()]


if __name__ == "__main__":
    for lesson in build_all():
        lesson.save()
