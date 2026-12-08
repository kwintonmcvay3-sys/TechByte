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
# Power supply rule and the "Fix it" button must also match, for every processor x graphics card x power supply
import itertools
of = lambda c: [pid for pid, p in cat.parts.items() if p["cat"] == c]
combos = [[x for x in (c, g, s) if x] for c, g, s in itertools.product(of("cpu") + [None], of("gpu"), of("psu"))]
py2 = []
for ids in combos:
    b = compat.by_cat(cat, ids)
    w = [r for r in compat.check(cat, ids, partial=True) if r["key"] == "watts"]
    fix = compat.suggest_fix(cat, ids, w[0], "psu") if w and w[0]["status"] == "fail" else None
    py2.append([list(compat.psu_required(b)), fix])
js2_code = "global.window=global;require(%r);require(%r);let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const B=JSON.parse(d);console.log(JSON.stringify(B.map(ids=>{const by=TB.byCat(ids);const w=TB.check(ids,true).filter(r=>r.key==='watts');return [TB.psuRequired(by), w.length&&w[0].status==='fail'?(TB.suggestFix(ids,w[0],'psu')||null):null];})));});" % (
    os.path.join(ROOT, "parts.js"), os.path.join(ROOT, "engine.js"))
js2 = json.loads(subprocess.run(["node", "-e", js2_code], input=json.dumps(combos), capture_output=True, text=True, check=True).stdout)
bad2 = [(c, a, b) for c, a, b in zip(combos, py2, js2) if a != b]
print("power supply rule and fixes compared:", len(combos), "mismatches:", len(bad2))
for x in bad2[:5]:
    print("  ", x)
bad += len(bad2)
fails = sum(1 for r in py for c in r if c["status"] == "fail")
print("failing checks found across the random builds:", fails)
sys.exit(1 if bad else 0)
