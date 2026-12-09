"""Every part photo has a clean cut-out, the site's parts.js points at it, the file exists, and no two parts share a photo.
Run from the techbyte folder:   python tests/test_photos.py"""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
parts = json.load(open(os.path.join(ROOT, "data", "parts.json"), encoding="utf-8"))["parts"]
cuts = json.load(open(os.path.join(ROOT, "data", "cutouts.json"), encoding="utf-8"))
site = open(os.path.join(ROOT, "parts.js"), encoding="utf-8").read()
problems, seen = [], {}
for pid, p in parts.items():
    ph = p.get("photo")
    if not ph:
        continue
    f = ph["file"]
    if f in seen:
        problems.append("{} and {} share the same photo".format(seen[f], pid))
    seen[f] = pid
    c = cuts.get(f)
    if not c:
        problems.append("{} has no cut-out (run Actions > Make part cutouts)".format(pid))
        continue
    if not os.path.exists(os.path.join(ROOT, c["src"])):
        problems.append("{} cut-out file is missing: {}".format(pid, c["src"]))
    if c["src"] not in site:
        problems.append("{} cut-out is not in parts.js (run tools/build_web.py)".format(pid))
for p in problems:
    print("FAIL", p)
print("photos checked:", len(seen), "problems:", len(problems))
sys.exit(1 if problems else 0)
