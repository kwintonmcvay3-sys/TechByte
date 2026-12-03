# TechByte Test Log

Tests run December 2, 2026 on a laptop size screen (1400 x 900) and a phone size screen (390 x 844). Rerun them with `python tests/test_jarvis.py` and `python tests/test_parity.py`.

## One test for each compatibility check

Each test puts the listed parts together and records what the check said. Three checks (memory slots, card length, power cables) pass for every real part in today's list, so their failing case uses a test-only part.

| # | Test | What we tried | What happened | What we fixed |
|---|---|---|---|---|
| 1 | Processor fits the motherboard | Intel Core i5-14400 + MSI B650M Gaming Plus WiFi | **FAIL:** The Intel Core i5-14400 uses the LGA1700 socket, but the MSI B650M Gaming Plus WiFi has an AM5 socket. The pins do not line up, so it will not fit. | Nothing. Worked as expected. |
| 2 | Motherboard is ready for this processor (warning) | Intel Core i3-14100 + MSI PRO H610M-G DDR4 | **WARN:** MSI says a BIOS update may be needed for some 14th gen Intel chips. Ask the seller to confirm, or update it with a 12th gen chip. | Nothing. Worked as expected. |
| 3 | Memory type matches | 16GB DDR4-3200 kit (2 x 8GB) + Gigabyte B650 AORUS Elite AX | **FAIL:** This memory is DDR4, but the Gigabyte B650 AORUS Elite AX only takes DDR5. The notch is in a different place, so it will not go in. | Nothing. Worked as expected. |
| 4 | Enough memory slots | 32GB DDR5-6000 kit (2 x 16GB) + MSI B650M Gaming Plus WiFi | **OK:** The two sticks fit the board's four memory slots. | Nothing. Worked as expected. |
| 5 | Enough memory slots (failing case) | Test-only 4-stick DDR4 kit + MSI PRO H610M-G DDR4 | **FAIL:** This kit has four sticks, but the board only has two slots. | Nothing. Worked as expected. |
| 6 | Drives fit the motherboard | Kingston NV3 1TB NVMe SSD + 2 x Kingston NV3 1TB SSDs (RAID 1 mirror) + MSI PRO H610M-G DDR4 | **FAIL:** These drives need three M.2 slots, but the MSI PRO H610M-G DDR4 only has one. | Nothing. Worked as expected. |
| 7 | Room for the hard drives | 2 x WD Red Plus 4TB hard drives (RAID 1 mirror) + Montech TG3 | **FAIL:** The two hard drives need two 3.5 inch bays, but the Montech TG3 only has one. | Nothing. Worked as expected. |
| 8 | Motherboard fits the case | Gigabyte B650 AORUS Elite AX + Cooler Master Q300L V3 | **FAIL:** The Gigabyte B650 AORUS Elite AX is a full size ATX board, and the Cooler Master Q300L V3 only fits smaller micro ATX boards. | Nothing. Worked as expected. |
| 9 | Graphics card fits the case | Nvidia RTX 5080 16GB + Cooler Master Q300L V3 | **OK:** A typical Nvidia RTX 5080 16GB is about 340 mm long, and the case fits up to 366 mm. | Nothing. Worked as expected. |
| 10 | Graphics card fits the case (failing case) | Test-only 400 mm card + Cooler Master Q300L V3 | **FAIL:** A typical Test-only 400 mm card is about 400 mm long, but the case only fits 366 mm. | Nothing. Worked as expected. |
| 11 | Processor has a cooler | AMD Ryzen 7 9700X + MSI B650M Gaming Plus WiFi | **FAIL:** The AMD Ryzen 7 9700X does not come with a cooler, and none is in the build. Without one it overheats and shuts off. | Nothing. Worked as expected. |
| 12 | Something makes the picture | AMD Ryzen 5 5600 + Built-in graphics (inside the processor) + MSI B550M PRO-VDH WiFi | **FAIL:** The AMD Ryzen 5 5600 has no built-in graphics, so the screen would stay black. This build needs a graphics card. | Nothing. Worked as expected. |
| 13 | Display cable matches the ports | Intel Core i3-14100 + MSI PRO H610M-G DDR4 + Built-in graphics (inside the processor) + USB-C video cable, 6 ft | **FAIL:** The picture comes from the motherboard (MSI PRO H610M-G DDR4), which has HDMI and DisplayPort ports but no USB-C port. Use a HDMI or DisplayPort cable instead. | Nothing. Worked as expected. |
| 14 | Power supply is strong enough | AMD Ryzen 9 9950X + Nvidia RTX 5080 16GB + MSI MAG A650BN PCIE5 650W Bronze | **FAIL:** The parts use up to about 665 watts, so the 650 watt supply is too weak and the PC could shut off under load. Use at least 900 watts. | Nothing. Worked as expected. |
| 15 | Power supply has the right cables | AMD Radeon RX 9070 XT 16GB + MSI MAG A650BN PCIE5 650W Bronze + AMD Ryzen 5 5600 | **OK:** The card needs two 8-pin cables, and the power supply has two. | Nothing. Worked as expected. |
| 16 | Power supply has the right cables (failing case) | AMD Radeon RX 9070 XT 16GB + Test-only one-cable power supply + AMD Ryzen 5 5600 | **FAIL:** The AMD Radeon RX 9070 XT 16GB needs two 8-pin cables, but the Test-only one-cable power supply only has one. | Nothing. Worked as expected. |
| 17 | Has Wi-Fi (warning when the customer asked for Wi-Fi) | MSI PRO H610M-G DDR4 | **WARN:** This motherboard has no Wi-Fi. Use a wired cable or add a USB Wi-Fi adapter. | Nothing. Worked as expected. |
| 18 | Website checks match Jarvis's checks | Ran 3,000 random builds through both the Python and the JavaScript compatibility engines | 0 differences | Nothing. |
| 19 | Jarvis conversation tests | 16 automated conversations: asks use and budget first, $500 build, 20 use and budget mixes, all 7 parts, refuses DDR4 on B650, refuses a weak power supply, RAID for business, cable by use, Wi-Fi, cheaper and step up, summary, support, files, price, compare, stays on topic | 16 of 16 passed | Fixed while testing: "hi" was not understood, "5070" was not recognized, "for 2000" was not read as a budget, "small business" was read as "small case", and part numbers like 9070 were read as a budget. |
| 20 | $500 build | Asked Jarvis: build me a $500 pc for school | Built a full PC for $479.00 with all 7 parts and every check passed | Nothing. |
| 21 | Weak power supply with no processor named | Asked: is the 9070 xt compatible with a 550w power supply | First version said yes, because it ignored the processor | Jarvis now assumes a typical 120 watt processor, says no, and offers the 650W supply. |
| 22 | Jarvis in the browser | Loaded the site, Jarvis started Python in the browser and answered | Once downloaded, Python started in about 1.5 seconds and each build plan took under 1 second. The first visit downloads Python (about 10 MB), so it takes longer on a slow connection | Nothing. |
| 23 | Build Rush full game | Played all 6 customers with one wrong part on purpose | Wrong part showed why it fails and took a heart. All 6 PCs booted. End screen: PERFECT SHIFT | Raised the rank scores so they mean more. |
| 24 | Build Rush lose | Picked wrong parts until out of hearts | Customer walked out, then the end screen showed SHIFT OVER and the final score | Nothing. |
| 25 | Every link and button | Clicked every link and button on all 6 screens at laptop and phone size | All worked. No page errors. Nothing ran off the side of the phone screen | The home page cards broke on phones because they shared a style name with the game cards. Renamed the game's style. |
