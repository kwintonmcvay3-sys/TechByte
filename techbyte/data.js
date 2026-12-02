// TechByte Advisor: parts list file.
// Sample prices from November 2026. Every build and every recommendation comes from this list.

// ---------- Part categories ----------
const CATS = {cpu:"Processor", cooler:"Cooler", board:"Motherboard", ram:"Memory", ssd:"Storage (SSD)", hdd:"File drives (HDD)", gpu:"Video", psu:"Power supply", case:"Case", cable:"Display cable", addon:"Add-on"};

// Plain-words explanation of what each kind of part does
const ROLE = {
  cpu:"The processor is the brain of the computer. It runs every program.",
  cooler:"A cooler pulls heat away from the processor so it does not overheat and shut off.",
  board:"The motherboard is the main circuit board. Every other part plugs into it.",
  ram:"Memory holds the programs you have open right now. More memory lets you keep more open without slowing down.",
  ssd:"This drive holds Windows, your programs, and your files.",
  hdd:"Extra drives that hold files.",
  gpu:"This makes the picture you see on the monitor.",
  psu:"The power supply turns power from the wall outlet into the power the parts use.",
  case:"The case holds and protects the parts and keeps air flowing through them.",
  cable:"This cable connects the computer to the monitor.",
  addon:"An extra item for the setup."
};

// ---------- Parts catalog ----------
// socket: processor socket. ram: memory type the board takes. m2 / sata: storage connections on the board.
// outputs: video ports. pcie: 8-pin power cables a graphics card needs, or a power supply has. watts: power use or power supply size.
const P = {
  cpu_i3:{cat:"cpu",name:"Intel Core i3-14100",spec:"4 cores, LGA1700, built-in graphics, cooler included",price:120,socket:"LGA1700",igpu:true,cooler:true,watts:60,aka:["i3-14100","i3 14100","core i3","i3"]},
  cpu_8600g:{cat:"cpu",name:"AMD Ryzen 5 8600G",spec:"6 cores, AM5, strong built-in graphics, cooler included",price:190,socket:"AM5",igpu:true,cooler:true,watts:88,aka:["8600g","ryzen 5 8600g"]},
  cpu_5600:{cat:"cpu",name:"AMD Ryzen 5 5600",spec:"6 cores, AM4, cooler included, no built-in graphics",price:125,socket:"AM4",igpu:false,cooler:true,watts:76,aka:["ryzen 5 5600","r5 5600","5600"]},
  cpu_7600:{cat:"cpu",name:"AMD Ryzen 5 7600",spec:"6 cores, AM5, basic built-in graphics, cooler included",price:209,socket:"AM5",igpu:true,cooler:true,watts:88,aka:["ryzen 5 7600","r5 7600"]},
  cpu_9600x:{cat:"cpu",name:"AMD Ryzen 5 9600X",spec:"6 cores, AM5, basic built-in graphics, no cooler in the box",price:199,socket:"AM5",igpu:true,cooler:false,watts:88,aka:["9600x","ryzen 5 9600x"]},
  cpu_9700x:{cat:"cpu",name:"AMD Ryzen 7 9700X",spec:"8 cores, AM5, basic built-in graphics, no cooler in the box",price:299,socket:"AM5",igpu:true,cooler:false,watts:88,aka:["9700x","ryzen 7 9700x"]},
  cpu_7800x3d:{cat:"cpu",name:"AMD Ryzen 7 7800X3D",spec:"8 cores, AM5, extra game cache, no cooler in the box",price:337,socket:"AM5",igpu:true,cooler:false,watts:162,aka:["7800x3d","7800 x3d"]},
  cpu_9800x3d:{cat:"cpu",name:"AMD Ryzen 7 9800X3D",spec:"8 cores, AM5, fastest gaming chip here, no cooler in the box",price:449,socket:"AM5",igpu:true,cooler:false,watts:162,aka:["9800x3d","9800 x3d"]},

  cool_pa120:{cat:"cooler",name:"Thermalright Peerless Assassin 120 SE",spec:"Dual tower air cooler, fits AM4, AM5, and LGA1700",price:36,aka:["peerless assassin","pa120","tower cooler","air cooler"]},

  mb_h610:{cat:"board",name:"ASRock H610M",spec:"LGA1700, DDR4, micro ATX, 1 M.2 slot, 4 SATA ports, HDMI and DisplayPort",price:80,socket:"LGA1700",ram:"DDR4",size:"mATX",m2:1,sata:4,outputs:["HDMI","DisplayPort"],wifi:false,aka:["h610","h610m"]},
  mb_a320:{cat:"board",name:"Basic A320M board",spec:"AM4, DDR4, micro ATX, no M.2 slot, 4 SATA ports, HDMI",price:55,socket:"AM4",ram:"DDR4",size:"mATX",m2:0,sata:4,outputs:["HDMI"],wifi:false,aka:["a320","a320m"]},
  mb_b550:{cat:"board",name:"B550M WiFi board",spec:"AM4, DDR4, micro ATX, 1 M.2 slot, 4 SATA ports, Wi-Fi, HDMI and DisplayPort",price:100,socket:"AM4",ram:"DDR4",size:"mATX",m2:1,sata:4,outputs:["HDMI","DisplayPort"],wifi:true,aka:["b550","b550m"]},
  mb_b650m:{cat:"board",name:"ASRock B650M-HDV/M.2",spec:"AM5, DDR5, micro ATX, 2 M.2 slots, 4 SATA ports, HDMI and DisplayPort",price:100,socket:"AM5",ram:"DDR5",size:"mATX",m2:2,sata:4,outputs:["HDMI","DisplayPort"],wifi:false,aka:["b650m"]},
  mb_b650:{cat:"board",name:"MSI B650 Gaming Plus WiFi",spec:"AM5, DDR5, ATX, 2 M.2 slots, 4 SATA ports, Wi-Fi, HDMI and DisplayPort",price:120,socket:"AM5",ram:"DDR5",size:"ATX",m2:2,sata:4,outputs:["HDMI","DisplayPort"],wifi:true,aka:["b650","b650 gaming plus"]},
  mb_b850:{cat:"board",name:"MSI MAG B850 Tomahawk MAX WiFi",spec:"AM5, DDR5, ATX, 3 M.2 slots, 4 SATA ports, Wi-Fi 7, HDMI and DisplayPort",price:210,socket:"AM5",ram:"DDR5",size:"ATX",m2:3,sata:4,outputs:["HDMI","DisplayPort"],wifi:true,aka:["b850","tomahawk"]},

  ram_d4_16:{cat:"ram",name:"16GB DDR4-3200 (2 x 8GB)",spec:"DDR4, two sticks",price:120,type:"DDR4",gb:16,aka:["ddr4","16gb ddr4"]},
  ram_d4_32:{cat:"ram",name:"32GB DDR4-3200 (2 x 16GB)",spec:"DDR4, two sticks",price:230,type:"DDR4",gb:32,aka:["32gb ddr4"]},
  ram_d5_16:{cat:"ram",name:"16GB DDR5-6000 (2 x 8GB)",spec:"DDR5, two sticks",price:253,type:"DDR5",gb:16,aka:["ddr5","16gb ddr5"]},
  ram_d5_32:{cat:"ram",name:"32GB DDR5-6000 (2 x 16GB)",spec:"DDR5, two sticks",price:480,type:"DDR5",gb:32,aka:["32gb ddr5"]},

  ssd_500:{cat:"ssd",name:"500GB NVMe SSD",spec:"M.2 solid state drive, needs an M.2 slot",price:95,iface:"M.2",aka:["500gb nvme","500gb ssd"]},
  ssd_1tb:{cat:"ssd",name:"Kingston NV3 1TB NVMe SSD",spec:"M.2 solid state drive, PCIe 4.0, needs an M.2 slot",price:157,iface:"M.2",aka:["nvme","m.2","m.2 ssd","1tb nvme","nv3"]},
  ssd_2tb:{cat:"ssd",name:"WD Black SN850X 2TB NVMe SSD",spec:"M.2 solid state drive, PCIe 4.0, needs an M.2 slot",price:420,iface:"M.2",aka:["2tb nvme","sn850x"]},
  ssd_sata:{cat:"ssd",name:"1TB 2.5 inch SATA SSD",spec:"Solid state drive, uses a SATA port and cable, works on any board",price:110,iface:"SATA",aka:["sata ssd","2.5 inch ssd"]},

  hdd_raid2:{cat:"hdd",name:"2 x 2TB hard drives, RAID 1 mirror",spec:"Two matching 3.5 inch SATA hard drives, uses 2 SATA ports",price:150,iface:"SATA",drives:2,raid:"RAID 1",aka:["raid","raid 1","mirror","2tb hard drive","2tb hdd"]},
  hdd_raid4:{cat:"hdd",name:"2 x 4TB hard drives, RAID 1 mirror",spec:"Two matching 3.5 inch SATA hard drives, uses 2 SATA ports",price:260,iface:"SATA",drives:2,raid:"RAID 1",aka:["4tb raid","4tb hard drive","4tb hdd"]},

  igpu:{cat:"gpu",name:"Built-in graphics (inside the processor)",spec:"No card to buy. Only works if the processor has built-in graphics. Monitor plugs into the motherboard.",price:0,watts:0,pcie:0,builtin:true,aka:["built-in graphics","built in graphics","integrated graphics","onboard graphics"]},
  gpu_b570:{cat:"gpu",name:"Intel Arc B570 10GB",spec:"1080p gaming, about 150 watts, needs one 8-pin power cable, HDMI and DisplayPort",price:219,watts:150,pcie:1,outputs:["HDMI","DisplayPort"],aka:["b570","arc b570"]},
  gpu_7600:{cat:"gpu",name:"AMD Radeon RX 7600 8GB",spec:"1080p gaming, about 165 watts, needs one 8-pin power cable, HDMI and DisplayPort",price:339,watts:165,pcie:1,outputs:["HDMI","DisplayPort"],aka:["rx 7600","radeon 7600"]},
  gpu_5060ti:{cat:"gpu",name:"Nvidia RTX 5060 Ti 8GB",spec:"1080p high refresh, 1440p with upscaling, about 180 watts, needs one 8-pin power cable",price:499,watts:180,pcie:1,outputs:["HDMI","DisplayPort"],aka:["5060 ti","5060ti","rtx 5060"]},
  gpu_9070xt:{cat:"gpu",name:"AMD Radeon RX 9070 XT 16GB",spec:"1440p max settings, 4K with upscaling, about 300 watts, needs two 8-pin power cables",price:849,watts:304,pcie:2,outputs:["HDMI","DisplayPort"],aka:["9070 xt","9070xt","rx 9070"]},

  psu_500:{cat:"psu",name:"500W 80 Plus Bronze power supply",spec:"500 watts, one 8-pin graphics card cable",price:50,watts:500,pcie:1,aka:["500w","500 watt"]},
  psu_650:{cat:"psu",name:"650W 80 Plus Bronze power supply",spec:"650 watts, one 8-pin graphics card cable",price:60,watts:650,pcie:1,aka:["650w","650 watt"]},
  psu_750:{cat:"psu",name:"Corsair RM750e 750W Gold",spec:"750 watts, modular cables, three 8-pin graphics card cables",price:90,watts:750,pcie:3,aka:["750w","750 watt","rm750e"]},
  psu_850:{cat:"psu",name:"Seasonic Focus GX-850 850W Gold",spec:"850 watts, modular cables, four 8-pin graphics card cables",price:110,watts:850,pcie:4,aka:["850w","850 watt"]},

  case_office:{cat:"case",name:"Compact micro ATX office case",spec:"Small footprint, fits micro ATX boards only, room for 2 hard drives",price:60,fits:["mATX"],aka:["office case","compact case","small case"]},
  case_903:{cat:"case",name:"Montech AIR 903 MAX",spec:"ATX mid tower, mesh front, fans included",price:80,fits:["ATX","mATX"],aka:["903","montech"]},
  case_207:{cat:"case",name:"Lian Li Lancool 207",spec:"ATX mid tower, high airflow, four fans included",price:80,fits:["ATX","mATX"],aka:["lancool","207"]},

  cable_hdmi:{cat:"cable",name:"HDMI cable, 6 ft",spec:"HDMI 2.0, carries picture and sound",price:10,port:"HDMI",aka:["hdmi"]},
  cable_dp:{cat:"cable",name:"DisplayPort cable, 6 ft",spec:"DisplayPort 1.4, supports 144Hz and higher refresh rates",price:12,port:"DisplayPort",aka:["displayport","display port"]},
  cable_usbc:{cat:"cable",name:"USB-C video cable, 6 ft",spec:"USB-C on both ends, only works with a USB-C port that sends video",price:18,port:"USB-C",aka:["usb-c","usb c","usbc"]},

  add_surge:{cat:"addon",name:"Surge protector",spec:"Power strip with surge protection",price:25},
  add_ups:{cat:"addon",name:"Battery backup (UPS), 600VA",spec:"Keeps the PC on long enough to save and shut down",price:90},
  add_winhome:{cat:"addon",name:"Windows 11 Home license",spec:"Retail license",price:139},
  add_winpro:{cat:"addon",name:"Windows 11 Pro license",spec:"Adds BitLocker, Remote Desktop, and domain join",price:199},
  add_desk:{cat:"addon",name:"24 inch monitor, keyboard, and mouse",spec:"1080p monitor with HDMI and DisplayPort, basic wired set",price:130}
};

// Reasons used in many builds
const WHY = {
  igpu:"This processor has graphics built in, so there is no graphics card to buy. The monitor plugs into the motherboard.",
  hdmi:"An HDMI cable connects the PC to the monitor. Almost every monitor and TV has an HDMI port, and one cable carries both picture and sound. Plug it into the HDMI port on the back of the motherboard, because the picture comes from the processor's built-in graphics.",
  dp:"A DisplayPort cable connects the graphics card to the monitor. DisplayPort supports the high refresh rates (144Hz and up) that gaming monitors use. Plug it into the graphics card, not the motherboard, or the screen stays blank.",
  raid:"Two hard drives set up as RAID 1, also called a mirror. Every file is saved to both drives at the same time, so if one drive fails, the other still has every file and the office keeps working. Hard drives (HDD) are used here because they hold more files for less money, and stored records do not need top speed. Set it up with the motherboard's RAID setting or a Windows Storage Spaces two-way mirror. RAID 1 is not a backup, so keep a cloud copy too in case of fire, theft, or ransomware."
};

// ---------- Tested builds for each customer ----------
// Every build has all 7 parts: motherboard, processor, memory, storage, power supply, video (built in or a card), and a display cable. Plus a case.
const TIERS = {
  office:[
    {name:"Office Essentials",blurb:"A new, quiet desktop for email, documents, spreadsheets, and video calls.",
     parts:[
      ["cpu_i3","Four fast cores handle Office, web apps, and video calls without slowdowns. It has built-in graphics and a cooler in the box, so you buy nothing extra."],
      ["mb_h610","A simple board that uses DDR4 memory, which costs about half as much as DDR5 today. Ask the seller to confirm it is ready for 14th generation Intel chips."],
      ["ram_d4_16","16GB is the comfortable amount for many browser tabs plus Office. Two sticks work together and run faster than one."],
      ["ssd_500","SSD, not a hard drive (HDD): an SSD has no moving parts, so the PC starts in seconds and apps open fast. A hard drive costs less for the space but is much slower. 500GB is enough for office files, and OneDrive holds the rest."],
      ["igpu",WHY.igpu],
      ["psu_500","This PC uses very little power, so 500 watts is plenty and leaves room for a small graphics card later."],
      ["case_office","Small enough to sit on or under a desk, and it fits the micro ATX board."],
      ["cable_hdmi",WHY.hdmi]],
     upgrades:[["ssd_500","ssd_1tb","Your budget had room, so storage doubles to 1TB. That means years of files without cleanup."],["ram_d4_16","ram_d4_32","With budget left over, 32GB keeps heavy multitasking and large spreadsheets smooth."]]},
    {name:"Office Plus",blurb:"A faster desktop for heavy multitasking, big spreadsheets, and light photo or video work.",
     parts:[
      ["cpu_8600g","Six cores for heavier multitasking, with the strongest built-in graphics in the catalog. It can drive two monitors and light creative work with no graphics card."],
      ["mb_b650m","The lowest cost board for AMD's newest processor socket (AM5). You can put in a faster processor later without replacing the board."],
      ["ram_d5_16","Built-in graphics borrow some of the memory, so fast DDR5 memory in two sticks also makes the picture smoother."],
      ["ssd_1tb","SSD, not a hard drive (HDD): an SSD makes the PC start and open files in seconds. 1TB gives room for programs and several years of files."],
      ["igpu","The Ryzen 5 8600G has strong graphics built in, so no graphics card is needed. The monitor plugs into the motherboard."],
      ["psu_500","More than enough for a PC with no graphics card."],
      ["case_office","Compact, and it fits the micro ATX board."],
      ["cable_hdmi",WHY.hdmi]],
     upgrades:[["ram_d5_16","ram_d5_32","With budget left over, 32GB helps large spreadsheets, many tabs, and photo editing."]]}
  ],
  gamer:[
    {name:"1080p Starter",blurb:"The lowest cost new build that plays popular games well at 1080p.",
     parts:[
      ["cpu_5600","A proven six core gaming chip at a low price, with a cooler included. It uses the older AM4 socket on purpose, because that lets us use cheaper DDR4 memory."],
      ["mb_b550","Matches the AM4 processor, has Wi-Fi built in, and takes DDR4 memory."],
      ["ram_d4_16","16GB is the minimum for current games. DDR4 saves over $100 compared with DDR5 right now, and that money goes into the graphics card."],
      ["ssd_1tb","SSD, not a hard drive (HDD): games load much faster from an SSD, and a hard drive would mean long loading screens. 1TB holds Windows plus a handful of big games."],
      ["gpu_b570","The best value card in the catalog. This processor has no built-in graphics, so a card is required. Its 10GB of video memory helps with newer games at 1080p."],
      ["psu_500","The whole system needs about 300 watts at full load, so 500 watts gives a safe margin, and it has the one 8-pin cable this card needs."],
      ["case_903","Mesh front and included fans keep parts cool without buying extra fans."],
      ["cable_dp",WHY.dp]],
     upgrades:[["gpu_b570","gpu_7600","Your budget had room, so the graphics card steps up for higher frame rates at 1080p."],["ram_d4_16","ram_d4_32","With budget left over, 32GB helps if you stream or keep apps open while gaming."]]},
    {name:"1080p High Refresh",blurb:"Smooth high frame rates at 1080p and solid 1440p with upscaling.",
     parts:[
      ["cpu_7600","Fast in games and it comes with a cooler. It uses the AM5 socket, so you can drop in a faster chip years from now."],
      ["mb_b650","A full size AM5 board with Wi-Fi and strong power parts, ready for a future processor upgrade."],
      ["ram_d5_16","AM5 boards only take DDR5. Memory prices are very high this year, so 16GB keeps the build in budget. You can add more later."],
      ["ssd_1tb","SSD, not a hard drive (HDD): fast load times and space for your main games."],
      ["gpu_5060ti","The biggest share of a gaming budget belongs here. This card runs popular online games at very high frame rates and supports DLSS, which raises frame rates."],
      ["psu_750","Gold rated, so it wastes less power as heat, with enough room to move to a stronger graphics card later."],
      ["case_207","High airflow with four fans included, and room for long graphics cards."],
      ["cable_dp",WHY.dp]],
     upgrades:[["ram_d5_16","ram_d5_32","With budget left over, 32GB is the comfortable amount for new games and streaming."]]},
    {name:"1440p Performance",blurb:"Max settings at 1440p and a strong start on 4K with upscaling.",
     parts:[
      ["cpu_7800x3d","Its extra cache makes it one of the fastest gaming processors you can buy, and it costs much less than the newest model."],
      ["cool_pa120","This chip does not include a cooler. This air cooler is quiet, inexpensive, and has no liquid to leak."],
      ["mb_b650","Handles this processor without trouble and keeps money free for the graphics card."],
      ["ram_d5_32","32GB is the right amount for a high end gaming PC, and 6000 speed is the sweet spot for Ryzen."],
      ["ssd_1tb","SSD, not a hard drive (HDD): fast storage for Windows and your current games. A second drive is an easy upgrade later."],
      ["gpu_9070xt","Runs 1440p at max settings and has 16GB of video memory, so it will not run short in new games."],
      ["psu_850","This graphics card can pull about 300 watts by itself and needs two 8-pin cables. 850 watts keeps the system stable with room to spare."],
      ["case_207","Strong airflow for hot parts and space for a large graphics card."],
      ["cable_dp",WHY.dp]],
     upgrades:[["ssd_1tb","ssd_2tb","With budget left over, 2TB means you can keep many more games installed."]]},
    {name:"1440p High Refresh Flagship",blurb:"Top tier frame rates at 1440p and comfortable 4K with upscaling.",
     parts:[
      ["cpu_9800x3d","The fastest gaming processor in the catalog. It is the right pick when you want the highest frame rates for competitive play."],
      ["cool_pa120","No cooler comes with this chip. This dual tower air cooler keeps it cool and quiet."],
      ["mb_b850","A newer board with Wi-Fi 7, more fast storage slots, and stronger power parts for a top processor."],
      ["ram_d5_32","32GB at 6000 speed is the ideal match for this processor."],
      ["ssd_2tb","SSD, not a hard drive (HDD): 2TB holds a large game library on fast storage."],
      ["gpu_9070xt","The strongest graphics card in the catalog, with 16GB of video memory for high settings."],
      ["psu_850","Plenty of clean power for a 300 watt graphics card and a top processor, with the two 8-pin cables the card needs."],
      ["case_207","High airflow keeps these parts cool under long gaming sessions."],
      ["cable_dp",WHY.dp]]}
  ],
  business:[
    {name:"Front Desk Workstation",blurb:"A desktop for scheduling, invoicing, email, and web apps, with mirrored drives so the office does not lose its files.",
     parts:[
      ["cpu_i3","Plenty of speed for QuickBooks, scheduling software, and web apps, with built-in graphics and a cooler included."],
      ["mb_h610","Uses lower cost DDR4 memory and has wired Ethernet, which is more reliable than Wi-Fi for a business PC. It has the SATA ports the two file drives need."],
      ["ram_d4_16","16GB keeps a business app, email, and a browser running together without slowdowns."],
      ["ssd_500","SSD for Windows and programs, so the PC starts fast every morning. Business files go on the mirrored hard drives, not here."],
      ["hdd_raid2",WHY.raid],
      ["igpu",WHY.igpu],
      ["psu_500","Low power use means a lower power bill and less heat."],
      ["case_office","Small enough for a counter or a reception desk, with room for the two hard drives."],
      ["cable_hdmi",WHY.hdmi]],
     upgrades:[["ssd_500","ssd_1tb","Your budget had room, so the main drive doubles to 1TB."]]},
    {name:"Business Workhorse",blurb:"For staff who multitask all day with large files and two monitors, with mirrored drives for the files.",
     parts:[
      ["cpu_8600g","Six cores for heavy multitasking and strong built-in graphics for two monitors, with no graphics card to buy or maintain."],
      ["mb_b650m","Uses AMD's newest socket (AM5), so the processor can be upgraded later instead of buying a new PC."],
      ["ram_d5_16","Fast DDR5 in two sticks helps both general speed and the built-in graphics."],
      ["ssd_1tb","SSD for Windows and programs, so everything opens fast. Files are kept safe on the mirrored hard drives."],
      ["hdd_raid2",WHY.raid],
      ["igpu","The Ryzen 5 8600G has strong graphics built in and can run two monitors, so no graphics card is needed."],
      ["psu_500","Efficient and more than enough for this system."],
      ["case_office","Compact, easy to place in an office, and holds the two hard drives."],
      ["cable_hdmi",WHY.hdmi]],
     upgrades:[["ram_d5_16","ram_d5_32","With budget left over, 32GB helps large spreadsheets and heavy multitasking."]]},
    {name:"Owner or Creator Workstation",blurb:"For design, video, large data files, or running several heavy programs at once, with large mirrored drives.",
     parts:[
      ["cpu_9700x","Eight efficient cores speed up exports, large spreadsheets, and running many programs at once. Its built-in graphics drive your monitors."],
      ["cool_pa120","This processor does not include a cooler. This one is quiet, which matters in an office."],
      ["mb_b650","A full size board with Wi-Fi, extra drive connections for the file drives, and room for upgrades."],
      ["ram_d5_32","32GB is the working amount for creative software and big files."],
      ["ssd_1tb","SSD for Windows, programs, and current projects, so big files open fast."],
      ["hdd_raid4",WHY.raid],
      ["igpu",WHY.igpu],
      ["psu_500","There is no graphics card, so 500 watts covers this system with a wide margin."],
      ["case_903","Fits the full size board and the two hard drives, with good airflow."],
      ["cable_hdmi",WHY.hdmi]]}
  ]
};
const LABEL = {office:"office worker", gamer:"gamer", business:"small business"};

function money(n){return "$"+n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});}
function round2(n){return Math.round(n*100)/100;}

// Reason for a part: the tested build's reason for this customer, then any build's reason, then what the part does
function reasonFor(id, profile){
  const find=list=>{for(const t of list||[]){for(const [pid,why] of t.parts){if(pid===id) return why;}for(const [,to,why] of (t.upgrades||[])){if(to===id) return why;}}return null;};
  return find(TIERS[profile]) || Object.keys(TIERS).map(k=>find(TIERS[k])).find(Boolean) || ROLE[(P[id]||{}).cat] || "Chosen to fit the build.";
}

// Add-ons chosen by the option toggles
function addonItems(profile, opts, items){
  const out=[];
  if(opts.storm){
    out.push(profile==="business"
      ? {id:"add_ups",why:"Storms and power flickers are common in Oklahoma. A battery backup gives staff time to save work and shut down, and it protects against surges."}
      : {id:"add_surge",why:"Low cost protection against the power surges that come with Oklahoma storm season."});
  }
  if(opts.win){
    out.push(profile==="business"
      ? {id:"add_winpro",why:"Pro adds BitLocker drive encryption and Remote Desktop, which a business should have for customer data."}
      : {id:"add_winhome",why:"A new build has no operating system. Home covers everyday use and gaming."});
  }
  if(opts.desk) out.push({id:"add_desk",why:"Everything needed to start using the PC on day one. The monitor has both HDMI and DisplayPort."});
  return out;
}
function totals(items, taxPct){
  const sub = items.reduce((s,it)=>s+P[it.id].price,0);
  const tax = round2(sub*taxPct/100);
  return {sub, tax, total:round2(sub+tax)};
}
// Pick the best tier that fits the budget, then spend what is left on upgrades
function makeBuild(profile, budget, opts, taxPct, forceTier){
  const tiers = TIERS[profile];
  const full = (parts)=>{ const core=parts.map(([id,why])=>({id,why})); return core.concat(addonItems(profile,opts,core)); };
  let idx = 0;
  if(forceTier!=null){ idx = Math.max(0,Math.min(tiers.length-1,forceTier)); }
  else if(budget){ for(let i=0;i<tiers.length;i++){ if(totals(full(tiers[i].parts),taxPct).total<=budget) idx=i; } }
  const tier = tiers[idx];
  let parts = tier.parts.map(p=>p.slice());
  if(forceTier==null && budget){
    for(const [from,to,why] of (tier.upgrades||[])){
      const trial = parts.map(p=>p[0]===from?[to,why]:p);
      if(totals(full(trial),taxPct).total<=budget) parts = trial;
    }
  }
  return {profile, tierIndex:idx, title:tier.name, blurb:tier.blurb, items:parts.map(([id,why])=>({id,why}))};
}

// ---------- Compatibility checks, the same ones a technician runs before ordering ----------
const REQUIRED = ["board","cpu","ram","ssd","psu","gpu","cable","case"];
function byCat(items){const by={}; items.forEach(it=>{const p=P[it.id]; if(p&&p.cat!=="addon") by[p.cat]=p;}); return by;}
function videoSource(by){
  const {cpu,gpu,board}=by;
  if(gpu&&!gpu.builtin) return {ports:gpu.outputs||[],where:`the ${gpu.name}`};
  if(cpu&&cpu.igpu&&board) return {ports:board.outputs||[],where:`the motherboard (${board.name})`};
  return null;
}
function num(n){return ["zero","one","two","three","four","five"][n]||String(n);}
function powerNeed(by){return (by.cpu?by.cpu.watts:0)+(by.gpu?by.gpu.watts:0)+75;}
// Each check: key, label, cats (the part types it compares), ok, text (plain words)
// partial:true skips checks whose parts are not chosen yet (used by the parts picker and the advisor)
function checkBuild(items, partial){
  const by=byCat(items); const out=[]; const {cpu,board,ram,ssd,hdd,gpu,psu,cooler,cable}=by; const cs=by["case"];
  const add=(key,label,cats,ok,text)=>out.push({key,label,cats,ok,text});
  const missing=REQUIRED.filter(c=>!by[c]);
  if(missing.length&&!partial) add("missing","All 7 parts",missing,false,`The build is missing: ${missing.map(c=>CATS[c].toLowerCase()).join(", ")}. Every build needs a motherboard, processor, memory, storage, power supply, video, a display cable, and a case.`);
  if(cpu&&board) add("socket","Processor fits the board",["cpu","board"],cpu.socket===board.socket,cpu.socket===board.socket?`The processor and motherboard both use the ${cpu.socket} socket, so the processor fits.`:`The ${cpu.name} uses the ${cpu.socket} socket, but the ${board.name} has an ${board.socket} socket. The pins are in different places, so the processor physically will not fit.`);
  if(ram&&board) add("memory","Memory matches the board",["ram","board"],ram.type===board.ram,ram.type===board.ram?`The memory is ${ram.type}, which is what this motherboard takes.`:`This memory is ${ram.type}, but the ${board.name} only takes ${board.ram}. The notch in the stick is in a different place, so it will not go in the slot.`);
  if(board&&(ssd||hdd)){
    const m2=(ssd&&ssd.iface==="M.2"?1:0); const sata=(ssd&&ssd.iface==="SATA"?1:0)+(hdd?(hdd.drives||1):0);
    const okm=m2<=board.m2, oks=sata<=board.sata, ok=okm&&oks;
    let text;
    if(!okm) text=board.m2===0?`The ${ssd.name} is an M.2 drive, but the ${board.name} has no M.2 slot. Pick a SATA SSD, or a board with an M.2 slot.`:`There are more M.2 drives than M.2 slots on the ${board.name}.`;
    else if(!oks) text=`The drives need ${sata} SATA ports, but the ${board.name} only has ${board.sata}.`;
    else text=[ssd?(ssd.iface==="M.2"?(board.m2===1?"The NVMe SSD goes in the board's M.2 slot.":`The NVMe SSD goes in one of the board's ${num(board.m2)} M.2 slots.`):"The SATA SSD connects to a SATA port with a data cable."):"",hdd?`The ${num(hdd.drives||1)} hard drives use ${num(hdd.drives||1)} of the board's ${num(board.sata)} SATA ports.`:""].filter(Boolean).join(" ");
    add("storage","Storage fits the board",["ssd","hdd","board"].filter(c=>by[c]),ok,text);
  }
  if(board&&cs){const fits=cs.fits.includes(board.size); add("case","Board fits the case",["board","case"],fits,fits?`The ${board.size==="mATX"?"micro ATX":"ATX"} motherboard fits the case.`:`The ${board.name} is a full size ATX board, and the ${cs.name} only fits smaller micro ATX boards.`);}
  if(cpu&&(!partial||cooler||!cpu.cooler)){const cool=cpu.cooler||!!cooler; add("cooler","Processor has a cooler",["cpu","cooler"].filter(c=>by[c]),cool,cool?(cooler?"A separate cooler is included for the processor.":"The processor comes with its own cooler in the box."):`The ${cpu.name} does not come with a cooler, and none is in the build. Without one it overheats and shuts off in seconds.`);}
  if(cpu&&(gpu||!partial)){
    let ok,text;
    if(gpu&&!gpu.builtin){ok=true;text=`The ${gpu.name} makes the picture.`;}
    else if(cpu.igpu){ok=true;text=`The ${cpu.name} has built-in graphics, so no graphics card is needed.`;}
    else{ok=false;text=`The ${cpu.name} has no built-in graphics, so the screen would stay blank. This build needs a graphics card.`;}
    add("video","Something makes the picture",["cpu","gpu"].filter(c=>by[c]),ok,text);
  }
  if(cable){
    const src=videoSource(by);
    if(src){const ok=src.ports.includes(cable.port); add("cable","Display cable matches the ports",["cable",gpu&&!gpu.builtin?"gpu":"board"],ok,ok?`The ${cable.port} cable plugs into ${src.where}.`:`The picture comes from ${src.where}, which has ${src.ports.join(" and ")} ports but no ${cable.port} port. Use ${src.ports.length>1?"an "+src.ports.join(" or a ")+" cable":"an "+src.ports[0]+" cable"} instead.`);}
  }
  if(psu&&cpu){const need=powerNeed(by); const okp=psu.watts>=need*1.3; add("watts","Power supply is strong enough",["psu","cpu"].concat(gpu&&!gpu.builtin?["gpu"]:[]),okp,okp?`The parts use about ${need} watts. The ${psu.watts} watt power supply leaves safe room to spare.`:`The parts use about ${need} watts, and a power supply should have about 30 percent extra. The ${psu.watts} watt supply is too weak, so the PC would shut off under load. Use at least ${Math.ceil(need*1.3/50)*50} watts.`);}
  if(psu&&gpu&&!gpu.builtin){const okc=(gpu.pcie||0)<=(psu.pcie||0); add("connector","Power supply has the right cables",["psu","gpu"],okc,okc?`The graphics card needs ${num(gpu.pcie)} 8-pin power cable${gpu.pcie>1?"s":""}, and the power supply has ${num(psu.pcie)}.`:`The ${gpu.name} needs ${num(gpu.pcie)} 8-pin power cables, but the ${psu.name} only has ${num(psu.pcie)}. The card would not get enough power to start.`);}
  return out;
}
// Find a part of one category that passes the failed check, closest in price to the original
function suggestFix(items, check, cat){
  const cur=items.find(it=>P[it.id]&&P[it.id].cat===cat); const base=cur?P[cur.id].price:0;
  const failedBefore=checkBuild(items,true).filter(c=>!c.ok).map(c=>c.key);
  const cands=Object.keys(P).filter(id=>P[id].cat===cat&&(!cur||id!==cur.id)&&!(check.key!=="video"&&P[id].builtin)).filter(id=>{
    const trial=items.filter(it=>!P[it.id]||P[it.id].cat!==cat).concat([{id}]);
    const res=checkBuild(trial,true); const same=res.find(c=>c.key===check.key); if(same&&!same.ok) return false;
    // the fix must not create a new problem
    return !res.some(c=>!c.ok&&c.key!==check.key&&!failedBefore.includes(c.key));
  });
  // prefer the part that leaves the fewest problems, then the closest price
  const fails=id=>checkBuild(items.filter(it=>!P[it.id]||P[it.id].cat!==cat).concat([{id}]),true).filter(c=>!c.ok).length;
  cands.sort((a,b)=>fails(a)-fails(b)||Math.abs(P[a].price-base)-Math.abs(P[b].price-base));
  return cands[0]||null;
}
function parseBudget(t){
  t=String(t);
  let m=t.match(/\$\s*(\d{1,2},\d{3}|\d{3,5})/); if(m) return parseInt(m[1].replace(/,/g,""),10);
  m=t.match(/\b(\d+(?:\.\d+)?)\s*k\b/i); if(m) return Math.round(parseFloat(m[1])*1000);
  // a bare number counts only when the message talks about money, or is just the number
  const money=/\b(budget|dollars?|bucks|spend|around|about|under|up to|max|maximum|price)\b/i.test(t)||/^\s*\d[\d,]*\s*$/.test(t);
  if(!money) return null;
  // ignore model numbers like 9070 XT, i3-14100, 7800X3D, 750W
  const clean=t.replace(/\b(?=[a-z0-9-]*[a-z])(?=[a-z0-9-]*\d)[a-z0-9-]+\b/gi," ").replace(/\b\d{3,5}\s+(x3d|xt|ti|watts?|gb|tb|mhz|hz|va)\b/gi," ");
  m=clean.match(/\b(\d{1,2},\d{3}|\d{3,5})\b/); if(m) return parseInt(m[1].replace(/,/g,""),10);
  return null;
}
function parseProfile(t){
  t=t.toLowerCase();
  if(/\b(business|shop|store|employees?|staff|clients?|point of sale|pos|quickbooks|invoic|front desk|company|llc|office manager|dental|clinic)\b/.test(t)) return "business";
  if(/\b(gam(e|es|er|ing)|fortnite|fps|esports|minecraft|roblox|stream(ing)?|1440p|4k|valorant|call of duty)\b/.test(t)) return "gamer";
  if(/\b(office|work|school|student|email|excel|word|spreadsheets?|zoom|teams|home|homework|browsing|documents?)\b/.test(t)) return "office";
  return null;
}
// Find catalog parts named in a message. One part per category, the longest name wins.
function partsInText(t){
  const low=" "+String(t).toLowerCase().replace(/[^a-z0-9.+ -]+/g," ").replace(/\s+/g," ")+" ";
  const best={};
  Object.entries(P).forEach(([id,p])=>{(p.aka||[]).forEach(a=>{
    const re=new RegExp("(^|[^a-z0-9])"+a.replace(/[.+]/g,"\\$&")+"([^a-z0-9]|$)");
    if(re.test(low)&&(!best[p.cat]||a.length>best[p.cat].len)) best[p.cat]={id,len:a.length,at:low.search(re)};
  });});
  return Object.values(best).sort((a,b)=>a.at-b.at).map(b=>b.id);
}

// ---------- Knowledge file search ----------
function norm(s){return " "+String(s).toLowerCase().replace(/['’]/g,"").replace(/[^a-z0-9.+ ]+/g," ").replace(/\s+/g," ")+" ";}
function matchArticles(kb,text){
  const t=norm(text); const out=[];
  (kb&&kb.articles||[]).forEach(a=>{
    let score=0;
    (a.keywords||[]).forEach(k=>{const kk=norm(k); if(kk.trim()&&t.includes(kk)) score+=2*kk.trim().split(" ").length;});
    if(score>0) out.push({article:a,score});
  });
  out.sort((x,y)=>y.score-x.score);
  return out;
}

// ---------- Build game ----------
const PERF={cpu_i3:{g:45,w:40,i:8},cpu_8600g:{g:60,w:62,i:30},cpu_5600:{g:62,w:58,i:0},cpu_7600:{g:75,w:66,i:8},cpu_9600x:{g:80,w:72,i:8},cpu_9700x:{g:82,w:88,i:8},cpu_7800x3d:{g:95,w:84,i:8},cpu_9800x3d:{g:100,w:90,i:8},
  gpu_b570:{a:55,b:35},gpu_7600:{a:60,b:38},gpu_5060ti:{a:78,b:55},gpu_9070xt:{a:100,b:92}};
const SLOTS=["case","board","cpu","cooler","ram","ssd","hdd","cable","gpu","psu"];
const OPTIONAL_SLOTS=["cooler","hdd"];
// Startup checks in the order a real PC fails. slots = {cpu:"cpu_7600", ...}
function simChecks(slots){
  const items=Object.values(slots).filter(Boolean).map(id=>({id}));
  const by=byCat(items); const res={}; checkBuild(items,true).forEach(c=>{res[c.key]=c;});
  const {cpu,board,ram,ssd,gpu,psu,cable}=by; const cs=by["case"];
  const out=[]; const add=(label,ok,text)=>out.push({label,ok,text});
  add("Power supply",!!psu,psu?`${psu.watts} watt supply is connected.`:"No power. Nothing happens when you press the button. Add a power supply.");
  add("Motherboard",!!board,board?`${board.name} powers up.`:"There is no motherboard, so the parts have nothing to plug into.");
  if(!cpu) add("Processor",false,"No processor installed. The board has power but cannot think.");
  else if(res.socket) add("Processor",res.socket.ok,res.socket.text);
  if(cpu) add("Cooling",res.cooler?res.cooler.ok:cpu.cooler,res.cooler?res.cooler.text:"Using the cooler that came with the processor.");
  if(!ram) add("Memory",false,"No memory installed. A real board would beep at you here.");
  else if(res.memory) add("Memory",res.memory.ok,res.memory.ok?`${ram.gb}GB of ${ram.type} detected.`:res.memory.text);
  if(psu&&gpu&&!gpu.builtin&&res.connector) add("Graphics power",res.connector.ok,res.connector.text);
  if(cpu){
    if(!gpu) add("Display",false,"There is nothing in the video slot. Pick built-in graphics or a graphics card.");
    else if(res.video) add("Display",res.video.ok,res.video.text);
  }
  if(cpu&&gpu&&(res.video?res.video.ok:true)){
    if(!cable) add("Display cable",false,"Blank screen. Nothing connects the PC to the monitor. Add a display cable.");
    else if(res.cable) add("Display cable",res.cable.ok,res.cable.text);
  }
  if(!ssd) add("Boot drive",false,"No boot device found. Add a storage drive for Windows.");
  else if(res.storage) add("Boot drive",res.storage.ok,res.storage.ok?`${ssd.name} found. ${res.storage.text}`:res.storage.text);
  if(!cs) add("Case",false,"The parts are loose on the bench. Add a case.");
  else if(res["case"]) add("Case",res["case"].ok,res["case"].text);
  if(res.watts) add("Power headroom",res.watts.ok,res.watts.text);
  return out;
}
function simCost(slots){return SLOTS.reduce((s,k)=>s+(slots[k]?P[slots[k]].price:0),0);}
function simScores(slots){
  const c=PERF[slots.cpu]||{g:0,w:0,i:0}; const real=slots.gpu&&PERF[slots.gpu]; const v=real?PERF[slots.gpu]:{a:c.i,b:Math.round(c.i*0.4)}; const gb=slots.ram?P[slots.ram].gb:0; const bonus=gb>=32?3:0;
  return {work:Math.min(100,Math.round(c.w*0.7+(gb>=32?30:20))),g1080:Math.min(100,Math.round(0.35*c.g+0.65*v.a)+bonus),g1440:Math.min(100,Math.round(0.35*c.g+0.65*v.b)+bonus)};
}
if(typeof module!=="undefined") module.exports={P,TIERS,CATS,ROLE,REQUIRED,makeBuild,checkBuild,suggestFix,reasonFor,totals,addonItems,parseBudget,parseProfile,partsInText,matchArticles,simChecks,simCost,simScores,SLOTS};
