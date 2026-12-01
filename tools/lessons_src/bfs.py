"""Урок «Обход графа в ширину (BFS)»: lessons/bfs.json.

Запуск из корня репозитория:  python tools/lessons_src/bfs.py
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lesson_builder import LessonBuilder, graph, queue, variables  # noqa: E402

CODE = [
    "from collections import deque",
    "",
    "def bfs(graph, start):",
    "    visited = {start}",
    "    queue = deque([start])",
    "    while queue:",
    "        u = queue.popleft()",
    "        for v in graph[u]:",
    "            if v not in visited:",
    "                visited.add(v)",
    "                queue.append(v)",
]

# x, y от 0 до 100: плеер сам растянет их под размер сцены
NODES = [
    {"id": "A", "label": "A", "x": 50, "y": 8},
    {"id": "B", "label": "B", "x": 25, "y": 38},
    {"id": "C", "label": "C", "x": 75, "y": 38},
    {"id": "D", "label": "D", "x": 10, "y": 70},
    {"id": "E", "label": "E", "x": 50, "y": 68},
    {"id": "F", "label": "F", "x": 90, "y": 70},
    {"id": "G", "label": "G", "x": 30, "y": 95},
]
EDGES = [("A", "B"), ("A", "C"), ("B", "D"), ("B", "E"), ("C", "E"), ("C", "F"), ("D", "G"), ("E", "G")]
START = "A"


def build() -> LessonBuilder:
    lesson = LessonBuilder(
        {
            "id": "bfs",
            "title": "Обход графа в ширину (BFS)",
            "description": "Обходим граф «волнами»: сначала соседей стартовой вершины, потом их соседей. "
                           "Очередь гарантирует, что ближние вершины обрабатываются раньше дальних.",
            "topic": "graphs",
            "difficulty": "medium",
            "locale": "ru",
        },
        CODE,
        roles={
            "current": ("Текущая вершина u", "yellow"),
            "neighbor": ("Сосед v", "blue"),
            "visited": ("Посещена", "green"),
            "tree": ("Путь обхода", "purple"),
        },
    )
    lesson.structure("g", "graph", "Граф").structure("q", "queue", "Очередь").structure("vars", "variables", "Переменные")

    adj: dict[str, list[str]] = {n["id"]: [] for n in NODES}
    for a, b in EDGES:
        adj[a].append(b)
        adj[b].append(a)
    for k in adj:
        adj[k].sort()
    edges = [{"from": a, "to": b} for a, b in EDGES]

    visited: set[str] = set()
    order: list[str] = []
    q: list[str] = []
    tree_edges: list[str] = []
    dist = {START: 0}

    def snap(line, comment, u=None, v=None, q_new=False):
        busy = {u, v}
        hl = {
            "current": [u] if u else [],
            "neighbor": [v] if v else [],
            "visited": sorted(visited - busy),
            "tree": list(tree_edges),
        }
        lesson.step(lesson.line(line), comment,
                    g=graph(NODES, edges, highlight=hl, pointers={"u": u, "v": v}),
                    q=queue(q, highlight={"neighbor": [len(q) - 1] if q_new else []}),
                    vars=variables({"u": u or "—", "v": v or "—",
                                    "порядок": ", ".join(order) if order else "—"}))

    snap("def bfs", f"Граф из {len(NODES)} вершин. Обойдём его в ширину, начиная с {START}: "
         "сначала ближние вершины, потом дальние.")
    visited.add(START)
    q.append(START)
    snap("queue = deque", f"Отмечаем {START} посещённой и кладём в очередь. "
         "Очередь хранит вершины, соседей которых мы ещё не смотрели.", q_new=True)
    while q:
        u = q.pop(0)
        order.append(u)
        snap("u = queue.popleft()", f"Достаём из начала очереди {u}. Посмотрим всех её соседей: "
             f"{', '.join(adj[u])}.", u=u)
        for v in adj[u]:
            if v in visited:
                snap("if v not in visited", f"{v} уже посещена, второй раз её в очередь не кладём.", u=u, v=v)
            else:
                visited.add(v)
                q.append(v)
                tree_edges.append(f"{u}-{v}")
                dist[v] = dist[u] + 1
                snap("queue.append(v)", f"{v} ещё не посещена: отмечаем её и ставим в конец очереди. "
                     f"Путь от {START} до {v}: {dist[v]} {'ребро' if dist[v] == 1 else 'ребра'}.", u=u, v=v, q_new=True)
    snap("while queue", "Очередь пуста: все достижимые вершины посещены. "
         f"Порядок обхода: {', '.join(order)}. Фиолетовые рёбра — кратчайшие пути от {START}.")
    return lesson


def build_all() -> list[LessonBuilder]:
    return [build()]


if __name__ == "__main__":
    for lesson in build_all():
        lesson.save()
