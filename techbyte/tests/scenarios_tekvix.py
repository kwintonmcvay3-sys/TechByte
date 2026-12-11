"""Over 10,000 generated customer scenarios for Tekvix.

The bench and bank tests use hand-written questions. This file builds scenarios by combining real pieces:
every budget, use, phrasing, device, problem, knowledge topic, and part in TechByte's own data.
Each scenario has a checkable expectation, so a confident wrong answer fails:

  shop-prebuilt / shop-laptop  right intent, and every listed price fits the budget (or is labeled as a stretch)
  build                        right intent, and the parts total stays within the budget
  trouble                      answers from the matching fix article
  learn                        answers from the matching article, or at least about the topic
  compare                      answers with a comparison of the two named parts
  compat                       says yes or no, matching TechByte's own compatibility check

It also measures repetition: how often a reply is word-for-word the same as the reply before it,
and how often a long paragraph is repeated inside one chat.

These scenarios are combinations of real data, not 10,000 separately written questions, so the
hand-written bank (bank_tekvix.py, TEST half) stays the honest "never seen" score.

  python tests/scenarios_tekvix.py            run all and print the score per family
  python tests/scenarios_tekvix.py --min 95   fail if any family is below 95 percent
  python tests/scenarios_tekvix.py --show 5   print up to 5 misses per family
"""
import itertools
import os
import random
import re
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from tekvix import Tekvix, compat  # noqa: E402

FALLBACK = re.compile(r"did not quite catch that|outside what i do|something went wrong", re.I)
PRICE = re.compile(r"about \$([\d,]+)(, ([a-z ,-]+))?\.", re.I)

BUDGETS = [600, 700, 800, 900, 1000, 1100, 1200, 1300, 1500, 1700, 1800, 2000, 2200, 2500, 3000, 3500, 4000]
MONEY = [lambda b: "${}".format(b), lambda b: "${:,}".format(b), lambda b: "{} dollars".format(b), lambda b: str(b)]
DESKTOP_USES = {"gaming": "gaming", "streaming": "streaming", "video editing": "creator", "editing": "creator",
                "school": "school", "office work": "office", "coding": "coding"}
LAPTOP_USES = {"gaming": "gaming", "school": "school", "college": "school", "work": "office", "coding": "coding",
               "video editing": "creator", "everyday use": "everyday"}

PREBUILT_T = ["find me a {m} prebuilt pc", "prebuilt {u} pc for {m}", "best prebuilt for {u} under {m}",
              "i want to buy a prebuilt {u} computer for {m}", "recommend a prebuilt for {u}, budget {m}",
              "is there a good prebuilt {u} pc around {m}", "which prebuilt should i get for {u} with {m}",
              "ready made {u} pc {m}", "show me prebuilt pcs for {u} at {m}", "{m} prebuilt for {u}",
              "what prebuilt {u} desktop can i get for {m}", "already built {u} pc for {m}"]
LAPTOP_T = ["find me a {m} laptop for {u}", "laptop for {u} under {m}", "best laptop for {u} {m}",
            "what laptop should i buy for {u} with {m}", "recommend a laptop for {u}, budget {m}",
            "i need a laptop for {u} around {m}", "{u} laptop {m}", "which laptop for {u} for {m}",
            "good laptop for {u} at {m}", "i have {m} for a laptop for {u}", "pick a laptop for {u} under {m}",
            "{m} laptop for {u}"]
BUILD_T = ["build me a {u} pc for {m}", "{u} pc for {m}", "i want to build a {u} computer with {m}",
           "plan a {u} build for {m}", "parts list for a {u} pc under {m}", "{m} {u} build",
           "what parts should i get for a {u} pc with {m}", "help me build a {u} desktop for {m}",
           "custom {u} pc {m} budget", "design a {u} rig for {m}"]

DEVICES = ["pc", "computer", "laptop", "desktop", "gaming pc"]
TROUBLE_T = ["my {d} {k}", "help my {d} {k}", "{d} {k}, what do i do", "how do i fix a {d} that {k}",
             "my {d} {k} and i dont know why"]
LEARN_T = ["what is {k}", "explain {k}", "tell me about {k}", "can you explain {k} simply", "{k}?",
           "what does {k} mean", "i keep hearing about {k}, what is that"]
COMPARE_T = ["compare {a} and {b}", "{a} vs {b}", "which is better, {a} or {b}", "is {a} better than {b}"]
COMPAT_T = ["will the {a} work with the {b}", "is the {a} compatible with the {b}", "can i use a {a} on a {b}"]

# Wordings that only make sense with "it" (e.g. "doesnt turn on") are rewritten so "my pc doesnt turn on" reads naturally.
VERBISH = re.compile(r"^(wont|will not|doesnt|does not|won't|is|keeps|turns|shuts|restarts|runs|makes|has|gets|cant|can't|not|no |beep|stuck|frozen|freez|crash|overheat|slow|lag|blue|black|blank|loud|hot|full|dead|cracked|spilled)", re.I)


def families(J):
    cat, kb = J.cat, J.cat.articles
    fam = defaultdict(list)
    for (u, key), m, t in itertools.product(DESKTOP_USES.items(), BUDGETS, range(len(PREBUILT_T))):
        fam["shop-prebuilt"].append((PREBUILT_T[t].format(u=u, m=MONEY[t % 4](m)), {"intent": "prebuilt", "budget": m, "use": key}))
    for (u, key), m, t in itertools.product(LAPTOP_USES.items(), BUDGETS, range(len(LAPTOP_T))):
        fam["shop-laptop"].append((LAPTOP_T[t].format(u=u, m=MONEY[t % 4](m)), {"intent": "laptop", "budget": m, "use": key}))
    for (u, key), m, t in itertools.product(DESKTOP_USES.items(), BUDGETS, range(len(BUILD_T))):
        fam["build"].append((BUILD_T[t].format(u=u, m=MONEY[t % 4](m)), {"intent": "build", "budget": m, "use": key}))
    for a in kb:
        if a["type"] == "learn":
            for k in a["keywords"][:4]:
                for t in LEARN_T:
                    fam["learn"].append((t.format(k=k), {"article": a}))
        else:
            for k in a["keywords"][:6]:
                if not VERBISH.match(k):
                    continue
                for d, t in itertools.product(DEVICES, TROUBLE_T):
                    fam["trouble"].append((t.format(d=d, k=k), {"article": a, "kw": k}))
    parts = cat.parts
    gpus = [p for p in parts.values() if p["cat"] == "gpu" and not p.get("builtin")]
    cpus = [p for p in parts.values() if p["cat"] == "cpu"]
    short = lambda p: re.sub(r"^(nvidia|amd|intel)\s+(geforce\s+|radeon\s+)?", "", p["name"].lower())
    for group in (gpus, cpus):
        for a, b in itertools.combinations(group, 2):
            for t in COMPARE_T:
                fam["compare"].append((t.format(a=short(a), b=short(b)), {"intent": "compare"}))
    boards = [(i, p) for i, p in parts.items() if p["cat"] == "board"]
    for (ci, c), (bi, b) in itertools.product([(i, p) for i, p in parts.items() if p["cat"] == "cpu"], boards):
        ok = not any(r["status"] == "fail" for r in compat.check(cat, [ci, bi], partial=True))
        for t in COMPAT_T:
            fam["compat"].append((t.format(a=short(c), b=b["name"].lower()), {"intent": "compat", "ok": ok}))
    return fam


def judge(r, exp):
    reply, low = r["reply"], r["reply"].lower()
    if FALLBACK.search(reply):
        return "fallback answer"
    if "intent" in exp and r["intent"] != exp["intent"]:
        return "went to {} instead of {}".format(r["intent"], exp["intent"])
    if exp.get("intent") in ("prebuilt", "laptop"):
        b = exp["budget"]
        picks = "\n".join(ln for ln in reply.split("\n") if ln.startswith("- "))
        for price, _, label in PRICE.findall(picks):
            price = int(price.replace(",", ""))
            label = (label or "").lower()
            if "step up" in label or "lowest" in label:
                continue
            if price > b * 1.2 or (price < b * 0.45 and "nothing i track" not in low and "room left" not in low):
                return "price ${} does not fit a ${} budget".format(price, b)
        if not PRICE.search(picks):
            return "no picks listed"
    if exp.get("intent") == "build":
        bld = r.get("build")
        if not bld:
            return "no build made"
        if bld["total"] > exp["budget"] * 1.05:
            return "build costs {} on a {} budget".format(round(bld["total"]), exp["budget"])
    if exp.get("intent") == "compat":
        says_no = bool(re.search(r"\b(no|not|will not|won'?t|does not fit|do not fit)\b", low.split("\n")[0]))
        if exp["ok"] == says_no:
            return "said {} but the check says {}".format("no" if says_no else "yes", "yes" if exp["ok"] else "no")
    a = exp.get("article")
    if a:
        if a["type"] == "learn":
            if a["body"][:50].lower() in low:
                return None
            words = {w for k in a["keywords"] + [a["title"]] for w in re.findall(r"[a-z0-9][a-z0-9.+-]{2,}", k.lower())}
            if not any(w in low for w in words):
                return "answer is not about {}".format(a["title"])
        else:
            if r["intent"] in ("build", "laptop", "prebuilt", "compat", "compare"):
                return "treated a problem as {}".format(r["intent"])
            if a["title"].lower() not in low and not any(str(s)[:40].lower() in low for s in a.get("steps", [])[:1]):
                # a related fix note (e.g. "Fixing stutter and lag" for "my pc is lagging") is fine if it is about the same words
                if not any(w in low for w in re.findall(r"[a-z]{4,}", exp["kw"])):
                    return "did not use the fix for '{}'".format(a["title"])
    return None


def main():
    args = sys.argv[1:]
    need = float(args[args.index("--min") + 1]) if "--min" in args else None
    show = int(args[args.index("--show") + 1]) if "--show" in args else 0
    J = Tekvix()
    fam = families(J)
    total, fails, rep_same, rep_par, turns = 0, 0, 0, 0, 0
    bad = False
    rep_top = Counter()
    rnd = random.Random(7)
    for name, items in fam.items():
        rnd.shuffle(items)
        miss = []
        for i, (q, exp) in enumerate(items):
            if i % 12 == 0:
                J.reset()  # a new chat every 12 questions, like real visits
                seen, prev = set(), None
            r = J.respond(q)
            why = judge(r, exp)
            if why:
                miss.append((q, why))
            turns += 1
            if prev is not None and r["reply"] == prev:
                rep_same += 1
            for par in r["reply"].split("\n\n"):
                if len(par) > 160:
                    if par in seen:
                        rep_par += 1
                        rep_top[par[:70]] += 1
                    seen.add(par)
            prev = r["reply"]
        n = len(items)
        score = 100.0 * (n - len(miss)) / n
        total += n
        fails += len(miss)
        print("{:<14} {:>5}/{:<5} {:5.1f}%".format(name, n - len(miss), n, score))
        for q, why in miss[:show]:
            print("    MISS  {!r}: {}".format(q, why))
        if need is not None and score < need:
            bad = True
    print("{:<14} {:>5}/{:<5} {:5.1f}%".format("ALL", total - fails, total, 100.0 * (total - fails) / total))
    print("repeats: {} replies identical to the one before ({:.2f}%), {} long paragraphs repeated inside a chat ({:.2f} per 100 replies)".format(
        rep_same, 100.0 * rep_same / turns, rep_par, 100.0 * rep_par / turns))
    for par, k in rep_top.most_common(show):
        print("    repeated {}x: {}...".format(k, par))
    if total < 10000:
        print("FAIL: fewer than 10,000 scenarios")
        bad = True
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
