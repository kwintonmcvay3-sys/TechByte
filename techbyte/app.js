(function(){
"use strict";
const $=id=>document.getElementById(id);
const {P,CATS,check,suggestFix,money,total,ROLE}=window.TB;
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
  return `<li><span class="cat">${esc(CATS[p.cat])}</span><span><span class="pname">${esc(p.name)}</span><br><span class="spec">${esc(p.spec)}</span><br><span class="src">${sourceLine(p)}</span></span><span class="price">${money(p.price)}</span>${why?`<span class="why"><b>Why:</b> ${esc(why)}</span>`:""}</li>`;}
function checkHtml(c){return `<li class="${c.status}">${esc(c.text)}</li>`;}
function totalsHtml(ids,osId){
  const sub=total(ids)+(osId?P[osId].price:0); const tax=Math.round(sub*state.tax)/100;
  return `<span>Parts${osId?" and Windows":""}</span><span>${money(sub)}</span><span>Sales tax (${state.tax}%)</span><span>${money(tax)}</span><span class="grand">Total</span><span class="grand">${money(sub+tax)}</span>`;
}

// ================= Home =================
$("uses").innerHTML=USES.map(([l,send,svg])=>`<button type="button" class="use" data-use="${esc(send)}"><svg viewBox="0 0 40 40" aria-hidden="true">${svg}</svg><span>${esc(l)}</span></button>`).join("");
$("uses").addEventListener("click",e=>{const b=e.target.closest("[data-use]"); if(!b) return; location.hash="jarvis"; ask("I need a PC for "+b.dataset.use);});
$("heroAsk").addEventListener("submit",e=>{e.preventDefault(); const v=$("heroQ").value.trim(); $("heroQ").value=""; location.hash="jarvis"; if(v) ask(v);});
$("priceNote").textContent=`Prices on ${Object.keys(P).length} parts were checked ${new Date(window.TB.checked+"T12:00:00").toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"})}, mostly from Tom's Hardware price trackers and retailer listings. Every part links to its source and to today's price.`;

// ================= Jarvis (Python in the browser) =================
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
    await py.runPythonAsync("import sys, json\nsys.path.insert(0,'/home/pyodide')\nfrom jarvis import Jarvis\nJ = Jarvis(PARTS_JSON, KB_JSON)\ndef ask(t):\n    return json.dumps(J.respond(t))\ndef reset():\n    J.reset()\n");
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
  if(busy){queue.push(text); return;}
  busy=true; $("send").disabled=true;
  addMsg("user",text); setChips([]);
  const typing=addMsg("bot",jarvisReady&&py?"...":"Jarvis is starting up. The first time takes a few seconds while Python loads in your browser.","typing");
  try{
    await startJarvis();
    await new Promise(r=>setTimeout(r,30));
    const r=JSON.parse(py.globals.get("ask")(text));
    typing.remove(); addMsg("bot",r.reply); setChips(r.chips); showMind(r);
    if(r.build){ state.jb=r.build; renderBuild(); }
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
  addMsg("bot","Hi, I am Jarvis, TechByte's AI assistant. I can plan a PC for any use and any budget with real prices, check if parts work together, explain any part, or help fix a computer problem. What do you need?");
  setChips([["Build me a PC","I need a new PC"],["$500 PC","build me a $500 pc for everyday use"],["Gaming PC, $1,500","gaming pc around $1500"],["Is DDR4 OK with B650?","can I use DDR4 with a B650 board?"],["My PC won't turn on","my pc won't turn on"]]);
}
$("ask").addEventListener("submit",e=>{e.preventDefault(); const v=$("q").value; $("q").value=""; ask(v);});
$("reset").addEventListener("click",()=>{ if(py) py.globals.get("reset")(); state.jb=null; renderBuild(); greet(); $("mindView").innerHTML=mindEmpty(); });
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
    <div class="row" style="margin-top:14px"><a class="btn" href="#summary">Build summary</a><a class="btn ghost" href="#check">Full check</a><button class="btn ghost" type="button" id="toPicker">Edit in Parts Picker</button></div>`;
  $("optOS").onchange=e=>{state.os=e.target.checked; renderBuild();};
  $("taxIn").oninput=e=>{const v=parseFloat(e.target.value); state.tax=isFinite(v)&&v>=0?v:0; renderBuild();};
  $("toPicker").onclick=()=>{pkFrom(ids); location.hash="picker";};
  setCurrent("Jarvis",b.title,b.use_label,ids,whys,b.budget);
}
function mindEmpty(){return `<div class="empty"><h3>How Jarvis thinks</h3><p>Send a message and this panel shows what Jarvis understood: the intent its classifier picked, how sure it was, and the details it pulled out, like budget and use. Jarvis is written in Python and runs right here in your browser. It does not send your messages to any outside AI.</p></div>`;}
function showMind(r){
  const ent=Object.entries(r.entities||{}).filter(([k])=>k!=="parts");
  const parts=(r.entities&&r.entities.parts)||[];
  const needs=Object.entries(r.needs||{});
  const pct=Math.round((r.confidence||0)*100);
  $("mindView").innerHTML=`<h4 class="lbl">Intent</h4><div class="mind-intent"><b>${esc(r.intent)}</b><div class="meter"><div style="width:${pct}%"></div></div><span class="spec">${pct}% sure</span></div>
   <h4 class="lbl">Details pulled from your message</h4><div class="tags">${ent.map(([k,v])=>`<span class="tagc">${esc(k)}: ${esc(v)}</span>`).join("")||'<span class="spec">None</span>'}</div>
   <h4 class="lbl">Parts it recognized</h4><div class="tags">${parts.map(id=>`<span class="tagc">${esc(P[id]?P[id].name:id)}</span>`).join("")||'<span class="spec">None</span>'}</div>
   <h4 class="lbl">What Jarvis remembers</h4><div class="tags">${needs.map(([k,v])=>`<span class="tagc">${esc(k)}: ${esc(v)}</span>`).join("")||'<span class="spec">Nothing yet</span>'}</div>
   <p class="foot">Jarvis understands messages with a Naive Bayes classifier trained on example questions, plans builds by searching thousands of part combinations, and checks every build with 14 rules. It runs in Python in your browser.</p>`;
}
function renderCatalog(){
  const groups={}; Object.entries(P).forEach(([id,p])=>{(groups[p.cat]=groups[p.cat]||[]).push([id,p]);});
  $("catView").innerHTML=`<p class="foot" style="margin-top:0">Jarvis only recommends parts from this list. Each price shows where it came from and when.</p>`+
    Object.keys(CATS).filter(c=>groups[c]).map(c=>`<div class="catgroup"><h4>${esc(CATS[c])}</h4><table>${groups[c].map(([id,p])=>`<tr><td><b>${esc(p.name)}</b><br><span class="spec">${esc(p.spec)}</span><br><span class="src">${sourceLine(p)}</span></td><td>${money(p.price)}</td></tr>`).join("")}</table></div>`).join("");
}

// ================= Parts picker =================
const PICK=["cpu","cooler","board","ram","ssd","raid","gpu","psu","case","cable"]; const OPT=["cooler","raid"];
const pk={sel:{}};
function pkIds(){return PICK.filter(c=>pk.sel[c]).map(c=>pk.sel[c]);}
function renderPicker(){
  $("pkRows").innerHTML=PICK.map(c=>{const list=Object.entries(P).filter(([,p])=>p.cat===c);
    return `<label class="pick"><span class="cat">${esc(CATS[c])}${OPT.includes(c)?" (if needed)":""}</span><select data-cat="${c}"><option value="">${OPT.includes(c)?"None":"Choose a part"}</option>${list.map(([id,p])=>`<option value="${id}" ${pk.sel[c]===id?"selected":""}>${esc(p.name)}, ${money(p.price)}</option>`).join("")}</select></label>`;}).join("");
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
$("pkRows").addEventListener("change",e=>{const s=e.target.closest("select[data-cat]"); if(!s) return; if(s.value) pk.sel[s.dataset.cat]=s.value; else delete pk.sel[s.dataset.cat]; renderPickerChecks();});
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
    ${bad.length?`<div class="row" style="margin-top:12px"><a class="btn" href="#check">Fix the problems</a></div>`:""}
    <p class="foot">Prices were checked ${esc(window.TB.checked)} from the sources listed under each part. Prices are moving fast this year, so check today's price before you buy.</p>`;
}
function summaryPlain(){const c=state.current; const t=total(c.ids);
  return `TechByte build summary: ${c.title}\nFor ${c.useLabel}\n\n`+c.ids.map((id,i)=>`${i+1}. ${CATS[P[id].cat]}: ${P[id].name}, ${money(P[id].price)} (${P[id].src}, ${P[id].date})\n   Why: ${c.whys[id]||whyFor(id)}`).join("\n")+`\n\nParts total: ${money(t)} before tax.\nCheck today's prices before you buy.`;}
async function copyText(btn,txt,label){try{await navigator.clipboard.writeText(txt); btn.textContent="Copied";}catch(_){btn.textContent="Copy blocked here";} setTimeout(()=>{btn.textContent=label;},1800);}
$("smCopy").onclick=()=>{if(state.current) copyText($("smCopy"),summaryPlain(),"Copy summary");};
$("smEdit").onclick=()=>{if(!state.current) return; pkFrom(state.current.ids); location.hash="picker";};

// ================= Navigation =================
const VIEWS=["home","jarvis","picker","check","summary","game"];
function route(){
  const h=location.hash.slice(1); const v=VIEWS.includes(h)?h:"home";
  VIEWS.forEach(x=>{$("view-"+x).hidden=x!==v; $("nav-"+x).setAttribute("aria-current",x===v?"page":"false");});
  if(v==="jarvis") startJarvis().catch(()=>{});
  if(v==="check") renderCheck();
  if(v==="summary") renderSummary();
  if(v==="picker") renderPickerChecks();
  if(window.BuildRush) window.BuildRush.onRoute(v==="game");
  const nav=$("nav-"+v); if(nav&&nav.scrollIntoView&&window.innerWidth<700) nav.scrollIntoView({block:"nearest",inline:"center"});
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",route);
window.TBApp={route};
renderCatalog(); renderBuild(); renderPicker(); greet(); $("mindView").innerHTML=mindEmpty(); route();
})();
