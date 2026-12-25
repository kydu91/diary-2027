(()=>{
const $=id=>document.getElementById(id);
const HOL={"01-01":"신정","02-06":"설날 연휴","02-07":"설날","02-08":"설날 연휴","02-09":"대체공휴일","03-01":"삼일절","05-01":"노동절","05-03":"대체공휴일","05-05":"어린이날","05-13":"부처님오신날","06-06":"현충일","07-17":"제헌절","07-19":"대체공휴일","08-15":"광복절","08-16":"대체공휴일","09-14":"추석 연휴","09-15":"추석","09-16":"추석 연휴","10-03":"개천절","10-04":"대체공휴일","10-09":"한글날","10-11":"대체공휴일","12-25":"성탄절","12-27":"대체공휴일"};
const MOODS=["😆","🙂","😐","😢","😡"],STORE="diary2027";
const pad=n=>String(n).padStart(2,"0");
const key=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const parse=k=>{const[a,b,c]=k.split("-").map(Number);return new Date(a,b-1,c)};
const holiday=k=>k.startsWith("2027-")?HOL[k.slice(5)]||"":"";
const now=()=>key(new Date());
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const obj=o=>o&&typeof o==="object"&&!Array.isArray(o)?o:{};
const arr=a=>Array.isArray(a)?a:[];
const cleanDay=o=>({note:typeof obj(o).note==="string"?o.note:"",mood:Number.isInteger(obj(o).mood)?o.mood:-1,items:arr(obj(o).items).filter(i=>i&&i.tx).map(i=>({...i})),habits:arr(obj(o).habits).slice()});
const clean=o=>{o=obj(o);return{days:Object.fromEntries(Object.entries(obj(o.days)).filter(([k])=>/^\d{4}-\d\d-\d\d$/.test(k)).map(([k,v])=>[k,cleanDay(v)])),
  months:{...obj(o.months)},weeks:mondayKeys(obj(o.weeks)),habits:arr(o.habits).filter(h=>h&&h.name),ddays:arr(o.ddays).filter(d=>d&&d.name&&/^\d{4}-\d\d-\d\d$/.test(d.date)),backup:o.backup||""}};

// 예전에 일요일 기준으로 저장한 주간 목표는 다음 날(월요일)로 옮긴다
const mondayKeys=w=>{const out={};for(const[k,v] of Object.entries(w)){const d=parse(k);if(d.getDay()===0)d.setDate(d.getDate()+1);const m=key(d);if(!out[m]||k===m)out[m]=v}return out};
const status=t=>{$("status").textContent=t};
let data=clean({}),broken=false;
function load(){
  try{const raw=localStorage.getItem(STORE);if(raw)data=clean(JSON.parse(raw))}
  catch(e){broken=true;status("저장된 기록을 읽지 못했어요. 덮어쓰지 않도록 저장을 멈췄어요.")}
}
function save(){
  if(broken)return;
  try{localStorage.setItem(STORE,JSON.stringify(data))}
  catch(e){status("저장하지 못했어요. 저장 공간이나 브라우저 설정을 확인해 주세요.")}
}
const day=k=>data.days[k]||cleanDay();
function change(k,fn){const e=cleanDay(data.days[k]);fn(e);data.days[k]=e;save()}
const has=e=>e.note||e.mood>=0||e.items.length||e.habits.length;

let cur=now().startsWith("2027")?now():"2027-01-01",view="day",kind="todo";
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
function delBtn(fn){const b=el("button","×");b.type="button";b.setAttribute("aria-label","삭제");
  b.onclick=()=>{if(b.textContent==="×"){b.textContent="삭제?";setTimeout(()=>b.textContent="×",3000);return}fn();render()};return b}
const dleft=(date,from)=>Math.round((parse(date)-parse(from))/864e5);
const dlabel=n=>n===0?"D-DAY":n>0?"D-"+n:"D+"+(-n);
const yesterdayTodos=()=>{const d=parse(cur);d.setDate(d.getDate()-1);const k=key(d);return[k,day(k).items.filter(i=>i.k==="todo"&&!i.done)]};

const weekStart=k=>{const d=parse(k);d.setDate(d.getDate()-(d.getDay()+6)%7);return d}; // 월요일 시작
const md=d=>(d.getMonth()+1)+"/"+d.getDate();

function renderDay(){
  const mon=weekStart(cur),sun=new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+6);
  $("wTitle").textContent=`이번 주 목표 (${md(mon)} ~ ${md(sun)})`;
  $("wGoal").value=data.weeks[key(mon)]||"";
  const d=parse(cur),e=day(cur);
  $("title").textContent=`${d.getMonth()+1}월 ${d.getDate()}일 ${"일월화수목금토"[d.getDay()]}요일`;
  $("hol").textContent=[d.getFullYear()!==2027?d.getFullYear()+"년":"",holiday(cur)].filter(Boolean).join(" ");
  $("ddays").replaceChildren(...data.ddays.filter(x=>x.date>=cur).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3).map(x=>el("span",`${x.name} ${dlabel(dleft(x.date,cur))}`)));
  $("items").replaceChildren(...e.items.map(it=>{
    const li=el("li",null,it.k==="todo"&&it.done?"done":"");
    if(it.k==="todo"){const c=el("input");c.type="checkbox";c.checked=!!it.done;c.setAttribute("aria-label","완료");
      c.onchange=()=>{change(cur,x=>x.items.find(i=>i.id===it.id).done=c.checked);renderDay()};li.append(c)}
    else li.append(el("time",it.at||"·"));
    li.append(el("span",it.tx,"tx"),delBtn(()=>change(cur,x=>x.items=x.items.filter(i=>i.id!==it.id))));return li}));
  if(!e.items.length)$("items").append(el("li","아직 기록이 없어요.","sub"));
  const[,left]=yesterdayTodos();
  $("carry").hidden=!left.length;$("carry").textContent=`전날 못 한 일 ${left.length}개 가져오기`;
  $("habits").replaceChildren(...data.habits.map(h=>{const b=el("button",h.name);b.type="button";b.setAttribute("aria-pressed",e.habits.includes(h.id));
    b.onclick=()=>{change(cur,x=>x.habits=x.habits.includes(h.id)?x.habits.filter(i=>i!==h.id):[...x.habits,h.id]);renderDay()};return b}));
  if(!data.habits.length)$("habits").append(el("span","설정에서 습관을 추가해 보세요.","sub"));
  [...$("moods").children].forEach((b,i)=>b.setAttribute("aria-pressed",e.mood===i));
  $("note").value=e.note;
}
function renderMonth(){
  const d=parse(cur),y=d.getFullYear(),m=d.getMonth(),mk=cur.slice(0,7),len=new Date(y,m+1,0).getDate();
  $("mTitle").textContent=`${y}년 ${m+1}월`;
  const cells=[..."일월화수목금토"].map((w,i)=>el("div",w,"sub "+(i===0?"sun":i===6?"sat":"")));
  for(let i=0;i<new Date(y,m,1).getDay();i++)cells.push(el("div"));
  const keys=[];
  for(let n=1;n<=len;n++){
    const k=key(new Date(y,m,n)),w=parse(k).getDay(),e=day(k),h=holiday(k);keys.push(k);
    const b=el("button",null,k===now()?"today":"");
    b.append(el("span",n,h||w===0?"sun":w===6?"sat":""));
    // 공휴일 이름, D-day, 할 일 순서로 3줄까지 보여준다
    const plans=[...(h?[[h,"ev hd"]]:[]),...data.ddays.filter(x=>x.date===k).map(x=>[x.name,"ev dd"]),
      ...e.items.filter(i=>i.k==="todo").map(i=>[i.tx,i.done?"ev done":"ev"])];
    const shown=plans.length>3?2:plans.length;
    for(const[text,cls] of plans.slice(0,shown))b.append(el("small",text,cls));
    if(plans.length>shown)b.append(el("small","+"+(plans.length-shown),"more"));
    if(!plans.length&&has(e))b.append(el("small","•","more"));
    b.setAttribute("aria-label",[`${m+1}월 ${n}일`,...plans.map(p=>p[0])].join(", "));b.title=h;
    b.onclick=()=>{cur=k;show("day")};cells.push(b)}
  $("cal").replaceChildren(...cells);
  $("goal").value=data.months[mk]||"";
  const rows=[];
  for(let w=weekStart(key(new Date(y,m,1)));w<=new Date(y,m,len);w=new Date(w.getFullYear(),w.getMonth(),w.getDate()+7)){
    const k=key(w),end=new Date(w.getFullYear(),w.getMonth(),w.getDate()+6);
    const label=el("label",`${md(w)} ~ ${md(end)}`),box=el("textarea");
    box.id="w"+k;label.htmlFor=box.id;box.value=data.weeks[k]||"";box.oninput=()=>{data.weeks[k]=box.value;save()};
    rows.push(label,box)}
  $("weeks").replaceChildren(...rows);
  const es=keys.map(day),todos=es.flatMap(e=>e.items.filter(i=>i.k==="todo"));
  const lines=[`기록한 날 ${es.filter(has).length} / ${len}일`,`할 일 완료 ${todos.filter(i=>i.done).length} / ${todos.length}개`];
  const moods=MOODS.map((x,i)=>[x,es.filter(e=>e.mood===i).length]).filter(a=>a[1]);
  if(moods.length)lines.push("기분 "+moods.map(([x,n])=>x+n).join("  "));
  for(const h of data.habits)lines.push(`${h.name} ${es.filter(e=>e.habits.includes(h.id)).length}일`);
  $("stats").replaceChildren(...lines.map(t=>el("div",t)));
}
function renderFind(){
  const q=$("q").value.trim().toLowerCase(),out=[];
  if(q)for(const k of Object.keys(data.days).sort())for(const t of [...day(k).items.map(i=>i.tx),day(k).note]){
    const at=String(t).toLowerCase().indexOf(q);if(at<0)continue;
    const b=el("button",`${k}  ${String(t).slice(Math.max(0,at-20),at+60)}`,"hit");b.onclick=()=>{cur=k;show("day")};out.push(b)}
  $("hits").replaceChildren(...out);
  if(!out.length)$("hits").append(el("p",q?"찾는 내용이 없어요.":"찾을 단어를 입력하세요.","sub"));
}
function renderSet(){
  $("hList").replaceChildren(...data.habits.map(h=>{const li=el("li");li.append(el("span",h.name,"tx"),delBtn(()=>{data.habits=data.habits.filter(x=>x.id!==h.id);save()}));return li}));
  $("dList").replaceChildren(...data.ddays.map(x=>{const li=el("li");li.append(el("span",`${x.name} · ${x.date} · ${dlabel(dleft(x.date,now()))}`,"tx"),delBtn(()=>{data.ddays=data.ddays.filter(y=>y.id!==x.id);save()}));return li}));
  $("bk").textContent=data.backup?"마지막 백업: "+data.backup:"아직 백업한 적이 없어요.";
}
function render(){({day:renderDay,month:renderMonth,find:renderFind,set:renderSet})[view]()}
function show(v){view=v;for(const [s,t] of [["day","tDay"],["month","tMonth"],["find","tFind"],["set","tSet"]]){$(s).hidden=s!==v;$(t).setAttribute("aria-pressed",s===v)}render()}
const go=n=>{const d=parse(cur);d.setDate(d.getDate()+n);cur=key(d);render()};
const goMonth=n=>{const d=parse(cur);cur=key(new Date(d.getFullYear(),d.getMonth()+n,1));render()};

MOODS.forEach((m,i)=>{const b=el("button",m);b.type="button";b.setAttribute("aria-label","기분 "+(i+1));
  b.onclick=()=>{change(cur,e=>e.mood=e.mood===i?-1:i);renderDay()};$("moods").append(b)});
$("tDay").onclick=()=>show("day");$("tMonth").onclick=()=>show("month");$("tFind").onclick=()=>show("find");$("tSet").onclick=()=>show("set");
$("today").onclick=()=>{cur=now();show("day")};
$("prev").onclick=()=>go(-1);$("next").onclick=()=>go(1);
$("mPrev").onclick=()=>goMonth(-1);$("mNext").onclick=()=>goMonth(1);
const setKind=k=>{kind=k;$("kLog").setAttribute("aria-pressed",k==="log");$("kTodo").setAttribute("aria-pressed",k==="todo");
  $("quick").placeholder=k==="log"?"지금 뭐 했어? 한 줄 쓰고 엔터":"할 일 쓰고 엔터"};
$("kLog").onclick=()=>setKind("log");$("kTodo").onclick=()=>setKind("todo");
$("add").onsubmit=ev=>{ev.preventDefault();const tx=$("quick").value.trim();if(!tx)return;const t=new Date();
  change(cur,e=>e.items.push({id:uid(),k:kind,tx,at:cur===now()?pad(t.getHours())+":"+pad(t.getMinutes()):"",done:false}));
  $("quick").value="";renderDay()};
$("carry").onclick=()=>{const[k,left]=yesterdayTodos(),ids=left.map(i=>i.id);
  change(cur,e=>e.items.push(...left));change(k,e=>e.items=e.items.filter(i=>!ids.includes(i.id)));renderDay()};
$("note").oninput=()=>change(cur,e=>e.note=$("note").value);
$("goal").oninput=()=>{data.months[cur.slice(0,7)]=$("goal").value;save()};
$("wGoal").oninput=()=>{data.weeks[key(weekStart(cur))]=$("wGoal").value;save()};
$("q").oninput=renderFind;
$("hForm").onsubmit=ev=>{ev.preventDefault();const name=$("hName").value.trim();if(!name)return;data.habits.push({id:uid(),name});save();$("hName").value="";renderSet()};
$("dForm").onsubmit=ev=>{ev.preventDefault();const name=$("dName").value.trim(),date=$("dDate").value;if(!name||!date){status("이름과 날짜를 모두 넣어 주세요.");return}
  data.ddays.push({id:uid(),name,date});save();$("dForm").reset();status("");renderSet()};
$("export").onclick=()=>{data.backup=now();save();
  const a=el("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:"application/json"}));a.download=`diary-backup-${now()}.json`;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);renderSet()};
$("import").onclick=()=>$("file").click();
$("file").onchange=async()=>{const f=$("file").files[0];if(!f)return;
  try{const raw=JSON.parse(await f.text());if(!raw||!raw.days)throw 0;const x=clean(raw);
    // 합치기: 같은 날짜는 백업 쪽을 쓰고, 나머지는 그대로 둔다
    const join=(a,b)=>[...new Map([...a,...b].map(i=>[i.id,i])).values()];
    data={days:{...data.days,...x.days},months:{...data.months,...x.months},weeks:{...data.weeks,...x.weeks},habits:join(data.habits,x.habits),ddays:join(data.ddays,x.ddays),backup:data.backup};
    broken=false;save();status("백업을 불러왔어요.");render()}
  catch(e){status("다이어리 백업 파일이 아니에요.")}
  $("file").value=""};
window.addEventListener("storage",e=>{if(e.key===STORE){load();render()}});

// 좌우로 밀어서 탭 이동. 지금 입력 중인 칸에서 시작한 동작은 커서 이동으로 남겨둔다
const TABS=["day","month","find","set"];
// 화면이 손가락을 따라오다가, 충분히 밀었거나 빠르게 튕기면 옆 탭이 미끄러져 들어온다
let touch=null,sliding=false;
const calm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const slide=(node,from,to,ms)=>calm()?Promise.resolve():node.animate(
  [{transform:`translateX(${from}px)`},{transform:`translateX(${to}px)`}],{duration:ms,easing:"cubic-bezier(.22,.8,.36,1)",fill:"forwards"}).finished.then(a=>a.cancel());
document.addEventListener("touchstart",e=>{const t=e.touches[0],el=e.target;
  touch=!sliding&&e.touches.length===1&&!(el===document.activeElement&&/^(INPUT|TEXTAREA)$/.test(el.tagName))?{x:t.clientX,y:t.clientY,at:e.timeStamp,dx:0,on:false}:null},{passive:true});
document.addEventListener("touchmove",e=>{if(!touch)return;const t=e.touches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;
  if(!touch.on){
    if(Math.abs(dy)>10&&Math.abs(dy)>=Math.abs(dx)){touch=null;return} // 세로 스크롤
    if(Math.abs(dx)<=Math.abs(dy)){return}
    if(e.cancelable)e.preventDefault();
    if(Math.abs(dx)<10)return;
    touch.on=true;
  }
  if(e.cancelable)e.preventDefault(); // 아이폰이 가로 동작을 가져가지 않게 한다
  touch.dx=dx;
  const end=!TABS[TABS.indexOf(view)+(dx<0?1:-1)];
  $(view).style.transform=`translateX(${end?dx*.25:dx}px)`;
},{passive:false});
async function release(cancelled,time){
  const g=touch;touch=null;if(!g||!g.on)return;
  const node=$(view),w=node.offsetWidth,dir=g.dx<0?1:-1,next=TABS[TABS.indexOf(view)+dir];
  const at=next?g.dx:g.dx*.25,flick=Math.abs(g.dx)>30&&time-g.at<250;
  sliding=true;node.style.transform="";
  try{
    if(cancelled||!next||!(flick||Math.abs(g.dx)>w*.25)){await slide(node,at,0,200);return}
    await slide(node,at,-dir*w,140);
    document.activeElement?.blur();show(next);window.scrollTo(0,0);
    await slide($(next),dir*w,0,240);
  }finally{sliding=false}
}
document.addEventListener("touchend",e=>release(false,e.timeStamp));
document.addEventListener("touchcancel",e=>release(true,e.timeStamp));

$("ver").textContent="앱 버전 10";
load();show("day");
navigator.storage?.persist?.().catch(()=>{});
if("serviceWorker" in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{});
})();
