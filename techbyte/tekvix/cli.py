"""Chat with Tekvix in a terminal:   python -m tekvix.cli   (run from the techbyte folder)"""
import sys
from .brain import Tekvix


def main():
    j = Tekvix()
    print("Tekvix: Hi, I am Tekvix, TechByte's PC assistant. Type 'quit' to leave.\n")
    while True:
        try:
            text = input("You: ")
        except (EOFError, KeyboardInterrupt):
            print()
            break
        if text.strip().lower() in ("quit", "exit"):
            break
        r = j.respond(text)
        print("\nTekvix: " + r["reply"])
        if r["build"]:
            print("  [Build: {}, ${:,.2f}]".format(r["build"]["title"], r["build"]["total"]))
        print("  (understood: {} {:.0%}{})\n".format(r["intent"], r["confidence"], (", " + ", ".join("{}={}".format(k, v) for k, v in r["entities"].items())) if r["entities"] else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
