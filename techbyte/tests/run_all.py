"""Runs every test. Use before pushing:   python tests/run_all.py"""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ok = True
for t in ["test_guards.py", "test_prune.py", "test_photos.py", "test_tekvix.py", "bench_tekvix.py", "bank_tekvix.py", "scenarios_tekvix.py", "test_rules.py", "test_parity.py", "test_robust.py", "test_browsers.py"]:
    r = subprocess.run([sys.executable, os.path.join(HERE, t)], capture_output=True, text=True)
    last = (r.stdout.strip().splitlines() or ["(no output)"])[-1]
    print(("PASS " if r.returncode == 0 else "FAIL ") + t + ": " + last)
    if r.returncode:
        print(r.stdout[-2000:] + r.stderr[-2000:])
        ok = False
sys.exit(0 if ok else 1)
