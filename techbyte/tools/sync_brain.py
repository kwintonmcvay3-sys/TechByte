"""Pull the shared brain (wordings confirmed by customers) into data/learned_shared.json.

Runs every night on GitHub (Actions > Sync shared brain). Each wording must pass Jarvis's own filter
(about computers, normal length, nothing personal) before it is saved. The workflow then rebuilds the site
and runs every test, and only commits if they all pass, so a bad wording can never break Jarvis."""
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from jarvis.brain import LABELS, shareable  # noqa: E402
from jarvis.catalog import Catalog  # noqa: E402


def config():
    txt = open(os.path.join(ROOT, "brain-config.js"), encoding="utf-8").read()
    url = re.search(r'url:\s*"([^"]*)"', txt).group(1)
    key = re.search(r'key:\s*"([^"]*)"', txt).group(1)
    return os.environ.get("SUPABASE_URL", url), os.environ.get("SUPABASE_ANON_KEY", key)


def main():
    url, key = config()
    if not url or not key:
        print("Shared brain is not connected (brain-config.js is empty). Nothing to sync.")
        return 0
    req = urllib.request.Request(url.rstrip("/") + "/rest/v1/shared_wordings?select=text,intent,confirmations",
                                 headers=dict({"apikey": key, "User-Agent": "TechByteBrainSync/1.0"}, **({"Authorization": "Bearer " + key} if key.startswith("eyJ") else {})))
    rows = json.load(urllib.request.urlopen(req, timeout=30))
    cat = Catalog()
    keep = sorted({(r["text"].strip(), r["intent"]) for r in rows if r["intent"] in LABELS and shareable(r["text"], cat)})
    path = os.path.join(ROOT, "data", "learned_shared.json")
    old = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else []
    json.dump([list(k) for k in keep], open(path, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    open(path, "a").write("\n")
    print("shared wordings: {} from the database, {} kept after filtering (was {})".format(len(rows), len(keep), len(old)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
