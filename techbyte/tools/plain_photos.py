"""Make "plain" versions of stand-in CPU photos, with the printed model number removed.

Some parts have no free photo of the exact model, so they borrow a photo of a sibling chip (see "match": "similar"
in data/parts.json). On a CPU the lid printing then names the wrong model, which is misleading on the small cards in
the game and the parts lists. A photo marked "wipe_print": true gets a copy with the printing painted out, so it shows
the right shape without claiming the wrong model. The big "see the photo" view still shows the original, with its note.

    python tools/plain_photos.py            # makes assets/parts/*-plain.webp and adds "plain" to data/cutouts.json
Needs: pip install opencv-python-headless pillow numpy
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

def _text(img, lid, s, thr, k):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    bg = cv2.medianBlur(g, k | 1)
    t = ((g.astype(int) < bg.astype(int) - thr) & (lid > 0)).astype(np.uint8) * 255
    return cv2.dilate(t, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
def wipe(src, dst):
    im = np.array(Image.open(src).convert("RGBA")); rgb = cv2.cvtColor(im[:, :, :3], cv2.COLOR_RGB2BGR); a = im[:, :, 3].copy()
    h, w = a.shape; s = max(h, w)
    hsv = cv2.cvtColor(rgb, cv2.COLOR_BGR2HSV); gray = cv2.cvtColor(rgb, cv2.COLOR_BGR2GRAY)
    lid = ((gray > 95) & (hsv[:, :, 1] < 70) & (a > 200)).astype(np.uint8)
    k = max(3, s // 40) | 1
    lid = cv2.morphologyEx(lid, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(lid)
    lid = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    ff = np.pad(lid * 255, 1); m = np.zeros((h + 4, w + 4), np.uint8); cv2.floodFill(ff, m, (0, 0), 128)
    full = (ff[1:-1, 1:-1] != 128).astype(np.uint8)  # padded, so every outside corner counts as outside
    a[full > 0] = 255  # close any holes the background cut-out punched in the lid
    lid = cv2.erode(full, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (s // 60 | 1, s // 60 | 1)))
    out = rgb
    for thr in (22, 12):
        out = cv2.inpaint(out, _text(out, lid, s, thr, s // 12), max(4, s // 90), cv2.INPAINT_TELEA)
    # wash what is left into the metal: blur only inside the lid (normalized so the edge does not darken)
    sig = s / 28.0
    lf = lid.astype(np.float32)
    num = cv2.GaussianBlur(out.astype(np.float32) * lf[:, :, None], (0, 0), sig)
    den = cv2.GaussianBlur(lf, (0, 0), sig)[:, :, None] + 1e-4
    smooth = num / den
    grain = (rgb.astype(np.float32) - cv2.GaussianBlur(rgb.astype(np.float32), (0, 0), 1.2)) * 0.25
    soft = cv2.GaussianBlur(lf, (0, 0), 3)[:, :, None]
    res = out.astype(np.float32) * (1 - soft) + (smooth + grain * 0) * soft
    res = np.clip(res, 0, 255).astype(np.uint8)
    Image.fromarray(np.dstack([cv2.cvtColor(res, cv2.COLOR_BGR2RGB), a])).save(dst, "WEBP", quality=88, method=6)


def run(manifest=None, db=None):
    db = db or json.load(open(os.path.join(ROOT, "data", "parts.json"), encoding="utf-8"))
    path = os.path.join(ROOT, "data", "cutouts.json")
    own = manifest is None
    manifest = manifest if manifest is not None else json.load(open(path, encoding="utf-8"))
    files = {p["photo"]["file"] for p in db["parts"].values() if p.get("photo", {}).get("wipe_print")}
    for f in sorted(files):
        if f not in manifest:
            print("no cut-out yet for", f)
            continue
        src = manifest[f]["src"]
        dst = src.replace(".webp", "-plain.webp")
        wipe(os.path.join(ROOT, src), os.path.join(ROOT, dst))
        manifest[f]["plain"] = dst
        print("plain", dst)
    for f, v in manifest.items():
        if f not in files and v.pop("plain", None):
            print("no longer needed:", f)
    if own:
        json.dump(manifest, open(path, "w", encoding="utf-8"), indent=1, ensure_ascii=False, sort_keys=True)
    return manifest


if __name__ == "__main__":
    run()
    sys.exit(0)
