
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.17.1/firebase-app.js";
import {
  getDatabase, ref, set, push, onValue, onDisconnect, remove, serverTimestamp, get
} from "https://www.gstatic.com/firebasejs/12.17.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCuVyNbd1O5a-SW_kb7NGNFbf4sYxVrmXI",
  authDomain: "sacks-prime-analyzer.firebaseapp.com",
  databaseURL: "https://sacks-prime-analyzer-default-rtdb.asia-southeast1.firebasedatabase.app/",
  projectId: "sacks-prime-analyzer",
  storageBucket: "sacks-prime-analyzer.firebasestorage.app",
  messagingSenderId: "177114075419",
  appId: "1:177114075419:web:b2f2b598561adb16ee83be"
};

const firebaseApp=initializeApp(firebaseConfig);
const db=getDatabase(firebaseApp);
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const canvas=$("#canvas"),ctx=canvas.getContext("2d",{alpha:false}),stage=document.querySelector(".stage");
const CLIENT_KEY="sacks-v6-client-id";
let clientId=localStorage.getItem(CLIENT_KEY);
if(!clientId){clientId=(crypto.randomUUID?crypto.randomUUID():"c-"+Date.now()+"-"+Math.random().toString(36).slice(2));localStorage.setItem(CLIENT_KEY,clientId)}

const state={
 maxN:100000,prime:null,x:null,y:null,scale:1,panX:0,panY:0,dpr:1,dirty:true,selectedN:null,
 formulas:[{a:3,b:1,enabled:true,selected:false},{a:17,b:17,enabled:true,selected:false}],
 comparisonSets:[],ranked:[],rankSelected:new Set(),worker:null,lastFrame:performance.now(),fps:0,
 roomId:null,roomUnsub:null,membersUnsub:null,activitiesUnsub:null,chatUnsub:null,metaUnsub:null,selfRoleUnsub:null,kickUnsub:null,syncingRemote:false,ownerUid:null,role:"viewer",roomLocked:false
};
const palette=["#f97316","#22c55e","#3b82f6","#a855f7","#eab308","#ec4899","#14b8a6","#8b5cf6","#84cc16","#06b6d4"];
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function formulaText(a,b){let s="n²";if(a>0)s+=` + ${a}n`;else if(a<0)s+=` - ${Math.abs(a)}n`;if(b>0)s+=` + ${b}`;else if(b<0)s+=` - ${Math.abs(b)}`;return s}
const disc=(a,b)=>a*a-4*b;
function sieve(n){const p=new Uint8Array(n+1);p.fill(1,2);for(let i=2;i*i<=n;i++)if(p[i])for(let j=i*i;j<=n;j+=i)p[j]=0;return p}
function coords(n){const x=new Float32Array(n+1),y=new Float32Array(n+1);for(let v=1;v<=n;v++){const r=Math.sqrt(v),a=2*Math.PI*r;x[v]=r*Math.cos(a);y[v]=r*Math.sin(a)}return{x,y}}
function curveValues(a,b){const bound=Math.floor(Math.sqrt(state.maxN))+Math.abs(a)+10,vals=[],seen=new Set();for(let n=-bound;n<=bound;n++){const v=n*n+a*n+b;if(v>=2&&v<=state.maxN&&state.prime[v]&&!seen.has(v)){seen.add(v);vals.push(v)}}vals.sort((x,y)=>x-y);return vals}
function resize(){const d=Math.min(devicePixelRatio||1,2),r=stage.getBoundingClientRect();canvas.width=Math.max(1,Math.floor(r.width*d));canvas.height=Math.max(1,Math.floor(r.height*d));state.dpr=d;state.dirty=true}
new ResizeObserver(resize).observe(stage);
function fit(){const R=Math.sqrt(state.maxN)*1.08,w=canvas.width/state.dpr,h=canvas.height/state.dpr;state.scale=Math.min(w,h)/(2*R);state.panX=state.panY=0;state.dirty=true}
function ws(x,y){const w=canvas.width/state.dpr,h=canvas.height/state.dpr;return[w/2+state.panX+x*state.scale,h/2+state.panY-y*state.scale]}
function sw(sx,sy){const w=canvas.width/state.dpr,h=canvas.height/state.dpr;return[(sx-w/2-state.panX)/state.scale,-(sy-h/2-state.panY)/state.scale]}
function dot(x,y,r,fill,stroke){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()}}
function generate(){state.maxN=Math.max(100,Math.min(1000000,+$("#maxN").value||100000));$("#maxN").value=state.maxN;state.prime=sieve(state.maxN);const c=coords(state.maxN);state.x=c.x;state.y=c.y;fit();refreshFormulaList();updateSingleInfo();state.dirty=true;$("#hudPoints").textContent=`點數 ${state.maxN.toLocaleString()}`}
function updateSingleInfo(){if(!state.prime)return;const a=+$("#singleA").value||0,b=+$("#singleB").value||0,v=curveValues(a,b);$("#singleInfo").textContent=`公式：${formulaText(a,b)}\nD = ${disc(a,b)}\n質數點數：${v.length}\n${v.slice(0,120).join(", ")}`}
function render(){const now=performance.now(),dt=now-state.lastFrame;state.lastFrame=now;state.fps=state.fps*.9+(1000/Math.max(1,dt))*.1;$("#hudFps").textContent=`FPS ${state.fps.toFixed(0)}`;
 if(state.dirty&&state.x){state.dirty=false;ctx.setTransform(state.dpr,0,0,state.dpr,0,0);const w=canvas.width/state.dpr,h=canvas.height/state.dpr;ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);const[ox,oy]=ws(0,0);ctx.strokeStyle="#cbd5e1";ctx.beginPath();ctx.moveTo(0,oy);ctx.lineTo(w,oy);ctx.moveTo(ox,0);ctx.lineTo(ox,h);ctx.stroke();
 if($("#showAll").checked){ctx.fillStyle="#64748b";ctx.globalAlpha=.18;for(let v=1;v<=state.maxN;v++){const[sx,sy]=ws(state.x[v],state.y[v]);if(sx>=0&&sx<=w&&sy>=0&&sy<=h)ctx.fillRect(sx,sy,1.3,1.3)}ctx.globalAlpha=1}
 if($("#showPrimes").checked){ctx.fillStyle="#ef4444";ctx.globalAlpha=.6;for(let v=2;v<=state.maxN;v++)if(state.prime[v]){const[sx,sy]=ws(state.x[v],state.y[v]);if(sx>=0&&sx<=w&&sy>=0&&sy<=h)ctx.fillRect(sx-1.2,sy-1.2,2.4,2.4)}ctx.globalAlpha=1}
 if($("#showSingle").checked){for(const v of curveValues(+$("#singleA").value||0,+$("#singleB").value||0)){const[sx,sy]=ws(state.x[v],state.y[v]);dot(sx,sy,4.5,"#f97316","#111827")}}
 if(state.comparisonSets.length){const counts=new Map();state.comparisonSets.forEach(s=>s.values.forEach(v=>counts.set(v,(counts.get(v)||0)+1)));state.comparisonSets.forEach((s,i)=>s.values.forEach(v=>{const[sx,sy]=ws(state.x[v],state.y[v]);dot(sx,sy,4.2,palette[i%palette.length])}));for(const[v,c]of counts)if(c>=2){const[sx,sy]=ws(state.x[v],state.y[v]);dot(sx,sy,6,null,"#111827")}}
 if(state.selectedN){const[sx,sy]=ws(state.x[state.selectedN],state.y[state.selectedN]);dot(sx,sy,8,null,"#000")}
 }requestAnimationFrame(render)}
function refreshFormulaList(){const box=$("#formulaList");box.innerHTML="";state.formulas.forEach((f,i)=>{const row=document.createElement("div");row.className="formula"+(f.selected?" selected":"");row.innerHTML=`<input class="fenable" data-i="${i}" type="checkbox" ${f.enabled?"checked":""}><div>${formulaText(f.a,f.b)}</div><div>D=${disc(f.a,f.b)}</div><div>${state.prime?curveValues(f.a,f.b).length:""}</div>`;row.onclick=e=>{if(e.target.classList.contains("fenable"))return;f.selected=!f.selected;refreshFormulaList()};box.appendChild(row)});$$(".fenable").forEach(x=>x.onchange=e=>{state.formulas[+e.target.dataset.i].enabled=e.target.checked;syncFormulas("切換公式")});refreshOverlapBase()}
function compareSelected(){const enabled=state.formulas.filter(f=>f.enabled);state.comparisonSets=enabled.map(f=>({f,values:curveValues(f.a,f.b)}));const sets=state.comparisonSets.map(x=>new Set(x.values));let lines=[`比較範圍：1 ～ ${state.maxN.toLocaleString()}`,`選取公式：${enabled.length} 條`,""];state.comparisonSets.forEach((x,i)=>{const other=new Set();sets.forEach((s,j)=>{if(i!==j)s.forEach(v=>other.add(v))});const unique=x.values.filter(v=>!other.has(v)),overlap=x.values.filter(v=>other.has(v));lines.push(`[${i+1}] ${formulaText(x.f.a,x.f.b)}`,`D=${disc(x.f.a,x.f.b)}  質數=${x.values.length}  獨有=${unique.length}  重疊=${overlap.length}`,"")});$("#compareInfo").textContent=lines.join("\n");state.dirty=true}

function refreshOverlapBase(){
 const sel=$("#overlapBase"); if(!sel)return;
 const old=sel.value; sel.innerHTML="";
 state.formulas.forEach((f,i)=>{const o=document.createElement("option");o.value=i;o.textContent=`${i+1}. ${formulaText(f.a,f.b)} · D=${disc(f.a,f.b)}`;sel.appendChild(o)});
 if([...sel.options].some(o=>o.value===old))sel.value=old;
}
function intersectionSorted(a,b){const B=new Set(b);return a.filter(v=>B.has(v))}
function analyzeOverlap(){
 const bi=+$("#overlapBase").value,base=state.formulas[bi];if(!base)return;
 const bv=curveValues(base.a,base.b);
 const rows=state.formulas.map((f,i)=>{if(i===bi)return null;const v=curveValues(f.a,f.b),c=intersectionSorted(bv,v);return{i,f,v,c,rate:bv.length?c.length/bv.length*100:0}}).filter(Boolean).sort((a,b)=>b.c.length-a.c.length||b.rate-a.rate);
 const box=$("#overlapResults");box.innerHTML="";
 rows.forEach(r=>{const d=document.createElement("div");d.className="overlap-row";d.innerHTML=`<div>${esc(formulaText(r.f.a,r.f.b))}<br><span class="hint">D=${disc(r.f.a,r.f.b)}</span></div><div class="num">共同 ${r.c.length}</div><div class="num">${r.rate.toFixed(1)}%</div><div class="num">對方 ${r.v.length}</div>`;d.onclick=()=>{$$(".overlap-row").forEach(x=>x.classList.remove("active"));d.classList.add("active");$("#overlapPoints").textContent=`基準：${formulaText(base.a,base.b)}（${bv.length}）\n比較：${formulaText(r.f.a,r.f.b)}（${r.v.length}）\n共同質數點：${r.c.length}\n相對基準重疊率：${r.rate.toFixed(2)}%\n\n${r.c.length?r.c.join(", "):"沒有共同質數點"}`;state.comparisonSets=[{f:base,values:bv},{f:r.f,values:r.v}];state.dirty=true};box.appendChild(d)});
 $("#overlapPoints").textContent=`基準：${formulaText(base.a,base.b)}\n質數點：${bv.length}\n已與其他 ${rows.length} 條公式比較。點選任一列查看共同質數點。`;
}
function showOverlapMatrix(){
 const fs=state.formulas.filter(f=>f.enabled);if(!fs.length)return;const vals=fs.map(f=>curveValues(f.a,f.b));
 let h='<div class="matrix-wrap"><table class="overlap-matrix"><thead><tr><th>公式</th>'+fs.map((_,i)=>`<th>${i+1}</th>`).join("")+'</tr></thead><tbody>';
 fs.forEach((f,i)=>{h+=`<tr><th>${i+1}. ${esc(formulaText(f.a,f.b))}</th>`;fs.forEach((g,j)=>{const n=i===j?vals[i].length:intersectionSorted(vals[i],vals[j]).length;h+=`<td>${n}</td>`});h+='</tr>'});h+='</tbody></table></div>';
 $("#overlapResults").innerHTML=h;$("#overlapPoints").textContent="對角線＝該公式本身的質數點數；其他格＝兩條公式共同的質數點數。";
}

function locate(v){v=Math.max(1,Math.min(state.maxN,Math.round(v)));state.selectedN=v;const w=canvas.width/state.dpr,h=canvas.height/state.dpr;state.scale=Math.max(state.scale,Math.min(w,h)/(Math.max(5,Math.sqrt(v)*.14)));state.panX=-state.x[v]*state.scale;state.panY=state.y[v]*state.scale;state.dirty=true;$("#singleInfo").textContent=`數值：${v}\n是否質數：${state.prime[v]?"是":"否"}\nSacks 座標：(${state.x[v].toFixed(6)}, ${state.y[v].toFixed(6)})`}
function analyze(){if(state.worker)return;const cfg={maxN:state.maxN,aMin:+$("#aMin").value,aMax:+$("#aMax").value,bMin:+$("#bMin").value,bMax:+$("#bMax").value,minHits:+$("#minHits").value};const combos=(cfg.aMax-cfg.aMin+1)*(cfg.bMax-cfg.bMin+1);if(combos>250000)return alert("搜尋範圍過大");const w=new Worker("analysis-worker-v54.js?v=6.0");state.worker=w;$("#analyzeBtn").disabled=true;$("#cancelAnalyzeBtn").disabled=false;w.onmessage=e=>{if(e.data.type==="progress")$("#progress").value=e.data.value;if(e.data.type==="done"){state.ranked=e.data.ranked;state.worker=null;$("#analyzeBtn").disabled=false;$("#cancelAnalyzeBtn").disabled=true;$("#progress").value=100;renderRanks()}};w.postMessage(cfg)}
function renderRanks(){const box=$("#rankList");box.innerHTML="";state.rankSelected.clear();state.ranked.slice(0,+$("#topCount").value||20).forEach((r,i)=>{const row=document.createElement("div");row.className="rank";row.innerHTML=`<input class="rsel" data-i="${i}" type="checkbox"><div>${i+1}. ${formulaText(r.a,r.b)}</div><div>D=${r.D}</div><div>${r.count}</div>`;box.appendChild(row)});$$(".rsel").forEach(cb=>cb.onchange=e=>{const i=+e.target.dataset.i;if(e.target.checked)state.rankSelected.add(i);else state.rankSelected.delete(i);e.target.closest(".rank").classList.toggle("selected",e.target.checked)})}
function addSelectedRanks(){for(const i of state.rankSelected){const r=state.ranked[i];if(!state.formulas.some(f=>f.a===r.a&&f.b===r.b))state.formulas.push({a:r.a,b:r.b,enabled:true,selected:false})}refreshFormulaList();switchTab("compare");compareSelected();syncFormulas("加入分析曲線")}
function randomRoomCode(){const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let o="";for(let i=0;i<6;i++)o+=chars[Math.floor(Math.random()*chars.length)];return o}

function isOwner(){return !!state.roomId&&state.ownerUid===clientId}
function canEdit(){return isOwner()||(!state.roomLocked&&state.role==="editor")}
function roleLabel(r){return r==="owner"?"👑 房主":r==="editor"?"編輯者":"觀看者"}
async function setMemberRole(uid,role){if(!isOwner()||uid===clientId)return;await set(ref(db,`rooms/${state.roomId}/members/${uid}/role`),role)}
async function kickMember(uid){if(!isOwner()||uid===clientId)return;if(!confirm("確定踢出這位成員？"))return;await set(ref(db,`rooms/${state.roomId}/kicks/${uid}`),{at:serverTimestamp()});await remove(ref(db,`rooms/${state.roomId}/members/${uid}`));await logActivity("房主踢出一位成員")}
async function transferOwner(uid){if(!isOwner()||uid===clientId)return;if(!confirm("確定移交房主？"))return;await set(ref(db,`rooms/${state.roomId}/meta/ownerUid`),uid);await set(ref(db,`rooms/${state.roomId}/members/${uid}/role`),"owner");await set(ref(db,`rooms/${state.roomId}/members/${clientId}/role`),"editor");await logActivity("房主已移交")}
async function toggleRoomLock(){if(!isOwner())return;await set(ref(db,`rooms/${state.roomId}/meta/locked`),!state.roomLocked)}
async function clearRoomChat(){if(!isOwner())return;if(!confirm("確定清空聊天室？"))return;await remove(ref(db,`rooms/${state.roomId}/chat`));await logActivity("房主清空聊天室")}
const cleanCode=v=>String(v||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,6);
const displayName=()=>($("#displayName").value||"研究者").trim().slice(0,24)||"研究者";
async function logActivity(text){if(!state.roomId)return;await set(push(ref(db,`rooms/${state.roomId}/activity`)),{uid:clientId,name:displayName(),text,at:serverTimestamp()})}
async function syncFormulas(reason="更新公式"){if(!state.roomId||state.syncingRemote)return;if(!canEdit())return;await set(ref(db,`rooms/${state.roomId}/formulas`),state.formulas.map(f=>({a:f.a,b:f.b,enabled:!!f.enabled})));await logActivity(reason)}
function detach(){for(const k of["roomUnsub","membersUnsub","activitiesUnsub","chatUnsub","metaUnsub","selfRoleUnsub","kickUnsub"]){if(state[k]){state[k]();state[k]=null}}}
async function joinRoom(code,create=false){
 code=cleanCode(code);if(code.length!==6)return alert("房間碼必須 6 位");
 const rr=ref(db,`rooms/${code}`),snap=await get(rr);
 if(!create&&!snap.exists())return alert("找不到房間");
 if(create&&snap.exists())return joinRoom(randomRoomCode(),true);
 if(state.roomId)await leaveRoom(false);
 if(create)await set(rr,{meta:{createdBy:clientId,ownerUid:clientId,locked:false,createdAt:serverTimestamp(),version:"5.8"},formulas:state.formulas.map(f=>({a:f.a,b:f.b,enabled:!!f.enabled}))});
 state.roomId=code;$("#roomCodeInput").value=code;$("#leaveRoomBtn").disabled=false;
 const mr=ref(db,`rooms/${code}/members/${clientId}`);
 await set(mr,{name:displayName(),joinedAt:serverTimestamp(),online:true,role:create?"owner":"editor"});
 onDisconnect(mr).remove();

 state.metaUnsub=onValue(ref(db,`rooms/${code}/meta`),s=>{const meta=s.val()||{};state.ownerUid=meta.ownerUid||meta.createdBy||null;state.roomLocked=!!meta.locked;$("#hostPanel").hidden=!isOwner();$("#toggleRoomLock").textContent=state.roomLocked?"解除編輯鎖定":"鎖定編輯";$("#roomStatus").textContent=`房間 ${code} · ${isOwner()?"👑 房主":roleLabel(state.role)}${state.roomLocked?" · 🔒 已鎖定":""}`;applyViewerLock();});
 state.selfRoleUnsub=onValue(ref(db,`rooms/${code}/members/${clientId}/role`),s=>{
 state.role=s.val()||(isOwner()?"owner":"editor");
 applyViewerLock();
});
 state.kickUnsub=onValue(ref(db,`rooms/${code}/kicks/${clientId}`),async s=>{if(!s.exists())return;await remove(ref(db,`rooms/${code}/kicks/${clientId}`)).catch(()=>{});alert("你已被房主移出房間");await leaveRoom(false)});

 state.roomUnsub=onValue(ref(db,`rooms/${code}/formulas`),s=>{if(!s.exists())return;const v=s.val(),arr=Array.isArray(v)?v:Object.values(v);state.syncingRemote=true;state.formulas=arr.filter(Boolean).map(f=>({a:+f.a,b:+f.b,enabled:f.enabled!==false,selected:false}));refreshFormulaList();compareSelected();state.syncingRemote=false});
 state.membersUnsub=onValue(ref(db,`rooms/${code}/members`),s=>{const box=$("#memberList");box.innerHTML="";Object.entries(s.val()||{}).forEach(([uid,m])=>{const row=document.createElement("div");row.className="member-row";const name=document.createElement("div");name.className="member-name";const r=uid===state.ownerUid?"owner":(m.role||"editor");name.textContent=`${m.name||"研究者"}${uid===clientId?"（你）":""}`;const badge=document.createElement("span");badge.className="role-badge";badge.textContent=roleLabel(r);row.append(name,badge);if(isOwner()&&uid!==clientId){const sel=document.createElement("select");sel.innerHTML='<option value="editor">編輯者</option><option value="viewer">觀看者</option>';sel.value=r==="viewer"?"viewer":"editor";sel.onchange=()=>setMemberRole(uid,sel.value);const tr=document.createElement("button");tr.textContent="移交";tr.onclick=()=>transferOwner(uid);const k=document.createElement("button");k.textContent="踢出";k.onclick=()=>kickMember(uid);row.append(sel,tr,k)}box.appendChild(row)})});
 state.activitiesUnsub=onValue(ref(db,`rooms/${code}/activity`),s=>{const box=$("#activityList");box.innerHTML="";const a=[];s.forEach(c=>a.push(c.val()));a.sort((x,y)=>(y.at||0)-(x.at||0));a.slice(0,30).forEach(x=>{const d=document.createElement("div");d.className="activity";d.textContent=`${x.name||"研究者"}：${x.text||""}`;box.appendChild(d)})});
 state.chatUnsub=onValue(ref(db,`rooms/${code}/chat`),s=>{const rows=[];s.forEach(c=>{const v=c.val()||{};rows.push({id:c.key,...v})});rows.sort((a,b)=>((a.at||a.clientAt||0)-(b.at||b.clientAt||0))||String(a.id).localeCompare(String(b.id)));const box=$("#chatList");box.innerHTML="";rows.slice(-200).forEach(m=>{const d=document.createElement("div");d.className="chat-msg"+(m.uid===clientId?" mine":"");const meta=document.createElement("div");meta.className="meta";const ts=m.at||m.clientAt;meta.textContent=`${m.name||"研究者"} · ${ts?new Date(ts).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"…"}`;const body=document.createElement("div");body.textContent=m.message||"";d.append(meta,body);box.appendChild(d)});box.scrollTop=box.scrollHeight;const st=$("#chatStatus");if(st)st.textContent=`聊天室：已同步 ${rows.length} 則訊息`});
 await logActivity(create?"建立房間":"加入房間");
}

async function leaveRoom(log=true){
 if(!state.roomId)return;
 const code=state.roomId;
 if(log)await logActivity("離開房間");
 try{await remove(ref(db,`rooms/${code}/members/${clientId}`))}catch{}
 detach();
 state.roomId=null;
 state.ownerUid=null;
 state.role="viewer";
 state.roomLocked=false;
 $("#hostPanel").hidden=true;
 $("#leaveRoomBtn").disabled=true;
 $("#roomStatus").textContent="私人模式：已就緒，尚未加入房間";
 $("#memberList").innerHTML="";
 $("#activityList").innerHTML="";
 $("#chatList").innerHTML="";
 const cs=$("#chatStatus");if(cs)cs.textContent="聊天室：尚未加入房間";
 applyViewerLock();
}

async function sendChat(){
 if(!state.roomId)return alert("請先加入房間");
 const input=$("#chatInput");
 const message=(input.value||"").trim();
 if(!message)return;
 const msgRef=push(ref(db,`rooms/${state.roomId}/chat`));
 const payload={uid:clientId,name:displayName(),message,clientAt:Date.now(),at:serverTimestamp()};
 const status=$("#chatStatus");
 if(status)status.textContent="聊天室：正在送出…";
 try{
   await set(msgRef,payload);
   input.value="";
   if(status)status.textContent="聊天室：已送出，等待同步";
 }catch(err){
   if(status)status.textContent="聊天室送出失敗："+err.message;
   console.error(err);
 }
}

function downloadBlob(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200)}
function exportProject(){const d={format:"SacksPrimeAnalyzerProject",version:"6.0",maximum:state.maxN,showAll:$("#showAll").checked,showPrimes:$("#showPrimes").checked,single:{a:+$("#singleA").value,b:+$("#singleB").value},formulas:state.formulas.map(f=>({a:f.a,b:f.b,enabled:f.enabled}))};downloadBlob(new Blob([JSON.stringify(d,null,2)],{type:"application/json"}),"Sacks_Project_v6.0.1.spa")}
async function importProject(file){try{const d=JSON.parse(await file.text());if(d.format!=="SacksPrimeAnalyzerProject")throw Error("不是有效專案");$("#maxN").value=d.maximum||100000;$("#showAll").checked=!!d.showAll;$("#showPrimes").checked=d.showPrimes!==false;$("#singleA").value=d.single?.a??3;$("#singleB").value=d.single?.b??1;if(Array.isArray(d.formulas))state.formulas=d.formulas.map(f=>({...f,selected:false}));generate();refreshFormulaList();compareSelected();syncFormulas("匯入專案")}catch(e){alert("匯入失敗："+e.message)}}
function exportCsv(){const rows=[["formula","a","b","D","prime_count","prime_values"]];for(const f of state.formulas.filter(f=>f.enabled)){const v=curveValues(f.a,f.b);rows.push([formulaText(f.a,f.b),f.a,f.b,disc(f.a,f.b),v.length,v.join(" ")])}const csv=rows.map(r=>r.map(x=>`"${String(x).replaceAll('"','""')}"`).join(",")).join("\r\n");downloadBlob(new Blob(["\ufeff"+csv],{type:"text/csv"}),"sacks_v6.0.1_comparison.csv")}
function exportPng(){const a=document.createElement("a");a.download="sacks_v6.0.1.png";a.href=canvas.toDataURL("image/png");a.click()}

function applyViewerLock(){
 const viewer=state.roomId&&state.role==="viewer"&&!isOwner();
 const note=$("#viewerLockNote"); if(note)note.hidden=!viewer;
 $$(".tab").forEach(t=>{
   const locked=viewer&&t.dataset.tab!=="collab";
   t.disabled=locked;
   t.classList.toggle("viewer-disabled",locked);
   if(locked)t.title="觀看者只能使用協作頁"; else t.removeAttribute("title");
 });
 if(viewer){
   const current=$(".page.active");
   if(current&&current.id!=="collab")switchTab("collab");
 }
}
function switchTab(n){
 if(state.roomId&&state.role==="viewer"&&!isOwner()&&n!=="collab")n="collab";
 $$(".tab").forEach(t=>t.classList.toggle("active",t.dataset.tab===n));
 $$(".page").forEach(p=>p.classList.toggle("active",p.id===n));
}
$$(".tab").forEach(t=>t.onclick=()=>switchTab(t.dataset.tab));
$("#drawBtn").onclick=generate;$("#fitBtn").onclick=fit;$("#locateBtn").onclick=()=>locate(+$("#locateN").value);
$("#showAll").onchange=$("#showPrimes").onchange=$("#showSingle").onchange=()=>state.dirty=true;
$("#singleA").onchange=$("#singleB").onchange=()=>{updateSingleInfo();state.dirty=true};
$("#analyzeBtn").onclick=analyze;$("#cancelAnalyzeBtn").onclick=()=>{if(state.worker){state.worker.terminate();state.worker=null;$("#analyzeBtn").disabled=false;$("#cancelAnalyzeBtn").disabled=true}};
$("#addSelectedRankBtn").onclick=addSelectedRanks;
$("#addFormulaBtn").onclick=()=>{const a=+$("#compareA").value||0,b=+$("#compareB").value||0;if(!state.formulas.some(f=>f.a===a&&f.b===b))state.formulas.push({a,b,enabled:true,selected:false});refreshFormulaList();syncFormulas("新增公式")};
$("#selectAllBtn").onclick=()=>{state.formulas.forEach(f=>f.enabled=true);refreshFormulaList();syncFormulas("全選公式")};
$("#selectNoneBtn").onclick=()=>{state.formulas.forEach(f=>f.enabled=false);refreshFormulaList();syncFormulas("取消全選")};
$("#removeFormulaBtn").onclick=()=>{state.formulas=state.formulas.filter(f=>!f.selected);refreshFormulaList();compareSelected();syncFormulas("刪除公式")};
$("#compareBtn").onclick=compareSelected;
$("#overlapAnalyzeBtn").onclick=analyzeOverlap;$("#overlapMatrixBtn").onclick=showOverlapMatrix;
$("#createRoomBtn").onclick=()=>joinRoom(randomRoomCode(),true);$("#joinRoomBtn").onclick=()=>joinRoom($("#roomCodeInput").value,false);$("#leaveRoomBtn").onclick=()=>leaveRoom(true);$("#roomCodeInput").oninput=e=>e.target.value=cleanCode(e.target.value);
$("#toggleRoomLock").onclick=toggleRoomLock;$("#clearChatBtn").onclick=clearRoomChat;
$("#chatSendBtn").onclick=sendChat;$("#chatInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendChat()}});
$("#exportProjectBtn").onclick=exportProject;$("#importProjectInput").onchange=e=>e.target.files[0]&&importProject(e.target.files[0]);$("#exportCsvBtn").onclick=exportCsv;$("#exportPngBtn").onclick=exportPng;
let drag=false,lx=0,ly=0;canvas.addEventListener("pointerdown",e=>{drag=true;lx=e.clientX;ly=e.clientY;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener("pointermove",e=>{if(!drag)return;state.panX+=e.clientX-lx;state.panY+=e.clientY-ly;lx=e.clientX;ly=e.clientY;state.dirty=true});canvas.addEventListener("pointerup",()=>drag=false);canvas.addEventListener("wheel",e=>{e.preventDefault();const r=canvas.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top,[wx,wy]=sw(sx,sy);state.scale=Math.max(.02,Math.min(500,state.scale*Math.exp(-e.deltaY*.0015)));const[nsx,nsy]=ws(wx,wy);state.panX+=sx-nsx;state.panY+=sy-nsy;state.dirty=true},{passive:false});
let deferredPrompt=null;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("#installBtn").hidden=false});$("#installBtn").onclick=async()=>{if(deferredPrompt){deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$("#installBtn").hidden=true}};
if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("service-worker.js?v=6.0",{updateViaCache:"none"}).catch(console.error);
generate();refreshFormulaList();requestAnimationFrame(render);
applyViewerLock();
