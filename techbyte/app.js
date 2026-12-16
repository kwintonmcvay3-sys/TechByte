(function(){
"use strict";
const $=id=>document.getElementById(id);
const {P,CATS,check,suggestFix,money,total,ROLE,photo,cutout,photoPage,MATCH}=window.TB;
const cutClass=id=>cutout(id)?"is-cut":"not-cut";
// Small photo button; tap it to see the big photo, what it shows, and who took it
function thumb(id,size){const u=photo(id,size>100?480:200); const p=P[id];
  if(!u) return `<span class="thumb none" aria-hidden="true">${p&&p.builtin?"Built in":""}</span>`;
  return `<button type="button" class="thumb" data-photo="${id}" title="See a photo of the ${esc(p.name)}"><img class="${cutClass(id)}" src="${u}" alt="${esc(p.name)}" loading="lazy" decoding="async" onerror="this.parentNode.classList.add('none');this.remove()"></button>`;}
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
  {title:"Dana's office PC ($550 budget)",use:"office work",budget:550,ids:["cpu_i3_14100","mb_h610m_g","ram_d4_16","ssd_p300_512","gpu_igpu","psu_a550bn","case_q300l","cable_hdmi"]},
  {title:"Marcus's 1080p gaming PC ($1,100 budget)",use:"gaming",budget:1100,ids:["cpu_i5_14400f","mb_h610m_g","ram_d4_16","ssd_nv3_1tb","gpu_5060","psu_a550bn","case_q300l","cable_dp"]},
  {title:"Bright Smile Dental front desk ($1,300 budget)",use:"a small business that cannot lose its files",budget:1300,ids:["cpu_i5_14400","mb_h610m_g","ram_d4_32","ssd_nv3_2tb","gpu_igpu","raid_hdd4","psu_a550bn","case_q300l","cable_hdmi"]}];
let sampleIdx=0;

// The build the Check and Summary screens show: the last one from Tekvix or the Parts Picker
// Business settings and the customer on the current quote. Saved in this browser only.
const BIZ_DEFAULT={name:"",phone:"",email:"",addr:"",web:"",labor:0,markup:0,tax:8.625,valid:14,terms:"Prices are estimates based on current retail listings and may change before parts are ordered. Parts carry the maker's warranty."};
const LS={get(k,d){try{const v=localStorage.getItem(k); return v?JSON.parse(v):d;}catch(_){return d;}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}}};
const biz=Object.assign({},BIZ_DEFAULT,LS.get("tb_biz",{}));
const cust=Object.assign({name:"",email:"",phone:"",notes:"",os:false},LS.get("tb_cust",{}));
const state={current:null,jb:null,lastMind:null,get tax(){return +biz.tax||0;},set tax(v){biz.tax=v; LS.set("tb_biz",biz);},os:false};
function whyFor(id){const p=P[id]; return (ROLE[p.cat]||"")+" "+p.spec+".";}
function setCurrent(from,title,useLabel,ids,whys,budget){state.current={from,title,useLabel,ids:ids.slice(),whys:whys||{},budget:budget||null}; state.viewSaved=null;}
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

// ================= Home =================
$("uses").innerHTML=USES.map(([l,send,svg])=>`<button type="button" class="use" data-use="${esc(send)}"><svg viewBox="0 0 40 40" aria-hidden="true">${svg}</svg><span>${esc(l)}</span></button>`).join("");
$("uses").addEventListener("click",e=>{const b=e.target.closest("[data-use]"); if(!b) return; location.hash="tekvix"; ask("I need a PC for "+b.dataset.use);});
// The workbench in the hero: real photos of parts from the list, with today's price on each tag
const BENCH_LABEL={gpu:"Graphics card",ssd:"SSD",psu:"Power supply"};
const BENCH=[["mb_b850_tomahawk",{l:4,t:6,w:46,r:-3},{l:15,t:3}],["gpu_9070xt",{l:42,t:37,w:54,r:2},{l:89,t:58}],["cpu_r9_9950x",{l:58,t:7,w:17,r:6},{l:66,t:30}],
  ["ram_d5_32",{l:78,t:6,w:19,r:-8},{l:85,t:32}],["ssd_990pro_4tb",{l:60,t:72,w:25,r:-4},{l:72,t:89}],["cool_pa120se",{l:30,t:52,w:17,r:3},{l:39,t:45}],["psu_rm850e",{l:6,t:58,w:21,r:-2},{l:16,t:84}]];
$("bench").innerHTML=BENCH.filter(([id])=>P[id]&&photo(id)).map(([id,b,tg],i)=>`<button type="button" class="bp" data-photo="${id}" style="left:${b.l}%;top:${b.t}%;width:${b.w}%;--i:${i};--r0:${b.r}deg;transform:rotate(${b.r}deg)" title="${esc(P[id].name)}" aria-label="${esc(P[id].name)}, ${money(P[id].price)}. See photo"><img class="${cutClass(id)}" src="${photo(id,500)}" alt="" decoding="async"></button>`).join("")
  +BENCH.filter(([id])=>P[id]&&photo(id)).map(([id,b,tg],i)=>`<span class="tag" aria-hidden="true" style="left:${tg.l}%;top:${tg.t}%"><span>${esc(BENCH_LABEL[P[id].cat]||CATS[P[id].cat])}</span><b>${money(P[id].price)}</b></span>`).join("");
requestAnimationFrame(()=>$("bench").classList.add("go"));
$("heroAsk").addEventListener("submit",e=>{e.preventDefault(); const v=$("heroQ").value.trim(); $("heroQ").value=""; location.hash="tekvix"; if(v) ask(v);});
const checkedLabel=new Date(window.TB.checked+"T12:00:00").toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"});
$("priceNote").textContent=`Prices on all ${Object.keys(P).length} parts are updated every day from public retailer listings. Last update: ${checkedLabel}. Each part links to its price source and to a live price check.`;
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
$("guideGrid").innerHTML=GUIDE.map(([c,t,d])=>`<div class="gitem"><button type="button" class="gphoto" data-photo="${GUIDE_PHOTO[c]}" title="See a bigger photo"><img class="${cutClass(GUIDE_PHOTO[c])}" src="${photo(GUIDE_PHOTO[c],480)}" alt="A ${esc(t.toLowerCase())}" loading="lazy" decoding="async" onerror="this.replaceWith(document.createRange().createContextualFragment(window.TBIcon('${c}')))"></button><div><b>${esc(t)}</b><p>${esc(d)}</p></div></div>`).join("")
  +`<p class="foot gcredit">Real photos from Wikimedia Commons. Tap a photo to see it larger and who took it.</p>`;
window.TBIcon=partIcon;
function partIcon(c){const I={cpu:'<rect x="9" y="9" width="22" height="22" rx="3" fill="#5B3FE0"/><rect x="14" y="14" width="12" height="12" rx="2" fill="#B9AEF5"/><path d="M14 5v4M20 5v4M26 5v4M14 31v4M20 31v4M26 31v4M5 14h4M5 20h4M5 26h4M31 14h4M31 20h4M31 26h4" stroke="#B9AEF5" stroke-width="2"/>',
  gpu:'<rect x="4" y="11" width="32" height="17" rx="3" fill="#2c2f4a"/><circle cx="14" cy="19.5" r="5.5" fill="#5B3FE0"/><circle cx="26" cy="19.5" r="5.5" fill="#5B3FE0"/><path d="M6 28v4h10v-4" fill="#f0c94a"/>',
  ram:'<rect x="4" y="13" width="32" height="12" rx="2" fill="#13544f"/><path d="M8 16h5v6H8zM15 16h5v6h-5zM22 16h5v6h-5zM29 16h4v6h-4z" fill="#5fd08a"/><path d="M6 25v4M10 25v4M14 25v4M18 25v4M22 25v4M26 25v4M30 25v4M34 25v4" stroke="#f0c94a" stroke-width="1.6"/>',
  ssd:'<rect x="4" y="15" width="32" height="10" rx="2" fill="#163a2e" stroke="#5fd08a"/><rect x="8" y="18" width="10" height="4" fill="#5fd08a"/><circle cx="32" cy="20" r="1.6" fill="#5fd08a"/>',
  board:'<rect x="5" y="5" width="30" height="30" rx="3" fill="#13544f"/><rect x="11" y="11" width="10" height="10" fill="#0b2f2c"/><path d="M26 9v14M29 9v14M9 27h22" stroke="#0b2f2c" stroke-width="2.4"/>',
  psu:'<rect x="5" y="9" width="30" height="22" rx="3" fill="#2a2a38"/><circle cx="17" cy="20" r="7" fill="#151520" stroke="#4a4a60"/><path d="M28 15l-3 6h4l-3 6" stroke="#f0c94a" stroke-width="2" fill="none"/>',
  case:'<rect x="10" y="4" width="20" height="32" rx="3" fill="#2c2f4a"/><rect x="13" y="8" width="14" height="18" rx="1" fill="#5B3FE0" opacity=".5"/><circle cx="20" cy="31" r="2" fill="#B9AEF5"/>',
  cooler:'<circle cx="20" cy="20" r="15" fill="#2c2f4a"/><g fill="#5B3FE0">'+[0,72,144,216,288].map(a=>`<path d="M20 20L20 7A13 13 0 0 1 30 13Z" transform="rotate(${a} 20 20)"/>`).join("")+'</g><circle cx="20" cy="20" r="3.5" fill="#B9AEF5"/>'};
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${I[c]||""}</svg>`;}

// ================= Tekvix (Python in the browser) =================
// Saved in this browser only: what Tekvix learned from you, and your last build so it can pick up where you left off.
const store={get(k,d){try{const v=localStorage.getItem(k); return v?JSON.parse(v):d;}catch(_){return d;}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}}, del(k){try{localStorage.removeItem(k);}catch(_){}}};
const USE_WORDS={gaming:"gaming",streaming:"streaming",creator:"video editing",coding:"programming",ai:"running AI models",business:"my small business",home:"a family pc",school:"school",office:"office work",everyday:"everyday use"};
let py=null, tekvixReady=null, busy=false; const queue=[];
function setStatus(s,on){ $("statusText").textContent=s; $("status").classList.toggle("on",!!on); }
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement("script"); s.src=src; s.onload=res; s.onerror=()=>rej(new Error("Could not load "+src)); document.head.appendChild(s);});}
function startTekvix(){
  if(tekvixReady) return tekvixReady;
  setStatus("Starting up",false);
  tekvixReady=(async()=>{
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
    py.FS.mkdirTree("/home/pyodide/tekvix");
    for(const [p,src] of Object.entries(window.TEKVIX_SRC)) py.FS.writeFile("/home/pyodide/"+p, src);
    py.globals.set("PARTS_JSON", JSON.stringify(window.TB_PARTS)); py.globals.set("KB_JSON", JSON.stringify(window.TB_KNOWLEDGE));
    await py.runPythonAsync("import sys, json\nsys.path.insert(0,'/home/pyodide')\nfrom tekvix import Tekvix\nJ = Tekvix(PARTS_JSON, KB_JSON)\ndef ask(t):\n    return json.dumps(J.respond(t))\ndef reset():\n    J.reset()\ndef learn(t, l, shared=False):\n    return J.learn(t, l, shared)\ndef shared_count():\n    return len(J.shared)\n");
    // Replay what Tekvix learned on earlier visits, so it keeps understanding those wordings
    const L=store.get("tb_learned",[]); const learnFn=py.globals.get("learn"); L.forEach(([t,l])=>{ try{ learnFn(t,l); }catch(_){} });
    brain.baked=py.globals.get("shared_count")();
    // The shared brain: wordings other customers confirmed, newer than the copy built into the site
    if(BRAIN.url&&BRAIN.key){ fetch(BRAIN.url+"/rest/v1/shared_wordings?select=text,intent",{headers:{...dbHeaders()}})
      .then(r=>r.ok?r.json():[]).then(rows=>{ rows.forEach(w=>{ try{ if(learnFn(w.text,w.intent,true)) brain.live++; }catch(_){} }); }).catch(()=>{}); }
    setStatus("Online",true);
    return true;
  })().catch(err=>{ setStatus("Offline",false); tekvixReady=null; throw err; });
  return tekvixReady;
}
// ---- Shared brain: Tekvix learns from every customer, not just this browser ----
// When a customer taps "Yes, remember that", only that one wording (never the rest of the chat) is sent, with a random
// visitor number. Tekvix uses a wording for everyone only after two different visitors confirm it, it passes the
// on-topic and no-personal-information filter, and a nightly job has re-run every test with it.
const BRAIN=window.TB_BRAIN||{url:"",key:""};
// Newer Supabase "publishable" keys go only in the apikey header; older JWT anon keys also go in Authorization
const dbHeaders=()=>/^eyJ/.test(BRAIN.key)?{apikey:BRAIN.key,Authorization:"Bearer "+BRAIN.key}:{apikey:BRAIN.key};
const brain={baked:0,live:0};
function visitorId(){ let v=store.get("tb_vid",""); if(!/^[a-f0-9]{24}$/.test(v)){ const a=new Uint8Array(12); crypto.getRandomValues(a); v=[...a].map(b=>b.toString(16).padStart(2,"0")).join(""); store.set("tb_vid",v); } return v; }
function shareWording(text,intent){
  if(!BRAIN.url||!BRAIN.key) return;
  fetch(BRAIN.url+"/rest/v1/wordings",{method:"POST",headers:{...dbHeaders(),"Content-Type":"application/json",Prefer:"return=minimal"},
    body:JSON.stringify({text:String(text).trim().slice(0,160),intent,visitor:visitorId()})}).catch(()=>{});
}
// Live lookup, used only when Tekvix has no notes of its own. Sources are tried in order of how much they can be trusted
// for the kind of question, every answer names its source and links to it, and anything that is not about computers is rejected.
//   Windows and Microsoft questions: Microsoft Learn, Microsoft's official documentation.
//   How-to and fix questions: Super User (Stack Exchange's computer Q&A). Only a closely matching thread with an accepted answer
//   that has 3+ votes, shown as a link to read (it is about someone else's PC), never quoted as Tekvix's answer.
//   Wikipedia is never used: Tekvix answers from official documentation and its own sourced notes, or says it will not guess.
// Answers are remembered in this browser. A source that is down or blocked is skipped.
const getJSON=async u=>{const r=await fetch(u); if(!r.ok) throw new Error(r.status); return r.json();};
const plain=html=>{const d=document.createElement("div"); d.innerHTML=html.replace(/<pre[\s\S]*?<\/pre>/g," ").replace(/<(br|p|li)[^>]*>/g," "); return d.textContent.replace(/\s+/g," ").trim();};
const firstSentences=(t,n)=>((t.match(/[^.!?]+[.!?]+(\s|$)/g)||[t]).slice(0,n).join("").trim());
const FILLER=/\b(why|how|what|whats|when|does|do|did|is|are|can|could|should|would|will|i|my|me|it|its|the|a|an|to|of|for|on|in|keep|keeps|please|help|tekvix)\b/gi;
async function fromSuperUser(q){
  const SE="https://api.stackexchange.com/2.3/";
  const terms=q.replace(/[?!.,']/g," ").replace(FILLER," ").replace(/\s+/g," ").trim();
  if(terms.split(" ").length<2) return null;
  const s=await getJSON(SE+"search/advanced?order=desc&sort=relevance&accepted=True&site=superuser&pagesize=8&q="+encodeURIComponent(terms));
  const qs=(s.items||[]).filter(i=>i.accepted_answer_id&&i.score>=1).slice(0,5);
  if(!qs.length) return null;
  const ans=(await getJSON(SE+"answers/"+qs.map(i=>i.accepted_answer_id).join(";")+"?site=superuser&filter=withbody")).items||[];
  // keep the most relevant thread whose accepted answer the community also voted up (3 or more votes)
  // relevance: the thread title must contain at least half of the question's key words (plural or not)
  // words like "pc" or "computer" match almost every thread, so they do not count toward relevance
  const stem=w=>w.toLowerCase().replace(/(es|s)$/,""); const GENERIC=new Set(["pc","computer","laptop","desktop","time","work","working","new","problem","issue"].map(stem));
  const keys=terms.split(" ").map(stem).filter(k=>!GENERIC.has(k)&&!/^\d+$/.test(k));
  if(!keys.length) return null;
  const relevant=t=>{const tw=new Set(plain(t).toLowerCase().replace(/[^a-z0-9 ]/g," ").split(/\s+/).map(stem)); const hits=keys.filter(k=>tw.has(k)).length; return hits>=Math.ceil(keys.length*2/3)&&hits>=Math.min(2,keys.length);};
  for(const qi of qs){ const a=ans.find(x=>x.answer_id===qi.accepted_answer_id); if(a&&a.score>=3&&relevant(qi.title))
    // A forum answer is about one person's PC, so it is shown as a related solved thread to read, never as Tekvix's own answer
    return {title:"A related solved question", text:`I do not have notes on this yet. The closest solved thread on Super User, a community Q&A site for computer questions, is "${plain(qi.title)}". Its accepted answer has ${a.score} votes. It is about someone else's PC, so check that it matches what you are seeing before you follow it.`, url:qi.link, source:`Super User thread, accepted answer with ${a.score} votes`}; }
  return null;
}
async function fromMicrosoft(q,topic){
  const r=await getJSON("https://learn.microsoft.com/api/search?locale=en-us&$top=5&search="+encodeURIComponent(q));
  // the page title must mention the topic, so a loosely related Microsoft page is never passed off as the answer
  const one=new RegExp("^(?:"+FILLER.source.replace(/^\\b\(|\)\\b$/g,"")+")$","i");
  const tk=(topic||q).toLowerCase().split(/\s+/).filter(w=>w.length>2&&!one.test(w));
  const onTopic=t=>!tk.length||tk.some(w=>t.toLowerCase().includes(w));
  const hit=(r.results||[]).find(x=>x.description&&onTopic(x.title)&&!/documentation|overview of|resources$/i.test(x.title)&&/[.!?]/.test(x.description)&&!/^(Get started|Skip to)/i.test(x.description));
  if(!hit) return null;
  // Microsoft's snippets join pieces with "..." and can cut a word off; keep only whole sentences
  const whole=hit.description.split("...").flatMap(seg=>seg.match(/[A-Z][^.!?]*[.!?](?=\s|$)/g)||[]).map(x=>x.trim()).filter(x=>x.split(" ").length>4&&!/,\.$/.test(x)&&!/^(How|What|Why|When|Can|Do|Does|Is)\b/.test(x));
  if(!whole.length) return null;
  const text=whole.slice(0,3).join(" ").slice(0,500);
  return {title:hit.title, text, url:hit.url, source:"Microsoft Learn (official Microsoft documentation)"};
}
async function lookup(topic,question){
  const key=(question||topic).toLowerCase(); const memo=store.get("tb_lookups3",{}); if(memo[key]) return memo[key];
  const q=question||topic;
  const howTo=/^\s*(how|why|my|i |can'?t|cannot|won'?t|should|is it|fix)/i.test(q);
  const microsoft=/\b(windows|bitlocker|microsoft|office|outlook|excel|word|teams|onedrive|defender|powershell|edge|xbox|surface|copilot|activation|product key)\b/i.test(q);
  // Most reliable source for the kind of question goes first; each one is only used if it has a real answer.
  // Official documentation first, then a closely matching community Q&A thread as a link. No encyclopedia.
  const order=(microsoft||howTo)?[()=>fromMicrosoft(q,topic),()=>fromSuperUser(q)]
    :[()=>fromMicrosoft(topic,topic),()=>fromSuperUser(q)];
  for(const src of order){ try{ const ans=await src(); if(ans){ memo[key]=ans; const ks=Object.keys(memo); if(ks.length>150) delete memo[ks[0]]; store.set("tb_lookups3",memo); return ans; } }catch(_){ /* source down or blocked: try the next */ } }
  return null;
}
function addMsg(who,text,cls){const d=document.createElement("div"); d.className="msg "+who+(cls?" "+cls:""); d.textContent=text; $("log").appendChild(d); $("log").scrollTop=$("log").scrollHeight; return d;}
function setChips(list){$("chips").innerHTML=""; (list||[]).forEach(([label,send])=>{const b=document.createElement("button"); b.type="button"; b.className="chip"; b.textContent=label; b.onclick=()=>ask(send,label); $("chips").appendChild(b);});}
async function ask(text,shown){
  text=String(text||"").trim(); if(!text) return;
  if(text==="__open_summary__"){location.hash="summary"; return;}
  if(text==="__stores__"){location.hash="stores"; return;}
  if(busy){queue.push(text); return;}
  busy=true; $("send").disabled=true;
  addMsg("user",text.startsWith("__")&&shown?shown:text); setChips([]);
  const typing=addMsg("bot",tekvixReady&&py?"...":"Tekvix is starting up. The first time takes a few seconds while Python loads in your browser.","typing");
  try{
    await startTekvix();
    await new Promise(r=>setTimeout(r,30));
    const r=JSON.parse(py.globals.get("ask")(text));
    typing.remove(); const m=addMsg("bot",r.reply); setChips(r.chips); showMind(r);
    if(r.sources&&r.sources.length){ const d=document.createElement("div"); d.className="cites"; d.append("Sources: ");
      r.sources.forEach(([name,url],i)=>{ const a=document.createElement("a"); a.href=url; a.target="_blank"; a.rel="noopener"; a.textContent=name; if(i) d.append(", "); d.append(a); }); m.appendChild(d); }
    if(r.lookup){
      m.classList.add("typing");
      let ans=null; try{ ans=await lookup(r.lookup,r.lookup_q); }catch(_){}
      m.classList.remove("typing");
      if(ans){
        m.textContent=ans.title+"\n\n"+ans.text+"\n\n";
        const a=document.createElement("a"); a.href=ans.url; a.target="_blank"; a.rel="noopener"; a.className="cite"; a.textContent="Source: "+ans.source; m.appendChild(a);
      }else{
        m.textContent="I could not find a trusted computer source for \""+r.lookup+"\", so I will not guess. If it is a computer question, try saying it another way. I can also plan a PC, compare prebuilt PCs and laptops, check parts, or help fix a problem.";
      }
      $("log").scrollTop=$("log").scrollHeight;
    }
    if(r.build){ state.jb=r.build; renderBuild(); countEvent("build_planned",r.build.title+"|"+r.build.total); if(r.needs&&r.needs.use&&r.needs.budget) store.set("tb_memory",{use:r.needs.use,budget:r.needs.budget,title:r.build.title,total:r.build.total,at:new Date().toISOString().slice(0,10)}); }
    if(r.learned){ const L=store.get("tb_learned",[]); L.push(r.learned); store.set("tb_learned",L.slice(-200)); shareWording(r.learned[0],r.learned[1]); }
  }catch(err){
    typing.remove();
    if(py){ addMsg("bot","Something went wrong showing that answer, so nothing was changed. Please try again or say it another way."); setChips([["Try again",text]]); return; }
    addMsg("bot","I could not start up. Tekvix needs an internet connection the first time to load Python. Check your connection and try again, or use the Parts Picker in the meantime.");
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
  addMsg("bot","Hi, I am Tekvix, TechByte's AI assistant. I can plan a PC for any use and any budget with real prices, help you pick a prebuilt PC or a laptop, check if parts work together, explain any part, or help fix a computer problem. What do you need?");
  setChips([["Build me a PC","I need a new PC"],["$500 PC","build me a $500 pc for everyday use"],["Gaming PC, $1,500","gaming pc around $1500"],["Best prebuilt PCs","what's the best affordable prebuilt pc?"],["Laptop for school","I need a laptop for school"],["My PC won't turn on","my pc won't turn on"]]);
}
$("ask").addEventListener("submit",e=>{e.preventDefault(); const v=$("q").value; $("q").value=""; ask(v);});
$("reset").addEventListener("click",()=>{ if(py) py.globals.get("reset")(); store.del("tb_memory"); state.jb=null; renderBuild(); greet(); $("mindView").innerHTML=mindEmpty(); });
function showTab(which){ [["tabBuild","buildView"],["tabMind","mindView"],["tabCat","catView"]].forEach(([t,v])=>{ const on=t===which; $(t).setAttribute("aria-selected",on); $(v).hidden=!on; }); }
$("tabBuild").onclick=()=>showTab("tabBuild"); $("tabMind").onclick=()=>showTab("tabMind"); $("tabCat").onclick=()=>showTab("tabCat");

function renderBuild(){
  const b=state.jb;
  if(!b){ $("buildView").innerHTML=`<div class="empty"><h3>No build yet</h3><p>Tekvix asks what the computer is for and your budget, then puts a full build here: every part, its real price and source, the reason it was picked, and every compatibility check.</p></div>`; return; }
  const ids=b.items.map(i=>i.id); const whys={}; b.items.forEach(i=>whys[i.id]=i.why);
  const hasOS=ids.some(id=>P[id].cat==="os");
  const osId=state.os&&!hasOS?(b.use==="business"?"os_pro":"os_home"):null;
  const fails=b.checks.filter(c=>c.status==="fail").length, warns=b.checks.filter(c=>c.status==="warn").length;
  const under=b.budget?b.budget-b.total:null;
  $("buildView").innerHTML=`<div class="ticket-top"><div><h3>${esc(b.title)}</h3><p>For ${esc(b.use_label)}.</p></div><span class="pill ${under==null?"note":under>=0?"good":"bad"}">${under==null?"No budget":under>=0?`${money(under)} under ${money(b.budget).replace(".00","")}`:`${money(-under)} over ${money(b.budget).replace(".00","")}`}</span></div>
    <ul class="rows">${ids.map(id=>rowHtml(id,whys[id])).join("")}${osId?rowHtml(osId,P[osId].spec+"."):""}</ul>
    <div class="totals">${totalsHtml(ids,osId)}</div>
    <div class="opts"><h4>Options</h4><label ${hasOS?"hidden":""}><input type="checkbox" id="optOS" ${state.os?"checked":""}><span><b>Add Windows 11 ${b.use==="business"?"Pro ($199)":"Home ($139)"}</b><small>A new PC needs an operating system. Skip it if you already have a license.</small></span></label>
    <div class="taxrow"><label for="taxIn">Sales tax %</label><input id="taxIn" type="number" min="0" max="15" step="0.001" value="${state.tax}"><small>Saved with your quote settings. The default is the Oklahoma City rate.</small></div></div>
    <div class="checks"><h4>Compatibility checks: ${fails?`${fails} problem${fails>1?"s":""}`:"all passed"}${warns?`, ${warns} heads-up`:""}</h4><ul>${b.checks.map(checkHtml).join("")}</ul></div>
    <div class="row" style="margin-top:14px"><a class="btn" href="#summary">Make a quote</a><a class="btn ghost" href="#check">Full check</a><button class="btn ghost" type="button" id="toPicker">Edit in Parts Picker</button><a class="btn ghost" href="#stores">Where to buy</a></div>`;
  $("optOS").onchange=e=>{state.os=e.target.checked; cust.os=state.os; LS.set("tb_cust",cust); renderBuild();};
  $("taxIn").oninput=e=>{const v=parseFloat(e.target.value); state.tax=isFinite(v)&&v>=0?v:0; renderBuild();};
  $("toPicker").onclick=()=>{pkFrom(ids); location.hash="picker";};
  setCurrent("Tekvix",b.title,b.use_label,ids,whys,b.budget);
}
function mindEmpty(){return `<div class="empty"><h3>What Tekvix understood</h3><p>Send a message and this panel shows what Tekvix took from it: what you asked for, how sure it was, and details like your budget and what the PC is for. Tekvix runs right here in your browser and does not send your messages to any outside AI.</p></div>`;}
const INTENT_LABEL={build:"Plan a PC",budget:"Set a budget",use:"What the PC is for",cheaper:"Make it cheaper",better:"Make it better",add:"Change the build",why:"Explain the picks",summary:"Show the summary",
  compat:"Check if parts work together",compat_ask:"Check parts",price:"Look up a price",info:"Explain a part",compare:"Compare two parts",where:"Where to buy",trouble:"Fix a computer problem",files:"Fix a file problem",
  fixed:"Problem solved",notfixed:"Still broken",greet:"Say hi",thanks:"Say thanks",bye:"Say goodbye",identity:"Who is Tekvix",capability:"What Tekvix can do",reset:"Start over",advice:"Answer a question",prebuilt:"Pick a prebuilt PC",learn:"Explain a topic",offtopic:"Not a computer topic",ack:"Okay",psu_size:"Size the power supply",slots:"Count drive slots",error:"Something went wrong",laptop:"Pick a laptop",total:"Total cost",review:"Is this part good?",unknown:"Not sure",empty:"Nothing typed"};
const KEY_LABEL={use:"Used for",budget:"Budget",res:"Screen",wifi:"Wi-Fi",small:"Small case",quiet:"Quiet",ram_gb:"Memory (GB)",tb:"Storage (TB)",more_ram:"More memory",more_storage:"More storage",raid:"File mirror",monitors:"Monitors",no_gpu:"No graphics card",cpu_brand:"Processor brand",gpu_brand:"Graphics brand",cheapest:"Lowest cost",advice:"Topic"};
const val=(k,v)=>k==="budget"?money(v).replace(".00",""):v===true?"Yes":String(v);
function showMind(r){
  const ent=Object.entries(r.entities||{}).filter(([k])=>k!=="parts");
  const parts=(r.entities&&r.entities.parts)||[];
  const needs=Object.entries(r.needs||{});
  const pct=Math.round((r.confidence||0)*100);
  $("mindView").innerHTML=`<h4 class="lbl">You asked Tekvix to</h4><div class="mind-intent"><b>${esc(INTENT_LABEL[r.intent]||r.intent)}</b><div class="meter"><div style="width:${pct}%"></div></div><span class="spec">${pct}% sure</span></div>
   <h4 class="lbl">Details it picked up</h4><div class="tags">${ent.map(([k,v])=>`<span class="tagc">${esc(KEY_LABEL[k]||k)}: ${esc(val(k,v))}</span>`).join("")||'<span class="spec">None</span>'}</div>
   <h4 class="lbl">Parts it recognized</h4><div class="tags">${parts.map(id=>`<span class="tagc">${esc(P[id]?P[id].name:id)}</span>`).join("")||'<span class="spec">None</span>'}</div>
   <h4 class="lbl">What Tekvix remembers about you</h4><div class="tags">${needs.map(([k,v])=>`<span class="tagc">${esc(KEY_LABEL[k]||k)}: ${esc(val(k,v))}</span>`).join("")||'<span class="spec">Nothing yet</span>'}</div>
   <h4 class="lbl">What Tekvix has learned</h4>
   <p class="spec">How learning works: if Tekvix does not understand a message and you then say it another way, Tekvix asks if both meant the same thing. Tap "Yes, remember that" and Tekvix learns your first message, the one it missed${BRAIN.url?", and shares just that wording so it understands every customer who says it":""}.</p>
   <p class="spec">${brain.baked+brain.live?`From all TechByte customers: ${brain.baked+brain.live} wording${brain.baked+brain.live===1?"":"s"} confirmed by at least two people.`:"From all TechByte customers: none confirmed yet."}</p>
   <div class="tags">${store.get("tb_learned",[]).slice(-8).map(([t,l])=>`<span class="tagc">"${esc(t)}" = ${esc(INTENT_LABEL[l]||l)}</span>`).join("")||'<span class="spec">From you: nothing yet.</span>'}</div>
   <p class="foot">How it works: Tekvix was trained on hundreds of example questions so it can tell what you are asking. To plan a build, it tries thousands of part combinations from the parts list, keeps only the ones that pass all 14 compatibility checks, and picks the best one for your budget. It is written in Python and runs in your browser.</p>`;
}
function renderCatalog(){
  const groups={}; Object.entries(P).forEach(([id,p])=>{(groups[p.cat]=groups[p.cat]||[]).push([id,p]);});
  $("catView").innerHTML=`<p class="foot" style="margin-top:0">Tekvix only recommends parts from this list. Each price shows where it came from and when.</p>`+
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
  if(!c||!c.ids.length){ $("ckTitle").textContent="No build to check yet"; $("ckSub").textContent="Ask Tekvix for a build or pick parts, then come back."; $("ckVerdict").className="pill note"; $("ckVerdict").textContent="Waiting";
    $("ckList").innerHTML=`<li class="ck"><div class="row"><a class="btn" href="#tekvix">Ask Tekvix</a><a class="btn ghost" href="#picker">Open the Parts Picker</a></div></li>`; return; }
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

// ================= Quote =================
// The current build as a customer quote: the business's name, labor, markup, and tax, ready to print, export, or share.
function fillForm(form,obj){[...form.elements].forEach(el=>{ if(!el.name||!(el.name in obj)) return; if(el.type==="checkbox") el.checked=!!obj[el.name]; else el.value=obj[el.name]; });}
fillForm($("qBiz"),biz); fillForm($("qCust"),cust); state.os=!!cust.os;
$("qBiz").addEventListener("input",e=>{const el=e.target; if(!el.name) return; biz[el.name]=el.type==="number"?(parseFloat(el.value)||0):el.value; LS.set("tb_biz",biz); renderSummary();});
$("qCust").addEventListener("input",e=>{const el=e.target; if(!el.name) return; cust[el.name]=el.type==="checkbox"?el.checked:el.value; if(el.name==="os") state.os=el.checked; LS.set("tb_cust",cust); renderSummary();});
$("qClearCust").onclick=()=>{Object.assign(cust,{name:"",email:"",phone:"",notes:""}); LS.set("tb_cust",cust); fillForm($("qCust"),cust); renderSummary();};
const cents=n=>Math.round(n*100)/100;
function quoteData(){
  const c=state.current; if(!c||!c.ids.length) return null;
  // An opened saved quote keeps the prices, number, and dates it was given; parts, labor, and tax stay as quoted
  const sv=state.viewSaved;
  if(sv&&sv.ids.join(",")===c.ids.join(",")) return Object.assign({c,saved:sv},sv.q);
  const mk=1+(+biz.markup||0)/100;
  const ids=c.ids.filter(id=>!P[id].builtin);
  const hasOS=c.ids.some(id=>P[id]&&P[id].cat==="os");
  const osId=state.os&&!hasOS?(/business|office|files/i.test(c.useLabel||"")?"os_pro":"os_home"):null;
  const ORDER=Object.keys(CATS);
  const lines=ids.concat(osId?[osId]:[]).sort((a,b)=>ORDER.indexOf(P[a].cat)-ORDER.indexOf(P[b].cat)).map(id=>({id,cat:CATS[P[id].cat]||"Software",name:P[id].name,spec:P[id].spec,cost:P[id].price,sell:cents(P[id].price*mk)}));
  const parts=cents(lines.reduce((s,l)=>s+l.sell,0)), labor=cents(+biz.labor||0), tax=cents(parts*(+biz.tax||0)/100);
  const now=new Date(), ymd=now.toISOString().slice(0,10).replace(/-/g,"");
  let h=0; (c.ids.join(",")+"|"+cust.name).split("").forEach(ch=>h=(h*31+ch.charCodeAt(0))%997);
  const until=new Date(now.getTime()+(+biz.valid||14)*864e5);
  const fmt=d=>d.toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"});
  return {c,lines,parts,labor,tax,total:cents(parts+labor+tax),no:`TB-${ymd}-${String(h).padStart(3,"0")}`,date:fmt(now),until:fmt(until),cost:cents(lines.reduce((s,l)=>s+l.cost,0))};
}
function renderSummary(){
  const q=quoteData();
  const blocking=q?check(q.c.ids,false).filter(x=>x.status==="fail"):[];
  // A quote with compatibility problems is a draft: it can be edited, not printed, exported, copied, or shared
  ["qPrint","qCsv","qLink","smCopy","qSave"].forEach(id=>{ $(id).disabled=!q||blocking.length>0; $(id).title=blocking.length?"Fix the compatibility problems first":""; });
  $("smEdit").disabled=!q;
  if(!q){ $("smBody").innerHTML=`<div class="empty"><h3>No build to quote yet</h3><p>Ask Tekvix for a build or pick parts yourself. The quote fills in here with your business details, labor, and tax.</p><div class="row" style="justify-content:center"><a class="btn" href="#tekvix">Ask Tekvix</a><a class="btn ghost" href="#picker">Open the parts picker</a></div></div>`; return; }
  const c=q.c, res=check(c.ids,false), bad=res.filter(x=>x.status==="fail");
  const contact=[biz.phone,biz.email,biz.web].filter(Boolean).map(esc).join("&ensp;");
  const budgetNote=c.budget?(()=>{const d=cents(q.total-c.budget); return d>0.005?`<div class="alert warnb"><b>Over the customer's budget.</b> This quote is ${money(q.total)}, which is ${money(d)} over their ${money(c.budget)} budget (parts, labor, and tax${q.lines.some(l=>P[l.id].cat==="os")?", Windows":""}${q.lines.some(l=>P[l.id].cat==="monitor")?", monitor":""}). Tell them before sending, or ask Tekvix for a cheaper build.</div>`:`<div class="alert good"><b>Within the customer's budget.</b> ${money(q.total)} of their ${money(c.budget)}, everything included.</div>`;})():"";
  $("smBody").innerHTML=(bad.length?`<div class="alert bad q-blockmsg"><b>This quote cannot be sent yet: ${bad.length} compatibility problem${bad.length>1?"s":""}.</b><ul>${bad.map(x=>`<li>${esc(x.text)}</li>`).join("")}</ul>Printing, PDF, CSV, copying, and share links unlock once every problem is fixed. <a class="btn small" href="#check">Fix the problems</a></div>`:"")+`<article class="quote${bad.length?" is-draft":""}">${bad.length?`<p class="q-draft">Draft. Not a valid quote: this build has compatibility problems.</p>`:""}
    <div class="q-head"><div class="q-biz">${biz.logo?`<img class="q-logo" src="${biz.logo}" alt="${esc(biz.name||"Business")} logo">`:""}<b>${esc(biz.name||"TechByte")}</b>${biz.addr?`<span>${esc(biz.addr)}</span>`:""}${contact?`<span>${contact}</span>`:""}</div>
      <div class="q-meta"><b>Quote ${q.no}</b>${q.date}<br>Good until ${q.until}</div></div>
    <div class="q-for"><div><span>Prepared for</span><br><b>${esc(cust.name||"Customer name")}</b>${cust.email||cust.phone?`<br>${[cust.email,cust.phone].filter(Boolean).map(esc).join("&ensp;")}`:""}</div><div><span>Build</span><br><b>${esc(c.title)}</b><br>For ${esc(c.useLabel)}</div></div>
    <table class="q-table"><thead><tr><th class="q-noprint"></th><th>Item</th><th>Part</th><th class="amt">Price</th></tr></thead><tbody>
      ${q.lines.map(l=>`<tr><td class="q-noprint qt">${thumb(l.id)}</td><td>${esc(l.cat)}</td><td>${esc(l.name)}<span class="spec">${esc(l.spec)}</span></td><td class="amt">${money(l.sell)}</td></tr>`).join("")}
      ${q.labor?`<tr><td class="q-noprint"></td><td>Labor</td><td>Assembly, setup, and testing</td><td class="amt">${money(q.labor)}</td></tr>`:""}
    </tbody></table>
    <div class="q-sum"><span>Parts</span><span>${money(q.parts)}</span>${q.labor?`<span>Labor</span><span>${money(q.labor)}</span>`:""}<span>Sales tax (${+biz.tax||0}% on parts)</span><span>${money(q.tax)}</span><span class="grand">Total</span><span class="grand">${money(q.total)}</span></div>
    <div class="q-notes">${cust.notes?`<div><h4>Notes</h4><p>${esc(cust.notes)}</p></div>`:""}${biz.terms?`<div><h4>Terms</h4><p>${esc(biz.terms)}</p></div>`:""}
      <p class="fine">Part prices from public retailer listings, checked ${esc(checkedLabel)}. ${bad.length?"":"All 14 compatibility checks passed."}</p></div>
    ${bad.length?"":`<div class="q-qr" id="quoteQr"><span class="qr">${qrSvg(shareUrl(c.ids),"Scan code that opens this build on TechByte")}</span><span><b>Scan to see this build</b><br>Opens this exact parts list on TechByte, with today's prices and the full compatibility check. It does not include your name or contact details.</span></div>`}
  </article>
  <div class="q-noprint q-ok">${q.saved?savedNote(q):""}${budgetNote}${bad.length?"":`<div class="alert good"><b>Ready to send.</b> Every part works together.${biz.markup?` Your parts cost is ${money(q.cost)}; margin on parts is ${money(cents(q.parts-q.cost))}.`:""}</div>`}
  ${!biz.name?`<p class="fine">Add your business name and fees on the right. They are saved on this device for every quote.</p>`:""}</div>`;
}
// ---- Scan codes (QR): open the site, or a quoted build, on a phone ----
// qrcode.js is Kazuhiko Arase's MIT-licensed QR Code generator, kept in this repo so it works offline.
let qrN=0;
function qrSvg(text,label){
  if(typeof qrcode!=="function") return "";
  // Level L keeps long build links to fewer, bigger squares, which phones read more easily from paper
  const q=qrcode(0,text.length>60?"L":"M"); q.addData(text); q.make();
  // crisp edges: no blurred gray between squares, so cameras find them at any screen size
  return q.createSvgTag({cellSize:4,margin:16,scalable:true,title:{text:label||"Scan code for "+text,id:"qrt"+(++qrN)}}).replace("<svg ",'<svg shape-rendering="crispEdges" ');
}
const SITE_URL=location.origin+location.pathname;
function shareUrl(ids){ return SITE_URL+"#q="+ids.join(","); }
(function siteQr(){
  const box=$("siteQr"); if(!box) return;
  box.innerHTML=qrSvg(SITE_URL,"Scan code that opens TechByte");
  $("siteQrBtn").onclick=()=>{ $("qrBigCode").innerHTML=qrSvg(SITE_URL,"Large scan code that opens TechByte"); $("qrBigUrl").textContent=SITE_URL.replace(/^https:\/\//,""); $("qrBig").showModal(); };
  $("qrBigClose").onclick=()=>$("qrBig").close();
  $("qrBig").addEventListener("click",e=>{ if(e.target===$("qrBig")) $("qrBig").close(); });
})();
// ---- Saved quotes: kept on this device, with the prices they were quoted at ----
const QSTAT=["Draft","Sent","Accepted","Declined"];
let saved=LS.get("tb_quotes",[]);
function saveQuotes(){ LS.set("tb_quotes",saved.slice(-300)); }
function liveTotal(sv){ const mk=1+(+biz.markup||0)/100; const parts=cents(sv.q.lines.reduce((s,l)=>s+(P[l.id]?cents(P[l.id].price*mk):l.sell),0)); return cents(parts+sv.q.labor+cents(parts*(sv.q.taxRate||0)/100)); }
function savedNote(q){
  const now=liveTotal(q.saved), d=cents(now-q.total);
  return `<div class="alert note"><b>Saved quote ${esc(q.no)}</b>, quoted ${esc(q.date)}. Prices are as quoted.${Math.abs(d)>=0.01?` At today's prices it would be ${money(now)} (${d>0?"up":"down"} ${money(Math.abs(d))}). <button class="btn small ghost" type="button" id="qReprice">Re-price with today's prices</button>`:" Today's prices are the same."}</div>`;
}
function snapshot(q){ return {no:q.no,date:q.date,until:q.until,lines:q.lines.map(l=>Object.assign({},l)),parts:q.parts,labor:q.labor,tax:q.tax,taxRate:+biz.tax||0,total:q.total,cost:q.cost}; }
function saveCurrent(){
  const q=quoteData(); if(!q) return;
  const i=saved.findIndex(x=>x.q.no===q.no);
  const rec={id:i>=0?saved[i].id:Date.now().toString(36), ids:q.c.ids.slice(), title:q.c.title, useLabel:q.c.useLabel, budget:q.c.budget||null,
    cust:Object.assign({},cust), status:i>=0?saved[i].status:"Draft", savedAt:new Date().toISOString(), q:snapshot(q)};
  if(i>=0) saved[i]=rec; else saved.push(rec);
  saveQuotes(); state.viewSaved=rec; renderSaved(); renderSummary();
  $("qSave").textContent="Saved"; setTimeout(()=>{$("qSave").textContent="Save quote";},1600);
}
function openSaved(id){
  const r=saved.find(x=>x.id===id); if(!r) return;
  pkFrom(r.ids); setCurrent("a saved quote",r.title,r.useLabel,r.ids,{},r.budget);
  Object.assign(cust,{name:"",email:"",phone:"",notes:"",os:false},r.cust); LS.set("tb_cust",cust); fillForm($("qCust"),cust); state.os=!!cust.os;
  state.viewSaved=r; renderSaved(); renderSummary(); $("smBody").scrollIntoView({block:"start",behavior:"smooth"});
}
function renderSaved(){
  const f=($("savedSearch").value||"").toLowerCase().trim();
  const list=saved.slice().reverse().filter(r=>!f||(r.cust.name||"").toLowerCase().includes(f)||r.q.no.toLowerCase().includes(f));
  $("savedList").innerHTML=list.length?list.map(r=>`<li class="${state.viewSaved&&state.viewSaved.id===r.id?"on":""}">
    <div class="saved-top"><b>${esc(r.cust.name||"No customer name")}</b><span class="num">${money(r.q.total)}</span></div>
    <div class="saved-meta">${esc(r.q.no)}, ${esc(r.q.date)}. ${esc(r.title)}</div>
    <div class="saved-act"><label class="sr" for="st-${r.id}">Status</label><select id="st-${r.id}" data-status="${r.id}">${QSTAT.map(s=>`<option${s===r.status?" selected":""}>${s}</option>`).join("")}</select>
      <button class="btn small ghost" type="button" data-open="${r.id}">Open</button><button class="btn small ghost" type="button" data-del="${r.id}">Delete</button></div></li>`).join("")
    :`<li class="saved-meta">${saved.length?"No saved quote matches that search.":"No saved quotes yet. Press Save quote to keep one here."}</li>`;
  $("savedCsv").disabled=!saved.length;
}
$("savedList").addEventListener("click",e=>{
  const o=e.target.closest("[data-open]"), d=e.target.closest("[data-del]");
  if(o) openSaved(o.dataset.open);
  if(d){ const r=saved.find(x=>x.id===d.dataset.del); if(r&&confirm(`Delete saved quote ${r.q.no} for ${r.cust.name||"this customer"}? This cannot be undone.`)){ saved=saved.filter(x=>x!==r); if(state.viewSaved&&state.viewSaved.id===r.id) state.viewSaved=null; saveQuotes(); renderSaved(); renderSummary(); } }
});
$("savedList").addEventListener("change",e=>{ const id=e.target.dataset.status; if(!id) return; const r=saved.find(x=>x.id===id); if(r){ r.status=e.target.value; saveQuotes(); } });
$("savedSearch").addEventListener("input",renderSaved);
$("savedCsv").onclick=()=>{ const cell=v=>{v=String(v==null?"":v); return /[",\n]/.test(v)?`"${v.replace(/"/g,'""')}"`:v;};
  const rows=[["Quote","Date","Customer","Email","Phone","Status","Build","Parts","Labor","Tax","Total"]].concat(saved.map(r=>[r.q.no,r.q.date,r.cust.name,r.cust.email,r.cust.phone,r.status,r.title,r.q.parts.toFixed(2),r.q.labor.toFixed(2),r.q.tax.toFixed(2),r.q.total.toFixed(2)]));
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(cell).join(",")).join("\r\n")],{type:"text/csv"})); a.download="techbyte-quotes.csv"; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},500); };
$("qSave").onclick=()=>{ if(!quoteBlocked()){ saveCurrent(); countEvent("quote_saved",String(Date.now())); } };
$("smBody").addEventListener("click",e=>{ if(e.target.id==="qReprice"){ state.viewSaved=null; renderSummary(); } });
// ---- Shop logo: resized in the browser and kept with the business settings ----
function showLogo(){ $("logoBox").innerHTML=biz.logo?`<img src="${biz.logo}" alt="Your logo">`:"No logo"; $("logoClear").hidden=!biz.logo; }
$("logoFile").addEventListener("change",e=>{
  const f=e.target.files&&e.target.files[0]; e.target.value=""; if(!f) return;
  if(!/^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type)||f.size>5e6){ alert("Use a PNG, JPG, WebP, or SVG image under 5 MB."); return; }
  const url=URL.createObjectURL(f), im=new Image();
  im.onload=()=>{ const k=Math.min(1,480/im.naturalWidth,160/im.naturalHeight); const c=document.createElement("canvas"); c.width=Math.max(1,Math.round(im.naturalWidth*k)); c.height=Math.max(1,Math.round(im.naturalHeight*k));
    c.getContext("2d").drawImage(im,0,0,c.width,c.height); URL.revokeObjectURL(url); biz.logo=c.toDataURL("image/png"); LS.set("tb_biz",biz); showLogo(); renderSummary(); };
  im.onerror=()=>{ URL.revokeObjectURL(url); alert("That image could not be read."); };
  im.src=url;
});
$("logoClear").onclick=()=>{ delete biz.logo; LS.set("tb_biz",biz); showLogo(); renderSummary(); };
showLogo(); renderSaved();
function summaryPlain(){const q=quoteData(); if(!q) return "";
  return `${biz.name||"TechByte"} quote ${q.no}\n${q.date}, good until ${q.until}\nPrepared for: ${cust.name||"Customer"}\nBuild: ${q.c.title} (for ${q.c.useLabel})\n\n`
    +q.lines.map((l,i)=>`${i+1}. ${l.cat}: ${l.name}  ${money(l.sell)}`).join("\n")
    +(q.labor?`\nLabor: assembly, setup, and testing  ${money(q.labor)}`:"")
    +`\n\nParts: ${money(q.parts)}\n${q.labor?`Labor: ${money(q.labor)}\n`:""}Sales tax (${+biz.tax||0}%): ${money(q.tax)}\nTotal: ${money(q.total)}`
    +(cust.notes?`\n\nNotes: ${cust.notes}`:"")+(biz.terms?`\n\nTerms: ${biz.terms}`:"");}
function quoteCSV(){const q=quoteData(); const cell=v=>{v=String(v); return /[",\n]/.test(v)?`"${v.replace(/"/g,'""')}"`:v;};
  const rows=[["Quote",q.no],["Date",q.date],["Customer",cust.name],[],["Item","Part","Qty","Price","Your cost"]]
    .concat(q.lines.map(l=>[l.cat,l.name,1,l.sell.toFixed(2),l.cost.toFixed(2)]));
  if(q.labor) rows.push(["Labor","Assembly, setup, and testing",1,q.labor.toFixed(2),""]);
  rows.push([],["Parts","","",q.parts.toFixed(2)],["Sales tax","","",q.tax.toFixed(2)],["Total","","",q.total.toFixed(2)]);
  return rows.map(r=>r.map(cell).join(",")).join("\r\n");}
async function copyText(btn,txt,label){try{await navigator.clipboard.writeText(txt); btn.textContent="Copied";}catch(_){btn.textContent="Copy blocked here";} setTimeout(()=>{btn.textContent=label;},1800);}
$("smCopy").onclick=()=>{if(state.current&&!quoteBlocked()) copyText($("smCopy"),summaryPlain(),"Copy as text");};
$("smEdit").onclick=()=>{if(!state.current) return; pkFrom(state.current.ids); location.hash="picker";};
const quoteBlocked=()=>{const q=quoteData(); return !q||check(q.c.ids,false).some(x=>x.status==="fail");};
$("qPrint").onclick=()=>{ if(!quoteBlocked()){ countEvent("quote_printed",String(Date.now()/6e4|0)); window.print(); } };
$("qCsv").onclick=()=>{const q=quoteData(); if(!q||quoteBlocked()) return; const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([quoteCSV()],{type:"text/csv"})); a.download=q.no+".csv"; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},500);};
// A share link carries only the part list, never the customer's details or your prices.
$("qLink").onclick=()=>{if(!state.current||quoteBlocked()) return; copyText($("qLink"),shareUrl(state.current.ids),"Copy share link");};
function openShared(){const m=location.hash.match(/^#q=([a-z0-9_,]+)$/i); if(!m) return false;
  const ids=m[1].split(",").filter(id=>P[id]); if(!ids.length) return false;
  pkFrom(ids); setCurrent("a shared link","Shared build","a shared build",ids,{},null); history.replaceState(null,"","#summary"); return true;}

// ================= Where to buy =================
const CHAINS=[
  {name:"Best Buy",q:"Best Buy",what:"Graphics cards, SSDs, memory, power supplies, and Windows. Many parts can be picked up the same day."},
  {name:"Micro Center",q:"Micro Center",what:"The biggest selection of PC parts in a store, with build help at the counter. Stores are only in some big cities, so it may be a drive."},
  {name:"Walmart",q:"Walmart Supercenter",what:"Cables, keyboards, mice, and some SSDs and memory. Most parts are online-only, with free pickup."},
  {name:"Staples and Office Depot",q:"Staples Office Depot",what:"Cables, keyboards, monitors, and storage drives. Good for the small stuff."},
  {name:"Local computer shops",q:"computer store",what:"Independent shops near you. They often sell used and new parts and can put the PC together for a fee."},
  {name:"Computer repair",q:"computer repair",what:"If you would rather not build it yourself, a repair shop can assemble your parts and install Windows."}];
const SHOPS=[["Newegg","newegg",q=>`https://www.newegg.com/p/pl?d=${q}`],["Amazon","amazon",q=>`https://www.amazon.com/s?k=${q}`],["Best Buy","bestbuy",q=>`https://www.bestbuy.com/site/searchpage.jsp?st=${q}`],["Micro Center","microcenter",q=>`https://www.microcenter.com/search/search_results.aspx?Ntt=${q}`]];
// Affiliate links (see shop-config.js). Amazon takes a tracking tag; the other stores use their network's deep-link template.
const AFF=window.TB_SHOPS||{};
const AFF_ON=Object.values(AFF).some(v=>typeof v==="string"&&v.trim());
function affLink(key,url){
  const v=(AFF[key]||"").trim(); if(!v) return url;
  if(key==="amazon") return /^[A-Za-z0-9_-]{2,40}$/.test(v)?url+(url.includes("?")?"&":"?")+"tag="+encodeURIComponent(v):url;
  return v.includes("{url}")&&/^https:\/\//.test(v)?v.replace("{url}",encodeURIComponent(url)):url;
}
function affIsOn(key){ return !!(AFF[key]||"").trim(); }
const stState={where:null,label:"",got:{}};
function mapsLink(q){return "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(q+(stState.where?" near "+stState.where:" near me"));}
function renderStores(){
  $("stChains").innerHTML=CHAINS.map(c=>`<article class="store"><h4>${esc(c.name)}</h4><p>${esc(c.what)}</p><a class="btn ghost" href="${esc(mapsLink(c.q))}" target="_blank" rel="noopener">Find the nearest</a></article>`).join("");
  const c=state.current;
  if(!c||!c.ids.length){ $("stParts").innerHTML=`<div class="empty small"><p>Ask Tekvix for a build or pick parts, and a buy list for each part shows up here.</p><div class="row" style="justify-content:center"><a class="btn" href="#tekvix">Ask Tekvix</a><a class="btn ghost" href="#picker">Open the Parts Picker</a></div></div>`; return; }
  const items=c.ids.filter(id=>!P[id].builtin);
  const left=items.filter(id=>!stState.got[id]).reduce((s,id)=>s+P[id].price,0);
  $("stParts").innerHTML=`<p class="spec">Shopping list for <b>${esc(c.title)}</b>. Tick each part when you have it.</p><ul class="buylist">${items.map(id=>{const p=P[id]; const q=encodeURIComponent(p.name.replace(/\(.*?\)/g,"").trim());
    return `<li class="${stState.got[id]?"got":""}"><label class="buy-check"><input type="checkbox" data-got="${id}" ${stState.got[id]?"checked":""}><span class="cat">${esc(CATS[p.cat])}</span></label><div class="buy-name">${thumb(id)}<span><b>${esc(p.name)}</b><span class="spec">About ${money(p.price)}</span></span></div><div class="buy-links">${SHOPS.map(([n,k,f])=>`<a href="${esc(affLink(k,f(q)))}" target="_blank" rel="${affIsOn(k)?"sponsored noopener":"noopener"}">${esc(n)}</a>`).join("")}${p.live?`<a class="cmp" href="${esc(p.live)}" target="_blank" rel="noopener">Compare prices</a>`:""}</div></li>`;}).join("")}</ul>
    <div class="totals"><span>Still to buy</span><span>${money(left)}</span></div>${AFF_ON?`<p class="spec aff-note" id="affNote">Some store links above are affiliate links: TechByte may earn a small commission if you buy, at no extra cost to you. It never changes which parts Tekvix recommends.${affIsOn("amazon")?" As an Amazon Associate, TechByte earns from qualifying purchases.":""}</p>`:""}`;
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
  $("lbNote").textContent=p.photo.match==="exact"&&p.photo.note==="This exact model."?"":p.photo.note; $("lbSpec").textContent=`${CATS[p.cat]}. ${p.spec}. ${money(p.price)}.`;
  $("lbCredit").innerHTML=`${esc(p.photo.credit)}. <a href="${esc(photoPage(id))}" target="_blank" rel="noopener">Photo page and license</a>${p.live?`. <a href="${esc(p.live)}" target="_blank" rel="noopener">Check today's price</a>`:""}`;
  lb.hidden=false; requestAnimationFrame(()=>lb.classList.add("open")); $("lbClose").focus();}
function closePhoto(){const lb=$("lightbox"); lb.classList.remove("open"); setTimeout(()=>{lb.hidden=true; $("lbImg").src="";},200);}
document.addEventListener("click",e=>{const b=e.target.closest("[data-photo]"); if(b){e.preventDefault(); openPhoto(b.dataset.photo);} });
$("lbClose").onclick=closePhoto; $("lightbox").addEventListener("click",e=>{if(e.target.id==="lightbox") closePhoto();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("lightbox").hidden) closePhoto();});
$("creditsLink").onclick=e=>{e.preventDefault(); const seen=new Map(); Object.entries(P).forEach(([id,p])=>{ if(p.photo&&!seen.has(p.photo.file)) seen.set(p.photo.file,[id,p.photo.credit]); });
  $("crList").innerHTML=[...seen.values()].map(([id,c])=>`<li><a href="${esc(photoPage(id))}" target="_blank" rel="noopener">${esc(decodeURIComponent(P[id].photo.file).replace(/_/g," "))}</a><br><span class="spec">${esc(c.replace(/^Photo: /,""))}</span></li>`).join("");
  $("credits").hidden=false; };
$("crClose").onclick=()=>{$("credits").hidden=true;};
$("credits").addEventListener("click",e=>{if(e.target.id==="credits") $("credits").hidden=true;});
document.querySelectorAll("[data-policy]").forEach(a=>a.onclick=e=>{e.preventDefault(); $("policy").hidden=false; const s=$("po-"+a.dataset.policy); if(s) s.scrollIntoView({block:"start"}); $("poClose").focus();});
$("poClose").onclick=()=>{$("policy").hidden=true;};
$("policy").addEventListener("click",e=>{if(e.target.id==="policy") $("policy").hidden=true;});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){ $("policy").hidden=true; $("credits").hidden=true; }});

// ================= Navigation =================
const VIEWS=["home","tekvix","picker","check","summary","stores","services","game","admin"];
// Privacy-friendly visit counter: each page counted once per browser tab session, page name only.
// The owner's own visits and actions are not counted while signed in to the admin page.
function countView(v){
  if(!BRAIN.url||!BRAIN.key||v==="admin"||adminSession()) return;
  try{ const k="tb_seen_"+v; if(sessionStorage.getItem(k)) return; sessionStorage.setItem(k,"1"); }catch(_){ return; }
  fetch(BRAIN.url+"/rest/v1/visits",{method:"POST",headers:{...dbHeaders(),"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify({page:v})}).catch(()=>{});
}
// Counts what people do: a build planned by Tekvix, a quote saved or printed. Only the kind and the time are sent.
const counted=new Set();
function countEvent(kind,key){
  if(!BRAIN.url||!BRAIN.key||adminSession()) return;
  const k=kind+"|"+(key||""); if(counted.has(k)) return; counted.add(k);
  fetch(BRAIN.url+"/rest/v1/events",{method:"POST",headers:{...dbHeaders(),"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify({kind})}).catch(()=>{});
}
const PAGE_NAME={home:"Home",tekvix:"Tekvix",picker:"Parts picker",check:"Check",summary:"Quote",stores:"Where to buy",services:"Services",game:"Build Rush",stats:"Site stats (old)",admin:"Admin"};
const EVENT_NAME={build_planned:"Builds planned by Tekvix",quote_saved:"Quotes saved",quote_printed:"Quotes printed",request_sent:"Service requests sent"};


// ================= Services: paid build plans and TechByte Shop pilots =================
// A request is saved to the database (only the owner can read it); payment happens by a link the owner sends,
// or straight away when a payment link is set in shop-config.js (TB_PAY).
const PAY=window.TB_PAY||{};
const OFFER_NAME={build_plan:"Build plan ($35)",build_plan_call:"Build plan with video call (no longer offered)",shop_pilot:"TechByte Shop free pilot"};
function orOffer(){ const r=document.querySelector('#orOffer input:checked'); return r?r.value:"build_plan"; }
function orShowFields(){ const shop=orOffer()==="shop_pilot";
  document.querySelectorAll("#orForm .for-plan").forEach(x=>x.hidden=shop); document.querySelectorAll("#orForm .for-shop").forEach(x=>x.hidden=!shop); }
function orOpen(offer){ $("orDone").hidden=true; $("orForm").hidden=false; const r=document.querySelector(`#orOffer input[value="${offer}"]`); if(r) r.checked=true;
  orShowFields(); $("orErr").textContent=""; $("orForm").scrollIntoView({block:"start",behavior:"smooth"}); setTimeout(()=>$("orName").focus(),250); }
document.querySelectorAll("[data-offer]").forEach(b=>b.onclick=()=>orOpen(b.dataset.offer));
document.querySelectorAll("#orOffer input").forEach(r=>r.onchange=orShowFields);
$("orCancel").onclick=()=>{ $("orForm").hidden=true; };
if(AFF_ON){ $("faqCommission").hidden=false; $("faqCommissionA").hidden=false; }
// Fill the budget and use from the current build, so a Tekvix user does not type them again
function orPrefill(){ const c=state.current, jb=state.jb;
  if(!$("orBudget").value&&c&&c.budget) $("orBudget").value=c.budget;
  if(!$("orUse").value&&jb&&jb.use_label) $("orUse").value=jb.use_label; }
$("orForm").onsubmit=async e=>{
  e.preventDefault(); $("orErr").textContent="";
  const offer=orOffer(), shop=offer==="shop_pilot", v=id=>$(id).value.trim();
  if($("orWebsite").value) { orThanks(offer,v("orName")); return; }   // a bot filled the hidden field: pretend it worked, save nothing
  const name=v("orName"), email=v("orEmail").toLowerCase(), phone=v("orPhone"), budget=parseInt(v("orBudget").replace(/[^\d]/g,""),10);
  const bad=[];
  if(!name) bad.push(["orName","Enter your name."]);
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) bad.push(["orEmail","Enter an email address like you@example.com."]);
  if(phone&&!/^[\d\s()+.-]{7,30}$/.test(phone)) bad.push(["orPhone","Enter a phone number with digits only, or leave it empty."]);
  if(!shop&&!(budget>=100&&budget<=20000)) bad.push(["orBudget","Enter a budget between $100 and $20,000."]);
  if(shop&&!v("orShop")) bad.push(["orShop","Enter your shop's name."]);
  if(bad.length){ $("orErr").textContent=bad[0][1]; $(bad[0][0]).focus(); return; }
  const row={offer,name,email,phone:phone||null,notes:v("orNotes")||null};
  if(shop){ row.shop=v("orShop"); row.city=v("orCity")||null; } else { row.budget=budget; row.use_case=v("orUse")||null; }
  if(!BRAIN.url||!BRAIN.key){ $("orErr").textContent="Requests are not connected yet. Use the Contact link at the bottom of the page instead."; return; }
  $("orGo").disabled=true;
  try{
    const r=await fetch(BRAIN.url+"/rest/v1/requests",{method:"POST",headers:{...dbHeaders(),"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify(row)});
    if(!r.ok) throw new Error("status "+r.status);
    orAlert(row);
    orThanks(offer,name);
  }catch(err){ $("orErr").textContent="The request did not go through. Check your connection and try again."; }
  $("orGo").disabled=false;
};
// Email the owner a copy of each new request (FormSubmit). Saving to the database already worked, so a failed
// alert never bothers the customer; the request is still on the admin page.
function orAlert(row){
  const key=String(window.TB_ALERT||"").trim(); if(!key) return;
  const shop=row.offer==="shop_pilot";
  const body={_replyto:row.email,_subject:"New TechByte request: "+(OFFER_NAME[row.offer]||row.offer)+" from "+row.name,_template:"table",_captcha:"false",
    Service:OFFER_NAME[row.offer]||row.offer,Name:row.name,Email:row.email,Phone:row.phone||"",
    ...(shop?{Shop:row.shop||"",City:row.city||""}:{Budget:row.budget?"$"+row.budget:"","For":row.use_case||""}),Notes:row.notes||"",
    "See all requests":location.origin+location.pathname+"#admin"};
  fetch("https://formsubmit.co/ajax/"+key.replace(/[^\w.@+-]/g,""),{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(body)}).catch(()=>{});
}
function orThanks(offer,name){
  const link=offer==="shop_pilot"?"":PAY[offer]||"";
  $("orForm").hidden=true; $("orForm").reset(); orShowFields();
  $("orDone").innerHTML=`<h3>Thanks${name?", "+esc(name.split(" ")[0]):""}. Your request is in.</h3>
    <p>${offer==="shop_pilot"?"Kwinton will email you within 1 business day with your setup guide and the start of your free 30-day pilot.":"Kwinton will email you within 1 business day to confirm your budget and what the PC is for."+(link?" You can pay now to get your plan sooner.":" The email includes a secure payment link.")}</p>
    ${link?`<p><a class="btn" href="${esc(link)}" target="_blank" rel="noopener">Pay $35 now</a></p>`:""}
    <p class="fine">Request: ${esc(OFFER_NAME[offer])}</p>`;
  $("orDone").hidden=false; $("orDone").focus();
  countEvent("request_sent");
}

// ================= Admin (owner only) =================
// Sign-in is the owner's email AND password. The emailed code is only for setting or resetting the password.
// The database checks this too: it only shows the private numbers to the owner's account when the session was
// signed in with the password (public.is_admin() in supabase/setup.sql), so a session from an emailed code alone,
// or hiding this page, is not what keeps them private.
function adminSession(){ const s=store.get("tb_admin",null); return s&&s.access_token?s:null; }
async function authCall(path,body,method,token){
  const h={apikey:BRAIN.key,"Content-Type":"application/json"}; if(token) h.Authorization="Bearer "+token;
  const r=await fetch(BRAIN.url+"/auth/v1/"+path,{method:method||"POST",headers:h,body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));
  if(!r.ok) throw new Error(j.msg||j.error_description||j.message||("Error "+r.status));
  return j;
}
// How this session was signed in, read from the token itself (the "amr" claim): "password", "otp", "magiclink"...
function signedInWith(token){ try{ const b=token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"); return (JSON.parse(decodeURIComponent(escape(atob(b)))).amr||[]).map(m=>m.method); }catch(_){ return []; } }
const usedPassword=s=>signedInWith(s.access_token).includes("password");
// The emailed link brings the owner back with the session in the address (#access_token=...). That session can only set a password.
let authNote="";
function consumeAuthHash(){
  const h=location.hash.slice(1); if(!/(^|&)(access_token|error)=/.test(h)) return;
  const q=new URLSearchParams(h);
  history.replaceState(null,"",location.pathname+location.search+"#admin");
  if(q.get("access_token")){
    keepSession({access_token:q.get("access_token"),refresh_token:q.get("refresh_token"),expires_in:+q.get("expires_in")||3600});
    fetch(BRAIN.url+"/auth/v1/user",{headers:{apikey:BRAIN.key,Authorization:"Bearer "+q.get("access_token")}}).then(r=>r.json()).then(u=>{
      const s=adminSession(); if(s&&u&&u.email){ s.email=u.email; store.set("tb_admin",s); if(location.hash==="#admin") renderAdmin(); } }).catch(()=>{});
  } else authNote=/expired/i.test(q.get("error_description")||"")?"That email link has expired. Ask for a new one.":"That email link did not work. Ask for a new one.";
}
function keepSession(j){ store.set("tb_admin",{access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Date.now()+((j.expires_in||3600)-60)*1000,email:(j.user&&j.user.email)||""}); }
async function adminToken(){
  let s=adminSession(); if(!s) return null;
  if(Date.now()>s.expires_at){
    try{ const em=s.email; keepSession(await authCall("token?grant_type=refresh_token",{refresh_token:s.refresh_token})); s=adminSession(); if(!s.email&&em){ s.email=em; store.set("tb_admin",s); } }
    catch(_){ store.del("tb_admin"); return null; }
  }
  return s.access_token;
}
async function adminGet(view){
  const t=await adminToken(); if(!t) throw new Error("signed out");
  const r=await fetch(BRAIN.url+"/rest/v1/"+view,{headers:{apikey:BRAIN.key,Authorization:"Bearer "+t}});
  if(r.status===401){ store.del("tb_admin"); throw new Error("signed out"); }
  if(!r.ok) throw new Error(r.status);
  return r.json();
}
const EMAIL_RX=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
function authError(m){ return /invalid login|invalid credentials|invalid_grant/i.test(m)?"Wrong email or password.":/rate|seconds|too many/i.test(m)?"Too many tries. Wait a minute and try again.":/expired|invalid/i.test(m)?"That code did not work or has expired. Check it, or ask for a new one.":/weak|short|characters/i.test(m)?"Pick a longer password (at least 12 characters).":"Something went wrong: "+m; }
function adminSignIn(msg){
  $("adWho").textContent=""; $("adOut").hidden=true;
  $("adBody").innerHTML=`<form class="ad-form" id="adForm" novalidate>
      <h3>Sign in</h3><p class="spec">The site stats and service requests are private. Sign in with the owner's email and password.</p>
      ${msg?`<div class="alert note" role="alert">${esc(msg)}</div>`:""}
      <label for="adEmail">Email</label><input id="adEmail" type="email" autocomplete="username" required>
      <label for="adPass">Password</label><input id="adPass" type="password" autocomplete="current-password" required>
      <p class="spec err" id="adErr" role="alert"></p>
      <div class="row"><button class="btn" id="adGo" type="submit">Sign in</button><button class="btn ghost" id="adReset" type="button">First time, or forgot the password?</button></div></form>`;
  $("adReset").onclick=()=>adminReset($("adEmail").value.trim());
  $("adForm").onsubmit=async e=>{
    e.preventDefault(); const email=$("adEmail").value.trim().toLowerCase(), password=$("adPass").value; $("adErr").textContent="";
    if(!EMAIL_RX.test(email)){ $("adErr").textContent="Enter a valid email address."; return; }
    if(!password){ $("adErr").textContent="Enter the password."; return; }
    $("adGo").disabled=true;
    try{ keepSession(await authCall("token?grant_type=password",{email,password})); $("adPass").value=""; renderAdmin(); return; }
    catch(err){ $("adErr").textContent=authError(err.message); }
    $("adGo").disabled=false;
  };
}
// Set or reset the password: prove you own the email with an emailed code (or its link), then choose a password.
function adminReset(prefill,msg){
  $("adWho").textContent=""; $("adOut").hidden=true;
  $("adBody").innerHTML=`<form class="ad-form" id="adForm" novalidate>
      <h3>Set or reset the password</h3><p class="spec">Enter the owner's email. We will email a code and a link. Type the code here, or click the link on this device, then choose a password.</p>
      ${msg?`<div class="alert note" role="alert">${esc(msg)}</div>`:""}
      <label for="adEmail">Email</label><input id="adEmail" type="email" autocomplete="email" required value="${esc(prefill||"")}">
      <div id="adCodeRow" hidden><label for="adCode">Code from the email</label><input id="adCode" inputmode="numeric" autocomplete="one-time-code" maxlength="10"></div>
      <p class="spec err" id="adErr" role="alert"></p>
      <div class="row"><button class="btn" id="adGo" type="submit">Email me a code</button><button class="btn ghost" id="adBack" type="button">Back to sign in</button></div></form>`;
  $("adBack").onclick=()=>adminSignIn();
  let sent=false;
  $("adForm").onsubmit=async e=>{
    e.preventDefault(); const email=$("adEmail").value.trim().toLowerCase(); $("adErr").textContent="";
    if(!EMAIL_RX.test(email)){ $("adErr").textContent="Enter a valid email address."; return; }
    $("adGo").disabled=true;
    try{
      if(!sent){ await authCall("otp?redirect_to="+encodeURIComponent(location.origin+location.pathname),{email,create_user:false}); sent=true; $("adCodeRow").hidden=false; $("adGo").textContent="Continue"; $("adEmail").readOnly=true; $("adCode").focus();
        $("adErr").textContent="Check your email for the code. Check spam if it does not arrive in a minute."; }
      else{ const code=$("adCode").value.replace(/\D/g,""); if(code.length<6){ $("adErr").textContent="Enter the code from the email."; $("adGo").disabled=false; return; }
        const j=await authCall("verify",{type:"email",email,token:code}); keepSession(j); const s=adminSession(); s.email=email; store.set("tb_admin",s); adminSetPassword(); return; }
    }catch(err){ $("adErr").textContent=/signups not allowed|not found/i.test(err.message)?"That email is not the owner's account.":authError(err.message); }
    $("adGo").disabled=false;
  };
}
function adminSetPassword(){
  const s=adminSession(); if(!s){ adminSignIn(); return; }
  $("adWho").textContent=s.email?"Email confirmed: "+s.email:""; $("adOut").hidden=false;
  $("adBody").innerHTML=`<form class="ad-form" id="adForm" novalidate>
      <h3>Choose a password</h3><p class="spec">Your email is confirmed. Choose a password for the admin page: at least 12 characters. A short sentence you will remember works well. From now on you sign in with your email and this password.</p>
      <input type="email" autocomplete="username" value="${esc(s.email||"")}" hidden>
      <label for="adNew">New password</label><input id="adNew" type="password" autocomplete="new-password" minlength="12" required>
      <label for="adNew2">Type it again</label><input id="adNew2" type="password" autocomplete="new-password" minlength="12" required>
      <p class="spec err" id="adErr" role="alert"></p>
      <div class="row"><button class="btn" id="adGo" type="submit">Save password and sign in</button></div></form>`;
  $("adForm").onsubmit=async e=>{
    e.preventDefault(); const a=$("adNew").value, b=$("adNew2").value; $("adErr").textContent="";
    if(a.length<12){ $("adErr").textContent="Use at least 12 characters."; return; }
    if(a!==b){ $("adErr").textContent="The two passwords do not match."; return; }
    $("adGo").disabled=true;
    try{
      const t=await adminToken(); if(!t) throw new Error("Your email code expired. Start again.");
      const u=await authCall("user",{password:a},"PUT",t);
      const email=(u&&u.email)||s.email;
      keepSession(await authCall("token?grant_type=password",{email,password:a})); renderAdmin(); return;
    }catch(err){ $("adErr").textContent=authError(err.message); }
    $("adGo").disabled=false;
  };
}
async function renderAdmin(){
  const box=$("adBody");
  if(!BRAIN.url||!BRAIN.key){ box.innerHTML=`<div class="empty"><h3>The database is not connected</h3><p>Stats start when brain-config.js is filled in.</p></div>`; return; }
  if(!adminSession()){ adminSignIn(authNote); authNote=""; return; }
  if(!usedPassword(adminSession())){ adminSetPassword(); return; }
  box.innerHTML=`<p class="spec">Loading...</p>`;
  let rows, ev;
  let reqs=[];
  try{ [rows,ev,reqs]=await Promise.all([adminGet("visits_daily?select=day,page,views"),adminGet("events_daily?select=day,kind,n"),
    adminGet("requests?select=created_at,offer,name,email,phone,budget,use_case,shop,city,notes&order=created_at.desc&limit=100").catch(()=>[])]); }
  catch(err){ if(!adminSession()){ adminSignIn("You were signed out. Sign in again."); return; }
    box.innerHTML=`<div class="alert note">The stats could not be loaded (${esc(err.message)}). If you are not the owner, you cannot see them.</div>`; return; }
  const s=adminSession(); $("adWho").textContent=s.email?"Signed in as "+s.email:""; $("adOut").hidden=false;
  const today=new Date(Date.now()-6*36e5).toISOString().slice(0,10), cutoff=new Date(Date.now()-7*864e5).toISOString().slice(0,10);
  const byDay={}, byPage={}; let total=0, week=0;
  rows.forEach(x=>{ byDay[x.day]=(byDay[x.day]||0)+x.views; byPage[x.page]=(byPage[x.page]||0)+x.views; total+=x.views; if(x.day>cutoff) week+=x.views; });
  const evTot={}, evWeek={}, evToday={}, evDay={};
  ev.forEach(x=>{ evTot[x.kind]=(evTot[x.kind]||0)+x.n; if(x.day>cutoff) evWeek[x.kind]=(evWeek[x.kind]||0)+x.n; if(x.day===today) evToday[x.kind]=(evToday[x.kind]||0)+x.n;
    if(x.kind==="build_planned") evDay[x.day]=(evDay[x.day]||0)+x.n; });
  const days=[...new Set([...Object.keys(byDay),...Object.keys(evDay)])].sort().reverse().slice(0,30);
  const n=v=>(v||0).toLocaleString();
  box.innerHTML=`<div class="stat-row">
      <div><b class="num">${n(evTot.build_planned)}</b><span>builds planned by Tekvix (${n(evWeek.build_planned)} this week, ${n(evToday.build_planned)} today)</span></div>
      <div><b class="num">${n((evTot.quote_saved||0)+(evTot.quote_printed||0))}</b><span>quotes saved or printed (${n((evWeek.quote_saved||0)+(evWeek.quote_printed||0))} this week)</span></div>
      <div><b class="num">${n(total)}</b><span>page views, last 120 days (${n(week)} this week, ${n(byDay[today])} today)</span></div>
      <div><b class="num">${n(reqs.length)}</b><span>service requests (${n(reqs.filter(r=>r.created_at>cutoff).length)} this week)</span></div>
      <div><b class="num">${n(brain.baked+brain.live)}</b><span>shared wordings Tekvix learned</span></div></div>
    <h4 class="lbl">Service requests</h4>
    <div class="scroll-x"><table class="q-table req-table"><thead><tr><th>When</th><th>Service</th><th>Who</th><th>Details</th></tr></thead><tbody>${reqs.map(r=>`<tr>
      <td>${new Date(r.created_at).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}</td>
      <td>${esc(OFFER_NAME[r.offer]||r.offer)}</td>
      <td><b>${esc(r.name)}</b><br><a href="mailto:${esc(r.email)}?subject=${encodeURIComponent("Your TechByte "+(r.offer==="shop_pilot"?"Shop pilot":"build plan"))}">${esc(r.email)}</a>${r.phone?`<br>${esc(r.phone)}`:""}</td>
      <td class="req-detail">${r.offer==="shop_pilot"?esc([r.shop,r.city].filter(Boolean).join(", ")):esc([r.budget?"$"+Number(r.budget).toLocaleString():"",r.use_case].filter(Boolean).join(" · "))}${r.notes?`<br>${esc(r.notes)}`:""}</td></tr>`).join("")||`<tr><td colspan="4">No requests yet. They appear here when someone uses the Services page.</td></tr>`}</tbody></table></div>
    <div class="cols stats-cols"><div><h4 class="lbl">By page</h4><table class="q-table"><tbody>${Object.entries(byPage).sort((a,b)=>b[1]-a[1]).map(([p,v])=>`<tr><td>${esc(PAGE_NAME[p]||p)}</td><td class="amt">${n(v)}</td></tr>`).join("")||`<tr><td>No visits yet</td></tr>`}</tbody></table>
      <h4 class="lbl">What people did</h4><table class="q-table"><tbody>${Object.keys(EVENT_NAME).map(k=>`<tr><td>${EVENT_NAME[k]}</td><td class="amt">${n(evTot[k])}</td></tr>`).join("")}</tbody></table></div>
      <div><h4 class="lbl">By day</h4><table class="q-table"><thead><tr><th>Day</th><th class="amt">Views</th><th class="amt">Builds</th></tr></thead><tbody>${days.map(d=>`<tr><td>${new Date(d+"T12:00:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})}</td><td class="amt">${n(byDay[d])}</td><td class="amt">${n(evDay[d])}</td></tr>`).join("")||`<tr><td colspan="3">No visits yet</td></tr>`}</tbody></table></div></div>
    <p class="fine">Only the owner's signed-in email can read these numbers; the database refuses everyone else. Your own visits are not counted while you are signed in. No cookies, names, or IP addresses are stored by TechByte.</p>`;
}
$("adOut").onclick=()=>{ const s=adminSession(); store.del("tb_admin"); if(s) fetch(BRAIN.url+"/auth/v1/logout",{method:"POST",headers:{apikey:BRAIN.key,Authorization:"Bearer "+s.access_token}}).catch(()=>{}); renderAdmin(); };
let lastView=null;
function route(){
  consumeAuthHash();
  if(location.hash==="#stats") history.replaceState(null,"","#admin");  // the old public stats link now opens the private admin page
  const h=location.hash.slice(1); const v=VIEWS.includes(h)?h:"home";
  VIEWS.forEach(x=>{$("view-"+x).hidden=x!==v; const n=$("nav-"+x); if(n) n.setAttribute("aria-current",x===v?"page":"false");});
  if(lastView!==v){ const el=$("view-"+v); el.classList.remove("enter"); void el.offsetWidth; el.classList.add("enter"); lastView=v; }
  if(v==="tekvix") startTekvix().catch(()=>{});
  if(v==="check") renderCheck();
  if(v==="summary"){ fillForm($("qBiz"),biz); renderSummary(); renderSaved(); }
  if(v==="admin") renderAdmin();
  if(v==="services") orPrefill();
  countView(v);
  if(v==="picker") renderPickerChecks();
  if(v==="stores") renderStores();
  if(window.BuildRush) window.BuildRush.onRoute(v==="game");
  const nav=$("nav-"+v); if(nav&&nav.scrollIntoView&&window.innerWidth<700) nav.scrollIntoView({block:"nearest",inline:"center"});
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",()=>{ $("policy").hidden=true; if(openShared()) {} route(); });
window.TBApp={route};
renderCatalog(); renderBuild(); renderPicker(); greet(); $("mindView").innerHTML=mindEmpty(); openShared(); route();
// Phones: the Menu button opens and closes the page list
$("menuBtn").onclick=()=>{ const open=!document.querySelector(".top").classList.contains("open"); document.querySelector(".top").classList.toggle("open",open); $("menuBtn").setAttribute("aria-expanded",String(open)); };
window.addEventListener("hashchange",()=>{ document.querySelector(".top").classList.remove("open"); $("menuBtn").setAttribute("aria-expanded","false"); });
})();
