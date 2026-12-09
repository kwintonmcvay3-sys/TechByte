"""Tekvix, short for T.E.K.V.I.X.: TechByte Engine for Knowledge & Virtual Intelligence eXpertise: the TechByte AI assistant for PC parts and support.

Tekvix is its own small AI. It does not call any outside AI service.
It has:
  - nlu.py      language understanding (a Naive Bayes classifier trained on example sentences, plus entity extraction)
  - planner.py  a build planner that searches the parts list for the best PC for a use and a budget
  - compat.py   a compatibility engine with 14 checks
  - kb.py       knowledge search (TF-IDF) over the help articles
  - brain.py    the conversation manager: memory, decisions, and replies

Run it in a terminal:  python -m tekvix.cli
"""
from .brain import Tekvix  # noqa: F401

__version__ = "1.0.0"
