"""Static backend dependency checks. Reading source must not initialize config or create a store."""
import ast
from graphlib import TopologicalSorter
from importlib.util import resolve_name
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = "move_estimate"
FOUNDATION = {"contracts", "validation", "errors"}
ALLOWED = {
    "dto": FOUNDATION | {"dto"},
    "services": FOUNDATION | {"services"},
    "repositories": FOUNDATION | {"repositories"},
    "providers": FOUNDATION | {"providers", "dto"},
    "http": FOUNDATION | {"application", "config"},
    "storage": FOUNDATION | {"config"},
    **{name: FOUNDATION for name in FOUNDATION},
}
# An application use case composes the layers above. Drivers remain at the edges.
DRIVERS = {
    "sqlite3": {"repositories", "storage"},
    "subprocess": {"providers"},
    "urllib.request": {"providers"},
    "http.client": {"providers"},
    "http.server": {"http"},
    "requests": {"providers"},
    "httpx": {"providers"},
}
PURE = {"dto", "services"}
IMPURE = {"configparser", "io", "os", "pathlib", "socket", "tempfile", "time", "secrets"}


def dependencies(module, tree, modules):
    package = module.rpartition(".")[0]
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            yield from (alias.name for alias in node.names)
        elif isinstance(node, ast.ImportFrom):
            base = resolve_name("." * node.level + (node.module or ""), package)
            for alias in node.names:
                child = base + "." + alias.name
                yield child if child in modules else base


def check(module, tree, targets):
    owner = module.split(".")[1]
    for target in targets:
        if target.startswith(PACKAGE + "."):
            layer = target.split(".")[1]
            if owner in ALLOWED and layer not in ALLOWED[owner]:
                yield f"{module} -> {target}"
            if layer in {"application", "http"} and owner != "http":
                yield f"{module} -> command entry {target}"
        driver = next((key for key in DRIVERS if target == key or target.startswith(key + ".")), None)
        if driver and owner not in DRIVERS[driver]:
            yield f"{module} -> driver {target}"
        if owner in PURE and target.split(".")[0] in IMPURE:
            yield f"{module} -> stateful dependency {target}"
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        method = node.func
        if owner in PURE and isinstance(method, ast.Name) and method.id in {"open", "input", "__import__"}:
            yield f"{module}:{node.lineno} -> {method.id}"
        if isinstance(method, ast.Attribute) and method.attr in {"execute", "executemany", "executescript"}:
            if owner not in {"repositories", "storage"} and not (owner == "application"
                    and isinstance(method.value, ast.Name) and method.value.id == "endpoint"):
                yield f"{module}:{node.lineno} -> SQL outside storage"


def verify():
    paths = {'.'.join(p.relative_to(ROOT).with_suffix("").parts): p
             for p in (ROOT / PACKAGE).rglob("*.py")}
    graph = {}
    violations = []
    for module, path in paths.items():
        tree = ast.parse(path.read_text(encoding="utf8"), filename=str(path))
        targets = set(dependencies(module, tree, paths))
        graph[module] = targets.intersection(paths)
        violations.extend(check(module, tree, targets))
    assert not violations, "\n".join(violations)
    tuple(TopologicalSorter(graph).static_order())

    # Both "from .. import x" and "from ..repositories import x as y"
    # need to resolve to the actual module, including imports inside a function.
    cases = {
        "services.incorrect": "def get():\n    from ..repositories import requests as repo",
        "dto.incorrect": "from .. import staff",
        "repositories.incorrect": "import move_estimate.services.review",
        "http": "from sqlite3 import Error",
        "staff": "conn.execute('select 1')",
        "providers.incorrect": "from ..services import review",
    }
    for path, snippet in cases.items():
        module = PACKAGE + "." + path
        tree = ast.parse(snippet)
        assert list(check(module, tree, dependencies(module, tree, paths))), snippet
    print(f"PASS {len(paths)} backend modules, {sum(map(len, graph.values()))} internal edges, "
          f"acyclic, {len(cases)} negative checks")


if __name__ == "__main__":
    verify()
