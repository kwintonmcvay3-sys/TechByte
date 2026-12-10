"""A big bank of real-world tech questions, split in two by a fixed hash:
  DEV  - used to find and fix weak spots
  TEST - never looked at while changing Tekvix; its score is the honest "questions it has never seen" number.
Each question passes when Tekvix answers from its own notes (no "I did not catch that", no web lookup) and the
answer contains at least one expected word, so a confident wrong answer fails.

  python tests/bank_tekvix.py            scores both halves
  python tests/bank_tekvix.py --dev      also lists DEV misses (never prints TEST misses)
  python tests/bank_tekvix.py --min 95   fails if TEST is below 95 percent (used in CI)
"""
import hashlib
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))

BANK = [
    # ---------- parts and how computers work ----------
    ("what does the processor do", ["processor", "cpu", "instructions"]), ("what is a cpu core", ["core"]),
    ("what is clock speed", ["ghz", "clock"]), ("what is cpu cache", ["cache"]), ("what is a gpu", ["graphics"]),
    ("what is vram", ["vram", "video memory", "graphics memory"]), ("what is ram used for", ["memory", "ram"]),
    ("what is the difference between ram and rom", ["rom", "read-only", "read only"]), ("what is virtual memory", ["virtual memory", "page file", "paging"]),
    ("what is a motherboard", ["motherboard"]), ("what is a chipset", ["chipset"]), ("what is a cpu socket", ["socket"]),
    ("what is am5", ["am5", "socket"]), ("what is lga 1851", ["1851", "socket", "intel"]), ("what is a power supply unit", ["power supply", "psu"]),
    ("what does 80 plus bronze mean", ["80 plus", "efficien"]), ("what is a modular power supply", ["modular"]),
    ("what is a hard drive", ["hard drive", "hdd", "disk"]), ("what is an nvme ssd", ["nvme"]), ("what is sata", ["sata"]),
    ("what is an m.2 drive", ["m.2"]), ("what is a case fan for", ["fan", "air"]), ("what is liquid cooling", ["liquid", "aio", "pump"]),
    ("what is thermal paste for", ["paste", "heat"]), ("what is a heat pipe", ["heat"]), ("what is a bios chip", ["bios", "firmware"]),
    ("what is uefi", ["uefi"]), ("what is firmware", ["firmware"]), ("what is a driver on a computer", ["driver"]),
    ("what is an operating system for", ["operating system"]), ("what is a sound card", ["sound", "audio"]),
    ("what is a network adapter", ["network", "wi-fi", "ethernet"]), ("what is a capture card", ["capture"]),
    ("what is a pcie riser", ["riser", "pcie"]), ("what is an expansion card", ["expansion", "pcie", "card"]),
    ("what is a form factor", ["atx", "form factor"]), ("what is micro atx", ["micro-atx", "micro atx", "matx"]),
    ("what is mini itx", ["itx"]), ("what is an e-atx case", ["atx"]), ("what is a binary number", ["binary", "0", "1"]),
    ("what is a transistor", ["transistor", "switch"]), ("what is a nanometer process node", ["nm", "nanometer", "transistor"]),
    ("what is an soc", ["soc", "system on a chip"]), ("what is an arm processor", ["arm"]), ("what is x86", ["x86"]),
    ("what is hyper threading", ["thread"]), ("what is turbo boost", ["boost", "turbo"]), ("what is undervolting", ["undervolt", "voltage"]),
    ("what is a benchmark", ["benchmark"]), ("what is a teraflop", ["flop", "tflop"]), ("what is ddr5", ["ddr5"]),
    ("what is cl in ram", ["cl", "latency", "cas"]), ("what is ecc ram", ["ecc", "error"]), ("what is lpddr5", ["lpddr", "laptop", "solder"]),
    ("what is a raid array", ["raid"]), ("what is a nas", ["nas", "network"]), ("what is a usb hub", ["hub"]),
    ("what is a docking station", ["dock"]), ("what is a kvm switch", ["kvm"]), ("what is an optical drive", ["optical", "dvd", "disc"]),
    # ---------- monitors, peripherals, audio ----------
    ("what is refresh rate", ["hz", "refresh"]), ("what is response time on a monitor", ["response time", "ms"]),
    ("what is an ips panel", ["ips"]), ("what is oled", ["oled"]), ("what is mini led", ["mini led", "mini-led"]),
    ("what is hdr", ["hdr"]), ("what is g-sync", ["g-sync", "variable refresh", "vrr"]), ("what is freesync", ["freesync", "variable refresh", "vrr"]),
    ("what is an ultrawide monitor", ["ultrawide", "21:9"]), ("what is aspect ratio", ["aspect ratio", "16:9"]),
    ("what is ppi", ["ppi", "pixel density", "pixels per inch"]), ("what is a dead pixel", ["dead pixel", "pixel"]),
    ("what is displayport", ["displayport"]), ("what is hdmi", ["hdmi"]), ("what is a mechanical keyboard", ["mechanical", "switch"]),
    ("what are keyboard switches", ["switch"]), ("what is mouse polling rate", ["polling", "hz"]), ("what is mouse dpi", ["dpi"]),
    ("what is a webcam resolution", ["webcam", "1080p", "resolution"]), ("what is a condenser microphone", ["microphone", "mic"]),
    ("what is a usb microphone", ["usb", "mic"]), ("what is a dac", ["dac", "digital", "analog"]),
    ("what is bluetooth latency", ["latency", "bluetooth", "delay"]), ("what is noise cancelling", ["noise cancel", "anc"]),
    ("what is a drawing tablet", ["tablet", "pen", "stylus"]), ("what is a game controller", ["controller"]),
    # ---------- buying and building ----------
    ("how much ram do i need", ["gb"]), ("how much storage do i need", ["tb", "gb"]), ("how much vram do i need for gaming", ["gb", "vram"]),
    ("is 32gb of ram worth it", ["32", "gb"]), ("should i get an ssd or hdd", ["ssd"]), ("is a 1tb ssd enough", ["tb", "storage"]),
    ("amd or intel for gaming", ["amd", "intel"]), ("nvidia or amd graphics card", ["nvidia", "amd"]), ("what cpu should i get for gaming", ["cpu", "processor", "ryzen", "core"]),
    ("what power supply do i need", ["watt", "w"]), ("how many watts does a gaming pc use", ["watt", "w"]),
    ("is it cheaper to build a pc", ["build", "prebuilt", "cheaper"]), ("should i buy a prebuilt or build", ["prebuilt", "build"]),
    ("is building a pc hard", ["build", "hour", "easy"]), ("what tools do i need to build a pc", ["screwdriver", "phillips"]),
    ("how long does it take to build a pc", ["hour"]), ("do i need thermal paste for my cooler", ["paste"]),
    ("what is a bottleneck", ["bottleneck"]), ("do i need a sound card", ["sound", "audio"]), ("do i need wifi on my motherboard", ["wi-fi", "wifi"]),
    ("what case should i buy", ["case", "airflow"]), ("how many fans does a pc need", ["fan"]),
    ("is an aio better than an air cooler", ["aio", "air"]), ("what is the best budget gaming pc", ["$"]),
    ("gaming pc for 800 dollars", ["$"]), ("pc for video editing", ["edit", "$"]), ("pc for school", ["$", "school"]),
    ("what laptop should i get for college", ["laptop", "ram", "battery"]), ("best laptop for programming", ["laptop", "ram", "programming"]),
    ("gaming laptop vs gaming pc", ["laptop", "desktop", "pc"]), ("macbook or windows laptop", ["mac", "windows"]),
    ("is a chromebook good for school", ["chromebook"]), ("what is a 2 in 1 laptop", ["2-in-1", "tablet"]),
    ("how long should a laptop last", ["year"]), ("can i upgrade my laptop", ["ram", "ssd", "upgrade"]),
    ("are refurbished computers good", ["refurb"]), ("when is the best time to buy a pc", ["sale", "black friday", "price"]),
    ("what monitor should i buy for gaming", ["hz", "1440", "monitor"]), ("do i need a 4k monitor", ["4k"]),
    ("what is the best size monitor", ["inch", "27", "24"]), ("what keyboard should i get", ["keyboard"]),
    ("what is a ups battery backup", ["ups", "battery"]), ("do i need a surge protector", ["surge"]),
    # ---------- troubleshooting ----------
    ("my computer won't turn on", ["power"]), ("my pc turns on but no display", ["display", "monitor", "cable", "signal"]),
    ("my computer is slow", ["slow", "restart", "startup"]), ("my laptop is overheating", ["heat", "fan", "vent", "hot"]),
    ("my computer keeps freezing", ["freez", "restart", "driver"]), ("blue screen of death", ["blue screen", "bsod"]),
    ("my pc keeps restarting", ["restart", "power", "heat"]), ("my computer makes a beeping noise", ["beep"]),
    ("my fan is really loud", ["fan", "dust", "noise"]), ("my wifi is not working", ["wi-fi", "wifi", "router"]),
    ("my internet is slow", ["router", "speed", "wi-fi"]), ("my bluetooth won't connect", ["bluetooth", "pair"]),
    ("my usb port isn't working", ["usb", "port"]), ("my printer won't print", ["printer"]), ("there's no sound from my speakers", ["sound", "speaker", "volume"]),
    ("my microphone isn't working", ["microphone", "mic", "privacy", "input"]), ("my webcam isn't working", ["camera", "webcam", "privacy"]),
    ("my keyboard isn't typing", ["keyboard"]), ("my mouse isn't working", ["mouse"]), ("my touchpad stopped working", ["touchpad"]),
    ("my screen is flickering", ["flicker", "driver", "cable"]), ("my laptop won't charge", ["charg", "battery"]),
    ("my battery drains fast", ["battery"]), ("my storage is full", ["space", "storage", "delete"]),
    ("i deleted a file by mistake", ["recycle", "restore", "recover"]), ("my files are gone", ["recycle", "restore", "backup", "recover"]),
    ("my hard drive is clicking", ["drive", "back up", "backup"]), ("windows update is stuck", ["update", "restart"]),
    ("i forgot my windows password", ["password", "reset", "microsoft account"]), ("my computer has a virus", ["virus", "malware", "scan"]),
    ("i got a pop up saying my computer is infected", ["scam", "pop", "call"]), ("my screen is cracked", ["screen", "repair", "replace"]),
    ("i spilled water on my laptop", ["unplug", "power", "dry", "spill"]), ("my game keeps crashing", ["driver", "crash", "update"]),
    ("my pc is loud when gaming", ["fan", "heat", "noise", "temperature"]), ("an app won't open", ["app", "restart", "update", "reinstall"]),
    ("my second monitor isn't detected", ["monitor", "display", "detect", "cable"]), ("my phone won't connect to my computer", ["usb", "cable", "phone"]),
    ("my computer clock is wrong", ["time", "clock", "cmos"]), ("my computer smells like burning", ["unplug", "power", "burn"]),
    # ---------- windows, mac, software how-to ----------
    ("how do i take a screenshot", ["shift", "print screen", "snip"]), ("how do i update windows", ["update"]),
    ("how do i reset my pc", ["reset"]), ("how do i reinstall windows", ["install", "reset", "windows"]),
    ("how do i check my specs", ["task manager", "settings", "about", "dxdiag"]), ("how do i find my ip address", ["ip"]),
    ("how do i uninstall a program", ["uninstall", "apps"]), ("how do i stop programs opening at startup", ["startup"]),
    ("how do i open task manager", ["ctrl", "task manager"]), ("how do i boot into safe mode", ["safe mode"]),
    ("how do i get into the bios", ["bios", "del", "f2", "key"]), ("how do i back up my computer", ["backup", "back up"]),
    ("how do i move files to a new computer", ["transfer", "onedrive", "drive", "copy"]), ("how do i zip a file", ["zip", "compress"]),
    ("how do i connect to a tv", ["hdmi", "tv"]), ("how do i set up two monitors", ["monitor", "display"]),
    ("how do i connect bluetooth headphones", ["bluetooth", "pair"]), ("how do i change my screen resolution", ["resolution", "display settings", "display"]),
    ("how do i check my cpu temperature", ["temperature", "°c", "degrees", "monitor"]), ("how do i clean my keyboard", ["keyboard", "clean", "air"]),
    ("how do i clean my laptop screen", ["screen", "cloth", "microfiber"]), ("how do i speed up my computer", ["startup", "restart", "slow"]),
    ("how do i free up disk space", ["space", "storage", "cleanup", "delete"]), ("how do i install an ssd", ["ssd", "m.2", "slot"]),
    ("how do i install ram", ["ram", "slot", "memory"]), ("how do i install a graphics card", ["slot", "pcie", "graphics"]),
    ("how do i clone a drive", ["clone"]), ("how do i encrypt my laptop", ["bitlocker", "encrypt", "filevault"]),
    ("how do i use command prompt", ["command", "terminal", "prompt"]), ("how do i update my graphics drivers", ["driver", "nvidia", "amd"]),
    ("how do i set up a printer", ["printer"]), ("how do i change my default browser", ["browser", "default"]),
    ("how do i screenshot on a mac", ["command", "shift"]), ("how do i force quit on a mac", ["force quit", "option", "command"]),
    ("how do i back up a mac", ["time machine", "backup", "back up"]), ("what is time machine on mac", ["time machine", "backup"]),
    ("what is windows defender", ["defender", "security", "antivirus"]), ("what is bitlocker", ["bitlocker", "encrypt"]),
    ("what is onedrive", ["onedrive", "cloud"]), ("what is the recycle bin", ["recycle"]), ("what is a file extension", ["extension", ".", "file"]),
    ("what is a pdf", ["pdf", "document"]), ("what is a zip file", ["zip", "compress"]), ("what is the registry", ["registry", "settings"]),
    ("what is powershell", ["powershell", "command"]), ("what is a browser", ["browser", "web"]), ("what is a browser extension", ["extension", "browser"]),
    ("what is cache in a browser", ["cache", "browser"]), ("what are cookies", ["cookie"]), ("what is incognito mode", ["incognito", "private"]),
    # ---------- internet and networking ----------
    ("what is an ip address", ["ip address", "address"]), ("what is dns", ["dns"]), ("what is a router", ["router"]),
    ("what is a modem", ["modem"]), ("router vs modem", ["router", "modem"]), ("what is mesh wifi", ["mesh"]),
    ("what is wifi 6", ["wi-fi 6", "wifi 6"]), ("what is 5ghz wifi", ["5 ghz", "5ghz", "band"]), ("what is bandwidth", ["bandwidth", "mbps"]),
    ("what is ping", ["ping", "latency", "ms"]), ("what is latency", ["latency", "delay", "ms"]), ("what is mbps", ["mbps", "megabit"]),
    ("what is fiber internet", ["fiber"]), ("what is 5g", ["5g"]), ("what is ethernet", ["ethernet"]), ("what is a lan", ["lan", "local"]),
    ("what is a vpn", ["vpn"]), ("what is a proxy server", ["proxy"]), ("what is port forwarding", ["port", "forward"]),
    ("what is an isp", ["isp", "internet service provider", "provider"]), ("what is a hotspot", ["hotspot"]),
    ("what is a firewall", ["firewall"]), ("what is http", ["http"]), ("what is https", ["https", "encrypt"]), ("what is a url", ["url", "address"]),
    ("what is a web server", ["server"]), ("what is the cloud", ["cloud"]), ("what is a data center", ["data center", "server"]),
    # ---------- security and privacy ----------
    ("what is malware", ["malware"]), ("what is ransomware", ["ransom"]), ("what is phishing", ["phish"]), ("what is a trojan", ["trojan", "malware"]),
    ("what is spyware", ["spyware", "malware"]), ("what is a computer worm", ["worm", "malware"]), ("what is a keylogger", ["keylogger", "malware", "keystroke"]),
    ("what is two factor authentication", ["factor", "mfa", "2fa"]), ("what is a passkey", ["passkey"]), ("what is a password manager", ["password manager", "password"]),
    ("how do i make a strong password", ["password"]), ("what is encryption", ["encrypt"]), ("what is end to end encryption", ["end-to-end", "encrypt"]),
    ("what is a data breach", ["breach", "password"]), ("what is identity theft", ["identity", "credit", "freeze"]),
    ("is public wifi safe", ["public", "vpn", "wi-fi"]), ("what is a tech support scam", ["scam"]), ("what is social engineering", ["social engineering", "trick", "phish"]),
    ("what is a zero day", ["zero-day", "zero day", "patch"]), ("what is a botnet", ["botnet", "malware"]), ("what is ddos", ["ddos", "traffic"]),
    ("what is a security update", ["update", "patch"]), ("should i use antivirus", ["antivirus", "defender"]), ("what is a secure boot", ["secure boot"]),
    ("what is tpm", ["tpm"]), ("how do i know if a website is safe", ["https", "lock", "scam", "url"]),
    # ---------- AI, software, coding, careers ----------
    ("what is artificial intelligence", ["ai", "artificial intelligence"]), ("what is a large language model", ["language model", "llm"]),
    ("what is machine learning", ["machine learning", "learn", "data"]), ("what is an npu", ["npu", "neural"]), ("what is a copilot pc", ["copilot"]),
    ("can i run ai models locally", ["vram", "gpu", "model"]), ("what is a deepfake", ["deepfake"]), ("what is an algorithm", ["algorithm", "steps"]),
    ("what is software", ["software", "program"]), ("what is an app", ["app", "program"]), ("what is open source", ["open source"]),
    ("what is python", ["python"]), ("what is javascript", ["javascript"]), ("what is html", ["html"]), ("what is css", ["css"]),
    ("what is an api", ["api"]), ("what is a database", ["database"]), ("what is sql", ["sql", "database"]), ("what is git", ["git"]),
    ("what is github", ["github"]), ("what is a compiler", ["compil"]), ("what is debugging", ["bug", "debug"]),
    ("what is a virtual machine", ["virtual machine", "vm"]), ("what is linux", ["linux"]), ("what is the command line", ["command"]),
    ("how do i learn to code", ["python", "code", "learn"]), ("what is comptia a+", ["a+", "comptia"]), ("how do i get an it job", ["help desk", "a+", "it"]),
    ("what does a software engineer do", ["software", "code"]), ("what is cybersecurity", ["security", "cyber"]),
    ("what is a byte", ["byte", "bit"]), ("what is a gigabyte", ["gigabyte", "gb", "byte"]), ("what is moore's law", ["moore", "transistor"]),
    ("what is quantum computing", ["quantum"]), ("what is a server", ["server"]),
    # ---------- gaming ----------
    ("what is fps in games", ["frames", "fps"]), ("what is ray tracing", ["ray"]), ("what is dlss", ["dlss"]), ("what is fsr", ["fsr", "upscal"]),
    ("what is frame generation", ["frame"]), ("what is v-sync", ["v-sync", "vsync", "tearing"]), ("what is screen tearing", ["tearing"]),
    ("what is input lag", ["input lag", "latency", "lag"]), ("why do my games stutter", ["stutter", "driver", "shader", "fps"]),
    ("is a console better than a pc", ["console", "pc"]), ("what is cloud gaming", ["cloud"]), ("what is a steam deck", ["steam deck", "handheld"]),
    ("what pc do i need for vr", ["vr", "graphics"]), ("what pc do i need for streaming", ["stream"]), ("what is obs", ["obs", "stream", "record"]),
    ("what is a game launcher", ["launcher", "steam"]), ("what graphics settings matter most", ["texture", "shadow", "setting", "resolution"]),
]


def split(q):
    """Fixed split: about half DEV, half TEST, decided by the question text only."""
    return "test" if int(hashlib.sha1(q.encode()).hexdigest(), 16) % 2 else "dev"


DEV = [x for x in BANK if split(x[0]) == "dev"]
TEST = [x for x in BANK if split(x[0]) == "test"]


def score(J, items):
    ok, misses = 0, []
    for q, words in items:
        J.reset()
        r = J.respond(q)
        text = (r["reply"] or "").lower()
        good = r["intent"] not in ("unknown", "offtopic", "error", "empty") and not r.get("lookup") and any(w in text for w in words)
        ok += good
        if not good:
            misses.append((q, r["intent"], re.sub(r"\s+", " ", r["reply"] or "")[:120]))
    return ok, misses


if __name__ == "__main__":
    from tekvix import Tekvix
    J = Tekvix()
    dok, dmiss = score(J, DEV)
    tok, _ = score(J, TEST)
    if "--dev" in sys.argv:
        for q, i, rep in dmiss:
            print("MISS dev [{}] {}  ->  {}".format(i, q, rep))
    dp, tp = 100.0 * dok / len(DEV), 100.0 * tok / len(TEST)
    print("Tekvix question bank: DEV {}/{} ({:.1f}%), TEST (never tuned on) {}/{} ({:.1f}%)".format(dok, len(DEV), dp, tok, len(TEST), tp))
    if "--min" in sys.argv:
        sys.exit(0 if tp >= float(sys.argv[sys.argv.index("--min") + 1]) else 1)
