"""Conversation tests for Tekvix. Run from the techbyte folder:   python tests/test_tekvix.py"""
import os
import sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from tekvix import Tekvix, compat  # noqa: E402

J = Tekvix()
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
    for q in ["what's the weather like", "who won the game last night", "tell me a joke"]:
        J.reset()
        r = J.respond(q)
        assert r["intent"] == "offtopic" and r["lookup"] is None and r["build"] is None, (q, r["intent"])


# ---------- Advisor's report, Dec 8 2026: each bug gets a test so it cannot come back ----------
def t_bug1_build_commands_before_a_build_do_not_crash():
    for q in ["make it cheaper", "show the build summary", "step it up", "why these parts?", "how much is it total", "add wifi", "summary"]:
        J.reset()
        r = J.respond(q)
        assert J.errors == [] and r["intent"] != "error" and r["reply"].strip(), (q, J.errors, r["reply"])
        assert r["build"] is None, q


def t_bug2_rtx_5080_needs_850_watts_everywhere():
    r = J.respond("what power supply do i need for a 5080")
    assert "850 watt" in r["reply"] and "700" not in r["reply"], r["reply"]
    J.reset()
    r = J.respond("is a 650w psu enough for an rtx 5080")
    assert r["reply"].startswith("No") and "850" in r["reply"], r["reply"]
    assert "650" not in r["reply"].split("Here is what does work")[-1].split("Instead of")[-1].split("use the")[-1][:40], r["reply"]
    J.reset()
    J.respond("4k gaming pc for $3500")
    by = compat.by_cat(J.cat, ids())
    if by["gpu"]["id"] if "id" in by["gpu"] else False:
        pass
    assert by["psu"]["watts"] >= compat.psu_required(by)[0]


def t_bug3_two_nvme_drives_on_a_one_slot_board():
    r = J.respond("can i use two nvme drives on the h610m")
    assert r["reply"].startswith("No") and "one M.2 slot" in r["reply"], r["reply"]
    J.reset()
    r = J.respond("can i run two m.2 ssds on the b850")
    assert r["reply"].startswith("Yes"), r["reply"]


def t_bug4_off_topic_is_never_learned():
    J.respond("whats the weather")
    r = J.respond("I need a new PC")
    assert r["learned"] is None, r["learned"]
    J.reset()
    r = J.respond("whats the weather")
    assert r["intent"] == "offtopic", r["intent"]
    assert J.learn("whats the weather", "build") is False and J.learn("who won the game", "trouble") is False


def t_windows_how_to_questions_get_topic_notes():
    for q, want in [("how do i install windows", "Installing Windows"), ("how do i turn on bitlocker on windows 11 pro", "TPM")]:
        J.reset()
        r = J.respond(q)
        assert r["intent"] == "learn" and want in r["reply"].split("\n")[0], (q, r["intent"], r["reply"][:80])
    for q in ["do i need windows", "how much does windows cost", "add windows"]:
        J.reset()
        assert "Windows 11 Home is $139" in J.respond(q)["reply"], q


def t_shared_brain_filters_private_and_off_topic_wordings():
    from tekvix.brain import shareable
    for bad in ["my email is kim@example.com pc", "call me 405-555-1234 about my pc", "my name is Kim Lee and my pc is slow",
                "whats the weather", "who won the game", "go to www.example.com for my pc", "x", "pc " * 80]:
        assert not shareable(bad, J.cat), bad
    for good in ["sort me out with a decent setup", "my rig keeps crashing", "cheap gaming pc pls"]:
        assert shareable(good, J.cat), good


def t_shared_brain_loads_for_everyone():
    import json as _json
    kb = _json.load(open(os.path.join(ROOT, "data", "knowledge.json"), encoding="utf-8"))
    kb["shared_wordings"] = [["hook me up with a solid gaming setup", "build"], ["whats the weather", "build"], ["email me at a@b.com pc", "build"]]
    j = Tekvix(knowledge_json=_json.dumps(kb))
    assert j.shared == [["hook me up with a solid gaming setup", "build"]], j.shared
    assert j.respond("hook me up with a solid gaming setup")["intent"] == "build"
    assert j.learned == []  # shared wordings are not counted as this visitor's own


def t_prebuilt_after_a_bare_budget():
    # found by tests/test_robust.py: a budget with no use, then a prebuilt question, crashed
    J.respond("$800")
    r = J.respond("should i buy a prebuilt pc?")
    assert J.errors == [] and r["intent"] == "prebuilt" and "assumed" in r["reply"], (J.errors, r["reply"][:100])


def t_psu_answers_match_the_rule():
    for q, w in [("is 750w enough for a 5070 ti", "Yes"), ("will a 550w power supply work with the 5060", "Yes"), ("is 650w enough for a 9070 xt", "No")]:
        J.reset()
        r = J.respond(q)
        assert r["reply"].startswith(w), (q, r["reply"][:120])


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


def t_learns_new_wording_only_after_confirming():
    J.respond("sort me out with a decent setup")
    r = J.respond("I need a new PC")
    assert r["learned"] is None and ["Yes, remember that", "__learn_yes__"] in r["chips"], (r["learned"], r["chips"])
    r = J.respond("__learn_yes__")
    assert r["learned"] == ["sort me out with a decent setup", "build"], r["learned"]
    J.reset()
    r = J.respond("sort me out with a decent setup")
    assert r["intent"] == "build", r["intent"]


def t_saying_no_saves_nothing():
    J.respond("hook me up with a decent setup please")
    J.respond("I need a new PC")
    r = J.respond("__learn_no__")
    assert r["learned"] is None and not any(t == "hook me up with a decent setup please" for t, l in J.learned)


def t_weather_then_monitor_question_is_not_learned():
    # Cam's report: "what's the weather" was saved as a computer problem after a separate monitor question
    J.respond("what's the weather")
    r = J.respond("my monitor is black")
    assert r["learned"] is None and "__learn_yes__" not in [c[1] for c in r["chips"]], r["chips"]


def t_budget_says_what_it_covers():
    r = J.respond("build me a $500 pc for school")
    assert "covers: the parts only" in r["reply"] and "sales tax" in r["reply"], r["reply"][-400:]
    J.reset()
    r = J.respond("school pc for $500 with windows and a monitor")
    assert "cannot cover" in r["reply"] and "short" in r["reply"], r["reply"]
    # a budget that fits: everything, tax included, must come in at or under it
    J.reset()
    r = J.respond("school pc $900 with windows and a monitor including tax")
    items = [i["id"] for i in r["build"]["items"]]
    assert "os_home" in items and any(i.startswith("mon_") for i in items), items
    total = round(sum(J.cat.get(i)["price"] for i in items) * (1 + 0.08625), 2)
    assert total <= 900 and "within your $900" in r["reply"], (total, r["reply"][-200:])
    # a budget that does not fit: Tekvix must say so with the exact shortfall, never quietly go over
    for budget in (600, 700, 800):
        J.reset()
        r = J.respond("school pc ${} with windows and a monitor including tax".format(budget))
        items = [i["id"] for i in r["build"]["items"]]
        total = round(sum(J.cat.get(i)["price"] for i in items) * (1 + 0.08625), 2)
        if total > budget:
            assert "short" in r["reply"] and "${:.2f}".format(total - budget) in r["reply"].replace(",", ""), (budget, total, r["reply"][:300])
    J.reset()
    J.respond("build me a $500 pc for school")
    r = J.respond("include windows and a monitor")
    assert r["intent"] == "add" and "short" in r["reply"], (r["intent"], r["reply"][:200])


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


def t_every_learn_article_answers_its_own_question():
    # Each explainer must be the answer when someone asks about it by its main keyword or by its title.
    import json as _json
    arts = [a for a in _json.load(open(os.path.join(ROOT, "data", "knowledge.json"), encoding="utf-8"))["articles"] if a["type"] == "learn"]
    assert len(arts) >= 140, len(arts)
    misses = []
    for a in arts:
        assert a.get("sources"), a["id"] + " has no sources"
        for q in ["what is " + a["keywords"][0], "tell me about " + a["title"].lower()]:
            J.reset()
            r = J.respond(q)
            if r["intent"] != "learn" or r["reply"].split("\n")[0] != a["title"]:
                misses.append((q, r["intent"], r["reply"].split("\n")[0][:50]))
    assert not misses, misses[:8]


def t_everyday_tech_questions_get_the_right_explainer():
    for q, want in [("is public wifi safe", "public Wi-Fi"), ("how much internet speed do i need", "internet speed"),
                    ("do i need antivirus", "antivirus"), ("why does my 1tb drive only show 931gb", "931GB"),
                    ("macbook air or pro?", "MacBook Air vs"), ("can i upgrade the ram in my laptop", "upgrade my laptop"),
                    ("what does the u mean in a laptop processor", "Laptop processor letters"),
                    ("is it safe to buy a cheap windows key", "product keys"), ("microsoft called me and said i have a virus", "scams"),
                    ("how do i make my wifi more secure", "WPA3"), ("sd card for 4k video", "SD cards"), ("what is dlss", "upscaling"),
                    ("how do ai chatbots work", "AI chatbots"), ("fiber or cable internet", "home internet"), ("what is am5", "sockets")]:
        J.reset()
        r = J.respond(q)
        assert r["intent"] == "learn" and want in r["reply"].split("\n")[0] and r["sources"], (q, r["intent"], r["reply"][:80])
    # shopping and building still go where they should
    for q, intent in [("I need a laptop for school", "laptop"), ("which laptop should i buy for college?", "laptop"), ("4k gaming pc", "build"),
                      ("build me a $800 gaming pc", "build"), ("my pc won't turn on", "trouble"), ("what is a gpu", "info")]:
        J.reset()
        assert J.respond(q)["intent"] == intent, q


def t_4k_is_a_resolution_unless_it_is_clearly_money():
    from tekvix.nlu import budget
    assert budget("gaming pc for 4k") is None and budget("sd card for 4k video") is None
    assert budget("$4k gaming pc") == 4000 and budget("gaming pc under 4k") == 4000 and budget("2k budget") == 2000


def t_the_assistant_is_called_tekvix():
    J.reset()
    assert J.respond("hi tekvix")["intent"] == "greet"
    assert J.respond("thanks tekvix")["intent"] == "thanks"
    J.reset()
    r = J.respond("who are you")
    assert "Tekvix" in r["reply"], r["reply"][:120]


def t_cheapest_build_question_gets_a_build_not_a_lesson():
    # Demo Day bug: this got the FPS help note instead of a PC
    for q in ["What is the cheapest computer i can build that can run any game at 60 fps",
              "whats the cheapest gaming pc", "cheapest pc i can build for school"]:
        J.reset()
        r = J.respond(q)
        assert r["intent"] == "build" and r["build"], (q, r["intent"])
        assert "your budget" not in r["reply"] and "budget, this is my pick" not in r["reply"], r["reply"][:160]
    J.reset()
    assert J.respond("what is fps")["intent"] == "learn"
    J.reset()
    assert J.respond("cheapest laptop for school")["intent"] == "laptop"
    J.reset()
    J.respond("cheapest gaming pc")
    assert "$1,000" in J.respond("make it 1000")["reply"]


for name, fn in list(globals().items()):
    if name.startswith("t_"):
        test(name[2:], fn)
ok = sum(1 for r in results if r[1])
for name, passed, msg in results:
    print("PASS" if passed else "FAIL", name, msg[:200])
print("{}/{} passed".format(ok, len(results)))
sys.exit(0 if ok == len(results) else 1)
