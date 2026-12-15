"""Make clean cut-out images of every part photo.

Downloads each photo used in data/parts.json from Wikimedia Commons, removes the background with a
segmentation model (rembg, IS-Net), trims to the part, and saves a transparent WebP in assets/parts/.
The website shows these files, so every visitor gets the same clean cut-out with no processing in the browser.

Run on GitHub (Actions > Make part cutouts) or locally:
    pip install "rembg[cpu]" pillow
    python tools/make_cutouts.py            # all photos
    python tools/make_cutouts.py --only ram_d4_16
"""
import argparse
import hashlib
import io
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "assets", "parts")
UA = "TechByteSchoolProject/1.0 (https://github.com/kwintonmcvay3-sys/TechByte) python-urllib"
MAX_SIDE = 720


def slug(file):
    base = re.sub(r"\.[a-z0-9]+$", "", file, flags=re.I)
    s = re.sub(r"[^a-z0-9]+", "-", base.lower()).strip("-")[:60]
    return s + "-" + hashlib.md5(file.encode("utf-8")).hexdigest()[:6]


def thumb_url(photo, size=960):
    f = urllib.parse.quote(photo["file"])
    name = "lossy-page1-{}px-{}.jpg".format(size, f) if re.search(r"\.tiff?$", photo["file"], re.I) else "{}px-{}".format(size, f)
    return "https://upload.wikimedia.org/wikipedia/commons/thumb/{}/{}/{}".format(photo["h"], f, name)


def fetch(url):
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception as e:  # rate limits or a slow mirror: wait and retry
            if attempt == 3:
                raise
            time.sleep(3 * (attempt + 1))


def cut(img, session):
    from rembg import remove
    rgba = remove(img, session=session, post_process_mask=True)
    # Rebuild from the original photo with the model's mask (rembg darkens the color under soft edges), and
    # fill holes the model punched in the part itself, like a white label it mistook for a white backdrop.
    rgba = fill_holes(img.convert("RGBA"), rgba.getchannel("A"))
    # green-screen photos leave a green tint on edges and shiny parts: cap green at the larger of red and blue
    bg = img.resize((64, 64)).getdata()
    edge = [px for i, px in enumerate(bg) if i < 64 or i >= 64 * 63 or i % 64 in (0, 63)]
    if sum(px[1] - max(px[0], px[2]) for px in edge) / len(edge) > 40:
        import numpy as np
        arr = np.array(rgba).astype("float32")
        arr[..., 1] = np.minimum(arr[..., 1], np.maximum(arr[..., 0], arr[..., 2]) * 1.04 + 3)
        rgba = Image.fromarray(arr.clip(0, 255).astype("uint8"), "RGBA")
    a = rgba.getchannel("A")
    # drop faint specks the model leaves in the background, then soften the edge by one pixel
    a = a.point(lambda v: 0 if v < 24 else v)
    a = a.filter(ImageFilter.MedianFilter(3))
    rgba.putalpha(a)
    box = a.point(lambda v: 255 if v > 40 else 0).getbbox()
    if not box:
        return None, 0.0
    w, h = rgba.size
    pad = int(max(w, h) * 0.02)
    box = (max(0, box[0] - pad), max(0, box[1] - pad), min(w, box[2] + pad), min(h, box[3] + pad))
    rgba = rgba.crop(box)
    hist = rgba.getchannel("A").histogram()
    fill = sum(hist[128:]) / float(rgba.size[0] * rgba.size[1])  # how much of the trimmed box is part
    rgba.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    return rgba, fill


def fill_holes(img, a):
    """Make a hole inside the part solid again when the photo shows part there, not backdrop.

    A hole is a see-through patch fully surrounded by the part. Real holes (a cable loop, a fan grille, a case
    window) show the backdrop, so they stay see-through. A hole whose colors match the part around it, and
    not the backdrop seen at the photo's edges, is a mistake by the model, so it is filled. Holes bigger than
    3 percent of the part are always kept."""
    import numpy as np
    from scipy import ndimage
    rgb = np.asarray(img.convert("RGB")).astype("float32")
    alpha = np.asarray(a).copy()
    solid = alpha >= 128
    area = solid.sum()
    if not area:
        return img
    holes = ~solid & ndimage.binary_fill_holes(solid)
    lab, n = ndimage.label(holes)
    edge = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    backdrop = np.median(edge, axis=0)
    filled = 0
    for i in range(1, n + 1):
        hole = lab == i
        if hole.sum() > 0.03 * area:
            continue
        ring = ndimage.binary_dilation(hole, iterations=3) & solid & ~hole
        if not ring.any():
            continue
        inside = rgb[hole].mean(axis=0)
        to_part = np.abs(inside - rgb[ring].mean(axis=0)).mean()
        to_back = np.abs(inside - backdrop).mean()
        if to_part < 28 and to_part < to_back + 6:
            alpha[hole] = 255
            filled += 1
    if filled:
        print("   filled {} hole(s) the model cut into the part".format(filled))
    img.putalpha(Image.fromarray(alpha))
    return img


def finish(rgba, ph):
    """Optional per-photo touch-ups set in parts.json, applied after the cut so a re-run gives the same result:
    "crop": [left, top, right, bottom] as fractions of the cut-out (to drop a sign or a second item),
    "desaturate": 0 to 1 (to remove a color cast from warm lighting)."""
    crop = ph.get("crop")
    if crop:
        w, h = rgba.size
        rgba = rgba.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)))
        box = rgba.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
        if box:
            rgba = rgba.crop(box)
    k = float(ph.get("desaturate") or 0)
    if k:
        a = rgba.getchannel("A")
        gray = rgba.convert("L").convert("RGB")
        rgb = Image.blend(rgba.convert("RGB"), gray, k)
        rgba = rgb.convert("RGBA")
        rgba.putalpha(a)
    return rgba


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", help="comma separated part ids")
    ap.add_argument("--model", default="isnet-general-use")
    args = ap.parse_args()
    from rembg import new_session
    session = new_session(args.model)
    db = json.load(open(os.path.join(ROOT, "data", "parts.json"), encoding="utf-8"))
    only = set(args.only.split(",")) if args.only else None
    os.makedirs(OUT, exist_ok=True)
    manifest_path = os.path.join(ROOT, "data", "cutouts.json")
    manifest = json.load(open(manifest_path, encoding="utf-8")) if os.path.exists(manifest_path) else {}
    done = set()
    for pid, p in db["parts"].items():
        ph = p.get("photo")
        if not ph or ph["file"] in done or (only and pid not in only):
            continue
        done.add(ph["file"])
        raw = fetch(thumb_url(ph))
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        out, fill = cut(img, session)
        if out is None:
            print("FAILED", pid, ph["file"])
            continue
        out = finish(out, ph)
        name = slug(ph["file"]) + ".webp"
        out.save(os.path.join(OUT, name), "WEBP", quality=88, method=6)
        manifest[ph["file"]] = {"src": "assets/parts/" + name, "w": out.size[0], "h": out.size[1], "fill": round(fill, 3), "model": args.model}
        print("ok {:16s} {:4d}x{:<4d} fill {:.2f}  {}".format(pid, out.size[0], out.size[1], fill, ph["file"]))
        time.sleep(0.5)
    # drop cutouts for photos no part uses any more
    used = {p["photo"]["file"] for p in db["parts"].values() if p.get("photo")}
    for k in [k for k in manifest if k not in used]:
        old = os.path.join(ROOT, manifest[k]["src"])
        if os.path.exists(old):
            os.remove(old)
        del manifest[k]
    # stand-in CPU photos get a copy without the wrong model number printed on them
    sys.path.insert(0, HERE)
    import plain_photos
    plain_photos.run(manifest, db)
    json.dump(manifest, open(manifest_path, "w", encoding="utf-8"), indent=1, ensure_ascii=False, sort_keys=True)
    print("cutouts:", len(manifest))


if __name__ == "__main__":
    sys.exit(main())
