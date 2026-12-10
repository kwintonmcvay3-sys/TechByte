"""Guards against problems that broke the site before, so they fail the tests the moment they come back.
Run from the techbyte folder:   python tests/test_guards.py

1. Old assistant names: Tekvix had two earlier names (see OLD below). Neither may appear in any file.
2. Sources: every learn article cites at least one https source, never Wikipedia. A source on a site that blocks
   automated link checks (Intel, the FTC, the FCC and others) must be confirmed by hand and listed in
   tools/links_verified.json, so the weekly link check never fails on a page that is actually fine.
3. Wiring: every file a workflow, the daily price update, or the page itself runs or loads must exist,
   so renaming a file can never silently break a workflow or the live site.
4. Schedules: the shared brain sync must run on more than a GitHub timer alone (GitHub timers can be late or
   skipped), and the link check must run whenever sources change.
"""
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)          # techbyte/
REPO = os.path.dirname(ROOT)          # repository root
fails = []


def fail(msg):
    fails.append(msg)


def tracked_files():
    try:
        out = subprocess.run(["git", "ls-files"], cwd=REPO, capture_output=True, text=True, check=True).stdout
        return [f for f in out.splitlines() if f]
    except Exception:
        found = []
        for d, dirs, files in os.walk(REPO):
            dirs[:] = [x for x in dirs if x not in (".git", "node_modules")]
            found += [os.path.relpath(os.path.join(d, f), REPO) for f in files]
        return found


# 1. Old names -------------------------------------------------------------------------------------------
OLD = re.compile("jar" + "vis|by" + "ron", re.I)   # split so this file does not match itself
TEXT = (".py", ".js", ".html", ".css", ".md", ".json", ".yml", ".yaml", ".sql", ".txt")
for f in tracked_files():
    if OLD.search(f):
        fail("old assistant name in a file name: " + f)
    if f.endswith(TEXT) and os.path.isfile(os.path.join(REPO, f)):
        for n, line in enumerate(open(os.path.join(REPO, f), encoding="utf-8", errors="ignore"), 1):
            if OLD.search(line):
                fail("old assistant name in {} line {}: {}".format(f, n, line.strip()[:100]))
                break

# 2. Sources ---------------------------------------------------------------------------------------------
kb = json.load(open(os.path.join(ROOT, "data", "knowledge.json"), encoding="utf-8"))
verified = json.load(open(os.path.join(ROOT, "tools", "links_verified.json"), encoding="utf-8"))
# Sites seen blocking GitHub's link checker with 403/404/503 even though people can open the page
sys.path.insert(0, os.path.join(ROOT, "tools"))
from check_links import CHECKER_BLOCKERS as BLOCKERS  # noqa: E402  (one shared list)
for a in kb["articles"]:
    srcs = a.get("sources", [])
    if a["id"].startswith("learn-") and not srcs:
        fail("learn article has no source: " + a["id"])
    for s in srcs:
        u = s[1] if isinstance(s, (list, tuple)) else s.get("url", "")
        if not u.startswith("https://"):
            fail("source is not https in {}: {}".format(a["id"], u))
        if "wikipedia.org" in u:
            fail("Wikipedia is not an allowed source ({}): {}".format(a["id"], u))
        if BLOCKERS.search(u) and u not in verified:
            fail("source on a site that blocks link checkers is not confirmed by hand in tools/links_verified.json "
                 "({}): {}".format(a["id"], u))
for u, note in verified.items():
    if u.startswith("http") and not re.match(r"\d{4}-\d{2}-\d{2} ", str(note)):
        fail("links_verified.json entry needs the date it was checked: " + u)

# 3. Wiring ----------------------------------------------------------------------------------------------
wf_dir = os.path.join(REPO, ".github", "workflows")
for name in sorted(os.listdir(wf_dir)):
    txt = open(os.path.join(wf_dir, name), encoding="utf-8").read()
    for path in re.findall(r"python\s+((?:tests|tools)/[\w./-]+\.py)", txt):
        if not os.path.isfile(os.path.join(ROOT, path)):
            fail("{} runs {}, which does not exist".format(name, path))
    for path in re.findall(r"git (?:add|diff[^\n]*--)\s+([^\n|&]+)", txt):
        for p in path.split():
            if p.endswith((".js", ".json")) and not os.path.isfile(os.path.join(ROOT, p)):
                fail("{} refers to {}, which does not exist".format(name, p))
up = open(os.path.join(ROOT, "tools", "update_prices.py"), encoding="utf-8").read()
for t in re.findall(r'"(test_\w+\.py)"', up):
    if not os.path.isfile(os.path.join(HERE, t)):
        fail("update_prices.py runs tests/{}, which does not exist".format(t))
runall = open(os.path.join(HERE, "run_all.py"), encoding="utf-8").read()
for t in re.findall(r'"(test_\w+\.py)"', runall):
    if not os.path.isfile(os.path.join(HERE, t)):
        fail("run_all.py runs tests/{}, which does not exist".format(t))
html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
for src in re.findall(r'(?:src|href)="([\w./-]+\.(?:js|css))(?:\?[^"]*)?"', html):
    if not os.path.isfile(os.path.join(ROOT, src)):
        fail("index.html loads {}, which does not exist".format(src))
vers = set(re.findall(r'\.(?:js|css)\?v=([\d.]+)"', html))
if len(vers) > 1:
    fail("index.html mixes cache versions {}; use one so every visitor gets matching files".format(sorted(vers)))
app = open(os.path.join(ROOT, "app.js"), encoding="utf-8").read()
m = re.search(r"from (\w+) import (\w+)", app)
if not m or not os.path.isfile(os.path.join(ROOT, m.group(1), "__init__.py")):
    fail("app.js imports a Python package that does not exist: " + (m.group(0) if m else "(none)"))
elif "class " + m.group(2) not in open(os.path.join(ROOT, m.group(1), "brain.py"), encoding="utf-8").read():
    fail("app.js uses class {} that brain.py does not define".format(m.group(2)))
sql = open(os.path.join(ROOT, "supabase", "setup.sql"), encoding="utf-8").read()
pages = re.search(r"page in \(([^)]*)\)", sql)
views = re.search(r"VIEWS=\[([^\]]*)\]", app)
if pages and views:
    allowed = set(re.findall(r"'(\w+)'", pages.group(1)))
    for v in re.findall(r'"(\w+)"', views.group(1)):
        if v not in allowed:
            fail("page '{}' is not allowed by the visits table in supabase/setup.sql, so its visits would be lost".format(v))

# Private stats and service requests: the public key may only ADD them, never read them
for obj in ("visits", "visits_daily", "events", "events_daily", "requests"):
    if re.search(r"grant\s+select\s+on\s+public\." + obj + r"\s+to\s+[^;]*\banon\b", sql, re.I):
        fail("supabase/setup.sql lets the public read {}; only the signed-in owner may".format(obj))
    if not re.search(r"revoke all on public\." + obj + r" from anon", sql, re.I):
        fail("supabase/setup.sql must revoke public access to " + obj)
if "security_invoker" not in sql:
    fail("the stats views must use security_invoker so the owner-only rules apply to them")

# 4. Schedules -------------------------------------------------------------------------------------------
brain = open(os.path.join(wf_dir, "brain.yml"), encoding="utf-8").read()
if "push:" not in brain:
    fail("brain.yml must also run on the daily price update push, not only on a GitHub timer")
links = open(os.path.join(wf_dir, "links.yml"), encoding="utf-8").read()
if "push:" not in links or "knowledge.json" not in links:
    fail("links.yml must run when data/knowledge.json changes")
if "prune_links.py" not in links:
    fail("links.yml must run tools/prune_links.py so dead sources are cleaned up safely")

if fails:
    print("\n".join("FAIL " + f for f in fails))
    print("guard failures:", len(fails))
    sys.exit(1)
print("guards checked: old names, {} sources, workflow wiring, schedules".format(sum(len(a.get('sources', [])) for a in kb["articles"])))
print("guard failures: 0")
