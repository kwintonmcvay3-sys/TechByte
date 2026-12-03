"""Jarvis's brain: keeps the conversation memory, decides what the customer wants, and writes the reply.

respond(text) returns a dict:
  reply  the message to show
  chips  quick replies: [[label, text_to_send], ...]
  build  the current build (or None): title, use, budget, items [{id, why}], total, checks
  intent, confidence, entities   what Jarvis understood (shown on the "How Jarvis thinks" panel)
"""
import re
from .catalog import Catalog
from . import compat, planner
from .nlu import NaiveBayes, TRAINING, extract
from .kb import KnowledgeBase

USE_CHIPS = [["Gaming", "gaming"], ["School", "school"], ["Office work", "office work"], ["Video editing", "video editing"],
             ["Streaming", "streaming"], ["Programming", "programming"], ["Small business", "my small business"], ["Family PC", "a family pc"]]
START_CHIPS = [["Build me a PC", "I need a new PC"], ["$500 PC", "build me a $500 pc for everyday use"], ["Gaming PC, $1,500", "gaming pc around $1500"],
               ["Is DDR4 OK with B650?", "can I use DDR4 with a B650 board?"], ["My PC won't turn on", "my pc won't turn on"], ["I deleted a file", "I deleted a file"]]
AFTER_CHIPS = [["Build summary", "show the build summary"], ["Cheaper", "make it cheaper"], ["Step it up", "step it up"], ["Why these parts?", "why these parts?"], ["Add Wi-Fi", "add wifi"], ["Where to buy", "where can I buy these parts?"]]
ISSUE_CHIPS = [["That fixed it", "that fixed it"], ["Still not working", "still not working"], ["Start over", "start over"]]

INFO = {
    "raid": "RAID 1, also called a mirror, uses two matching drives and saves every file to both. If one drive dies, the other still has everything. It is not a backup, so keep a cloud copy too.",
    "vram": "VRAM is the graphics card's own memory. More VRAM lets games use sharper textures at higher resolutions. 8GB is fine for 1080p, and 12 to 16GB is better for 1440p and 4K.",
    "nvme": "NVMe is the fast kind of SSD. It plugs straight into an M.2 slot on the motherboard, with no cables.",
    "m.2": "M.2 is a small slot on the motherboard for NVMe SSDs. Each board has a set number of M.2 slots, and the compatibility check counts them.",
    "ddr5": "DDR5 is the newer, faster type of memory. AM5 boards and many new Intel boards use it. It does not fit DDR4 slots, and right now it costs about twice as much.",
    "ddr4": "DDR4 is the older type of memory. It is cheaper right now and works with AM4 boards and many LGA1700 boards. It does not fit DDR5 slots.",
    "socket": "The socket is where the processor sits on the motherboard. The processor and board must use the same socket, like AM5 with AM5 or LGA1700 with LGA1700.",
    "bios": "The BIOS is the motherboard's built-in software. Sometimes a board needs a BIOS update before it can run a newer processor.",
    "hdd": "A hard disk drive (HDD) stores files on spinning disks. It holds a lot for the money but is much slower than an SSD.",
    "ssd": "A solid state drive (SSD) has no moving parts, so Windows starts in seconds and apps open fast. Every TechByte build uses one for Windows.",
    "ram": "RAM, or memory, holds the programs you have open right now. More RAM lets you keep more open without slowing down. 16GB is the minimum we recommend, 32GB for editing, coding, and streaming.",
    "gpu": "The GPU, or graphics card, makes the picture. For games it matters more than anything else. For email and schoolwork, the graphics built into many processors are enough.",
    "cpu": "The CPU, or processor, is the brain of the computer. It runs every program. More cores help with editing and multitasking, and faster cores help with games.",
    "motherboard": "The motherboard is the main circuit board. Every part plugs into it, so it has to match the processor socket, memory type, and case size.",
    "power supply": "The power supply turns wall power into the power the parts use. It needs about 30 percent more watts than the parts use, plus the right cables for the graphics card.",
    "psu": "The PSU, or power supply, turns wall power into the power the parts use. It needs about 30 percent more watts than the parts use, plus the right cables for the graphics card.",
    "cooler": "A cooler pulls heat off the processor. Some processors come with one in the box. The ones that do not need a separate cooler, or they overheat.",
    "case": "The case holds everything. It has to fit the motherboard size, the length of the graphics card, the height of the cooler, and any hard drives.",
}


# Plain answers to common beginner questions. Each entry: (pattern, key). Dynamic ones are handled in _do_advice.
ADVICE = [
    (r"\b(how (do|to|can|would) (i |you |we )?(build|assemble|put together|install)|build (it|a pc|one) (myself|yourself|on my own)|put (it|this|everything) together|assembly guide|step.?by.?step)\b", "assemble"),
    (r"\b(amd|ryzen)\b.*\b(intel|core)\b|\b(intel|core)\b.*\b(amd|ryzen)\b", "amd_intel"),
    (r"\b(nvidia|geforce|rtx)\b.*\b(amd|radeon|rx)\b|\b(amd|radeon|rx)\b.*\b(nvidia|geforce|rtx)\b", "nvidia_amd"),
    (r"\b(is|are|would) \d+ ?gb( of)?( ram| memory)? (enough|good|ok|okay|fine)|how much (ram|memory)|(ram|memory) (do|should) i (need|get)", "ram_enough"),
    (r"\bhow (many|much) (watts|wattage|power)|what (size|wattage|kind of) (power supply|psu)|(power supply|psu) (size|wattage)|watts do i need", "watts"),
    (r"\b(do i (need|have to get)|should i get|is) (wi-?fi|wireless)|\bethernet\b|wi-?fi card", "wifi_need"),
    (r"\b(my |an |the )?(old|current|existing|own) (monitor|screen|display|tv)\b|use (a|my) tv|which monitor|what monitor", "monitor"),
    (r"\b(difference|diff|better|vs|versus)\b.*\b(ssd|hdd|hard drive)\b.*\b(ssd|hdd|hard drive)\b", "ssd_hdd"),
    (r"\b(windows|operating system|\bos\b|license key)\b", "windows"),
    (r"\b(prebuilt|pre-built|pre built|laptop|buy one already built|already built)\b", "prebuilt"),
    (r"\b(how long|how much time).*(build|take|last)", "time"),
    (r"\b(keyboard|mouse|headset|speakers|webcam|peripherals|accessories)\b", "peripherals"),
]
ADVICE_TEXT = {
    "assemble": "Building it yourself takes about 2 to 3 hours. Here is the order most builders use:\n1. Put the processor in the motherboard (match the gold triangle), then the cooler if it needs one.\n2. Click the memory sticks into the slots the board manual marks first.\n3. Screw the SSD into the M.2 slot.\n4. Put the motherboard in the case on its standoff screws.\n5. Mount the power supply, then plug in the 24-pin, CPU 8-pin, and graphics card cables.\n6. Slide the graphics card into the top long slot and screw it to the case.\n7. Connect the front panel wires (power button), turn it on, and install Windows from a USB stick.\nTip: build on a table, not carpet, and touch the metal case first to get rid of static.",
    "amd_intel": "Both are good right now, so let the budget pick. For gaming, AMD's X3D chips (like the Ryzen 7 9800X3D) are the fastest you can buy. For a cheap school or office PC, Intel's Core i5-14400 is a strong value because it has graphics built in. Tell me your budget and what the PC is for, and I will pick the best one for you.",
    "nvidia_amd": "Both make great graphics cards. Nvidia cards are a little better for streaming tools and AI apps. AMD cards often give more speed and more video memory for the money. I compare them by real gaming speed per dollar when I plan your build.",
    "ram_enough": "16GB is enough for school, office work, and most games. Get 32GB for video editing, streaming, programming, or if you keep lots of browser tabs open. 64GB is only for heavy 4K editing or big AI models.",
    "wifi_need": "Only if you cannot run an internet cable to the PC. A cable (ethernet) is faster and steadier. If the PC will sit far from the router, say \"add Wi-Fi\" and I will pick a motherboard with Wi-Fi built in. It costs about $20 to $30 more.",
    "monitor": "Yes, you can almost always use the monitor or TV you already have. Look at the back for the plug type. HDMI works with nearly everything, and DisplayPort is common on gaming monitors. I include the right cable in every build. If your monitor only has VGA (a blue plug with screws), you will need a $10 adapter.",
    "ssd_hdd": "An SSD (solid state drive) has no moving parts, so Windows starts in seconds and apps open fast. An HDD (hard disk drive) spins and is much slower, but holds a lot more for the money. Best of both: run Windows on an SSD and keep big files, like photos and videos, on an HDD.",
    "windows": "A new PC needs Windows. Windows 11 Home is $139 and fine for most people; Windows 11 Pro is $199 and adds business tools like BitLocker drive encryption. You can turn on \"Add Windows\" on the build sheet to include it in the total.",
    "prebuilt": "A prebuilt PC or laptop is easier, but you usually pay more for the same speed and get cheaper parts you cannot see, like the power supply. Building lets you pick every part and upgrade later. If you want a laptop, I am not the best help, because I only plan desktop builds.",
    "time": "Most first-time builders finish in 2 to 3 hours, plus about 30 minutes to install Windows. A well-built desktop usually lasts 5 to 7 years, and you can upgrade the graphics card or memory later to keep it going.",
    "peripherals": "My builds cover the computer itself plus the cable to your monitor. You will also need a keyboard and mouse. A basic set costs about $20 to $30, and any USB or wireless set works.",
}


class Jarvis:
    name = "Jarvis"

    def __init__(self, parts_json=None, knowledge_json=None):
        self.cat = Catalog(parts_json, knowledge_json)
        self.nb = NaiveBayes(TRAINING)
        self.kb = KnowledgeBase(self.cat.articles)
        self.reset()

    # ---------- memory ----------
    def reset(self):
        self.needs = planner.Needs()
        self.build = None
        self.issue = None
        self.turn = 0
        self.last_score = None

    def _pick(self, options):
        return options[self.turn % len(options)]

    def _m(self, n):
        return self.cat.money(n)

    # ---------- main entry ----------
    def respond(self, text):
        self.turn += 1
        text = (text or "").strip()
        if not text:
            return self._out("Go ahead, I am listening. Tell me what the computer is for, or what is going wrong.", START_CHIPS, "empty", 1.0, {})
        ents = extract(text, self.cat)
        intent, conf, known = self.nb.predict(text)
        intent = self._route(text, intent, conf, known, ents)
        handler = getattr(self, "_do_" + intent, self._do_unknown)
        reply, chips = handler(text, ents)
        return self._out(reply, chips, intent, conf, ents)

    def _route(self, text, intent, conf, known, ents):
        low = text.lower()
        parts = ents.get("parts", [])
        if re.fullmatch(r"\s*(start over|reset|restart|clear)\s*", low):
            return "reset"
        if re.fullmatch(r"\s*(hi|hey|hello|yo|sup|hiya|good (morning|afternoon|evening))( there)?( jarvis)?[!. ]*", low):
            return "greet"
        if re.fullmatch(r"\s*(thanks|thank you|thx|ty)( jarvis| so much)?[!. ]*", low):
            return "thanks"
        m = re.fullmatch(r"\s*\$?\s*(\d{3,5}|\d{1,2}(?:\.\d)?k)\s*(dollars|bucks|usd)?[!. ]*", low)
        if m:
            v = m.group(1)
            v = int(float(v[:-1]) * 1000) if v.endswith("k") else int(v)
            if 150 <= v <= 20000:
                ents["budget"] = v
                return "build"
        if self.build and re.search(r"\b(cheaper|less expensive|lower (the )?(cost|price)|save (some )?money|too expensive|too much money|cut (the )?cost|bring (it|the price) down)\b", low) and not parts:
            return "cheaper"
        if self.build and re.search(r"\b(better|upgrade|more powerful|faster|beef(ier)? (it )?up|stronger|step it up|best you can)\b", low) and not parts and not ents.get("budget"):
            return "better"
        if self.build and re.search(r"\b(total|how much (is|does|will) (it|this|that|the build|the pc|everything)( all)?( cost| come to)?)\b", low) and not parts:
            return "total"
        if re.search(r"\b(cheapest|lowest (cost|price)|as cheap as (possible|you can)|least expensive|bare minimum|tight budget)\b", low) and not ents.get("budget"):
            ents["cheapest"] = True
            return "build"
        if len(parts) == 1 and re.search(r"\b(good|worth|fast|decent|ok|okay|any good|bad)\b", low) and not ents.get("budget"):
            return "review"
        for pat, key in ADVICE:
            if re.search(pat, low) and not (key in ("amd_intel", "nvidia_amd") and len(parts) >= 2) and not (key == "windows" and intent in ("trouble", "files")):
                ents["advice"] = key
                return "advice"
        if self.issue and re.search(r"\b(still|didnt|did not|no luck|not working|same problem|didn't)\b", low):
            return "notfixed"
        if self.issue and re.search(r"\b(fixed|works now|it worked|solved|all good)\b", low):
            return "fixed"
        if (intent == "compare" or re.search(r"\b(vs|versus|compare|or the|which is better)\b", low)) and len(parts) >= 2:
            return "compare"
        if re.search(r"\b(summary|sum it up|full list|final build)\b", low) and self.build:
            return "summary"
        if intent == "compat" and not parts:
            return "compat_ask"
        compat_words = re.search(r"\b(work|works|fit|fits|compatible|use|using|with|put|swap|switch|instead|enough|go with|pair|add|change)\b", low)
        if parts and compat_words and intent not in ("trouble", "files", "info") and (len(parts) >= 2 or self.build):
            if not (ents.get("budget") and not self.build):
                return "compat"

        if intent == "price" and parts:
            return "price"
        if re.search(r"^\s*(what|whats|what's) (is|are|does) (a |an |the )?", low) or intent == "info":
            if any(k in low for k in INFO):
                return "info"
        if intent in ("trouble", "files") and conf > 0.3:
            return intent
        if intent in ("cheaper", "better", "why", "add") and self.build:
            if intent == "add" and not any(k in ents for k in ("wifi", "small", "quiet", "ram_gb", "more_ram", "tb", "more_storage", "res", "cpu_brand", "gpu_brand", "no_gpu", "monitors", "raid")):
                return "build"
            return intent
        if intent == "add" and not self.build:
            return "build"
        if self.build and ((ents.get("use") and ents["use"] != self.needs.get("use")) or ents.get("budget")) and intent not in ("trouble", "files", "compat", "price", "info", "compare"):
            if ents.get("use") and ents["use"] != self.needs.get("use"):
                keep = self.needs.get("budget") if not ents.get("budget") else None
                self.needs = planner.Needs()
                if keep:
                    self.needs["budget"] = keep
            return "build"
        need_keys = ("wifi", "small", "quiet", "ram_gb", "more_ram", "tb", "more_storage", "res", "cpu_brand", "gpu_brand", "no_gpu", "raid")
        if self.build and any(k in ents for k in need_keys) and intent not in ("trouble", "files"):
            return "add"
        if ents.get("budget") or ents.get("use"):
            if intent not in ("trouble", "files", "compat", "price", "info"):
                return "build"
        if intent in ("budget", "use"):
            return "build"
        if conf < 0.30 or known == 0:
            hits = self.kb.search(text)
            if hits and hits[0][0] > 0.45:
                return "files" if hits[0][1]["type"] == "files" else "trouble"
            return "unknown"
        return intent

    def _out(self, reply, chips, intent, conf, ents):
        b = None
        if self.build:
            b = dict(self.build)
            b["checks"] = compat.check(self.cat, [i["id"] for i in self.build["items"]], needs=self.needs)
        shown = {k: v for k, v in ents.items() if k != "uses" and v}
        return {"reply": reply, "chips": chips, "build": b, "intent": intent, "confidence": round(conf, 2), "entities": shown,
                "needs": {k: v for k, v in self.needs.items() if v}}

    # ---------- small talk ----------
    def _do_greet(self, text, e):
        return (self._pick(["Hey! I am Jarvis, TechByte's PC assistant. I can plan a full PC for any budget, check if parts work together, or help fix a computer problem. What are you working on?",
                            "Hi there, Jarvis here. Need a new PC, a parts check, or help with a problem?"]), START_CHIPS)

    def _do_thanks(self, text, e):
        return (self._pick(["Anytime. Anything else I can check for you?", "Glad I could help. Want me to tweak anything?"]), AFTER_CHIPS if self.build else START_CHIPS)

    def _do_bye(self, text, e):
        return ("Good luck with your build. Come back anytime, and remember to check today's prices before you buy.", START_CHIPS)

    def _do_identity(self, text, e):
        return ("I am Jarvis, TechByte's own AI assistant, built in Python by Kwinton McVay. I understand what you type with a classifier I trained on example questions, I plan builds by searching thousands of part combinations from our parts list, and I check every build with 14 compatibility rules. I only help with PC parts and computer support.", START_CHIPS)

    def _do_capability(self, text, e):
        return ("Here is what I can do:\n1. Plan a full PC for any use and any budget, like a $500 school PC or a $2,000 streaming rig.\n2. Check if parts work together, and offer a part that does if they do not.\n3. Explain any part in plain words.\n4. Walk you through fixing computer problems and file problems.\nTry: \"gaming PC around $1,200 with Wi-Fi\".", START_CHIPS)

    def _do_reset(self, text, e):
        self.reset()
        return ("Fresh start. What can I help you with?", START_CHIPS)

    def _do_where(self, text, e):
        chips = [["Find stores near me", "__stores__"]] + (AFTER_CHIPS[:4] if self.build else START_CHIPS[:3])
        return ("You can buy every part online from Newegg, Amazon, or B&H, and Best Buy carries common parts for same-day pickup. Tap \"Find stores near me\" and I will show computer stores on a map near you, plus a buy link for each part in your build.", chips)

    def _do_unknown(self, text, e):
        return ("I did not quite catch that. I can plan a PC, check if parts work together, explain parts, or help fix a problem. What would you like to do?", START_CHIPS)

    def _do_advice(self, text, e):
        key = e.get("advice")
        chips = AFTER_CHIPS if self.build else START_CHIPS
        if key == "watts":
            if self.build:
                by = compat.by_cat(self.cat, self._ids())
                need = compat.power_need(by)
                psu = by.get("psu")
                return ("Your build uses about {}W at full load. With a safe 30 percent extra, you want at least {}W, and the {} in your build gives {}W.".format(
                    need, compat._round50(need * compat.HEADROOM), psu["name"], psu["watts"]), chips)
            return ("Add up the processor and graphics card watts, add about 75W for everything else, then get a power supply about 30 percent bigger. Most office and school PCs need 450 to 550W, most gaming PCs 650 to 850W. Plan a build with me and I will size it exactly.", chips)
        return (ADVICE_TEXT[key], chips)

    def _do_total(self, text, e):
        b = self.build
        under = (b["budget"] or 0) - b["total"]
        extra = ""
        if b.get("budget"):
            extra = " That is {} {} your {} budget.".format(self._m(abs(under)), "under" if under >= 0 else "over", self._m(b["budget"]).replace(".00", ""))
        return ("The parts come to {} before tax.{} Add about 8.6 percent sales tax in Oklahoma City, and $139 if you need Windows 11 Home.".format(self._m(b["total"]), extra), AFTER_CHIPS)

    def _do_review(self, text, e):
        p = self.cat.get(e["parts"][0])
        c = p["cat"]
        if c == "gpu" and not p.get("builtin"):
            tier = lambda v: "excellent" if v >= 85 else "great" if v >= 70 else "good" if v >= 55 else "basic"
            msg = "The {} is {} for 1080p gaming, {} for 1440p, and {} for 4K. It has {}GB of video memory and costs {}.".format(
                p["name"], tier(p["p1080"]), tier(p["p1440"]), tier(p["p4k"]), p["vram"], self._m(p["price"]))
        elif c == "cpu":
            g, m = p["g"], p["m"]
            word = lambda v: "one of the best" if v >= 90 else "very good" if v >= 75 else "good" if v >= 55 else "fine for basic use"
            msg = "The {} is {} for gaming and {} for editing and multitasking. {} It costs {}.".format(
                p["name"], word(g), word(m), "It has graphics built in." if p.get("igpu") != "none" else "It needs a graphics card, because it has no built-in graphics.", self._m(p["price"]))
        else:
            msg = "The {}: {}. It costs {}.".format(p["name"], p["spec"], self._m(p["price"]))
        return (msg + " Want me to build a PC around it?", [["Build around it", "build me a pc with the " + p["name"]]] + (AFTER_CHIPS if self.build else START_CHIPS[:3]))

    # ---------- building ----------
    def _apply(self, e):
        changed = False
        for k in ("use", "budget", "res", "wifi", "small", "quiet", "ram_gb", "tb", "raid", "cpu_brand", "gpu_brand", "no_gpu"):
            if k in e and self.needs.get(k) != e[k]:
                self.needs[k] = e[k]
                changed = True
        if e.get("use") == "business":
            self.needs["raid"] = True
        if e.get("monitors") == 2 and not self.needs.get("use"):
            self.needs["use"] = "office"
        return changed

    def _do_build(self, text, e):
        self._apply(e)
        n = self.needs
        if e.get("cheapest") and not n.get("use"):
            n["cheapest"] = True
        if not n.get("use"):
            if n.get("budget"):
                return ("Got it, {} to spend. What will you mostly use this computer for?".format(self._m(n["budget"]).replace(".00", "")), USE_CHIPS)
            return (self._pick(["Happy to build you a PC. First, what will you mostly use it for?",
                                "Let's build it. What will this computer mostly be used for?"]), USE_CHIPS)
        label = planner.USES[n["use"]]["label"]
        if e.get("cheapest") or n.get("cheapest"):
            n.pop("cheapest", None)
            low = planner.cheapest_possible(self.cat, n)
            if low:
                n["budget"] = int(low[1]) + 1
        if not n.get("budget"):
            low = planner.cheapest_possible(self.cat, n)
            hint = " With today's prices, a new PC for that starts around {}.".format(self._m(low[1])) if low else ""
            chips = [[self._m(v).replace(".00", ""), "${}".format(v)] for v in self._budget_presets(low[1] if low else 600)]
            return ("Got it, a PC for {}. What is your budget for the computer itself?{}".format(label, hint), chips)
        return self._present(text)

    def _budget_presets(self, low):
        base = max(500, int(round(low / 50.0)) * 50)
        return [base, base + 300, base + 800]

    def _present(self, text=""):
        n = self.needs
        label = planner.USES[n["use"]]["label"]
        ids, total, s = planner.plan(self.cat, n, n["budget"])
        if ids is None:
            if total is None:
                return ("I could not find any build in our parts list that meets all of those needs together. Try removing one, like the small case or a brand preference.", USE_CHIPS[:4])
            over = total - n["budget"]
            cheapest = planner.cheapest_possible(self.cat, n)
            self._set_build(cheapest[0], "Lowest cost build for " + label, n["budget"])
            return ("Straight answer: with today's prices, the lowest cost new PC for {} that passes every check is {}, which is {} over your {} budget. Memory and graphics card prices are very high right now.\n\nI put that build on the sheet so you can see it. You could raise the budget, or drop a need like Wi-Fi or a graphics card to lower it.".format(
                label, self._m(total), self._m(over), self._m(n["budget"]).replace(".00", "")), AFTER_CHIPS)
        self.last_score = s
        self._set_build(ids, self._title(ids), n["budget"])
        lines = ["{}: {} ({})".format(self.cat.cats[self.cat.get(i)["cat"]], self.cat.get(i)["name"], self._m(self.cat.get(i)["price"])) for i in ids]
        under = n["budget"] - total
        opener = self._pick(["Here is what I would build for {} at {}:".format(label, self._m(n["budget"]).replace(".00", "")),
                             "For {} with a {} budget, this is my pick:".format(label, self._m(n["budget"]).replace(".00", "")),
                             "Okay, {} on {}. Here is the plan:".format(label, self._m(n["budget"]).replace(".00", ""))])
        msg = opener + "\n" + "\n".join("- " + l for l in lines)
        msg += "\n\nParts total: {}{}.".format(self._m(total), ", right at your budget" if under < 15 else ", {} under your budget".format(self._m(under)))
        msg += "\n\n" + self._headline(ids)
        up = planner.step_up(self.cat, n, total, s)
        if up and up[1] - total <= max(150, n["budget"] * 0.25):
            diff = [i for i in up[0] if i not in ids]
            if diff:
                msg += "\n\nIf you can stretch {} more, I would swap in the {}.".format(self._m(up[1] - total), " and ".join(self.cat.get(i)["name"] for i in diff[:2]))
        warn = [c for c in compat.check(self.cat, ids, needs=n) if c["status"] == "warn"]
        if warn:
            msg += "\n\nHeads up: " + warn[0]["text"]
        msg += "\n\nEvery part passed my compatibility checks. Prices were checked {} and move fast, so tap a part's price link before you buy.".format(self.cat.checked_label())
        return msg, AFTER_CHIPS

    def _title(self, ids):
        by = compat.by_cat(self.cat, ids)
        use = self.needs["use"]
        gpu = by["gpu"]
        names = {"gaming": "Gaming PC", "streaming": "Streaming PC", "creator": "Creator PC", "coding": "Developer PC", "ai": "AI Workstation",
                 "business": "Business PC", "school": "School PC", "home": "Family PC", "office": "Office PC", "everyday": "Everyday PC"}
        res = self.needs.get("res")
        tag = (" " + res) if res and use in ("gaming", "streaming") else ""
        return "{}{} ({})".format(names[use], tag, "built-in graphics" if gpu.get("builtin") else gpu["name"].replace("Nvidia ", "").replace("AMD Radeon ", "").replace("Intel ", ""))

    def _headline(self, ids):
        by = compat.by_cat(self.cat, ids)
        cpu, gpu, ram = by["cpu"], by["gpu"], by["ram"]
        use = self.needs["use"]
        if use in ("gaming", "streaming"):
            return "Most of the money goes to the {} because the graphics card matters most for games. The {} keeps up with it, and {}GB of memory is enough for today's games.".format(gpu["name"], cpu["name"], ram["gb"])
        if use in ("creator", "coding", "ai"):
            return "I put the money into the {} for more cores and {}GB of memory, because editing and coding use every bit of both.".format(cpu["name"], ram["gb"])
        if use == "business":
            return "The key part is the RAID 1 mirror: every file is saved on two drives, so one dead drive will not cost you your records. Add Windows 11 Pro and a battery backup for a business."
        if gpu.get("builtin"):
            return "The {} has graphics built in, so you skip a graphics card and put the savings into memory and a fast SSD.".format(cpu["name"])
        return "Every part was picked to fit what you need and work together."

    def _set_build(self, ids, title, budget):
        self.build = {"title": title, "use": self.needs.get("use"), "use_label": planner.USES[self.needs.get("use") or "everyday"]["label"],
                      "budget": budget, "items": [{"id": i, "why": self.why(i, ids)} for i in ids],
                      "total": sum(self.cat.get(i)["price"] for i in ids)}

    def _ids(self):
        return [i["id"] for i in self.build["items"]] if self.build else []

    def _do_cheaper(self, text, e):
        total = self.build["total"]
        old = self.needs.get("budget")
        self.needs["budget"] = total - 1
        ids, t, s = planner.plan(self.cat, self.needs, total - 1)
        if ids is None:
            self.needs["budget"] = old
            return ("This is already the lowest cost build I can make for {} that passes every check. You could drop a need, like Wi-Fi or 32GB of memory, to go lower.".format(self.build["use_label"]), AFTER_CHIPS)
        msg, chips = self._present()
        return ("Trimmed it down. " + msg, chips)

    def _do_better(self, text, e):
        total = self.build["total"]
        self.needs["budget"] = int(max(total + 150, total * 1.2))
        msg, chips = self._present()
        return ("Stepping it up to about {}. ".format(self._m(self.needs["budget"]).replace(".00", "")) + msg, chips)

    def _do_add(self, text, e):
        if e.get("more_ram"):
            cur = compat.by_cat(self.cat, self._ids())["ram"]["gb"]
            e["ram_gb"] = 64 if cur >= 32 else 32
        if e.get("more_storage"):
            cur = compat.by_cat(self.cat, self._ids())["ssd"]["tb"]
            e["tb"] = 2 if cur < 2 else 4
        names = {"wifi": "Wi-Fi", "small": "a smaller case", "quiet": "quieter parts", "ram_gb": "{}GB of memory", "tb": "{}TB of storage", "raid": "a mirrored file backup drive",
                 "res": "{} gaming", "cpu_brand": "an {} processor", "gpu_brand": "an {} graphics card", "no_gpu": "built-in graphics only"}
        said = [v.format(e[k]) if "{}" in v else v for k, v in names.items() if e.get(k)]
        self._apply(e)
        if not self.needs.get("budget"):
            self.needs["budget"] = self.build["total"]
        ids, t, s = planner.plan(self.cat, self.needs, self.needs["budget"])
        if ids is None and t:
            self.needs["budget"] = t
        msg, chips = self._present()
        return (("Done, I added {}. ".format(" and ".join(said)) if said else "Done, I updated the build. ") + msg, chips)

    def _do_why(self, text, e):
        lines = ["{}: {}\n   {}".format(self.cat.cats[self.cat.get(i["id"])["cat"]], self.cat.get(i["id"])["name"], i["why"]) for i in self.build["items"]]
        return ("Here is my thinking, part by part:\n" + "\n".join(lines), AFTER_CHIPS)

    def _do_summary(self, text, e):
        b = self.build
        lines = ["{}. {}: {}, {}\n   Why: {}".format(n + 1, self.cat.cats[self.cat.get(i["id"])["cat"]], self.cat.get(i["id"])["name"], self._m(self.cat.get(i["id"])["price"]), i["why"]) for n, i in enumerate(b["items"])]
        checks = compat.check(self.cat, self._ids(), needs=self.needs)
        bad = [c for c in checks if c["status"] == "fail"]
        return ("Build summary: {}\nFor {}.\n\n{}\n\nParts total: {}. Compatibility: {}.\nPrices checked {}. Check today's price before you buy.".format(
            b["title"], b["use_label"], "\n".join(lines), self._m(b["total"]),
            "{} problem(s) to fix".format(len(bad)) if bad else "all {} checks passed".format(len(checks)), self.cat.checked_label()), [["Open the Summary screen", "__open_summary__"]] + AFTER_CHIPS[1:])

    # ---------- parts questions ----------
    def _do_compat(self, text, e):
        req, seen_c = [], set()
        for p in e.get("parts", []):
            c = self.cat.get(p)["cat"]
            if c not in seen_c:
                seen_c.add(c)
                req.append(p)
        base = self._ids()
        req_cats = [self.cat.get(p)["cat"] for p in req]
        combined = [i for i in base if self.cat.get(i)["cat"] not in req_cats] + req
        res = compat.check(self.cat, combined, partial=True, needs=self.needs)
        by = compat.by_cat(self.cat, combined)
        if by.get("psu") and by.get("gpu") and not by["gpu"].get("builtin") and not by.get("cpu"):
            need = by["gpu"]["watts"] + 120 + compat.BASE_WATTS
            if by["psu"]["watts"] < need * compat.HEADROOM:
                res = [r for r in res if r["key"] != "watts"]
                res.append({"key": "watts", "label": "Power supply is strong enough", "cats": ["psu", "gpu"], "status": "fail",
                            "text": "With a typical processor (about 120 watts), the parts use up to about {} watts. The {} watt supply is too small, so the PC could shut off in a game. Use at least {} watts.".format(need, by["psu"]["watts"], compat._round50(need * compat.HEADROOM))})
        mine = [r for r in res if any(c in req_cats for c in r["cats"])]
        fails = [r for r in mine if r["status"] == "fail"]
        names = " and ".join(self.cat.get(p)["name"] for p in req)
        if fails:
            out = ["No, that will not work."]
            offers, seen = [], set()
            for f in fails:
                out.append(f["text"])
                if f["key"] in ("watts", "connector"):
                    order = ["psu"]
                elif f["key"] == "cooler":
                    order = ["cooler"]
                else:
                    order = sorted(f["cats"], key=lambda c: 0 if c not in req_cats else 1)
                    order += [c for c in f["cats"] if c in req_cats and c not in order]
                for c in order:
                    if c in seen or len(offers) >= 2:
                        continue
                    alt = "cool_pa120se" if c == "cooler" else compat.suggest_fix(self.cat, combined, f, c)
                    if c == "psu" and f["key"] == "watts" and not by.get("cpu"):
                        need = by["gpu"]["watts"] + 120 + compat.BASE_WATTS
                        fits = sorted((p["price"], pid) for pid, p in self.cat.of("psu") if p["watts"] >= need * compat.HEADROOM and (p.get("pin16") or not by["gpu"].get("pin16")) and p["pins8"] >= by["gpu"]["pins8"])
                        alt = fits[0][1] if fits else alt
                    if not alt:
                        continue
                    seen.add(c)
                    cur = next((i for i in combined if self.cat.get(i)["cat"] == c), None)
                    others = [self.cat.get(i)["name"] for i in combined if self.cat.get(i)["cat"] in f["cats"] and self.cat.get(i)["cat"] != c]
                    if cur:
                        offers.append("Instead of the {}, use the {} ({}). It works with the {}.".format(self.cat.get(cur)["name"], self.cat.get(alt)["name"], self._m(self.cat.get(alt)["price"]), " and ".join(others) or "rest of the build"))
                    else:
                        offers.append("Add the {} ({}).".format(self.cat.get(alt)["name"], self._m(self.cat.get(alt)["price"])))
            if offers:
                out.append("Here is what does work:\n- " + "\n- ".join(offers))
            return ("\n\n".join(out), AFTER_CHIPS if self.build else START_CHIPS)
        warns = [r for r in mine if r["status"] == "warn"]
        ok_text = " ".join(r["text"] for r in mine if r["status"] == "ok")
        if base and all(p in base for p in req):
            msg = "Yes, and your build already uses the {}. {}".format(names, ok_text)
        elif base:
            full = compat.check(self.cat, combined, needs=self.needs)
            if not compat.problems(full):
                self.build["items"] = [{"id": i, "why": self.why(i, combined)} for i in combined]
                self.build["total"] = sum(self.cat.get(i)["price"] for i in combined)
                self.build["title"] = self.build["title"].split(" + ")[0] + " + your changes"
                msg = "Yes, the {} work{} with the rest of your build. {}\n\nI swapped {} onto the build sheet. New parts total: {}.".format(
                    names, "" if len(req) > 1 else "s", ok_text, "them" if len(req) > 1 else "it", self._m(self.build["total"]))
            else:
                msg = "Those parts work with each other, but the full build would have a problem: {}".format(compat.problems(full)[0]["text"])
        else:
            msg = "Yes, the {} work together. {}".format(names, ok_text) if mine else "Those parts do not connect to each other directly, so there is nothing to clash. Give me a full build and I can check everything."
            msg += "\n\nWant a full build around them? Tell me what the PC is for and your budget."
        if warns:
            msg += "\n\nOne thing to know: " + warns[0]["text"]
        return (msg, AFTER_CHIPS if self.build else START_CHIPS)

    def _do_compat_ask(self, text, e):
        return ("Which parts should I check? Name them, like \"Ryzen 5 9600X with a B650 board\" or \"RTX 5070 with a 650W power supply\".", START_CHIPS)

    def _do_price(self, text, e):
        lines = [self.cat.price_line(p) for p in e["parts"]]
        return ("\n".join(lines) + "\n\nPrices this year change week to week, so use the price link on each part to check today's number.", AFTER_CHIPS if self.build else START_CHIPS)

    def _do_compare(self, text, e):
        a, b = [self.cat.get(p) for p in e["parts"][:2]]
        if a["cat"] != b["cat"]:
            return ("Those are different kinds of parts ({} and {}), so they do not compete. Want me to check if they work together instead?".format(self.cat.cats[a["cat"]].lower(), self.cat.cats[b["cat"]].lower()), START_CHIPS)
        if a["cat"] == "gpu":
            key, what = ("p1440", "1440p gaming") if "1440" in text else ("p1080", "1080p gaming")
        elif a["cat"] == "cpu":
            key, what = ("g", "gaming") if re.search(r"gam", text.lower()) else ("m", "multitasking and editing")
        else:
            return ("{}: {} ({}).\n{}: {} ({}).\nThe cheaper one does the job unless you need what the other adds.".format(a["name"], a["spec"], self._m(a["price"]), b["name"], b["spec"], self._m(b["price"])), START_CHIPS)
        fa, fb = a[key], b[key]
        win, lose = (a, b) if fa >= fb else (b, a)
        pct = abs(fa - fb) / max(1, min(fa, fb)) * 100
        val = "better value" if (win[key] / win["price"]) >= (lose[key] / lose["price"]) else "faster, but the other is better value"
        return ("For {}, the {} is about {:.0f}% faster than the {}. Prices: {} vs {}. The {} is the {}.".format(
            what, win["name"], pct, lose["name"], self._m(win["price"]), self._m(lose["price"]), win["name"], val), START_CHIPS)

    def _do_info(self, text, e):
        low = text.lower()
        for k in sorted(INFO, key=len, reverse=True):
            if re.search(r"(?<![a-z])" + re.escape(k) + r"(?![a-z])", low):
                return (INFO[k], START_CHIPS if not self.build else AFTER_CHIPS)
        if e.get("parts"):
            p = self.cat.get(e["parts"][0])
            return ("{}: {}. Price: {} ({}, {}).".format(p["name"], p["spec"], self._m(p["price"]), p["src"], p["date"]), START_CHIPS)
        return self._do_unknown(text, e)

    # ---------- support ----------
    def _do_trouble(self, text, e, kind="hardware"):
        hits = self.kb.search(text, kind)
        if not hits:
            hits = self.kb.search(text)
        if not hits:
            if kind == "files":
                return ("I can help with files. Did you delete something, lose track of a file, need a backup, or is a file not opening?", [["Deleted a file", "I deleted a file"], ["Can't find a file", "I can't find a file"], ["Back up", "how do I back up my files"], ["File won't open", "a file won't open"]])
            return ("Sorry it is acting up. What is it doing? For example: will not turn on, black screen, very slow, or shuts off by itself.", [["Won't turn on", "my pc won't turn on"], ["Black screen", "the screen is black"], ["Very slow", "my computer is slow"], ["Shuts off", "my pc shuts off by itself"]])
        top = hits[0][0]
        self.issue = {"hits": [h[1] for h in hits if h[0] >= top * 0.6], "idx": 0}
        return (self._article(hits[0][1]), ISSUE_CHIPS)

    def _do_files(self, text, e):
        return self._do_trouble(text, e, "files")

    def _article(self, a, lead=None):
        msg = (lead or self._pick(["This sounds like: {}.", "Let's fix it. It sounds like: {}.", "I think this is: {}."]).format(a["title"]))
        msg += "\n\nTry these in order:\n" + "\n".join("{}. {}".format(i + 1, s) for i, s in enumerate(a["steps"]))
        rep = a.get("replace")
        if rep and self.cat.get(rep["part"]):
            p = self.cat.get(rep["part"])
            msg += "\n\nIf that does not fix it: {} From our parts list: {}, {}.".format(rep["note"], p["name"], self._m(p["price"]))
        if a.get("open"):
            msg += "\n\nSafety first: shut down and unplug the PC before you open the case."
        return msg

    def _do_fixed(self, text, e):
        self.issue = None
        return ("Nice, glad that worked! Anything else I can help with?", START_CHIPS)

    def _do_notfixed(self, text, e):
        if not self.issue:
            return self._do_unknown(text, e)
        self.issue["idx"] += 1
        if self.issue["idx"] < len(self.issue["hits"]):
            return (self._article(self.issue["hits"][self.issue["idx"]], "Thanks for trying that. The next most likely cause is: {}.".format(self.issue["hits"][self.issue["idx"]]["title"])), ISSUE_CHIPS)
        self.issue = None
        return ("Thanks for trying those steps. This one needs a TechByte technician to look at it in person. If you smell burning, see smoke, or the device got wet, unplug it and stop using it.", START_CHIPS)

    # ---------- explanations ----------
    def why(self, pid, ids):
        p = self.cat.get(pid)
        by = compat.by_cat(self.cat, ids)
        use = self.needs.get("use") or "everyday"
        label = planner.USES[use]["label"]
        c = p["cat"]
        if c == "cpu":
            cores = p["spec"].split(",")[0]
            if use in ("gaming", "streaming"):
                lead = "One of the fastest gaming chips you can buy." if p["g"] >= 90 else ("Fast in games for the money." if p["g"] >= 70 else "Good enough for games at this budget, where the graphics card matters more.")
            elif use in ("creator", "coding", "ai"):
                lead = "More cores finish exports and code builds faster." if p["m"] >= 70 else "Solid multitasking for the price."
            else:
                lead = "Plenty of speed for {}.".format(label.split(":")[0])
            vid = " Its built-in graphics run the screen, so you skip a graphics card." if by.get("gpu") and by["gpu"].get("builtin") else ""
            cool = " A cooler comes in the box." if p["cooler"] else " It needs a separate cooler, which is in the build."
            return "{} It has {}.{}{}".format(lead, cores, vid, cool)
        if c == "board":
            s = "Matches the {} socket and takes {} memory. It is {} size and has {} M.2 slot{} for fast SSDs.".format(
                p["socket"], p["mem"], "micro ATX" if p["size"] == "mATX" else "full ATX", compat.num(p["m2"]), "s" if p["m2"] > 1 else "")
            if p["wifi"]:
                s += " Wi-Fi is built in."
            return s
        if c == "ram":
            need = {"gaming": "is enough for today's games", "creator": "keeps big video and photo files smooth", "coding": "runs your editor, browser, and test tools at once",
                    "streaming": "lets you game and stream at the same time", "ai": "holds large models and data"}.get(use, "handles lots of browser tabs and apps at once")
            s = "{}GB {}. It is {}, which this board takes, and two sticks run faster than one.".format(p["gb"], need, p["mem"])
            if p["mem"] == "DDR5":
                s += " DDR5 prices are very high right now, so this is one of the bigger costs."
            return s
        if c == "ssd":
            size = {0.5: "512GB", 1: "1TB", 2: "2TB", 4: "4TB"}[p["tb"]]
            role = {"gaming": "Games load much faster from an SSD.", "streaming": "Games and recordings load fast.", "creator": "Big project files open fast.",
                    "business": "Windows and programs live here. The business files go on the mirrored drives."}.get(use, "The PC starts in seconds and apps open fast.")
            return "SSD, not a hard drive (HDD): an SSD has no moving parts. {} {} of space. A hard drive holds more for the money but is much slower, so we only use them for extra file storage.".format(role, size)
        if c == "raid":
            what = "hard drives (HDD), which hold the most for the money" if p["iface"] == "SATA" else "SSDs, which are fast and use the board's M.2 slots"
            return "RAID 1 mirror with two {}. Every file is saved on both drives at once, so if one fails, the other still has everything and work keeps going. Set it up in the motherboard's RAID setting or with Windows Storage Spaces. RAID 1 is not a backup, so keep a cloud copy too.".format(what)
        if c == "gpu":
            if p.get("builtin"):
                return "The processor has graphics built in, so there is no card to buy. Plug the monitor into the motherboard."
            res = self.needs.get("res") or "1080p"
            return "{} This is where most of a {} budget should go. It has {}GB of video memory, which helps at {}.".format(p["spec"].split(",")[0] + ".", "gaming" if use in ("gaming", "streaming") else "graphics", p["vram"], res)
        if c == "psu":
            need = compat.power_need(by) if by.get("cpu") else 0
            s = "The parts use up to about {} watts. This {} watt supply leaves safe room".format(need, p["watts"])
            g = by.get("gpu")
            if g and not g.get("builtin"):
                s += " and has the {} the graphics card needs".format("16-pin cable" if g.get("pin16") else "{} 8-pin cable{}".format(compat.num(g["pins8"]), "s" if g["pins8"] > 1 else ""))
            return s + "."
        if c == "case":
            s = "Fits the {} motherboard".format("micro ATX" if by.get("board", {}).get("size") == "mATX" else "ATX")
            g = by.get("gpu")
            if g and not g.get("builtin"):
                s += " and graphics cards up to {} mm".format(p["gpu_max"])
            if by.get("raid") and by["raid"].get("bays35"):
                s += ", with {} bays for the hard drives".format(compat.num(p["bays35"]))
            return s + ". " + p["spec"].split(".")[0] + "."
        if c == "cooler":
            return "The processor has no cooler in the box. This quiet air cooler is 155 mm tall, fits the {} socket, and fits under the case's side panel.".format(by["cpu"]["socket"])
        if c == "cable":
            if p["port"] == "DisplayPort":
                return "DisplayPort supports the high refresh rates (144Hz and up) gaming monitors use. Plug it into the graphics card, not the motherboard, or the screen stays black."
            g = by.get("gpu")
            where = "graphics card" if g and not g.get("builtin") else "motherboard, because the picture comes from the processor's built-in graphics"
            return "HDMI works with almost every monitor and TV and carries picture and sound in one cable. Plug it into the {}.".format(where)
        return p["spec"]
