"""Урок «Симметричный обход дерева со стеком»: lessons/tree-inorder.json.

Запуск из корня репозитория:  python tools/lessons_src/tree_inorder.py
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lesson_builder import LessonBuilder, array, stack, tree  # noqa: E402

CODE = [
    "def inorder(root):",
    "    stack, result = [], []",
    "    node = root",
    "    while stack or node:",
    "        while node:",
    "            stack.append(node)",
    "            node = node.left",
    "        node = stack.pop()",
    "        result.append(node.value)",
    "        node = node.right",
    "    return result",
]
# двоичное дерево поиска: значения вставляются в этом порядке
INSERT_ORDER = [50, 30, 70, 20, 40, 60, 80]


def make_bst(values):
    nodes: dict[int, dict] = {}
    root = None
    for v in values:
        nodes[v] = {"id": v, "value": v, "left": None, "right": None}
        if root is None:
            root = v
            continue
        cur = root
        while True:
            side = "left" if v < cur else "right"
            if nodes[cur][side] is None:
                nodes[cur][side] = v
                break
            cur = nodes[cur][side]
    return root, list(nodes.values())


def build() -> LessonBuilder:
    lesson = LessonBuilder(
        {
            "id": "tree-inorder",
            "title": "Симметричный обход дерева",
            "description": "Обходим двоичное дерево поиска в порядке «левое поддерево, узел, правое поддерево» "
                           "без рекурсии, со стеком. В результате числа выходят по возрастанию.",
            "topic": "trees",
            "difficulty": "medium",
            "locale": "ru",
        },
        CODE,
        roles={
            "current": ("Текущий узел", "yellow"),
            "in-stack": ("Ждёт в стеке", "blue"),
            "done": ("Уже в результате", "green"),
        },
    )
    lesson.structure("t", "tree", "Дерево").structure("st", "stack", "Стек").structure("res", "array", "result")
    root, nodes = make_bst(INSERT_ORDER)
    by_id = {n["id"]: n for n in nodes}

    st: list[int] = []
    result: list[int] = []

    def snap(line, comment, node=None, st_top=False, res_new=False):
        hl = {
            "current": [node] if node is not None else [],
            "in-stack": [k for k in st if k != node],
            "done": [k for k in result if k != node],
        }
        lesson.step(lesson.line(line), comment,
                    t=tree(root, nodes, highlight=hl, pointers={"node": node}),
                    st=stack(st, highlight={"current": [len(st) - 1] if st_top and st else []}),
                    res=array(result, highlight={"done": [len(result) - 1] if res_new else []}))

    snap("node = root", f"Дерево поиска из {len(nodes)} узлов: слева от каждого узла меньшие числа, справа большие. "
         f"Начинаем с корня {root}.", root)
    node = root
    while st or node is not None:
        while node is not None:
            st.append(node)
            left = by_id[node]["left"]
            tail = (f"Идём в левого ребёнка {left}." if left is not None
                    else "Левого ребёнка нет: спускаться влево некуда.")
            snap("stack.append(node)", f"Кладём {node} в стек: к нему вернёмся, когда обойдём его левое поддерево. {tail}",
                 node, st_top=True)
            node = left
        node = st.pop()
        snap("node = stack.pop()", f"Снимаем с вершины стека {node}: всё, что левее него, уже обойдено.", node)
        result.append(by_id[node]["value"])
        snap("result.append", f"Записываем {node} в результат.", node, res_new=True)
        right = by_id[node]["right"]
        if right is not None:
            snap("node = node.right", f"У {node} есть правый ребёнок {right}: теперь обходим его поддерево.", node)
        else:
            nxt = f"Возвращаемся к {st[-1]} из стека." if st else "Стек пуст, и узлов больше нет."
            snap("node = node.right", f"Правого ребёнка у {node} нет. {nxt}", node)
        node = right
    snap("return result", f"Обход закончен: {', '.join(map(str, result))}. Числа вышли по возрастанию — "
         "так симметричный обход сортирует дерево поиска.")
    return lesson


def build_all() -> list[LessonBuilder]:
    return [build()]


if __name__ == "__main__":
    for lesson in build_all():
        lesson.save()
