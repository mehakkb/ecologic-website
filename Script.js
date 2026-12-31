const DEPTS={sanitation:"Sanitation Department",water:"Water Supply Department",roads:"Roads & Infrastructure Department",electricity:"Electricity Department"};
const CATN={sanitation:"Sanitation",water:"Water supply",roads:"Roads & transport",electricity:"Electricity"};
const ICON={sanitation:"🗑️",water:"💧",roads:"🛣️",electricity:"💡"};
const WARDS=["Ward 1 – Devaraja","Ward 2 – Lakshmipuram","Ward 3 – Vijayanagar","Ward 4 – Kuvempunagar","Ward 5 – Jayanagar"];
const STAT=["Submitted","Assigned","In progress","Resolved"];
const STOP=new Set("a an the is are was were be been it its this that these those at on in of for to and or but with near by from my our there very has have had i we you they very please also just so as".split(" "));
const W={
sanitation:{garbage:4,trash:4,waste:3,dump:3,dumping:3,litter:3,smell:3,stink:3,stinking:3,bin:3,dustbin:4,rubbish:4,drain:3,drains:3,drainage:3,sewage:3,sewer:3,clogged:3,clog:3,filth:3,dirty:2,unhygienic:3,hygiene:3,toilet:3,mosquito:2,overflowing:1,overflow:1,blocked:1},
water:{water:2,leak:4,leakage:4,leaking:4,pipe:4,pipeline:4,tap:3,supply:2,shortage:3,burst:3,contaminated:3,muddy:2,tank:2,borewell:3,meter:1,drinking:2},
roads:{pothole:5,potholes:5,road:2,roads:2,crack:2,cracks:2,traffic:3,signal:3,signals:3,footpath:3,pavement:3,asphalt:3,bridge:2,breaker:2,divider:2,accident:2,damaged:1,waterlogged:2,tarmac:3},
electricity:{streetlight:5,streetlights:5,light:2,lights:2,lamp:3,wire:4,wires:4,wiring:4,electric:3,electricity:4,pole:3,transformer:5,power:2,outage:3,sparking:4,spark:4,shock:3,cable:2,dark:2,bulb:3,voltage:2,current:1}};
const URGENT=/danger|sparking|spark|shock|accident|burst|exposed|urgent|hazard|fire|child/i;
function clean(t){return t.toLowerCase().replace(/[^a-z0-9\s]/g," ").split(/\s+/).filter(w=>w&&!STOP.has(w))}
function classify(t){const tok=clean(t),s={};let tot=0;
for(const c in W){s[c]=0;tok.forEach(w=>{if(W[c][w])s[c]+=W[c][w]});tot+=s[c]}
if(!tot)return{cat:null,conf:0,tok};
const top=Object.keys(s).sort((a,b)=>s[b]-s[a])[0];
const conf=Math.min(.99,(s[top]/tot)*.6+Math.min(s[top],8)/8*.4);
return{cat:top,conf,tok}}
const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=id=>document.getElementById(id);
let mem=null;
function load(){try{const r=localStorage.getItem("ecologic.v1");if(r)return JSON.parse(r)}catch(e){}return mem}
function save(d){mem=d;try{localStorage.setItem("ecologic.v1",JSON.stringify(d))}catch(e){try{d.forEach(x=>x.img=null);localStorage.setItem("ecologic.v1",JSON.stringify(d))}catch(e2){}}}
function seed(){const now=Date.now(),H=36e5;
const mk=(i,n,t,w,st,ago)=>{const r=classify(t);return{id:"ECO-"+i,name:n,text:t,cat:r.cat,conf:r.conf,dept:DEPTS[r.cat],ward:w,addr:"",img:null,status:st,pr:URGENT.test(t)?"High":"Normal",hist:STAT.slice(0,STAT.indexOf(st)+1).map((s,k)=>({s,t:now-ago*H+k*H*3}))}};
return[mk(1001,"Ravi","Garbage overflowing from the dustbin near the market, bad smell",WARDS[0],"Resolved",48),
mk(1002,"Meena","Large pothole on the main road causing accidents",WARDS[2],"In progress",30),
mk(1003,"Imran","Streetlight not working, whole lane is dark",WARDS[3],"Assigned",20),
mk(1004,"Sneha","Water pipeline leaking and tap supply shortage since morning",WARDS[1],"Submitted",5),
mk(1005,"Arun","Exposed wires sparking near the transformer, danger",WARDS[4],"Assigned",3)]}
let DB=load();if(!DB||!DB.length){DB=seed();save(DB)}
function toast(m){const t=$("toast");t.textContent=m;t.classList.add("on");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("on"),3200)}
const fmt=t=>new Date(t).toLocaleString([], {day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});

/* routing */
const VIEWS=["home","report","track","staff","ai"];
function route(){let h=location.hash.slice(1);if(!VIEWS.includes(h))h="home";
VIEWS.forEach(v=>$("v-"+v).classList.toggle("show",v===h));
document.querySelectorAll("#nav a").forEach(a=>a.classList.toggle("on",a.getAttribute("href")==="#"+h));
if(h==="home")homeStats();if(h==="staff")dash();if(h==="ai")metrics();window.scrollTo(0,0)}
addEventListener("hashchange",route);

/* home */
function count(el,to){let n=0;const st=Math.max(1,Math.ceil(to/30));const iv=setInterval(()=>{n=Math.min(to,n+st);el.textContent=n;if(n>=to)clearInterval(iv)},30)}
function homeStats(){const tot=DB.length,res=DB.filter(x=>x.status==="Resolved").length,pct=tot?Math.round(res/tot*100):0;
$("homeStats").innerHTML=`<div class="card stat"><b data-n="${tot}">0</b>Complaints reported</div><div class="card stat"><b data-n="${res}">0</b>Resolved</div><div class="card stat"><b data-n="${pct}">0</b>% resolution rate</div><div class="card stat"><b data-n="4">0</b>Departments connected</div>`;
document.querySelectorAll("#homeStats b").forEach(b=>count(b,+b.dataset.n))}

/* report */
$("ward").innerHTML=WARDS.map(w=>`<option>${w}</option>`).join("");
let geo=null,imgData=null;
$("text").addEventListener("input",()=>{const v=$("text").value.trim(),p=$("pred");
if(v.length<4){p.innerHTML='<h3>Live AI prediction</h3><p class="muted">Start typing your description. The model will predict the issue type and department here.</p>';return}
const r=classify(v);
if(!r.cat){p.innerHTML='<h3>Live AI prediction</h3><p>No known civic keywords yet. Add details such as “garbage”, “pothole”, “leak” or “streetlight”.</p>';return}
p.innerHTML=`<h3>Live AI prediction</h3><div class="ico">${ICON[r.cat]}</div><p><span class="chip c-${r.cat}">${CATN[r.cat]}</span></p><p class="muted">Routed to</p><b>${DEPTS[r.cat]}</b><div class="meter"><i style="width:${Math.round(r.conf*100)}%"></i></div><p class="muted">Confidence ${Math.round(r.conf*100)}%${URGENT.test(v)?" · flagged high priority":""}</p><p class="muted">Keywords: ${esc(r.tok.filter(w=>Object.values(W).some(c=>c[w])).join(", "))}</p>`})
$("gps").onclick=()=>{if(!navigator.geolocation){$("gpsOut").textContent="GPS not supported on this device";return}
$("gpsOut").textContent="Locating…";
navigator.geolocation.getCurrentPosition(p=>{geo={lat:+p.coords.latitude.toFixed(5),lng:+p.coords.longitude.toFixed(5)};
$("gpsOut").innerHTML=`✔ ${geo.lat}, ${geo.lng} · <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=${geo.lat}&mlon=${geo.lng}#map=17/${geo.lat}/${geo.lng}">view map</a>`},
()=>{$("gpsOut").textContent="Permission denied. Enter the street or landmark instead."},{timeout:10000})};
$("img").onchange=e=>{const f=e.target.files[0];imgData=null;$("prev").style.display="none";if(!f)return;
const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,480/Math.max(im.width,im.height)),c=document.createElement("canvas");
c.width=im.width*k;c.height=im.height*k;c.getContext("2d").drawImage(im,0,0,c.width,c.height);imgData=c.toDataURL("image/jpeg",.6);$("prev").src=imgData;$("prev").style.display="block"};
im.onerror=()=>{$("err").textContent="That file is not a valid image."};im.src=rd.result};rd.readAsDataURL(f)};
$("form").onsubmit=e=>{e.preventDefault();const text=$("text").value.trim(),name=$("name").value.trim(),err=$("err");err.textContent="";
if(!name){err.textContent="Enter your name.";return}
if(text.split(/\s+/).length<4){err.textContent="Describe the issue in at least 4 words.";return}
if(!geo&&!$("addr").value.trim()){err.textContent="Share your GPS location or enter a street or landmark.";return}
const key=clean(text).join(" ");
if(DB.some(x=>x.ward===$("ward").value&&clean(x.text).join(" ")===key)){err.textContent="A matching complaint already exists for this ward. Track it instead.";return}
const r=classify(text),id="ECO-"+(Math.max(1000,...DB.map(x=>+x.id.slice(4)))+1);
DB.unshift({id,name,text,cat:r.cat,conf:r.conf,dept:r.cat?DEPTS[r.cat]:"Manual Review Desk",ward:$("ward").value,addr:$("addr").value.trim(),geo,img:imgData,status:"Submitted",pr:URGENT.test(text)?"High":"Normal",hist:[{s:"Submitted",t:Date.now()}]});
save(DB);$("form").reset();$("prev").style.display="none";$("gpsOut").textContent="Not shared";geo=imgData=null;$("text").dispatchEvent(new Event("input"));
$("tid").value=id;toast("Submitted! Your complaint ID is "+id);location.hash="track";setTimeout(()=>$("tform").requestSubmit(),50)};

/* track */
function steps(s){const i=STAT.indexOf(s);return`<div class="steps">${STAT.map((x,k)=>`<div class="step ${k<=i?"done":""}">${x}</div>`).join("")}</div>`}
$("tform").onsubmit=e=>{e.preventDefault();const id=$("tid").value.trim().toUpperCase(),x=DB.find(d=>d.id===id),o=$("tout");
if(!x){o.innerHTML='<div class="card">No complaint found with that ID. Check the ID and try again.</div>';return}
o.innerHTML=`<div class="card"><div class="item">${x.img?`<img src="${x.img}" alt="Complaint photo">`:`<div class="ph">${x.cat?ICON[x.cat]:"❓"}</div>`}<div><h3>${esc(x.id)}</h3><p>${esc(x.text)}</p><span class="chip">${x.cat?CATN[x.cat]:"Needs review"}</span> <span class="chip">${esc(x.ward)}</span> <span class="chip">${x.pr} priority</span></div></div>
<p class="muted">Assigned to <b>${esc(x.dept)}</b></p>${steps(x.status)}<h3>History</h3>${x.hist.map(h=>`<p class="muted">${fmt(h.t)} – ${h.s}</p>`).join("")}</div>`};

/* staff */
let authed=false;try{authed=sessionStorage.getItem("eco.auth")==="1"}catch(e){}
$("lform").onsubmit=e=>{e.preventDefault();if($("u").value.trim()==="staff"&&$("p").value==="ecologic123"){authed=true;try{sessionStorage.setItem("eco.auth","1")}catch(e){}dash()}else $("lerr").textContent="Incorrect username or password."};
$("logout").onclick=()=>{authed=false;try{sessionStorage.removeItem("eco.auth")}catch(e){}dash()};
$("fd").innerHTML='<option value="">All departments</option>'+Object.keys(DEPTS).map(k=>`<option value="${k}">${DEPTS[k]}</option>`).join("")+'<option value="none">Manual review</option>';
$("fs").innerHTML='<option value="">All statuses</option>'+STAT.map(s=>`<option>${s}</option>`).join("");
["fd","fs","fp"].forEach(i=>$(i).onchange=list);
function dash(){$("login").style.display=authed?"none":"block";$("dash").style.display=authed?"block":"none";if(authed){kpis();list()}}
function kpis(){const c=s=>DB.filter(x=>x.status===s).length;
$("kpis").innerHTML=[["Total",DB.length],["Open",DB.length-c("Resolved")],["In progress",c("In progress")],["High priority",DB.filter(x=>x.pr==="High"&&x.status!=="Resolved").length]].map(k=>`<div class="card stat"><b>${k[1]}</b>${k[0]}</div>`).join("");
const mx=Math.max(1,...Object.keys(DEPTS).map(k=>DB.filter(x=>x.cat===k).length));
$("bars").innerHTML="<h3>Complaints by department</h3>"+Object.keys(DEPTS).map(k=>{const n=DB.filter(x=>x.cat===k).length;return`<div class="r"><span>${CATN[k]}</span><div class="t"><i data-w="${n/mx*100}"></i></div><b>${n}</b></div>`}).join("");
requestAnimationFrame(()=>setTimeout(()=>document.querySelectorAll("#bars i").forEach(i=>i.style.width=i.dataset.w+"%"),30))}
function list(){const d=$("fd").value,s=$("fs").value,p=$("fp").value;
const rows=DB.filter(x=>(!d||(d==="none"?!x.cat:x.cat===d))&&(!s||x.status===s)&&(!p||x.pr===p));
$("list").innerHTML=rows.length?rows.map(x=>`<div class="card"><div class="item">${x.img?`<img src="${x.img}" alt="Complaint photo">`:`<div class="ph">${x.cat?ICON[x.cat]:"❓"}</div>`}<div><b>${esc(x.id)}</b> <span class="chip">${x.pr}</span><p style="margin:.3em 0">${esc(x.text)}</p><span class="muted">${esc(x.ward)}${x.addr?" · "+esc(x.addr):""}${x.geo?` · <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=${x.geo.lat}&mlon=${x.geo.lng}#map=17/${x.geo.lat}/${x.geo.lng}">map</a>`:""}</span></div></div>
<p class="muted">AI: ${x.cat?CATN[x.cat]+" ("+Math.round(x.conf*100)+"%)":"unclassified"} → <b>${esc(x.dept)}</b></p>
<label>Department</label><select data-id="${x.id}" data-k="dept">${Object.keys(DEPTS).map(k=>`<option value="${k}" ${x.cat===k?"selected":""}>${DEPTS[k]}</option>`).join("")}${x.cat?"":'<option selected>Manual Review Desk</option>'}</select>
<label>Status</label><select data-id="${x.id}" data-k="status">${STAT.map(t=>`<option ${t===x.status?"selected":""}>${t}</option>`).join("")}</select></div>`).join(""):'<div class="card">No complaints match these filters.</div>';
$("list").querySelectorAll("select").forEach(el=>el.onchange=()=>{const x=DB.find(d=>d.id===el.dataset.id);
if(el.dataset.k==="status"){x.status=el.value;x.hist.push({s:el.value,t:Date.now()})}else{x.cat=el.value;x.dept=DEPTS[el.value]}
save(DB);toast(x.id+" updated");kpis();list()})}

/* metrics */
const TEST=[["Garbage dumped on the roadside and the smell is terrible","sanitation"],["Dustbin overflowing near the school","sanitation"],["Sewage from blocked drains in our street","sanitation"],["Rubbish piled up and mosquito problem","sanitation"],
["Water pipeline burst and leaking onto the street","water"],["No tap water supply since two days, shortage","water"],["Muddy contaminated drinking water from the tap","water"],["Borewell pipe leak near the water tank","water"],
["Huge pothole on the main road","roads"],["Traffic signal not working at the junction","roads"],["Footpath pavement broken and cracks on asphalt","roads"],["Damaged speed breaker causing accidents","roads"],
["Streetlight not working and the lane is dark","electricity"],["Exposed wires sparking on the electric pole","electricity"],["Transformer making noise and power outage","electricity"],["Lamp bulb fused near the park","electricity"]];
function metrics(){const cs=Object.keys(DEPTS);let ok=0;const m={};cs.forEach(c=>m[c]={tp:0,fp:0,fn:0});
TEST.forEach(([t,y])=>{const p=classify(t).cat;if(p===y){ok++;m[y].tp++}else{if(p)m[p].fp++;m[y].fn++}});
let F=0;const rows=cs.map(c=>{const{tp,fp,fn}=m[c],P=tp/(tp+fp||1),R=tp/(tp+fn||1),f=P+R?2*P*R/(P+R):0;F+=f;return`<tr><td>${CATN[c]}</td><td>${P.toFixed(2)}</td><td>${R.toFixed(2)}</td><td>${f.toFixed(2)}</td></tr>`}).join("");
$("metrics").innerHTML=`<p><b>Accuracy: ${(ok/TEST.length*100).toFixed(1)}%</b> (${ok}/${TEST.length}) · Macro F1: ${(F/4).toFixed(2)}</p><div class="tbl"><table><tr><th>Category</th><th>Precision</th><th>Recall</th><th>F1-score</th></tr>${rows}</table></div><p class="muted">Computed live in your browser from 16 labelled sample complaints.</p>`}
route();
