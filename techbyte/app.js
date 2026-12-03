(function(){
"use strict";
const $=id=>document.getElementById(id);
const {P,CATS,check,suggestFix,money,total,ROLE,photo,photoPage,MATCH}=window.TB;
// Small photo button; tap it to see the big photo, what it shows, and who took it
function thumb(id,size){const u=photo(id,size>100?480:200); const p=P[id];
  if(!u) return `<span class="thumb none" aria-hidden="true">${p&&p.builtin?"Built in":""}</span>`;
  return `<button type="button" class="thumb" data-photo="${id}" title="See a photo of the ${esc(p.name)}"><img src="${u}" alt="${esc(p.name)}" loading="lazy" onerror="this.parentNode.classList.add('none');this.remove()"></button>`;}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const PYODIDE_BASE=window.PYODIDE_BASE||"https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
const USES=[["Gaming","gaming",'<path d="M10 22h20a6 6 0 0 1 6 7l-1 4a3 3 0 0 1-5 1l-4-4H14l-4 4a3 3 0 0 1-5-1l-1-4a6 6 0 0 1 6-7z" fill="currentColor"/>'],
  ["School","school",'<path d="M4 16 20 9l16 7-16 7z" fill="currentColor"/><path d="M10 20v7c3 3 17 3 20 0v-7" fill="none" stroke="currentColor" stroke-width="2.5"/>'],
  ["Office work","office work",'<rect x="6" y="9" width="28" height="18" rx="2" fill="currentColor"/><rect x="15" y="29" width="10" height="3" fill="currentColor"/>'],
  ["Video editing","video editing",'<rect x="5" y="11" width="22" height="18" rx="3" fill="currentColor"/><path d="m29 17 7-4v14l-7-4z" fill="currentColor"/>'],
  ["Streaming","gaming and streaming",'<circle cx="20" cy="20" r="5" fill="currentColor"/><path d="M11 11a13 13 0 0 0 0 18M29 11a13 13 0 0 1 0 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>'],
  ["Programming","programming",'<path d="m14 13-7 7 7 7M26 13l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'],
  ["Small business","my small business",'<path d="M6 16h28l-2-7H8z" fill="currentColor"/><rect x="8" y="18" width="24" height="13" fill="currentColor" opacity=".7"/>'],
  ["Family PC","a family pc for photos and homework",'<circle cx="14" cy="14" r="4" fill="currentColor"/><circle cx="27" cy="16" r="3" fill="currentColor"/><path d="M6 31c0-6 4-10 8-10s8 4 8 10zM21 31c0-5 3-8 6-8s6 3 6 8z" fill="currentColor"/>']];
const SAMPLES=[
  {title:"Dana's office PC ($550 budget)",use:"office work",budget:550,ids:["cpu_i5_14400","mb_h610m_g","ram_d4_16","ssd_p300_512","gpu_igpu","psu_a550bn","case_q300l","cable_hdmi"]},
  {title:"Marcus's 1080p gaming PC ($1,100 budget)",use:"gaming",budget:1100,ids:["cpu_i5_14400f","mb_h610m_g","ram_d4_16","ssd_nv3_1tb","gpu_5060","psu_a550bn","case_q300l","cable_dp"]},
  {title:"Bright Smile Dental front desk ($1,300 budget)",use:"a small business that cannot lose its files",budget:1300,ids:["cpu_i5_14400","mb_h610m_g","ram_d4_32","ssd_nv3_2tb","gpu_igpu","raid_hdd4","psu_a550bn","case_q300l","cable_hdmi"]}];
let sampleIdx=0;

// The build the Check and Summary screens show: the last one from Jarvis or the Parts Picker
const state={current:null,jb:null,lastMind:null,tax:8.625,os:false};
function whyFor(id){const p=P[id]; return (ROLE[p.cat]||"")+" "+p.spec+".";}
function setCurrent(from,title,useLabel,ids,whys,budget){state.current={from,title,useLabel,ids:ids.slice(),whys:whys||{},budget:budget||null};}
function sourceLine(p){
  if(p.builtin) return "Included with the processor";
  const live=p.live?` <a href="${esc(p.live)}" target="_blank" rel="noopener">Check today's price</a>`:"";
  return `${esc(p.src)}, ${esc(p.date)}.${live}`;
}
function rowHtml(id,why){const p=P[id];
  return `<li><span class="cat">${esc(CATS[p.cat])}</span><span class="pmain">${thumb(id)}<span><span class="pname">${esc(p.name)}</span><br><span class="spec">${esc(p.spec)}</span><br><span class="src">${sourceLine(p)}</span></span></span><span class="price">${money(p.price)}</span>${why?`<span class="why"><b>Why:</b> ${esc(why)}</span>`:""}</li>`;}
function checkHtml(c){return `<li class="${c.status}">${esc(c.text)}</li>`;}
function totalsHtml(ids,osId){
  const sub=total(ids)+(osId?P[osId].price:0); const tax=Math.round(sub*state.tax)/100;
  return `<span>Parts${osId?" and Windows":""}</span><span>${money(sub)}</span><span>Sales tax (${state.tax}%)</span><span>${money(tax)}</span><span class="grand">Total</span><span class="grand">${money(sub+tax)}</span>`;
}

// ================= Intro =================
(function intro(){
  const el=$("intro"); if(!el) return;
  const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let seen=false; try{seen=sessionStorage.getItem("tb_intro")==="1";}catch(_){}
  if(seen||reduced||/[?&]nointro\b/.test(location.search)){ el.remove(); document.body.classList.add("ready"); return; }
  document.body.classList.add("intro-on");
  const words=["Starting Jarvis","Loading 60 parts with real prices","Warming up 14 compatibility checks","Ready"];
  let i=0; const t=setInterval(()=>{ i=Math.min(i+1,words.length-1); const b=$("introBoot"); if(b) b.textContent=words[i]; },620);
  const done=()=>{ clearInterval(t); if(el.classList.contains("out")) return; el.classList.add("out"); document.body.classList.remove("intro-on"); document.body.classList.add("ready");
    try{sessionStorage.setItem("tb_intro","1");}catch(_){} setTimeout(()=>el.remove(),700); };
  setTimeout(done,2700); $("introSkip").onclick=done; el.addEventListener("click",e=>{ if(e.target!==$("introSkip")) done(); });
  document.addEventListener("keydown",function k(e){ if(e.key==="Escape"||e.key==="Enter"||e.key===" "){ done(); document.removeEventListener("keydown",k);} });
})();

// ================= Home =================
$("uses").innerHTML=USES.map(([l,send,svg])=>`<button type="button" class="use" data-use="${esc(send)}"><svg viewBox="0 0 40 40" aria-hidden="true">${svg}</svg><span>${esc(l)}</span></button>`).join("");
$("uses").addEventListener("click",e=>{const b=e.target.closest("[data-use]"); if(!b) return; location.hash="jarvis"; ask("I need a PC for "+b.dataset.use);});
$("heroAsk").addEventListener("submit",e=>{e.preventDefault(); const v=$("heroQ").value.trim(); $("heroQ").value=""; location.hash="jarvis"; if(v) ask(v);});
const checkedLabel=new Date(window.TB.checked+"T12:00:00").toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"});
$("priceNote").textContent=`Prices on all ${Object.keys(P).length} parts are updated every day. Last update: ${checkedLabel}. Every part links to where its price came from and to today's live price.`;
$("footPrices").textContent=`Prices updated ${checkedLabel}. Check the live price before you buy.`;
const GUIDE=[["cpu","Processor (CPU)","The brain. It runs every program. More cores help with editing; faster cores help with games."],
  ["gpu","Graphics card (GPU)","Draws the picture on your screen. The most important part for games. Office and school PCs can skip it and use graphics built into the processor."],
  ["ram","Memory (RAM)","Short-term memory for the apps you have open. 16GB is enough for most people; 32GB for editing or streaming."],
  ["ssd","Storage (SSD)","Where Windows, apps, and your files live. An SSD is fast because it has no moving parts."],
  ["board","Motherboard","The main board every part plugs into. It must match the processor and the memory type."],
  ["psu","Power supply (PSU)","Turns power from the wall into power the parts can use. It needs a little extra room above what the parts draw."],
  ["case","Case","The box that holds and protects everything and keeps air flowing through."],
  ["cooler","CPU cooler","Keeps the processor from overheating. Some processors come with one in the box."]];
const GUIDE_PHOTO={cpu:"cpu_r9_9950x",gpu:"gpu_5070ti",ram:"ram_d5_32",ssd:"ssd_990pro_4tb",board:"mb_a520m_k",psu:"psu_rm850e",case:"case_tg3",cooler:"cool_pa120se"};
$("guideGrid").innerHTML=GUIDE.map(([c,t,d])=>`<div class="gitem"><button type="button" class="gphoto" data-photo="${GUIDE_PHOTO[c]}" title="See a bigger photo"><img src="${photo(GUIDE_PHOTO[c],480)}" alt="A ${esc(t.toLowerCase())}" loading="lazy" onerror="this.replaceWith(document.createRange().createContextualFragment(window.TBIcon('${c}')))"></button><div><b>${esc(t)}</b><p>${esc(d)}</p></div></div>`).join("")
  +`<p class="foot gcredit">Real photos from Wikimedia Commons. Tap a photo to see it bigger and who took it.</p>`;
window.TBIcon=partIcon;
function partIcon(c){const I={cpu:'<rect x="9" y="9" width="22" height="22" rx="3" fill="#4a3ae0"/><rect x="14" y="14" width="12" height="12" rx="2" fill="#a394ff"/><path d="M14 5v4M20 5v4M26 5v4M14 31v4M20 31v4M26 31v4M5 14h4M5 20h4M5 26h4M31 14h4M31 20h4M31 26h4" stroke="#a394ff" stroke-width="2"/>',
  gpu:'<rect x="4" y="11" width="32" height="17" rx="3" fill="#2c2f4a"/><circle cx="14" cy="19.5" r="5.5" fill="#4a3ae0"/><circle cx="26" cy="19.5" r="5.5" fill="#4a3ae0"/><path d="M6 28v4h10v-4" fill="#f0c94a"/>',
  ram:'<rect x="4" y="13" width="32" height="12" rx="2" fill="#13544f"/><path d="M8 16h5v6H8zM15 16h5v6h-5zM22 16h5v6h-5zM29 16h4v6h-4z" fill="#5fd08a"/><path d="M6 25v4M10 25v4M14 25v4M18 25v4M22 25v4M26 25v4M30 25v4M34 25v4" stroke="#f0c94a" stroke-width="1.6"/>',
  ssd:'<rect x="4" y="15" width="32" height="10" rx="2" fill="#163a2e" stroke="#5fd08a"/><rect x="8" y="18" width="10" height="4" fill="#5fd08a"/><circle cx="32" cy="20" r="1.6" fill="#5fd08a"/>',
  board:'<rect x="5" y="5" width="30" height="30" rx="3" fill="#13544f"/><rect x="11" y="11" width="10" height="10" fill="#0b2f2c"/><path d="M26 9v14M29 9v14M9 27h22" stroke="#0b2f2c" stroke-width="2.4"/>',
  psu:'<rect x="5" y="9" width="30" height="22" rx="3" fill="#2a2a38"/><circle cx="17" cy="20" r="7" fill="#151520" stroke="#4a4a60"/><path d="M28 15l-3 6h4l-3 6" stroke="#f0c94a" stroke-width="2" fill="none"/>',
  case:'<rect x="10" y="4" width="20" height="32" rx="3" fill="#2c2f4a"/><rect x="13" y="8" width="14" height="18" rx="1" fill="#4a3ae0" opacity=".5"/><circle cx="20" cy="31" r="2" fill="#a394ff"/>',
  cooler:'<circle cx="20" cy="20" r="15" fill="#2c2f4a"/><g fill="#4a3ae0">'+[0,72,144,216,288].map(a=>`<path d="M20 20L20 7A13 13 0 0 1 30 13Z" transform="rotate(${a} 20 20)"/>`).join("")+'</g><circle cx="20" cy="20" r="3.5" fill="#a394ff"/>'};
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${I[c]||""}</svg>`;}

// ================= Jarvis (Python in the browser) =================
// Saved in this browser only: what Jarvis learned from you, and your last build so it can pick up where you left off.
const store={get(k,d){try{const v=localStorage.getItem(k); return v?JSON.parse(v):d;}catch(_){return d;}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}}, del(k){try{localStorage.removeItem(k);}catch(_){}}};
const USE_WORDS={gaming:"gaming",streaming:"streaming",creator:"video editing",coding:"programming",ai:"running AI models",business:"my small business",home:"a family pc",school:"school",office:"office work",everyday:"everyday use"};
let py=null, jarvisReady=null, busy=false; const queue=[];
function setStatus(s,on){ $("statusText").textContent=s; $("status").classList.toggle("on",!!on); }
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement("script"); s.src=src; s.onload=res; s.onerror=()=>rej(new Error("Could not load "+src)); document.head.appendChild(s);});}
function startJarvis(){
  if(jarvisReady) return jarvisReady;
  setStatus("Starting up",false);
  jarvisReady=(async()=>{
    // Load Python from the CDN. If that is blocked, use the copy shipped next to the page (pyodide/ folder), when there is one.
    let lastErr=null;
    for(const base of [PYODIDE_BASE,"pyodide/"]){
      try{
        if(!window.loadPyodide) await loadScript(base+"pyodide.js");
        py=await window.loadPyodide(base==="pyodide/"?{indexURL:base,stdLibURL:base+"python_stdlib.wasm"}:{indexURL:base});
        break;
      }catch(e){ lastErr=e; py=null; }
    }
    if(!py) throw lastErr||new Error("Python did not load");
    py.FS.mkdirTree("/home/pyodide/jarvis");
    for(const [p,src] of Object.entries(window.JARVIS_SRC)) py.FS.writeFile("/home/pyodide/"+p, src);
    py.globals.set("PARTS_JSON", JSON.stringify(window.TB_PARTS)); py.globals.set("KB_JSON", JSON.stringify(window.TB_KNOWLEDGE));
    await py.runPythonAsync("import sys, json\nsys.path.insert(0,'/home/pyodide')\nfrom jarvis import Jarvis\nJ = Jarvis(PARTS_JSON, KB_JSON)\ndef ask(t):\n    return json.dumps(J.respond(t))\ndef reset():\n    J.reset()\ndef learn(t, l):\n    return J.learn(t, l)\n");
    // Replay what Jarvis learned on earlier visits, so it keeps understanding those wordings
    const L=store.get("tb_learned",[]); const learnFn=py.globals.get("learn"); L.forEach(([t,l])=>{ try{ learnFn(t,l); }catch(_){} });
    setStatus("Online",true);
    return true;
  })().catch(err=>{ setStatus("Offline",false); jarvisReady=null; throw err; });
  return jarvisReady;
}
function addMsg(who,text,cls){const d=document.createElement("div"); d.className="msg "+who+(cls?" "+cls:""); d.textContent=text; $("log").appendChild(d); $("log").scrollTop=$("log").scrollHeight; return d;}
function setChips(list){$("chips").innerHTML=""; (list||[]).forEach(([label,send])=>{const b=document.createElement("button"); b.type="button"; b.className="chip"; b.textContent=label; b.onclick=()=>ask(send); $("chips").appendChild(b);});}
async function ask(text){
  text=String(text||"").trim(); if(!text) return;
  if(text==="__open_summary__"){location.hash="summary"; return;}
  if(text==="__stores__"){location.hash="stores"; return;}
  if(busy){queue.push(text); return;}
  busy=true; $("send").disabled=true;
  addMsg("user",text); setChips([]);
  const typing=addMsg("bot",jarvisReady&&py?"...":"Jarvis is starting up. The first time takes a few seconds while Python loads in your browser.","typing");
  try{
    await startJarvis();
    await new Promise(r=>setTimeout(r,30));
    const r=JSON.parse(py.globals.get("ask")(text));
    typing.remove(); addMsg("bot",r.reply); setChips(r.chips); showMind(r);
    if(r.build){ state.jb=r.build; renderBuild(); if(r.needs&&r.needs.use&&r.needs.budget) store.set("tb_memory",{use:r.needs.use,budget:r.needs.budget,title:r.build.title,total:r.build.total,at:new Date().toISOString().slice(0,10)}); }
    if(r.learned){ const L=store.get("tb_learned",[]); L.push(r.learned); store.set("tb_learned",L.slice(-200)); }
  }catch(err){
    typing.remove();
    addMsg("bot","I could not start up. Jarvis needs an internet connection the first time to load Python. Check your connection and try again, or use the Parts Picker in the meantime.");
    setChips([["Try again",text]]);
  }finally{
    busy=false; $("send").disabled=false;
    if(queue.length) ask(queue.shift());
  }
}
function greet(){
  $("log").innerHTML="";
  const m=store.get("tb_memory",null);
  if(m&&m.use&&m.budget){
    addMsg("bot",`Welcome back! Last time (${m.at}) we planned your ${m.title} with a ${money(m.budget).replace(".00","")} budget. Prices change every day, so I can rebuild it with today's prices, or we can start something new.`);
    setChips([["Rebuild it with today's prices",`${USE_WORDS[m.use]||m.use} pc for $${m.budget}`],["Start something new","I need a new PC"],["Prebuilt or laptop instead","should I buy a prebuilt pc?"],["My PC won't turn on","my pc won't turn on"]]);
    return;
  }
  addMsg("bot","Hi, I am Jarvis, TechByte's AI assistant. I can plan a PC for any use and any budget with real prices, help you pick a prebuilt PC or a laptop, check if parts work together, explain any part, or help fix a computer problem. What do you need?");
  setChips([["Build me a PC","I need a new PC"],["$500 PC","build me a $500 pc for everyday use"],["Gaming PC, $1,500","gaming pc around $1500"],["Best prebuilt PCs","what's the best affordable prebuilt pc?"],["Laptop for school","I need a laptop for school"],["My PC won't turn on","my pc won't turn on"]]);
}
$("ask").addEventListener("submit",e=>{e.preventDefault(); const v=$("q").value; $("q").value=""; ask(v);});
$("reset").addEventListener("click",()=>{ if(py) py.globals.get("reset")(); store.del("tb_memory"); state.jb=null; renderBuild(); greet(); $("mindView").innerHTML=mindEmpty(); });
function showTab(which){ [["tabBuild","buildView"],["tabMind","mindView"],["tabCat","catView"]].forEach(([t,v])=>{ const on=t===which; $(t).setAttribute("aria-selected",on); $(v).hidden=!on; }); }
$("tabBuild").onclick=()=>showTab("tabBuild"); $("tabMind").onclick=()=>showTab("tabMind"); $("tabCat").onclick=()=>showTab("tabCat");

function renderBuild(){
  const b=state.jb;
  if(!b){ $("buildView").innerHTML=`<div class="empty"><h3>No build yet</h3><p>Jarvis asks what the computer is for and your budget, then puts a full build here: every part, its real price and source, the reason it was picked, and every compatibility check.</p></div>`; return; }
  const ids=b.items.map(i=>i.id); const whys={}; b.items.forEach(i=>whys[i.id]=i.why);
  const osId=state.os?(b.use==="business"?"os_pro":"os_home"):null;
  const fails=b.checks.filter(c=>c.status==="fail").length, warns=b.checks.filter(c=>c.status==="warn").length;
  const under=b.budget?b.budget-b.total:null;
  $("buildView").innerHTML=`<div class="ticket-top"><div><h3>${esc(b.title)}</h3><p>For ${esc(b.use_label)}.</p></div><span class="pill ${under==null?"note":under>=0?"good":"bad"}">${under==null?"No budget":under>=0?`${money(under)} under ${money(b.budget).replace(".00","")}`:`${money(-under)} over ${money(b.budget).replace(".00","")}`}</span></div>
    <ul class="rows">${ids.map(id=>rowHtml(id,whys[id])).join("")}${osId?rowHtml(osId,P[osId].spec+"."):""}</ul>
    <div class="totals">${totalsHtml(ids,osId)}</div>
    <div class="opts"><h4>Options</h4><label><input type="checkbox" id="optOS" ${state.os?"checked":""}><span><b>Add Windows 11 ${b.use==="business"?"Pro ($199)":"Home ($139)"}</b><small>A new PC needs an operating system. Skip it if you already have a license.</small></span></label>
    <div class="taxrow"><label for="taxIn">Sales tax %</label><input id="taxIn" type="number" min="0" max="15" step="0.001" value="${state.tax}"><small>Set to the Oklahoma City rate. Change it for your city.</small></div></div>
    <div class="checks"><h4>Compatibility checks: ${fails?`${fails} problem${fails>1?"s":""}`:"all passed"}${warns?`, ${warns} heads-up`:""}</h4><ul>${b.checks.map(checkHtml).join("")}</ul></div>
    <div class="row" style="margin-top:14px"><a class="btn" href="#summary">Build summary</a><a class="btn ghost" href="#check">Full check</a><button class="btn ghost" type="button" id="toPicker">Edit in Parts Picker</button><a class="btn ghost" href="#stores">Where to buy</a></div>`;
  $("optOS").onchange=e=>{state.os=e.target.checked; renderBuild();};
  $("taxIn").oninput=e=>{const v=parseFloat(e.target.value); state.tax=isFinite(v)&&v>=0?v:0; renderBuild();};
  $("toPicker").onclick=()=>{pkFrom(ids); location.hash="picker";};
  setCurrent("Jarvis",b.title,b.use_label,ids,whys,b.budget);
}
function mindEmpty(){return `<div class="empty"><h3>What Jarvis understood</h3><p>Send a message and this panel shows what Jarvis took from it: what you asked for, how sure it was, and details like your budget and what the PC is for. Jarvis runs right here in your browser and does not send your messages to any outside AI.</p></div>`;}
const INTENT_LABEL={build:"Plan a PC",budget:"Set a budget",use:"What the PC is for",cheaper:"Make it cheaper",better:"Make it better",add:"Change the build",why:"Explain the picks",summary:"Show the summary",
  compat:"Check if parts work together",compat_ask:"Check parts",price:"Look up a price",info:"Explain a part",compare:"Compare two parts",where:"Where to buy",trouble:"Fix a computer problem",files:"Fix a file problem",
  fixed:"Problem solved",notfixed:"Still broken",greet:"Say hi",thanks:"Say thanks",bye:"Say goodbye",identity:"Who is Jarvis",capability:"What Jarvis can do",reset:"Start over",advice:"Answer a question",prebuilt:"Pick a prebuilt PC",laptop:"Pick a laptop",total:"Total cost",review:"Is this part good?",unknown:"Not sure",empty:"Nothing typed"};
const KEY_LABEL={use:"Used for",budget:"Budget",res:"Screen",wifi:"Wi-Fi",small:"Small case",quiet:"Quiet",ram_gb:"Memory (GB)",tb:"Storage (TB)",more_ram:"More memory",more_storage:"More storage",raid:"File mirror",monitors:"Monitors",no_gpu:"No graphics card",cpu_brand:"Processor brand",gpu_brand:"Graphics brand",cheapest:"Lowest cost",advice:"Topic"};
const val=(k,v)=>k==="budget"?money(v).replace(".00",""):v===true?"Yes":String(v);
function showMind(r){
  const ent=Object.entries(r.entities||{}).filter(([k])=>k!=="parts");
  const parts=(r.entities&&r.entities.parts)||[];
  const needs=Object.entries(r.needs||{});
  const pct=Math.round((r.confidence||0)*100);
  $("mindView").innerHTML=`<h4 class="lbl">You asked Jarvis to</h4><div class="mind-intent"><b>${esc(INTENT_LABEL[r.intent]||r.intent)}</b><div class="meter"><div style="width:${pct}%"></div></div><span class="spec">${pct}% sure</span></div>
   <h4 class="lbl">Details it picked up</h4><div class="tags">${ent.map(([k,v])=>`<span class="tagc">${esc(KEY_LABEL[k]||k)}: ${esc(val(k,v))}</span>`).join("")||'<span class="spec">None</span>'}</div>
   <h4 class="lbl">Parts it recognized</h4><div class="tags">${parts.map(id=>`<span class="tagc">${esc(P[id]?P[id].name:id)}</span>`).join("")||'<span class="spec">None</span>'}</div>
   <h4 class="lbl">What Jarvis remembers about you</h4><div class="tags">${needs.map(([k,v])=>`<span class="tagc">${esc(KEY_LABEL[k]||k)}: ${esc(val(k,v))}</span>`).join("")||'<span class="spec">Nothing yet</span>'}</div>
   <h4 class="lbl">Wordings Jarvis learned from you</h4><div class="tags">${store.get("tb_learned",[]).slice(-8).map(([t,l])=>`<span class="tagc">"${esc(t)}" = ${esc(INTENT_LABEL[l]||l)}</span>`).join("")||'<span class="spec">None yet. When Jarvis misses something and you say it another way, it learns the first wording.</span>'}</div>
   <p class="foot">How it works: Jarvis was trained on hundreds of example questions so it can tell what you are asking. To plan a build, it tries thousands of part combinations from the parts list, keeps only the ones that pass all 14 compatibility checks, and picks the best one for your budget. It is written in Python and runs in your browser.</p>`;
}
function renderCatalog(){
  const groups={}; Object.entries(P).forEach(([id,p])=>{(groups[p.cat]=groups[p.cat]||[]).push([id,p]);});
  $("catView").innerHTML=`<p class="foot" style="margin-top:0">Jarvis only recommends parts from this list. Each price shows where it came from and when.</p>`+
    Object.keys(CATS).filter(c=>groups[c]).map(c=>`<div class="catgroup"><h4>${esc(CATS[c])}</h4><table>${groups[c].map(([id,p])=>`<tr><td class="ctd">${thumb(id)}</td><td><b>${esc(p.name)}</b><br><span class="spec">${esc(p.spec)}</span><br><span class="src">${sourceLine(p)}</span></td><td>${money(p.price)}</td></tr>`).join("")}</table></div>`).join("");
}

// ================= Parts picker =================
const PICK=["cpu","cooler","board","ram","ssd","raid","gpu","psu","case","cable"]; const OPT=["cooler","raid"];
const pk={sel:{}};
function pkIds(){return PICK.filter(c=>pk.sel[c]).map(c=>pk.sel[c]);}
function renderPicker(){
  $("pkRows").innerHTML=PICK.map(c=>{const list=Object.entries(P).filter(([,p])=>p.cat===c);
    return `<label class="pick"><span class="cat">${esc(CATS[c])}${OPT.includes(c)?" (if needed)":""}</span><span class="pkthumb" id="pkth-${c}">${pk.sel[c]?thumb(pk.sel[c]):'<span class="thumb none"></span>'}</span><select data-cat="${c}"><option value="">${OPT.includes(c)?"None":"Choose a part"}</option>${list.map(([id,p])=>`<option value="${id}" ${pk.sel[c]===id?"selected":""}>${esc(p.name)}, ${money(p.price)}</option>`).join("")}</select></label>`;}).join("");
  renderPickerChecks();
}
function renderPickerChecks(){
  const ids=pkIds(); const res=check(ids,true); const fails=res.filter(c=>c.status==="fail"), warns=res.filter(c=>c.status==="warn");
  const have=window.TB.REQUIRED.filter(c=>pk.sel[c]).length;
  $("pkCount").textContent=`${have} of ${window.TB.REQUIRED.length} required parts`;
  let a;
  if(fails.length) a=`<div class="alert bad"><b>Warning: these parts do not work together.</b><ul>${fails.map(f=>`<li>${esc(f.text)}</li>`).join("")}</ul><a class="btn ghost" href="#check">See how to fix it</a></div>`;
  else if(have===window.TB.REQUIRED.length) a=`<div class="alert good"><b>Everything works together.</b> Every required part is chosen and every check passed.${warns.length?" See the heads-up notes below.":""}</div>`;
  else if(warns.length) a=`<div class="alert warnb"><b>Heads-up.</b><ul>${warns.map(f=>`<li>${esc(f.text)}</li>`).join("")}</ul></div>`;
  else a=`<div class="alert note">Pick parts on the left. A warning shows here the moment two parts do not work together.</div>`;
  $("pkAlert").innerHTML=a;
  $("pkChecks").innerHTML=res.map(checkHtml).join("")||`<li class="none">No checks yet. Choose at least two parts.</li>`;
  $("pkTotals").innerHTML=totalsHtml(ids,null);
  if(ids.length) setCurrent("Parts Picker","Your custom build","your own picks",ids,{},null);
}
function pkFrom(ids){pk.sel={}; ids.forEach(id=>{const p=P[id]; if(p&&PICK.includes(p.cat)) pk.sel[p.cat]=id;}); renderPicker();}
$("pkRows").addEventListener("change",e=>{const s=e.target.closest("select[data-cat]"); if(!s) return; if(s.value) pk.sel[s.dataset.cat]=s.value; else delete pk.sel[s.dataset.cat];
  $("pkth-"+s.dataset.cat).innerHTML=s.value?thumb(s.value):'<span class="thumb none"></span>'; renderPickerChecks();});
$("pkClear").onclick=()=>{pk.sel={}; renderPicker();};
$("pkSample").onclick=()=>{const s=SAMPLES[sampleIdx++%SAMPLES.length]; pkFrom(s.ids); setCurrent("Parts Picker",s.title,s.use,s.ids,{},s.budget); $("pkSample").textContent="Load another sample";};

// ================= Check =================
function renderCheck(){
  const c=state.current;
  if(!c||!c.ids.length){ $("ckTitle").textContent="No build to check yet"; $("ckSub").textContent="Ask Jarvis for a build or pick parts, then come back."; $("ckVerdict").className="pill note"; $("ckVerdict").textContent="Waiting";
    $("ckList").innerHTML=`<li class="ck"><div class="row"><a class="btn" href="#jarvis">Ask Jarvis</a><a class="btn ghost" href="#picker">Open the Parts Picker</a></div></li>`; return; }
  const res=check(c.ids,false); const bad=res.filter(x=>x.status==="fail").length, warn=res.filter(x=>x.status==="warn").length;
  $("ckTitle").textContent=c.title; $("ckSub").textContent=`From ${c.from}. ${res.length} checks.`;
  $("ckVerdict").className="pill "+(bad?"bad":warn?"warn":"good"); $("ckVerdict").textContent=bad?`${bad} problem${bad>1?"s":""} to fix`:warn?`Works, ${warn} heads-up`:"Everything works together";
  $("ckList").innerHTML=res.map(x=>{
    let fix="";
    if(x.status==="fail"){
      const cats=x.key==="missing"?x.cats:(x.key==="watts"||x.key==="connector")?["psu"]:x.key==="cooler"&&!c.ids.some(i=>P[i].cat==="cooler")?["cooler"]:x.cats;
      const btns=cats.map(cat=>{let alt;
        if(x.key==="missing") alt=Object.keys(P).filter(id=>P[id].cat===cat).sort((a,b)=>P[a].price-P[b].price).find(id=>!check(c.ids.concat([id]),true).some(r=>r.status==="fail"&&r.cats.includes(cat)));
        else if(cat==="cooler"&&!c.ids.some(i=>P[i].cat==="cooler")) alt="cool_pa120se";
        else alt=suggestFix(c.ids,x,cat);
        return alt?`<button type="button" class="btn ghost" data-fix="${alt}">Use the ${esc(P[alt].name)} (${money(P[alt].price)})</button>`:"";}).join("");
      if(btns) fix=`<div class="row fixrow"><span class="spec">Fix it:</span>${btns}</div>`;
    }
    return `<li class="ck ${x.status}"><span class="badge">${x.status==="ok"?"OK":x.status==="warn"?"NOTE":"FIX"}</span><div><b>${esc(x.label)}</b><p>${esc(x.text)}</p>${fix}</div></li>`;}).join("");
}
$("ckList").addEventListener("click",e=>{const b=e.target.closest("[data-fix]"); if(!b||!state.current) return; const id=b.dataset.fix; const ids=state.current.ids.filter(i=>P[i].cat!==P[id].cat).concat([id]); pkFrom(ids); setCurrent("Parts Picker",state.current.title,state.current.useLabel,ids,state.current.whys,state.current.budget); renderCheck();});

// ================= Summary =================
function renderSummary(){
  const c=state.current;
  if(!c||!c.ids.length){ $("smBody").innerHTML=`<div class="empty"><h3>No build yet</h3><p>Ask Jarvis for a build, or pick parts yourself. The summary lists every part, its real price, and the reason it was picked.</p><div class="row" style="justify-content:center"><a class="btn" href="#jarvis">Ask Jarvis</a><a class="btn ghost" href="#picker">Open the Parts Picker</a></div></div>`; $("smCopy").disabled=true; $("smEdit").disabled=true; return; }
  $("smCopy").disabled=false; $("smEdit").disabled=false;
  const res=check(c.ids,false); const bad=res.filter(x=>x.status==="fail");
  const ps=c.ids.map(i=>P[i]); const raid=ps.find(p=>p.cat==="raid"), cable=ps.find(p=>p.cat==="cable"), ssd=ps.find(p=>p.cat==="ssd"), gpu=ps.find(p=>p.cat==="gpu");
  const notes=[];
  if(ssd) notes.push(`<div class="note-box"><b>Storage: SSD${raid&&raid.iface==="SATA"?" plus hard drives":""}.</b> ${raid&&raid.iface==="SATA"?"A solid state drive (SSD) runs Windows and programs fast, and two hard disk drives (HDD) hold the files because they store more for less money.":"A solid state drive (SSD) instead of a hard disk drive (HDD), because it has no moving parts and opens everything in seconds."}</div>`);
  if(raid) notes.push(`<div class="note-box"><b>File protection: ${esc(raid.raid)}.</b> Every file is saved on both drives at once, so if one fails the other still has everything. RAID 1 is not a backup, so keep a cloud copy too.</div>`);
  if(cable) notes.push(`<div class="note-box"><b>Display cable: ${esc(cable.port)}.</b> Plug it into the ${gpu&&!gpu.builtin?"graphics card":"motherboard, because the picture comes from the processor's built-in graphics"}.</div>`);
  $("smBody").innerHTML=`<div class="ticket-top"><div><h3>${esc(c.title)}</h3><p>For ${esc(c.useLabel)}. From ${esc(c.from)}.</p></div><span class="pill ${bad.length?"bad":"good"}">${bad.length?`${bad.length} problem${bad.length>1?"s":""} to fix`:"Everything works together"}</span></div>
    <ul class="rows">${c.ids.map(id=>rowHtml(id,c.whys[id]||whyFor(id))).join("")}</ul>
    <div class="totals">${totalsHtml(c.ids,null)}${c.budget?`<span>Budget</span><span>${money(c.budget)}</span>`:""}</div>
    ${notes.join("")}
    <div class="checks"><h4>Compatibility checks</h4><ul>${res.map(checkHtml).join("")}</ul></div>
    <div class="row" style="margin-top:12px">${bad.length?`<a class="btn" href="#check">Fix the problems</a>`:`<a class="btn" href="#stores">Where to buy these parts</a>`}</div>
    <p class="foot">Prices were checked ${esc(window.TB.checked)} from the sources listed under each part. Prices are moving fast this year, so check today's price before you buy.</p>`;
}
function summaryPlain(){const c=state.current; const t=total(c.ids);
  return `TechByte build summary: ${c.title}\nFor ${c.useLabel}\n\n`+c.ids.map((id,i)=>`${i+1}. ${CATS[P[id].cat]}: ${P[id].name}, ${money(P[id].price)} (${P[id].src}, ${P[id].date})\n   Why: ${c.whys[id]||whyFor(id)}`).join("\n")+`\n\nParts total: ${money(t)} before tax.\nCheck today's prices before you buy.`;}
async function copyText(btn,txt,label){try{await navigator.clipboard.writeText(txt); btn.textContent="Copied";}catch(_){btn.textContent="Copy blocked here";} setTimeout(()=>{btn.textContent=label;},1800);}
$("smCopy").onclick=()=>{if(state.current) copyText($("smCopy"),summaryPlain(),"Copy summary");};
$("smEdit").onclick=()=>{if(!state.current) return; pkFrom(state.current.ids); location.hash="picker";};

// ================= Where to buy =================
const CHAINS=[
  {name:"Best Buy",q:"Best Buy",what:"Graphics cards, SSDs, memory, power supplies, and Windows. Many parts can be picked up the same day."},
  {name:"Micro Center",q:"Micro Center",what:"The biggest selection of PC parts in a store, with build help at the counter. Stores are only in some big cities, so it may be a drive."},
  {name:"Walmart",q:"Walmart Supercenter",what:"Cables, keyboards, mice, and some SSDs and memory. Most parts are online-only, with free pickup."},
  {name:"Staples and Office Depot",q:"Staples Office Depot",what:"Cables, keyboards, monitors, and storage drives. Good for the small stuff."},
  {name:"Local computer shops",q:"computer store",what:"Independent shops near you. They often sell used and new parts and can put the PC together for a fee."},
  {name:"Computer repair",q:"computer repair",what:"If you would rather not build it yourself, a repair shop can assemble your parts and install Windows."}];
const SHOPS=[["Newegg",q=>`https://www.newegg.com/p/pl?d=${q}`],["Amazon",q=>`https://www.amazon.com/s?k=${q}`],["Best Buy",q=>`https://www.bestbuy.com/site/searchpage.jsp?st=${q}`],["Micro Center",q=>`https://www.microcenter.com/search/search_results.aspx?Ntt=${q}`]];
const stState={where:null,label:"",got:{}};
function mapsLink(q){return "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(q+(stState.where?" near "+stState.where:" near me"));}
function renderStores(){
  $("stChains").innerHTML=CHAINS.map(c=>`<article class="store"><h4>${esc(c.name)}</h4><p>${esc(c.what)}</p><a class="btn ghost" href="${esc(mapsLink(c.q))}" target="_blank" rel="noopener">Find the nearest</a></article>`).join("");
  const c=state.current;
  if(!c||!c.ids.length){ $("stParts").innerHTML=`<div class="empty small"><p>Ask Jarvis for a build or pick parts, and a buy list for each part shows up here.</p><div class="row" style="justify-content:center"><a class="btn" href="#jarvis">Ask Jarvis</a><a class="btn ghost" href="#picker">Open the Parts Picker</a></div></div>`; return; }
  const items=c.ids.filter(id=>!P[id].builtin);
  const left=items.filter(id=>!stState.got[id]).reduce((s,id)=>s+P[id].price,0);
  $("stParts").innerHTML=`<p class="spec">Shopping list for <b>${esc(c.title)}</b>. Tick each part when you have it.</p><ul class="buylist">${items.map(id=>{const p=P[id]; const q=encodeURIComponent(p.name.replace(/\(.*?\)/g,"").trim());
    return `<li class="${stState.got[id]?"got":""}"><label class="buy-check"><input type="checkbox" data-got="${id}" ${stState.got[id]?"checked":""}><span class="cat">${esc(CATS[p.cat])}</span></label><div class="buy-name">${thumb(id)}<span><b>${esc(p.name)}</b><span class="spec">About ${money(p.price)}</span></span></div><div class="buy-links">${SHOPS.map(([n,f])=>`<a href="${esc(f(q))}" target="_blank" rel="noopener">${esc(n)}</a>`).join("")}${p.live?`<a class="cmp" href="${esc(p.live)}" target="_blank" rel="noopener">Compare prices</a>`:""}</div></li>`;}).join("")}</ul>
    <div class="totals"><span>Still to buy</span><span>${money(left)}</span></div>`;
}
$("stParts").addEventListener("change",e=>{const b=e.target.closest("[data-got]"); if(!b) return; stState.got[b.dataset.got]=b.checked; renderStores();});
function showMap(where,label){
  stState.where=where; stState.label=label;
  $("stMap").src="https://maps.google.com/maps?q="+encodeURIComponent("computer parts store near "+where)+"&z=11&output=embed";
  $("stMap").hidden=false; $("stMapEmpty").hidden=true;
  $("stNote").textContent=`Showing computer stores near ${label}. Your location stays in your browser except for this map.`;
  renderStores();
}
$("stForm").addEventListener("submit",e=>{e.preventDefault(); const v=$("stZip").value.trim(); if(v) showMap(v,v);});
$("stGeo").onclick=()=>{
  if(!navigator.geolocation){ $("stNote").textContent="This browser cannot share your location. Type a ZIP code instead."; return; }
  $("stNote").textContent="Finding your location...";
  navigator.geolocation.getCurrentPosition(pos=>{const {latitude:a,longitude:b}=pos.coords; showMap(a.toFixed(3)+","+b.toFixed(3),"your location");},
    ()=>{ $("stNote").textContent="Location is turned off or blocked. Type a ZIP code or city instead."; },{timeout:10000,maximumAge:600000});
};

// ================= Photo viewer =================
function openPhoto(id){const p=P[id]; if(!p||!p.photo) return; const lb=$("lightbox");
  $("lbImg").src=photo(id,960); $("lbImg").alt=p.name; $("lbName").textContent=p.name;
  $("lbMatch").textContent=MATCH[p.photo.match]||""; $("lbMatch").className="pill "+(p.photo.match==="exact"?"good":"note");
  $("lbNote").textContent=p.photo.match==="exact"&&p.photo.note==="This exact model."?"":p.photo.note; $("lbSpec").textContent=`${CATS[p.cat]} · ${p.spec} · ${money(p.price)}`;
  $("lbCredit").innerHTML=`${esc(p.photo.credit)}. <a href="${esc(photoPage(id))}" target="_blank" rel="noopener">Photo page and license</a>${p.live?` · <a href="${esc(p.live)}" target="_blank" rel="noopener">Check today's price</a>`:""}`;
  lb.hidden=false; requestAnimationFrame(()=>lb.classList.add("open")); $("lbClose").focus();}
function closePhoto(){const lb=$("lightbox"); lb.classList.remove("open"); setTimeout(()=>{lb.hidden=true; $("lbImg").src="";},200);}
document.addEventListener("click",e=>{const b=e.target.closest("[data-photo]"); if(b){e.preventDefault(); openPhoto(b.dataset.photo);} });
$("lbClose").onclick=closePhoto; $("lightbox").addEventListener("click",e=>{if(e.target.id==="lightbox") closePhoto();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("lightbox").hidden) closePhoto();});
$("creditsLink").onclick=e=>{e.preventDefault(); const seen=new Map(); Object.entries(P).forEach(([id,p])=>{ if(p.photo&&!seen.has(p.photo.file)) seen.set(p.photo.file,[id,p.photo.credit]); });
  $("crList").innerHTML=[...seen.values()].map(([id,c])=>`<li><a href="${esc(photoPage(id))}" target="_blank" rel="noopener">${esc(decodeURIComponent(P[id].photo.file).replace(/_/g," "))}</a><br><span class="spec">${esc(c.replace(/^Photo: /,""))}</span></li>`).join("");
  $("credits").hidden=false; };
$("crClose").onclick=()=>{$("credits").hidden=true;};

// ================= Navigation =================
const VIEWS=["home","jarvis","picker","check","summary","stores","game"];
let lastView=null;
function route(){
  const h=location.hash.slice(1); const v=VIEWS.includes(h)?h:"home";
  VIEWS.forEach(x=>{$("view-"+x).hidden=x!==v; $("nav-"+x).setAttribute("aria-current",x===v?"page":"false");});
  if(lastView!==v){ const el=$("view-"+v); el.classList.remove("enter"); void el.offsetWidth; el.classList.add("enter"); lastView=v; }
  if(v==="jarvis") startJarvis().catch(()=>{});
  if(v==="check") renderCheck();
  if(v==="summary") renderSummary();
  if(v==="picker") renderPickerChecks();
  if(v==="stores") renderStores();
  if(window.BuildRush) window.BuildRush.onRoute(v==="game");
  const nav=$("nav-"+v); if(nav&&nav.scrollIntoView&&window.innerWidth<700) nav.scrollIntoView({block:"nearest",inline:"center"});
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",route);
window.TBApp={route};
renderCatalog(); renderBuild(); renderPicker(); greet(); $("mindView").innerHTML=mindEmpty(); route();
// Reveal home sections as they scroll into view
if("IntersectionObserver" in window){ const io=new IntersectionObserver(es=>es.forEach(en=>{ if(en.isIntersecting){ en.target.classList.add("in"); io.unobserve(en.target);} }),{threshold:.12});
  document.querySelectorAll(".reveal").forEach(el=>io.observe(el)); } else document.querySelectorAll(".reveal").forEach(el=>el.classList.add("in"));
})();
