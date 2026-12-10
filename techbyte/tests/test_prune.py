"""Tests for tools/prune_links.py: dead sources are removed only when it is safe.
Run from the techbyte folder:   python tests/test_prune.py"""
import copy
import datetime as dt
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "tools"))
from prune_links import GRACE_DAYS, prune  # noqa: E402

DEAD, GOOD, GOOD2 = "https://dead.example.org/a", "https://good.example.org/b", "https://good.example.org/c"
D0 = dt.date(2026, 12, 1)
LATER = D0 + dt.timedelta(days=GRACE_DAYS)


def kb(*articles):
    return {"articles": [{"id": i, "sources": [["S", u] for u in us]} for i, us in articles]}


def report(broken=(), down=(), checked=()):
    return {"broken": [[404, u] for u in broken], "down": [[503, u] for u in down],
            "checked": list(checked) or list(broken) + list(down)}


def run(rep, k, strikes=None, verified=None, page="", today=D0):
    strikes = {} if strikes is None else strikes
    r = prune(rep, k, strikes, verified or {}, page, today)
    return r, k, strikes


passed, failed = 0, 0


def t(name, ok):
    global passed, failed
    ok = bool(ok)
    print(("PASS " if ok else "FAIL ") + name)
    passed, failed = passed + ok, failed + (not ok)


# 1. First failure: nothing is removed, a strike is recorded, it waits
(rem, fail, wait), k, s = run(report([DEAD]), kb(("learn-a", [DEAD, GOOD])))
t("first failure only waits", not rem and not fail and len(wait) == 1 and DEAD in s and len(k["articles"][0]["sources"]) == 2)

# 2. Still failing before the grace period ends: still waits
(rem, fail, wait), k, s = run(report([DEAD]), kb(("learn-a", [DEAD, GOOD])), {DEAD: {"first": D0.isoformat()}}, today=LATER - dt.timedelta(days=1))
t("still waiting inside the grace period", not rem and not fail and wait)

# 3. Still failing after the grace period, article has another source: removed and strike cleared
(rem, fail, wait), k, s = run(report([DEAD]), kb(("learn-a", [DEAD, GOOD]), ("learn-b", [GOOD2, DEAD])), {DEAD: {"first": D0.isoformat()}}, today=LATER)
srcs = [[x[1] for x in a["sources"]] for a in k["articles"]]
t("removed from every article after the grace period", len(rem) == 1 and srcs == [[GOOD], [GOOD2]] and DEAD not in s and not fail)

# 4. Only source of an article: never removed, needs a person
(rem, fail, wait), k, s = run(report([DEAD]), kb(("learn-a", [DEAD])), {DEAD: {"first": D0.isoformat()}}, today=LATER)
t("only source is kept and flagged", not rem and len(fail) == 1 and k["articles"][0]["sources"])

# 5. Other source is also broken: neither is removed
(rem, fail, wait), k, s = run(report([DEAD, GOOD]), kb(("learn-a", [DEAD, GOOD])), {DEAD: {"first": D0.isoformat()}, GOOD: {"first": D0.isoformat()}}, today=LATER)
t("two broken sources: both kept and flagged", not rem and len(fail) == 2 and len(k["articles"][0]["sources"]) == 2)

# 6. Site that blocks checkers: never removed
intel = "https://www.intel.com/content/www/us/en/x.html"
(rem, fail, wait), k, s = run(report([intel]), kb(("learn-a", [intel, GOOD])), {intel: {"first": D0.isoformat()}}, today=LATER)
t("bot-blocking site is never removed", not rem and len(fail) == 1)

# 7. Confirmed by hand before: never removed
(rem, fail, wait), k, s = run(report([DEAD]), kb(("learn-a", [DEAD, GOOD])), {DEAD: {"first": D0.isoformat()}}, verified={DEAD: "2026-12-01 page"}, today=LATER)
t("hand-confirmed page is never removed", not rem and len(fail) == 1)

# 8. Used on the page or as a part's price source: never removed
(rem, fail, wait), k, s = run(report([DEAD]), kb(("learn-a", [DEAD, GOOD])), {DEAD: {"first": D0.isoformat()}}, page='"url": "' + DEAD + '"', today=LATER)
t("page and price links are never removed", not rem and len(fail) == 1)

# 9. Works again: strike cleared, nothing removed
(rem, fail, wait), k, s = run(report(checked=[DEAD, GOOD]), kb(("learn-a", [DEAD, GOOD])), {DEAD: {"first": D0.isoformat()}}, today=LATER)
t("a link that works again loses its strike", not rem and not fail and DEAD not in s)

# 10. Server down for the moment: strike kept as it was, nothing removed or flagged
(rem, fail, wait), k, s = run(report(down=[DEAD]), kb(("learn-a", [DEAD, GOOD])), {DEAD: {"first": D0.isoformat()}}, today=LATER)
t("a server down for now neither removes nor clears", not rem and not fail and DEAD in s and len(k["articles"][0]["sources"]) == 2)

# 11. The real notes: every article keeps a source no matter which single link dies
import json  # noqa: E402
real = json.load(open(os.path.join(os.path.dirname(HERE), "data", "knowledge.json"), encoding="utf-8"))
urls = sorted({x[1] if isinstance(x, list) else x["url"] for a in real["articles"] for x in a.get("sources", [])})
ok = True
for u in urls:
    k = copy.deepcopy(real)
    prune(report([u]), k, {u: {"first": D0.isoformat()}}, {}, "", LATER)
    if any(a["id"].startswith("learn-") and not a.get("sources") for a in k["articles"]):
        ok = False
        print("   article left without a source when", u, "died")
t("real notes: no article is ever left without a source ({} links tried)".format(len(urls)), ok)

print("{}/{} passed".format(passed, passed + failed))
sys.exit(1 if failed else 0)
