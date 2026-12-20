"use strict";
let panels={calendar:0,people:0},previousView="",lastCourse;
const groupTitles={calendar:["برنامه کلاس‌ها","بانک سؤال","چالش‌ها و نمرات","پاسخ‌ها و تأیید"],people:["کارآموزان","تیم‌ها"]};
const icons={
 overview:'M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z',
 courses:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 people:'M15 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M3 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2M18 5q6 4 0 7',
 calendar:'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 15h3M14 15h2',
 cooperation:'M12 21 3 12C-3 3 8 0 12 7c4-7 15-4 9 5z',
 rounds:'M12 3a9 9 0 1 0 .1 0M9 10a3 3 0 1 1 4 3l-1 1m0 3h.01',
 reports:'M3 3v18h18M8 16v-5m5 5V6m5 10V9',
 tools:'M4 6h7m4 0h5M4 12h3m4 0h9M4 18h10m4 0h2M11 4v4M7 10v4m7 2v4'
};
const cockpitIcon=k=>`<svg width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>`;
function dashboardTasks(){
 return [
  ["پاسخ تقویمی در انتظار نمره",state.entries.filter(x=>x.score===null).length,"calendar",3],
  ["سؤال پیشنهادی تأییدنشده",state.entries.filter(x=>x.kind==="creator"&&!x.approved_bank_id).length,"calendar",3],
  ["پاسخ دستی در انتظار تصحیح",state.responses.filter(x=>x.score===null).length,"reports",0],
  ["چالش بدون سؤال",state.events.filter(x=>!x.ready).length,"calendar",2],
  ["ارزیابی تیمی باقی‌مانده",cooperationPending(),"cooperation",0],
  ["کارآموز فعال بدون حساب",state.members.filter(m=>m.active&&!m.linked).length,"people",0]
 ].filter(t=>t[1]>0);
}
function openTasks(){
 const list=dashboardTasks();
 editor("مرکز پیگیری‌ها",`<p class="muted">تعداد هر ردیف جداگانه محاسبه می‌شود. یک سؤال ممکن است هم به نمره و هم به تأیید نیاز داشته باشد.</p>${list.map(([title,n],i)=>`<button class="task-row" data-action="task" data-id="${i}"><span>${title}</span><b>${n}　←</b></button>`).join("")||"فعلاً کاری برای پیگیری نیست."}`);
}
function goTo(view,part=0){
 if(view in groupTitles)panels[view]=part;
 if(view==="reports")report="pending";
 if(view==="people"){search="";teamFilter=""}
 showScreen(view);
}
function setPanel(n){
 panels[screen]=n;
 const group=app.querySelector(".section-picks");
 group.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",i===n));
 app.querySelectorAll("#screen>.board>section").forEach((el,i)=>el.hidden=n!==i&&n!==groupTitles[screen].length);
}
function cockpitRender(){
 const picks=groupTitles[screen];
 if(picks){
 const labels=[...picks,"همه"];
 app.querySelector("#screen").insertAdjacentHTML("afterbegin",`<div class="section-picks">${labels.map((t,i)=>`<button class="inline-button" data-action="part" data-id="${i}">${t}</button>`).join("")}</div>`);
 setPanel(panels[screen]);
 }
 if(screen==="calendar"){
 app.querySelectorAll("#screen .table-scroll").forEach((wrap,i)=>{
 const input=document.createElement("input");input.type="search";input.placeholder="جست‌وجو در "+picks[Array.from(wrap.closest(".board").children).indexOf(wrap.parentElement)];
 input.setAttribute("aria-label",input.placeholder);
 input.oninput=()=>{for(const r of wrap.querySelectorAll("tbody tr"))r.hidden=!latinDigits(r.textContent).includes(latinDigits(input.value.trim()))};
 wrap.before(input);
 });
 }
 const current=screen+"-"+(screen==="tools"?feature:screen==="reports"?report:"");
 if(previousView!==current){
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches)app.querySelector("#screen").animate([{opacity:0,transform:"translateX(15px)"},{opacity:1,transform:"none"}],{duration:270,easing:"ease-out"});
  window.scrollTo(0,0);previousView=current;
 }
 const n=dashboardTasks().length;
 const bell=app.querySelector('[data-action="inbox"]');
 bell.querySelector("span").textContent=n||"";
 bell.title="مرکز پیگیری‌ها · "+n+" دسته";
 bell.setAttribute("aria-label",bell.title);
 syncAdminTone();
}
function syncAdminTone(){
 const b=app.querySelector(".tone");
 if(b){b.title=document.documentElement.classList.contains("daylight")?"حالت تیره":"حالت روشن";b.setAttribute("aria-label",b.title)}
}
function switchAdminTone(){
 const light=document.documentElement.classList.toggle("daylight");
 try{localStorage.setItem("leagueTone",light?"light":"dark")}catch{}
 syncAdminTone();
}
