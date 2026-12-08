"""Conversation tests for Jarvis. Run from the techbyte folder:   python tests/test_jarvis.py"""
import os
import sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from jarvis import Jarvis, compat  # noqa: E402

J = Jarvis()
results = []


def test(name, fn):
    J.reset()
    try:
        fn()
        results.append((name, True, ""))
    except AssertionError as e:
        results.append((name, False, str(e)))


def ids():
    return [i["id"] for i in J.build["items"]]


def t_asks_first():
    r = J.respond("I need a new PC")
    assert r["build"] is None and ("use it for" in r["reply"] or "used for" in r["reply"]), r["reply"]
    r = J.respond("gaming")
    assert r["build"] is None and "budget" in r["reply"].lower(), r["reply"]


def t_500_build():
    r = J.respond("build me a $500 pc for school")
    assert r["build"] and r["build"]["total"] <= 515, r["reply"]
    if r["build"]["total"] > 500:
        assert "closest I can get" in r["reply"], r["reply"][:200]


def t_any_budget():
    for use in ["gaming", "video editing", "programming", "office work", "streaming"]:
        for budget in [900, 1300, 2000, 3000]:
            J.reset()
            r = J.respond("{} pc for ${}".format(use, budget))
            b = r["build"]
            assert b, (use, budget, r["reply"])
            if b["total"] > budget:
                assert "over your" in r["reply"], (use, budget)
            assert not compat.problems(compat.check(J.cat, ids())), (use, budget)


def t_all_seven_parts():
    J.respond("gaming pc around $1500")
    cats = {J.cat.get(i)["cat"] for i in ids()}
    for c in compat.REQUIRED:
        assert c in cats, c


def t_refuses_bad_combo():
    r = J.respond("can I use DDR4 with a B650 board?")
    assert r["reply"].startswith("No"), r["reply"]
    assert "DDR5" in r["reply"] or "B550" in r["reply"], r["reply"]


def t_weak_psu():
    r = J.respond("is the 9070 xt compatible with a 550w power supply")
    assert r["reply"].startswith("No") and ("650W" in r["reply"] or "850W" in r["reply"]), r["reply"]


def t_business_raid():
    J.respond("I need a computer for my small business")
    r = J.respond("$1300")
    assert any(J.cat.get(i)["cat"] == "raid" for i in ids()), r["reply"]


def t_cable_by_use():
    J.respond("gaming pc around $1200")
    assert "cable_dp" in ids()
    J.reset()
    J.respond("office pc around $700")
    assert "cable_hdmi" in ids()


def t_wifi():
    J.respond("gaming pc around $1500 with wifi")
    assert compat.by_cat(J.cat, ids())["board"]["wifi"]


def t_cheaper_better():
    J.respond("gaming pc around $1600")
    t = J.build["total"]
    J.respond("make it cheaper")
    assert J.build["total"] < t
    t2 = J.build["total"]
    J.respond("step it up")
    assert J.build["total"] > t2


def t_summary():
    J.respond("gaming pc around $1200")
    r = J.respond("show the build summary")
    assert "Why:" in r["reply"] and "Parts total" in r["reply"]


def t_support():
    r = J.respond("my pc won't turn on")
    assert r["intent"] == "trouble" and "power" in r["reply"].lower()
    r = J.respond("that fixed it")
    assert r["intent"] == "fixed"


def t_files():
    r = J.respond("I deleted a file by mistake")
    assert "Recycle Bin" in r["reply"]


def t_price():
    r = J.respond("how much is the rtx 5070")
    assert J.cat.money(J.cat.get("gpu_5070")["price"]) in r["reply"], r["reply"]


def t_compare():
    r = J.respond("compare the 9070 xt and the 5070")
    assert r["intent"] == "compare"


def t_stays_on_topic():
    r = J.respond("what's the weather like")
    assert r["intent"] == "unknown"


def t_beginner_questions():
    for q, key in [("is 16gb ram enough", "16GB is enough"), ("how do i build it myself", "2 to 3 hours"), ("can i use my old monitor", "monitor or TV"),
                   ("should i get amd or intel", "let the budget pick"), ("do i need wifi", "ethernet")]:
        J.reset()
        r = J.respond(q)
        assert r["intent"] == "advice" and key in r["reply"], (q, r["reply"][:120])


def t_cheapest():
    J.respond("whats the cheapest computer you can make")
    r = J.respond("school")
    assert r["build"] and r["build"]["total"] <= 515, r["reply"][:200]


def t_bare_budget():
    r = J.respond("1500")
    assert J.needs.get("budget") == 1500, r["reply"]


def t_better_and_total():
    J.respond("gaming pc 900")
    t0 = J.build["total"]
    r = J.respond("make it better")
    assert r["intent"] == "better" and J.build["total"] > t0, r["reply"][:120]
    r = J.respond("what's the total")
    assert r["intent"] == "total" and "before tax" in r["reply"]


def t_where_to_buy():
    J.respond("gaming pc 1200")
    r = J.respond("where can i buy these parts")
    assert any(c[1] == "__stores__" for c in r["chips"]), r["chips"]


def t_part_review():
    r = J.respond("is the 9800x3d good for gaming")
    assert r["intent"] == "review" and "best for gaming" in r["reply"], r["reply"]


def t_prebuilt_and_laptop():
    r = J.respond("do you know where i can buy a already built pc and whats the best thats affordable")
    assert r["intent"] == "prebuilt" and "Best Buy" in r["reply"], r["reply"][:200]
    J.reset()
    r = J.respond("prebuilt gaming pc 1200")
    assert r["intent"] == "prebuilt" and "building it yourself" in r["reply"], r["reply"][:300]
    J.reset()
    r = J.respond("I need a laptop for school")
    assert r["intent"] == "laptop" and "MacBook" in r["reply"], r["reply"][:200]
    J.reset()
    r = J.respond("my laptop wont turn on")
    assert r["intent"] == "trouble", r["intent"]


def t_learns_new_wording():
    J.respond("sort me out with a decent setup")
    r = J.respond("I need a new PC")
    assert r["learned"] == ["sort me out with a decent setup", "build"], r["learned"]
    J.reset()
    r = J.respond("sort me out with a decent setup")
    assert r["intent"] == "build", r["intent"]


def t_explains_tech_topics():
    for q, want in [("what is pcie", "PCIe"), ("ddr4 vs ddr5", "DDR4 vs DDR5"), ("do I need thermal paste", "Thermal paste"),
                    ("what is a ups", "UPS"), ("what does tpm mean", "TPM"), ("1080p or 1440p", "1440p"),
                    ("should my business use a nas", "NAS"), ("how many cores do I need", "Cores")]:
        J.reset()
        r = J.respond(q)
        assert r["intent"] == "learn" and want in r["reply"].split("\n")[0], (q, r["intent"], r["reply"][:80])
    J.reset()
    assert J.respond("what is a gpu")["intent"] == "info"
    assert J.respond("my pc won't turn on")["intent"] == "trouble"


def t_looks_up_unknown_topics():
    J.reset()
    r = J.respond("what is a raspberry pi")
    assert r["lookup"] == "raspberry pi", r
    r = J.respond("asdfgh")
    assert r["lookup"] is None and r["intent"] == "unknown"


for name, fn in list(globals().items()):
    if name.startswith("t_"):
        test(name[2:], fn)
ok = sum(1 for r in results if r[1])
for name, passed, msg in results:
    print("PASS" if passed else "FAIL", name, msg[:200])
print("{}/{} passed".format(ok, len(results)))
sys.exit(0 if ok == len(results) else 1)
