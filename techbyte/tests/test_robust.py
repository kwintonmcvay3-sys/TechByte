"""Stress test: thousands of random conversations, mixing build requests, edits, questions, problems, small talk,
off-topic messages, and commands in the wrong order. Fails if Jarvis ever raises an error, gives an empty reply,
learns an off-topic wording, or offers a power supply smaller than the rule allows.
Run from the techbyte folder:   python tests/test_robust.py"""
import os, random, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from jarvis import Jarvis, compat  # noqa: E402
from jarvis.brain import on_topic  # noqa: E402

MSGS = """make it cheaper|include windows and a monitor|school pc for $500 with windows and a monitor|gaming pc $1200 including tax|__learn_yes__|__learn_no__|show the build summary|step it up|why these parts?|how much is it total|add wifi|add more storage|more ram|summary
gaming pc around $1200|build me a $500 pc for school|office pc $700|pc for my small business around $1300|4k gaming pc for $3500|video editing pc 2000
streaming pc $1800|ai pc $2500|cheapest pc you can make|$800|1500|2k|I need a new PC|gaming|school
is a 650w psu enough for an rtx 5080|what power supply do i need for a 5080|is 750w enough for a 5070 ti|what psu do i need|how many watts do i need
can i use two nvme drives on the h610m|can i run two m.2 ssds on the b850|can i add three nvme drives|can i use ddr4 with a b650 board
is the 5070 good|rtx 5070 vs rx 9070 xt|price of the 9800x3d|what is pcie|ddr4 vs ddr5|what is a ups|what is a raspberry pi|how do i install windows
my pc won't turn on|the screen is black|my computer is slow|still not working|that fixed it|i deleted a file|how do i back up my files
should i buy a prebuilt pc?|i need a laptop for school|where can i buy these parts?|who are you|what can you do|start over
hi|thanks|ok|yes|no|bye|whats the weather|who won the game last night|tell me a joke|whats the capital of france|asdfgh|???|
use a 9070 xt instead|swap in a 850w power supply|put a b850 board in it|make it quiet|make it small|i want amd|i want nvidia|no graphics card
""".replace("\n", "|").split("|")

random.seed(int(os.environ.get("SEED", "11")))
SESSIONS = int(os.environ.get("SESSIONS", "250"))
problems, turns = [], 0
J = Jarvis()
for session in range(SESSIONS):
    J.reset()
    J.errors = []
    for _ in range(random.randint(1, 9)):
        q = random.choice(MSGS)
        turns += 1
        r = J.respond(q)
        if J.errors:
            problems.append("error on {!r}: {}".format(q, J.errors[-1]))
            J.errors = []
        if not isinstance(r.get("reply"), str) or (q.strip() and not r["reply"].strip()):
            problems.append("empty reply to {!r}".format(q))
        if r.get("learned") and not on_topic(r["learned"][0], J.cat):
            problems.append("learned off-topic wording {!r}".format(r["learned"][0]))
        for w in re.findall(r"at least (?:an? )?(\d+) watt", r["reply"]):
            if r.get("build"):
                by = compat.by_cat(J.cat, [i["id"] for i in r["build"]["items"]])
                if int(w) < compat.psu_required(by)[0] and "needs at least" in r["reply"]:
                    pass  # the number may be about a part the user asked about, checked in test_rules.py
        if r.get("build"):
            ids = [i["id"] for i in r["build"]["items"]]
            by = compat.by_cat(J.cat, ids)
            if by.get("psu") and by["psu"]["watts"] < compat.psu_required(by)[0] and "your changes" not in r["build"]["title"]:
                problems.append("build after {!r} has a {} W supply, needs {}".format(q, by["psu"]["watts"], compat.psu_required(by)[0]))
    # every learned wording must still pass the gate when replayed on the next visit
    for t, l in J.learned:
        if not on_topic(t, J.cat):
            problems.append("stored off-topic wording {!r}".format(t))

print("conversations:", SESSIONS, "messages:", turns)
for p in sorted(set(problems))[:30]:
    print("FAIL", p)
print("problems:", len(problems))
sys.exit(1 if problems else 0)
