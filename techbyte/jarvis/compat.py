"""Compatibility engine. The website's engine.js runs the same 14 checks, and the tests compare them.

Each check returns: key, label, cats (part types it compares), status ("ok", "warn", or "fail"), text (plain words).
"""

REQUIRED = ["board", "cpu", "ram", "ssd", "psu", "gpu", "case", "cable"]
HEADROOM = 1.3  # a power supply should have about 30 percent more than the parts use
BASE_WATTS = 75  # motherboard, memory, drives, and fans

NUM = ["zero", "one", "two", "three", "four", "five"]


def num(n):
    return NUM[n] if 0 <= n < len(NUM) else str(n)


def by_cat(cat_db, ids):
    out = {}
    for pid in ids:
        p = cat_db.get(pid)
        if p and p["cat"] not in ("os",):
            out[p["cat"]] = p
    return out


TYPICAL_CPU_WATTS = 125  # used when a question names a graphics card but no processor


def _round50(x):
    """Round UP to the next 50 W step. Never round down: a power supply sized below the need is a failure."""
    return int(-(-x // 50) * 50)


def power_need(by):
    """Peak draw of the parts in watts: processor + graphics card + about 75 W for board, memory, drives, and fans."""
    gpu = by.get("gpu")
    cpu_w = by["cpu"]["watts"] if by.get("cpu") else TYPICAL_CPU_WATTS
    gpu_w = gpu["watts"] if gpu and not gpu.get("builtin") else 0
    return cpu_w + gpu_w + BASE_WATTS


def psu_required(by):
    """The smallest power supply this build should use, in watts. This is the one rule every screen uses.

    It is the larger of:
      1. the graphics card maker's official minimum for the whole PC (Nvidia "required system power",
         AMD "minimum PSU recommendation"), stored as psu_rec on each graphics card, and
      2. the peak draw of the parts plus 30 percent, rounded up to the next 50 W.
    Returns (required_watts, peak_draw, maker_minimum)."""
    gpu = by.get("gpu")
    draw = power_need(by)
    maker = gpu.get("psu_rec", 0) if gpu and not gpu.get("builtin") else 0
    return max(maker, _round50(draw * HEADROOM)), draw, maker


def psu_reason(by):
    """One plain sentence explaining where the required wattage comes from."""
    req, draw, maker = psu_required(by)
    gpu = by.get("gpu")
    room = "The extra room covers the short power spikes graphics cards make and keeps the supply cool, quiet, and efficient"
    if maker and maker >= _round50(draw * HEADROOM):
        return "the parts draw up to about {} watts, but {} says to use at least {} watts for the whole PC with the {}. {}".format(
            draw, "Nvidia" if "Nvidia" in gpu["name"] else "AMD" if "AMD" in gpu["name"] or "Radeon" in gpu["name"] else "the card maker", maker, gpu["name"], room)
    return "the parts draw up to about {} watts, and a supply should have about 30 percent more. {}".format(draw, room)


def video_source(by):
    cpu, gpu, board = by.get("cpu"), by.get("gpu"), by.get("board")
    if gpu and not gpu.get("builtin"):
        return gpu.get("outputs", []), "the " + gpu["name"]
    if cpu and cpu.get("igpu") != "none" and board:
        return board.get("outputs", []), "the motherboard ({})".format(board["name"])
    return None, None


def check(cat_db, ids, partial=False, needs=None):
    """Run every check that applies. partial=True skips checks whose parts are not chosen yet."""
    needs = needs or {}
    by = by_cat(cat_db, ids)
    cpu, board, ram, ssd, raid, gpu, psu, case, cooler, cable = (by.get(k) for k in
        ("cpu", "board", "ram", "ssd", "raid", "gpu", "psu", "case", "cooler", "cable"))
    out = []

    def add(key, label, cats, status, text):
        out.append({"key": key, "label": label, "cats": cats, "status": status, "text": text})

    missing = [c for c in REQUIRED if c not in by]
    if missing and not partial:
        names = ", ".join(cat_db.cats[c].lower() for c in missing)
        add("missing", "All 7 parts plus a case", missing, "fail",
            "The build is missing: {}. Every PC needs a motherboard, processor, memory, storage, power supply, graphics (a card or built into the processor), a display cable, and a case.".format(names))

    if cpu and board:
        ok = cpu["socket"] == board["socket"]
        add("socket", "Processor fits the motherboard", ["cpu", "board"], "ok" if ok else "fail",
            "Both use the {} socket, so the processor fits.".format(cpu["socket"]) if ok else
            "The {} uses the {} socket, but the {} has an {} socket. The pins do not line up, so it will not fit.".format(cpu["name"], cpu["socket"], board["name"], board["socket"]))
        if ok and board.get("bios_note") and _bios_applies(cpu, board):
            add("bios", "Motherboard is ready for this processor", ["cpu", "board"], "warn", board["bios_note"])

    if ram and board:
        ok = ram["mem"] == board["mem"]
        add("memory", "Memory type matches", ["ram", "board"], "ok" if ok else "fail",
            "The memory is {}, which this motherboard takes.".format(ram["mem"]) if ok else
            "This memory is {}, but the {} only takes {}. The notch is in a different place, so it will not go in.".format(ram["mem"], board["name"], board["mem"]))
        if ok:
            ok2 = ram["sticks"] <= board["dimm"]
            add("slots", "Enough memory slots", ["ram", "board"], "ok" if ok2 else "fail",
                "The {} sticks fit the board's {} memory slots.".format(num(ram["sticks"]), num(board["dimm"])) if ok2 else
                "This kit has {} sticks, but the board only has {} slots.".format(num(ram["sticks"]), num(board["dimm"])))

    if board and (ssd or raid):
        m2 = sum(p.get("drives", 1) for p in (ssd, raid) if p and p["iface"] == "M.2")
        sata = sum(p.get("drives", 1) for p in (ssd, raid) if p and p["iface"] == "SATA")
        cats = [c for c in ("ssd", "raid", "board") if by.get(c)]
        if m2 > board["m2"]:
            add("storage", "Drives fit the motherboard", cats, "fail",
                "These drives need {} M.2 slots, but the {} only has {}.".format(num(m2), board["name"], num(board["m2"])) if board["m2"] else
                "The {} has no M.2 slot, so an M.2 drive has nowhere to go.".format(board["name"]))
        elif sata > board["sata"]:
            add("storage", "Drives fit the motherboard", cats, "fail",
                "These drives need {} SATA ports, but the board only has {}.".format(num(sata), num(board["sata"])))
        else:
            parts = []
            if m2:
                parts.append("{} M.2 slot{} used of {}".format(num(m2), "s" if m2 > 1 else "", num(board["m2"])))
            if sata:
                parts.append("{} SATA port{} used of {}".format(num(sata), "s" if sata > 1 else "", num(board["sata"])))
            add("storage", "Drives fit the motherboard", cats, "ok", "Room for every drive: " + ", ".join(parts) + ".")

    if raid and case and raid.get("bays35"):
        ok = raid["bays35"] <= case["bays35"]
        add("bays", "Room for the hard drives", ["raid", "case"], "ok" if ok else "fail",
            "The case has {} 3.5 inch bays for the {} hard drives.".format(num(case["bays35"]), num(raid["bays35"])) if ok else
            "The two hard drives need {} 3.5 inch bays, but the {} only has {}.".format(num(raid["bays35"]), case["name"], num(case["bays35"])))

    if board and case:
        ok = board["size"] in case["fits"]
        add("case", "Motherboard fits the case", ["board", "case"], "ok" if ok else "fail",
            "The {} motherboard fits this case.".format("micro ATX" if board["size"] == "mATX" else "ATX") if ok else
            "The {} is a full size ATX board, and the {} only fits smaller micro ATX boards.".format(board["name"], case["name"]))

    if gpu and case and not gpu.get("builtin"):
        ok = gpu["length"] <= case["gpu_max"]
        add("length", "Graphics card fits the case", ["gpu", "case"], "ok" if ok else "fail",
            "A typical {} is about {} mm long, and the case fits up to {} mm.".format(gpu["name"], gpu["length"], case["gpu_max"]) if ok else
            "A typical {} is about {} mm long, but the case only fits {} mm.".format(gpu["name"], gpu["length"], case["gpu_max"]))

    if cpu and (not partial or cooler or not cpu["cooler"]):
        if cooler:
            sock_ok = cpu["socket"] in cooler["sockets"]
            tall_ok = (not case) or cooler["height"] <= case["cooler_max"]
            if not sock_ok:
                add("cooler", "Processor has a cooler", ["cpu", "cooler"], "fail", "The {} does not have a mount for the {} socket.".format(cooler["name"], cpu["socket"]))
            elif not tall_ok:
                add("cooler", "Processor has a cooler", ["cooler", "case"], "fail", "The cooler is {} mm tall, but the case only fits {} mm.".format(cooler["height"], case["cooler_max"]))
            else:
                add("cooler", "Processor has a cooler", ["cpu", "cooler"], "ok",
                    "The {} mounts on the {} socket{}.".format(cooler["name"], cpu["socket"], " and fits under the side panel" if case else ""))
        elif cpu["cooler"]:
            add("cooler", "Processor has a cooler", ["cpu"], "ok", "The processor comes with a cooler in the box.")
        else:
            add("cooler", "Processor has a cooler", ["cpu", "cooler"], "fail",
                "The {} does not come with a cooler, and none is in the build. Without one it overheats and shuts off.".format(cpu["name"]))

    if cpu and (gpu or not partial):
        if gpu and not gpu.get("builtin"):
            add("video", "Something makes the picture", ["gpu"], "ok", "The {} makes the picture.".format(gpu["name"]))
        elif cpu["igpu"] != "none":
            add("video", "Something makes the picture", ["cpu", "gpu"], "ok", "The {} has built-in graphics, so no graphics card is needed.".format(cpu["name"]))
        else:
            add("video", "Something makes the picture", ["cpu", "gpu"], "fail",
                "The {} has no built-in graphics, so the screen would stay black. This build needs a graphics card.".format(cpu["name"]))

    if cable:
        ports, where = video_source(by)
        if ports is not None:
            ok = cable["port"] in ports
            add("cable", "Display cable matches the ports", ["cable", "gpu" if gpu and not gpu.get("builtin") else "board"], "ok" if ok else "fail",
                "The {} cable plugs into {}.".format(cable["port"], where) if ok else
                "The picture comes from {}, which has {} ports but no {} port. Use a {} cable instead.".format(where, " and ".join(ports), cable["port"], " or ".join(ports)))

    if psu and (cpu or (gpu and not gpu.get("builtin"))):
        req, draw, maker = psu_required(by)
        cats = ["psu"] + (["cpu"] if cpu else []) + (["gpu"] if gpu and not gpu.get("builtin") else [])
        why = psu_reason(by)
        if psu["watts"] >= req:
            add("watts", "Power supply is strong enough", cats, "ok",
                "This build needs at least {} watts: {}. The {} watt supply covers it.".format(req, why, psu["watts"]))
        else:
            add("watts", "Power supply is strong enough", cats, "fail",
                "This build needs at least {} watts: {}. The {} watt supply is too small, so the PC could shut off under load. Use a supply rated {} watts or more.".format(req, why, psu["watts"], req))

    if psu and gpu and not gpu.get("builtin"):
        if gpu.get("pin16"):
            if psu.get("pin16"):
                add("connector", "Power supply has the right cables", ["psu", "gpu"], "ok", "The card uses a 16-pin power cable, and the power supply has one built in.")
            elif psu["pins8"] >= 2:
                add("connector", "Power supply has the right cables", ["psu", "gpu"], "warn", "The card uses a 16-pin cable. This power supply has none, so use the adapter that comes with the card and two of its 8-pin cables.")
            else:
                add("connector", "Power supply has the right cables", ["psu", "gpu"], "fail", "The card needs a 16-pin cable or two 8-pin cables, and this power supply has neither.")
        else:
            ok = gpu["pins8"] <= psu["pins8"]
            add("connector", "Power supply has the right cables", ["psu", "gpu"], "ok" if ok else "fail",
                "The card needs {} 8-pin cable{}, and the power supply has {}.".format(num(gpu["pins8"]), "s" if gpu["pins8"] > 1 else "", num(psu["pins8"])) if ok else
                "The {} needs {} 8-pin cables, but the {} only has {}.".format(gpu["name"], num(gpu["pins8"]), psu["name"], num(psu["pins8"])))

    if needs.get("wifi") and board:
        add("wifi", "Has Wi-Fi", ["board"], "ok" if board["wifi"] else "warn",
            "The motherboard has Wi-Fi built in." if board["wifi"] else "This motherboard has no Wi-Fi. Use a wired cable or add a USB Wi-Fi adapter.")
    return out


def _bios_applies(cpu, board):
    if board["socket"] == "LGA1700":
        return cpu["name"].startswith("Intel Core i") and "-14" in cpu["name"]
    if board["socket"] == "AM5":
        return " 9" in cpu["name"] and "Ryzen" in cpu["name"]
    return False


def problems(results):
    return [r for r in results if r["status"] == "fail"]


def suggest_fix(cat_db, ids, failed, cat):
    """Find a part of one category that passes the failed check without adding a new problem. Closest price wins."""
    cur = next((i for i in ids if cat_db.get(i) and cat_db.get(i)["cat"] == cat), None)
    base_price = cat_db.get(cur)["price"] if cur else 0
    before = {r["key"] for r in check(cat_db, ids, partial=True) if r["status"] == "fail"}
    rest = [i for i in ids if not cat_db.get(i) or cat_db.get(i)["cat"] != cat]
    cands = []
    for pid, p in cat_db.of(cat):
        if pid == cur or (p.get("builtin") and failed["key"] != "video"):
            continue
        res = check(cat_db, rest + [pid], partial=True)
        same = [r for r in res if r["key"] == failed["key"] and r["status"] == "fail"]
        new = [r for r in res if r["status"] == "fail" and r["key"] != failed["key"] and r["key"] not in before]
        if same or new:
            continue
        cands.append((len([r for r in res if r["status"] == "fail"]), abs(p["price"] - base_price), pid))
    cands.sort()
    return cands[0][2] if cands else None
