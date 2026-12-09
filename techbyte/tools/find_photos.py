"""Search Wikimedia Commons for free-licensed photos of each part and make numbered contact sheets.

Run on GitHub (Actions > Find part photos). It writes photo-candidates/<part>.jpg (a numbered grid) and
photo-candidates/candidates.json (file name, license, author, size) so a person can pick the right photo.
Only Creative Commons BY / BY-SA / CC0 and public-domain files are kept.
"""
import io, json, os, sys, time, urllib.parse, urllib.request
from PIL import Image, ImageDraw

UA = "TechByteSchoolProject/1.0 (https://github.com/kwintonmcvay3-sys/TechByte) python-urllib"
API = "https://commons.wikimedia.org/w/api.php?"
OK = ("cc by", "cc-by", "cc0", "public domain", "pd")
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "photo-candidates")


def get(url, raw=False):
    for a in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
                b = r.read(); return b if raw else json.loads(b)
        except Exception:
            if a == 3: raise
            time.sleep(3 * (a + 1))


def search(q, n=14):
    r = get(API + urllib.parse.urlencode({"action": "query", "format": "json", "list": "search", "srnamespace": 6, "srsearch": q, "srlimit": n}))
    return [x["title"] for x in r.get("query", {}).get("search", [])]


def info(titles):
    out = {}
    for i in range(0, len(titles), 20):
        r = get(API + urllib.parse.urlencode({"action": "query", "format": "json", "titles": "|".join(titles[i:i+20]), "prop": "imageinfo",
                                               "iiprop": "url|extmetadata|size|mime", "iiurlwidth": 260}))
        for p in r.get("query", {}).get("pages", {}).values():
            ii = (p.get("imageinfo") or [None])[0]
            if not ii or ii.get("mime") not in ("image/jpeg", "image/png", "image/webp", "image/tiff"): continue
            m = ii.get("extmetadata", {}); lic = m.get("LicenseShortName", {}).get("value", "")
            if not any(lic.lower().startswith(o) for o in OK): continue
            if ii["width"] < 600: continue
            artist = m.get("Artist", {}).get("value", "")
            import re; artist = re.sub(r"<[^>]+>", "", artist).strip()
            out[p["title"]] = {"file": p["title"][5:].replace(" ", "_"), "license": lic, "artist": artist[:80], "w": ii["width"], "h": ii["height"],
                               "thumb": ii.get("thumburl"), "url": ii["url"], "page": ii.get("descriptionurl")}
    return out


def sheet(part, cands):
    tw, th, cols = 260, 200, 4
    rows = (len(cands) + cols - 1) // cols
    img = Image.new("RGB", (cols * tw, rows * (th + 34)), "white"); d = ImageDraw.Draw(img)
    for i, c in enumerate(cands):
        x, y = (i % cols) * tw, (i // cols) * (th + 34)
        try:
            t = Image.open(io.BytesIO(get(c["thumb"], raw=True))).convert("RGB"); t.thumbnail((tw - 8, th - 8)); img.paste(t, (x + 4, y + 4))
        except Exception as e:
            d.text((x + 8, y + 80), "no thumb", fill="red")
        d.rectangle([x, y + th, x + tw, y + th + 34], fill="#222")
        d.text((x + 6, y + th + 3), f"#{i} {c['file'][:34]}", fill="white")
        d.text((x + 6, y + th + 18), f"{c['file'][34:68]}", fill="#ccc")
    img.save(os.path.join(OUT, part + ".jpg"), quality=80)


def main():
    queries = json.load(open(os.path.join(HERE, "photo_queries.json")))
    os.makedirs(OUT, exist_ok=True); allc = {}
    for part, qs in queries.items():
        titles = []
        for q in qs:
            for t in search(q):
                if t not in titles: titles.append(t)
            time.sleep(0.5)
        inf = info(titles); cands = [inf[t] for t in titles if t in inf][:16]
        allc[part] = [{k: v for k, v in c.items() if k != "thumb"} for c in cands]
        if cands: sheet(part, cands)
        print(part, len(cands), flush=True)
    json.dump(allc, open(os.path.join(OUT, "candidates.json"), "w"), indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main()
