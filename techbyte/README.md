# TechByte Advisor

**AI PC Parts & Support** for office workers on a budget, gamers, and small businesses in Oklahoma and the Midwest.

TechByte Advisor is a PC build advisor: software that helps a customer end up with a computer whose parts fit their needs and work together. It serves three customers: an office worker on a budget, a gamer, and a small business that cannot lose its files.

| Screen | What it does |
|---|---|
| **Home** | Pick a customer type and start with the Advisor, the Parts Picker, or the Build Game. |
| **Advisor** | AI chatbot. Asks what the computer is for and the budget, then recommends a full build from the parts list and explains every part. Says no to parts that do not work together and offers one that does. Also helps with computer problems and files. |
| **Parts Picker** | Pick each part yourself. A warning shows as soon as two parts do not work together. |
| **Check** | Every compatibility check in plain words, with a button to swap in a part that fixes each problem. |
| **Summary** | The full parts list with the price and reason for each part, the total with tax, the storage choice, the display cable, and RAID 1 for businesses. |
| **Build Game** | Simple PC shop card game. Three customers, each harder. Tap the right part; a wrong part costs a heart and shows why. Score, streaks, start screen, and an end screen with the final score. |
| **Workflow** | The steps that run on every customer message, a ticket log, and a follow-up message draft. |
| **Settings** | The chatbot's instructions and knowledge file, editable in the browser. |

Every build has all 7 parts (motherboard, processor, memory, storage, power supply, video, display cable) plus a case. The checks cover: processor socket, memory type, M.2 and SATA storage connections, case size, cooler, video, display cable ports, power supply size, and power supply cables.

No build step, no install, and no server. It is plain HTML, CSS, and JavaScript.

## Run it

**On your computer:** download the repo and open `index.html` in a web browser.

**On GitHub Pages:**

1. Push the whole repository to GitHub.
2. Open the repository's **Settings**, then **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, choose the `main` branch and the `/ (root)` folder, then save.
4. After a minute or two, the site address appears at the top of the Pages screen. The `index.html` at the top of the repository sends visitors straight to this app.

## Project files

```
techbyte/
  index.html         Page layout
  styles.css         Colors, fonts, and layout styles
  app.js             Advisor, Parts Picker, Check, Summary, Build Game, workflow, editor
  data.js            Parts list, tested builds, compatibility checks, game scoring
  instructions.js    The chatbot's instructions (rules and tone)
  knowledge.js       The knowledge file (help articles)
  assets/logo.png    TechByte logo
  docs/
    PARTS_LIST.md    Parts list (39 parts) and the 3 customer builds written out
    USER_GUIDE.md    One page user guide
    TEST_LOG.md      Test log: one test per compatibility check, plus the advisor and game
```

## Customize the chatbot

**Instructions:** edit the text inside `instructions.js`. This sets the chatbot's role, troubleshooting method, safety rules, and when to send a ticket to a technician.

**Knowledge file:** add or edit articles in `knowledge.js`. Each article looks like this:

```js
{
  "id": "no-power",
  "type": "hardware",            // "hardware" or "files"
  "title": "The PC will not turn on",
  "keywords": ["wont turn on", "no power"],
  "steps": ["Check the power cable...", "Try a different outlet..."],
  "replace": { "part": "psu_750", "note": "A failed power supply is replaced, never opened." },
  "open": false,                 // true adds the "unplug before opening the case" warning
  "source": "Core 1 guide, 5A: No Power"
}
```

The chatbot matches the customer's message against `keywords`. Longer phrases count for more.

**Parts and prices:** edit the `P` parts list and the `TIERS` builds in `data.js`.

> Edits made on the Instructions and Knowledge page save only in that one browser. To change the app for everyone, edit the files and push them to GitHub.

## Two answer modes

- **Guided mode** (default): answers come from the knowledge file and the tested builds in `data.js`. Works everywhere, including GitHub Pages.
- **Live AI mode:** when the app runs as a Claude artifact on claude.ai, typed questions are answered by Claude using `instructions.js`, `knowledge.js`, and the catalog. Outside claude.ai the app stays in guided mode automatically.

## Notes

- Prices are sample estimates from November 2026. Memory and storage prices are changing quickly, so check a live listing before buying.
- Game scores are estimates on a 0 to 100 scale, not real benchmarks.
- Tickets live only in the open page and clear when it reloads.
- Help articles follow the CompTIA A+ Core 1 (220-1201) and Core 2 (220-1202) troubleshooting topics.

## Team

| Role | Responsibility |
|---|---|
| Project Manager | Schedule, check-ins, scope decisions |
| Part Researcher | Catalog accuracy: prices, sockets, memory types, wattage |
| Builder | Builds and updates the app |
| Tester and Writer | Tests customer scenarios, logs bugs, writes the docs and presentation |

Built by the TechByte team, Douglass Tech Pathway, with Between Two Divs.
