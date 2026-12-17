"""Language understanding for Tekvix.

1. Intent: a Multinomial Naive Bayes classifier, trained when Tekvix starts on the example sentences below.
   It uses single words and word pairs, with add-one smoothing.
2. Entities: budget, uses, screen resolution, Wi-Fi, small case, quiet, memory and storage sizes,
   brand preferences, "cannot lose files", and any parts from the parts list named in the message.
"""
import math
import re

TRAINING = {
    "greet": ["hi", "hi tekvix", "hey tekvix", "hello", "hey there", "good morning", "yo tekvix", "hello tekvix how are you", "whats up", "good afternoon"],
    "thanks": ["thanks", "thank you", "thanks tekvix", "appreciate it", "awesome thank you", "that helps a lot", "perfect thanks"],
    "bye": ["bye", "goodbye", "see you later", "that is all", "im done", "have a good day"],
    "identity": ["who are you", "what are you", "are you a robot", "are you chatgpt", "are you an ai", "who made you", "what is your name", "who built you"],
    "capability": ["what can you do", "how can you help", "help", "what do you do", "what are your features", "how does this work"],
    "build": ["i need a new pc", "build me a computer", "i want a gaming pc", "recommend a pc build", "i need a computer for school",
              "build a pc for video editing", "i want to build a computer", "can you make me a build", "i need a computer for my business",
              "pc for streaming", "i want a pc for programming", "computer for my kid", "i need a work computer", "what pc should i get",
              "budget gaming build", "i want a new computer", "help me pick parts", "make me a 500 dollar pc", "i need a pc for photoshop",
              "a pc to run ai models", "family computer for homework and movies", "i need a cheap computer", "parts list for a gaming rig",
              "spec out a pc for me", "what parts should i buy", "i want to play fortnite", "computer for office work", "build for my small business"],
    "budget": ["500", "around 1000 dollars", "my budget is 800", "i can spend 1200", "about 1500", "under 700", "2k", "no more than 900 dollars",
               "i have 600 to spend", "budget 2000", "maybe 1100 bucks", "up to 2500"],
    "use": ["gaming", "school", "video editing", "for work", "streaming", "programming", "coding", "office work", "my business", "just browsing",
            "for my mom", "homework", "games and school", "photo editing", "machine learning", "everyday stuff", "web and email"],
    "compat": ["can i use ddr4 with this board", "will this cpu fit that motherboard", "is the 9070 xt compatible with a 550w power supply",
               "do these parts work together", "can i put an rtx 5070 in it", "will a b650 board work with an i5", "is ddr5 ok with h610",
               "can i swap the gpu to a 5060", "does the 7800x3d fit the b550 board", "will that case fit the graphics card", "can i add a 2tb ssd",
               "check if these are compatible", "would a 650w psu be enough for a 5070"],
    "cheaper": ["make it cheaper", "too expensive", "can you lower the price", "something less expensive", "cut the cost", "thats too much money",
                "cheaper option", "save me some money", "reduce the price", "bring the total down"],
    "better": ["step it up", "make it faster", "upgrade it", "i want something better", "more powerful", "spend a little more", "go higher end",
               "beef it up", "better graphics", "what if i spend more"],
    "add": ["add wifi", "i need wifi", "make it smaller", "more storage", "i need more ram", "make it quiet", "i want 32gb of ram", "add a 2tb drive",
            "i need two monitors", "i want an nvidia card", "i prefer amd", "use intel", "no graphics card", "i want 1440p", "4k gaming please"],
    "why": ["why did you pick these", "why these parts", "explain the build", "why this processor", "why that graphics card", "explain your choices",
            "why so much memory", "why an ssd"],
    "summary": ["show the build summary", "summary", "give me the full list", "list everything", "sum it up", "final build", "whats the total"],
    "price": ["how much is the rtx 5070", "price of the 9800x3d", "what does the kingston nv3 cost", "how much does ram cost right now",
              "is the 9070 xt expensive", "what is the price of a b650 board", "cost of the i3"],
    "info": ["what is ram", "what does a gpu do", "what is an ssd", "what is a motherboard", "explain what a power supply does", "what is raid",
             "what is the difference between hdd and ssd", "what is ddr5", "what does the processor do", "what is a socket"],
    "compare": ["compare the 9070 xt and the 5070", "which is better 7800x3d or 9800x3d", "5060 vs 9060 xt", "difference between i5 14400 and ryzen 5 9600x",
                "should i get the 5070 or the 9070"],
    "where": ["where can i buy these", "where do i buy parts", "which store", "is there a store near me", "micro center", "where to order"],
    "trouble": ["my pc wont turn on", "the screen is black", "my computer is slow", "it keeps crashing", "blue screen", "my pc shuts off",
                "computer is making noise", "no internet", "printer wont print", "my pc beeps", "usb not working", "wifi keeps dropping",
                "my computer is broken", "my pc has a problem", "fan is loud", "the drive is clicking"],
    "files": ["i deleted a file", "how do i back up my files", "i cant find my file", "a file wont open", "move files to new pc", "access denied",
              "ransomware", "my files are locked", "organize my files", "zip a folder", "help with my files", "we cannot lose our files"],
    "fixed": ["that fixed it", "it works now", "it worked", "problem solved", "all good now", "fixed"],
    "notfixed": ["still not working", "that didnt work", "no luck", "still broken", "same problem", "did not help"],
    "reset": ["start over", "reset", "new conversation", "forget that", "lets start again", "clear"],
}

STOP = set("a an the to of and or for is are be it i me my we our you your this that these those with on in at do does can will would should please just so".split())


def tokens(text):
    t = text.lower().replace("’", "'")
    t = re.sub(r"'", "", t)
    t = re.sub(r"[^a-z0-9.$ -]+", " ", t)
    words = [w for w in t.replace("-", " ").split() if w]
    return words


def features(text):
    w = tokens(text)
    nums = ["<num>" if re.fullmatch(r"\$?\d[\d,.]*k?", x) else x for x in w]
    content = [x for x in nums if x not in STOP] or nums
    return content + [a + "_" + b for a, b in zip(nums, nums[1:])]


class NaiveBayes:
    def __init__(self, data):
        self.counts, self.totals, self.docs, self.vocab = {}, {}, {}, set()
        n = 0
        for label, examples in data.items():
            c = self.counts.setdefault(label, {})
            for ex in examples:
                n += 1
                self.docs[label] = self.docs.get(label, 0) + 1
                for f in features(ex):
                    c[f] = c.get(f, 0) + 1
                    self.vocab.add(f)
            self.totals[label] = sum(c.values())
        self.n = n

    def learn(self, text, label):
        """Add one new example, so Tekvix understands that wording next time."""
        if label not in self.counts:
            return False
        c = self.counts[label]
        self.docs[label] += 1
        self.n += 1
        for f in features(text):
            c[f] = c.get(f, 0) + 1
            self.vocab.add(f)
        self.totals[label] = sum(c.values())
        return True

    def predict(self, text):
        fs = [f for f in features(text) if f in self.vocab]
        v = len(self.vocab)
        scores = {}
        for label in self.counts:
            s = math.log(self.docs[label] / self.n)
            for f in fs:
                s += math.log((self.counts[label].get(f, 0) + 1) / (self.totals[label] + v))
            scores[label] = s
        top = max(scores.values())
        exp = {k: math.exp(s - top) for k, s in scores.items()}
        z = sum(exp.values())
        probs = sorted(((v2 / z, k) for k, v2 in exp.items()), reverse=True)
        known = len(fs)
        return probs[0][1], probs[0][0], known


USE_WORDS = [
    ("ai", r"\b(ai|machine learning|ml|llm|local models?|stable diffusion|ai models?)\b"),
    ("creator", r"\b(video editing|edit videos?|editing|premiere|davinci|photoshop|photo editing|lightroom|3d|blender|render|content creat\w*|youtube videos)\b"),
    ("streaming", r"\b(stream|streaming|twitch|obs)\b"),
    ("gaming", r"\b(gam(e|es|er|ing)|fortnite|valorant|minecraft|roblox|call of duty|cod|fps|esports|apex|gta|cyberpunk|1440p|4k gaming|rig)\b"),
    ("coding", r"\b(coding|code|programming|developer|software|python|visual studio|compile|web dev)\b"),
    ("business", r"\b(business|my shop|store|employees?|staff|clients?|front desk|quickbooks|invoic\w*|office manager|dental|clinic|llc|company|cannot lose|cant lose|can not lose)\b"),
    ("school", r"\b(school|student|homework|college|class|essays?)\b"),
    ("home", r"\b(family|kids?|movies|photos|household|grandma|grandpa|parents)\b"),
    ("office", r"\b(office|work computer|spreadsheets?|excel|word|zoom|teams|emails?|for work|for my job|work from home|wfh|remote work)\b"),
    ("everyday", r"\b(browsing|everyday|basic|simple|web|youtube|netflix|facebook|general use|nothing fancy)\b"),
]


def extract(text, catalog=None):
    low = " " + text.lower().replace("’", "'").replace("'", "") + " "
    e = {}
    uses = [u for u, rx in USE_WORDS if re.search(rx, low)]
    if "streaming" in uses and "gaming" in uses:
        uses.remove("gaming")
    if uses:
        e["use"] = uses[0]
        e["uses"] = uses
    b = budget(text)
    if b:
        e["budget"] = b
    if re.search(r"\b(4k|2160p)\b", low):
        e["res"] = "4k"
    elif re.search(r"\b(1440p|1440|2k monitor|qhd)\b", low):
        e["res"] = "1440p"
    elif re.search(r"\b(1080p|1080|full hd)\b", low):
        e["res"] = "1080p"
    if re.search(r"\b(wifi|wi fi|wi-fi|wireless)\b", low) and not re.search(r"\b(no wifi|without wifi|dont need wifi)\b", low):
        e["wifi"] = True
    if re.search(r"\b(small|compact|tiny|little|mini)\b(?! (business|office|shop|company))", low):
        e["small"] = True
    if re.search(r"\b(quiet|silent|low noise)\b", low):
        e["quiet"] = True
    m = re.search(r"\b(16|32|64)\s?gb\b", low)
    if m and re.search(r"\b(ram|memory)\b", low):
        e["ram_gb"] = int(m.group(1))
    elif re.search(r"\bmore (ram|memory)\b", low):
        e["more_ram"] = True
    m = re.search(r"\b(1|2|4)\s?tb\b", low)
    if m:
        e["tb"] = int(m.group(1))
    elif re.search(r"\bmore (storage|space)\b", low):
        e["more_storage"] = True
    if re.search(r"\b(cannot lose|cant lose|can not lose|dont want to lose|never lose|raid|mirror|backup drives?)\b", low):
        e["raid"] = True
    m = re.search(r"\b(two|2|three|3|four|4|dual)\s+(?:(?:[0-9]+\s?tb|nvme|m\.?2|pcie|gen\s?[345]|ssd)\s+)*(?:nvme|m\.?2)\s*(?:ssds?|drives?|sticks?)?\b|\b(two|2|three|3|four|4)\s+(?:nvme|m\.?2)?\s*ssds?\b", low)
    if m:
        w = (m.group(1) or m.group(2))
        e["m2_count"] = {"two": 2, "dual": 2, "three": 3, "four": 4}.get(w, None) or int(w)
    # What the budget has to cover besides the parts
    if re.search(r"\b(with|include|includes|including|plus|and|also|add|need)\s+(a\s+|the\s+)?(windows|operating system|os)\b|\bwindows (included|too|as well)\b", low):
        e["with_os"] = True
    if re.search(r"\b(with|include|includes|including|plus|and|also|add|need)\s+(a\s+|the\s+)?(monitor|screen|display)\b|\bmonitor (included|too|as well)\b", low):
        e["with_monitor"] = True
    if re.search(r"\b(including|include|with|after|plus)\s+(sales\s+)?tax\b|\btax(es)? included\b|\bout the door\b", low):
        e["with_tax"] = True
    if re.search(r"\b(two|2|dual) monitors?\b", low):
        e["monitors"] = 2
    if re.search(r"\bno (graphics card|gpu|video card)\b|without a (graphics card|gpu)", low):
        e["no_gpu"] = True
    if re.search(r"\b(prefer|want|use|go) (an? )?(amd|ryzen)\b|\bamd (cpu|processor|build)\b", low):
        e["cpu_brand"] = "amd"
    elif re.search(r"\b(prefer|want|use|go) (an? )?intel\b|\bintel (cpu|processor|build)\b", low):
        e["cpu_brand"] = "intel"
    if re.search(r"\b(nvidia|geforce|rtx)\b", low) and re.search(r"\b(want|prefer|need|use)\b", low):
        e["gpu_brand"] = "nvidia"
    elif re.search(r"\b(radeon)\b", low) and re.search(r"\b(want|prefer|need|use)\b", low):
        e["gpu_brand"] = "amd"
    if catalog is not None:
        e["parts"] = parts_in(text, catalog)
        if e.get("budget") and e["parts"]:
            names = " ".join(catalog.get(p)["name"].lower() for p in e["parts"])
            if str(e["budget"]) in names and "$" not in text:
                del e["budget"]
    return e


def budget(text):
    t = text.replace(",", "")
    m = re.search(r"\$\s*(\d{3,5})(?!\d)", t)
    if m:
        return int(m.group(1))
    m = re.search(r"\$\s*(\d+(?:\.\d+)?)\s*k\b", t, re.I)  # "$4k", "$1.5k" is always money
    if m and float(m.group(1)) < 20:
        return int(float(m.group(1)) * 1000)
    m = re.search(r"\b(\d+(?:\.\d+)?)\s*k\b(?!\s*(gaming|monitor|resolution))", t, re.I)
    # a bare "4k" is a screen resolution ("gaming pc for 4k") unless it is clearly money ("$4k", "under 4k", "4k budget")
    if m and m.group(1) == "4" and not (re.search(r"\$\s*4\s*k\b", t, re.I)
            or re.search(r"\b(budget|under|around|about|up to|max|maximum|spend|spending|no more than|less than|below|roughly)\s+(of\s+)?\$?\s*4\s*k\b", t, re.I)
            or re.search(r"\b4\s*k\s*(budget|dollars?|bucks|usd|or less|max|to spend)\b", t, re.I)):
        m = None
    if m:
        v = float(m.group(1))
        return int(v * 1000) if v < 20 else None
    talk = (re.search(r"\b(budget|dollars?|bucks|spend|around|about|under|up to|max|maximum|no more than|price|cost|grand|for|at)\b", t, re.I)
            or re.search(r"\b(make it|bump it|raise it|go up to|change it to|how about|what about|try)\s+\$?\s*\d{3,5}\b", t, re.I)
            or re.fullmatch(r"\s*\d{3,5}\s*", t)
            or re.search(r"\b(pc|computer|build|rig|desktop|gaming|school|office|editing|streaming|coding|business)\b", t, re.I))
    if not talk:
        return None
    clean = re.sub(r"\b(?=[a-z0-9-]*[a-z])(?=[a-z0-9-]*\d)[a-z0-9-]+\b", " ", t, flags=re.I)
    clean = re.sub(r"\b\d{3,5}\s+(x3d|xt|ti|gre|watts?|w|gb|tb|mhz|hz|va|mm)\b", " ", clean, flags=re.I)
    m = re.search(r"\b(\d{3,5})\b", clean)
    if m:
        v = int(m.group(1))
        return v if 250 <= v <= 20000 else None
    return None


def _aliases(name):
    n = name.lower()
    out = set()
    core = re.sub(r"\(.*?\)", "", n).strip()
    out.add(core)
    for pre in ("intel core ", "amd ryzen ", "nvidia ", "amd radeon ", "intel arc ", "msi ", "gigabyte ", "kingston ", "samsung ", "patriot ", "corsair ", "thermalright ", "cooler master ", "montech ", "super flower "):
        if core.startswith(pre):
            out.add(core[len(pre):])
    m = re.search(r"\b(i[3579]-\d{5}f?|\d{4}x3d|\d{4}x|\d{4}g|rtx \d{4}( ti)?|rx \d{4}( xt| gre)?|b\d{3}|[abhz]\d{3}m?|nv3|990 evo plus|990 pro|p300|q300l|tg3|rm850e|a\d{3}bn)\b", core)
    if m:
        out.add(m.group(1))
    g = re.search(r"\b(?:rtx|rx|arc) (\w?\d{3,4}(?: ti| xt| gre)?)\b", core)
    if g:
        out.add(g.group(1))
    return [a for a in out if len(a) >= 3]


def parts_in(text, catalog):
    low = " " + re.sub(r"\s+", " ", text.lower().replace("-", " ")) + " "
    extra = {
        "ram_d4_16": ["ddr4"], "ram_d5_16": ["ddr5"], "ram_d5_32": ["32gb ddr5"], "ram_d4_32": ["32gb ddr4"],
        "cable_hdmi": ["hdmi"], "cable_dp": ["displayport", "display port"], "cable_usbc": ["usb c", "usbc"],
        "gpu_igpu": ["built in graphics", "integrated graphics", "onboard graphics"],
        "psu_a550bn": ["550w", "550 watt"], "psu_a650bn": ["650w", "650 watt"], "psu_rm850e": ["850w", "850 watt"], "psu_leadex1000": ["1000w", "1000 watt"],
        "gpu_5060ti8": ["5060 ti"], "gpu_9060xt8": ["9060 xt"], "gpu_9070xt": ["9070 xt", "9070xt"], "gpu_5070ti": ["5070 ti"],
        "mb_b650m_gp": ["b650m"], "mb_b650_elite": ["b650"], "mb_b850_tomahawk": ["b850"], "mb_h610m_g": ["h610", "h610m"], "mb_a520m_k": ["a520", "a520m"], "mb_b550m_vdh": ["b550", "b550m"],
        "ssd_nv3_2tb": ["2tb ssd", "2tb nvme"], "ssd_nv3_1tb": ["1tb ssd", "1tb nvme", "nvme ssd"],
        "raid_hdd4": ["raid", "raid 1"],
        "cpu_i3_14100": ["i3", "i3 14100"], "cpu_i5_14400": ["i5", "i5 14400"], "cpu_r5_7600x": ["7600x"],
    }
    found = []
    for pid, p in catalog.parts.items():
        names = set(a.replace("-", " ") for a in _aliases(p["name"])) | set(extra.get(pid, []))
        for a in names:
            rx = r"(?<![a-z0-9])" + re.escape(a) + r"(?![a-z0-9])"
            for mm in re.finditer(rx, low):
                found.append((len(a), mm.start(), mm.end(), pid))
    found.sort(key=lambda f: (-f[0], f[1]))
    taken, out = [], []
    for ln, st, en, pid in found:
        if any(st < e2 and en > s2 for s2, e2 in taken) or pid in [o[1] for o in out]:
            continue
        taken.append((st, en))
        out.append((st, pid))
    return [pid for st, pid in sorted(out)]
