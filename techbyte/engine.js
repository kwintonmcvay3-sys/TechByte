// TechByte compatibility engine for the website (Parts Picker, Check, Summary, game).
// Same 14 checks as Tekvix's compat.py (tekvix/compat.py). tests/test_parity.py runs both and compares them.
(function(root){
"use strict";
const DB = root.TB_PARTS;
const P = DB.parts, CATS = DB.cats;
const REQUIRED = ["board","cpu","ram","ssd","psu","gpu","case","cable"];
const HEADROOM = 1.3, BASE_WATTS = 75;
const NUM = ["zero","one","two","three","four","five"];
const num = n => NUM[n] !== undefined ? NUM[n] : String(n);
const round50 = x => Math.ceil(x/50)*50;

function byCat(ids){ const out={}; ids.forEach(id=>{ const p=P[id]; if(p && p.cat!=="os") out[p.cat]=p; }); return out; }
const TYPICAL_CPU_WATTS = 125;  // used when there is a graphics card but no processor yet
// Peak draw: processor + graphics card + about 75 W for board, memory, drives, and fans
function powerNeed(by){ return (by.cpu?by.cpu.watts:TYPICAL_CPU_WATTS) + (by.gpu&&!by.gpu.builtin?by.gpu.watts:0) + BASE_WATTS; }
// The one power supply rule (same as compat.psu_required): the larger of the card maker's official minimum
// for the whole PC and peak draw + 30 percent, rounded UP to the next 50 W.
function psuRequired(by){ const draw=powerNeed(by), maker=by.gpu&&!by.gpu.builtin?(by.gpu.psu_rec||0):0; return [Math.max(maker,round50(draw*HEADROOM)),draw,maker]; }
function psuReason(by){ const [req,draw,maker]=psuRequired(by); const g=by.gpu;
  const room="The extra room covers the short power spikes graphics cards make and keeps the supply cool, quiet, and efficient";
  if(maker && maker>=round50(draw*HEADROOM)) return `the parts draw up to about ${draw} watts, but ${g.name.includes("Nvidia")?"Nvidia":(g.name.includes("AMD")||g.name.includes("Radeon"))?"AMD":"the card maker"} says to use at least ${maker} watts for the whole PC with the ${g.name}. ${room}`;
  return `the parts draw up to about ${draw} watts, and a supply should have about 30 percent more. ${room}`; }
function videoSource(by){
  const {cpu,gpu,board}=by;
  if(gpu && !gpu.builtin) return [gpu.outputs||[], "the "+gpu.name];
  if(cpu && cpu.igpu!=="none" && board) return [board.outputs||[], `the motherboard (${board.name})`];
  return [null,null];
}
function biosApplies(cpu, board){
  if(board.socket==="LGA1700") return cpu.name.startsWith("Intel Core i") && cpu.name.includes("-14");
  if(board.socket==="AM5") return cpu.name.includes(" 9") && cpu.name.includes("Ryzen");
  return false;
}
function check(ids, partial, needs){
  needs = needs || {};
  const by = byCat(ids);
  const {cpu,board,ram,ssd,raid,gpu,psu,cooler,cable} = by; const kase = by["case"];
  const out=[]; const add=(key,label,cats,status,text)=>out.push({key,label,cats,status,text});
  const missing = REQUIRED.filter(c=>!by[c]);
  if(missing.length && !partial) add("missing","All 7 parts plus a case",missing,"fail",`The build is missing: ${missing.map(c=>CATS[c].toLowerCase()).join(", ")}. Every PC needs a motherboard, processor, memory, storage, power supply, graphics (a card or built into the processor), a display cable, and a case.`);
  if(cpu && board){
    const ok = cpu.socket===board.socket;
    add("socket","Processor fits the motherboard",["cpu","board"],ok?"ok":"fail", ok?`Both use the ${cpu.socket} socket, so the processor fits.`:`The ${cpu.name} uses the ${cpu.socket} socket, but the ${board.name} has an ${board.socket} socket. The pins do not line up, so it will not fit.`);
    if(ok && board.bios_note && biosApplies(cpu,board)) add("bios","Motherboard is ready for this processor",["cpu","board"],"warn",board.bios_note);
  }
  if(ram && board){
    const ok = ram.mem===board.mem;
    add("memory","Memory type matches",["ram","board"],ok?"ok":"fail", ok?`The memory is ${ram.mem}, which this motherboard takes.`:`This memory is ${ram.mem}, but the ${board.name} only takes ${board.mem}. The notch is in a different place, so it will not go in.`);
    if(ok){ const ok2 = ram.sticks<=board.dimm; add("slots","Enough memory slots",["ram","board"],ok2?"ok":"fail", ok2?`The ${num(ram.sticks)} sticks fit the board's ${num(board.dimm)} memory slots.`:`This kit has ${num(ram.sticks)} sticks, but the board only has ${num(board.dimm)} slots.`); }
  }
  if(board && (ssd||raid)){
    const drives=[ssd,raid].filter(Boolean);
    const m2 = drives.filter(p=>p.iface==="M.2").reduce((s,p)=>s+(p.drives||1),0);
    const sata = drives.filter(p=>p.iface==="SATA").reduce((s,p)=>s+(p.drives||1),0);
    const cats = ["ssd","raid","board"].filter(c=>by[c]);
    if(m2>board.m2) add("storage","Drives fit the motherboard",cats,"fail", board.m2?`These drives need ${num(m2)} M.2 slots, but the ${board.name} only has ${num(board.m2)}.`:`The ${board.name} has no M.2 slot, so an M.2 drive has nowhere to go.`);
    else if(sata>board.sata) add("storage","Drives fit the motherboard",cats,"fail",`These drives need ${num(sata)} SATA ports, but the board only has ${num(board.sata)}.`);
    else { const parts=[]; if(m2) parts.push(`${num(m2)} M.2 slot${m2>1?"s":""} used of ${num(board.m2)}`); if(sata) parts.push(`${num(sata)} SATA port${sata>1?"s":""} used of ${num(board.sata)}`); add("storage","Drives fit the motherboard",cats,"ok","Room for every drive: "+parts.join(", ")+"."); }
  }
  if(raid && kase && raid.bays35){
    const ok = raid.bays35<=kase.bays35;
    add("bays","Room for the hard drives",["raid","case"],ok?"ok":"fail", ok?`The case has ${num(kase.bays35)} 3.5 inch bays for the ${num(raid.bays35)} hard drives.`:`The two hard drives need ${num(raid.bays35)} 3.5 inch bays, but the ${kase.name} only has ${num(kase.bays35)}.`);
  }
  if(board && kase){
    const ok = kase.fits.includes(board.size);
    add("case","Motherboard fits the case",["board","case"],ok?"ok":"fail", ok?`The ${board.size==="mATX"?"micro ATX":"ATX"} motherboard fits this case.`:`The ${board.name} is a full size ATX board, and the ${kase.name} only fits smaller micro ATX boards.`);
  }
  if(gpu && kase && !gpu.builtin){
    const ok = gpu.length<=kase.gpu_max;
    add("length","Graphics card fits the case",["gpu","case"],ok?"ok":"fail", ok?`A typical ${gpu.name} is about ${gpu.length} mm long, and the case fits up to ${kase.gpu_max} mm.`:`A typical ${gpu.name} is about ${gpu.length} mm long, but the case only fits ${kase.gpu_max} mm.`);
  }
  if(cpu && (!partial || cooler || !cpu.cooler)){
    if(cooler){
      const sockOk = cooler.sockets.includes(cpu.socket), tallOk = !kase || cooler.height<=kase.cooler_max;
      if(!sockOk) add("cooler","Processor has a cooler",["cpu","cooler"],"fail",`The ${cooler.name} does not have a mount for the ${cpu.socket} socket.`);
      else if(!tallOk) add("cooler","Processor has a cooler",["cooler","case"],"fail",`The cooler is ${cooler.height} mm tall, but the case only fits ${kase.cooler_max} mm.`);
      else add("cooler","Processor has a cooler",["cpu","cooler"],"ok",`The ${cooler.name} mounts on the ${cpu.socket} socket${kase?" and fits under the side panel":""}.`);
    } else if(cpu.cooler) add("cooler","Processor has a cooler",["cpu"],"ok","The processor comes with a cooler in the box.");
    else add("cooler","Processor has a cooler",["cpu","cooler"],"fail",`The ${cpu.name} does not come with a cooler, and none is in the build. Without one it overheats and shuts off.`);
  }
  if(cpu && (gpu || !partial)){
    if(gpu && !gpu.builtin) add("video","Something makes the picture",["gpu"],"ok",`The ${gpu.name} makes the picture.`);
    else if(cpu.igpu!=="none") add("video","Something makes the picture",["cpu","gpu"],"ok",`The ${cpu.name} has built-in graphics, so no graphics card is needed.`);
    else add("video","Something makes the picture",["cpu","gpu"],"fail",`The ${cpu.name} has no built-in graphics, so the screen would stay black. This build needs a graphics card.`);
  }
  if(cable){
    const [ports,where]=videoSource(by);
    if(ports){ const ok=ports.includes(cable.port); add("cable","Display cable matches the ports",["cable",gpu&&!gpu.builtin?"gpu":"board"],ok?"ok":"fail", ok?`The ${cable.port} cable plugs into ${where}.`:`The picture comes from ${where}, which has ${ports.join(" and ")} ports but no ${cable.port} port. Use a ${ports.join(" or ")} cable instead.`); }
  }
  if(psu && (cpu || (gpu && !gpu.builtin))){
    const [req]=psuRequired(by), why=psuReason(by); const cats=["psu"].concat(cpu?["cpu"]:[]).concat(gpu&&!gpu.builtin?["gpu"]:[]);
    if(psu.watts>=req) add("watts","Power supply is strong enough",cats,"ok",`This build needs at least ${req} watts: ${why}. The ${psu.watts} watt supply covers it.`);
    else add("watts","Power supply is strong enough",cats,"fail",`This build needs at least ${req} watts: ${why}. The ${psu.watts} watt supply is too small, so the PC could shut off under load. Use a supply rated ${req} watts or more.`);
  }
  if(psu && gpu && !gpu.builtin){
    if(gpu.pin16){
      if(psu.pin16) add("connector","Power supply has the right cables",["psu","gpu"],"ok","The card uses a 16-pin power cable, and the power supply has one built in.");
      else if(psu.pins8>=2) add("connector","Power supply has the right cables",["psu","gpu"],"warn","The card uses a 16-pin cable. This power supply has none, so use the adapter that comes with the card and two of its 8-pin cables.");
      else add("connector","Power supply has the right cables",["psu","gpu"],"fail","The card needs a 16-pin cable or two 8-pin cables, and this power supply has neither.");
    } else {
      const ok=gpu.pins8<=psu.pins8;
      add("connector","Power supply has the right cables",["psu","gpu"],ok?"ok":"fail", ok?`The card needs ${num(gpu.pins8)} 8-pin cable${gpu.pins8>1?"s":""}, and the power supply has ${num(psu.pins8)}.`:`The ${gpu.name} needs ${num(gpu.pins8)} 8-pin cables, but the ${psu.name} only has ${num(psu.pins8)}.`);
    }
  }
  if(needs.wifi && board) add("wifi","Has Wi-Fi",["board"],board.wifi?"ok":"warn", board.wifi?"The motherboard has Wi-Fi built in.":"This motherboard has no Wi-Fi. Use a wired cable or add a USB Wi-Fi adapter.");
  return out;
}
function suggestFix(ids, failed, cat){
  const cur = ids.find(i=>P[i]&&P[i].cat===cat); const base = cur?P[cur].price:0;
  const before = new Set(check(ids,true).filter(r=>r.status==="fail").map(r=>r.key));
  const rest = ids.filter(i=>!P[i]||P[i].cat!==cat);
  const cands=[];
  Object.keys(P).forEach(pid=>{ const p=P[pid];
    if(p.cat!==cat || pid===cur || (p.builtin && failed.key!=="video")) return;
    const res=check(rest.concat([pid]),true);
    if(res.some(r=>r.key===failed.key&&r.status==="fail")) return;
    if(res.some(r=>r.status==="fail"&&r.key!==failed.key&&!before.has(r.key))) return;
    cands.push([res.filter(r=>r.status==="fail").length, Math.abs(p.price-base), pid]);
  });
  cands.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||(a[2]<b[2]?-1:1));
  return cands.length?cands[0][2]:null;
}
function money(n){ return "$"+Number(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}); }
function total(ids){ return ids.reduce((s,id)=>s+(P[id]?P[id].price:0),0); }
const ROLE={cpu:"The processor is the brain of the computer. It runs every program.",cooler:"Keeps the processor from overheating.",board:"The motherboard connects every part together.",ram:"Memory holds the programs you have open right now.",ssd:"The main drive for Windows and your files. An SSD has no moving parts, so it is fast.",raid:"Two matching drives that save every file twice, so one dead drive does not lose your files.",gpu:"Makes the picture on your screen.",psu:"Turns wall power into the power the parts use.",case:"Holds and protects the parts and keeps air flowing.",cable:"Connects the computer to the monitor.",os:"The operating system."};
// Real photos from Wikimedia Commons (free licenses, credited on the page). Each part says if the photo is the exact model or a similar part.
const COMMONS="https://commons.wikimedia.org/wiki/";
// Part pictures: the clean cut-out (made by tools/make_cutouts.py) when there is one, or the original photo.
// The original photo is still used for the large view, where the photographer's credit is shown.
const CUT=DB.cutouts||{};
// A stand-in CPU photo whose printing names a different model has a "plain" copy with the printing removed.
function cutout(id){const p=P[id], c=p&&p.photo&&CUT[p.photo.file]; return c?(c.plain||c.src):null;}
function photo(id,w){const p=P[id]; if(!p||!p.photo) return null; if((w||250)<960&&cutout(id)) return cutout(id); const ph=p.photo, f=encodeURIComponent(ph.file), size=(w||250)<=250?250:(w<=500?500:960);
  // Direct thumbnail address on Wikimedia's image server (it allows the page to read the pixels, which the cutout needs)
  return "https://upload.wikimedia.org/wikipedia/commons/thumb/"+ph.h+"/"+f+"/"+(/\.tiff?$/i.test(ph.file)?"lossy-page1-"+size+"px-"+f+".jpg":size+"px-"+f);}
function photoPage(id){const p=P[id]; return p&&p.photo?COMMONS+"File:"+encodeURIComponent(p.photo.file):null;}
const MATCH={exact:"This exact model",kind:"Same kind of part",similar:"Similar part"};
root.TB = {P, CATS, REQUIRED, check, suggestFix, byCat, powerNeed, psuRequired, money, total, ROLE, checked: DB.checked, photo, cutout, photoPage, MATCH};
})(typeof window!=="undefined"?window:globalThis);
