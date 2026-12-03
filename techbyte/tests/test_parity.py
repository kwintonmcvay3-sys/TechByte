"""Runs thousands of random builds through Jarvis's compat.py and the website's engine.js and checks they agree."""
import json, os, random, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from jarvis.catalog import Catalog
from jarvis import compat

cat = Catalog()
random.seed(7)
by = {}
for pid, p in cat.parts.items():
    by.setdefault(p["cat"], []).append(pid)
builds = []
for _ in range(3000):
    ids = [random.choice(v) for c, v in by.items() if c not in ("os",) and random.random() < 0.9]
    builds.append((ids, random.random() < 0.5, {"wifi": random.random() < 0.3}))
py = [compat.check(cat, ids, partial, needs) for ids, partial, needs in builds]
js_code = "global.window=global;require(%r);require(%r);let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const B=JSON.parse(d);console.log(JSON.stringify(B.map(b=>TB.check(b[0],b[1],b[2]))));});" % (
    os.path.join(ROOT, "parts.js"), os.path.join(ROOT, "engine.js"))
out = subprocess.run(["node", "-e", js_code], input=json.dumps(builds), capture_output=True, text=True, check=True).stdout
js = json.loads(out)
bad = sum(1 for a, b in zip(py, js) if a != b)
print("builds compared:", len(builds), "mismatches:", bad)
fails = sum(1 for r in py for c in r if c["status"] == "fail")
print("failing checks found across the random builds:", fails)
sys.exit(1 if bad else 0)
