# TechByte

**AI PC Parts & Support.** TechByte helps anyone end up with a computer whose parts fit their needs and work together. It is built around **Tekvix**, a custom AI assistant written in Python.

Built by Kwinton McVay.

## Screens

| Screen | What it does |
|---|---|
| **Home** | Type what you need or tap what the PC is for. |
| **Tekvix** | The AI assistant. Plans a PC for any use and any budget with real prices, compares prebuilt PCs and laptops, checks every part, explains every choice, and helps fix computer and file problems. It learns new wordings when you rephrase something it missed, and remembers your last build in your browser. The "What Tekvix understood" tab shows what it took from each message. |
| **Parts Picker** | Pick each part yourself, with a warning the moment two parts do not work together. |
| **Check** | All 14 compatibility checks in plain words, with one-click fixes. |
| **Quote** | Turns any build into a customer quote with your business name, assembly fee, parts markup, and sales tax. Print or save as PDF, download a CSV, or copy a share link. Settings and customer details stay in the browser. |
| **Where to Buy** | A map of computer stores near a ZIP code or your location, plus a shopping list with buy links for every part. |
| **Build Rush** | Arcade game: grab the right parts off a moving belt and build six customers' PCs against the clock. |

## Tekvix

Tekvix is its own AI. It does not call ChatGPT, Claude, or any other outside AI service. It runs in Python, right in the browser, using [Pyodide](https://pyodide.org). It also runs in a terminal.

| File | What it does |
|---|---|
| `tekvix/nlu.py` | Understands messages: a Naive Bayes classifier trained on example sentences, plus entity extraction for budget, use, Wi-Fi, resolution, memory, storage, brands, and part names. |
| `tekvix/planner.py` | Plans builds: tries thousands of part combinations, keeps the ones that pass every check and fit the budget, and scores them for the customer's use. |
| `tekvix/compat.py` | 14 compatibility checks. |
| `tekvix/kb.py` | Finds the right help article with TF-IDF search. |
| `tekvix/brain.py` | Conversation memory, decisions, explanations, and replies. |
| `tekvix/INSTRUCTIONS.md` | The rules Tekvix follows. |

Chat with Tekvix in a terminal (Python 3.9 or newer, nothing to install):

```
cd techbyte
python -m tekvix.cli
```

## The 14 compatibility checks

All 7 parts present, processor socket, BIOS readiness, memory type, memory slots, M.2 and SATA drive connections, 3.5 inch drive bays, motherboard size versus case, graphics card length versus case, cooler (needed, socket, and height), video output, display cable ports, power supply wattage, and power supply cables (8-pin and 16-pin). A Wi-Fi check runs when the customer asks for Wi-Fi.

The website (`engine.js`) and Tekvix (`compat.py`) run the same checks. `tests/test_parity.py` runs 3,000 random builds through both and confirms they agree.

## Part photos

Every part shows a real photo (tap it to see it bigger). The photos come from Wikimedia Commons under free licenses, and the "Photo credits" link in the footer lists every photographer and license. Each photo says whether it is the exact model, the same kind of part, or a similar part, because free photos do not exist for every exact model.

## Prices

Every price in `data/parts.json` is real and lists its source and date. Each part also links to today's price. Prices are refreshed once a day by a scheduled job that looks up current prices and runs `python tools/update_prices.py prices.json`. That script skips any single-day jump over 35 percent unless it is confirmed, rebuilds the website files, and runs the tests, so a bad lookup cannot break the site.

## Run it

**On your computer:** open `index.html` in a browser. Tekvix needs an internet connection the first time to load Python.

**On GitHub Pages:** in the repository's **Settings > Pages**, deploy from the `main` branch and the `/ (root)` folder. The top-level `index.html` sends visitors to this app.

## Change the data

1. Edit `data/parts.json` (parts and prices) or `data/knowledge.json` (help articles), or Tekvix's Python files.
2. Run `python tools/build_web.py` to rebuild `parts.js`, `knowledge.js`, and `tekvix-bundle.js`.
3. Run all the tests: `python tests/run_all.py`. GitHub also runs them on every push (the Tests check on each commit).

### How mistakes are kept out
| Test | What it proves |
|---|---|
| `tests/test_tekvix.py` | Conversations, including a test for every bug found in review (build commands before a build, RTX 5080 power, two NVMe drives on a one-slot board, off-topic learning, budgets with Windows, monitor, and tax). |
| `tests/test_rules.py` | Checks each rule against every combination in the parts list: every processor and graphics card with every power supply, every board with 1 to 4 NVMe drives, and about 200 planner builds. |
| `tests/test_parity.py` | The website and Tekvix give the same answer for 3,000 random builds and for every power supply combination, including the fix button. |
| `tests/test_robust.py` | Hundreds of random conversations in random order. Fails on any error, empty reply, or off-topic wording being learned. |
| `tests/test_guards.py` | Stops old problems from coming back: no old assistant names, every source on a site that blocks link checkers is confirmed by hand, every file the workflows and the page use exists, page names match the visits table, and the daily sync and link check stay scheduled. |
| `tests/test_prune.py` | The dead-link cleanup removes a source only when it is safe, and no article is ever left without a source. |

Links are checked every day. A source that stays dead on two checks at least 3 days apart is removed automatically, but only if it is not on a site that blocks checkers, was never confirmed by hand, is not used on the page, and every article citing it keeps another working source (`tools/prune_links.py`). Anything else fails the check so a person can fix it. Removals are logged in `tools/link_removed.json`.

**Power supply rule (one rule, used everywhere):** the larger of the graphics card maker's official minimum for the whole PC (Nvidia "required system power", AMD "minimum PSU recommendation") and the parts' peak draw plus 30 percent, rounded up to the next 50 W. Anything below it fails the check. It is never rated "tight but fine".

## Project files

```
techbyte/
  index.html, styles.css    Page layout and look
  app.js                    Home, Tekvix chat, Parts Picker, Check, Quote
  cutout.js                 Removes plain photo backgrounds in the browser
  game.css                  Build Rush styles
  engine.js                 Compatibility checks for the website
  game.js                   Build Rush
  data/parts.json           Parts list with real prices and sources
  data/knowledge.json       Help articles
  tekvix/                   Tekvix, the Python AI
  parts.js, knowledge.js, tekvix-bundle.js   Built by tools/build_web.py
  tests/                    Tekvix tests and website-versus-Tekvix tests
  docs/                     Parts list, user guide, test log
  assets/logo.png
```

## Third-party code

- `qrcode.js`: QR Code Generator for JavaScript by Kazuhiko Arase, MIT license (https://github.com/kazuhikoarase/qrcode-generator), version 1.4.4. Draws the scan codes in the footer and on quotes.
