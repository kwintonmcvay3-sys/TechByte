"""Knowledge search. Finds the best help article for a question with TF-IDF and cosine similarity,
plus a bonus when an article's keyword phrase appears word for word."""
import math
import re
from .nlu import tokens

STOP = set("a an the to of and or for is are be it i me my we our you your this that these do does can will with on in at by from not no".split())


KEEP = set("gaming string thing bring nothing something anything everything during ceiling ring king wing spring swing sing ping bed red shed speed need feed seed embed".split())


def _stem(w):
    """Light word folding so different forms of a word match: "VPNs" finds "vpn", "batteries" finds "battery",
    "lagging" finds "lag", "overheated" finds "overheat". Short words and a few look-alikes are left alone."""
    if w in KEEP or len(w) <= 3 or not w.isalpha():
        return w
    if w.endswith("ies") and len(w) > 4:
        return w[:-3] + "y"
    for suf in ("ing", "ed"):
        if w.endswith(suf) and len(w) - len(suf) >= 3:
            root = w[:-len(suf)]
            if len(root) >= 4 and root[-1] == root[-2] and root[-1] not in "lsz":  # lagging -> lag, stopped -> stop
                root = root[:-1]
            return root
    if w.endswith("es") and w[:-2].endswith(("ch", "sh", "x", "ss")):
        return w[:-2]
    if w.endswith("s") and not w.endswith(("ss", "us", "is", "os")):
        w = w[:-1]
    if w.endswith("e") and len(w) > 4 and not w.endswith(("ee", "ie", "ye")):  # "charge" and "charging" both become "charg"
        w = w[:-1]
    return w


def _terms(text):
    return [_stem(w) for w in tokens(text) if w not in STOP and len(w) > 1]


def _norm(text):
    return " " + " ".join(_terms(text.replace("'", ""))) + " "


class KnowledgeBase:
    def __init__(self, articles):
        self.articles = articles
        docs = []
        for a in articles:
            text = " ".join([a["title"], a["title"], " ".join(a.get("keywords", [])) * 2, " ".join(a.get("steps", [])), a.get("body", ""), " ".join(a.get("points", []))])
            docs.append(_terms(text))
        n = len(docs)
        df = {}
        for d in docs:
            for w in set(d):
                df[w] = df.get(w, 0) + 1
        self.idf = {w: math.log((n + 1) / (c + 1)) + 1 for w, c in df.items()}
        self.vecs = [self._vec(d) for d in docs]
        self.title_terms = [set(_terms(a["title"])) for a in articles]
        # Plural-folded keywords, kept only when folding dropped no words: "u vs h" would fold to just "vs"
        # and then match every comparison question.
        self.kw_norm = [[_norm(k) for k in a.get("keywords", []) if _norm(k).strip() and len(_norm(k).split()) == len(tokens(k.replace("'", "")))]
                        for a in articles]

    def _vec(self, terms):
        tf = {}
        for w in terms:
            tf[w] = tf.get(w, 0) + 1
        v = {w: (1 + math.log(c)) * self.idf.get(w, 0) for w, c in tf.items()}
        norm = math.sqrt(sum(x * x for x in v.values())) or 1
        return {w: x / norm for w, x in v.items()}

    def search(self, text, kind=None, top=3, learn=False):
        q = self._vec(_terms(text))
        low = " " + re.sub(r"[^a-z0-9 ]+", " ", text.lower().replace("'", "")) + " "
        res = []
        qn = _norm(text)
        rest = _norm(re.sub(r"^\s*(what('?s| is| are| does)|whats|explain|tell me about|define|meaning of)\s+(an? |the )?", "", text.lower()).rstrip(" ?.!") + "")
        qset = set(qn.split())
        for a, v, tt, kws in zip(self.articles, self.vecs, self.title_terms, self.kw_norm):
            if kind and a["type"] != kind:
                continue
            if not kind and a["type"] == "learn" and not learn:
                continue
            s = sum(q.get(w, 0) * x for w, x in v.items())
            hit = 0
            for k in a.get("keywords", []):
                kk = " " + re.sub(r"[^a-z0-9 ]+", " ", k.lower().replace("'", "")) + " "
                if kk.strip() and kk in low:
                    hit = max(hit, 0.25 * len(kk.split()))
            for kk in kws:  # the same keyword with plurals folded ("vpns" finds "vpn")
                if kk in qn:
                    hit = max(hit, 0.25 * len(kk.split()))
            s += hit
            if rest.strip() and rest in kws:  # the whole question is exactly one of its keywords ("what is mfa")
                s += 0.8
            if tt and len(tt) >= 2 and tt <= qset:  # asked by the article's own title
                s += 0.4
            if s > 0.12:
                res.append((s, a))
        res.sort(key=lambda r: -r[0])
        return res[:top]
