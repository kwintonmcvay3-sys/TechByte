/* TechByte photo cutout.
   Removes the plain studio background from a part photo in the browser, so the part sits on the page
   instead of in a white box. Works on photos whose edges are one fairly even color (white, grey, black).
   Photos with busy backgrounds are left as they are. Results are kept for the visit. */
(function (root) {
  "use strict";
  const cache = new Map();

  function load(url) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.decoding = "async";
      im.onload = () => res(im);
      im.onerror = () => rej(new Error("image failed to load"));
      im.src = url;
    });
  }

  function cut(img, opts) {
    opts = opts || {};
    const W = img.naturalWidth, H = img.naturalHeight;
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const cx = cv.getContext("2d", { willReadFrequently: true });
    cx.drawImage(img, 0, 0);
    let data;
    try { data = cx.getImageData(0, 0, W, H); } catch (e) { return null; } // blocked by the image host
    const px = data.data, N = W * H;

    // 1. The background color is the median of the outer edge.
    const edge = [];
    for (let x = 0; x < W; x++) { edge.push(x, (H - 1) * W + x); }
    for (let y = 0; y < H; y++) { edge.push(y * W, y * W + W - 1); }
    const ch = k => edge.map(i => px[i * 4 + k]).sort((a, b) => a - b)[edge.length >> 1];
    const bg = [ch(0), ch(1), ch(2)];
    const dist = i => Math.max(Math.abs(px[i * 4] - bg[0]), Math.abs(px[i * 4 + 1] - bg[1]), Math.abs(px[i * 4 + 2] - bg[2]));
    const near = edge.filter(i => dist(i) < 40).length / edge.length;
    if (near < (opts.minEdge || 0.6)) return null; // busy background: keep the photo as it is

    // 2. Flood fill from the edges. A pixel joins the background if it is close to the background color,
    //    or a little farther but very close to the neighbor that reached it (soft shadows and gradients).
    const T = opts.tol || 34, TL = 7, TMAX = opts.tmax || 70;
    const isBg = new Uint8Array(N), q = new Int32Array(N);
    let qh = 0, qt = 0;
    for (const i of edge) if (!isBg[i] && dist(i) < T) { isBg[i] = 1; q[qt++] = i; }
    while (qh < qt) {
      const i = q[qh++], x = i % W, y = (i / W) | 0;
      const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1];
      for (const j of nb) {
        if (j < 0 || isBg[j]) continue;
        const d = dist(j);
        const step = Math.max(Math.abs(px[j * 4] - px[i * 4]), Math.abs(px[j * 4 + 1] - px[i * 4 + 1]), Math.abs(px[j * 4 + 2] - px[i * 4 + 2]));
        if (d < T || (d < TMAX && step < TL)) { isBg[j] = 1; q[qt++] = j; }
      }
    }
    if (qt / N < 0.08) return null; // almost nothing removed, so the edge was not really background

    // 3. Clear the background, and soften the one-pixel rim so edges do not look jagged.
    let minX = W, minY = H, maxX = 0, maxY = 0;
    for (let i = 0; i < N; i++) {
      if (isBg[i]) { px[i * 4 + 3] = 0; continue; }
      const x = i % W, y = (i / W) | 0;
      const touches = (x > 0 && isBg[i - 1]) || (x < W - 1 && isBg[i + 1]) || (y > 0 && isBg[i - W]) || (y < H - 1 && isBg[i + W]);
      if (touches) px[i * 4 + 3] = Math.min(255, Math.round(255 * Math.min(1, dist(i) / (T * 2.2))));
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    cx.putImageData(data, 0, 0);

    // 4. Crop to the part with a small margin.
    const pad = Math.round(Math.max(W, H) * 0.03);
    minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
    maxX = Math.min(W - 1, maxX + pad); maxY = Math.min(H - 1, maxY + pad);
    const out = document.createElement("canvas");
    out.width = maxX - minX + 1; out.height = maxY - minY + 1;
    out.getContext("2d").drawImage(cv, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
    return out.toDataURL("image/png");
  }

  // Returns a promise for a cut-out image URL, or the original URL when cutting is not possible.
  function cutout(url, opts) {
    if (cache.has(url)) return cache.get(url);
    const p = load(url).then(im => cut(im, opts) || url).catch(() => url);
    cache.set(url, p);
    return p;
  }

  // Upgrade every <img data-cut> on the page. Safe to call again after new content is added.
  function apply(scope) {
    (scope || document).querySelectorAll("img[data-cut]:not([data-cutdone])").forEach(img => {
      img.setAttribute("data-cutdone", "1");
      const src = img.getAttribute("src");
      cutout(src, img.dataset.cut === "soft" ? { tol: 26, tmax: 55 } : null).then(u => {
        if (u !== src) { img.src = u; img.classList.add("is-cut"); }
        else img.classList.add("not-cut");
      });
    });
  }

  root.TBCutout = { cutout, apply };
})(typeof window !== "undefined" ? window : this);
