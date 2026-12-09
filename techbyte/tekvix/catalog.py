"""Parts list and help articles. Both come from the JSON files in /data, the same files the website uses."""
import json
import os

_HERE = os.path.dirname(os.path.abspath(__file__))
_DATA = os.path.join(_HERE, "..", "data")


class Catalog:
    def __init__(self, parts_json=None, knowledge_json=None):
        if parts_json is None:
            with open(os.path.join(_DATA, "parts.json"), encoding="utf-8") as f:
                parts_json = f.read()
        if knowledge_json is None:
            with open(os.path.join(_DATA, "knowledge.json"), encoding="utf-8") as f:
                knowledge_json = f.read()
        data = json.loads(parts_json) if isinstance(parts_json, str) else parts_json
        self.checked = data.get("checked", "")

        self.cats = data["cats"]
        self.parts = data["parts"]
        kb = json.loads(knowledge_json) if isinstance(knowledge_json, str) else knowledge_json
        self.articles = kb["articles"]
        self.market = kb.get("market", {})
        # wordings confirmed by customers on the live site (pulled nightly by tools/sync_brain.py)
        self.shared_wordings = kb.get("shared_wordings")
        if self.shared_wordings is None:
            path = os.path.join(_DATA, "learned_shared.json")
            self.shared_wordings = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else []

    def checked_label(self):
        import datetime
        try:
            d = datetime.date.fromisoformat(self.checked)
            return "{} {}, {}".format(d.strftime("%B"), d.day, d.year)
        except ValueError:
            return self.checked

    def get(self, pid):
        return self.parts.get(pid)

    def of(self, cat):
        return [(pid, p) for pid, p in self.parts.items() if p["cat"] == cat]

    def money(self, n):
        return "${:,.2f}".format(n)

    def price_line(self, pid):
        p = self.parts[pid]
        return "{} is {} ({}, {}).".format(p["name"], self.money(p["price"]), p["src"], p["date"])
