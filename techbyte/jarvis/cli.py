"""Chat with Jarvis in a terminal:   python -m jarvis.cli   (run from the techbyte folder)"""
import sys
from .brain import Jarvis


def main():
    j = Jarvis()
    print("Jarvis: Hi, I am Jarvis, TechByte's PC assistant. Type 'quit' to leave.\n")
    while True:
        try:
            text = input("You: ")
        except (EOFError, KeyboardInterrupt):
            print()
            break
        if text.strip().lower() in ("quit", "exit"):
            break
        r = j.respond(text)
        print("\nJarvis: " + r["reply"])
        if r["build"]:
            print("  [Build: {}, ${:,.2f}]".format(r["build"]["title"], r["build"]["total"]))
        print("  (understood: {} {:.0%}{})\n".format(r["intent"], r["confidence"], (", " + ", ".join("{}={}".format(k, v) for k, v in r["entities"].items())) if r["entities"] else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
