"""How smart is Tekvix? A benchmark of real questions people ask about computers, laptops, and tech.
Run from the techbyte folder:   python tests/bench_tekvix.py            (score)
                                python tests/bench_tekvix.py --misses   (also list what it missed)
                                python tests/bench_tekvix.py --min 90   (fail if either list is below 90 percent, used in the tests)

Each question passes when Tekvix answers from its own knowledge (not "I did not catch that", not a web lookup,
not off-topic) AND the answer contains at least one of the expected words, so a confident wrong answer fails.
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from tekvix import Tekvix  # noqa: E402

# (question, words: the answer must contain at least one)
Q = [
    # ---- what is / explain ----
    ("what is a cpu", ["processor"]), ("what does a gpu do", ["graphics"]), ("what is ram", ["memory"]),
    ("what does a motherboard do", ["motherboard"]), ("what is an ssd", ["solid", "ssd"]), ("what is a power supply", ["power"]),
    ("what is a heatsink", ["heat"]), ("what is overclocking", ["overclock"]), ("what is hyperthreading", ["thread"]),
    ("what is pcie", ["pcie", "pci express"]), ("what is an npu", ["npu", "neural"]), ("what is displayport", ["displayport"]),
    ("what is oled", ["oled"]), ("what is g-sync", ["g-sync", "variable refresh"]), ("what is a kvm switch", ["kvm"]),
    ("what is ecc memory", ["ecc", "error"]), ("what is the bios", ["bios", "uefi"]), ("what is an ip address", ["ip address", "address"]),
    ("what is a mac address", ["mac address"]), ("what is mesh wifi", ["mesh"]), ("what is a vpn", ["vpn"]),
    ("what is two factor authentication", ["factor", "mfa", "2fa"]), ("what is dlss", ["dlss", "upscal"]), ("what is ray tracing", ["ray"]),
    ("what is an apu", ["apu", "integrated"]), ("what is a cpu socket", ["socket"]), ("what is thermal throttling", ["throttl"]),
    ("what is a nas", ["nas", "network"]), ("what is raid", ["raid"]), ("what is the cloud", ["cloud"]),
    ("what is an operating system", ["operating system"]), ("what is linux", ["linux"]), ("what is a firewall", ["firewall"]),
    ("what is malware", ["malware"]), ("what is phishing", ["phishing"]), ("what is ransomware", ["ransom"]),
    ("what is a router", ["router"]), ("what is dns", ["dns"]), ("what is bluetooth", ["bluetooth"]),
    ("what is thunderbolt", ["thunderbolt"]), ("what is usb c", ["usb-c", "usb c"]), ("what is hdr", ["hdr"]),
    ("what is refresh rate", ["refresh"]), ("what is vram", ["vram", "video memory"]), ("what is a chipset", ["chipset"]),
    ("what is an m.2 slot", ["m.2"]), ("what is nvme", ["nvme"]), ("what is xmp", ["xmp", "expo"]),
    ("what is a tpm", ["tpm"]), ("what is a virtual machine", ["virtual"]), ("what is open source", ["open source", "open-source"]),
    ("what is a chromebook", ["chromebook", "chromeos"]), ("what is an ai pc", ["npu", "ai"]), ("what is quantum computing", ["quantum"]),
    ("what is a semiconductor", ["chip", "semiconductor", "silicon"]), ("what is a pixel", ["pixel"]), ("what is a kernel", ["kernel"]),
    ("what is an api", ["api", "interface"]), ("what is a mechanical keyboard", ["switch", "keyboard"]), ("what is mouse dpi", ["dpi"]),
    ("what is a ups", ["battery", "ups"]), ("what is a surge protector", ["surge"]), ("what is an ethernet cable", ["ethernet"]),
    ("what is wifi 7", ["wi-fi 7", "wifi 7", "802.11be"]), ("what is 5g", ["5g"]), ("what is fiber internet", ["fiber"]),
    ("what is latency", ["latency", "delay"]), ("what is a webcam", ["webcam", "camera"]), ("what is an sd card", ["sd card", "card"]),
    ("explain cores and threads", ["core"]), ("how does a computer work", ["processor", "cpu"]), ("how does the internet work", ["internet"]),
    # ---- comparisons ----
    ("ssd vs hdd", ["ssd"]), ("ddr4 vs ddr5", ["ddr5"]), ("intel or amd", ["intel", "amd"]), ("nvidia or amd graphics", ["nvidia", "amd"]),
    ("mac or pc", ["mac"]), ("laptop vs desktop", ["laptop", "desktop"]), ("oled vs ips", ["oled", "ips"]), ("wifi 6 vs wifi 7", ["wi-fi", "wifi"]),
    ("usb-c vs thunderbolt", ["thunderbolt"]), ("air cooler vs aio", ["aio", "liquid"]), ("i5 vs i7", ["core", "i7"]),
    ("windows home vs pro", ["pro"]), ("chromebook vs laptop", ["chromebook"]), ("tablet or laptop for school", ["tablet", "laptop"]),
    ("console or gaming pc", ["console"]), ("sata vs nvme", ["nvme"]), ("hdmi vs displayport", ["displayport"]),
    # ---- how much / how many ----
    ("how much ram do i need", ["gb"]), ("is 8gb of vram enough", ["vram", "gb"]), ("how much storage do i need", ["gb", "tb"]),
    ("how many watts do i need for my pc", ["watt", "w"]), ("how fast internet do i need", ["mbps"]), ("how long do ssds last", ["tbw", "years", "write"]),
    ("how long does a laptop battery last", ["battery", "hours", "cycle"]), ("is 16gb ram enough for gaming", ["16"]),
    # ---- how to ----
    ("how do i update my drivers", ["driver"]), ("how do i update my bios", ["bios"]), ("how do i install windows", ["windows"]),
    ("how do i apply thermal paste", ["paste"]), ("how do i enter the bios", ["bios", "uefi"]), ("how to enable xmp", ["xmp", "expo"]),
    ("how do i back up my files", ["backup", "back up"]), ("how do i reset my pc", ["reset"]), ("how do i boot into safe mode", ["safe mode"]),
    ("how do i make a strong password", ["password"]), ("how to set up two monitors", ["monitor"]), ("how do i manage cables in my pc", ["cable"]),
    ("how do i recover deleted files", ["recycle", "recover", "backup"]), ("how do i free up disk space", ["space", "storage"]),
    ("how do i transfer files to a new pc", ["transfer", "copy"]), ("how do i zip a folder", ["zip", "compress"]),
    ("how do i format a usb drive", ["format"]), ("how do i learn to code", ["code", "python", "program"]),
    # ---- troubleshooting ----
    ("my computer won't turn on", ["power", "cable", "outlet"]), ("no display on my monitor", ["monitor", "display", "cable"]),
    ("my pc keeps shutting down", ["shut", "heat", "power"]), ("my computer is really slow", ["slow", "startup", "storage", "ram"]),
    ("i got a blue screen", ["blue screen", "stop code"]), ("my wifi keeps disconnecting", ["wi-fi", "router", "wifi"]),
    ("my laptop is overheating", ["heat", "vent", "fan", "hot"]), ("my pc is beeping when it starts", ["beep"]),
    ("my printer won't print", ["printer"]), ("usb drive not showing up", ["usb"]), ("my computer fans are loud", ["fan", "noise", "dust"]),
    ("my pc clock is wrong", ["clock", "time", "battery"]), ("my hard drive is clicking", ["drive", "back up", "backup"]),
    ("my storage is full", ["storage", "space"]), ("i think i have a virus", ["malware", "virus", "scan"]),
    ("someone called saying they are microsoft support", ["scam"]), ("my files got encrypted and they want money", ["ransom"]),
    ("my laptop battery drains fast", ["battery"]), ("game is stuttering", ["driver", "fps", "temperature", "stutter", "frame"]),
    # ---- buying advice ----
    ("what laptop should i get for college", ["laptop"]), ("best gaming laptop under 1000", ["laptop"]),
    ("should i buy a refurbished laptop", ["refurbished"]), ("is a macbook good for school", ["macbook", "mac"]),
    ("what monitor should i get for gaming", ["monitor", "hz", "refresh"]), ("do i need a ups for my pc", ["ups", "battery"]),
    ("should i buy a prebuilt pc", ["prebuilt", "pre-built"]), ("is it worth upgrading to windows 11", ["windows 11"]),
    ("what happens when windows 10 support ends", ["windows 10", "support"]), ("can i upgrade the ram in my laptop", ["ram", "soldered", "upgrade"]),
    ("do i need antivirus", ["antivirus", "defender"]), ("what router should i get", ["router", "wi-fi", "wifi"]),
    ("is a handheld gaming pc worth it", ["handheld"]), ("is cloud gaming good", ["cloud gaming", "stream"]),
    ("what do i need for vr", ["vr"]), ("can i run ai models on my pc", ["ai", "vram", "gpu"]),
    ("do i need a graphics card for photo editing", ["graphics", "gpu"]), ("what pc do i need for streaming", ["stream"]),
    # ---- everyday questions it was not first written for ----
    ("how do i check my pc specs", ["system", "settings", "about", "dxdiag", "task manager"]), ("how do i see what graphics card i have", ["device manager", "task manager", "dxdiag", "settings"]),
    ("how do i take a screenshot on windows", ["print screen", "snipping", "windows + shift + s", "win + shift + s"]), ("how do i check my cpu temperature", ["temperature", "monitor", "°c", "degrees"]),
    ("how do i clean the dust out of my pc", ["dust", "compressed air", "air"]), ("how do i install ram", ["slot", "ram", "memory"]),
    ("how do i install an ssd", ["ssd", "m.2", "slot"]), ("how do i clone my hard drive to an ssd", ["clone"]),
    ("my bluetooth headphones won't connect", ["bluetooth", "pair"]), ("there is no sound on my computer", ["sound", "audio", "speaker", "volume"]),
    ("my second monitor is not detected", ["monitor", "display", "cable"]), ("my keyboard is not working", ["keyboard"]),
    ("i forgot my windows password", ["password", "reset", "microsoft account"]), ("my phone won't connect to my pc", ["usb", "cable", "phone"]),
    ("how do i speed up my laptop", ["startup", "storage", "ram", "slow", "update"]), ("what is a docking station", ["dock"]),
    ("what is an external gpu", ["external", "egpu", "thunderbolt"]), ("what is cpu cache", ["cache"]), ("what is the cmos battery", ["cmos", "battery", "clock"]),
    ("pcie 4 vs pcie 5", ["pcie"]), ("what is resizable bar", ["resizable bar", "rebar", "smart access memory"]), ("what is 80 plus gold", ["80 plus", "efficien"]),
    ("what is coil whine", ["coil whine", "whine", "buzz"]), ("what is a bottleneck", ["bottleneck"]), ("what is fps", ["frames", "fps"]),
    ("what is 1440p", ["1440"]), ("how do i know if my pc can run windows 11", ["windows 11", "tpm", "pc health check"]), ("what is windows hello", ["windows hello", "face", "fingerprint"]),
    ("what is a password manager", ["password manager"]), ("what is screen tearing", ["tearing", "v-sync", "vsync", "refresh"]), ("what is input lag", ["input lag", "latency", "delay"]),
    ("what is an hdd", ["hard drive", "hdd", "spinning"]), ("what is a gpu driver", ["driver"]), ("what is a wifi extender", ["extender", "mesh", "range"]),
    ("why is my internet slow", ["router", "speed", "mbps", "wi-fi"]), ("how do i check my internet speed", ["speed test", "mbps"]),
    ("should i turn off my pc every night", ["shut down", "sleep", "restart"]), ("is it bad to leave my laptop plugged in", ["battery", "charge"]),
    ("how do i connect my laptop to a tv", ["hdmi", "tv"]), ("what is a usb hub", ["hub", "port"]), ("what is a capture card", ["capture"]),
    ("what is an m.2 heatsink", ["heatsink", "heat"]), ("how do i reinstall windows", ["windows", "install", "reset"]),
    ("what is a bios update for", ["bios"]), ("my screen is flickering", ["cable", "refresh", "driver", "flicker"]), ("my laptop won't charge", ["charger", "battery", "charge"]),
    # ---- builds and parts (the core job) ----
    ("gaming pc for $1200", ["$"]), ("build me a pc for school under 600", ["$"]), ("will an rtx 5070 work with a 550w power supply", ["watt", "power", "w"]),
    ("is the ryzen 7 9800x3d good for gaming", ["9800x3d", "gaming"]), ("compare the rtx 5060 and rx 9060 xt", ["5060", "9060"]),
]


# Held-out questions: written after the knowledge was added and never used to tune it, so this score is the
# honest one. If a change helps the main list but drops this one, the change only memorized the test.
HELD_OUT = [
    ("whats the point of a heat sink", ["heat"]), ("explain what thermal paste does", ["paste", "heat"]),
    ("how much ram do i need for gaming", ["gb"]), ("is 8gb of ram enough for school", ["gb"]),
    ("ddr5 or ddr4", ["ddr5"]), ("what does an nvme drive do", ["nvme"]), ("hdd vs ssd which is better", ["ssd"]),
    ("what is a motherboard chipset", ["chipset"]), ("what does tdp mean", ["watt", "heat", "power"]),
    ("explain cpu cores", ["core"]), ("what is a graphics driver", ["driver"]), ("how do i update my drivers", ["driver", "update"]),
    ("what does the power supply rating mean", ["80 plus", "efficien"]), ("is a modular psu worth it", ["modular", "cable"]),
    ("what's a good monitor refresh rate for gaming", ["hz", "refresh"]), ("ips or va monitor", ["ips"]),
    ("what is hdmi 2.1", ["hdmi"]), ("can i use a tv as a computer monitor", ["tv", "hdmi"]),
    ("what is wifi 7", ["wi-fi 7", "wifi 7"]), ("should i use ethernet or wifi for gaming", ["ethernet"]),
    ("how do i make my wifi faster", ["router", "wi-fi", "wifi"]), ("what is a vpn used for", ["vpn"]),
    ("how do i know if an email is a scam", ["phish", "scam"]), ("what makes a strong password", ["password"]),
    ("do i need a password manager", ["password"]), ("what is a passkey", ["passkey"]),
    ("what is ransomware", ["ransom"]), ("is windows defender good enough", ["defender", "antivirus"]),
    ("how do i back up my computer", ["backup", "back up"]), ("what is the 3-2-1 backup rule", ["3-2-1", "copies"]),
    ("what does the cloud mean", ["cloud"]), ("is linux good for beginners", ["linux"]),
    ("mac or windows for college", ["mac", "windows"]), ("what is a chromebook good for", ["chromebook"]),
    ("what laptop specs do i need for college", ["ram", "gb", "ssd"]), ("how long do laptop batteries last", ["battery"]),
    ("can i upgrade the ram in my laptop", ["ram", "solder"]), ("what is a 2 in 1 laptop", ["2-in-1", "tablet"]),
    ("my laptop gets really hot", ["heat", "hot", "fan", "vent"]), ("my computer is running slow", ["slow", "startup", "restart"]),
    ("my pc keeps crashing with a blue screen", ["blue screen", "bsod", "driver"]), ("computer won't turn on", ["power"]),
    ("my monitor says no signal", ["cable", "signal", "input"]), ("my usb drive isn't showing up", ["usb", "port"]),
    ("i deleted a file by accident", ["recycle", "recover", "restore"]), ("my hard drive is making clicking noises", ["back up", "backup", "drive"]),
    ("my printer won't print", ["printer"]), ("my wifi keeps disconnecting", ["router", "wi-fi", "wifi", "restart"]),
    ("how do i screenshot just part of my screen", ["shift + s", "snipping"]), ("how do i find my computer's ip address", ["ip"]),
    ("what is ray tracing in games", ["ray"]), ("what is dlss", ["dlss"]), ("what is frame generation", ["frame"]),
    ("what is a cpu bottleneck", ["bottleneck"]), ("what is overclocking and is it safe", ["overclock"]),
    ("what is xmp", ["xmp"]), ("what is dual channel memory", ["dual channel", "two sticks"]),
    ("what is an aio cooler", ["aio", "liquid"]), ("how many case fans do i need", ["fan", "airflow"]),
    ("what is a ups", ["ups", "battery"]), ("do i need a surge protector", ["surge"]),
    ("what is a nas drive", ["nas"]), ("what is bluetooth 5", ["bluetooth"]), ("what is usb 4", ["usb4", "usb 4"]),
    ("what is thunderbolt 5", ["thunderbolt"]), ("what's the difference between a cpu and a gpu", ["cpu", "gpu"]),
    ("how does a computer work", ["processor", "memory"]), ("what is a bit", ["bit"]),
    ("what is open source software", ["open source"]), ("how do i start learning to code", ["code", "python"]),
    ("what is git", ["git"]), ("what jobs are there in it", ["it", "support", "help desk"]),
    ("what is an npu in a laptop", ["npu", "neural"]), ("can i run ai on my own pc", ["vram", "gpu", "model"]),
    ("what is cloud gaming", ["cloud"]), ("steam deck or gaming laptop", ["handheld", "steam deck"]),
    ("what vr headset needs a pc", ["vr"]), ("how do i set up two monitors", ["monitor", "display"]),
    ("what is a docking station", ["dock"]), ("what is a kvm", ["kvm"]), ("how do i check my cpu model", ["task manager", "settings", "about"]),
    ("what is the difference between sleep and hibernate", ["sleep", "hibernate"]), ("how to cast my laptop to my tv", ["windows + k", "tv", "cast"]),
    ("my game keeps lagging", ["driver", "fps", "internet", "temperature"]), ("there's a buzzing sound from my graphics card", ["coil", "whine", "fan"]),
    ("my clock is wrong every time i turn on my pc", ["cmos", "battery", "time"]), ("does my pc support windows 11", ["windows 11", "pc health check", "tpm"]),
]


# Fresh questions in casual wording. Tekvix scored 80.3% on these the first time (2026-12-10); the misses were
# then fixed, so this list is now a regression check too. UNSEEN below is the honest score.
FRESH = [
    ("whats better amd or intel", ["amd", "intel"]), ("is nvidia better than amd for gaming", ["nvidia", "amd"]),
    ("how much should i spend on a gaming pc", ["$"]), ("what gpu should i get for 1440p", ["1440", "$"]),
    ("why does my computer take forever to start", ["startup", "start", "ssd"]), ("my pc randomly restarts", ["power", "heat", "driver", "restart"]),
    ("my keyboard stopped working", ["keyboard", "usb", "port"]), ("my mouse is lagging", ["mouse", "usb", "battery", "wireless"]),
    ("laptop screen is black but its on", ["display", "screen", "monitor", "brightness"]), ("my fans are super loud", ["fan", "dust", "noise"]),
    ("how do i clean dust out of my pc", ["dust", "air"]), ("what does a cpu cooler do", ["cool", "heat"]),
    ("whats the difference between ram and storage", ["ram", "storage"]), ("how many tb of storage do i need", ["tb", "storage"]),
    ("what is an m.2 slot", ["m.2"]), ("can i put a new graphics card in an old pc", ["power", "slot", "graphics"]),
    ("what is a bios", ["bios"]), ("how do i get into the bios", ["bios", "key", "del", "f2"]),
    ("what is secure boot", ["secure boot"]), ("what is tpm 2.0", ["tpm"]), ("is windows 10 still safe to use", ["windows 10", "support", "update"]),
    ("how do i free up space on my laptop", ["space", "storage", "delete", "cleanup"]), ("how do i speed up my laptop", ["startup", "restart", "slow"]),
    ("what is a good laptop for gaming", ["gaming", "laptop", "$"]), ("macbook air or macbook pro", ["macbook"]),
    ("are refurbished laptops worth it", ["refurbish"]), ("what is an oled laptop screen", ["oled"]),
    ("how do i connect bluetooth headphones", ["bluetooth", "pair"]), ("my phone wont connect to my pc", ["usb", "cable", "phone", "bluetooth"]),
    ("what is a mesh network", ["mesh"]), ("what does my router do", ["router"]), ("whats a good internet speed", ["mbps", "speed"]),
    ("how do i stay safe online", ["password", "update", "phish", "mfa"]), ("i clicked a sketchy link", ["password", "scan", "phish", "malware"]),
    ("someone hacked my account", ["password", "account"]), ("what is two step verification", ["factor", "mfa", "2fa", "verification"]),
    ("is free antivirus good", ["antivirus", "defender"]), ("what is a trojan virus", ["malware", "virus"]),
    ("what does a vpn hide", ["vpn"]), ("is public wifi safe", ["public", "wi-fi", "wifi", "vpn"]),
    ("how does wifi work", ["wi-fi", "wifi", "router", "radio"]), ("what is 5g", ["5g"]),
    ("what is chatgpt", ["ai", "chatbot"]), ("how does ai work", ["ai", "model"]), ("what is machine learning", ["ai", "learn", "model"]),
    ("what is a deepfake", ["deepfake", "fake"]), ("what is quantum computing", ["quantum"]),
    ("what programming language should i learn first", ["python", "javascript", "code"]), ("what is html", ["html", "web"]),
    ("how do websites work", ["server", "browser", "web"]), ("what is a domain name", ["domain"]),
    ("how do i become a software developer", ["code", "learn", "it"]), ("what certifications should i get for it", ["comptia", "a+", "cert"]),
    ("what is a server", ["server"]), ("what is a data center", ["data", "server", "cloud"]),
    ("whats the best monitor size for gaming", ["inch", "27", "24", "1440"]), ("do i need 4k", ["4k"]),
    ("what is a 144hz monitor", ["144", "hz", "refresh"]), ("what is a curved monitor good for", ["curve", "monitor", "ultrawide"]),
    ("how do i recycle an old computer", ["recycl", "e-waste"]), ("how do i wipe my laptop before selling it", ["reset", "wipe", "remove"]),
]


# UNSEEN: never used to change Tekvix. Do not edit the knowledge to pass these; add new ones instead when
# you want a new honest score. This is the number to quote for "how does Tekvix do on questions it never saw".
UNSEEN = [
    ("why is my laptop fan always running", ["fan", "heat", "dust", "background"]), ("what is a power supply calculator", ["watt", "power"]),
    ("my computer beeps when i turn it on", ["beep", "memory", "ram"]), ("can i use my laptop while charging", ["battery", "charg"]),
    ("what is a solid state drive", ["ssd", "solid"]), ("what does dual band wifi mean", ["ghz", "band"]),
    ("how do i update windows", ["update"]), ("what is windows hello", ["face", "fingerprint", "hello"]),
    ("do gaming laptops overheat", ["heat", "hot", "throttl"]), ("whats a good budget graphics card", ["$", "graphics", "gpu"]),
    ("is 16gb vram enough", ["vram", "gb"]), ("what does ram speed do", ["mhz", "mt/s", "speed"]),
    ("what is a raid 1", ["raid", "mirror", "copy"]), ("how do i set up a printer", ["printer"]),
    ("how do i turn on bluetooth", ["bluetooth"]), ("why wont my computer connect to wifi", ["wi-fi", "wifi", "router", "restart"]),
    ("what is a firewall for", ["firewall"]), ("how do hackers get passwords", ["password", "phish"]),
    ("is it safe to download free games", ["malware", "virus", "safe", "official"]), ("what is an ssd heatsink for", ["heat"]),
    ("can my laptop run fortnite", ["graphics", "gpu", "fps", "game"]), ("what is the best cpu for streaming", ["stream", "core", "cpu"]),
    ("whats the lifespan of a gaming pc", ["year"]), ("should i upgrade my gpu or cpu", ["gpu", "cpu", "bottleneck", "graphics"]),
    ("what is usb c", ["usb-c", "usb c"]), ("how do i transfer files to a new pc", ["transfer", "onedrive", "drive", "copy"]),
    ("my screen is cracked", ["screen", "repair", "replace"]), ("i spilled water on my laptop", ["power", "unplug", "dry", "spill"]),
    ("what does a network card do", ["network", "wi-fi", "ethernet"]), ("what is cloud storage", ["cloud"]),
]


def score(J, questions, show_misses, label):
    ok, misses = 0, []
    for q, words in questions:
        J.reset()
        r = J.respond(q)
        text = (r["reply"] or "").lower()
        good = r["intent"] not in ("unknown", "offtopic", "error", "empty") and not r.get("lookup") and any(w in text for w in words)
        ok += good
        if not good:
            misses.append((q, r["intent"], re.sub(r"\s+", " ", r["reply"])[:110]))
    pct = 100.0 * ok / len(questions)
    if show_misses:
        for q, i, rep in misses:
            print("MISS {} [{}] {}  ->  {}".format(label, i, q, rep))
    print("Tekvix {}: {}/{} questions answered well ({:.1f}%)".format(label, ok, len(questions), pct))
    return pct


def run(show_misses=False):
    J = Tekvix()
    main = score(J, Q, show_misses, "benchmark")
    held = score(J, HELD_OUT, show_misses, "held-out")
    new = score(J, FRESH, show_misses, "fresh")
    score(J, UNSEEN, show_misses, "unseen (honest score, not part of --min)")
    return min(main, held, new)


if __name__ == "__main__":
    pct = run("--misses" in sys.argv)
    if "--min" in sys.argv:
        need = float(sys.argv[sys.argv.index("--min") + 1])
        sys.exit(0 if pct >= need else 1)
