"use strict";
const featureTabs={stats:"تحلیل عملکرد",preview:"پیش‌نمایش و زمان",batch:"ورود اکسل",cards:"کارنامه",audit:"تاریخچه نمرات"};
let feature="stats",auditRows=[];
function toolbox(){
 return '<section class="panel lab"><div class="lab-tabs">'+Object.entries(featureTabs).map(([k,t])=>`<button class="${feature===k?'primary':'quiet'}" data-feature="${k}">${t}</button>`).join("")+'</div><div id="lab-body">'+({stats:analysisPanel,preview:previewForm,batch:batchForm,cards:cardForm,audit:historyPanel}[feature])()+'</div><p role="status" id="lab-status"></p></section>';
}
function membersList(){return state.members.map(m=>`<option value="${m.id}">${html(m.name)} · ${html(teamName(m.team_id))}</option>`).join("")}
function bar(label,value,max,caption){
 return `<div class="lab-bar"><div><b>${html(label)}</b><bdi>${html(caption)}</bdi></div><progress max="${max||1}" value="${Math.max(0,value)}"></progress></div>`
}
function analysisPanel(){
 const active=state.members.filter(m=>m.active), rows=state.entries, events=state.events.filter(e=>e.ready&&Date.parse(e.opens_at)<=Date.now()&&!["exam","flowchart"].includes(e.kind));
 const participation=state.teams.map(t=>{
 const ids=new Set(active.filter(m=>m.team_id===t.id).map(m=>m.id)), n=new Set(rows.filter(r=>ids.has(r.member_id)).map(r=>r.member_id)).size;
 return bar(t.name,n,ids.size,n+" از "+ids.size+" نفر")
 }).join("");
 const wrong=events.map(e=>{
 const b=state.bank.find(b=>b.id===e.bank_id);if(b?.format!=="choice")return;
 const answers=rows.filter(r=>r.event_id===e.id&&r.score!=null),errors=answers.filter(r=>+r.score===0).length;
 return {errors,n:answers.length,label:b.prompt}
 }).filter(r=>r?.errors).sort((a,b)=>b.errors-a.errors).slice(0,8);
 return `<h2>مشارکت تیم‌ها</h2><p>اعضای فعال با حداقل یک پاسخ تقویمی</p>${participation}
 <h2>روند فردی</h2><select id="trend-person"><option value="">انتخاب کارآموز</option>${membersList()}</select><div id="trend"></div>
 <h2>بیشترین پاسخ اشتباه</h2>${wrong.map(r=>bar(r.label,r.errors,r.n,r.errors+" اشتباه از "+r.n)).join("")||"هنوز پاسخ اشتباه تستی ثبت نشده."}`
}
function trend(id){
 const m=state.members.find(m=>m.id===id);if(!m)return "";
 const days={};
 for(const e of state.events){
 const answers=state.entries.filter(x=>x.event_id===e.id&&x.member_id===id&&x.score!=null);
 if(answers.length)(days[e.session_date]??=[]).push(Math.max(...answers.map(a=>+a.score)))
 }
 return '<h3>میانگین روزانهٔ چالش‌های تصحیح‌شده</h3>'+(Object.keys(days).sort().map(d=>{const n=Math.round(days[d].reduce((a,b)=>a+b)/days[d].length);return bar(courseDate(d),n,100,n+" / 100")}).join("")||"داده‌ای ثبت نشده.")+'<h3>آزمون‌ها · فقط مدیر</h3>'+state.mark_types.filter(t=>t.code.startsWith("exam")||t.code==="final").map(t=>bar(t.title,m.marks[t.code]||0,t.max_points,(m.marks[t.code]??"—")+" / "+t.max_points)).join("")
}
function previewForm(){
 return `<h2>نمای کارآموز</h2><p>فقط خواندنی · شبیه‌سازی، دسترسی و ساعت چالش‌ها را تغییر می‌دهد. پاسخ‌ها و امتیازها وضعیت فعلی را نشان می‌دهند.</p><form id="simulation">
 <label>کارآموز<select required name="member">${membersList()}</select></label>
 <div class="form-grid"><label>تاریخ شمسی یا میلادی · اختیاری<input dir="ltr" name="date" placeholder="1405/08/19"></label><label>ساعت تهران<input type="time" required name="time" value="16:20"></label></div>
 <label><input type="checkbox" style="width:auto" name="calendar"> شبیه‌سازی حالت تقویمی حتی برای روزهای قفل‌شده</label><p>برای مشاهدهٔ وضعیت همین لحظه، تاریخ را خالی بگذار.</p>
 <button class="primary">نمایش بدون ثبت تغییر</button></form>`
}
async function preview(v){
 const at=v.get("date").trim()?scheduleDate(v.get("date"))+"T"+v.get("time")+":00+03:30":new Date().toISOString();
 const result=await leagueAction("admin","preview",{course:liveCourse().id,member:v.get("member"),at,calendar:v.has("calendar")});
 if(feature!=="preview"||screen!=="tools")return;
 editor("پیش‌نمایش · "+html(formatDate(at)), '<iframe title="پیش‌نمایش کارآموز" id="simulation-frame" style="width:100%;height:75vh;border:0;border-radius:16px"></iframe>');
 const frame=document.querySelector("#simulation-frame");
 frame.onload=()=>frame.contentWindow.postMessage({type:"league-preview",at,data:result.data},location.origin);
 frame.src=LEAGUE_ROOT+"play/?preview=1";
}
function historyPanel(){auditRows=[];
 return '<h2>تغییر نمرات دورهٔ فعال</h2><p>از زمان فعال‌سازی تاریخچه، به ترتیب جدیدترین تغییر</p><div id="history"></div><button class="secondary" id="load-log">نمایش سوابق</button>'
}
async function historyPage(btn){
 const id=liveCourse().id;
 const {data:logs}=await leagueAction("admin","history",{course:id,before:auditRows.at(-1)?.seq});
 if(!btn.isConnected)return;
 auditRows.push(...logs);
 document.querySelector("#history").insertAdjacentHTML("beforeend",logs.map(r=>{
 const name=state.members.find(m=>m.id===r.subject)?.name||state.teams.find(t=>String(t.id)===r.subject)?.name;
 const item=state.mark_types.find(t=>t.code===r.item)?.title||state.events.find(e=>e.id===r.item)?.topic||state.questions.find(q=>q.id===r.item)?.prompt;
 return `<div class="tile"><b>${html(name||r.subject)} · ${html(item||r.item)}</b><p>از ${r.before_score??"—"} به ${r.after_score??"—"} · ${r.by_admin?"مدیر":"ثبت خودکار پاسخ"}</p><small>${html(formatDate(r.at_time))}</small></div>`
 }).join("")||"سابقهٔ دیگری وجود ندارد.");
 btn.hidden=logs.length<50;btn.textContent="سوابق قدیمی‌تر"
}
function cardForm(){return '<h2>کارنامهٔ پایان دوره</h2><p>نسخهٔ قابل تحویل به کارآموز، بدون نمرات آزمون. در پنجرهٔ چاپ، ذخیره به‌صورت PDF را انتخاب کن.</p><select id="recipient">'+membersList()+'</select><button class="primary" id="print-card">چاپ یا ذخیره PDF</button>'}
function printCard(){
 const m=state.members.find(x=>x.id===document.querySelector("#recipient").value);if(!m)return;
 const t=state.teams.find(t=>t.id===m.team_id), c=liveCourse();
 document.querySelector("#transcript")?.remove();
 const page=document.createElement("article");page.id="transcript";
 const flow=state.mark_types.filter(k=>k.code.startsWith("presentation"));
 page.innerHTML=`<img width="145" src="../academy-mark.svg"><h1>کارنامهٔ پایان دوره · ${html(c.name)}</h1><p>${courseDate(c.starts)} تا ${courseDate(c.ends)}</p><h2>${html(m.name)} · تیم ${html(t?.name)}</h2>
 ${bar("غلطشو پیدا کن",m.mistake_points,60,m.mistake_points+" / 60")}${bar("سؤال طلایی",m.golden_points,40,m.golden_points+" / 40")}
 ${flow.map(k=>bar(k.title,m.marks[k.code]||0,k.max_points,(m.marks[k.code]??"—")+" / "+k.max_points)).join("")}
 <h2>جمع فردی بدون آزمون · ${number(+m.mistake_points + +m.golden_points+flow.reduce((a,k)=>a+Number(m.marks[k.code]||0),0)/2)} از 300</h2>
 <p>امتیاز تیم · ${number(t?.total||0)} از 1000</p><p>همکاری تیمی · ${number(t?.marks?.cooperation||0)} از 50</p>`;
 document.body.append(page);window.addEventListener("afterprint",()=>page.remove(),{once:true});page.querySelector("img").decode().then(()=>window.print()).catch(()=>window.print())
}
const sheets={members:["افراد","نام","تیم"],teams:["تیم‌ها","تیم"],marks:["نمرات","نام کاربری یا نام کامل","کد نمره","نمره"],calendar:["برنامه","تاریخ","شروع","پایان","موضوع","نوع","پرتکرار"]};
function batchForm(){return `<h2>ورود گروهی اکسل</h2><p>اولین برگهٔ فایل XLSX، ردیف اول عنوان ستون‌ها. تاریخ و ساعت را به صورت متن وارد کن. حداکثر 60 جلسه یا 100 ردیف دیگر در هر بار.</p>
 <form id="batch-form"><select name="type" id="sheet-type">${Object.entries(sheets).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join("")}</select><div id="layout">${layout("members")}</div>
 <input type="file" name="file" accept=".xlsx" required><button class="secondary">بررسی فایل</button></form><div id="review"></div>`}
function layout(k){return '<p>'+sheets[k].slice(1).join(" | ")+'</p>'+(k==="marks"?state.mark_types.filter(t=>t.scope==="member").map(t=>html(t.title)+" = "+html(t.code)).join(" · "):k==="calendar"?"نوع کلاس، آزمون یا نهایی · پرتکرار بله یا خیر · زمان به شکل 09:00 · جلسه هم‌زمان به‌روزرسانی می‌شود.":k==="members"?"تیم جدید خودکار ساخته می‌شود. ساخت حساب ورود از بخش افراد انجام می‌شود.":"تیم‌های موجود حفظ می‌شوند.")}
async function readSheet(file){
 if(file.size>5000000)throw Error("size");
 const bytes=new Uint8Array(await file.arrayBuffer()),dv=new DataView(bytes.buffer),u=i=>dv.getUint16(i,true),l=i=>dv.getUint32(i,true),decode=b=>new TextDecoder().decode(b);
 let pos=bytes.length-22;while(pos>=0&&l(pos)!==0x06054b50)pos--;
 if(pos<0)throw Error("zip");
 const count=u(pos+10),files=new Map();let i=l(pos+16);
 for(let j=0;j<count;j++){
 if(l(i)!==0x02014b50)throw Error("zip");
 const path=decode(bytes.slice(i+46,i+46+u(i+28)));files.set(path,i);i+=46+u(i+28)+u(i+30)+u(i+32)
 }
 async function xml(path){
 const p=files.get(path);if(p==null||l(p+24)>8000000)throw Error("xml");
 const off=l(p+42),start=off+30+u(off+26)+u(off+28),buf=bytes.slice(start,start+l(p+20));
 let raw=buf;
 if(u(p+10)===8){
 const reader=new Blob([buf]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();raw=new Uint8Array(l(p+24));let n=0;
 for(;;){const {done,value}=await reader.read();if(done)break;raw.set(value,n);n+=value.length}
 }else if(u(p+10)!==0)throw Error("zip");
 const source=decode(raw);if(source.includes("<!DOCTYPE"))throw Error("xml");
 const doc=new DOMParser().parseFromString(source,"application/xml");if(doc.querySelector("parsererror"))throw Error("xml");return doc
 }
 const strings=files.has("xl/sharedStrings.xml")?[...(await xml("xl/sharedStrings.xml")).querySelectorAll("si")].map(s=>s.textContent):[];
 const sheet=(await xml("xl/workbook.xml")).querySelector("sheet"),rel=await xml("xl/_rels/workbook.xml.rels");
 const path=[...rel.querySelectorAll("Relationship")].find(r=>r.id===sheet.getAttribute("r:id")||r.getAttribute("Id")===sheet.getAttribute("r:id")).getAttribute("Target");
 const doc=await xml(path.startsWith("/")?path.slice(1):"xl/"+path);
 return [...doc.querySelectorAll("sheetData row")].slice(1).map(row=>{
 const cells=Array(6).fill("");
 for(const c of row.querySelectorAll("c")){
 const ref=c.getAttribute("r");if(!/^[A-F]\d+$/.test(ref))continue;
 if(c.querySelector("f"))throw Error("formula");
 const value=c.querySelector("v")?.textContent||"";
 cells[ref.charCodeAt(0)-65]=String(c.getAttribute("t")==="s"?strings[+value]:c.querySelector("is")?.textContent||value).trim()
 }return cells}).filter(row=>row.some(Boolean))
}
async function inspectFile(v){
 const type=v.get("type"),box=document.querySelector("#review");box.replaceChildren();
 const raw=await readSheet(v.get("file"));
 if(!raw.length||raw.length>(type==="calendar"?60:100))throw Error("size");
 const seen=new Set(),rows=raw.map((row,i)=>{
 const [a,b,c,d,e,f]=row;let result,key;
 try{
 if(!a)throw 0;
 if(type==="marks"){
 const users=state.members.filter(m=>m.username===a||m.name===a),mark=state.mark_types.find(t=>t.scope==="member"&&[t.code,t.title].includes(b)),points=Number(latinDigits(c));
 if(users.length!==1||!mark||!c||!Number.isFinite(points)||points<0||points>mark.max_points)throw 0;
 key=users[0].id+mark.code;result={id:users[0].id,marks:{[mark.code]:points}};row[3]="قبلی "+(users[0].marks[mark.code]??"—")
 }else if(type==="calendar"){
 const date=scheduleDate(a),start=scheduleTime(b),end=scheduleTime(c),kind=({"کلاس":"class","آزمون":"exam","نهایی":"final"})[e||"کلاس"];
 if(!kind||!d||start>=end||date<liveCourse().starts||date>liveCourse().ends)throw 0;
 key=date+start;result={date,start,end,subject:d,kind,recurring:["بله","1","پرتکرار"].includes(f)}
 }else if(type==="members"){
 if(!b||state.members.some(m=>m.name===a&&teamName(m.team_id)===b))throw 0;
 key=a+"|"+b;result={name:a,team:b}
 }else{key=a;result={team:a}}
 if(seen.has(key))throw 0;seen.add(key);return result
 }catch{throw Error("ردیف دادهٔ "+(i+1)+" ناقص، تکراری یا نامعتبر است.")}
 });
 const payload={type,rows};if(new Blob([JSON.stringify(payload)]).size>14000)throw Error("size");
 box.innerHTML='<h3>تأیید '+rows.length+' ردیف</h3><div style="max-height:300px;overflow:auto">'+raw.map(r=>'<p>'+r.filter(Boolean).map(html).join(" · ")+'</p>').join("")+'</div><button class="primary" id="apply-sheet">ثبت نهایی</button>';
 box.querySelector("button").onclick=e=>labRun(e.currentTarget,()=>mutate(type==="calendar"?"calendar_save":"batch",payload,"فایل ثبت شد."))
}
async function labRun(btn,fn){
 const status=document.querySelector("#lab-status");status.textContent="";btn.disabled=true;
 try{await fn()}catch(err){status.textContent=err.message.startsWith("ردیف")?err.message:err.message==="size"?"فایل خالی یا بزرگ است. در چند بخش وارد کن.":"عملیات انجام نشد. قالب داده‌ها و اتصال را بررسی کن."}finally{btn.disabled=false}
}
document.addEventListener("submit",e=>{
 if(!["simulation","batch-form"].includes(e.target.id))return;
 e.preventDefault();const v=new FormData(e.target);labRun(e.submitter,()=>e.target.id==="simulation"?preview(v):inspectFile(v))
});
document.addEventListener("change",e=>{
 if(e.target.id==="trend-person")document.querySelector("#trend").innerHTML=trend(e.target.value);
 if(e.target.closest("#batch-form")){document.querySelector("#review").replaceChildren();document.querySelector("#layout").innerHTML=layout(document.querySelector("#sheet-type").value)}
});
document.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.dataset.feature){feature=b.dataset.feature;render()}
 if(b.id==="print-card")printCard();
 if(b.id==="load-log")labRun(b,()=>historyPage(b))
});
