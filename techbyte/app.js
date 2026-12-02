(function(){
"use strict";
const $=id=>document.getElementById(id);
const DEFAULT_KB=window.TB_KNOWLEDGE, DEFAULT_INSTR=window.TB_INSTRUCTIONS;
let KB=DEFAULT_KB, INSTR=DEFAULT_INSTR;
const state={profile:null,budget:null,build:null,custom:false,history:[],issue:null,tickets:[],ticket:null,run:null,runs:0,current:null};
let sample=null, busy=false;
const PAUSE=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:230;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const DASH=new RegExp(String.fromCharCode(8212),"g");
const PROFILES=[["office","Office worker on a budget"],["gamer","Gamer"],["business","Small business"]];

function opts(){return {storm:$("optStorm").checked,win:$("optWin").checked,desk:$("optDesk").checked};}
function taxPct(){const v=parseFloat($("tax").value);return isFinite(v)&&v>=0?v:0;}
function allItems(){const b=state.build;return b?b.items.concat(addonItems(b.profile,opts(),b.items)):[];}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function short(s,n){s=String(s);n=n||60;return s.length>n?s.slice(0,n-1)+"...":s;}
function plainMoney(n){return money(n).replace(".00","");}
function coreOnly(items){return items.filter(it=>P[it.id]&&P[it.id].cat!=="addon");}
function checkLi(c){return `<li class="${c.ok?"":"no"}">${esc(c.text)}</li>`;}

// ================= Build sheet =================
function render(){
  const b=state.build;
  $("bEmpty").hidden=!!b; $("bSheet").hidden=!b; $("copy").hidden=!b||$("buildView").hidden;
  if(!b) return;
  const items=allItems(); const t=totals(items,taxPct());
  $("bTitle").textContent=b.title;
  $("bBlurb").textContent=b.blurb||"";
  const fit=$("bFit");
  if(state.budget){
    const d=round2(state.budget-t.total);
    fit.className="pill "+(d>=0?"good":"bad");
    fit.textContent=d>=0?`${money(d)} under your ${plainMoney(state.budget)} budget`:`${money(-d)} over your ${plainMoney(state.budget)} budget`;
  }else{fit.className="pill note";fit.textContent="No budget set";}
  $("bRows").innerHTML=items.map(it=>{const p=P[it.id];return `<li><span class="cat">${esc(CATS[p.cat])}</span><span><span class="pname">${esc(p.name)}</span><br><span class="spec">${esc(p.spec)}</span></span><span class="price">${money(p.price)}</span><span class="why"><b>Why:</b> ${esc(it.why||reasonFor(it.id,b.profile))}</span></li>`;}).join("");
  $("bTotals").innerHTML=`<span>Parts subtotal</span><span>${money(t.sub)}</span><span>Sales tax (${taxPct()}%)</span><span>${money(t.tax)}</span><span class="grand">Total</span><span class="grand">${money(t.total)}</span>`;
  $("bChecks").innerHTML=checkBuild(b.items).map(checkLi).join("");
  $("stormName").textContent=b.profile==="business"?"Battery backup, UPS ($90)":"Surge protector ($25)";
  $("winName").textContent=b.profile==="business"?"Windows 11 Pro license ($199)":"Windows 11 Home license ($139)";
  setCurrent("Advisor",b.profile,b.title,b.blurb,items,state.budget);
}
function renderCatalog(){
  const groups={}; Object.values(P).forEach(p=>{(groups[p.cat]=groups[p.cat]||[]).push(p);});
  const n=Object.values(P).filter(p=>p.cat!=="addon"&&!p.builtin).length;
  $("catView").innerHTML=`<p class="foot" style="margin-top:0">Every recommendation comes from this list of ${n} parts. Prices are sample estimates from November 2026.</p>`+
    Object.keys(CATS).filter(c=>groups[c]).map(c=>`<div class="catgroup"><h4>${esc(CATS[c])}</h4><table>${groups[c].map(p=>`<tr><td><b>${esc(p.name)}</b><br><span class="spec">${esc(p.spec)}</span></td><td>${money(p.price)}</td></tr>`).join("")}</table></div>`).join("");
}
function showTab(build){
  $("buildView").hidden=!build; $("catView").hidden=build;
  $("tabBuild").setAttribute("aria-selected",build); $("tabCat").setAttribute("aria-selected",!build);
  $("copy").hidden=!build||!state.build;
}

// The build shown on the Check and Summary screens: the last one made in the Advisor or the Parts Picker
function setCurrent(from,profile,title,blurb,items,budget){
  state.current={from,profile:profile||"office",title,blurb,items:items.map(it=>({id:it.id,why:it.why||reasonFor(it.id,profile||"office")})),budget:budget||null};
}

// ================= Chat =================
function addMsg(who,text){
  const d=document.createElement("div"); d.className="msg "+who; d.textContent=text;
  $("log").appendChild(d); $("log").scrollTop=$("log").scrollHeight; return d;
}
function say(text){addMsg("bot",text);state.history.push({role:"Advisor",text});}
function setChips(list){
  $("chips").innerHTML="";
  list.forEach(([label,send])=>{const b=document.createElement("button");b.type="button";b.className="chip";b.textContent=label;b.onclick=()=>handle(send||label,true);$("chips").appendChild(b);});
}
const START_CHIPS=[["Office PC on a budget","I need an office PC on a budget"],["Gaming PC","I want a gaming PC"],["Small business setup","I need computers for my small business"],["My PC has a problem","My PC has a problem"],["Help with my files","I need help with my files"]];
const BUDGET_CHIPS={office:[["About $650","$650"],["About $1,000","$1,000"],["About $1,300","$1,300"]],gamer:[["About $1,000","$1,000"],["About $1,600","$1,600"],["About $2,500","$2,500"]],business:[["About $1,100 per PC","$1,100"],["About $1,400 per PC","$1,400"],["About $2,000 per PC","$2,000"]]};
const AFTER_CHIPS=[["Show the build summary","show the build summary"],["Make it cheaper","make it cheaper"],["Step it up","step it up"],["Can I use DDR4 with this?","can I use DDR4 with this build?"],["Where do I buy?","where do I buy?"]];
const ISSUE_CHIPS=[["That fixed it","that fixed it"],["Still not working","still not working"],["Start a new request","start over"]];
const HW_CHIPS=[["It will not turn on","My PC will not turn on"],["The screen is blank","The screen is blank"],["It is very slow","My computer is very slow"],["It shuts off by itself","My PC shuts off by itself"]];
const FILE_CHIPS=[["I deleted a file","I deleted a file by mistake"],["I cannot find a file","I cannot find a file"],["Back up my files","How do I back up my files?"],["Protect business files","How do we make sure we cannot lose our files?"]];

function setDefaults(profile){ $("optStorm").checked=true; $("optWin").checked=profile==="business"; }
function partLines(items,withWhy){return items.map((it,i)=>{const p=P[it.id];return `${i+1}. ${CATS[p.cat]}: ${p.name}, ${money(p.price)}`+(withWhy?`\n   Why: ${it.why||reasonFor(it.id,state.profile||"office")}`:"");}).join("\n");}
function summaryText(){
  const items=allItems(); const t=totals(items,taxPct());
  return `Build summary: ${state.build.title}\n\n${partLines(items,true)}\n\nParts ${money(t.sub)} + tax ${money(t.tax)} = ${money(t.total)}`;
}
function present(forceTier){
  state.custom=false;
  state.build=makeBuild(state.profile,state.budget,opts(),taxPct(),forceTier);
  render(); showTab(true);
  const b=state.build; const items=allItems(); const t=totals(items,taxPct());
  let msg=`Here is my pick for a ${LABEL[b.profile]}: the ${b.title}, ${money(t.total)} with tax. ${b.blurb}\n\n${partLines(items,false)}`;
  if(state.budget){
    if(t.total>state.budget) msg+=`\n\nThis is ${money(round2(t.total-state.budget))} over your budget. It is the lowest cost build in our parts list that has everything this kind of customer needs. You can turn off options on the build sheet to bring it down.`;
    else msg+=`\n\nThat leaves ${money(round2(state.budget-t.total))} of your budget unspent.`;
  }
  msg+="\n\nEvery part passed the compatibility checks. The build sheet shows the reason for each part. Tap Show the build summary for the full list with reasons.";
  say(msg); setChips(AFTER_CHIPS);
  return `Build ready: ${b.title}, ${money(t.total)} with tax.`;
}
function articleText(a){
  let t=`This sounds like: ${a.title}.\n\nTry these steps in order:\n`+a.steps.map((s,i)=>`${i+1}. ${s}`).join("\n");
  if(a.replace&&P[a.replace.part]){const p=P[a.replace.part]; t+=`\n\nIf the steps do not fix it: ${a.replace.note} From our parts list: ${p.name}, ${money(p.price)}.`;}
  if(a.open) t+="\n\nSafety first: shut down and unplug the PC before you open the case.";
  return t;
}

// Step 2 of the workflow: decide what kind of request this is
function classify(text){
  const low=text.toLowerCase().replace(/['’]/g,"");
  if(state.issue){
    if(/\b(still|did not work|didnt work|not working|no luck|not fixed)\b/.test(low)) return {type:"command",cmd:"stuck",label:"Follow-up: the fix did not work"};
    if(/\b(that fixed it|fixed|works now|working now|it worked|solved)\b/.test(low)) return {type:"command",cmd:"fixed",label:"Follow-up: the fix worked"};
  }
  if(state.build&&/\b(summary|sum it up|full list|parts list for my build)\b/.test(low)) return {type:"command",cmd:"summary",label:"Wants the build summary"};
  const hits=matchArticles(KB,text); const strong=hits.length&&hits[0].score>=4;
  const p=parseProfile(text), b=parseBudget(text);
  const buildWords=/\b(build|buy|shopping|recommend|budget|new (pc|computer)|gaming pc|office pc|(pc|computer|computers) for|setup)\b/.test(low);
  const parts=partsInText(text); const hasBuild=!!state.build;
  const askWords=/\b(with|use|add|swap|put|instead|work|works|compatible|fit|fits|pair|together|switch|change|upgrade to|go with)\b/.test(low);
  if(parts.length&&askWords&&!b&&!(buildWords&&!hasBuild)&&!(strong&&!hasBuild)&&(parts.length>=2||hasBuild)) return {type:"command",cmd:"parts",parts,label:"Asked if parts work together"};
  if(state.build&&!strong){
    if(/\b(cheaper|less|lower|save|too (much|expensive))\b/.test(low)) return {type:"command",cmd:"cheaper",label:"Follow-up: wants a lower price"};
    if(/\b(step it up|upgrade|better|faster|more power|stronger)\b/.test(low)) return {type:"command",cmd:"up",label:"Follow-up: wants more performance"};
    if(/\bwhy\b/.test(low)) return {type:"command",cmd:"why",label:"Follow-up: wants the reasons"};
  }
  if(/\b(where|buy|store|pickup|micro ?center)\b/.test(low)&&/\b(where|store|pickup|micro ?center)\b/.test(low)&&!hits.length) return {type:"command",cmd:"where",label:"Question: where to buy"};
  const troubleWords=/\b(problem|broken|fix|issue|not working|trouble|wont|doesnt|cant|cannot|help with|repair)\b/.test(low);
  if(hits.length&&(strong||!buildWords)&&!b) return {type:hits[0].article.type,hits,label:hits[0].article.type==="files"?"File help":"Hardware problem"};
  if(!buildWords&&!b&&/\bfiles?\b/.test(low)) return {type:"ask",ask:"files",label:"File help, needs details"};
  if(!buildWords&&!b&&troubleWords) return {type:"ask",ask:"hardware",label:"Problem report, needs details"};
  if(buildWords||p||b) return {type:"build",profile:p,budget:b,label:"New PC build"};
  return {type:"ask",ask:"start",label:"Not sure yet, needs details"};
}

// Customer asked about specific parts: say yes, or say no and offer a part that works
function answerParts(req){
  const prof=state.profile||"office";
  const base=state.build?coreOnly(state.build.items):[];
  const reqCats=req.map(id=>P[id].cat);
  const combined=base.filter(it=>!reqCats.includes(P[it.id].cat)).concat(req.map(id=>({id,why:reasonFor(id,prof)})));
  const res=checkBuild(combined,true);
  const fails=res.filter(c=>!c.ok&&c.cats.some(cat=>reqCats.includes(cat)));
  const names=req.map(id=>P[id].name);
  if(fails.length){
    const lines=["No, that will not work."]; const seen=new Set(); const offers=[];
    fails.forEach(f=>{
      lines.push(f.text);
      let order;
      if(f.key==="watts"||f.key==="connector") order=["psu"];
      else if(f.key==="cooler") order=["cooler"];
      else order=f.cats.slice().sort((a,b)=>(reqCats.includes(a)?1:0)-(reqCats.includes(b)?1:0)).reverse();
      order.forEach(cat=>{
        if(seen.has(cat)||offers.length>=2) return;
        const alt=cat==="cooler"?"cool_pa120":suggestFix(combined,f,cat); if(!alt) return; seen.add(cat);
        const orig=combined.find(it=>P[it.id].cat===cat);
        const others=f.cats.filter(c=>c!==cat).map(c=>combined.find(it=>P[it.id].cat===c)).filter(Boolean).map(it=>P[it.id].name);
        offers.push(orig?`Instead of the ${P[orig.id].name}, use the ${P[alt].name} (${money(P[alt].price)}). It works with the ${others.join(" and ")||"rest of the build"}.`:`Add the ${P[alt].name} (${money(P[alt].price)}).`);
      });
    });
    if(offers.length) lines.push(offers.length>1?"Here is what does work:\n- "+offers.join("\n- "):offers[0]);
    say(lines.join("\n\n")); setChips(state.build?AFTER_CHIPS:START_CHIPS.slice(0,3));
    return {note:`Said no to an incompatible part request (${names.join(", ")}) and offered a part that works.`};
  }
  const okText=res.filter(c=>c.cats.some(cat=>reqCats.includes(cat))).map(c=>c.text).join(" ");
  if(base.length){
    setCustomBuild(state.build.profile,state.build.title.replace(/ \(with your changes\)$/,"")+" (with your changes)",state.build.blurb,combined);
    const t=totals(allItems(),taxPct());
    say(`Yes, the ${names.join(" and ")} work${names.length>1?"":"s"} with the rest of your build. ${okText}\n\nI swapped ${names.length>1?"them":"it"} onto the build sheet. The new total is ${money(t.total)} with tax.`);
    setChips(AFTER_CHIPS);
    return {note:`Confirmed ${names.join(", ")} fit and swapped into the build.`};
  }
  say(`Yes, the ${names.join(" and ")} work together. ${okText}\n\nWant a full build around them? Tell me what the computer is for and your budget.`);
  setChips(START_CHIPS.slice(0,3));
  return {note:"Confirmed the parts work together."};
}

// Step 4 when live AI is off: answer from the knowledge file and the parts list
function planLocal(text,s){
  if(s.type==="command"){
    if(s.cmd==="parts") return answerParts(s.parts);
    if(s.cmd==="summary"){ say(summaryText()+"\n\nThe Summary screen has the same list, ready to copy or share."); setChips([["Open the summary screen","open summary"]].concat(AFTER_CHIPS.slice(1))); return {note:"Sent the build summary."}; }
    if(s.cmd==="fixed"){ say("Glad that fixed it. I marked your ticket as solved. Is there anything else I can help with?"); setChips(START_CHIPS); return {note:"Customer confirmed the fix.",status:"Solved"}; }
    if(s.cmd==="stuck"){
      const is=state.issue;
      if(is.idx+1<is.hits.length){ is.idx++; const a=is.hits[is.idx].article; say("Thanks for trying that. Here is the next most likely cause.\n\n"+articleText(a)); setChips(ISSUE_CHIPS); return {note:`Sent next article: ${a.title}.`,status:"More steps sent"}; }
      say("Thanks for trying those steps. I have sent your ticket to a TechByte technician, who will look at it in person. If you smell burning, see smoke, or the device got wet, unplug it and stop using it.");
      setChips(START_CHIPS); return {note:"Out of articles. Escalated.",status:"Sent to a technician"};
    }
    if(s.cmd==="cheaper"){
      if(state.build.tierIndex===0||state.custom){say("This is already the lowest cost build I can offer that has every part this customer needs. You can turn off options on the build sheet to lower the total.");setChips(AFTER_CHIPS);return {note:"Already at the lowest tier."};}
      state.budget=null; return {note:present(state.build.tierIndex-1)};
    }
    if(s.cmd==="up"){
      if(state.custom||state.build.tierIndex>=TIERS[state.profile].length-1){say("This is the top build in our parts list for this use.");setChips(AFTER_CHIPS);return {note:"Already at the top tier."};}
      state.budget=null; return {note:present(state.build.tierIndex+1)};
    }
    if(s.cmd==="why"){ say("Here is the short version:\n\n"+state.build.items.map(it=>`${CATS[P[it.id].cat]}: ${P[it.id].name}. ${it.why}`).join("\n\n")); setChips(AFTER_CHIPS); return {note:"Explained each part."}; }
    say("Online stores like Newegg, Amazon, and B&H ship everything in our parts list to Oklahoma and the Midwest. For same day needs, Best Buy carries common parts. The closest Micro Center stores for in-person pickup are in the Kansas City area (Overland Park, KS) and Dallas, TX. Prices move weekly right now, so compare two stores before you order.");
    setChips(state.build?AFTER_CHIPS:START_CHIPS); return {note:"Shared where to buy."};
  }
  if(s.type==="hardware"||s.type==="files"){
    const a=state.issue.hits[0].article; say(articleText(a)); setChips(ISSUE_CHIPS);
    return {note:`Sent steps from "${a.title}".`,status:"Steps sent"};
  }
  if(s.type==="ask"){
    if(s.ask==="hardware"){say("Sorry to hear that. What is the computer doing? Pick the closest match or describe it in your own words.");setChips(HW_CHIPS);return {note:"Asked what the computer is doing."};}
    if(s.ask==="files"){say("I can help with files. What do you need to do?");setChips(FILE_CHIPS);return {note:"Asked what kind of file help."};}
    say("I can help three ways: pick parts for a new PC, fix a computer problem, or help with files. Which one do you need?"); setChips(START_CHIPS); return {note:"Asked what the customer needs."};
  }
  // build: ask what they do, then the budget, before recommending anything
  if(s.profile&&s.profile!==state.profile){state.profile=s.profile; setDefaults(s.profile);}
  if(s.budget) state.budget=s.budget;
  if(!state.profile){say("Happy to help you pick parts. First, what will you use this computer for? Office work, gaming, or running a small business?"); setChips(START_CHIPS.slice(0,3)); return {note:"Asked what the computer is for."};}
  if(!state.budget){
    const q={office:"Got it, an office PC for things like email, documents, and video calls. What is your budget for the PC? Memory prices are high this year, so I will be careful with every dollar.",gamer:"Got it, a gaming PC. What is your budget for the tower? Tell me a number, or pick one below.",business:"Got it, a small business PC. What is your budget per computer? I will include two hard drives in a RAID 1 mirror so you do not lose files, plus Windows 11 Pro and a battery backup."}[state.profile];
    say(q); setChips(BUDGET_CHIPS[state.profile]); return {note:"Asked for the budget."};
  }
  return {note:present(null)};
}

// Step 4 when live AI is on: Claude answers using the instructions and knowledge file
function catalogText(){return Object.entries(P).filter(([,p])=>p.cat!=="addon").map(([id,p])=>`${id} | ${CATS[p.cat]} | ${p.name} | ${p.spec} | $${p.price}`).join("\n");}
function knowledgeText(){return (KB.articles||[]).map(a=>`[${a.type}] ${a.title}: ${(a.steps||[]).join(" ")}${a.replace&&P[a.replace.part]?` Replacement part: ${a.replace.part}. ${a.replace.note}`:""}`).join("\n");}
function prompt(){
  const cur=state.build?`Current build on the sheet: ${state.build.title} (${state.build.items.map(i=>i.id).join(", ")}).`:"No build on the sheet yet. Ask what the computer is for and the budget before recommending anything.";
  return `${INSTR}

EXTRA RULES FOR THIS APP
- To show a full build, call the show_build tool with every part id and a one or two sentence plain reason for each. Every build needs a processor, motherboard, memory, storage, video (the part id igpu for built-in graphics, or a graphics card), a power supply, a case, and a display cable, plus a cooler if the processor has none in the box. Small business builds also need a RAID 1 drive pair (hdd_raid2 or hdd_raid4). The tool reports problems and the total with tax. Fix problems and stay within the budget.
- Extras (surge protector or battery backup, Windows license, monitor set) are toggles on the build sheet. Do not add them as parts. Current sales tax: ${taxPct()}%.
- Reply in plain text under 130 words. Use numbered steps for fixes.

KNOWLEDGE FILE
${knowledgeText()}

PARTS LIST (id | category | name | details | price)
${catalogText()}

${cur}

CONVERSATION SO FAR
${state.history.slice(-12).map(m=>`${m.role}: ${m.text}`).join("\n")}

Write the Advisor's next reply.`;
}
const showBuildTool={
  name:"show_build",
  description:"Put a full PC build on the customer's build sheet. Returns the total with tax and any compatibility problems.",
  inputSchema:{type:"object",properties:{
    title:{type:"string",description:"Short build name"},
    summary:{type:"string",description:"One sentence on who this build is for"},
    customer_type:{type:"string",enum:["office","gamer","business"]},
    budget:{type:"number",description:"Customer budget in dollars, if known"},
    items:{type:"array",items:{type:"object",properties:{id:{type:"string"},why:{type:"string"}},required:["id","why"]}}
  },required:["title","customer_type","items"]},
  execute(input){
    const bad=(input.items||[]).filter(i=>!P[i.id]||P[i.id].cat==="addon").map(i=>i.id);
    if(bad.length) throw new Error("Unknown or not allowed part ids: "+bad.join(", "));
    const prof=TIERS[input.customer_type]?input.customer_type:"office";
    if(prof!==state.profile){state.profile=prof; setDefaults(prof);}
    if(input.budget>0) state.budget=Math.round(input.budget);
    setCustomBuild(prof,String(input.title).slice(0,60),String(input.summary||"").slice(0,200),input.items.map(i=>({id:i.id,why:String(i.why).slice(0,400)})));
    const t=totals(allItems(),taxPct());
    return {total_with_tax:t.total,budget:state.budget,over_budget:state.budget?t.total>state.budget:false,problems:checkBuild(state.build.items).filter(c=>!c.ok).map(c=>c.text)};
  }
};
function setCustomBuild(profile,title,blurb,items){
  state.custom=true;
  state.build={profile,tierIndex:0,title,blurb,items};
  render(); showTab(true);
}
function clean(s){return String(s||"").replace(/\*\*/g,"").replace(DASH,",").trim();}
async function planAI(text,s){
  const bubble=addMsg("bot","Thinking...");
  const before=state.build;
  try{
    const res=await sample(prompt(),{cache:false,tools:[showBuildTool],onText:({text})=>{if(text){bubble.textContent=clean(text);$("log").scrollTop=$("log").scrollHeight;}}});
    const out=clean(res&&res.text)||"I put a build on the sheet for you. Each part has its reason listed.";
    bubble.textContent=out; state.history.push({role:"Advisor",text:out});
    const issue=s.type==="hardware"||s.type==="files";
    setChips(issue?ISSUE_CHIPS:(state.build?AFTER_CHIPS:START_CHIPS));
    return {note:"Live AI answer sent"+(state.build!==before?`, with build "${state.build.title}".`:"."),status:issue?"Steps sent":undefined};
  }catch(e){
    bubble.remove();
    if(e&&e.code==="not_granted"){sample=null;setStatus();}
    if(e&&e.code==="rate_limited") say("The live AI is busy right now, so I am answering from the knowledge file.");
    return planLocal(text,s);
  }
}

// ================= Workflow (trigger, then actions, each passing data to the next) =================
const ZAP=[
  {kind:"Trigger",app:"Chat",name:"New customer request",does:"Starts the workflow every time a customer sends a message."},
  {kind:"Action",app:"Sorter",name:"Sort the request",does:"Decides if this is a new PC build, a parts question, a hardware problem, or file help."},
  {kind:"Action",app:"Knowledge file",name:"Search the knowledge file and parts list",does:"Finds the matching help article or the right parts."},
  {kind:"Action",app:"Advisor",name:"Write the fix plan or build",does:"Answers the customer with steps to try or a full parts list with reasons."},
  {kind:"Action",app:"Tickets",name:"Create or update the ticket",does:"Logs the request so the team can track it."},
  {kind:"Action",app:"Message",name:"Draft the follow-up message",does:"Writes a message the team can send to the customer."}
];
function renderZap(){
  const run=state.run; const lab={wait:"Waiting",run:"Running",done:"Done",fail:"Failed"}; const cls={wait:"note",run:"warn",done:"good",fail:"bad"};
  $("zap").innerHTML=ZAP.map((z,i)=>{const st=run?run.steps[i]:{status:"wait",out:""};
    return `<li class="z ${st.status}"><span class="znum">${i+1}</span><div class="zbody"><div class="zhead"><span class="zkind">${z.kind} / ${esc(z.app)}</span><span class="pill ${cls[st.status]}">${lab[st.status]}</span></div><div class="zname">${esc(z.name)}</div><div class="zout">${esc(st.out||z.does)}</div></div></li>`;}).join("");
  $("zapRun").textContent=run?`Run ${run.n}: "${short(run.input,40)}"`:"No runs yet";
}
function renderTickets(){
  $("tickets").innerHTML=state.tickets.length?`<table class="tk"><thead><tr><th>Ticket</th><th>Type</th><th>Summary</th><th>Status</th></tr></thead><tbody>${state.tickets.map(t=>`<tr><td class="mono">${esc(t.id)}<br><span class="spec">${esc(t.time)}</span></td><td>${esc(t.kind)}</td><td>${esc(t.summary)}</td><td><span class="pill ${t.status==="Solved"||t.status==="Quote ready"?"good":t.status==="Sent to a technician"?"bad":"warn"}">${esc(t.status)}</span></td></tr>`).join("")}</tbody></table>`:`<p class="lead">No tickets yet. Send a message in the Advisor or run a test request.</p>`;
  $("follow").textContent=state.run&&state.run.follow?state.run.follow:"The follow-up message appears here after a ticket is created.";
}
function ticketStep(s,plan){
  const kinds={build:"New PC build",hardware:"Hardware problem",files:"File help"};
  let t=state.ticket;
  if(kinds[s.type]&&(s.type!=="build"||!t||t.kind!==kinds.build)){
    t={id:"TB-"+(1001+state.tickets.length),kind:kinds[s.type],summary:"",status:"Open",time:new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})};
    state.tickets.unshift(t); state.ticket=t;
  }
  if(!t) return "No ticket yet. Waiting for the customer to say what they need.";
  if(t.kind===kinds.build){
    if(state.build){t.summary=`${state.build.title}, ${money(totals(allItems(),taxPct()).total)} with tax`; t.status="Quote ready";}
    else{t.summary="Collecting what the PC is for and the budget"; t.status="Gathering details";}
  }else{
    if(plan&&plan.status) t.status=plan.status;
    if(state.issue) t.summary=state.issue.hits[state.issue.idx].article.title;
  }
  return `${t.id}, ${t.kind}. Status: ${t.status}.`;
}
function followStep(){
  const t=state.ticket; if(!t) return "";
  if(t.kind==="New PC build"){
    if(t.status!=="Quote ready") return `Hi, thanks for contacting TechByte. We are putting your PC quote together under ticket ${t.id}. Reply with what the PC is for and your budget and we will finish it.`;
    return `Hi, thanks for visiting TechByte. Your quote is ready under ticket ${t.id}: ${t.summary}. Every part was picked for your needs and checked to work together, and the reasons are in your build summary. Prices are sample estimates and can change, so check with us before you order. Reply to this message if you want any changes.`;
  }
  if(t.status==="Solved") return `Hi, this is TechByte. We are glad the fix for "${t.summary}" worked. Ticket ${t.id} is now closed. One tip: keep a backup of your important files so you are covered next time.`;
  if(t.status==="Sent to a technician") return `Hi, this is TechByte. The steps for "${t.summary}" did not solve the problem, so ticket ${t.id} is now with a technician. Please bring the device in, or reply with a good time for us to call.`;
  return `Hi, this is TechByte. We sent you steps for "${t.summary}" under ticket ${t.id}. Try them in order. If the problem is still there, reply with your ticket number and we will take the next step.`;
}
async function runWorkflow(text,fromChip){
  const run={n:++state.runs,input:text,steps:ZAP.map(()=>({status:"wait",out:""})),follow:""}; state.run=run; renderZap();
  const step=async(i,fn)=>{
    run.steps[i].status="run"; renderZap(); if(PAUSE) await wait(PAUSE);
    try{run.steps[i].out=await fn(); run.steps[i].status="done";}catch(e){run.steps[i].status="fail"; run.steps[i].out="This step failed: "+(e&&e.message||e);}
    renderZap();
  };
  let s={type:"ask",ask:"start",label:"Not sure yet"}, plan=null;
  await step(0,()=>`Received from the chat: "${short(text,80)}"`);
  await step(1,()=>{ s=classify(text); let o=`Sorted as: ${s.label}.`; if(s.profile) o+=` Customer type: ${LABEL[s.profile]}.`; if(s.budget) o+=` Budget: ${plainMoney(s.budget)}.`; return o; });
  await step(2,()=>{
    if(s.type==="hardware"||s.type==="files"){ state.issue={hits:s.hits,idx:0}; return `Found ${s.hits.length} matching article${s.hits.length>1?"s":""}. Best match: "${s.hits[0].article.title}" (${s.hits[0].article.source||"knowledge file"}).`; }
    if(s.type==="command"&&s.cmd==="parts") return `Found in the parts list: ${s.parts.map(id=>P[id].name).join(", ")}. Ran the compatibility checks.`;
    if(s.type==="build"||(s.type==="command"&&["cheaper","up","why","summary"].includes(s.cmd))) return `Opened the parts list: ${Object.keys(P).length} parts and ${Object.values(TIERS).reduce((n,t)=>n+t.length,0)} tested builds.`;
    if(s.type==="command"&&state.issue) return `Using the open issue: "${state.issue.hits[state.issue.idx].article.title}".`;
    return "Nothing to look up yet. More details are needed.";
  });
  await step(3,async()=>{ plan=(sample&&!fromChip&&s.type!=="command")?await planAI(text,s):planLocal(text,s); return plan.note; });
  await step(4,()=>ticketStep(s,plan));
  await step(5,()=>{ run.follow=followStep(); return run.follow?"Draft ready. See the follow-up message panel.":"No message needed yet."; });
  renderTickets();
}
async function handle(text,fromChip){
  text=String(text).trim(); if(!text||busy) return;
  if(/^(start over|reset|restart)$/i.test(text)){resetChat();return;}
  if(/^open summary$/i.test(text)){location.hash="summary";return;}
  addMsg("user",text); state.history.push({role:"Customer",text});
  $("chips").innerHTML=""; busy=true; $("send").disabled=true;
  try{ await runWorkflow(text,fromChip); }
  finally{busy=false;$("send").disabled=false;}
}
function setStatus(){
  $("status").classList.toggle("on",!!sample);
  $("statusText").textContent=sample?"Live AI on":"Guided mode";
}
function resetChat(){
  state.profile=null;state.budget=null;state.history=[];state.custom=false;state.issue=null;state.ticket=null;state.build=null;
  $("log").innerHTML=""; $("optStorm").checked=true; $("optWin").checked=false; $("optDesk").checked=false;
  render(); showTab(true);
  say("Hi, I am the TechByte Advisor. I can build you a full PC from our parts list and explain every part, check if parts work together, help fix a computer problem, or help with your files.\n\nTo pick parts, I will first ask what the computer is for and your budget. What can I help with?");
  setChips(START_CHIPS);
}

// ================= Parts picker (live warnings) =================
const PICK_ORDER=["cpu","cooler","board","ram","ssd","hdd","gpu","psu","case","cable"];
const pk={profile:null,sel:{}};
function pkItems(){return PICK_ORDER.filter(c=>pk.sel[c]).map(c=>({id:pk.sel[c],why:reasonFor(pk.sel[c],pk.profile||"office")}));}
function pkBudget(){const v=parseFloat($("pkBudget").value);return isFinite(v)&&v>0?v:null;}
function renderPicker(){
  $("pkWho").innerHTML=PROFILES.map(([k,l])=>`<button type="button" class="chip ${pk.profile===k?"on":""}" data-who="${k}">${esc(l)}</button>`).join("");
  $("pkRows").innerHTML=PICK_ORDER.map(c=>{
    const opt=OPTIONAL_SLOTS.includes(c);
    const list=Object.entries(P).filter(([,p])=>p.cat===c);
    return `<label class="pick"><span class="cat">${esc(CATS[c])}${opt?" (if needed)":""}</span><select data-cat="${c}"><option value="">${opt?"None":"Choose a part"}</option>${list.map(([id,p])=>`<option value="${id}" ${pk.sel[c]===id?"selected":""}>${esc(p.name)}, ${money(p.price)}</option>`).join("")}</select></label>`;
  }).join("");
  renderPickerChecks();
}
function renderPickerChecks(){
  const items=pkItems(); const res=checkBuild(items,true); const fails=res.filter(c=>!c.ok);
  const have=REQUIRED.filter(c=>pk.sel[c]).length;
  $("pkCount").textContent=`${have} of ${REQUIRED.length} required parts`;
  let alert="";
  if(fails.length) alert=`<div class="alert bad"><b>Warning: these parts do not work together.</b><ul>${fails.map(f=>`<li>${esc(f.text)}</li>`).join("")}</ul><a class="btn ghost" href="#check">See how to fix it</a></div>`;
  else if(have===REQUIRED.length) alert=`<div class="alert good"><b>All parts work together.</b> Every required part is chosen and every check passed.</div>`;
  else alert=`<div class="alert note">Pick parts on the left. A warning shows here as soon as two parts do not work together.</div>`;
  $("pkAlert").innerHTML=alert;
  $("pkChecks").innerHTML=res.map(checkLi).join("")||`<li class="none">No checks yet. Choose at least two parts.</li>`;
  const t=totals(items,taxPct()); const b=pkBudget();
  $("pkTotals").innerHTML=`<span>Parts subtotal</span><span>${money(t.sub)}</span><span>Sales tax (${taxPct()}%)</span><span>${money(t.tax)}</span><span class="grand">Total</span><span class="grand">${money(t.total)}</span>`+(b?`<span>${t.total<=b?"Under budget by":"Over budget by"}</span><span class="${t.total<=b?"okc":"badc"}">${money(Math.abs(round2(b-t.total)))}</span>`:"");
  if(items.length) setCurrent("Parts Picker",pk.profile,pk.profile?`Custom ${LABEL[pk.profile]} build`:"Custom build","Parts chosen in the Parts Picker.",items,b);
}
function pkLoad(profile){
  pk.profile=profile||pk.profile||"office";
  const b=pkBudget();
  const build=makeBuild(pk.profile,b,{storm:false,win:false,desk:false},taxPct(),b?null:0);
  pk.sel={}; build.items.forEach(it=>{pk.sel[P[it.id].cat]=it.id;});
  renderPicker();
}
function pkFrom(items,profile){pk.profile=profile||pk.profile; pk.sel={}; coreOnly(items).forEach(it=>{pk.sel[P[it.id].cat]=it.id;}); renderPicker();}

// ================= Compatibility check screen =================
function renderCheck(){
  const c=state.current;
  if(!c||!coreOnly(c.items).length){
    $("ckTitle").textContent="No build to check yet"; $("ckSub").textContent="Make a build in the Advisor or the Parts Picker, then come back here."; $("ckVerdict").className="pill note"; $("ckVerdict").textContent="Waiting";
    $("ckList").innerHTML=`<li class="ck"><div class="row"><a class="btn" href="#advisor">Ask the Advisor</a><a class="btn ghost" href="#picker">Open the Parts Picker</a></div></li>`; return;
  }
  const items=coreOnly(c.items); const res=checkBuild(items); const bad=res.filter(x=>!x.ok).length;
  $("ckTitle").textContent=c.title; $("ckSub").textContent=`From the ${c.from}. ${res.length} checks.`;
  $("ckVerdict").className="pill "+(bad?"bad":"good"); $("ckVerdict").textContent=bad?`${bad} problem${bad>1?"s":""} to fix`:"Everything works together";
  $("ckList").innerHTML=res.map(x=>{
    let fix="";
    if(!x.ok){
      const cats=x.key==="missing"?x.cats:(x.key==="watts"||x.key==="connector")?["psu"]:x.key==="cooler"?["cooler"]:x.cats;
      const btns=cats.map(cat=>{const alt=x.key==="missing"?(Object.keys(P).find(id=>P[id].cat===cat&&!checkBuild(items.concat([{id}]),true).some(r=>!r.ok&&r.cats.includes(cat)))):(cat==="cooler"&&!items.some(it=>P[it.id].cat==="cooler")?"cool_pa120":suggestFix(items,x,cat)); return alt?`<button type="button" class="btn ghost" data-fix="${alt}">Use the ${esc(P[alt].name)} (${money(P[alt].price)})</button>`:"";}).join("");
      if(btns) fix=`<div class="row fixrow"><span class="spec">Fix it:</span>${btns}</div>`;
    }
    return `<li class="ck ${x.ok?"":"no"}"><span class="badge">${x.ok?"OK":"FIX"}</span><div><b>${esc(x.label)}</b><p>${esc(x.text)}</p>${fix}</div></li>`;
  }).join("");
}

// ================= Build summary screen =================
function summaryPlain(){
  const c=state.current; const t=totals(c.items,taxPct()); const res=checkBuild(coreOnly(c.items)); const bad=res.filter(x=>!x.ok);
  return `TechByte build summary: ${c.title}\nFor: ${LABEL[c.profile]}\n\n`+c.items.map((it,i)=>`${i+1}. ${CATS[P[it.id].cat]}: ${P[it.id].name}, ${money(P[it.id].price)}\n   Why: ${it.why}`).join("\n")+`\n\nParts ${money(t.sub)} + tax ${money(t.tax)} = ${money(t.total)}\nCompatibility: ${bad.length?bad.length+" problem(s) to fix":"all parts work together"}\nSample prices from November 2026. Check live prices before buying.`;
}
function renderSummary(){
  const c=state.current;
  if(!c||!c.items.length){
    $("smBody").innerHTML=`<div class="empty"><h3>No build yet</h3><p>Ask the Advisor for a build, or pick parts yourself. The summary lists every part, its price, and the reason it was picked.</p><div class="row" style="justify-content:center"><a class="btn" href="#advisor">Ask the Advisor</a><a class="btn ghost" href="#picker">Open the Parts Picker</a></div></div>`;
    $("smCopy").disabled=true; $("smEdit").disabled=true; return;
  }
  $("smCopy").disabled=false; $("smEdit").disabled=false;
  const t=totals(c.items,taxPct()); const res=checkBuild(coreOnly(c.items)); const bad=res.filter(x=>!x.ok);
  const raid=c.items.map(it=>P[it.id]).find(p=>p.raid); const ssd=c.items.map(it=>P[it.id]).find(p=>p.cat==="ssd"); const cable=c.items.map(it=>P[it.id]).find(p=>p.cat==="cable");
  const notes=[];
  if(ssd) notes.push(`<div class="note-box"><b>Storage choice:</b> ${raid?`A solid state drive (SSD) holds Windows and programs so the PC is fast, and two hard disk drives (HDD) hold the business files because they store more for less money.`:`A solid state drive (SSD) instead of a hard disk drive (HDD), because an SSD has no moving parts and starts the PC and opens files in seconds.`}</div>`);
  if(raid) notes.push(`<div class="note-box"><b>File protection: ${esc(raid.raid)}.</b> Every file is saved to both hard drives at the same time. If one drive fails, the other still has every file. Keep a cloud copy too, because RAID 1 is not a backup.</div>`);
  if(cable) notes.push(`<div class="note-box"><b>Display cable: ${esc(cable.port)}.</b> ${esc(c.items.find(it=>P[it.id].cat==="cable").why)}</div>`);
  $("smBody").innerHTML=`<div class="ticket-top"><div><h3>${esc(c.title)}</h3><p>For: ${esc(LABEL[c.profile])}. From the ${esc(c.from)}.${c.blurb?" "+esc(c.blurb):""}</p></div><span class="pill ${bad.length?"bad":"good"}">${bad.length?`${bad.length} problem${bad.length>1?"s":""} to fix`:"All parts work together"}</span></div>
    <ul class="rows">${c.items.map(it=>{const p=P[it.id];return `<li><span class="cat">${esc(CATS[p.cat])}</span><span><span class="pname">${esc(p.name)}</span><br><span class="spec">${esc(p.spec)}</span></span><span class="price">${money(p.price)}</span><span class="why"><b>Why:</b> ${esc(it.why)}</span></li>`;}).join("")}</ul>
    <div class="totals"><span>Parts subtotal</span><span>${money(t.sub)}</span><span>Sales tax (${taxPct()}%)</span><span>${money(t.tax)}</span><span class="grand">Total</span><span class="grand">${money(t.total)}</span>${c.budget?`<span>Budget</span><span>${money(c.budget)}</span>`:""}</div>
    ${notes.join("")}
    <div class="checks"><h4>Compatibility checks</h4><ul>${res.map(checkLi).join("")}</ul></div>
    ${bad.length?`<div class="row" style="margin-top:12px"><a class="btn" href="#check">Fix the problems</a></div>`:""}
    <p class="foot">Prices are sample estimates from November 2026. Check a live listing before you buy.</p>`;
}

// ================= Build game =================
const LEVELS=[
  {who:"Office worker on a budget",name:"Dana",brief:"Dana works from home: email, spreadsheets, and video calls. Build a PC that starts up and scores at least 45 for everyday work, using $600 or less in parts.",budget:600,goal:["work",45],raid:false},
  {who:"Gamer",name:"Marcus",brief:"Marcus is a senior who saved up for his first gaming PC. Reach a 1080p gaming score of 70 or higher for $1,300 or less in parts. Watch the power supply cables.",budget:1300,goal:["g1080",70],raid:false},
  {who:"Small business that cannot lose its files",name:"Bright Smile Dental",brief:"The front desk PC holds every patient appointment. Score at least 60 for everyday work, protect the files with a RAID 1 mirror (two hard drives), and spend $1,000 or less in parts.",budget:1000,goal:["work",60],raid:true}
];
const SCORE_NAMES={work:"Everyday work",g1080:"1080p gaming",g1440:"1440p gaming"};
const TRIES=3;
const sim={slots:{},pick:"case",booted:false,timer:null,running:false};
const game={phase:"start",level:0,tries:TRIES,score:0,results:[],done:false};
function renderGame(){
  $("gStart").hidden=game.phase!=="start"; $("gPlay").hidden=game.phase!=="play"; $("gEnd").hidden=game.phase!=="end";
  if(game.phase==="play") renderSim();
  if(game.phase==="end") renderEnd();
}
function simTile(k){const id=sim.slots[k]; const p=id?P[id]:null; const opt=OPTIONAL_SLOTS.includes(k);
  return `<button type="button" class="tile ${p?"full":""} ${sim.pick===k?"sel":""} t-${k}" data-slot="${k}"><span class="cat">${esc(CATS[k])}${opt?" (if needed)":""}</span><span class="tname">${p?esc(p.name):"Empty slot"}</span><span class="tprice">${p?money(p.price):"Choose a part"}</span></button>`;}
function renderSim(){
  const L=LEVELS[game.level];
  $("gLevel").textContent=`Level ${game.level+1} of ${LEVELS.length}`;
  $("gWho").textContent=`Customer: ${L.name} (${L.who})`;
  $("brief").textContent=L.brief;
  $("gTries").textContent=`Tries left: ${game.tries}`;
  $("gScore").textContent=`Score: ${game.score}`;
  const cost=simCost(sim.slots);
  const pct=Math.min(100,Math.round(cost/L.budget*100)); $("meterBar").style.width=pct+"%"; $("meterBar").className=cost>L.budget?"over":"";
  $("meterText").textContent=`${money(cost)} of ${plainMoney(L.budget)} budget spent`+(cost>L.budget?`, ${money(cost-L.budget)} over`:"");
  $("tower").innerHTML=SLOTS.map(simTile).join("");
  const list=Object.entries(P).filter(([,p])=>p.cat===sim.pick);
  $("shelfTitle").textContent="Parts shelf: "+CATS[sim.pick];
  $("shelf").innerHTML=list.map(([id,p])=>`<button type="button" class="part ${sim.slots[sim.pick]===id?"on":""}" data-part="${id}" ${game.done?"disabled":""}><span><b>${esc(p.name)}</b><br><span class="spec">${esc(p.spec)}</span></span><span class="price">${money(p.price)}</span></button>`).join("")+(sim.slots[sim.pick]&&!game.done?`<button type="button" class="btn ghost" data-part="">Remove this part</button>`:"");
  $("toAdvisor").disabled=!sim.booted;
  $("powerOn").disabled=game.done||sim.running; $("simClear").disabled=game.done||sim.running;
}
function simInvalidate(){ sim.booted=false; clearTimeout(sim.timer); sim.running=false; $("post").textContent="Parts changed. Press Power on to test the build."; $("simResult").innerHTML=""; }
function powerOn(){
  if(game.done||sim.running) return;
  clearTimeout(sim.timer); sim.running=true; renderSim();
  const checks=simChecks(sim.slots); const post=$("post"); post.textContent="TechByte Build Bench\nStarting self test...\n"; $("simResult").innerHTML="";
  const firstFail=checks.findIndex(c=>!c.ok); const shown=firstFail===-1?checks:checks.slice(0,firstFail+1);
  let i=0;
  const next=()=>{
    if(i<shown.length){const c=shown[i++]; post.textContent+=`[${c.ok?" OK ":"FAIL"}] ${c.label}: ${c.text}\n`; post.scrollTop=post.scrollHeight; sim.timer=setTimeout(next,PAUSE?260:0); return;}
    const ok=firstFail===-1; sim.booted=ok; sim.running=false;
    post.textContent+=ok?"\nSelf test passed. Loading Windows... Welcome!":"\nThe PC did not start.";
    post.scrollTop=post.scrollHeight; simFinish(ok,checks);
  };
  next();
}
function simFinish(ok,checks){
  const L=LEVELS[game.level]; const cost=simCost(sim.slots); const sc=simScores(sim.slots);
  const hit=ok&&sc[L.goal[0]]>=L.goal[1]; const inBudget=cost<=L.budget; const raidOk=!L.raid||(sim.slots.hdd&&P[sim.slots.hdd].raid);
  const pass=ok&&hit&&inBudget&&raidOk;
  const list=[[ok,"The PC starts up"],[hit,`${SCORE_NAMES[L.goal[0]]} score: ${ok?sc[L.goal[0]]:0} (goal ${L.goal[1]})`],[inBudget,`Parts cost ${money(cost)} (budget ${plainMoney(L.budget)})`]].concat(L.raid?[[!!raidOk,"Files protected with a RAID 1 mirror"]]:[]);
  const goalList=`<ul class="goal">${list.map(([g,t])=>`<li class="${g?"":"no"}">${esc(t)}</li>`).join("")}</ul>`;
  const bars=ok?Object.keys(SCORE_NAMES).map(k=>`<div class="bar"><span>${SCORE_NAMES[k]}</span><div class="track"><div style="width:${sc[k]}%"></div></div><b>${sc[k]}</b></div>`).join(""):"";
  if(pass){
    const left=game.tries-1; const pts=200+50*left+Math.floor((L.budget-cost)/10);
    game.score+=pts; game.done=true; game.results.push({level:game.level,passed:true,pts,cost,triesUsed:TRIES-left});
    const last=game.level===LEVELS.length-1;
    $("simResult").innerHTML=`<div class="result good"><h4>Customer happy! +${pts} points</h4><p>${esc(L.name)} takes the PC home. 200 for the build, ${50*left} for ${left} unused ${left===1?"try":"tries"}, and ${Math.floor((L.budget-cost)/10)} for staying ${money(L.budget-cost)} under budget.</p>${goalList}${bars}<div class="row"><button class="btn" type="button" id="gNext">${last?"See the final score":"Next customer"}</button></div></div>`;
    $("gNext").onclick=()=>{ if(last){game.phase="end";renderGame();} else {game.level++;game.tries=TRIES;game.done=false;sim.slots={};sim.pick="case";sim.booted=false;$("post").textContent="Add parts, then press Power on.";$("simResult").innerHTML="";renderGame();} };
  }else{
    game.tries--;
    const why=!ok?checks.find(c=>!c.ok).text:!hit?(L.goal[0]==="work"?"The build starts, but it is too slow for this customer. A faster processor or more memory raises the everyday work score.":"The build starts, but the gaming score is too low. The graphics card matters most for gaming."):!raidOk?"The build works, but this business cannot lose its files. Add the RAID 1 hard drive pair.":"The build works, but it costs more than the customer can spend. Find cheaper parts that still meet the goal.";
    if(game.tries<=0){
      game.results.push({level:game.level,passed:false,pts:0,cost,triesUsed:TRIES}); game.done=true;
      $("simResult").innerHTML=`<div class="result bad"><h4>Out of tries</h4><p>${esc(why)}</p>${goalList}<div class="row"><button class="btn" type="button" id="gOver">See the final score</button></div></div>`;
      $("gOver").onclick=()=>{game.phase="end";renderGame();};
    }else{
      $("simResult").innerHTML=`<div class="result bad"><h4>${ok?"Not what the customer needs":"It did not start"}</h4><p>${esc(why)}</p>${goalList}${bars}<p class="spec">${game.tries} ${game.tries===1?"try":"tries"} left. Fix the build and press Power on again.</p></div>`;
    }
  }
  renderSim();
}
function renderEnd(){
  const won=game.results.length===LEVELS.length&&game.results.every(r=>r.passed);
  $("gEndTitle").textContent=won?"You win! Every customer is happy.":"Game over";
  $("gEndSub").textContent=won?"You built three PCs that start up, meet each customer's goal, and stay in budget.":`You ran out of tries on level ${game.results.length}. Every wrong part on the startup screen showed why it failed, so try again with what you learned.`;
  $("gFinal").textContent=game.score;
  $("gTable").innerHTML=`<thead><tr><th>Level</th><th>Customer</th><th>Result</th><th>Parts cost</th><th>Points</th></tr></thead><tbody>${LEVELS.map((L,i)=>{const r=game.results.find(x=>x.level===i);return `<tr><td>${i+1}</td><td>${esc(L.who)}</td><td>${r?(r.passed?`<span class="pill good">Passed in ${r.triesUsed} ${r.triesUsed===1?"try":"tries"}</span>`:`<span class="pill bad">Out of tries</span>`):`<span class="pill note">Not reached</span>`}</td><td class="mono">${r?money(r.cost):"-"}</td><td class="mono">${r?r.pts:0}</td></tr>`;}).join("")}</tbody>`;
}
function gameReset(){Object.assign(game,{phase:"play",level:0,tries:TRIES,score:0,results:[],done:false}); sim.slots={}; sim.pick="case"; sim.booted=false; $("post").textContent="Add parts, then press Power on."; $("simResult").innerHTML=""; renderGame();}

// ================= Instructions and knowledge editor =================
function store(k,v){try{if(v==null) localStorage.removeItem(k); else localStorage.setItem(k,v);}catch(_){}}
function load(k){try{return localStorage.getItem(k);}catch(_){return null;}}
function checkKB(obj){
  if(!obj||!Array.isArray(obj.articles)||!obj.articles.length) throw new Error('The knowledge file needs an "articles" list with at least one article.');
  obj.articles.forEach((a,i)=>{ if(!a.title||!Array.isArray(a.keywords)||!Array.isArray(a.steps)) throw new Error(`Article ${i+1} needs a "title", a "keywords" list, and a "steps" list.`); if(a.type!=="hardware"&&a.type!=="files") throw new Error(`Article ${i+1} ("${a.title}") needs "type" set to "hardware" or "files".`); });
  return obj;
}
function brainMsg(text,ok){const el=$("brainMsg"); el.textContent=text; el.className="pill "+(ok?"good":"bad");}
function fillBrain(){ $("instr").value=INSTR; $("kb").value=JSON.stringify(KB,null,1); $("kbCount").textContent=`${KB.articles.length} articles`; }
function applyBrain(){
  let obj; try{obj=checkKB(JSON.parse($("kb").value));}catch(e){brainMsg("Knowledge file not saved. "+e.message,false);return;}
  const ins=$("instr").value.trim(); if(!ins){brainMsg("Instructions cannot be empty.",false);return;}
  KB=obj; INSTR=ins; store("tb_kb",JSON.stringify(obj)); store("tb_instr",ins); fillBrain();
  brainMsg("Saved. The chatbot is now using your instructions and knowledge file.",true);
}
function restoreBrain(){ KB=DEFAULT_KB; INSTR=DEFAULT_INSTR; store("tb_kb",null); store("tb_instr",null); fillBrain(); brainMsg("Restored the original files.",true); }

// ================= Navigation and wiring =================
const VIEWS=["home","advisor","picker","check","summary","game","workflow","brain"];
function route(){
  const h=location.hash.slice(1); const v=VIEWS.includes(h)?h:"home";
  VIEWS.forEach(x=>{$("view-"+x).hidden=x!==v; $("nav-"+x).setAttribute("aria-current",x===v?"page":"false");});
  if(v==="check") renderCheck();
  if(v==="summary") renderSummary();
  if(v==="picker") renderPickerChecks();
  if(v==="game") renderGame();
  const nav=$("nav-"+v); if(nav&&nav.scrollIntoView&&window.innerWidth<700) nav.scrollIntoView({block:"nearest",inline:"center"});
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",route);

$("ask").addEventListener("submit",e=>{e.preventDefault();const v=$("q").value;$("q").value="";handle(v,false);});
$("reset").addEventListener("click",resetChat);
$("tabBuild").addEventListener("click",()=>showTab(true));
$("tabCat").addEventListener("click",()=>showTab(false));
["optStorm","optWin","optDesk","tax"].forEach(id=>$(id).addEventListener("input",()=>{
  if(state.build&&!state.custom&&state.budget){state.build=makeBuild(state.profile,state.budget,opts(),taxPct(),null);}
  render(); renderPickerChecks();
}));
async function copyText(btn,txt,label){
  try{await navigator.clipboard.writeText(txt);btn.textContent="Copied";}catch(_){btn.textContent="Copy blocked here";}
  setTimeout(()=>{btn.textContent=label;},1800);
}
$("copy").addEventListener("click",()=>{ if(state.build) copyText($("copy"),summaryText()+"\nSample prices from November 2026. Check live prices before buying.","Copy build"); });
$("toPicker").addEventListener("click",()=>{ if(!state.build) return; pkFrom(state.build.items,state.build.profile); if(state.budget) $("pkBudget").value=state.budget; location.hash="picker"; });
$("copyFollow").addEventListener("click",()=>copyText($("copyFollow"),$("follow").textContent,"Copy message"));
[["Gaming PC, $1,600","I want a gaming PC for about $1,600"],["DDR4 in a B650 board?","Can I use DDR4 memory with a B650 board?"],["PC will not turn on","My PC will not turn on"],["Deleted a file","I deleted a file by mistake"],["Small business, $1,400","I need a computer for my small business, about $1,400"]].forEach(([label,text])=>{
  const b=document.createElement("button"); b.type="button"; b.className="chip"; b.textContent=label; b.onclick=()=>handle(text,true); $("zapTests").appendChild(b);
});
// home
document.querySelectorAll("[data-start]").forEach(b=>b.addEventListener("click",()=>{
  const prof=b.dataset.start; resetChat(); location.hash="advisor";
  handle({office:"I need an office PC on a budget",gamer:"I want a gaming PC",business:"I need a computer for my small business"}[prof],true);
}));
document.querySelectorAll("[data-pick]").forEach(b=>b.addEventListener("click",()=>{ $("pkBudget").value=""; pkLoad(b.dataset.pick); location.hash="picker"; }));
// picker
$("pkWho").addEventListener("click",e=>{const b=e.target.closest("[data-who]"); if(!b) return; pk.profile=b.dataset.who; if(!Object.keys(pk.sel).length) pkLoad(pk.profile); else renderPicker();});
$("pkRows").addEventListener("change",e=>{const s=e.target.closest("select[data-cat]"); if(!s) return; if(s.value) pk.sel[s.dataset.cat]=s.value; else delete pk.sel[s.dataset.cat]; renderPickerChecks();});
$("pkLoad").addEventListener("click",()=>pkLoad(pk.profile||"office"));
$("pkBudget").addEventListener("input",renderPickerChecks);
$("pkClear").addEventListener("click",()=>{pk.sel={}; renderPicker(); state.current=state.build?state.current:null;});
// check screen fix buttons
$("ckList").addEventListener("click",e=>{const b=e.target.closest("[data-fix]"); if(!b) return; const c=state.current; if(!c) return;
  if(c.from!=="Parts Picker"){pkFrom(c.items,c.profile); if(c.budget) $("pkBudget").value=c.budget;}
  pk.sel[P[b.dataset.fix].cat]=b.dataset.fix; renderPicker(); renderCheck();});
// summary
$("smCopy").addEventListener("click",()=>{ if(state.current) copyText($("smCopy"),summaryPlain(),"Copy summary"); });
$("smEdit").addEventListener("click",()=>{ const c=state.current; if(!c) return; pkFrom(c.items,c.profile); if(c.budget) $("pkBudget").value=c.budget; location.hash="picker"; });
// game
$("gBegin").addEventListener("click",gameReset);
$("gAgain").addEventListener("click",gameReset);
$("tower").addEventListener("click",e=>{const b=e.target.closest("[data-slot]"); if(!b) return; sim.pick=b.dataset.slot; renderSim();});
$("shelf").addEventListener("click",e=>{const b=e.target.closest("[data-part]"); if(!b||game.done) return; const id=b.dataset.part; if(id) sim.slots[sim.pick]=id; else delete sim.slots[sim.pick];
  if(id){const i=SLOTS.indexOf(sim.pick); const skip=k=>OPTIONAL_SLOTS.includes(k)&&!(k==="cooler"&&sim.slots.cpu&&!P[sim.slots.cpu].cooler)&&!(k==="hdd"&&LEVELS[game.level].raid);
    const nextEmpty=SLOTS.slice(i+1).concat(SLOTS.slice(0,i)).find(k=>!sim.slots[k]&&!skip(k)); if(nextEmpty) sim.pick=nextEmpty;}
  simInvalidate(); renderSim();});
$("powerOn").addEventListener("click",powerOn);
$("simClear").addEventListener("click",()=>{if(game.done) return; sim.slots={};sim.pick="case";simInvalidate();$("post").textContent="Add parts, then press Power on.";renderSim();});
$("toAdvisor").addEventListener("click",()=>{
  if(!sim.booted) return;
  const prof=LEVELS[game.level].raid?"business":(sim.slots.gpu&&!P[sim.slots.gpu].builtin?"gamer":"office"); state.profile=prof; state.budget=null; setDefaults(prof);
  setCustomBuild(prof,"My Build Game PC","Built on the TechByte Build Bench.",SLOTS.filter(k=>sim.slots[k]).map(k=>({id:sim.slots[k],why:reasonFor(sim.slots[k],prof)})));
  say("I loaded your Build Game PC onto the build sheet with tax and the compatibility checks. Ask me anything about it, or tell me your budget and I will suggest changes.");
  setChips(AFTER_CHIPS); location.hash="advisor";
});
$("applyBrain").addEventListener("click",applyBrain);
$("restoreBrain").addEventListener("click",restoreBrain);

// Start up
(function boot(){
  const ins=load("tb_instr"), kb=load("tb_kb");
  if(ins) INSTR=ins;
  if(kb){try{KB=checkKB(JSON.parse(kb));}catch(_){KB=DEFAULT_KB;}}
  renderCatalog(); resetChat(); setStatus(); renderZap(); renderTickets(); renderPicker(); fillBrain(); route();
  (async()=>{try{ if(window.claude&&typeof window.claude.use==="function"){ sample=await window.claude.use("sample"); setStatus(); } }catch(_){ sample=null; }})();
})();
})();
