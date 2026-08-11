import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";
import {
  getDatabase,
  ref,
  set,
  update,
  push,
  onValue,
  onDisconnect,
  remove,
  serverTimestamp,
  get
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCuVyNbd105a-SW_kb7NGNFbf4sYxVrmXI",
  authDomain: "sacks-prime-analyzer.firebaseapp.com",
  databaseURL: "https://sacks-prime-analyzer-default-rtdb.asia-southeast1.firebasedatabase.app/",
  projectId: "sacks-prime-analyzer",
  storageBucket: "sacks-prime-analyzer.firebasestorage.app",
  messagingSenderId: "177114075419",
  appId: "1:177114075419:web:b2f2b598561adb16ee83be"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getDatabase(firebaseApp);


"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const canvas=$("#canvas"), ctx=canvas.getContext("2d",{alpha:false}), stage=document.querySelector(".stage");

const state={
 maxN:100000,prime:null,x:null,y:null,scale:1,panX:0,panY:0,dpr:1,dirty:true,
 selectedN:null,formulas:[{a:3,b:1,enabled:true,selected:false},{a:17,b:17,enabled:true,selected:false}],
 comparisonSets:[], ranked:[],rankSelected:new Set(),worker:null,lastFrame:performance.now(),fps:0,
 firebaseUser:null,
 roomId:null,
 roomUnsub:null,
 membersUnsub:null,
 activitiesUnsub:null,
 chatUnsub:null,
 syncingRemote:false
};

const palette=["#f97316","#22c55e","#3b82f6","#a855f7","#eab308","#ec4899","#14b8a6","#8b5cf6","#84cc16","#06b6d4"];

function formulaText(a,b){
 let s="n²";
 if(a>0)s+=` + ${a}n`; else if(a<0)s+=` - ${Math.abs(a)}n`;
 if(b>0)s+=` + ${b}`; else if(b<0)s+=` - ${Math.abs(b)}`;
 return s;
}
const disc=(a,b)=>a*a-4*b;

function sieve(n){
 const p=new Uint8Array(n+1); p.fill(1,2);
 for(let i=2;i*i<=n;i++) if(p[i]) for(let j=i*i;j<=n;j+=i) p[j]=0;
 return p;
}
function coords(n){
 const x=new Float32Array(n+1),y=new Float32Array(n+1);
 for(let v=1;v<=n;v++){
   const r=Math.sqrt(v),a=2*Math.PI*r;
   x[v]=r*Math.cos(a); y[v]=r*Math.sin(a);
 }
 return {x,y};
}
function curveValues(a,b){
 const bound=Math.floor(Math.sqrt(state.maxN))+Math.abs(a)+10;
 const vals=[],nvals=[],seen=new Set();
 for(let n=-bound;n<=bound;n++){
   const v=n*n+a*n+b;
   if(v>=2&&v<=state.maxN&&state.prime[v]&&!seen.has(v)){seen.add(v);vals.push(v);nvals.push(n)}
 }
 const idx=vals.map((_,i)=>i).sort((i,j)=>vals[i]-vals[j]);
 return {values:idx.map(i=>vals[i]),nvals:idx.map(i=>nvals[i])};
}
function resize(){
 const dpr=Math.min(devicePixelRatio||1,2),r=stage.getBoundingClientRect();
 canvas.width=Math.max(1,Math.floor(r.width*dpr));canvas.height=Math.max(1,Math.floor(r.height*dpr));
 state.dpr=dpr;state.dirty=true;
}
new ResizeObserver(resize).observe(stage);

function fit(){
 const radius=Math.sqrt(state.maxN)*1.08,w=canvas.width/state.dpr,h=canvas.height/state.dpr;
 state.scale=Math.min(w,h)/(2*radius);state.panX=0;state.panY=0;state.dirty=true;
}
function ws(x,y){
 const w=canvas.width/state.dpr,h=canvas.height/state.dpr;
 return [w/2+state.panX+x*state.scale,h/2+state.panY-y*state.scale];
}
function sw(sx,sy){
 const w=canvas.width/state.dpr,h=canvas.height/state.dpr;
 return [(sx-w/2-state.panX)/state.scale,-(sy-h/2-state.panY)/state.scale];
}
function dot(x,y,r,fill,stroke){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()}
}

function generate(){
 state.maxN=Math.max(100,Math.min(1000000,+$("#maxN").value||100000));
 $("#maxN").value=state.maxN;
 state.prime=sieve(state.maxN);
 const c=coords(state.maxN);state.x=c.x;state.y=c.y;
 fit();refreshFormulaList();updateSingleInfo();state.dirty=true;
 $("#hudPoints").textContent=`點數 ${state.maxN.toLocaleString()}`;
}
function updateSingleInfo(){
 if(!state.prime)return;
 const a=+$("#singleA").value||0,b=+$("#singleB").value||0,cv=curveValues(a,b);
 $("#singleInfo").textContent=`公式：${formulaText(a,b)}
D = ${disc(a,b)}
質數點數：${cv.values.length}
${cv.values.slice(0,120).join(", ")}`;
}
function render(){
 const now=performance.now(),dt=now-state.lastFrame;state.lastFrame=now;
 state.fps=state.fps*.9+(1000/Math.max(1,dt))*.1;$("#hudFps").textContent=`FPS ${state.fps.toFixed(0)}`;
 if(state.dirty&&state.x){
  state.dirty=false;ctx.setTransform(state.dpr,0,0,state.dpr,0,0);
  const w=canvas.width/state.dpr,h=canvas.height/state.dpr;
  ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);
  const [ox,oy]=ws(0,0);ctx.strokeStyle="#cbd5e1";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,oy);ctx.lineTo(w,oy);ctx.moveTo(ox,0);ctx.lineTo(ox,h);ctx.stroke();

  if($("#showAll").checked){
    ctx.fillStyle="#64748b";ctx.globalAlpha=.18;
    for(let v=1;v<=state.maxN;v++){const [sx,sy]=ws(state.x[v],state.y[v]);if(sx>=0&&sx<=w&&sy>=0&&sy<=h)ctx.fillRect(sx,sy,1.4,1.4)}
    ctx.globalAlpha=1;
  }
  if($("#showPrimes").checked){
    ctx.fillStyle="#ef4444";ctx.globalAlpha=.6;
    for(let v=2;v<=state.maxN;v++)if(state.prime[v]){const [sx,sy]=ws(state.x[v],state.y[v]);if(sx>=0&&sx<=w&&sy>=0&&sy<=h)ctx.fillRect(sx-1.3,sy-1.3,2.6,2.6)}
    ctx.globalAlpha=1;
  }
  if($("#showSingle").checked){
    const cv=curveValues(+$("#singleA").value||0,+$("#singleB").value||0);
    for(const v of cv.values){const [sx,sy]=ws(state.x[v],state.y[v]);dot(sx,sy,4.5,"#f97316","#111827")}
  }
  if(state.comparisonSets.length){
    const counts=new Map();
    state.comparisonSets.forEach(s=>s.values.forEach(v=>counts.set(v,(counts.get(v)||0)+1)));
    state.comparisonSets.forEach((s,i)=>s.values.forEach(v=>{const [sx,sy]=ws(state.x[v],state.y[v]);dot(sx,sy,4.2,palette[i%palette.length])}));
    for(const [v,c] of counts)if(c>=2){const [sx,sy]=ws(state.x[v],state.y[v]);dot(sx,sy,6,null,"#111827")}
  }
  if(state.selectedN){const [sx,sy]=ws(state.x[state.selectedN],state.y[state.selectedN]);dot(sx,sy,8,null,"#000")}
 }
 requestAnimationFrame(render);
}

function refreshFormulaList(){
 const box=$("#formulaList");box.innerHTML="";
 const groups={};state.formulas.forEach(f=>groups[disc(f.a,f.b)]=(groups[disc(f.a,f.b)]||0)+1);
 state.formulas.forEach((f,i)=>{
  const row=document.createElement("div");row.className="formula"+(f.selected?" selected":"");
  const count=state.prime?curveValues(f.a,f.b).values.length:"";
  row.innerHTML=`<input class="fenable" data-i="${i}" type="checkbox" ${f.enabled?"checked":""}><div>${formulaText(f.a,f.b)}</div><div>D=${disc(f.a,f.b)}</div><div>${count}</div>`;
  row.title=groups[disc(f.a,f.b)]>1?"同曲線群":"獨立曲線";
  row.onclick=e=>{if(e.target.classList.contains("fenable"))return;f.selected=!f.selected;refreshFormulaList()};
  box.appendChild(row);
 });
 $$(".fenable").forEach(x=>x.onchange=e=>{state.formulas[+e.target.dataset.i].enabled=e.target.checked;syncLocalFormulasToRoom("切換公式顯示")});
}

function compareSelected(){
 const enabled=state.formulas.filter(f=>f.enabled);
 state.comparisonSets=enabled.map(f=>({f,values:curveValues(f.a,f.b).values}));
 const sets=state.comparisonSets.map(x=>new Set(x.values));
 let lines=[`比較範圍：1 ～ ${state.maxN.toLocaleString()}`,`選取公式：${enabled.length} 條`,""];
 state.comparisonSets.forEach((x,i)=>{
   const other=new Set();sets.forEach((s,j)=>{if(i!==j)s.forEach(v=>other.add(v))});
   const unique=x.values.filter(v=>!other.has(v)),overlap=x.values.filter(v=>other.has(v));
   const same=enabled.filter((f,j)=>j!==i&&disc(f.a,f.b)===disc(x.f.a,x.f.b)).map(f=>formulaText(f.a,f.b));
   lines.push(`[${i+1}] ${formulaText(x.f.a,x.f.b)}`,`D=${disc(x.f.a,x.f.b)}  質數=${x.values.length}  獨有=${unique.length}  重疊=${overlap.length}`,`同一 Sacks 曲線：${same.length?same.join(", "):"無"}`,"");
 });
 $("#compareInfo").textContent=lines.join("\n");state.dirty=true;
}

function locate(v){
 v=Math.max(1,Math.min(state.maxN,Math.round(v)));state.selectedN=v;
 const w=canvas.width/state.dpr,h=canvas.height/state.dpr;
 state.scale=Math.max(state.scale,Math.min(w,h)/(Math.max(5,Math.sqrt(v)*.14)));
 state.panX=-state.x[v]*state.scale;state.panY=state.y[v]*state.scale;state.dirty=true;
 $("#singleInfo").textContent=`數值：${v}
是否質數：${state.prime[v]?"是":"否"}
Sacks 座標：(${state.x[v].toFixed(6)}, ${state.y[v].toFixed(6)})`;
}

function analyze(){
 if(state.worker)return;
 const cfg={maxN:state.maxN,aMin:+$("#aMin").value,aMax:+$("#aMax").value,bMin:+$("#bMin").value,bMax:+$("#bMax").value,minHits:+$("#minHits").value};
 if((cfg.aMax-cfg.aMin+1)*(cfg.bMax-cfg.bMin+1)>250000)return alert("搜尋範圍過大");
 const w=new Worker("worker.js");state.worker=w;$("#analyzeBtn").disabled=true;$("#cancelAnalyzeBtn").disabled=false;
 w.onmessage=e=>{
  if(e.data.type==="progress")$("#progress").value=e.data.value;
  if(e.data.type==="done"){state.ranked=e.data.ranked;state.worker=null;$("#analyzeBtn").disabled=false;$("#cancelAnalyzeBtn").disabled=true;$("#progress").value=100;renderRanks()}
 };
 w.postMessage(cfg);
}
function renderRanks(){
 const box=$("#rankList");box.innerHTML="";state.rankSelected.clear();
 state.ranked.slice(0,+$("#topCount").value||20).forEach((r,i)=>{
  const row=document.createElement("div");row.className="rank";
  row.innerHTML=`<input class="rsel" data-i="${i}" type="checkbox"><div>${i+1}. ${formulaText(r.a,r.b)}</div><div>D=${r.D}</div><div>${r.count}</div>`;
  box.appendChild(row);
 });
 $$(".rsel").forEach(cb=>cb.onchange=e=>{const i=+e.target.dataset.i;if(e.target.checked)state.rankSelected.add(i);else state.rankSelected.delete(i);e.target.closest(".rank").classList.toggle("selected",e.target.checked)});
}
function addSelectedRanks(){
 for(const i of state.rankSelected){
  const r=state.ranked[i];if(!state.formulas.some(f=>f.a===r.a&&f.b===r.b))state.formulas.push({a:r.a,b:r.b,enabled:true,selected:false});
 }
 refreshFormulaList();switchTab("compare");compareSelected();syncLocalFormulasToRoom("加入分析曲線");
}


function randomRoomCode(){
  const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out="";
  for(let i=0;i<6;i++) out+=chars[Math.floor(Math.random()*chars.length)];
  return out;
}
function cleanRoomCode(v){
  return String(v||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,6);
}
function displayName(){
  return ($("#displayName").value||"研究者").trim().slice(0,24) || "研究者";
}
async function ensureAuth(){
  if(auth.currentUser) return auth.currentUser;
  await signInAnonymously(auth);
  return new Promise(resolve=>{
    const stop=onAuthStateChanged(auth,u=>{
      if(u){stop();resolve(u)}
    });
  });
}
function collabFormulaPayload(){
  return state.formulas.map(f=>({a:f.a,b:f.b,enabled:!!f.enabled}));
}
async function logActivity(text){
  if(!state.roomId || !auth.currentUser) return;
  const p=push(ref(db,`rooms/${state.roomId}/activity`));
  await set(p,{
    text,
    uid:auth.currentUser.uid,
    name:displayName(),
    at:serverTimestamp()
  });
}
async function syncLocalFormulasToRoom(reason="更新公式"){
  if(!state.roomId || state.syncingRemote) return;
  await set(ref(db,`rooms/${state.roomId}/formulas`),collabFormulaPayload());
  await logActivity(reason);
}
function detachRoomListeners(){
  if(state.roomUnsub){state.roomUnsub();state.roomUnsub=null}
  if(state.membersUnsub){state.membersUnsub();state.membersUnsub=null}
  if(state.activitiesUnsub){state.activitiesUnsub();state.activitiesUnsub=null}
  if(state.chatUnsub){state.chatUnsub();state.chatUnsub=null}
}
async function joinRoom(roomCode, create=false){
  const user=await ensureAuth();
  const code=cleanRoomCode(roomCode);
  if(code.length!==6) return alert("房間碼必須是 6 位");

  const roomRef=ref(db,`rooms/${code}`);
  const snap=await get(roomRef);

  if(!create && !snap.exists()) return alert("找不到這個房間");
  if(create && snap.exists()) return alert("房間碼碰巧重複，請再建立一次");

  if(create){
    await set(roomRef,{
      meta:{
        createdBy:user.uid,
        createdAt:serverTimestamp(),
        version:"5.2"
      },
      formulas:collabFormulaPayload()
    });
  }

  if(state.roomId) await leaveRoom(false);
  state.roomId=code;
  $("#roomCodeInput").value=code;
  $("#leaveRoomBtn").disabled=false;

  const memberRef=ref(db,`rooms/${code}/members/${user.uid}`);
  await set(memberRef,{
    name:displayName(),
    joinedAt:serverTimestamp(),
    online:true
  });
  onDisconnect(memberRef).remove();

  state.roomUnsub=onValue(ref(db,`rooms/${code}/formulas`),snap=>{
    const v=snap.val();
    if(!v) return;
    const arr=Array.isArray(v)?v:Object.keys(v).sort((a,b)=>+a-+b).map(k=>v[k]);
    state.syncingRemote=true;
    state.formulas=arr.filter(Boolean).map(f=>({
      a:+f.a||0,b:+f.b||0,enabled:f.enabled!==false,selected:false
    }));
    refreshFormulaList();
    compareSelected();
    state.syncingRemote=false;
  });

  state.membersUnsub=onValue(ref(db,`rooms/${code}/members`),snap=>{
    const members=snap.val()||{};
    const box=$("#memberList");box.innerHTML="";
    Object.entries(members).forEach(([uid,m])=>{
      const d=document.createElement("div");d.className="member";
      d.innerHTML=`<span class="dot"></span>${escapeHtml(m.name||"研究者")}${uid===user.uid?"（你）":""}`;
      box.appendChild(d);
    });
  });

  state.activitiesUnsub=onValue(ref(db,`rooms/${code}/activity`),snap=>{
    const rows=[];
    snap.forEach(c=>rows.push(c.val()));
    rows.sort((a,b)=>(b.at||0)-(a.at||0));
    const box=$("#activityList");box.innerHTML="";
    rows.slice(0,40).forEach(a=>{
      const d=document.createElement("div");d.className="activity";
      d.textContent=`${a.name||"研究者"}：${a.text||""}`;
      box.appendChild(d);
    });
  });

  state.chatUnsub=onValue(ref(db,`rooms/${code}/chat`),snap=>{
    const rows=[];
    snap.forEach(c=>rows.push({id:c.key,...c.val()}));
    rows.sort((a,b)=>(a.at||0)-(b.at||0));
    const recent=rows.slice(-200);
    const box=$("#chatList");box.innerHTML="";
    recent.forEach(m=>{
      const d=document.createElement("div");
      const mine=auth.currentUser && m.uid===auth.currentUser.uid;
      d.className="chat-msg"+(mine?" mine":"");
      const meta=document.createElement("div");meta.className="meta";
      const when=m.at ? new Date(m.at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}) : "…";
      meta.textContent=`${m.name||"研究者"} · ${when}`;
      const body=document.createElement("div");
      body.textContent=m.message||"";
      d.appendChild(meta);d.appendChild(body);box.appendChild(d);
    });
    box.scrollTop=box.scrollHeight;
  });

  $("#roomStatus").innerHTML=`Firebase：已連線\n房間：<span class="room-code">${code}</span>\nUID：${user.uid.slice(0,10)}…`;
  await logActivity(create?"建立房間":"加入房間");
}
async function leaveRoom(log=true){
  if(!state.roomId || !auth.currentUser) return;
  const code=state.roomId;
  if(log) await logActivity("離開房間");
  try{await remove(ref(db,`rooms/${code}/members/${auth.currentUser.uid}`))}catch(_){}
  detachRoomListeners();
  state.roomId=null;
  $("#leaveRoomBtn").disabled=true;
  $("#roomStatus").textContent="Firebase：已登入，尚未加入房間";
  $("#memberList").innerHTML="";
  $("#activityList").innerHTML="";
  $("#chatList").innerHTML="";
}
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}


async function sendChat(){
  if(!state.roomId) return alert("請先加入協作房間");
  const user=await ensureAuth();
  const input=$("#chatInput");
  const message=(input.value||"").trim();
  if(!message) return;
  if(message.length>300) return alert("訊息最多 300 字");

  const msgRef=push(ref(db,`rooms/${state.roomId}/chat`));
  await set(msgRef,{
    uid:user.uid,
    name:displayName(),
    message,
    at:serverTimestamp()
  });
  input.value="";

  // 限制聊天室最多約 200 則，超過時刪除最舊訊息。
  const snap=await get(ref(db,`rooms/${state.roomId}/chat`));
  const rows=[];
  snap.forEach(c=>rows.push({id:c.key,at:c.val()?.at||0}));
  if(rows.length>220){
    rows.sort((a,b)=>a.at-b.at);
    const excess=rows.slice(0,rows.length-200);
    await Promise.all(excess.map(x=>remove(ref(db,`rooms/${state.roomId}/chat/${x.id}`))));
  }
}

function downloadBlob(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}
function exportProject(){
 const data={format:"SacksPrimeAnalyzerProject",version:"5.2",maximum:state.maxN,showAll:$("#showAll").checked,showPrimes:$("#showPrimes").checked,single:{a:+$("#singleA").value,b:+$("#singleB").value},analyze:{aMin:+$("#aMin").value,aMax:+$("#aMax").value,bMin:+$("#bMin").value,bMax:+$("#bMax").value,minHits:+$("#minHits").value,topCount:+$("#topCount").value},formulas:state.formulas.map(f=>({a:f.a,b:f.b,enabled:f.enabled}))};
 downloadBlob(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),"Sacks_Project.spa");
}
async function importProject(file){
 try{
  const d=JSON.parse(await file.text());if(d.format!=="SacksPrimeAnalyzerProject")throw new Error("不是有效專案");
  $("#maxN").value=d.maximum||100000;$("#showAll").checked=!!d.showAll;$("#showPrimes").checked=d.showPrimes!==false;
  $("#singleA").value=d.single?.a??3;$("#singleB").value=d.single?.b??1;
  if(d.analyze){$("#aMin").value=d.analyze.aMin;$("#aMax").value=d.analyze.aMax;$("#bMin").value=d.analyze.bMin;$("#bMax").value=d.analyze.bMax;$("#minHits").value=d.analyze.minHits;$("#topCount").value=d.analyze.topCount}
  if(Array.isArray(d.formulas))state.formulas=d.formulas.map(f=>({...f,selected:false}));
  generate();refreshFormulaList();compareSelected();
 }catch(err){alert("匯入失敗："+err.message)}
}
function exportCsv(){
 const rows=[["formula","a","b","D","prime_count","prime_values"]];
 for(const f of state.formulas.filter(f=>f.enabled)){const vals=curveValues(f.a,f.b).values;rows.push([formulaText(f.a,f.b),f.a,f.b,disc(f.a,f.b),vals.length,vals.join(" ")])}
 const csv=rows.map(r=>r.map(x=>`"${String(x).replaceAll('"','""')}"`).join(",")).join("\r\n");
 downloadBlob(new Blob(["\ufeff"+csv],{type:"text/csv"}),"sacks_formula_comparison.csv");
}
function exportPng(){const a=document.createElement("a");a.download="sacks_spiral.png";a.href=canvas.toDataURL("image/png");a.click()}

function switchTab(name){$$(".tab").forEach(t=>t.classList.toggle("active",t.dataset.tab===name));$$(".page").forEach(p=>p.classList.toggle("active",p.id===name))}
$$(".tab").forEach(t=>t.onclick=()=>switchTab(t.dataset.tab));
$("#drawBtn").onclick=generate;$("#fitBtn").onclick=fit;$("#locateBtn").onclick=()=>locate(+$("#locateN").value);
$("#showAll").onchange=$("#showPrimes").onchange=$("#showSingle").onchange=()=>state.dirty=true;
$("#singleA").onchange=$("#singleB").onchange=()=>{updateSingleInfo();state.dirty=true};
$("#addFormulaBtn").onclick=()=>{const a=+$("#compareA").value||0,b=+$("#compareB").value||0;if(!state.formulas.some(f=>f.a===a&&f.b===b))state.formulas.push({a,b,enabled:true,selected:false});refreshFormulaList();syncLocalFormulasToRoom("新增公式")};
$("#selectAllBtn").onclick=()=>{state.formulas.forEach(f=>f.enabled=true);refreshFormulaList();syncLocalFormulasToRoom("全選公式")};
$("#selectNoneBtn").onclick=()=>{state.formulas.forEach(f=>f.enabled=false);refreshFormulaList();syncLocalFormulasToRoom("取消全選公式")};
$("#removeFormulaBtn").onclick=()=>{state.formulas=state.formulas.filter(f=>!f.selected);refreshFormulaList();compareSelected();syncLocalFormulasToRoom("刪除公式")};
$("#compareBtn").onclick=compareSelected;
$("#analyzeBtn").onclick=analyze;
$("#cancelAnalyzeBtn").onclick=()=>{if(state.worker){state.worker.terminate();state.worker=null;$("#analyzeBtn").disabled=false;$("#cancelAnalyzeBtn").disabled=true}};
$("#addSelectedRankBtn").onclick=addSelectedRanks;
$("#chatSendBtn").onclick=()=>sendChat();
$("#chatInput").addEventListener("keydown",e=>{
  if(e.key==="Enter" && !e.shiftKey){
    e.preventDefault();
    sendChat();
  }
});

$("#createRoomBtn").onclick=async()=>{
  const code=randomRoomCode();
  await joinRoom(code,true);
};
$("#joinRoomBtn").onclick=async()=>{
  await joinRoom($("#roomCodeInput").value,false);
};
$("#leaveRoomBtn").onclick=()=>leaveRoom(true);
$("#roomCodeInput").oninput=e=>e.target.value=cleanRoomCode(e.target.value);

$("#exportProjectBtn").onclick=exportProject;
$("#importProjectInput").onchange=e=>e.target.files[0]&&importProject(e.target.files[0]);
$("#exportCsvBtn").onclick=exportCsv;$("#exportPngBtn").onclick=exportPng;

let drag=false,lx=0,ly=0;
canvas.addEventListener("pointerdown",e=>{drag=true;lx=e.clientX;ly=e.clientY;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener("pointermove",e=>{if(!drag)return;state.panX+=e.clientX-lx;state.panY+=e.clientY-ly;lx=e.clientX;ly=e.clientY;state.dirty=true});
canvas.addEventListener("pointerup",()=>drag=false);
canvas.addEventListener("wheel",e=>{e.preventDefault();const r=canvas.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top,[wx,wy]=sw(sx,sy);state.scale=Math.max(.02,Math.min(500,state.scale*Math.exp(-e.deltaY*.0015)));const [nsx,nsy]=ws(wx,wy);state.panX+=sx-nsx;state.panY+=sy-nsy;state.dirty=true},{passive:false});
canvas.addEventListener("dblclick",e=>{const r=canvas.getBoundingClientRect(),[wx,wy]=sw(e.clientX-r.left,e.clientY-r.top);let est=Math.max(1,Math.min(state.maxN,Math.round(wx*wx+wy*wy))),best=est,bd=Infinity;for(let v=Math.max(1,est-250);v<=Math.min(state.maxN,est+250);v++){const dx=state.x[v]-wx,dy=state.y[v]-wy,d=dx*dx+dy*dy;if(d<bd){bd=d;best=v}}locate(best)});

let deferredPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("#installBtn").hidden=false});
$("#installBtn").onclick=async()=>{if(deferredPrompt){deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$("#installBtn").hidden=true}};
if("serviceWorker" in navigator && location.protocol!=="file:")navigator.serviceWorker.register("service-worker.js").catch(()=>{});

onAuthStateChanged(auth,user=>{
  state.firebaseUser=user;
  if(user){
    $("#roomStatus").textContent="Firebase：匿名登入成功，尚未加入房間";
  }
});
signInAnonymously(auth).catch(err=>{
  $("#roomStatus").textContent="Firebase 登入失敗："+err.message;
});

generate();refreshFormulaList();requestAnimationFrame(render);
