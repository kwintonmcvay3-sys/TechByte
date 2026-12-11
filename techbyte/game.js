// Build Rush: an arcade game. Parts ride a belt; tap the one the glowing slot needs before the customer runs out of patience.
(function(){
"use strict";
const $=id=>document.getElementById(id);
const {P,CATS,check,money,photo,cutout}=window.TB;
// Real part photos on the belt cards. Preload them so cards never show up blank.
// Part photos for the belt: loaded ahead of time with the background cut away, so each part sits on the card.
const PRE={}; function preload(ids){ ids.forEach(id=>{ const u=photo(id,200); if(u&&!PRE[id]){ PRE[id]={src:u,ready:false,cut:false};
  const done=c=>{ PRE[id].src=c; PRE[id].cut=c!==u; PRE[id].ready=true; };
  const im=new Image(); im.onload=()=>{ done(u); PRE[id].cut=!!cutout(id); upgrade(id); }; im.src=u; } }); }
// A card that went on the belt before its photo finished loading shows an icon; swap the photo in as soon as it arrives.
function upgrade(id){ document.querySelectorAll(`.bcard[data-id="${id}"] .bphoto.icon`).forEach(sp=>{ sp.outerHTML=icon(id); }); }
const an=w=>(/^[aeiou]/i.test(w)?"an ":"a ")+w;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const REDUCED=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Six customers, each harder: less time, faster belt, more tricky parts. Every build was planned by Tekvix with real prices.
const ORDERS=[
  {name:"Dana",need:"Office PC",budget:550,time:70,speed:70,look:{skin:"#c68642",hair:"#2b1b10",style:"bun",shirt:"#4a3ae0",earrings:true},
   say:"I work from home. Email, spreadsheets, video calls. Nothing fancy, and I really do not want a graphics card.",
   says:["I need a quiet PC for my home office: email, spreadsheets, and Zoom all day. No graphics card, please.","My old work computer takes forever to start. I just need something fast and simple for documents and video calls."],
   ids:["cpu_i3_14100","mb_h610m_g","ram_d4_16","ssd_p300_512","gpu_igpu","psu_a550bn","case_q300l","cable_hdmi"]},
  {name:"Jordan",need:"School PC",budget:650,time:65,speed:80,look:{skin:"#f1c27d",hair:"#7a4a1e",style:"short",shirt:"#22b8f0",glasses:true},
   say:"College starts soon. I need it for essays and research, plus a little Minecraft.",
   says:["My laptop died right before finals. I need a desk PC for papers, online classes, and some Minecraft on weekends.","Starting college in the fall. Something reliable for homework and research that can still run Minecraft."],
   ids:["cpu_i5_14400","mb_h610m_g","ram_d4_16","ssd_nv3_1tb","gpu_igpu","psu_a550bn","case_q300l","cable_hdmi"]},
  {name:"Marcus",need:"1080p gaming PC",budget:1100,time:60,speed:92,look:{skin:"#8d5524",hair:"#1a1210",style:"fade",shirt:"#f08573",headset:true,beard:true,accent:"#f08573"},
   say:"I saved up for my first gaming PC. Smooth 1080p in Fortnite and Valorant, please.",
   says:["I finally saved enough for a gaming PC. I play Valorant and Fortnite at 1080p and want it smooth.","First real gaming rig! 1080p, high frame rates in shooters, and I want it to last a few years."],
   ids:["cpu_i5_14400f","mb_h610m_g","ram_d4_16","ssd_nv3_1tb","gpu_5060","psu_a550bn","case_q300l","cable_dp"]},
  {name:"Dr. Ruiz",need:"Dental office PC",budget:1300,time:62,speed:100,look:{skin:"#e0ac69",hair:"#3b2a20",style:"curly",shirt:"#5fd08a",coat:true},
   say:"I run Bright Smile Dental. Our front desk PC holds every patient appointment, and we can NOT lose those files.",
   says:["Our dental office front desk PC keeps every appointment. If a drive fails we lose everything, so it needs a backup drive built in.","I run a small dental office. The scheduling PC must never lose patient files, even if a drive dies."],
   ids:["cpu_i5_14400","mb_h610m_g","ram_d4_32","ssd_nv3_2tb","gpu_igpu","raid_hdd4","psu_a550bn","case_q300l","cable_hdmi"]},
  {name:"Priya",need:"Video editing PC",budget:1900,time:58,speed:112,look:{skin:"#a0693f",hair:"#1a0f0a",style:"long",shirt:"#a394ff",earrings:true},
   say:"I edit 4K videos for my YouTube channel. Lots of cores and memory, please.",
   says:["My YouTube edits take hours to export. I cut 4K footage and need lots of cores and memory.","I make 4K videos for clients and my channel. I need a PC that renders fast and handles big projects."],
   ids:["cpu_r9_9950x","cool_pa120se","mb_b650m_gp","ram_d5_32","ssd_nv3_2tb","gpu_b570","psu_a650bn","case_q300l","cable_hdmi"]},
  {name:"Leo",need:"1440p streaming PC",budget:2300,time:58,speed:124,look:{skin:"#f6d5b8",hair:"#d4a017",style:"spiky",shirt:"#f0a94a",headset:true,accent:"#22b8f0"},
   say:"I stream at 1440p on Twitch. It has to game and stream at the same time.",
   says:["I game and stream on Twitch at the same time, at 1440p. It cannot drop frames while I am live.","I want to start streaming at 1440p. Gaming and broadcasting together, no stutter."],
   ids:["cpu_r9_9950x","cool_pa120se","mb_b650m_gp","ram_d5_32","ssd_nv3_1tb","gpu_5070","psu_rm850e","case_q300l","cable_dp"]}
];
const STEP_ORDER=["cpu","cooler","board","ram","ssd","raid","gpu","psu","cable"];
const HEARTS=3;
// Difficulty: every level the belt is about 16 percent faster, each part gets less time, and decoys show up more.
// After the six customers the shift goes into Overtime: the same customers come back, faster, until the hearts run out.
// Customers come in a new random order every game (and every Overtime round), never starting with the same
// customer as the last game. Difficulty still rises by level, whoever the customer is.
function shuffled(avoidFirst){
  const q=ORDERS.map((_,i)=>i);
  for(let i=q.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [q[i],q[j]]=[q[j],q[i]]; }
  if(q.length>1&&q[0]===avoidFirst){ const j=1+Math.floor(Math.random()*(q.length-1)); [q[0],q[j]]=[q[j],q[0]]; }
  return q;
}
function queueFor(L){ while(G.queue.length<=L) G.queue.push(...shuffled(G.queue.length?G.queue[G.queue.length-1]:G.lastFirst)); return G.queue[L]; }
const order=()=>ORDERS[queueFor(G.level)];
function diff(L){
  const steps=Math.max(1,(G.steps||[]).length||8);
  const perPart=Math.max(2.3,5.0*Math.pow(0.88,L));        // seconds allowed per part: 5.0, 4.4, 3.9, 3.4, 3.0 ... 2.3
  return {time:Math.round(steps*perPart+4), speed:Math.min(380,Math.round(110*Math.pow(1.16,L))),   // belt px/s: 110, 128, 148, 171, 199, 231 ...
    rightChance:Math.max(0.18,0.5-0.05*L), mult:1+0.25*L};
}
const G={queue:[],lastFirst:-1,say:"",phase:"start",level:0,step:0,hearts:HEARTS,score:0,combo:0,best:0,installed:[],steps:[],timeLeft:0,cards:[],spawnIn:0,paused:0,raf:null,last:0,served:[],muted:false,visible:false,pool:[]};
try{G.best=+localStorage.getItem("tb_rush_best")||0; const lf=localStorage.getItem("tb_rush_first"); G.lastFirst=lf===null?-1:+lf; G.muted=localStorage.getItem("tb_rush_mute")==="1";}catch(_){}

// ---------- sound (tiny beeps made in the browser) ----------
let actx=null;
function tone(freqs,dur,type,vol){
  if(G.muted) return;
  try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)();
    freqs.forEach((f,i)=>{const o=actx.createOscillator(), g=actx.createGain(); o.type=type||"square"; o.frequency.value=f; g.gain.value=vol||0.05;
      const t=actx.currentTime+i*dur; o.connect(g); g.connect(actx.destination); g.gain.setValueAtTime(vol||0.05,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.start(t); o.stop(t+dur);});
  }catch(_){}
}
const SFX={good:()=>tone([660,990],0.07,"square",0.04),bad:()=>tone([180,120],0.12,"sawtooth",0.05),win:()=>tone([523,659,784,1047],0.09,"triangle",0.06),lose:()=>tone([300,200,120],0.15,"triangle",0.06)};

// ---------- drawings ----------
const ICON={
  cpu:'<rect x="10" y="10" width="40" height="40" rx="4" fill="#4a3ae0"/><rect x="18" y="18" width="24" height="24" rx="2" fill="#a394ff"/>'+[14,22,30,38,46].map(v=>`<rect x="${v-1}" y="4" width="2" height="6" fill="#d9d4ff"/><rect x="${v-1}" y="50" width="2" height="6" fill="#d9d4ff"/><rect x="4" y="${v-1}" width="6" height="2" fill="#d9d4ff"/><rect x="50" y="${v-1}" width="6" height="2" fill="#d9d4ff"/>`).join(""),
  cooler:'<rect x="8" y="8" width="44" height="44" rx="6" fill="#2c2f4a"/><circle cx="30" cy="30" r="17" fill="#141629"/><g fill="#7f8cff">'+[0,72,144,216,288].map(a=>`<path d="M30 30 L30 15 A15 15 0 0 1 40 19 Z" transform="rotate(${a} 30 30)"/>`).join("")+'</g><circle cx="30" cy="30" r="4" fill="#d9d4ff"/>',
  board:'<rect x="6" y="6" width="48" height="48" rx="3" fill="#13544f"/><rect x="14" y="12" width="16" height="16" fill="#0b2f2c" stroke="#5fd08a"/><rect x="36" y="10" width="4" height="26" fill="#5fd08a"/><rect x="43" y="10" width="4" height="26" fill="#5fd08a"/><rect x="12" y="38" width="36" height="5" fill="#0b2f2c"/><path d="M10 50h40M30 30v18" stroke="#3fb98f" stroke-width="1.5"/>',
  ram:'<rect x="6" y="20" width="48" height="16" rx="2" fill="#1d1b3f"/><rect x="6" y="16" width="48" height="5" rx="2" fill="url(#rgb)"/>'+[10,19,28,37,46].map(x=>`<rect x="${x}" y="24" width="6" height="8" fill="#3d3a7a"/>`).join("")+'<rect x="8" y="36" width="44" height="4" fill="#f0c04a"/>',
  ssd:'<rect x="4" y="22" width="52" height="16" rx="2" fill="#163a2e"/><rect x="10" y="25" width="16" height="10" fill="#0d0d16"/><rect x="30" y="25" width="16" height="10" fill="#0d0d16"/><rect x="50" y="24" width="4" height="12" fill="#f0c04a"/>',
  raid:'<rect x="6" y="8" width="48" height="20" rx="3" fill="#565b72"/><circle cx="20" cy="18" r="6" fill="#8a90ad"/><rect x="6" y="32" width="48" height="20" rx="3" fill="#565b72"/><circle cx="20" cy="42" r="6" fill="#8a90ad"/><circle cx="46" cy="18" r="2" fill="#5fd08a"/><circle cx="46" cy="42" r="2" fill="#5fd08a"/>',
  gpu:'<rect x="4" y="16" width="52" height="26" rx="4" fill="#1f2033"/><circle cx="20" cy="29" r="9" fill="#0d0e1a"/><circle cx="40" cy="29" r="9" fill="#0d0e1a"/><circle cx="20" cy="29" r="3" fill="#7f8cff"/><circle cx="40" cy="29" r="3" fill="#7f8cff"/><rect x="8" y="42" width="30" height="4" fill="#f0c04a"/><rect x="4" y="14" width="52" height="3" fill="url(#rgb)"/>',
  igpu:'<rect x="10" y="10" width="40" height="40" rx="4" fill="#4a3ae0"/><rect x="18" y="18" width="24" height="24" rx="2" fill="#5fd08a"/><path d="M22 34l6-8 4 5 4-3 4 6z" fill="#0b2f2c"/>',
  psu:'<rect x="6" y="12" width="48" height="36" rx="4" fill="#2a2a38"/><circle cx="30" cy="30" r="13" fill="#141420"/><path d="M19 30h22M30 19v22M22 22l16 16M38 22 22 38" stroke="#555a78" stroke-width="2"/><rect x="44" y="16" width="6" height="6" fill="#f0a94a"/>',
  case:'<rect x="14" y="4" width="32" height="52" rx="4" fill="#1d1b3f" stroke="#4a3ae0" stroke-width="2"/><rect x="19" y="10" width="22" height="30" fill="#0c0a2e"/><circle cx="30" cy="48" r="3" fill="#a394ff"/>',
  cable:'<path d="M6 30 C20 10, 40 50, 54 30" fill="none" stroke="#a394ff" stroke-width="5" stroke-linecap="round"/><rect x="2" y="24" width="10" height="12" rx="2" fill="#d9d4ff"/><rect x="48" y="24" width="10" height="12" rx="2" fill="#d9d4ff"/>'
};
const DEFS='<defs><linearGradient id="rgb" x1="0" x2="1"><stop offset="0" stop-color="#ff5d8f"/><stop offset=".33" stop-color="#a394ff"/><stop offset=".66" stop-color="#22b8f0"/><stop offset="1" stop-color="#5fd08a"/></linearGradient><radialGradient id="glow"><stop offset="0" stop-color="#a394ff" stop-opacity=".5"/><stop offset="1" stop-color="#a394ff" stop-opacity="0"/></radialGradient></defs>';
function svgIcon(id){const p=P[id]; const key=p.builtin?"igpu":p.cat; return `<svg viewBox="0 0 60 60" aria-hidden="true">${DEFS}${ICON[key]||ICON.case}</svg>`;}
function icon(id){const pr=PRE[id]; const ok=pr&&pr.ready;
  return ok?`<span class="bphoto"><img class="${pr.cut?"is-cut":"not-cut"}" src="${pr.src}" alt="" draggable="false"></span>`:`<span class="bphoto icon">${svgIcon(id)}</span>`;}
function shade(hex,amt){const n=parseInt(hex.slice(1),16); const c=v=>Math.max(0,Math.min(255,Math.round(v*(1+amt)))); return "#"+[n>>16,(n>>8)&255,n&255].map(c).map(v=>v.toString(16).padStart(2,"0")).join("");}
// Customer portrait: a cartoon bust drawn in SVG. look = skin, hair, style, shirt, plus optional glasses, headset, coat, beard, earrings.
function face(look,mood){
  const sk=look.skin, skD=shade(sk,-.18), hr=look.hair, hrL=shade(hr,.35), sh=look.shirt, ink="#2a1a14";
  const bg=`<defs><clipPath id="fclip"><circle cx="32" cy="32" r="31"/></clipPath><radialGradient id="fbg" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="${shade(sh,-.25)}"/><stop offset="1" stop-color="#0b0a26"/></radialGradient></defs><circle cx="32" cy="32" r="31" fill="url(#fbg)"/>`;
  const backHair={long:`<path d="M13 30Q11 9 32 9Q53 9 51 30L54 52Q47 56 43 47H21Q17 56 10 52Z" fill="${hr}"/>`,
    bun:`<circle cx="32" cy="9" r="7.5" fill="${hr}"/><circle cx="30" cy="7" r="2.5" fill="${hrL}" opacity=".5"/>`,
    curly:`<g fill="${hr}">${[[14,26],[16,17],[22,11],[31,8],[40,10],[47,16],[50,25],[13,36],[51,36]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7"/>`).join("")}</g>`}[look.style]||"";
  const frontHair={bun:`<path d="M15 29Q14 13 32 13Q50 13 49 29Q45 19 32 19Q20 19 15 29Z" fill="${hr}"/>`,
    short:`<path d="M15 28Q13 11 32 11Q51 11 49 28Q47 20 41 18Q35 23 26 20Q19 21 15 28Z" fill="${hr}"/><path d="M27 14q6-2 13 1" stroke="${hrL}" stroke-width="1.5" fill="none" opacity=".6"/>`,
    fade:`<path d="M16 25Q17 12 32 12Q47 12 48 25Q45 18 32 18Q19 18 16 25Z" fill="${hr}"/><path d="M16 25q-1 4 0 7M48 25q1 4 0 7" stroke="${hr}" stroke-width="2.5" opacity=".55"/>`,
    long:`<path d="M15 29Q15 12 32 12Q49 12 49 29Q43 18 33 19Q30 25 22 24Q18 25 15 29Z" fill="${hr}"/>`,
    spiky:`<path d="M15 27L13 15L20 18L21 8L27 15L32 6L37 15L43 8L44 18L51 15L49 27Q44 19 32 19Q20 19 15 27Z" fill="${hr}"/>`,
    curly:`<g fill="${hr}">${[[19,17],[26,13],[33,12],[40,14],[46,19]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5.5"/>`).join("")}</g>`}[look.style]||"";
  const body=`<path d="M4 66Q6 47 32 46Q58 47 60 66Z" fill="${sh}"/><path d="M4 66Q6 47 32 46Q58 47 60 66" fill="none" stroke="${shade(sh,.25)}" stroke-width="1" opacity=".6"/>`
    +(look.coat?`<path d="M12 66Q14 50 27 47L32 60L37 47Q50 50 52 66Z" fill="#f4f6ff"/><path d="M27 47L32 60L37 47" fill="none" stroke="#c9cde6" stroke-width="1.5"/><rect x="40" y="56" width="7" height="2" rx="1" fill="#22b8f0"/>`:`<path d="M26 47L32 54L38 47" fill="${shade(sh,-.3)}"/>`);
  const neck=`<path d="M27 38h10v10q-5 4-10 0z" fill="${skD}"/>`;
  const ears=`<circle cx="15.5" cy="32" r="3.6" fill="${sk}"/><circle cx="48.5" cy="32" r="3.6" fill="${sk}"/><circle cx="15.5" cy="32" r="1.6" fill="${skD}"/><circle cx="48.5" cy="32" r="1.6" fill="${skD}"/>`
    +(look.earrings?`<circle cx="15.5" cy="37" r="1.6" fill="#f0c94a"/><circle cx="48.5" cy="37" r="1.6" fill="#f0c94a"/>`:"");
  const head=`<ellipse cx="32" cy="30" rx="16" ry="17.5" fill="${sk}"/><ellipse cx="32" cy="41" rx="10" ry="5" fill="${skD}" opacity=".18"/>`;
  const beard=look.beard?`<path d="M18 34Q19 47 32 48Q45 47 46 34Q42 41 32 41Q22 41 18 34Z" fill="${hr}" opacity=".9"/>`:"";
  const eye=(x)=>mood==="happy"?`<path d="M${x-3.4} 30.5q3.4-3.6 6.8 0" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
    :`<g class="eye"><ellipse cx="${x}" cy="30" rx="3.3" ry="${mood==="mad"?2.8:3.7}" fill="#fff"/><circle cx="${x+.4}" cy="30.6" r="2.1" fill="${ink}"/><circle cx="${x+1.1}" cy="29.6" r=".8" fill="#fff"/></g>`;
  const brow=mood==="mad"?`<path d="M20.5 23.5l8 2.6M43.5 23.5l-8 2.6" stroke="${shade(hr,-.1)}" stroke-width="2.6" stroke-linecap="round"/>`
    :mood==="worried"?`<path d="M21 24.5l7-1.8M43 24.5l-7-1.8" stroke="${shade(hr,-.1)}" stroke-width="2.2" stroke-linecap="round"/>`
    :`<path d="M21 23.5q4-2.2 8 0M35 23.5q4-2.2 8 0" stroke="${shade(hr,-.1)}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  const nose=`<path d="M32 31.5q-2 5 .8 5.6" stroke="${skD}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  const cheeks=`<circle cx="22" cy="37" r="3" fill="#ff7a8a" opacity="${mood==="happy"?.38:.16}"/><circle cx="42" cy="37" r="3" fill="#ff7a8a" opacity="${mood==="happy"?.38:.16}"/>`;
  const mouth=mood==="happy"?`<path d="M25 40q7 8 14 0z" fill="#5a1f1a"/><path d="M28 43.5q4 2.6 8 0" fill="#ff8f8f"/><path d="M25 40h14" stroke="#5a1f1a" stroke-width="1.4" stroke-linecap="round"/>`
    :mood==="mad"?`<path d="M26 44q6-5 12 0" stroke="${ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    :mood==="worried"?`<path d="M27 43q2.5-2 5 0t5 0" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
    :`<path d="M27 41.5q5 3.4 10 0" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  const glasses=look.glasses?`<g fill="rgba(170,210,255,.18)" stroke="#1d1b3a" stroke-width="1.8"><rect x="19.5" y="25.5" width="10.5" height="9" rx="3.5"/><rect x="34" y="25.5" width="10.5" height="9" rx="3.5"/></g><path d="M30 29.5h4M19.5 29l-3.5-1.2M44.5 29l3.5-1.2" stroke="#1d1b3a" stroke-width="1.8" stroke-linecap="round"/>`:"";
  const headset=look.headset?`<path d="M14 31Q13 9 32 9Q51 9 50 31" stroke="#1b1b2e" stroke-width="3.4" fill="none"/><rect x="10.5" y="26" width="7" height="12" rx="3.5" fill="#1b1b2e"/><rect x="46.5" y="26" width="7" height="12" rx="3.5" fill="#1b1b2e"/><rect x="11.8" y="28" width="2" height="8" rx="1" fill="${look.accent||"#5fd08a"}"/><path d="M14 37q2 8 10 7.5" stroke="#1b1b2e" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="24.5" cy="44.3" r="1.8" fill="#1b1b2e"/>`:"";
  return bg+`<g clip-path="url(#fclip)">${backHair}${body}${neck}${ears}${head}${beard}${frontHair}${brow}${eye(25.5)}${eye(38.5)}${glasses}${nose}${cheeks}${mouth}${headset}</g><circle cx="32" cy="32" r="31" fill="none" stroke="${shade(sh,.1)}" stroke-width="2" opacity=".8"/>`;
}
function fan(cx,cy,r,cls){return `<g class="${cls||"fan"}" style="transform-origin:${cx}px ${cy}px"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#0d0e1a" stroke="#2c2f4a" stroke-width="2"/>${[0,72,144,216,288].map(a=>`<path d="M${cx} ${cy} L${cx} ${cy-r+3} A${r-3} ${r-3} 0 0 1 ${cx+r*0.62} ${cy-r*0.62} Z" fill="#3b3f63" transform="rotate(${a} ${cx} ${cy})"/>`).join("")}<circle cx="${cx}" cy="${cy}" r="${r*0.22}" fill="#7f8cff"/></g>`;}
function drawPC(booting){
  const O=order(); const has=cat=>G.installed.find(id=>P[id].cat===cat);
  const need=G.steps[G.step]; const glow=cat=>need&&need.cat===cat&&!booting;
  const slot=(cat,x,y,w,h,label)=>glow(cat)?`<rect class="slotglow" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/><text x="${x+w/2}" y="${y+h/2+5}" class="slotlabel">${label}</text>`:(!has(cat)&&cat!=="cooler"&&cat!=="raid"?`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="#27267c" stroke-dasharray="6 6"/>`:"");
  const cpuId=has("cpu"), gpuId=has("gpu"), board=has("board"), cable=has("cable");
  let s=DEFS;
  // monitor
  s+=`<g class="monitor"><rect x="372" y="120" width="140" height="96" rx="8" fill="#0d0c26" stroke="#3a3896" stroke-width="3"/><rect x="382" y="130" width="120" height="76" rx="3" class="screen ${booting?"on":""}"/><rect x="432" y="216" width="20" height="22" fill="#3a3896"/><rect x="410" y="238" width="64" height="6" rx="3" fill="#3a3896"/><text x="442" y="174" class="scrtext">${booting?"WELCOME":"NO SIGNAL"}</text></g>`;
  // case
  s+=`<rect x="14" y="14" width="344" height="412" rx="16" fill="#0a0926" stroke="#3a3896" stroke-width="3"/><rect x="26" y="26" width="320" height="388" rx="10" fill="#0e0c33"/>`;
  s+=`<rect x="300" y="40" width="40" height="230" rx="6" fill="#120f3d"/>`+[0,1,2].map(i=>fan(320,78+i*72,24,booting?"fan spin":"fan")).join("");
  s+=`<rect x="26" y="26" width="320" height="388" rx="10" fill="url(#glow)" class="caseglow ${booting?"on":""}"/>`;
  // board
  if(board) s+=`<g class="part-in"><rect x="44" y="46" width="240" height="250" rx="6" fill="#13544f"/><path d="M60 280h200M60 270h120M200 60v80" stroke="#3fb98f" stroke-width="1.5" opacity=".7"/><rect x="232" y="56" width="9" height="120" fill="#0b2f2c"/><rect x="246" y="56" width="9" height="120" fill="#0b2f2c"/><rect x="60" y="230" width="200" height="10" fill="#0b2f2c"/><rect x="70" y="186" width="90" height="16" fill="#0b2f2c"/></g>`;
  else s+=slot("board",44,46,240,250,"MOTHERBOARD");
  // cpu
  if(cpuId){ s+=`<g class="part-in"><rect x="100" y="76" width="70" height="70" rx="6" fill="#4a3ae0"/><rect x="114" y="90" width="42" height="42" rx="3" fill="#a394ff"/></g>`;
    const stock=P[cpuId].cooler, tower=has("cooler");
    if(stock||tower) s+=`<g class="part-in">${tower?'<rect x="88" y="64" width="94" height="94" rx="10" fill="#2c2f4a"/>':""}${fan(135,111,tower?40:30,booting?"fan spin":"fan")}</g>`;
  } else s+=slot("cpu",100,76,70,70,"CPU");
  if(cpuId&&!P[cpuId].cooler&&!has("cooler")) s+=slot("cooler",88,64,94,94,"COOLER");
  // ram
  if(has("ram")) s+=`<g class="part-in"><rect x="232" y="56" width="9" height="120" rx="2" fill="url(#rgb)" class="rgb ${booting?"on":""}"/><rect x="246" y="56" width="9" height="120" rx="2" fill="url(#rgb)" class="rgb ${booting?"on":""}"/></g>`;
  else s+=slot("ram",224,52,40,128,"RAM");
  // ssd
  if(has("ssd")) s+=`<g class="part-in"><rect x="72" y="188" width="86" height="12" rx="2" fill="#163a2e" stroke="#5fd08a"/></g>`;
  else s+=slot("ssd",66,182,100,24,"SSD");
  // gpu
  if(gpuId){ if(P[gpuId].builtin) s+=`<g class="part-in"><rect x="100" y="76" width="70" height="70" rx="6" fill="none" stroke="#5fd08a" stroke-width="3"/><text x="135" y="168" class="slotlabel ok">BUILT-IN GRAPHICS</text></g>`;
    else s+=`<g class="part-in"><rect x="52" y="214" width="250" height="56" rx="8" fill="#1f2033" stroke="#3a3896"/><rect x="52" y="210" width="250" height="5" rx="2" fill="url(#rgb)" class="rgb ${booting?"on":""}"/>${fan(112,242,22,booting?"fan spin":"fan")}${fan(176,242,22,booting?"fan spin":"fan")}${fan(240,242,22,booting?"fan spin":"fan")}</g>`;
  } else s+=slot("gpu",52,212,250,58,"GRAPHICS");
  // psu
  s+=`<rect x="34" y="322" width="268" height="84" rx="8" fill="#0b0a28"/>`;
  if(has("psu")) s+=`<g class="part-in"><rect x="44" y="334" width="150" height="62" rx="6" fill="#2a2a38"/>${fan(90,365,22,booting?"fan spin":"fan")}<text x="152" y="370" class="psutext">${P[has("psu")].watts}W</text></g>`;
  else s+=slot("psu",44,334,150,62,"POWER");
  // raid
  if(has("raid")) s+=`<g class="part-in"><rect x="206" y="334" width="86" height="28" rx="4" fill="#565b72"/><rect x="206" y="368" width="86" height="28" rx="4" fill="#565b72"/><circle cx="280" cy="348" r="3" fill="#5fd08a" class="led ${booting?"on":""}"/><circle cx="280" cy="382" r="3" fill="#5fd08a" class="led ${booting?"on":""}"/></g>`;
  else if(O.ids.includes("raid_hdd4")) s+=slot("raid",204,332,90,66,"RAID 1");
  // cable
  if(cable) s+=`<path class="part-in cablepath" d="M${gpuId&&!P[gpuId].builtin?60:48} ${gpuId&&!P[gpuId].builtin?250:150} C 0 ${gpuId&&!P[gpuId].builtin?250:150}, 330 300, 376 190" fill="none" stroke="${P[cable].port==="HDMI"?"#22b8f0":"#f0a94a"}" stroke-width="5" stroke-linecap="round"/>`;
  else if(glow("cable")) s+=`<rect class="slotglow" x="364" y="112" width="156" height="112" rx="10"/><text x="442" y="104" class="slotlabel">CABLE</text>`;
  s+=`<circle cx="330" cy="404" r="5" class="pled ${booting?"on":""}"/>`;
  $("gPC").innerHTML=s;
}

// ---------- order and steps ----------
function startOrder(){
  const O=order();
  const lines=[O.say].concat(O.says||[]); G.say=lines[Math.floor(Math.random()*lines.length)];
  G.installed=["case_q300l"].filter(id=>O.ids.includes(id));
  G.steps=STEP_ORDER.filter(c=>O.ids.some(id=>P[id].cat===c)).map(c=>({cat:c,id:O.ids.find(id=>P[id].cat===c)}));
  G.step=0; G.D=diff(G.level); G.timeLeft=G.D.time; G.cards=[]; G.spawnIn=0; G.paused=0; G.combo=0;
  $("gBelt").querySelectorAll(".bcard").forEach(n=>n.remove());
  buildPool(); renderHud("neutral"); drawPC(false);
  if(G.level===0) toast("");
  else toast(`<span><b>Level ${G.level+1}${G.level>=ORDERS.length?" (Overtime)":""}.</b> Belt ${Math.round(G.D.speed/110*100)}% speed, ${G.D.time} seconds.</span>`,"level");
}
// A wrong part always has a reason: wrong slot, does not fit, over budget, or not what the customer needs.
function reasonWrong(id){
  const O=order(); const st=G.steps[G.step]; const p=P[id];
  if(p.cat!==st.cat){
    if(st.cat==="raid"&&p.cat==="ssd") return "That is still one drive. If it dies, every file is gone. This business needs two drives in a RAID 1 mirror.";
    return `That is ${/^[aeiou]/i.test(CATS[p.cat])?"an":"a"} ${CATS[p.cat].toLowerCase()}. The glowing slot needs ${/^[aeiou]/i.test(CATS[st.cat])?"an":"a"} ${CATS[st.cat].toLowerCase()} right now.`;
  }
  const after=G.installed.concat(O.ids.filter(i=>P[i].cat==="case")).concat([id]);
  const fail=check(after,true).find(r=>r.status==="fail"&&r.cats.includes(st.cat));
  if(fail) return fail.text;
  const proj=O.ids.reduce((s,i)=>s+P[i].price,0)-P[st.id].price+p.price;
  if(proj>O.budget) return `Too expensive. It would put ${O.name}'s PC ${money(proj-O.budget)} over the ${money(O.budget).replace(".00","")} budget.`;
  if(st.cat==="gpu"&&p.builtin) return `Built-in graphics are too weak for ${an(O.need.toLowerCase())}. This customer needs a graphics card.`;
  if(st.cat==="gpu"&&P[st.id].builtin&&!p.builtin) return `${O.name} asked for no graphics card, and the processor's built-in graphics already do the job.`;
  if(st.cat==="ram"&&p.gb<P[st.id].gb) return `${p.gb}GB is not enough for ${an(O.need.toLowerCase())}. It needs ${P[st.id].gb}GB.`;
  if(st.cat==="cpu"&&(p.m<P[st.id].m-8||p.g<P[st.id].g-8)) return `Too slow for ${an(O.need.toLowerCase())}. Pick a stronger processor that still fits the budget.`;
  if(st.cat==="gpu"&&p.p1080<P[st.id].p1080) return `Too weak for ${an(O.need.toLowerCase())}.`;
  if(st.cat==="psu"&&p.watts<P[st.id].watts) return `Cutting it too close. Pick a power supply with more room.`;
  if(st.cat==="ssd"&&p.tb<P[st.id].tb) return `Too small. ${O.name} needs at least ${P[st.id].tb}TB.`;
  return null;
}
function buildPool(){
  const st=G.steps[G.step]; if(!st){G.pool=[]; return;}
  const same=Object.keys(P).filter(id=>P[id].cat===st.cat&&id!==st.id&&P[id].cat!=="os").map(id=>[id,reasonWrong(id)]).filter(x=>x[1]);
  const other=Object.keys(P).filter(id=>P[id].cat!==st.cat&&!["os","case"].includes(P[id].cat)&&!G.installed.includes(id)).sort(()=>Math.random()-0.5).slice(0,4).map(id=>[id,reasonWrong(id)]);
  G.pool={same,other};
}
function nextCardId(){
  const st=G.steps[G.step];
  const hasRight=G.cards.some(c=>c.id===st.id);
  if(!hasRight&&(G.cards.length>=3||Math.random()<G.D.rightChance)) return st.id;
  const pool=Math.random()<0.72&&G.pool.same.length?G.pool.same:G.pool.other.length?G.pool.other:G.pool.same;
  const onBelt=id=>G.cards.some(c=>c.id===id);   // never two copies of the same part on the belt
  const fresh=pool.filter(x=>!onBelt(x[0])), spare=[...G.pool.same,...G.pool.other].filter(x=>!onBelt(x[0]));
  const from=fresh.length?fresh:spare;
  return from.length?from[Math.floor(Math.random()*from.length)][0]:(onBelt(st.id)?null:st.id);
}
function spawn(){
  const id=nextCardId(); if(!id) return; const p=P[id];
  const el=document.createElement("button"); el.type="button"; el.className="bcard"; el.dataset.id=id;
  el.innerHTML=`${icon(id)}<b>${esc(p.name.replace(" (inside the processor)",""))}</b><span>${p.builtin?"Free":money(p.price)}</span>`;
  const belt=$("gBelt"); belt.appendChild(el);
  const x=belt.clientWidth+10; el.style.translate=`${x}px 0`;
  G.cards.push({id,el,x});
}
function setMood(mood,hold){
  const O=order(); G.mood=mood; $("gFace").innerHTML=face(O.look,mood);
  const f=$("gFace"); f.classList.remove("react-happy","react-mad"); void f.getBoundingClientRect();
  if(mood==="happy"||mood==="mad") f.classList.add("react-"+mood);
  clearTimeout(G.moodT); G.moodHold=false; if(hold){ G.moodHold=true; G.moodT=setTimeout(()=>{G.moodHold=false; if(G.phase==="play") setMood("neutral");},hold); }
}
function renderHud(mood){
  const O=order();
  setMood(mood);
  $("gName").textContent=`${O.name}`; $("gNeed").textContent=`Level ${G.level+1}${G.level>=ORDERS.length?" (Overtime)":""}: ${O.need}`;
  $("gHearts").innerHTML=Array.from({length:HEARTS},(_,i)=>`<span class="heart ${i<G.hearts?"on":""}">&#9829;</span>`).join("");
  $("gScore").textContent=G.score; $("gCombo").textContent=G.combo>=2?`COMBO x${Math.min(5,G.combo)}`:"";
  $("gSay").textContent=G.say||O.say;
  const st=G.steps[G.step]; $("gSlot").textContent=st?CATS[st.cat]:"Powering on...";
  $("gSteps").innerHTML=G.steps.map((s,i)=>`<li class="${i<G.step?"done":i===G.step?"now":""}">${esc(CATS[s.cat])}${i<G.step?`: <span>${esc(P[s.id].name.replace(" (inside the processor)",""))}</span>`:""}</li>`).join("");
  const spent=G.installed.reduce((s,i)=>s+P[i].price,0);
  $("gBudget").textContent=`Budget ${money(O.budget).replace(".00","")}. Spent so far ${money(spent)}.`;
}
function toast(msg,kind){const t=$("gToast"); t.className="g-toast"+(msg?" show "+(kind||""):""); t.innerHTML=msg;}

// ---------- play ----------
function pick(card){
  if(G.phase!=="play"||G.busy) return;
  const st=G.steps[G.step];
  if(card.id===st.id){
    G.combo++; const mult=Math.min(5,G.combo); const pts=Math.round(100*mult*G.D.mult); G.score+=pts; SFX.good();
    G.installed.push(card.id); G.step++;
    card.el.classList.add("grab"); setTimeout(()=>card.el.remove(),250); G.cards=G.cards.filter(c=>c!==card);
    pop(`+${pts}`,card.el);
    toast(`${PRE[card.id]&&PRE[card.id].ready?`<img class="tphoto ${PRE[card.id].cut?"is-cut":"not-cut"}" src="${PRE[card.id].src}" alt="">`:""}<span><b>Nice!</b> ${esc(P[card.id].name.replace(" (inside the processor)",""))} installed.</span>`,"good");
    if(G.step>=G.steps.length){ finishOrder(); return; }
    buildPool(); G.cards.forEach(c=>{ if(P[c.id].cat!==G.steps[G.step].cat && c.id!==G.steps[G.step].id && Math.random()<0.5){ c.el.classList.add("leave"); c.el.disabled=true; setTimeout(()=>c.el.remove(),220); c.dead=true; } }); G.cards=G.cards.filter(c=>!c.dead);
    renderHud("neutral"); setMood("happy",900); drawPC(false);
  } else {
    const why=reasonWrong(card.id)||"That part does not fit this build.";
    G.combo=0; G.hearts--; SFX.bad();
    card.el.classList.add("wrong"); setTimeout(()=>card.el.remove(),400); G.cards=G.cards.filter(c=>c!==card);
    toast(`<b>Wrong part!</b> ${esc(why)}`,"bad"); G.paused=1.4;
    $("game").classList.add("hurt"); setTimeout(()=>$("game").classList.remove("hurt"),300);
    renderHud("neutral"); setMood("mad",1400);
    if(G.hearts<=0) endGame(false);
  }
}
function pop(text,el){const r=el.getBoundingClientRect(), g=$("game").getBoundingClientRect(); const d=document.createElement("div"); d.className="popup"; d.textContent=text; d.style.left=(r.left-g.left+r.width/2)+"px"; d.style.top=(r.top-g.top)+"px"; $("game").appendChild(d); setTimeout(()=>d.remove(),900);}
function finishOrder(){
  const O=order(); G.busy=true;
  const bonus=Math.round((200+Math.round(G.timeLeft)*10)*G.D.mult); G.score+=bonus; SFX.win();
  G.served.push({level:G.level+1,name:O.name,need:O.need,ok:true,pts:bonus,time:Math.round(G.D.time-G.timeLeft)});
  const heal=(G.level+1)%3===0&&G.hearts<HEARTS; if(heal) G.hearts++;
  renderHud("happy"); drawPC(true);
  toast(`<b>${esc(O.name)}'s PC boots up!</b> +${bonus}${heal?" and a heart back":""}.${G.level+1===ORDERS.length?" Shift complete. Overtime starts: it only gets faster.":""}`,"good");
  G.cards.forEach(c=>c.el.remove()); G.cards=[];
  setTimeout(()=>{ G.busy=false; if(G.phase!=="play") return; G.level++; startOrder(); },REDUCED?1200:2200);
}
function timeUp(){
  const O=order(); G.hearts--; G.combo=0; SFX.lose(); G.busy=true;
  G.served.push({level:G.level+1,name:O.name,need:O.need,ok:false,pts:0,time:G.D.time});
  renderHud("mad"); toast(`<b>${esc(O.name)} ran out of patience</b> and left the shop.`,"bad");
  G.cards.forEach(c=>c.el.remove()); G.cards=[];
  setTimeout(()=>{ G.busy=false; if(G.phase!=="play") return; if(G.hearts<=0){endGame(false);return;} G.level++; startOrder(); },1800);
}
function loop(t){
  G.raf=null; if(G.phase!=="play"||!G.visible) return;
  const dt=Math.min(0.05,(t-(G.last||t))/1000); G.last=t;
  if(!G.busy){
    const O=order();
    G.timeLeft-=dt; const pct=Math.max(0,G.timeLeft/G.D.time*100);
    $("gTime").style.width=pct+"%"; $("gTime").className=pct<25?"low":pct<50?"mid":"";
    const want=pct<25?"worried":"neutral"; if(G.mood!==want&&!G.moodHold){ G.mood=want; $("gFace").innerHTML=face(O.look,want); }
    if(G.timeLeft<=0){ timeUp(); }
    else if(G.paused>0){ G.paused-=dt; }
    else {
      const speed=G.D.speed*(window.innerWidth<600?0.75:1);
      G.cards.forEach(c=>{ c.x-=speed*dt; c.el.style.translate=`${c.x}px 0`; });  // `translate`, not `transform`: the tap animations use transform
      G.cards.filter(c=>c.x<-170).forEach(c=>c.el.remove()); G.cards=G.cards.filter(c=>c.x>=-170);
      G.spawnIn-=dt; if(G.spawnIn<=0){ spawn(); G.spawnIn=(window.innerWidth<600?150:168)/speed; }
    }
  }
  G.raf=requestAnimationFrame(loop);
}
function run(){ if(!G.raf&&G.phase==="play"&&G.visible){ G.last=0; G.raf=requestAnimationFrame(loop); } }
function show(which){ $("gTut").hidden=true; $("gStart").hidden=which!=="start"; $("gPlay").hidden=which!=="play"; $("gEnd").hidden=which!=="end"; }
function begin(){
  Object.assign(G,{phase:"play",level:0,step:0,hearts:HEARTS,score:0,combo:0,served:[],busy:false,queue:[]});
  G.lastFirst=queueFor(0); try{localStorage.setItem("tb_rush_first",String(G.lastFirst));}catch(_){}
  show("play"); startOrder(); run();
}
function endGame(won){
  G.phase="end"; if(G.raf) cancelAnimationFrame(G.raf); G.raf=null;
  const served=G.served.filter(s=>s.ok).length;
  if(G.score>G.best){ G.best=G.score; try{localStorage.setItem("tb_rush_best",String(G.best));}catch(_){} }
  const reached=G.level+1;
  $("gEndTitle").textContent=reached>ORDERS.length?"OVERTIME HERO":served>=ORDERS.length?"SHIFT COMPLETE":"SHIFT OVER";
  $("gEndSub").textContent=`You reached level ${reached} and built ${served} ${served===1?"PC":"PCs"} that passed every compatibility check.${reached>ORDERS.length?" Overtime belts run up to 3 times faster than level 1.":" Every wrong part told you why, so you will be faster next shift."}`;
  $("gFinal").textContent=G.score; $("gBest").textContent=G.best;
  $("gRank").textContent=G.score>=15000?"Master Builder":G.score>=10000?"Pro Builder":G.score>=5000?"Shop Tech":G.score>=2000?"Apprentice":"Rookie";
  $("gTable").innerHTML=`<thead><tr><th>Level</th><th>Customer</th><th>Wanted</th><th>Result</th><th>Bonus</th></tr></thead><tbody>${G.served.map(r=>`<tr><td class="mono">${r.level}</td><td>${esc(r.name)}</td><td>${esc(r.need)}</td><td>${r.ok?`<span class="pill good">Built in ${r.time}s</span>`:`<span class="pill bad">Walked out</span>`}</td><td class="mono">${r.pts}</td></tr>`).join("")}</tbody>`;
  won?SFX.win():SFX.lose();
  show("end");
}
// ---------- How to play: a five-step tour, opened from the start and end screens ----------
const TUT_BOX=(x,y,w,h,fill,stroke,r)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r||8}" fill="${fill}" stroke="${stroke||"none"}" stroke-width="2"/>`;
const TUT_TXT=(x,y,t,fill,size,weight,anchor)=>`<text x="${x}" y="${y}" fill="${fill||"#f5f4ff"}" font-size="${size||13}" font-weight="${weight||500}" text-anchor="${anchor||"start"}" font-family="Archivo,system-ui,sans-serif">${t}</text>`;
const TUT_CARD=(x,label,price,state)=>TUT_BOX(x,40,92,78,"#141244",state==="right"?"#f0c04a":state==="wrong"?"#f08573":"#2b2a6e",10)
  +TUT_BOX(x+26,52,40,28,state==="wrong"?"#3a1630":"#4a3ae0","none",4)+TUT_BOX(x+34,58,24,16,state==="wrong"?"#f08573":"#a394ff","none",2)
  +TUT_TXT(x+46,98,label,"#f5f4ff",11,700,"middle")+TUT_TXT(x+46,111,price,"#a9a8d2",10,500,"middle");
const TUT_HEART=(x,on)=>`<path transform="translate(${x} 0)" d="M12 30 1 19a6.5 6.5 0 0 1 11-7 6.5 6.5 0 0 1 11 7z" fill="${on?"#ff5d8f":"#2b2a6e"}"/>`;
const TUT=[
  {title:"Read the order",
   text:"Each customer tells you what PC they need and how much they can spend. The list shows every part in the order you install them. The gold one, next to <b>Needs now</b>, is the only part you're looking for.",
   art:`<svg viewBox="0 0 360 150">${TUT_BOX(8,10,200,46,"#141244","#2b2a6e",12)}${TUT_TXT(20,30,"I need a 1080p gaming PC.",null,13,600)}${TUT_TXT(20,47,"Budget $1,100","#a9a8d2",12)}
     ${TUT_TXT(8,78,"Needs now:","#f5f4ff",13)}${TUT_TXT(90,78,"COOLER","#f0c04a",13,800)}
     ${TUT_BOX(8,88,96,22,"#1c1460","#5b3fe0",6)}${TUT_TXT(16,103,"Processor","#f5f4ff",11,600)}${TUT_BOX(110,88,96,22,"none","#f0c04a",6)}${TUT_TXT(118,103,"Cooler","#f5f4ff",11,800)}
     ${TUT_BOX(8,116,96,22,"none","#2b2a6e",6)}${TUT_TXT(16,131,"Motherboard","#a9a8d2",11)}${TUT_BOX(110,116,96,22,"none","#2b2a6e",6)}${TUT_TXT(118,131,"Memory","#a9a8d2",11)}
     ${TUT_BOX(226,24,124,110,"#0d0e1a","#2c2f4a",10)}${TUT_BOX(244,44,46,40,"#4a3ae0","none",4)}${TUT_BOX(252,52,30,24,"#a394ff","none",3)}${TUT_BOX(300,44,32,70,"none","#f0c04a",6)}${TUT_TXT(316,84,"?","#f0c04a",20,800,"middle")}</svg>`},
  {title:"Tap the right part on the belt",
   text:"Parts slide across the belt from right to left. Tap the one that matches <b>Needs now</b>. Every correct part fills the next slot in the PC. If the right one slides past, don't panic: another one comes along.",
   art:`<svg viewBox="0 0 360 150">${TUT_BOX(0,28,360,102,"#0a0a2e","#2b2a6e",12)}${TUT_CARD(18,"Stock fan","Free")}${TUT_CARD(134,"Tower cooler","$35","right")}${TUT_CARD(250,"Memory 16GB","$45")}
     <circle cx="180" cy="66" r="22" fill="none" stroke="#f0c04a" stroke-width="3" opacity=".7"/><circle cx="198" cy="76" r="8" fill="#f5f4ff" stroke="#05041a" stroke-width="2"/>
     <path d="M210 14H150m0 0 8-6m-8 6 8 6" stroke="#a9a8d2" stroke-width="2.5" fill="none" stroke-linecap="round"/>${TUT_TXT(220,18,"belt moves this way","#a9a8d2",11)}</svg>`},
  {title:"Watch out for decoys",
   text:"Some parts look close but are wrong: the wrong kind of part, a socket that doesn't fit, too slow for the job, or over the customer's budget. Tap one and you lose a heart and your combo, but the game tells you exactly why, so you learn real PC building as you play.",
   art:`<svg viewBox="0 0 360 150">${TUT_CARD(14,"Big GPU","$599","wrong")}<path d="M44 52l32 30M76 52l-32 30" stroke="#f08573" stroke-width="4" stroke-linecap="round"/>
     ${TUT_BOX(124,40,228,78,"#05041a","#f08573",10)}${TUT_TXT(138,64,"Wrong part!","#f08573",14,800)}${TUT_TXT(138,84,"Too expensive. It would put",null,12)}${TUT_TXT(138,100,"the PC $250 over budget.",null,12)}</svg>`},
  {title:"Beat the clock, keep your hearts",
   text:"The bar under the customer is their patience. If it runs out, they walk out and you lose a heart. You start with 3 hearts, and losing all 3 ends your shift. Finish every third customer and you get a lost heart back.",
   art:`<svg viewBox="0 0 360 150"><g transform="translate(118 18)">${TUT_HEART(0,true)}${TUT_HEART(44,true)}${TUT_HEART(88,false)}</g>
     ${TUT_BOX(20,74,320,16,"#141244","#2b2a6e",8)}${TUT_BOX(20,74,96,16,"#f08573","none",8)}${TUT_TXT(180,124,"Green, then orange, then red as time runs out","#a9a8d2",14,500,"middle")}</svg>`},
  {title:"Score big, then go faster",
   text:"Each right part scores 100 points times your combo (up to x5) and goes up with each level. Finishing early adds a time bonus. Every customer is a new level with a faster belt and less time. After all 6 customers, Overtime keeps going until your hearts run out.",
   art:`<svg viewBox="0 0 360 150">${TUT_TXT(20,54,"+100","#5fd08a",26,900)}${TUT_TXT(104,54,"+200","#5fd08a",26,900)}${TUT_TXT(188,54,"+300","#5fd08a",26,900)}${TUT_BOX(276,30,72,30,"#1c1460","#f0c04a",15)}${TUT_TXT(312,51,"x3","#f0c04a",15,900,"middle")}
     ${[0,1,2,3,4,5].map(i=>TUT_BOX(20+i*56,118-(i+1)*9,44,(i+1)*9,i<5?"#4a3ae0":"#f08573","none",3)).join("")}${TUT_TXT(20,142,"Level 1","#a9a8d2",13)}${TUT_TXT(344,142,"Overtime","#f08573",13,700,"end")}</svg>`},
];
let tutStep=0, tutFrom="start";
function tutShow(i){
  tutStep=Math.max(0,Math.min(TUT.length-1,i)); const t=TUT[tutStep];
  $("gTutCount").textContent=`Step ${tutStep+1} of ${TUT.length}`;
  $("gTutTitle").textContent=t.title; $("gTutText").innerHTML=t.text; $("gTutArt").innerHTML=t.art;
  $("gTutDots").innerHTML=TUT.map((_,k)=>`<span class="${k===tutStep?"on":""}"></span>`).join("");
  $("gTutBack").disabled=tutStep===0;
  $("gTutNext").textContent=tutStep===TUT.length-1?"Start shift":"Next";
}
function tutOpen(){ tutFrom=G.phase==="end"?"end":"start"; $("gStart").hidden=true; $("gEnd").hidden=true; $("gTut").hidden=false; tutShow(0); $("gTutTitle").focus(); try{localStorage.setItem("tb_rush_tut","1");}catch(_){} }
function tutClose(play){ $("gTut").hidden=true; if(play){ begin(); return; } show(tutFrom); }
$("gHow").onclick=tutOpen; $("gHow2").onclick=tutOpen;
$("gTutBack").onclick=()=>tutShow(tutStep-1);
$("gTutNext").onclick=()=>{ if(tutStep===TUT.length-1) tutClose(true); else tutShow(tutStep+1); };
$("gTutSkip").onclick=()=>tutClose(false);
$("gTut").addEventListener("keydown",e=>{ if(e.key==="ArrowRight"&&tutStep<TUT.length-1) tutShow(tutStep+1); else if(e.key==="ArrowLeft") tutShow(tutStep-1); else if(e.key==="Escape") tutClose(false); });
// First-time players: point them at the tour.
try{ if(!localStorage.getItem("tb_rush_tut")&&!G.best) $("gHow").classList.add("nudge"); }catch(_){}
function muteLabel(){ $("gMute").textContent="Sound: "+(G.muted?"off":"on"); }
$("gBegin").onclick=begin; $("gAgain").onclick=begin;
$("gMute").onclick=()=>{G.muted=!G.muted; try{localStorage.setItem("tb_rush_mute",G.muted?"1":"0");}catch(_){} muteLabel(); if(!G.muted) SFX.good();};
$("gBelt").addEventListener("click",e=>{const el=e.target.closest(".bcard"); if(!el) return; const c=G.cards.find(x=>x.el===el); if(c) pick(c);});
muteLabel();
$("gBestStart").textContent=G.best?`Best score: ${G.best}`:"";
// start-screen art: a finished, glowing PC
window.BuildRush={onRoute(v){ G.visible=v; if(v){ preload(Object.keys(P)); run(); } }, _state:G, _orders:ORDERS, _pick:id=>{const c=G.cards.find(x=>x.id===id); if(c) pick(c); return !!c;}, _reason:reasonWrong, _spawnNow:()=>{spawn();}, _face:face, _tut:TUT, _begin:begin, _pre:PRE, _cards:()=>G.cards};
if(window.TBApp) window.TBApp.route();
})();
