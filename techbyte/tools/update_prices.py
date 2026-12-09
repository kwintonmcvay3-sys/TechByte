"""Apply a day's price check to data/parts.json, rebuild the website files, and run the tests.

Usage (from the techbyte folder):
    python tools/update_prices.py prices.json

prices.json maps part ids to what was found today, for example:
    {"gpu_5070": {"price": 789.99, "src": "Newegg listing", "url": "https://..."},
     "ram_d5_32": {"price": 429.00, "src": "Tom's Hardware RAM price index"}}

Safety rules, so one bad search result cannot break the site:
  - unknown part ids are skipped
  - prices must be a number above 0
  - a change of more than 35 percent in one day is skipped unless the entry has "confirm": true
Every part not listed keeps its old price. "checked" is set to today either way.
"""
import datetime
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PARTS = os.path.join(ROOT, "data", "parts.json")
MAX_JUMP = 0.35


def main(path):
    with open(path, encoding="utf-8") as f:
        found = json.load(f)
    with open(PARTS, encoding="utf-8") as f:
        db = json.load(f)
    today = datetime.date.today().isoformat()
    changed, skipped = [], []
    for pid, info in found.items():
        part = db["parts"].get(pid)
        if not part or part.get("builtin"):
            skipped.append((pid, "not in the parts list"))
            continue
        try:
            new = round(float(info["price"]), 2)
        except (KeyError, TypeError, ValueError):
            skipped.append((pid, "no usable price"))
            continue
        old = float(part["price"])
        if new <= 0:
            skipped.append((pid, "price must be above 0"))
            continue
        if old and abs(new - old) / old > MAX_JUMP and not info.get("confirm"):
            skipped.append((pid, "jumped from {} to {}; add \"confirm\": true if this is real".format(old, new)))
            continue
        part["date"] = today
        if info.get("src"):
            part["src"] = info["src"]
        if info.get("url"):
            part["url"] = info["url"]
        if new != old:
            changed.append((pid, old, new))
            part["price"] = new
    db["checked"] = today
    with open(PARTS, "w", encoding="utf-8") as f:
        json.dump(db, f, indent=1, ensure_ascii=False)
        f.write("\n")
    subprocess.run([sys.executable, os.path.join(HERE, "build_web.py")], check=True, cwd=ROOT)
    # New prices change which parts the planner picks, so run the conversation, rule, and parity tests before saving.
    code, out = 0, []
    for t in ("test_tekvix.py", "test_rules.py", "test_parity.py"):
        r = subprocess.run([sys.executable, os.path.join(ROOT, "tests", t)], cwd=ROOT, capture_output=True, text=True)
        code = code or r.returncode
        out.append(("ok   " if r.returncode == 0 else "FAIL ") + t + ": " + ((r.stdout.strip().splitlines() or [r.stderr[-300:]])[-1]))
    tests = type("T", (), {"stdout": "\n".join(out), "stderr": "", "returncode": code})
    print("Prices changed: {}".format(len(changed)))
    for pid, old, new in changed:
        print("  {}: {} -> {}".format(pid, old, new))
    for pid, why in skipped:
        print("  skipped {}: {}".format(pid, why))
    print(tests.stdout)
    return tests.returncode


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1]))
