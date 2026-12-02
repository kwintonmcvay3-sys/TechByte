# TechByte Advisor: Test Log

Team B, Douglass Tech Pathway. Tests run December 2, 2026 in a desktop browser (1400 x 900) and a phone-size browser (390 x 844).
Tester and Writer: rerun these before December 10 and add your own rows.

## Compatibility checks (one test for each check)

| # | Check | What we tried | What happened | What we fixed |
|---|---|---|---|---|
| 1 | Processor fits the board | Parts Picker: Intel Core i3-14100 with the MSI B650 board | Red warning right away: the i3 uses LGA1700 and the board is AM5, so the processor will not fit. Check screen offered the Ryzen 5 8600G or the ASRock H610M. | Nothing. Worked as expected. |
| 2 | Memory matches the board | Advisor: "Can I use DDR4 with this build?" on a B650 gaming build | Advisor said no, explained the B650 only takes DDR5, and offered the 16GB DDR5-6000 kit. | Nothing. Worked as expected. |
| 3 | Storage fits the board | Advisor: "Will a 1TB NVMe SSD work with the A320M board?" | Advisor said no: the A320M has no M.2 slot. Offered a 1TB SATA SSD or the ASRock H610M board. | Nothing. Worked as expected. |
| 4 | Power supply strong enough | Parts Picker: RX 9070 XT with a 500W power supply | Red warning: the parts use about 455 watts and 500W does not leave 30 percent extra. | At first the fix button offered a 650W supply, which still did not have enough cables. Changed the fix to pick the part that solves the most problems. It now offers the 750W. |
| 5 | Power supply has the right cables | Parts Picker: RX 9070 XT with the 650W supply. Build Game, Marcus: picked the 650W card | Picker warned: the card needs two 8-pin cables and the supply has one. In the game, the card showed "Wrong part" with the same reason and took a heart. | Nothing. Worked as expected. |
| 6 | Board fits the case | Full size ATX board (MSI B650) in the compact micro ATX case | Failed with: the ATX board is too big for the micro ATX case. Offered the Montech AIR 903 MAX. | Nothing. Worked as expected. |
| 7 | Processor has a cooler | Ryzen 7 9700X with no cooler | Failed: this processor has no cooler in the box and would overheat. Offered the Peerless Assassin cooler. | Nothing. Worked as expected. |
| 8 | Something makes the picture | Ryzen 5 5600 (no built-in graphics) with "Built-in graphics" in the video slot | Failed: the 5600 has no built-in graphics, so the screen stays blank. Offered the Intel Arc B570. | Nothing. Worked as expected. |
| 9 | Display cable matches the ports | USB-C cable on an office build that uses built-in graphics | Failed: the motherboard has HDMI and DisplayPort but no USB-C. | The message first said "use an HDMI cable" while the fix button offered DisplayPort. Changed the message to name both ports. |

## Advisor, game, and screens

| # | What we tried | What happened | What we fixed |
|---|---|---|---|
| 10 | Opened the Advisor and typed "I need a new computer" | It asked what the computer is for. The build sheet stayed empty. Then it asked the budget. No build until both were answered. | The old version showed an example build before asking. Removed it. |
| 11 | Advisor: "can I put a 9070 XT in it?" | The first time, it read "9070" as a $9,070 budget and built a $2,900 PC. | Fixed the budget reader so model numbers (9070 XT, i3-14100, 750W) are not read as money. Now it says yes, the 9070 XT fits, and swaps it in. |
| 12 | Advisor: small business, about $1,400 | Built the Business Workhorse with two 2TB hard drives in RAID 1, explained the mirror, and kept every part under the checks. | Nothing. Worked as expected. |
| 13 | Advisor: "show the build summary" | Listed every part with its price and reason, then the total with tax. | Nothing. Worked as expected. |
| 14 | Build Game: played all 3 customers, with one wrong pick for Dana (Ryzen 5 5600) | The wrong card said the 5600 has no built-in graphics and took a heart. Every customer's PC powered on with all checks OK. End screen: "You win", final score 2740, rank Master Builder. | The first version was too complex to learn quickly. Rebuilt it as a simple card game: one question at a time, three cards to pick from. |
| 15 | Build Game: picked three wrong parts for Dana | Each wrong card showed why it fails. After the third heart: "Dana walked out", then the end screen showed "Game over" with the final score. | Nothing. Worked as expected. |
| 16 | Clicked every link and button on every screen, on laptop and phone sizes | 17 links and every button worked. No errors. Nothing ran off the side of the phone screen. | Nothing. Worked as expected. |
| 17 | Every tested build in the parts list | All 9 builds passed every check and each has all 7 parts plus a case. | Removed the refurbished PC builds, because they did not list all 7 parts. |
