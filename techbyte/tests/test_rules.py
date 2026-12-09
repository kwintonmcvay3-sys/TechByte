"""Rule tests: instead of a few hand-picked examples, these check a rule against EVERY combination in the parts list.
Run from the techbyte folder:   python tests/test_rules.py

Covers the mistakes found in review (Dec 8, 2026) at the level of the rule, so any new part or edit is checked too:
  - power supply sizing: one rule, never below the graphics card maker's official minimum, rounded up, no "tight but ok"
  - M.2 slots: never more M.2 drives than the board has
  - planner: every build it makes passes every check
"""
import itertools, os, random, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from tekvix import Tekvix, compat, planner  # noqa: E402
from tekvix.catalog import Catalog  # noqa: E402

cat = Catalog()
fails = []


def check(cond, msg):
    if not cond:
        fails.append(msg)


of = lambda c: [pid for pid, p in cat.parts.items() if p["cat"] == c]
CPUS, GPUS, PSUS, BOARDS = of("cpu"), of("gpu"), of("psu"), of("board")

# 1. Data: every real graphics card has its maker's minimum power supply and a source for it
for g in GPUS:
    p = cat.get(g)
    if not p.get("builtin"):
        check(p.get("psu_rec", 0) >= 300 and p.get("psu_rec_src"), "{} has no maker PSU minimum".format(g))
        check(p["psu_rec"] % 50 == 0, "{} PSU minimum is not a 50 W step".format(g))

# 2. The power rule itself, for every processor x graphics card (and no processor)
for c, g in itertools.product(CPUS + [None], GPUS):
    by = compat.by_cat(cat, [x for x in (c, g) if x])
    req, draw, maker = compat.psu_required(by)
    check(req % 50 == 0, "{}+{}: requirement {} is not a 50 W step".format(c, g, req))
    check(req >= maker, "{}+{}: requirement {} below maker minimum {}".format(c, g, req, maker))
    check(req >= draw * compat.HEADROOM, "{}+{}: requirement {} below draw x 1.3 ({})".format(c, g, req, draw * compat.HEADROOM))
    check(req - max(maker, draw * compat.HEADROOM) < 50, "{}+{}: requirement {} rounded by more than one step".format(c, g, req))
    # every power supply: below the requirement must FAIL (no 'tight but fine'), at or above must pass
    for s in PSUS:
        res = [r for r in compat.check(cat, [x for x in (c, g, s) if x], partial=True) if r["key"] == "watts"]
        if not res:
            continue
        want = "ok" if cat.get(s)["watts"] >= req else "fail"
        check(res[0]["status"] == want, "{}+{}+{}: watts check is {} but should be {}".format(c, g, s, res[0]["status"], want))
        nums = [int(n) for n in re.findall(r"at least (\d+) watts", res[0]["text"])]
        check(nums and nums[0] == req, "{}+{}+{}: text states {} but rule says {}".format(c, g, s, nums, req))
        # the fix button must never offer a supply that is still too small
        if want == "fail":
            alt = compat.suggest_fix(cat, [x for x in (c, g, s) if x], res[0], "psu")
            check(alt is None or cat.get(alt)["watts"] >= req, "{}+{}+{}: fix offers {} below {} W".format(c, g, s, alt, req))

# 3. M.2 slots: for every board and 1 to 4 NVMe drives, the check and Tekvix's answer agree with the board's spec
J = Tekvix()
for b, n in itertools.product(BOARDS, range(1, 5)):
    board = cat.get(b)
    J.reset()
    words = {1: "one", 2: "two", 3: "three", 4: "four"}[n]
    alias = re.sub(r"\(.*?\)", "", board["name"]).strip()
    r = J.respond("can i use {} nvme drives on the {}".format(words, alias))
    if n == 1:
        continue  # one drive is not a capacity question
    want = "Yes" if n <= board["m2"] else "No"
    check(r["reply"].startswith(want), "{} with {} NVMe drives: said {!r}, board has {} slots".format(b, n, r["reply"][:60], board["m2"]))
for b in BOARDS:
    for drives in (["ssd_nv3_1tb"], ["ssd_nv3_1tb", "raid_ssd1"]):
        need = sum(cat.get(d).get("drives", 1) for d in drives if cat.get(d)["iface"] == "M.2")
        res = [r for r in compat.check(cat, [b] + drives, partial=True) if r["key"] == "drives"]
        if res:
            want = "fail" if need > cat.get(b)["m2"] else res[0]["status"]
            check(res[0]["status"] == want, "{} + {}: {} M.2 drives on {} slots passed".format(b, drives, need, cat.get(b)["m2"]))

# 4. The planner: every build for every use and many budgets passes every check, and its PSU meets the rule
random.seed(3)
uses = ["gaming", "streaming", "creator", "coding", "ai", "business", "home", "school", "office", "everyday"]
made = 0
for use in uses:
    for budget in list(range(500, 4001, 250)) + [random.randint(450, 5000) for _ in range(6)]:
        needs = planner.Needs()
        needs["use"], needs["budget"] = use, budget
        ids, total, score = planner.plan(cat, needs, budget)
        if not ids:
            continue
        made += 1
        bad = compat.problems(compat.check(cat, ids, needs=needs))
        check(not bad, "planner {} ${}: {}".format(use, budget, [x["text"][:80] for x in bad]))
        by = compat.by_cat(cat, ids)
        check(by["psu"]["watts"] >= compat.psu_required(by)[0], "planner {} ${}: PSU too small".format(use, budget))

print("power rule: {} processor x graphics combinations, {} power supplies each".format(len(CPUS) + 1, len(PSUS)))
print("planner builds checked:", made)
for f in fails[:40]:
    print("FAIL", f)
print("rule failures:", len(fails))
sys.exit(1 if fails else 0)
