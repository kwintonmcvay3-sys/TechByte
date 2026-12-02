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

A PC build advisor that helps a customer end up with a computer whose parts fit their needs and work together, for three customers: an office worker on a budget, a gamer, and a small business that cannot lose its files.

| Screen | Description |
|---|---|
| **Home** | Pick a customer and start with the Advisor, the Parts Picker, or the Build Game. |
| **Advisor** | AI chatbot that asks what you do and your budget, recommends a full build from our parts list, and explains every part. It says no to parts that do not work together and offers one that does. |
| **Parts Picker** | Pick parts yourself, with a warning as soon as two parts do not work together. |
| **Check** | Every compatibility check in plain words, with one-click fixes. |
| **Summary** | Full parts list with the price and reason for each part. |
| **Build Game** | Simple PC shop card game: pick the right part for 3 customers, each harder. Score, streaks, hearts, and start and end screens. |

## Highlights

- **All 7 parts in every build:** motherboard, processor, memory, storage, power supply, video, and display cable, plus a case.
- **9 compatibility checks:** socket, memory type, M.2/SATA storage, case size, cooler, video, display cable, power supply size, and power supply cables.
- **Small business file safety:** two hard drives in a RAID 1 mirror, a battery backup, and Windows 11 Pro.
- **Plain words:** every part has a reason a customer with no IT background can follow.
- **No install, no server.** Plain HTML, CSS, and JavaScript. Works on laptops and phones.

## Project documents

- [Parts list and the 3 customer builds](techbyte/docs/PARTS_LIST.md)
- [User guide](techbyte/docs/USER_GUIDE.md)
- [Test log](techbyte/docs/TEST_LOG.md)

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
