"""Build planner. Searches the parts list for the best PC for a use and a budget.

How it decides:
  1. Every use (gaming, school, video editing...) has weights for what matters: processor, graphics, memory, storage.
  2. It tries every combination of processor, motherboard, memory, storage, and video that works together,
     then adds the cheapest cooler, power supply, case, and cable that pass every compatibility check.
  3. It keeps builds at or under the budget and scores them.
  4. It picks the cheapest build within a few points of the best score, so you do not pay for power you will not notice.
"""
import math
from . import compat

USES = {
    "everyday": {"label": "everyday use: web, email, video, and documents", "w": {"cpu_m": .45, "ram": .30, "storage": .25}, "igpu_ok": True},
    "school": {"label": "school work and light games", "w": {"cpu_m": .40, "ram": .25, "storage": .20, "gpu": .15}, "igpu_ok": True},
    "office": {"label": "office work: email, spreadsheets, and video calls", "w": {"cpu_m": .45, "ram": .30, "storage": .25}, "igpu_ok": True},
    "gaming": {"label": "gaming", "w": {"gpu": .62, "cpu_g": .28, "ram": .05, "storage": .05}, "need_gpu": True, "min_tb": 1},
    "creator": {"label": "video and photo editing", "w": {"cpu_m": .40, "gpu": .25, "ram": .25, "storage": .10}, "min_ram": 32, "min_tb": 1},
    "streaming": {"label": "gaming and streaming", "w": {"gpu": .45, "cpu_m": .25, "cpu_g": .15, "ram": .15}, "need_gpu": True, "min_ram": 32, "min_tb": 1},
    "coding": {"label": "programming", "w": {"cpu_m": .45, "ram": .35, "storage": .20}, "igpu_ok": True, "min_ram": 32},
    "ai": {"label": "running AI models", "w": {"vram": .45, "gpu": .20, "ram": .25, "cpu_m": .10}, "need_gpu": True, "min_ram": 32, "min_tb": 1},
    "business": {"label": "a small business that cannot lose its files", "w": {"cpu_m": .45, "ram": .30, "storage": .25}, "igpu_ok": True, "raid": True},
    "home": {"label": "a family PC for photos, movies, and homework", "w": {"cpu_m": .35, "ram": .25, "storage": .40}, "igpu_ok": True},
}

RAM_SCORE = {16: 55, 32: 85, 64: 100}
TB_SCORE = {0.5: 35, 1: 65, 2: 85, 4: 100}
TOLERANCE = 3.0


class Needs(dict):
    """use, budget, res ("1080p", "1440p", "4k"), wifi, small, quiet, ram_gb, tb, raid, cpu_brand, gpu_brand"""
    def __getattr__(self, k):
        return self.get(k)


def _gpu_metric(gpu, res):
    if gpu.get("builtin"):
        return 0
    return {"1080p": gpu["p1080"], "1440p": gpu["p1440"], "4k": gpu["p4k"]}.get(res or "1080p", gpu["p1080"]) / 1.15


def _igpu_metric(cpu, res):
    base = {"strong": 25, "intel": 8, "basic": 6, "none": 0}[cpu["igpu"]]
    return base * {"1080p": 1, "1440p": .6, "4k": .3}.get(res or "1080p", 1)


def score(cat, ids, needs):
    use = USES[needs.get("use") or "everyday"]
    w = use["w"]
    by = compat.by_cat(cat, ids)
    cpu, gpu, ram, ssd, raid = by.get("cpu"), by.get("gpu"), by.get("ram"), by.get("ssd"), by.get("raid")
    gm = _gpu_metric(gpu, needs.get("res")) if gpu and not gpu.get("builtin") else _igpu_metric(cpu, needs.get("res"))
    s = (w.get("cpu_m", 0) * cpu["m"] + w.get("cpu_g", 0) * cpu["g"] + w.get("gpu", 0) * gm
         + w.get("ram", 0) * RAM_SCORE.get(ram["gb"], 50) + w.get("storage", 0) * TB_SCORE.get(ssd["tb"], 50)
         + w.get("vram", 0) * ((gpu.get("vram", 0) / 16 * 100) if gpu else 0))
    min_ram = needs.get("ram_gb") or use.get("min_ram")
    if min_ram and ram["gb"] < min_ram:
        s -= 8
    min_tb = needs.get("tb") or use.get("min_tb")
    if min_tb and ssd["tb"] < min_tb:
        s -= 6
    if needs.get("quiet") and cpu["watts"] > 120:
        s -= 4
    return s


def _cheapest(cat, kind, test):
    best = None
    for pid, p in cat.of(kind):
        if test(pid, p) and (best is None or p["price"] < cat.get(best)["price"]):
            best = pid
    return best


def complete(cat, core, needs):
    """Add cooler, power supply, case, and cable to a core build. Returns the full list or None if nothing fits."""
    by = compat.by_cat(cat, core)
    cpu, gpu, board = by["cpu"], by["gpu"], by["board"]
    ids = list(core)
    if not cpu["cooler"]:
        ids.append("cool_pa120se")
    need = compat.psu_required(by)[0]

    def psu_ok(pid, p):
        if p["watts"] < need:
            return False
        if gpu.get("builtin"):
            return True
        if gpu.get("pin16"):
            return p.get("pin16")
        return p["pins8"] >= gpu["pins8"]
    psu = _cheapest(cat, "psu", psu_ok)
    if not psu:
        return None
    ids.append(psu)
    raid = by.get("raid")

    def case_ok(pid, p):
        if board["size"] not in p["fits"]:
            return False
        if needs.get("small") and "ATX" in p["fits"]:
            return False
        if not gpu.get("builtin") and gpu["length"] > p["gpu_max"]:
            return False
        if raid and raid.get("bays35", 0) > p["bays35"]:
            return False
        if not cpu["cooler"] and cat.get("cool_pa120se")["height"] > p["cooler_max"]:
            return False
        return True
    case = _cheapest(cat, "case", case_ok)
    if not case:
        return None
    ids.append(case)
    ports, _ = compat.video_source(by)
    want = "DisplayPort" if (not gpu.get("builtin") and needs.get("use") in ("gaming", "streaming")) else "HDMI"
    cable = "cable_dp" if want == "DisplayPort" and "DisplayPort" in ports else ("cable_hdmi" if "HDMI" in ports else "cable_dp")
    ids.append(cable)
    return ids


def candidates(cat, needs):
    use = USES[needs.get("use") or "everyday"]
    want_raid = needs.get("raid") or use.get("raid")
    for cid, cpu in cat.of("cpu"):
        if needs.get("cpu_brand") and cpu["brand"] != needs["cpu_brand"]:
            continue
        for bid, board in cat.of("board"):
            if board["socket"] != cpu["socket"]:
                continue
            if needs.get("small") and board["size"] != "mATX":
                continue
            if needs.get("wifi") and not board["wifi"]:
                continue
            for rid, ram in cat.of("ram"):
                if ram["mem"] != board["mem"] or (needs.get("ram_gb") and ram["gb"] < needs["ram_gb"]):
                    continue
                for sid, ssd in cat.of("ssd"):
                    if needs.get("tb") and ssd["tb"] < needs["tb"] and not want_raid:
                        continue
                    raids = [None]
                    if want_raid:
                        raids = [pid for pid, _ in cat.of("raid")]
                    for raid in raids:
                        for gid, gpu in cat.of("gpu"):
                            if gpu.get("builtin"):
                                if cpu["igpu"] == "none":
                                    continue
                            else:
                                if needs.get("no_gpu"):
                                    continue
                                if needs.get("gpu_brand") and not gpu["name"].lower().startswith({"nvidia": "nvidia", "amd": "amd", "intel": "intel"}[needs["gpu_brand"]]):
                                    continue
                            core = [cid, bid, rid, sid, gid] + ([raid] if raid else [])
                            full = complete(cat, core, needs)
                            if not full:
                                continue
                            if compat.problems(compat.check(cat, full)):
                                continue
                            yield full


_PLANS = {}


def plan(cat, needs, budget):
    """Best build at or under budget. Returns (ids, total, score) or (None, cheapest_total, None).
    The same needs and budget always give the same build, so answers are kept for repeat questions."""
    key = (id(cat), repr(sorted(needs.items())), budget)
    if key not in _PLANS:
        if len(_PLANS) > 500:
            _PLANS.clear()
        _PLANS[key] = _plan(cat, needs, budget)
    ids, total, score = _PLANS[key]
    return (list(ids) if ids else ids), total, score


def _plan(cat, needs, budget):
    use = USES[needs.get("use") or "everyday"]
    pool = []
    cheapest = None
    for ids in candidates(cat, needs):
        total = sum(cat.get(i)["price"] for i in ids)
        if cheapest is None or total < cheapest[1]:
            cheapest = (ids, total)
        if total <= budget:
            pool.append((ids, total, score(cat, ids, needs)))
    if not pool:
        return None, (cheapest[1] if cheapest else None), None
    need_gpu = use.get("need_gpu") and not needs.get("no_gpu")
    if need_gpu:
        with_card = [b for b in pool if not compat.by_cat(cat, b[0])["gpu"].get("builtin")]
        if with_card:
            pool = with_card
    best = max(b[2] for b in pool)
    good = [b for b in pool if b[2] >= best - TOLERANCE]
    good.sort(key=lambda b: (b[1], -b[2]))
    return good[0]


def cheapest_possible(cat, needs):
    best = None
    need_gpu = USES[needs.get("use") or "everyday"].get("need_gpu") and not needs.get("no_gpu")
    for ids in candidates(cat, needs):
        if need_gpu and compat.by_cat(cat, ids)["gpu"].get("builtin"):
            continue
        t = sum(cat.get(i)["price"] for i in ids)
        if best is None or t < best[1]:
            best = (ids, t)
    return best


def step_up(cat, needs, current_total, current_score):
    """The next build that is clearly better, for 'what if I spend a bit more'."""
    best = None
    for ids in candidates(cat, needs):
        t = sum(cat.get(i)["price"] for i in ids)
        if t <= current_total:
            continue
        s = score(cat, ids, needs)
        if s >= current_score + 4:
            gain = (s - current_score) / max(1, math.sqrt(t - current_total))
            if best is None or gain > best[3]:
                best = (ids, t, s, gain)
    return best
