(()=>{
const $=id=>document.getElementById(id);
const HOL={"01-01":"신정","02-06":"설날 연휴","02-07":"설날","02-08":"설날 연휴","02-09":"대체공휴일","03-01":"삼일절","05-01":"노동절","05-03":"대체공휴일","05-05":"어린이날","05-13":"부처님오신날","06-06":"현충일","07-17":"제헌절","07-19":"대체공휴일","08-15":"광복절","08-16":"대체공휴일","09-14":"추석 연휴","09-15":"추석","09-16":"추석 연휴","10-03":"개천절","10-04":"대체공휴일","10-09":"한글날","10-11":"대체공휴일","12-25":"성탄절","12-27":"대체공휴일"};
const MOODS=["😆","🙂","😐","😢","😡"],STORE="diary2027";
const pad=n=>String(n).padStart(2,"0");
const key=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const parse=k=>{const[a,b,c]=k.split("-").map(Number);return new Date(a,b-1,c)};
const holiday=k=>k.startsWith("2027-")?HOL[k.slice(5)]||"":k==="2026-12-25"?"성탄절":"";
const now=()=>key(new Date());
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const obj=o=>o&&typeof o==="object"&&!Array.isArray(o)?o:{};
const arr=a=>Array.isArray(a)?a:[];
const cleanDay=o=>({note:typeof obj(o).note==="string"?o.note:"",mood:Number.isInteger(obj(o).mood)?o.mood:-1,items:arr(obj(o).items).filter(i=>i&&i.tx).map(i=>({...i})),habits:arr(obj(o).habits).slice(),rdone:arr(obj(o).rdone).slice(),rskip:arr(obj(o).rskip).slice()});
const clean=o=>{o=obj(o);return{days:Object.fromEntries(Object.entries(obj(o.days)).filter(([k])=>/^\d{4}-\d\d-\d\d$/.test(k)).map(([k,v])=>[k,cleanDay(v)])),
  months:{...obj(o.months)},weeks:mondayKeys(obj(o.weeks)),habits:arr(o.habits).filter(h=>h&&h.name),repeats:arr(o.repeats).filter(r=>r&&r.tx&&["daily","weekly","monthly"].includes(r.cycle)&&/^\d{4}-\d\d-\d\d$/.test(r.from)),ddays:arr(o.ddays).filter(d=>d&&d.name&&/^\d{4}-\d\d-\d\d$/.test(d.date)),backup:o.backup||"",since:o.since||"",size:["l","xl"].includes(o.size)?o.size:""}};

// 예전에 일요일 기준으로 저장한 주간 목표는 다음 날(월요일)로 옮긴다
const mondayKeys=w=>{const out={};for(const[k,v] of Object.entries(w)){const d=parse(k);if(d.getDay()===0)d.setDate(d.getDate()+1);const m=key(d);if(!out[m]||k===m)out[m]=v}return out};
let statusTimer;
const status=(t,stay)=>{clearTimeout(statusTimer);$("status").textContent=t;if(t&&!stay)statusTimer=setTimeout(()=>$("status").textContent="",5000)};
const union=(a,b)=>[...new Set([...a,...b])];
const byId=(mine,theirs)=>[...new Map([...theirs,...mine].map(i=>[i.id,i])).values()];
const text=(a,b)=>!a?b||"":!b||a.includes(b)?a:b.includes(a)?b:a+"\n"+b;
function merge(mine,x){
  const days={...x.days,...mine.days},months={...x.months,...mine.months},weeks={...x.weeks,...mine.weeks};
  for(const k of Object.keys(x.days))if(mine.days[k]){const a=mine.days[k],b=x.days[k];
    days[k]={note:text(a.note,b.note),mood:a.mood>=0?a.mood:b.mood,items:byId(a.items,b.items),habits:union(a.habits,b.habits),rdone:union(a.rdone,b.rdone),rskip:union(a.rskip,b.rskip)}}
  for(const k in x.months)months[k]=text(mine.months[k],x.months[k]);
  for(const k in x.weeks)weeks[k]=text(mine.weeks[k],x.weeks[k]);
  return{...mine,days,months,weeks,habits:byId(mine.habits,x.habits),ddays:byId(mine.ddays,x.ddays),repeats:byId(mine.repeats,x.repeats)};
}
let data=clean({}),broken=false;
function load(){
  try{const raw=localStorage.getItem(STORE);if(raw)data=clean(JSON.parse(raw))}
  catch(e){broken=true;document.body.classList.add("broken");status("저장된 기록을 읽지 못했어요. 덮어쓰지 않도록 저장을 멈췄어요. 원본을 내려받거나 백업을 불러와 주세요.",true)}
}
function save(){
  hideUndo(); // 다른 걸 바꾸면 되돌리기는 닫는다
  if(broken)return;
  try{localStorage.setItem(STORE,JSON.stringify(data))}
  catch(e){status("저장하지 못했어요. 저장 공간이나 브라우저 설정을 확인해 주세요.",true)}
}
const day=k=>data.days[k]||cleanDay();
function change(k,fn){const e=cleanDay(data.days[k]);fn(e);data.days[k]=e;save()}
const has=e=>e.note||e.mood>=0||e.items.length||e.habits.length||e.rdone.length;

let cur=now(),view="month",kind="todo",shown=now().slice(0,7);
// 달력 아래 목록이 보여주는 날짜
const picked=()=>cur.startsWith(shown)?cur:now().startsWith(shown)?now():shown+"-01";
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
function icon(name){const NS="http://www.w3.org/2000/svg",s=document.createElementNS(NS,"svg"),u=document.createElementNS(NS,"use");
  s.setAttribute("class","i");s.setAttribute("aria-hidden","true");u.setAttribute("href","#i-"+name);s.append(u);return s}
function hit(label,body){const b=el("button",null,"hit");b.type="button";b.append(el("span",label,"sub"),body);return b}
function delBtn(fn){const b=el("button",null,"icon");b.append(icon("del"));b.type="button";b.setAttribute("aria-label","삭제");
  b.onclick=()=>{const before=JSON.parse(JSON.stringify(data));fn();render();offerUndo(before)};return b}
let undoTimer,undoFrom=null;
function hideUndo(){clearTimeout(undoTimer);undoFrom=null;$("undo").hidden=true}
function offerUndo(before,label="삭제했어요"){$("undoText").textContent=label;undoFrom=before;$("undo").hidden=false;undoTimer=setTimeout(hideUndo,6000)}
$("undoBtn").onclick=()=>{if(!undoFrom)return;data=clean(undoFrom);save();render()};
const applySize=()=>{document.documentElement.dataset.size=data.size;for(const b of $("sizes").children)b.setAttribute("aria-pressed",b.dataset.v===data.size)};
const dleft=(date,from)=>Math.round((parse(date)-parse(from))/864e5);
const dlabel=n=>n===0?"D-DAY":n>0?"D-"+n:"D+"+(-n);
// 최근 7일 동안 못 끝낸 할 일 (반복 일정은 제외)
const leftovers=()=>{const out=[];for(let i=7;i>0;i--){const d=parse(cur);d.setDate(d.getDate()-i);const k=key(d);for(const it of day(k).items)if(it.k==="todo"&&!it.done)out.push([k,it])}return out};
const weekdays=r=>Array.isArray(r.days)&&r.days.length?r.days:[parse(r.from).getDay()];
const monthDay=r=>r.dom||+r.from.slice(8);
const repeatsOn=(r,k)=>k>=r.from&&(!r.until||k<=r.until)&&(!r.end||k<=r.end)&&(r.cycle==="daily"||(r.cycle==="weekly"?weekdays(r).includes(parse(k).getDay()):+k.slice(8)===Math.min(monthDay(r),new Date(+k.slice(0,4),+k.slice(5,7),0).getDate())));
// "3시 치과", "오전 9:30 회의"처럼 앞에 쓴 시각. 오전/오후가 없는 1~7시는 오후로 본다
const timeOf=t=>{const m=/^\s*(오전|오후)?\s*(\d{1,2})(?::(\d\d)|시(?!간)\s*(?:(\d{1,2})분|(반))?)(?=\s|$|에|까지|부터|쯤)/.exec(t);if(!m)return null;
  let h=+m[2];const min=+(m[3]||m[4]||(m[5]?30:0));if(h>23||min>59)return null;
  if(m[1]==="오후"&&h<12)h+=12;else if(m[1]==="오전"&&h===12)h=0;else if(!m[1]&&h>=1&&h<=7&&m[2].length===1)h+=12;return h*60+min};
const noTime=t=>timeOf(t)===null?t:t.replace(/^\s*(오전|오후)?\s*\d{1,2}(:\d\d|시\s*(\d{1,2}분|반)?)(에|까지|부터|쯤)?\s*/,"")||t;
function itemsFor(k){
  const e=day(k),list=[...e.items,...data.repeats.filter(r=>repeatsOn(r,k)&&!e.rskip.includes(r.id)).map(r=>({id:r.id,k:"todo",tx:r.tx,done:e.rdone.includes(r.id),rep:true}))];
  const rank=i=>i.k!=="todo"?1e5:timeOf(i.tx)??1e4;
  return list.sort((a,b)=>rank(a)-rank(b));
}
function setDone(k,it,done){change(k,x=>{if(it.rep)x.rdone=done?[...x.rdone,it.id]:x.rdone.filter(i=>i!==it.id);else x.items.find(i=>i.id===it.id).done=done})}
// 글자를 누르면 그 자리에서 고친다
function startEdit(k,it,span){
  const box=el("input",null,"tx");box.value=it.tx;box.maxLength=200;box.setAttribute("aria-label","내용 고치기");
  let over=false;
  const end=keep=>{if(over)return;over=true;const tx=box.value.trim();
    if(keep&&tx&&tx!==it.tx)change(k,x=>{const t=x.items.find(i=>i.id===it.id);if(t)t.tx=tx});setTimeout(render)};
  box.onblur=()=>end(true);box.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)box.blur();if(e.key==="Escape"){end(false)}};
  span.replaceWith(box);box.focus();
}
function move(k,it,to){
  if(!to||to===k)return;
  const before=JSON.parse(JSON.stringify(data)),item=day(k).items.find(i=>i.id===it.id);if(!item)return;
  change(to,x=>x.items.push(item));change(k,x=>x.items=x.items.filter(i=>i.id!==it.id));render();
  offerUndo(before,`${md(parse(to))}로 옮겼어요`);
}
function moveBar(k,it){
  const bar=el("div",null,"move"),next=parse(k);next.setDate(next.getDate()+1);
  const tom=el("button","다음 날로"),date=el("input"),go=el("button","옮기기");tom.type=go.type="button";
  date.type="date";date.value=key(next);date.setAttribute("aria-label","옮길 날짜");
  tom.onclick=()=>move(k,it,key(next));go.onclick=()=>move(k,it,date.value);
  bar.append(tom,date,go);return bar;
}
function row(k,it){
  const li=el("li",null,it.k==="todo"&&it.done?"done":"");
  if(it.k==="todo"){const c=el("input");c.type="checkbox";c.checked=!!it.done;c.setAttribute("aria-label",it.tx+" 완료");
    c.onchange=()=>{setDone(k,it,c.checked);render()};const ck=el("label",null,"ck");ck.append(c);li.append(ck)}
  else li.append(el("time",it.at||"·"));
  const text=el("span",it.tx,"tx");
  if(it.rep){const r=el("small",null,"sub rep");r.append(icon("rep"),"반복");text.append(r)}else text.onclick=()=>startEdit(k,it,text);
  li.append(text);
  if(!it.rep){const mv=el("button",null,"icon");mv.append(icon("move"));mv.type="button";mv.setAttribute("aria-label",it.tx+" 날짜 옮기기");
    mv.onclick=()=>{const open=li.querySelector(".move");if(open){open.remove();return}li.append(moveBar(k,it))};li.append(mv)}
  li.append(delBtn(()=>change(k,x=>{if(it.rep)x.rskip=[...x.rskip,it.id];else x.items=x.items.filter(i=>i.id!==it.id)})));
  return li;
}

const weekStart=k=>{const d=parse(k);d.setDate(d.getDate()-(d.getDay()+6)%7);return d}; // 월요일 시작
const md=d=>(d.getMonth()+1)+"/"+d.getDate();

// cur까지 이어진 날 수. 그날을 아직 안 했으면 전날까지를 센다
function streak(id,from){const d=parse(from),did=()=>day(key(d)).habits.includes(id);if(!did())d.setDate(d.getDate()-1);
  let n=0;while(did()){n++;d.setDate(d.getDate()-1)}return n}
function renderPast(){
  const base=parse(cur),out=[];
  for(const[label,back] of [["지난달 오늘",1],["작년 오늘",12]]){
    const d=new Date(base.getFullYear(),base.getMonth()-back,base.getDate());if(d.getDate()!==base.getDate())continue;
    const k=key(d),e=day(k),lines=[...e.items.map(i=>i.tx),e.note.split("\n")[0]].filter(Boolean);
    if(!lines.length&&e.mood<0)continue;
    const b=hit(label,[e.mood>=0?MOODS[e.mood]:"",lines.slice(0,3).join(" · ")].filter(Boolean).join(" "));b.onclick=()=>{cur=k;render();window.scrollTo(0,0)};out.push(b)}
  $("past").replaceChildren(...out);
}
function renderDay(){
  const mon=weekStart(cur),sun=new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+6);
  $("wTitle").textContent=`이번 주 목표 (${md(mon)} ~ ${md(sun)})`;
  $("wGoal").value=data.weeks[key(mon)]||"";
  const d=parse(cur),e=day(cur);
  $("title").textContent=`${d.getMonth()+1}월 ${d.getDate()}일 ${"일월화수목금토"[d.getDay()]}요일`;
  $("hol").textContent=[d.getFullYear()!==2027?d.getFullYear()+"년":"",holiday(cur)].filter(Boolean).join(" ");
  $("ddays").replaceChildren(...data.ddays.filter(x=>x.date>=cur||x.keep).sort((a,b)=>Math.abs(dleft(a.date,cur))-Math.abs(dleft(b.date,cur))).slice(0,5).map(x=>el("span",`${x.name} ${dlabel(dleft(x.date,cur))}`)));
  const list=itemsFor(cur);
  $("items").replaceChildren(...list.map(it=>row(cur,it)));
  if(!list.length)$("items").append(el("li","아직 기록이 없어요.","sub"));
  const left=leftovers();
  $("carry").hidden=cur!==now()||!left.length;$("carry").textContent=`지난 7일 못 한 일 ${left.length}개 가져오기`;
  $("habits").replaceChildren(...data.habits.map(h=>{const n=streak(h.id,cur),b=el("button",n>1?`${h.name} · ${n}일째`:h.name);b.type="button";b.setAttribute("aria-pressed",e.habits.includes(h.id));
    b.onclick=()=>{change(cur,x=>x.habits=x.habits.includes(h.id)?x.habits.filter(i=>i!==h.id):[...x.habits,h.id]);renderDay()};return b}));
  if(!data.habits.length)$("habits").append(el("span","설정에서 습관을 추가해 보세요.","sub"));
  [...$("moods").children].forEach((b,i)=>b.setAttribute("aria-pressed",e.mood===i));
  $("note").value=e.note;
  renderPast();
}
function renderMonth(){
  const today=now(),td=parse(today);
  $("todayLine").textContent=`오늘 ${td.getMonth()+1}월 ${td.getDate()}일 ${"일월화수목금토"[td.getDay()]}요일`+(holiday(today)?" · "+holiday(today):"");
  const last=data.backup||data.since,old=last?dleft(today,last):0;
  $("remind").hidden=!(old>30&&Object.keys(data.days).length);
  $("remind").textContent=`${data.backup?"백업한 지":"백업 없이"} ${old}일 지났어요. 눌러서 백업하기`;
  const sel=picked(),sd=parse(sel),name=sel===today?"오늘":`${sd.getMonth()+1}월 ${sd.getDate()}일`;
  $("pickTitle").textContent=`${name} 할 일`;$("tQuick").placeholder=`${name} 할 일 쓰고 엔터`;$("goToday").textContent=`${name} 기록하기`;
  const mine=itemsFor(sel).filter(i=>i.k==="todo");
  $("todayList").replaceChildren(...mine.map(it=>row(sel,it)));
  if(!mine.length)$("todayList").append(el("li","할 일이 없어요.","sub"));
  const d=parse(shown+"-01"),y=d.getFullYear(),m=d.getMonth(),mk=shown,len=new Date(y,m+1,0).getDate();
  $("mTitle").textContent=`${y}년 ${m+1}월`;
  const cells=[..."일월화수목금토"].map((w,i)=>el("div",w,"sub "+(i===0?"sun":i===6?"sat":"")));
  for(let i=0;i<new Date(y,m,1).getDay();i++)cells.push(el("div"));
  const keys=[];
  for(let n=1;n<=len;n++){
    const k=key(new Date(y,m,n)),w=parse(k).getDay(),e=day(k),h=holiday(k);keys.push(k);
    const b=el("button",null,(k===now()?"today ":"")+(k===picked()?"sel":""));b.type="button";
    b.append(el("span",n,h||w===0?"sun":w===6?"sat":""));
    if(e.mood>=0)b.dataset.mood=e.mood;
    // 공휴일 이름, D-day, 할 일 순서로 3줄까지 보여준다
    const plans=[...(h?[[h,"ev hd"]]:[]),...data.ddays.filter(x=>x.date===k).map(x=>[x.name,"ev dd"]),
      ...itemsFor(k).filter(i=>i.k==="todo").map(i=>[noTime(i.tx),i.done?"ev done":"ev"])];
    const shown=plans.length>3?2:plans.length;
    for(const[text,cls] of plans.slice(0,shown))b.append(el("small",text,cls));
    if(plans.length>shown)b.append(el("small","+"+(plans.length-shown),"more"));
    if(!plans.length&&has(e))b.append(el("small","•","more"));
    b.setAttribute("aria-label",[`${m+1}월 ${n}일`,...plans.map(p=>p[0])].join(", "));b.title=itemsFor(k).map(i=>i.tx).join(", ");    b.onclick=()=>{if(k===picked()){cur=k;show("day")}else{cur=k;renderMonth()}};cells.push(b)}
  $("cal").replaceChildren(...cells);
  $("goal").value=data.months[mk]||"";
  const rows=[],first=weekStart(key(new Date(y,m,1))),openKey=key(weekStart(shown===today.slice(0,7)?today:shown+"-01"));
  for(let w=first;w<=new Date(y,m,len);w=new Date(w.getFullYear(),w.getMonth(),w.getDate()+7)){
    const k=key(w),end=new Date(w.getFullYear(),w.getMonth(),w.getDate()+6);
    const wrap=el("details"),sum=el("summary"),box=el("textarea");
    const head=()=>{sum.textContent=`${md(w)} ~ ${md(end)}`+(data.weeks[k]?" · "+data.weeks[k].split("\n")[0]:"")};head();
    box.id="w"+k;box.value=data.weeks[k]||"";box.setAttribute("aria-label",`${md(w)} 주 목표`);box.oninput=()=>{data.weeks[k]=box.value;save();head()};
    wrap.open=k===openKey;wrap.append(sum,box);rows.push(wrap)}
  $("weeks").replaceChildren(...rows);
  const es=keys.map(day),todos=keys.flatMap(k=>itemsFor(k).filter(i=>i.k==="todo"));
  const lines=[["기록한 날",`${es.filter(has).length} / ${len}일`],["할 일 완료",`${todos.filter(i=>i.done).length} / ${todos.length}개`]];
  const moods=MOODS.map((x,i)=>[x,es.filter(e=>e.mood===i).length]).filter(a=>a[1]);
  if(moods.length)lines.push(["기분",moods.map(([x,n])=>x+n).join("  ")]);
  for(const h of data.habits)lines.push([h.name,`${es.filter(e=>e.habits.includes(h.id)).length}일`]);
  $("stats").replaceChildren(...lines.map(([t,v])=>{const d=el("div");d.append(el("dt",t),el("dd",v));return d}));
}
function renderFind(){
  const q=$("q").value.trim().toLowerCase(),out=[];
  const found=[...Object.keys(data.days).flatMap(k=>[...day(k).items.map(i=>[k,i.tx,k]),[k,day(k).note,k]]),
    ...Object.entries(data.weeks).map(([k,t])=>[k,t,k+" 주간 목표"]),...Object.entries(data.months).map(([k,t])=>[k+"-01",t,k+" 월간 목표"]),
    ...data.repeats.filter(r=>!r.until).map(r=>[r.from,r.tx,r.from+"부터 반복"])].sort((a,b)=>a[0].localeCompare(b[0]));
  if(q)for(const[k,t,head] of found){
    const at=String(t).toLowerCase().indexOf(q);if(at<0)continue;
    const b=hit(head,String(t).slice(Math.max(0,at-20),at+60));b.onclick=()=>{cur=k;show("day")};out.push(b)}
  $("hits").replaceChildren(...out);
  if(!out.length)$("hits").append(el("p",q?"찾는 내용이 없어요.":"찾을 단어를 입력하세요.","sub"));
}
const CYCLE={daily:()=>"매일",weekly:r=>"매주 "+[1,2,3,4,5,6,0].filter(n=>weekdays(r).includes(n)).map(n=>"일월화수목금토"[n]).join("·")+"요일",monthly:r=>"매월 "+monthDay(r)+"일"};
const editing={h:null,d:null,r:null};
const forms={h:["hForm",["hName"]],d:["dForm",["dName","dDate","dKeep"]],r:["rForm",["rText","rCycle","rDate","rEnd"]]};
function setEditing(type,item,values){
  const[form,ids]=forms[type];editing[type]=item?item.id:null;
  $(form).querySelector("button[type=submit]").textContent=item?"저장":"추가";
  if(item)ids.forEach((id,i)=>{if($(id).type==="checkbox")$(id).checked=!!values[i];else $(id).value=values[i]});
  else{$(form).reset();if(type==="r")$("rDate").value=now()}
  if(type==="r")showDays(item?weekdays(item):[]);
}
function setRow(type,item,label,values,remove){
  const li=el("li"),name=el("button",label,"tx pick");name.type="button";
  name.onclick=()=>{setEditing(type,editing[type]===item.id?null:item,values);$(forms[type][0]).scrollIntoView({block:"center"})};
  li.append(name,delBtn(()=>{remove();if(editing[type]===item.id)setEditing(type,null)}));return li;
}
function renderSet(){
  if(!$("rDate").value)$("rDate").value=now();
  showDays(pickedDays());
  $("rList").replaceChildren(...data.repeats.filter(r=>!r.until).map(r=>setRow("r",r,`${r.tx} · ${CYCLE[r.cycle](r)} (${r.from}부터${r.end?" "+r.end+"까지":""})`,[r.tx,r.cycle,r.from,r.end||""],()=>{
    const d=parse(now());d.setDate(d.getDate()-1);r.until=key(d); // 지난 날의 기록은 남긴다
    if(r.until<r.from)data.repeats=data.repeats.filter(x=>x!==r);save()})));
  $("hList").replaceChildren(...data.habits.map(h=>setRow("h",h,h.name,[h.name],()=>{data.habits=data.habits.filter(x=>x.id!==h.id);save()})));
  $("dList").replaceChildren(...data.ddays.map(x=>setRow("d",x,`${x.name} · ${x.date} · ${dlabel(dleft(x.date,now()))}`,[x.name,x.date,x.keep],()=>{data.ddays=data.ddays.filter(y=>y.id!==x.id);save()})));
  $("bk").textContent=data.backup?"마지막 백업: "+data.backup:"아직 백업한 적이 없어요.";
}
function render(){({day:renderDay,month:renderMonth,find:renderFind,set:renderSet})[view]()}
function show(v){if(v==="month"&&view!=="month")shown=cur.slice(0,7);view=v;for(const [s,t] of [["day","tDay"],["month","tMonth"],["find","tFind"],["set","tSet"]]){$(s).hidden=s!==v;$(t).setAttribute("aria-pressed",s===v)}render()}
const go=n=>{const d=parse(cur);d.setDate(d.getDate()+n);cur=key(d);render()};
const goMonth=n=>{const d=parse(shown+"-01");shown=key(new Date(d.getFullYear(),d.getMonth()+n,1)).slice(0,7);render()};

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
$("carry").onclick=()=>{const before=JSON.parse(JSON.stringify(data));for(const[k,it] of leftovers()){change(cur,e=>e.items.push(it));change(k,e=>e.items=e.items.filter(i=>i.id!==it.id))}renderDay();offerUndo(before,"가져왔어요")};
$("note").oninput=()=>change(cur,e=>e.note=$("note").value);
$("goal").oninput=()=>{data.months[shown]=$("goal").value;save()};
$("wGoal").oninput=()=>{data.weeks[key(weekStart(cur))]=$("wGoal").value;save()};
$("q").oninput=renderFind;
$("hForm").onsubmit=ev=>{ev.preventDefault();const name=$("hName").value.trim();if(!name)return;
  const old=data.habits.find(h=>h.id===editing.h);if(old)old.name=name;else data.habits.push({id:uid(),name}); // id를 유지해 횟수를 지킨다
  save();setEditing("h",null);renderSet()};
$("dForm").onsubmit=ev=>{ev.preventDefault();const name=$("dName").value.trim(),date=$("dDate").value;if(!name||!date){status("이름과 날짜를 모두 넣어 주세요.");return}
  const old=data.ddays.find(x=>x.id===editing.d);if(old)Object.assign(old,{name,date,keep:$("dKeep").checked});else data.ddays.push({id:uid(),name,date,keep:$("dKeep").checked});
  save();setEditing("d",null);status("");renderSet()};
$("export").onclick=async()=>{
  const name=`diary-backup-${now()}.json`,text=broken?localStorage.getItem(STORE)||"":JSON.stringify({...data,backup:now()});
  const file=new File([text],name,{type:"application/json"});
  const done=()=>{if(broken)return;data.backup=now();save();renderSet()};
  if(matchMedia("(pointer: coarse)").matches&&navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file]});done()}catch(e){if(e.name!=="AbortError")status("백업을 공유하지 못했어요. 다시 눌러 주세요.")}
    return}
  const a=el("a");a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);done()};
$("tAdd").onsubmit=ev=>{ev.preventDefault();const tx=$("tQuick").value.trim();if(!tx)return;
  change(picked(),e=>e.items.push({id:uid(),k:"todo",tx,at:"",done:false}));$("tQuick").value="";renderMonth()};
$("remind").onclick=async()=>{await $("export").onclick();if(view==="month")renderMonth()};
for(const b of $("sizes").children)b.onclick=()=>{data.size=b.dataset.v;save();applySize()};
const pickedDays=()=>[...$("rDays").children].filter(b=>b.getAttribute("aria-pressed")==="true").map(b=>+b.dataset.d);
function showDays(days){$("rDays").hidden=$("rCycle").value!=="weekly";for(const b of $("rDays").children)b.setAttribute("aria-pressed",days.includes(+b.dataset.d))}
for(const b of $("rDays").children)b.onclick=()=>b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")!=="true");
$("rCycle").onchange=()=>showDays(pickedDays());
$("rForm").onsubmit=ev=>{ev.preventDefault();const tx=$("rText").value.trim(),cycle=$("rCycle").value,from=$("rDate").value,end=$("rEnd").value;
  if(!tx||!from){status("내용과 시작 날짜를 넣어 주세요.");return}
  if(end&&end<from){status("끝나는 날짜가 시작 날짜보다 빨라요.");return}
  const rule={tx,cycle,from,end};
  if(cycle==="weekly"){const days=pickedDays();rule.days=days.length?days:[parse(from).getDay()]}
  if(cycle==="monthly")rule.dom=+from.slice(8);
  const old=data.repeats.find(r=>r.id===editing.r);
  const same=old&&old.cycle===cycle&&old.from===from&&(cycle!=="weekly"||[...weekdays(old)].sort().join()===[...rule.days].sort().join());
  if(!old)data.repeats.push({id:uid(),...rule});
  else if(same||old.from>=now())Object.assign(old,rule);
  else{ // 주기를 바꾸면 지난 날은 그대로 두고 오늘부터 새 일정으로
    const d=parse(now());d.setDate(d.getDate()-1);old.until=key(d);data.repeats.push({id:uid(),...rule,from:from>now()?from:now()})}
  save();setEditing("r",null);status("");renderSet()};
$("goToday").onclick=()=>{cur=picked();show("day")};
// 자정이 지났거나 10분 넘게 나갔다 돌아오면 오늘 화면으로
let seen=now(),left=0;
document.addEventListener("visibilitychange",()=>{if(document.hidden){left=Date.now();return}
  if(seen!==now()||(left&&Date.now()-left>6e5)){seen=now();cur=now();shown=cur.slice(0,7);document.activeElement?.blur();show("month")}});
$("import").onclick=()=>$("file").click();
let pending=null;
const closePreview=()=>{pending=null;$("preview").hidden=true;$("file").value=""};
$("file").onchange=async()=>{const f=$("file").files[0];if(!f)return;
  try{const raw=JSON.parse(await f.text());if(!raw||!raw.days)throw 0;pending=clean(raw);
    const days=Object.keys(pending.days).sort();
    $("previewText").textContent=`${pending.backup?pending.backup+"에 저장한 백업":"백업 파일"} · 기록 ${days.length}일${days.length?` (${days[0]} ~ ${days.at(-1)})`:""} · 반복 ${pending.repeats.length}개 · 습관 ${pending.habits.length}개 · D-day ${pending.ddays.length}개`;
    $("preview").hidden=false;$("preview").scrollIntoView({block:"center"})}
  catch(e){closePreview();status("다이어리 백업 파일이 아니에요.")}};
$("cancelImport").onclick=closePreview;
// 합치기: 지금 폰에 있는 내용은 지우지 않는다. 백업에만 있는 것을 더한다
$("doImport").onclick=()=>{if(!pending)return;
  const before=JSON.parse(JSON.stringify(data)),wasBroken=broken;
  if(wasBroken)localStorage.setItem(STORE+"-broken",localStorage.getItem(STORE)||"");
  data=merge(data,pending);broken=false;document.body.classList.remove("broken");closePreview();save();applySize();render();
  status("백업을 불러왔어요.");if(!wasBroken)offerUndo(before,"백업을 합쳤어요")};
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

$("ver").textContent="앱 버전 16";
load();if(!data.since){data.since=now();save()}applySize();show(broken?"set":"month");
navigator.storage?.persist?.().catch(()=>{});
if("serviceWorker" in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{});
})();
