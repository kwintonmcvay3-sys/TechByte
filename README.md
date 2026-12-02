<p align="center">
  <img src="techbyte/assets/logo.png" alt="TechByte logo" width="96">
</p>

<h1 align="center">TechByte Advisor</h1>

<p align="center"><b>AI PC Parts &amp; Support</b><br>
An AI help desk that builds PCs, fixes computer problems, and helps with files, for budget office workers, gamers, and small businesses in Oklahoma and the Midwest.</p>

<p align="center">
  <a href="https://kwintonmcvay3-sys.github.io/TechByte/"><b>Live demo</b></a> ·
  <a href="techbyte/README.md">Full documentation</a>
</p>

---

## What it does

| Section | Description |
|---|---|
| **Advisor** | A chatbot that recommends full PC builds from a parts catalog and explains every part, walks customers through computer problems, and helps with lost files, backups, and transfers. |
| **Workflow** | An automation view that runs on every customer message: one trigger and five actions (sort, search, answer, ticket, follow-up), with a ticket log and a follow-up message draft. |
| **Build Simulator** | A game where you pick a mission, install parts on a virtual bench, and press Power on. A startup screen checks each part in order, explains failures, and awards up to three stars. |
| **Instructions and Knowledge** | Shows the chatbot's instructions and knowledge file, and lets you edit and test them in the browser. |

## Highlights

- **No install, no server, no build step.** Plain HTML, CSS, and JavaScript that runs in any browser.
- **Explains every part.** Each recommendation shows the price, specs, and a plain-language reason it was chosen.
- **Automatic compatibility checks.** Socket, memory type, case size, cooler, and power supply wattage are checked on every build.
- **Real troubleshooting method.** Help articles follow the CompTIA A+ Core 1 (220-1201) and Core 2 (220-1202) topics.
- **Two answer modes.** Guided mode works everywhere. Live AI mode turns on automatically when the app runs as a Claude artifact.
- **Works on phones.** Responsive layout for desktop and mobile.

## Run it locally

1. Download or clone this repository.
2. Open `techbyte/index.html` in a web browser.

## Tech stack

HTML · CSS · JavaScript (no frameworks)

## Repository layout

```
TechByte/
  index.html        Sends visitors to the app in techbyte/
  README.md         This page
  techbyte/         The app (see techbyte/README.md for details)
```

## Team

Built by the TechByte team, Douglass Tech Pathway, with Between Two Divs.

| Role | Responsibility |
|---|---|
| Project Manager | Schedule, check-ins, scope decisions |
| Part Researcher | Catalog accuracy: prices, sockets, memory types, wattage |
| Builder | Builds and updates the app |
| Tester and Writer | Tests customer scenarios, logs bugs, writes the docs and presentation |

---

<sub>Demo project. Prices are sample estimates from November 2026 and simulator scores are not real benchmarks.</sub>
