"""Remove dead sources from Tekvix's notes, safely. Runs on GitHub after the link check (Actions > Check links).

    python tools/check_links.py --report /tmp/links.json
    python tools/prune_links.py /tmp/links.json

A broken source (a missing page or a dead site, not a server that is only down for the moment) is removed
from data/knowledge.json only when ALL of these are true:
  1. It failed on two checks at least GRACE_DAYS apart, so one bad moment never deletes anything.
  2. It is not on a site that blocks automated checkers, and it was never confirmed by hand
     (tools/links_verified.json). Those can look dead to a robot while people can open them fine.
  3. Every article that cites it still has another source that is not broken.
  4. It is used only as a source in Tekvix's notes, not as a link on the page or a part's price source.

Anything broken that cannot be removed safely after the grace period fails the check, so a person looks at it.
Failures that first showed up less than GRACE_DAYS ago are warnings while they wait for the second check.
Strikes are kept in tools/link_strikes.json; every removal is recorded in tools/link_removed.json.
"""
import datetime
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from check_links import BOT_WALLS, CHECKER_BLOCKERS  # noqa: E402

GRACE_DAYS = 3
KB = os.path.join(ROOT, "data", "knowledge.json")
STRIKES = os.path.join(HERE, "link_strikes.json")
REMOVED = os.path.join(HERE, "link_removed.json")
VERIFIED = os.path.join(HERE, "links_verified.json")
PAGE_FILES = ["data/parts.json", "index.html", "app.js", "game.js", "README.md"]


def src_url(s):
    return s[1] if isinstance(s, (list, tuple)) else s.get("url", "")


def prune(report, kb, strikes, verified, page_text, today):
    """Pure decision logic (tested in tests/test_prune.py). Changes kb and strikes in place.
    Returns (removed, failing, waiting): lists of (url, reason)."""
    broken = {u: st for st, u in report["broken"]}
    down = {u for st, u in report.get("down", [])}
    checked = set(report["checked"])
    removed, failing, waiting = [], [], []
    # A link that works again (or no longer appears anywhere) loses its strike.
    for u in list(strikes):
        if u not in broken and u not in down:
            del strikes[u]
    for u, st in sorted(broken.items()):
        s = strikes.setdefault(u, {"first": today.isoformat()})
        s["last"], s["status"] = today.isoformat(), st
        age = (today - datetime.date.fromisoformat(s["first"])).days
        if age < GRACE_DAYS:
            waiting.append((u, "failed first on {}; removed only if it still fails {} days later".format(s["first"], GRACE_DAYS)))
            continue
        if CHECKER_BLOCKERS.search(u) or BOT_WALLS.search(u) or u in verified:
            failing.append((u, "on a site that blocks checkers or confirmed by hand before; a person must check it"))
            continue
        if u in page_text:
            failing.append((u, "used on the page or as a part's price source, not only as a note source; fix by hand"))
            continue
        citing = [a for a in kb["articles"] if any(src_url(x) == u for x in a.get("sources", []))]
        if not citing:
            failing.append((u, "not a note source; fix by hand"))
            continue
        alone = [a["id"] for a in citing
                 if not [x for x in a["sources"] if src_url(x) != u and src_url(x) not in broken]]
        if alone:
            failing.append((u, "the only working source of " + ", ".join(alone) + "; find a new source by hand"))
            continue
        for a in citing:
            a["sources"] = [x for x in a["sources"] if src_url(x) != u]
        removed.append((u, "dead since {} ({}); removed from {}".format(s["first"], st, ", ".join(a["id"] for a in citing))))
        del strikes[u]
    return removed, failing, waiting


def load(path, default):
    return json.load(open(path, encoding="utf-8")) if os.path.exists(path) else default


def save(path, data, like=None):
    text = json.dumps(data, indent=1, ensure_ascii=False)
    keep_newline = True if like is None else like.endswith("\n")
    open(path, "w", encoding="utf-8").write(text + ("\n" if keep_newline else ""))


def main():
    report = json.load(open(sys.argv[1], encoding="utf-8"))
    kb_raw = open(KB, encoding="utf-8").read()
    kb = json.loads(kb_raw)
    strikes = load(STRIKES, {})
    verified = load(VERIFIED, {})
    page_text = "\n".join(open(os.path.join(ROOT, f), encoding="utf-8").read() for f in PAGE_FILES)
    today = datetime.date.fromisoformat(os.environ.get("LINKS_TODAY") or datetime.date.today().isoformat())
    removed, failing, waiting = prune(report, kb, strikes, verified, page_text, today)
    if removed:
        save(KB, kb, like=kb_raw)
        log = load(REMOVED, [])
        log += [{"url": u, "removed": today.isoformat(), "why": why} for u, why in removed]
        save(REMOVED, log)
    save(STRIKES, strikes)
    for u, why in removed:
        print("REMOVED", u, "-", why)
    for u, why in waiting:
        print("WAITING", u, "-", why)
        print("::warning title=Broken link, waiting for a second check::{} - {}".format(u, why))
    for u, why in failing:
        print("NEEDS A PERSON", u, "-", why)
        print("::error title=Broken link::{} - {}".format(u, why))
    print("removed: {}  waiting: {}  needs a person: {}".format(len(removed), len(waiting), len(failing)))
    return 1 if failing else 0


if __name__ == "__main__":
    sys.exit(main())
