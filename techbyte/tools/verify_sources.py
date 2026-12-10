"""Opens candidate source pages and reports which are real and on topic, so a new note only cites a page that
exists and is about that thing. Used when adding knowledge; runs on GitHub (this needs the open internet).

  python tools/verify_sources.py tools/verify_queue.json      writes tools/verify_result.json and prints a summary

verify_queue.json: [{"id": "...", "url": "...", "must": ["word", ...]}]   "must": the page title or first heading
must contain at least one of these words (case-insensitive), which catches glossaries that quietly send a missing
term to their index page."""
import json
import re
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
GENERIC = re.compile(r"(tech glossary for understanding|page not found|404|not found|error|sign in|access denied|just a moment)", re.I)


def check(item):
    url, must = item["url"], [m.lower() for m in item.get("must", [])]
    for attempt in range(2):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,*/*", "Accept-Language": "en-US,en;q=0.9"})
            with urllib.request.urlopen(req, timeout=25) as r:
                html = r.read(400000).decode("utf-8", "replace")
                final, code = r.geturl(), r.status
            title = re.sub(r"\s+", " ", (re.search(r"<title[^>]*>(.*?)</title>", html, re.S | re.I) or [None, ""])[1]).strip()
            h1 = re.sub(r"<[^>]+>|\s+", " ", (re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S | re.I) or [None, ""])[1]).strip()
            head = (title + " | " + h1).lower()
            on_topic = (not must) or any(m in head for m in must)
            ok = code == 200 and on_topic and not GENERIC.search(title or "x")
            return dict(item, ok=ok, code=code, final=final, title=title[:140], h1=h1[:140])
        except Exception as e:  # noqa: BLE001
            err = getattr(e, "code", None) or type(e).__name__
            if attempt == 0:
                time.sleep(3)
                continue
            return dict(item, ok=False, code=err, final="", title="", h1="")


if __name__ == "__main__":
    q = json.load(open(sys.argv[1]))
    with ThreadPoolExecutor(12) as ex:
        res = list(ex.map(check, q))
    json.dump(res, open(sys.argv[1].replace("queue", "result"), "w"), indent=1)
    for r in res:
        print(("OK   " if r["ok"] else "FAIL ") + "{} {} {} | {}".format(r["id"], r["code"], r["url"], r["title"] or r["h1"]))
    print("verified {} of {}".format(sum(r["ok"] for r in res), len(res)))
