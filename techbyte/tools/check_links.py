"""Check every link the site shows: page links, part price sources and live price links, store links,
and every source cited in Tekvix's notes. Run on GitHub (Actions > Check links) or locally.

Big retailers (Amazon, Best Buy, Newegg, Walmart, Micro Center) often block automated checks with 403 or 503
even when the page is fine for people, so those are reported separately as "blocked by bot protection",
not as broken. A server that is down for the moment (a 5xx error or a timeout, even after three tries over
about a minute and a half) is reported as a warning, not a failure, because it comes back on its own; a missing
page (404 and other 4xx), a dead domain, or anything else that does not answer 200-399 is a failure."""
import concurrent.futures as cf
import json
import os
import re
import sys
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 TechByteLinkCheck/1.0"
# Stores and price sites that answer automated requests with a bot block even though people can open them
BOT_WALLS = re.compile(r"(amazon\.com|bestbuy\.com|newegg\.com|walmart\.com|microcenter\.com|google\.com/search|bhphotovideo\.com|officedepot\.com|staples\.com|target\.com|pcpartpicker\.com|listofdisks\.com|pangoly\.com|dealmoon\.com|itechguides\.com|dell\.com)")
# Information sites seen answering GitHub's checker with 403/404/503 even though people can open the page.
# A source on one of these must be confirmed by hand (tools/links_verified.json), and is never removed automatically.
CHECKER_BLOCKERS = re.compile(r"(intel\.com|consumer\.ftc\.gov|fcc\.gov|cloudflare\.com/learning|bls\.gov|esfi\.org|crucial\.com/articles/about-ssd|gigabyte\.com|kingston\.com/en/support|msi\.com/faq|adobe\.com/acrobat|support\.hp\.com)", re.I)
BLOCK_CODES = (403, 503, 429, 400, 999, "RemoteDisconnected", "TimeoutError", "URLError")  # never 404: a missing store page is a real break
VERIFIED = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "links_verified.json"), encoding="utf-8"))
SKIP = re.compile(r"(fonts\.g|cdn\.jsdelivr|api\.stackexchange|learn\.microsoft\.com/api|en\.wikipedia\.org/w/api|rest_v1|upload\.wikimedia\.org/wikipedia/commons/thumb/\$|\$\{|maps\.google|google\.com/maps)")


def urls():
    found = {}
    def add(u, where):
        u = u.rstrip(".,);'\"")
        if u.startswith("http") and not SKIP.search(u):
            found.setdefault(u, where)
    for name in ("index.html", "app.js", "game.js", "README.md"):
        for u in re.findall(r"https?://[^\s\"'<>`)]+", open(os.path.join(ROOT, name), encoding="utf-8").read()):
            add(u, name)
    # store search links are built in app.js from a template; check each with a real part name
    for u in re.findall(r"https?://[^\s\"'<>`)]*\$\{q\}", open(os.path.join(ROOT, "app.js"), encoding="utf-8").read()):
        found.setdefault(u.replace("${q}", "RTX+5070"), "app.js store search")
    parts = json.load(open(os.path.join(ROOT, "data", "parts.json"), encoding="utf-8"))
    for pid, p in parts["parts"].items():
        for k in ("url", "live"):
            if p.get(k):
                add(p[k], "parts.json " + pid + " " + k)
    kb = json.load(open(os.path.join(ROOT, "data", "knowledge.json"), encoding="utf-8"))
    for a in kb["articles"]:
        for name, u in a.get("sources", []):
            add(u, "knowledge.json " + a["id"])
    def walk(x, where):
        if isinstance(x, str):
            if x.startswith("http"):
                add(x, where)
            else:
                for u in re.findall(r"https?://[^\s\"'<>)]+", x):
                    add(u, where)
        elif isinstance(x, dict):
            for v in x.values():
                walk(v, where)
        elif isinstance(x, list):
            for v in x:
                walk(v, where)
    walk(kb.get("market", {}), "knowledge.json market")
    return found


TEMPORARY = ("TimeoutError", "RemoteDisconnected", "timeout", "ConnectionResetError")


def is_temporary(st):
    return (isinstance(st, int) and st >= 500) or st in TEMPORARY


def check(u):
    import time
    st = _check(u)
    for wait in (6, 30, 60):  # servers have bad moments: try again before deciding
        if not (is_temporary(st) or st == "URLError"):
            break
        time.sleep(wait)
        st = _check(u)
    return st


def _check(u):
    for method in ("HEAD", "GET"):
        try:
            req = urllib.request.Request(u, method=method, headers={"User-Agent": UA, "Accept": "text/html,application/pdf,*/*"})
            with urllib.request.urlopen(req, timeout=25) as r:
                return r.status
        except urllib.error.HTTPError as e:
            if method == "GET" or e.code not in (403, 405, 400, 404, 429, 501):
                return e.code
        except Exception as e:
            if method == "GET":
                return type(e).__name__
    return "?"


def main():
    report_path = sys.argv[sys.argv.index("--report") + 1] if "--report" in sys.argv else None
    found = urls()
    bad, walled, down = [], [], []
    with cf.ThreadPoolExecutor(12) as ex:
        for u, st in zip(found, ex.map(check, list(found))):
            ok = isinstance(st, int) and 200 <= st < 400
            if not ok:
                blocked = (BOT_WALLS.search(u) and st in BLOCK_CODES) or (u in VERIFIED and st in (403, 404, 503, 429))
                if blocked:
                    walled.append((st, u, found[u]))
                elif is_temporary(st):
                    down.append((st, u, found[u]))
                else:
                    bad.append((st, u, found[u]))
    print("links checked:", len(found))
    for st, u, w in walled:
        print("BOT WALL", st, u, "(" + w + ")")
    for st, u, w in down:
        print("DOWN FOR NOW", st, u, "(" + w + ")")
        print("::warning title=Site down for now::{} answered {} three times; check it again later ({})".format(u, st, w))
    for st, u, w in bad:
        print("BROKEN", st, u, "(" + w + ")")
    print("broken:", len(bad), " down for now:", len(down), " blocked by bot protection:", len(walled))
    if report_path:  # read by tools/prune_links.py, which removes sources that stay dead
        json.dump({"checked": list(found), "broken": [[st, u] for st, u, w in bad],
                   "down": [[st, u] for st, u, w in down], "walled": [[st, u] for st, u, w in walled]},
                  open(report_path, "w", encoding="utf-8"), indent=1)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
