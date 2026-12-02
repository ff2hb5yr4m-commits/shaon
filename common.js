/* שעון נוכחות — קוד משותף לדף העובד ולדף המנהל */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ym=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
const fT=t=>new Date(t).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'});
const fD=t=>new Date(t).toLocaleDateString('he-IL',{day:'2-digit',month:'2-digit'});
const fW=t=>new Date(t).toLocaleDateString('he-IL',{weekday:'short'});
const fH=ms=>{const m=Math.max(0,Math.round(ms/6e4));return Math.floor(m/60)+'.'+pad(m%60)};
const fClock=ms=>{const s=Math.max(0,Math.floor(ms/1e3));return (s/3600|0)+'.'+pad((s/60|0)%60)+'.'+pad(s%60)};
const money=n=>'₪'+n.toLocaleString('he-IL',{maximumFractionDigits:0});
const isoDate=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const isoTime=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())};
const toMs=v=>v==null?null:typeof v==='number'?v:typeof v.toMillis==='function'?Math.floor(v.toMillis()):null;
const sumMs=list=>list.reduce((a,s)=>a+(s.o?s.o-s.i:0),0);
const inHalf=(t,hf)=>{const n=new Date(t).getDate();return hf==='1'?n<=15:hf==='2'?n>15:true};
function monthRange(m){const [y,mo]=m.split('-').map(Number);return [new Date(y,mo-1,1).getTime(),new Date(y,mo,1).getTime()]}
function rangeTxt(m,hf){const [y,mo]=m.split('-').map(Number),last=new Date(y,mo,0).getDate(),s=hf==='2'?16:1,e=hf==='1'?15:last,f=n=>pad(n)+'.'+pad(mo)+'.'+y;return 'מתאריך '+f(s)+' עד '+f(e)}

/* shifts: [{id,i,o}] in ms; openMs: start of a running shift or null */
function groupDays(shifts,openMs,m,hf){
  const map=new Map(),add=s=>{const k=isoDate(s.i);if(!map.has(k))map.set(k,[]);map.get(k).push(s)};
  shifts.filter(s=>s.i&&ym(s.i)===m&&inHalf(s.i,hf)).forEach(add);
  if(openMs&&ym(openMs)===m&&inHalf(openMs,hf))add({id:'',i:openMs,o:null});
  for(const l of map.values())l.sort((a,b)=>a.i-b.i);
  return [...map].sort((a,b)=>a[0]<b[0]?1:-1);
}
const openDays=new Set(),period={mgr:'all',emp:'all'},folds={mgr:false,emp:false};
function dayHtml(k,list,edit){
  const t=list[0].i,live=list.some(s=>!s.o);let inner='';
  list.forEach((s,j)=>{
    if(j&&list[j-1].o)inner+=`<div class="brk">הפסקה של ${esc(fH(s.i-list[j-1].o))}</div>`;
    const act=!edit?'':s.o?`<button class="lnk" data-edit="${esc(s.id)}">עריכה</button>`:'<button class="lnk" data-close>סגירה עכשיו</button>';
    inner+=`<div class="sh"><div class="lbl"><span>משמרת ${j+1}</span>${act}</div><div class="cell"><small>כניסה</small><b>${esc(fT(s.i))}</b></div><div class="cell"><small>יציאה</small>${s.o?`<b>${esc(fT(s.o))}</b>`:'<span class="tag">עכשיו</span>'}</div><div class="cell tt"><small>סה"כ</small>${s.o?`<b>${esc(fH(s.o-s.i))}</b>`:`<b class="live" data-since="${s.i}"></b>`}</div></div>`;
  });
  return `<details class="day" data-k="${k}"${openDays.has(k)?' open':''}><summary><span class="dt"><span class="dd"><b>${esc(fW(t))}</b>${esc(fD(t))}</span>${list.length>1||live?`<span class="meta2">${list.length>1?`<span class="cnt">${list.length} משמרות</span>`:''}${live?'<span class="tag">במשמרת</span>':''}</span>`:''}</span><span class="hh">${esc(fH(sumMs(list)))}</span></summary><div class="in">${inner}</div></details>`;
}
function foldHtml(scope,m,days,edit){
  const hf=period[scope],[y,mo]=m.split('-').map(Number),last=new Date(y,mo,0).getDate();
  const btn=(v,t)=>`<button type="button" data-half="${v}" data-scope="${scope}" aria-pressed="${hf===v}">${t}</button>`;
  return `<details class="fold" data-scope="${scope}"${folds[scope]?' open':''}><summary><span class="ft">משמרות<small>${esc(rangeTxt(m,hf))}</small></span><span class="cnt">${days.length} ימים</span></summary>
   <div class="fin"><div class="per">${btn('all','כל החודש')}${btn('1','1 עד 15')}${btn('2','16 עד '+last)}</div>
   <div class="days">${days.map(([k,l])=>dayHtml(k,l,edit)).join('')||'<div class="empty">אין משמרות בתקופה הזו</div>'}</div></div></details>`;
}
document.addEventListener('toggle',e=>{const d=e.target;if(!d.classList)return;
  if(d.classList.contains('fold'))folds[d.dataset.scope]=d.open;
  if(d.classList.contains('day'))d.open?openDays.add(d.dataset.k):openDays.delete(d.dataset.k)},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-half]');if(!b)return;period[b.dataset.scope]=b.dataset.half;window.onPeriod&&window.onPeriod(b.dataset.scope)});
setInterval(()=>{for(const el of document.querySelectorAll('.live'))el.textContent=fH(Date.now()-Number(el.dataset.since));window.onTick&&window.onTick()},1000);

function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('v');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('v'),2800)}
function show(id){for(const v of document.querySelectorAll('.view'))v.hidden=v.id!==id}
function fail(e){console.error(e);toast(e&&e.code==='permission-denied'?'אין הרשאה לפעולה הזו':e&&e.code==='unavailable'?'אין חיבור לאינטרנט — הפעולה תישלח כשיחזור':'משהו השתבש, נסו שוב')}
function download(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}

/* ---------- Firebase ---------- */
const CFG=window.FIREBASE_CONFIG||{};
const configured=!!CFG.apiKey&&!/^PASTE/.test(CFG.apiKey);
let auth=null,fs=null,TS=null,FV=null;
if(configured&&window.firebase){
  firebase.initializeApp(CFG);auth=firebase.auth();fs=firebase.firestore();
  TS=firebase.firestore.Timestamp;FV=firebase.firestore.FieldValue;
  auth.getRedirectResult().catch(e=>{console.error(e);toast('ההתחברות נכשלה')});
}
const shiftIdOf=ts=>String(ts.seconds*1000+Math.floor(ts.nanoseconds/1e6));
async function signIn(){
  const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
  try{await auth.signInWithPopup(p)}
  catch(e){if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment','auth/popup-closed-by-browser'].includes(e.code))await auth.signInWithRedirect(p);else if(e.code!=='auth/popup-closed-by-user'&&e.code!=='auth/cancelled-popup-request')fail(e)}
}
const GICON='<svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.3 5.7c4.3-3.9 7-9.8 7-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2 1.4-4.7 2.3-8.6 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
