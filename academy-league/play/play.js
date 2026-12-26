"use strict";

const app = document.getElementById("app");
const toast = document.getElementById("toast");
const PARTICIPANT_DOMAIN = "@league-participant.example.com";
let data, simulationTime;
const simulation=window.parent!==window&&new URLSearchParams(location.search).get("preview")==="1";
function leagueNow(){return new Date(simulationTime||Date.now())}
function achievements(){
 const a=data.awards||{};
 return '<section class="panel"><h2>دستاوردهای من</h2><div class="stats">'+[
 [a.streak>=3,"استمرار","3 روز آموزشی متوالی · رکورد "+(a.streak||0)+" روز","bronze"],
 [a.author,"طراح برتر","بیشترین سؤال تأییدشده","gold"],
 [a.growth,"بیشترین پیشرفت","بیشترین رشد مثبت از آزمون اول تا سوم","silver"]
 ].map(([won,title,sub,color])=>`<div class="tile"><img width="42" src="../icons/medal-${color}.webp" style="filter:${won?'drop-shadow(0 0 9px #f7c55399)':'grayscale(1) opacity(.32)'}" alt="${won?'کسب شد':'هنوز کسب نشده'}"><b>${title}</b><small>${sub}</small></div>`).join("")+'</div></section>'
}
function liveNotices(){
 const now=leagueNow().getTime(),today=todayTehran();
 return groupLessons(data.events||[]).flatMap(e=>{
   const start=Date.parse(e.opens_at)-now,end=Date.parse(e.closes_at)-now;
   if(timedOut(e)||!e.ready||finishedEvent(e)||["exam","flowchart"].includes(e.kind)||!(end>0)||start>900000)return [];
   const group=start>0?2:end<=900000?0:1;
   return [{e,group,minutes:Math.ceil((group===2?start:end)/60000),priority:group===1&&e.date!==today?3:group}];
 }).sort((a,b)=>a.priority-b.priority||a.minutes-b.minutes);
}
function inbox(full=false){
 const rows=liveNotices(),list=full?rows:rows.slice(0,3);
 const cards=list.map(({e,group,minutes})=>{
 const timing=group===0?minutes+" دقیقه تا پایان":group===2?minutes+" دقیقه تا شروع":"تا "+shortClock(e.closes_at);
 return `<button class="notice-row g${group}" data-action="notice" data-id="${e.id}"><span><strong>${["فوری","فعال","به‌زودی"][group]}</strong> · ${timing}</span><b>${eventLabel(e)}</b><small>${html(e.topic)} · ${calendarDayLabel(e.date)}</small></button>`
 }).join("");
 return (full?"":'<h2>مرکز اعلان‌ها</h2>')+(cards||'<p class="muted">فعلاً اعلان تازه‌ای نداری.</p>')+(!full&&rows.length>3?`<button class="quiet" data-action="inbox">مشاهده همه اعلان‌ها (${rows.length}) ←</button>`:"");
}
function refreshDrawer(){
 const box=app.querySelector("#notice-panel[open] .notice-list");
 if(!box)return;
 const focus=document.activeElement?.dataset.id,y=box.scrollTop;
 box.innerHTML=inbox(true);
 if(focus)Array.from(box.children).find(b=>b.dataset.id===focus)?.focus({preventScroll:true});
 box.scrollTop=y;
}
function openNotices(){
 let panel=app.querySelector("#notice-panel");
 if(!panel){
  panel=document.createElement("dialog");panel.id="notice-panel";panel.setAttribute("aria-label","مرکز اعلان‌ها");
  panel.innerHTML='<header><h2>مرکز اعلان‌ها</h2><button class="quiet" data-action="dismiss" aria-label="بستن">×</button></header><div class="notice-list"></div>';
  panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close()};
  app.append(panel);
 }
 panel.showModal();refreshDrawer();
}
function updateBell(){
 const bell=app.querySelector('header [data-action="inbox"]');
 if(!data||!bell)return;
 const count=liveNotices().length;
 const badge=bell.querySelector("span");
 if(count&&badge.textContent!==String(count)&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
   bell.querySelector("svg").animate([0,-19,16,-10,7,0].map(a=>({transform:"rotate("+a+"deg)"})),{duration:800});
 }
 badge.textContent=count||"";
 bell.title="مرکز اعلان‌ها · "+count;
 bell.setAttribute("aria-label",bell.title);
 refreshDrawer();
}
function setTone(light){
 document.documentElement.classList.toggle("daylight",light);
 const b=document.querySelector('[data-action="tone"]');
 if(b){if(!b.childElementCount)b.innerHTML='<i class="sky-night"></i><i class="orb moon"></i><i class="orb sun"></i>';
 b.setAttribute("aria-pressed",String(light));b.title=light?"حالت تیره":"حالت روشن";b.setAttribute("aria-label",b.title)}
}
function navIcon(k){
 const solid={contest:"M4 2H2v21h2V13l5-1 6 2 7-2V2l-7 2-6-2-5 1zm1 3 4-1v3L5 8zm4 2 6 2v3l-6-2zm6 2V6l5-1v3z",home:"M1 11L12 1l11 10-2 2-1-1v10h-6v-7h-4v7H4V12l-1 1Z",league:"M5 2h14v2h4c0 6-2 9-6 9l-4 3v3h4v3H7v-3h4v-3l-4-3C3 13 1 10 1 4h4zm0 4H3q0 4 3 5zm14 0-1 5q3-1 3-5Z",score:"M2 13h5v9H2zM10 8h5v14h-5zM18 2h5v20h-5z",questions:"M8 4a4 4 0 0 1 8 0h5v19H3V4zm2 0h4a2 2 0 0 0-4 0zM5 6v15h14V6h-3v2H8V6zm2 8 1.5-1.5 2.5 2.4 5-5 1.5 1.5L11 18Z"};
 if(solid[k])return '<svg aria-hidden="true" viewBox="0 0 24 24" width="25" height="25"><path fill="currentColor" fill-rule="evenodd" d="'+solid[k]+'"/></svg>';
 const d={home:"M3 10 12 3 21 10V21H15V14H9V21H3Z",questions:"M5 4H19V20H5Z M8 9L10 11 15 6 M8 15H16",league:"M6 3H18V9A6 6 0 0 1 6 9Z M6 5H2Q2 12 7 12 M18 5H22Q22 12 17 12 M12 15V20 M7 21H17",score:"M3 21V13H7V21ZM10 21V4H14V21ZM17 21V9H21V21Z",moon:"M20 15A9 9 0 0 1 9 3A9.5 9.5 0 1 0 20 15Z",sun:"M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5"};
 return '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d[k]+'"/></svg>';
}
try{setTone(localStorage.getItem("leagueTone")==="light")}catch{}
function calendarWeeks(dates){
 const start=d=>{const x=new Date(d+"T12:00Z");x.setUTCDate(x.getUTCDate()-(x.getUTCDay()+1)%7);return x.toISOString().slice(0,10)};
 return [...new Set([...dates].sort().map(start))].map(w=>dates.filter(d=>start(d)===w).sort());
}
function previewDates(dates){return dates.filter(d=>data.events.some(e=>e.date===d))}
const routeSymbols={
    memory:'<path d="m12 2 10 6-10 6L2 8zM2 12l10 6 10-6M2 16l10 6 10-6"/>',
    mistake:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M8 8l4 4m0-4-4 4"/>',
    creator:'<path d="m15 5 4 4M4 16 17 3a2.8 2.8 0 0 1 4 4L8 20l-5 1zM13 21h8"/>',
    golden:'<path d="m12 2 3 6.3 7 1-5 5 1.2 7L12 18l-6.2 3.3L7 14.3l-5-5 7-1z" fill="currentColor"/>',
    exam:'<rect x="5" y="4" width="14" height="18" rx="3"/><path d="M9 2h6v4H9zM8 14l3 3 5-6"/>',
    flowchart:'<rect x="9" y="2" width="6" height="6" rx="1"/><path d="M12 8v4M5 16v-4h14v4"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/>',
    check:'<path d="m4 12 5 5L20 6"/>'
};
function routeSymbol(kind){
    return `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${routeSymbols[kind]||routeSymbols.exam}</svg>`;
}
function weekPicker(dates){
    if(!dates.length)return "";
    const groups=calendarWeeks(dates),current=groups.find(g=>g.includes(calendarDate))||groups[0];
    const tab=(label,date,isCurrent)=>`<button type="button" class="quiet" ${date?`data-action="calendar-day" data-date="${date}" aria-current="${isCurrent}"`:'disabled aria-disabled="true" title="هنوز باز نشده"'}>${label}${date?"":routeSymbol("lock")}</button>`;

    return `<div class="day-tabs weeks" role="group" aria-label="هفته‌های دوره">${groups.map((g,i)=>tab("هفته "+(i+1),g.includes(calendarDate)?calendarDate:previewDates(g)[0],g.includes(calendarDate))).join("")}</div>
    <div class="day-tabs dates" role="group" aria-label="روزهای آموزشی">${current.map(d=>tab(calendarDayLabel(d),previewDates([d])[0],d===calendarDate)).join("")}</div>`;
}
function routeShell(title,summary,steps,content){
    return `<div class="journey"><aside><div class="journey-head"><h3>${title}</h3>${summary}</div>
      <button class="quiet expand-route" data-action="expand-route" aria-controls="stops" aria-expanded="false">نمایش فهرست ↓</button>
      <div id="stops" class="journey-list" role="group" aria-label="${title}">${steps}</div></aside>
      <div class="event-body">${content}</div></div>`;
}

let cardView=false;
function dayPanel(items,dates,selected,done,demo){
    const steps=items.map((e,i)=>{
        const completed=finishedEvent(e),status=eventStatus(e);
        return `<button class="journey-stop challenge-card ${completed?"checked done":e.available?"available":"locked"}" data-action="calendar-event" data-id="${e.id}" aria-current="${e.id===selectedEvent}" title="${html(e.topic)} · ${status}">
         <span class="stop-symbol challenge-icon ${e.kind}">${routeSymbol(e.kind)}${completed?`<i>${routeSymbol("check")}</i>`:""}</span>
         <span class="stop-info"><b><bdi class="step-no">${String(i+1).padStart(2,"0")}</bdi> ${html(e.topic.replace(/^آزمایشی\s*\|\s*/,""))}</b>
         <small class="topic kind-${e.kind}">${eventLabel(e)}</small><small><bdi>${shortClock(e.opens_at)}</bdi> · ${status}</small></span></button>`;
    }).join("");
    const summary=`<bdi title="پیشرفت امروز" dir="ltr">${done} / ${items.length}</bdi><div class="progress"><span style="width:${100*done/items.length}%"></span></div>`;
    return `<div class="panel routebox daily ${cardView?"cards":""}"><div class="team-title"><h1>چالش‌های روز</h1>
      <button class="quiet layout-toggle" data-action="layout" aria-pressed="${cardView}">${layoutLabel()}</button></div>
      ${demo?'<p class="demo-hint">نسخه آزمایشی · سؤال‌ها نمونه‌اند و مهلت پاسخ‌دهی موقتاً باز است.</p>':""}
      ${weekPicker(dates)}${routeShell("مسیر روز",summary,steps,eventBody(selected))}</div>`;
}
function layoutLabel(){
    const shape=cardView?'<path d="M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11"/>':'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>';
    return `<svg width="16" height="16" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${shape}</svg>${cardView?"مسیر روز":"نمای کارتی"}`;
}
let view = /^[0-9]{6}$/.test(new URLSearchParams(location.search).get("quiz")) ? "contest" : "home";
let day;
let selectedStation;
const playerTabs = [["home","خانه"],["questions","چالش‌ها"],["contest","مسابقه"],["league","لیگ"],["score","امتیاز من"]];
let calendarDate, selectedEvent, calendarRefreshTimer;
const challengeLabels={mistake:"غلطشو پیدا کن",golden:"سؤال طلایی روز",creator:"این بار شما سؤال طرح کنین",memory:"حافظه بازار سرمایه",flowchart:"ارائه فلوچارت",exam:"آزمون‌ها"};


function playerLogin(message = "") {
    clearTimeout(calendarRefreshTimer);
    data = undefined;
    app.className = "entry";
    app.innerHTML = `<section class="auth-card">
        
        <p class="eyebrow">لیگ آکادمی مفید</p>
        <h1>ورود به لیگ</h1>
        <form id="participant-login" class="login-form">
            <label>نام کاربری<input name="username" autocomplete="username" required dir="ltr" spellcheck="false" autocapitalize="none"></label>
            <label>رمز عبور<input type="password" name="password" autocomplete="current-password" required dir="ltr"></label>
            <button type="submit" class="primary wide">ورود</button>
        </form>
        <details><summary>رمز عبورم رو فراموش کردم</summary>
          <p class="muted">برای دریافت رمز موقت جدید به مدیر آکادمی پیام بده. بازنشانی فقط توسط مدیر انجام می‌شه.</p>
        </details>
        <p id="login-error" class="feedback" aria-live="polite">${html(message)}</p>
        <a class="back-link" href="${LEAGUE_ROOT}">← بازگشت به سایت</a>
    </section>`;
    const form=app.querySelector("#participant-login");
    form.addEventListener("submit",async event=>{
        event.preventDefault();
        const feedback=app.querySelector("#login-error");
        const button=form.querySelector("button");
        button.disabled=true;feedback.textContent="";
        try {
            const username=form.elements.username.value.trim().toLowerCase();
            if(username.length<3||username.length>32||! /^[a-z0-9]+([._-][a-z0-9]+)*$/.test(username)) throw Error("invalid_credentials");
            await enterWithEmail(username+PARTICIPANT_DOMAIN,form.elements.password.value);
            form.reset();
            await openPlayer();
        } catch(error) { feedback.textContent=errorMessage(error); }
        finally {button.disabled=false;}
    });
}

function playerChangePassword() {
    clearTimeout(calendarRefreshTimer);
    data=undefined;
    app.className="entry";
    app.innerHTML=`<section class="auth-card">
      <p class="eyebrow">امنیت حساب</p>
      <h1>تغییر رمز موقت</h1>
      <p class="muted">برای ورود به لیگ، یک رمز جدید با حداقل 12 کاراکتر انتخاب کن.</p>
      <form id="player-password-change" class="login-form">
        <label>رمز جدید<input type="password" name="new_password" autocomplete="new-password" minlength="12" maxlength="72" required dir="ltr"></label>
        <label>تکرار رمز جدید<input type="password" name="confirm_password" autocomplete="new-password" minlength="12" maxlength="72" required dir="ltr"></label>
        <button type="submit" class="primary wide">ذخیره رمز جدید و ورود مجدد</button>
        <button type="button" class="secondary wide" data-action="logout">خروج</button>
      </form>
      <p id="change-error" class="feedback" aria-live="polite"></p>
    </section>`;
    const form=app.querySelector("#player-password-change");
    form.addEventListener("submit",async event=>{
        event.preventDefault();
        const password=form.elements.new_password.value;
        const feedback=app.querySelector("#change-error");
        if(password.length<12||new TextEncoder().encode(password).length>72){feedback.textContent="رمز باید حداقل 12 کاراکتر و حداکثر 72 بایت باشه.";return;}
        if(password!==form.elements.confirm_password.value){feedback.textContent="رمز جدید و تکرارش یکی نیستن.";return;}
        const buttons=[...form.querySelectorAll("button")];buttons.forEach(b=>b.disabled=true);feedback.textContent="";
        let updated=false;
        try{
            const bearer=await currentAccessToken();
            await supabaseRequest("/auth/v1/user",{method:"PUT",bearer,body:{password}});
            updated=true;form.reset();
            try{await leagueAction("player","snapshot");}catch(error){if(error.message!=="player_relogin_required")throw error;}
        }catch(error){
            if(!updated){feedback.textContent=errorMessage(error);buttons.forEach(b=>b.disabled=false);return;}
        }
        try{await supabaseRequest("/auth/v1/logout?scope=global",{bearer:await currentAccessToken()});}catch{}
        forgetSession();playerLogin("رمز جدید ذخیره شد. با رمز جدید وارد شو.");
    });
}

async function openPlayer() {
    try {
        const response=await leagueAction("player","snapshot");
        data=response.data;renderPlayer();
    } catch(error) {
        if(error.message==="player_password_change_required"){playerChangePassword();return;}
        if(error.message==="player_relogin_required"){await leaveSession();playerLogin(errorMessage(error));return;}
        forgetSession();playerLogin(errorMessage(error));
    }
}

function home() {
    const profile = data.profile;
    return `<div class="panel">
       <section class="pass"><div><small>MOFID ACADEMY</small><br><b>${html(profile.name)}</b><em>تیم ${html(data.teams.find(team=>team.id===profile.team_id)?.name)}</em><footer><div>پاسخ ثبت‌شده<b>${number(profile.submitted)}</b></div><div>منتظر تصحیح<b>${number(profile.pending)}</b></div></footer><svg aria-hidden="true" viewBox="0 0 220 180"><defs><linearGradient id="glass" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".46" stop-color="#75ceff"/><stop offset="1" stop-color="#c1f3ff"/></linearGradient></defs><g transform="translate(-60 13) scale(.20)" fill="url(#glass)"><path d="M566 426Q553 426 548 418C440 302 415 213 454 168Q502 112 624 154C838 224 800 173 1000 130Q1050 120 1105 114C1128 112 1114 86 1171 76L1209 67C1238 61 1192 93 1163 108C1122 131 1215 131 1257 105Q1273 93 1263 122Q1253 143 1189 153Q1198 168 1188 201C1206 236 1163 239 1148 220Q1065 278 1071 382Q1071 393 1080 393L1185 406Q1205 409 1194 425L1064 427C1022 425 941 344 886 337C722 307 668 282 567 245Q520 227 536 293Q553 353 610 417C621 430 600 429 593 420C467 262 510 199 589 229C789 306 773 280 914 316C951 326 1012 373 1045 384Q1040 268 1128 186Q1135 179 1121 167C1111 156 1119 139 1092 142C816 170 902 276 597 176C442 127 411 248 570 414Q580 426 566 426Z"/></g>
<path id="dotted-path" d="M12 142 Q52 82 110 126 T211 69" fill="none" stroke="#ffda91" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 7"/>
<g fill="#ffdb83" stroke="#ffc14744" stroke-width="8" paint-order="stroke"><circle cx="12" cy="142" r="4"/><circle cx="110" cy="126" r="4"/><circle cx="211" cy="69" r="4"/></g>
<circle class="spark" fill="white" r="3"/></svg></div><aside>امتیاز بدون آزمون<strong>${number(profile.visible_points)}</strong><i></i></aside></section>       <button class="primary" data-action="tab" data-view="questions">ورود به مسیر سؤال‌ها</button>
       <button class="secondary" data-action="tab" data-view="score" data-section="team">همکاری تیم من</button><div id="notifications" aria-live="polite">${inbox()}</div>
    </div>`;
}

function questions() {
    const allDays = [...new Set(data.questions.map(question => question.day_no))];
    if (!allDays.length) return '<div class="panel"><h2>مرحله‌های لیگ</h2><p class="empty">مدیر هنوز مرحله‌ای برای این دوره منتشر نکرده.</p></div>';
    if (!allDays.includes(day)) day = data.questions.find(question => question.available && !timedOut(question) && !question.submission)?.day_no || allDays[0];
    const stations = data.questions.filter(question => question.day_no === day);
    if (!stations.some(question => question.id === selectedStation)) {
        selectedStation = (stations.find(question => question.available && !timedOut(question) && !question.submission) || stations[0]).id;
    }
    const question = stations.find(item => item.id === selectedStation);
    const when = question.opens_at && new Date(question.opens_at) > leagueNow();
    const reason = when ? "زمان باز شدن " + formatDate(question.opens_at) : "مرحله‌های قبلی همان روز رو تکمیل کن.";
    let content = `<h2>${question.kind === "golden" ? "سؤال طلایی" : "غلطشو پیدا کن"} · ${html(question.class_name)}</h2>`;
    const timer=clockMarkup(question);
    content+=timer;
    if(timer&&(!question.deadline||timedOut(question))) { /* Keep navigation visible while locked. */ } else     if (question.submission) {
        const attempt = question.submission;
        const answer = attempt.response ?? question.options?.[attempt.option_index];
        const expected = question.options?.[attempt.correct_index];
        content += `<p class="prompt">${html(question.prompt)}</p><p class="readout">${html(answer)}</p>
            <p>${attempt.score === null ? "منتظر تصحیح" : "امتیاز پاسخ " + number(attempt.score) + " از 100"}</p>
            ${question.format === "choice" && attempt.score === 0 && expected ? `<p>پاسخ درست · ${html(expected)}</p>` : ""}`;
        const next = stations.find(item => item.station > question.station && item.available && !item.submission);
        if (next) content += `<button class="primary" data-action="station" data-station="${next.id}">مرحلهٔ بعد</button>`;
        else if (question.kind === "golden") content += '<button class="secondary" data-action="tab" data-view="score">دیدن امتیاز من</button>';
    } else if (!question.available) content += `<p class="empty">${html(reason)}</p>`;
    else {
        const fields = question.format === "choice" ? question.options.map((choice,index) =>
            `<label><input type="radio" name="answer" value="${index}" required>${html(choice)}</label>`).join("")
            : '<label>پاسخ<textarea name="answer" required maxlength="1600"></textarea></label>';
        content += `<form id="answer-form"><p class="prompt">${html(question.prompt)}</p>${fields}
            <button type="submit" class="primary">ثبت پاسخ</button><p class="feedback" id="answer-error" aria-live="polite"></p></form>`;
    }
    return `<div class="panel"><p class="eyebrow">مسیر امروز</p><h1>مسیر روز ${day}</h1>
      <div class="day-tabs" aria-label="روزها">${allDays.map(value => `<button class="quiet" data-action="day" data-day="${value}" aria-current="${value === day}">روز ${value}</button>`).join("")}</div>
      <div class="station-list" aria-label="مرحله‌ها">${stations.map(item =>
          `<button class="quiet" data-action="station" data-station="${item.id}" aria-current="${item.id === question.id}">${item.submission ? "✓ " : ""}مرحلهٔ ${item.station}</button>`
      ).join("")}</div>${content}</div>`;
}

function todayTehran(){
    return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(leagueNow());
}
function calendarDayLabel(d){
    if(!d)return "";
    return new Intl.DateTimeFormat("fa-IR-u-nu-latn",{timeZone:"Asia/Tehran",weekday:"long",month:"long",day:"numeric"}).format(new Date(d+"T12:00:00+03:30"));
}
function shortClock(value){return new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Tehran",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(value));}
function finishedEvent(e){if(e.parts)return e.parts.every(finishedEvent);return Boolean(e.submission)||Boolean(e.submissions?.length)||e.held===true||e.mark!==null&&e.mark!==undefined;}
function eventLabel(e){return challengeLabels[e.kind]}
function groupLessons(rows,selected){
 const groups=new Map(),out=[];
 for(const e of rows){
   if(e.kind!=="memory"){out.push(e);continue}
   const key=e.session_key||[e.date,e.topic,e.opens_at].join("|");
   if(!groups.has(key)){const group=[];groups.set(key,group);out.push(group)}
   groups.get(key).push(e);
 }
 return out.map(g=>{
   if(!Array.isArray(g))return g;
   g.sort((a,b)=>a.pre_no-b.pre_no);
   const active=g.find(x=>x.id===selected)||g.find(x=>x.available&&!finishedEvent(x)&&!timedOut(x))||g.find(x=>!finishedEvent(x)&&!timedOut(x))||g[0];
   return {...active,parts:g};
 })
}
function eventStatus(e){if(e.parts)return e.parts.filter(finishedEvent).length+" از "+e.parts.length+" پاسخ";if(e.kind==="memory"&&e.submission)return "انجام شده";if(timedOut(e)&&!finishedEvent(e))return "پایان فرصت";if(e.kind==="exam")return e.held||new Date(e.closes_at)<=leagueNow()?"برگزار شد":new Date(e.opens_at)>leagueNow()?"در انتظار برگزاری":"در حال برگزاری";if(e.kind==="creator"&&(e.submissions||[]).length)return number(e.submissions.length)+" سؤال ثبت شده";if(finishedEvent(e))return e.submission&&e.submission.score===null?"در انتظار تصحیح":"انجام شده";if(!e.ready)return "منتظر سؤال";if(new Date(e.opens_at)>leagueNow())return "هنوز باز نشده";if(e.kind==="exam"||e.kind==="flowchart")return "در انتظار ثبت نمره";if(new Date(e.closes_at)<=leagueNow())return "پایان مهلت";return "آماده";}
function routeEvents(){
    const all=data?.events||[],dates=previewDates([...new Set(all.map(e=>e.date))]);
    if(!dates.includes(calendarDate)){const today=todayTehran();calendarDate=dates.includes(today)?today:dates.find(x=>x>=today)||all.find(e=>dates.includes(e.date)&&e.available&&!timedOut(e)&&!finishedEvent(e))?.date||dates.at(-1);}
    const list=groupLessons(all.filter(e=>e.date===calendarDate),selectedEvent).sort((a,b)=>Number(a.kind==="golden")-Number(b.kind==="golden"));
    if(!list.some(e=>e.id===selectedEvent))selectedEvent=(list.find(e=>e.available&&!timedOut(e)&&!finishedEvent(e))||list.find(e=>!finishedEvent(e))||list[0])?.id;
    return list;
}
function eventBody(e){
    if(!e)return '<p class="empty">فعلاً مرحله‌ای برای این روز فعال نیست.</p>';
    let body=`<h2><bdi class="step-no">${String(routeEvents().findIndex(x=>x.id===e.id)+1).padStart(2,"0")}</bdi> ${html(e.topic.replace(/^آزمایشی\s*\|\s*/,""))}</h2><p class="muted"><span class="kind-${e.kind}">${eventLabel(e)}</span> · ${shortClock(e.opens_at)} – ${shortClock(e.closes_at)}</p>`;
    if(e.kind==="memory"){
      const parts=e.parts||[e];
      body+='<div style="display:flex;flex-wrap:wrap;gap:6px;margin-block:12px">'+parts.map((x,i)=>'<button type="button" class="'+(x.id===e.id?'primary':'quiet')+'" style="width:auto;padding:6px 12px" data-action="calendar-event" data-id="'+x.id+'" aria-current="'+(x.id===e.id)+'">سؤال '+(i+1)+(x.submission?' ✓':timedOut(x)?' · پایان':'')+'</button>').join("")+'</div>';
      if(e.submission)return body+'<p class="readout">پاسخت ثبت شد و در امتیاز مشارکت تیم حساب می‌شه.</p>';
      body+='<p class="muted">پیش‌آزمون همین کلاس · امتیاز تیم با ثبت پاسخ محاسبه می‌شه، حتی اگر گزینه‌ات اشتباه باشه.</p>';
    }
    const timer=clockMarkup(e);
    body+=timer;
    if(timer&&(!e.deadline||timedOut(e)))return body;
    if(e.kind==="exam")return body+`<p>${eventStatus(e)}</p>`;if(e.kind==="flowchart")return body+`<p>${e.mark!==null&&e.mark!==undefined?"نمره ثبت شده: "+number(e.mark):"نمرهٔ این بخش رو مدیر آکادمی بعد از آزمون یا ارائه ثبت می‌کنه."}</p>`;
    if(e.kind==="creator"){
      const submitted=e.submissions||[], count=submitted.length;
      body+=`<p class="muted">از جزوهٔ امروزت یک سؤال چهارگزینه‌ای طرح کن و گزینهٔ صحیح را مشخص کن. ثبت سؤال‌ها فردیه و از 16:15 تا 17:00 بازه.</p>`;
      if(count)body+=`<h3>سؤال‌های ثبت‌شده (${number(count)})</h3><div class="grade-list">${submitted.map((s,i)=>`<div><span class="prompt">${i+1}. ${html(s.answer.prompt)} · ${html(s.answer.difficulty||"—")}</span><bdi>${s.gradestatus?"تأیید شده":s.score===null?"در انتظار بررسی":"نمره "+number(s.score)}</bdi></div>`).join("")}</div>`;
      if(!e.available)return body+`<p class="empty">${new Date(e.opens_at)>leagueNow()?"از ساعت 16:15 امکان ثبت سؤال داری.":"مهلت ثبت سؤال پایان یافته."}</p>`;
      if(count>=10)return body+'<p class="empty">سقف 10 سؤال امروز ثبت شده.</p>';
      return body+`<form id="calendar-answer" class="creator-form"><h3>${count?"ثبت سؤال بعدی":"ثبت سؤال"}</h3>
      <label>نام درس<input name="topic" required maxlength="100"></label><label>متن سؤال<textarea name="prompt" required minlength="3" maxlength="1600"></textarea></label>
      <fieldset class="option-box"><legend>چهار گزینهٔ سؤال</legend>
      ${[1,2,3,4].map(i=>`<label><span>گزینه ${i}</span><input name="option${i}" required maxlength="500"></label>`).join("")}</fieldset>
      <label>گزینه صحیح<select name="correct_index">${[0,1,2,3].map(i=>`<option value="${i}">${i+1}</option>`).join("")}</select></label>
      <label>سطح سؤال<select name="difficulty" required><option value="">انتخاب سطح</option><option>آسان</option><option>متوسط</option><option>سخت</option></select></label><label>دلیل پاسخ درست<textarea name="reason" required minlength="3" maxlength="1600"></textarea></label><button class="primary" type="submit">ثبت سؤال و افزودن سؤال دیگر</button><p class="feedback" aria-live="polite"></p></form>`;
    }
    if(e.submission){const s=e.submission;return body+(e.kind==="golden"?'<button class="quiet" data-action="replay">پخش دوباره پرواز</button>':"")+'<p class="readout">'+(s.score===null?"پاسخ ثبت شده و منتظر تصحیحه.":"امتیاز پاسخ "+number(s.score)+" / 100")+'</p>';}
    if(!e.available)return body+`<p class="empty">${eventStatus(e)}${!e.ready?"؛ منتظر وارد شدن سؤال مربوط به درس هستیم.":""}</p>`;
    const fields=e.format==="choice"?(e.options||[]).map((o,i)=>`<label><input type="radio" name="answer" value="${i}" required>${html(o)}</label>`).join(""):'<label>پاسخ<textarea name="answer" required maxlength="1600"></textarea></label>';
    return body+`<form id="calendar-answer"><p class="prompt">${html(e.prompt)}</p>${fields}<button class="primary" type="submit">ثبت پاسخ</button><p class="feedback" aria-live="polite"></p></form>`;
}
function challenges(){
    if(!(data.events||[]).length){
        if(data.questions?.length)return questions();
        if(data.access)return '<div class="panel"><h1>چالش‌های روز</h1>'+(data.access.dates?.length?weekPicker(data.access.dates):'')+'<p class="empty">فعلاً چالشی برای شما باز نیست.</p></div>';
        return `<div class="panel"><h1>چالش‌های لیگ</h1><div class="challenge-grid">${Object.keys(challengeLabels).map((k,i)=>`<div class="challenge-card locked"><span class="challenge-icon">${routeSymbol(k)}</span><b><bdi class="step-no">${String(i+1).padStart(2,"0")}</bdi> ${challengeLabels[k]}</b><small>طبق برنامه کلاس</small></div>`).join("")}</div><p class="empty">برنامه هفتگی هنوز ثبت نشده.</p></div>`;
    }
    const items=routeEvents(),dates=data.access?.dates||[...new Set(data.events.map(e=>e.date))],selected=items.find(e=>e.id===selectedEvent),done=items.filter(finishedEvent).length;
    const demo=data.events.some(e=>e.topic?.startsWith("آزمایشی | "));
    return dayPanel(items,dates,selected,done,demo);
}
function league() {
    const activeTeams=(data.teams||[]).filter(t=>Number(t.members)>0);
    const {board,ranked}=leagueBoard(data.teams);
    const allReady=activeTeams.length>0&&activeTeams.every(t=>t.progress!==null&&t.progress!==undefined);
    const improved=activeTeams.filter(t=>Number(t.progress)>0).sort((a,b)=>Number(b.progress)-Number(a.progress));
    const leaders=allReady&&improved.length?improved.filter(t=>Number(t.progress)===Number(improved[0].progress)):[];
    return `<div class="panel"><p class="eyebrow" >لیگ</p><h1>رده‌بندی تیم‌ها</h1>${winners(ranked)}
       <div class="challenge-card"><span class="challenge-icon">↗</span><b>بازگشت به لیگ</b><small>${leaders.length?html(leaders.map(t=>t.name).join("، "))+" · "+number(leaders[0].progress)+" امتیاز پیشرفت":allReady?"پیشرفت مثبت ثبت نشده.":"پس از ثبت نمره آزمون اول و سوم همه اعضای تیم‌ها اعلام می‌شه."}</small></div>
       ${board.map(team => `<div class="team-standing"><div class="team-title"><b class="team-medal">${+team.members&&+team.total>0?rankMedal(ranked,team):""}${html(team.name)}</b><strong>${number(team.total)} / 1000</strong></div>
        <div class="progress"><span style="width:${team.total / 10}%"></span></div><small>${number(team.members)+" عضو فعال"}${team.progress!==null&&team.progress!==undefined?" · پیشرفت "+number(team.progress):""}</small></div>`).join("")}</div>`;
}

function cooperationScore(){
    const {weeks=[],reviews=[]}=data.cooperation||{};
    const total=reviews.reduce((sum,r)=>sum+Number(r.total),0);
    return `<section class="panel"><div class="team-title"><h2>همکاری تیم من</h2><strong dir="ltr">${number(total)} / 50</strong></div>
      <p class="muted">امتیاز گروهی · هر هفته از 10</p>
      <div class="grade-list">${COOP_CRITERIA.map(([key,label,max])=>`<div><span>${label}</span><bdi>${max} امتیاز</bdi></div>`).join("")}</div>
      ${weeks.map(w=>{const r=reviews.find(r=>r.week_no===w.week_no);return `<div class="team-standing"><div class="team-title"><b>هفته ${w.week_no} · ${html(cooperationDate(w))}</b><strong dir="ltr">${r?number(r.total)+" / 10":"—"}</strong></div>
      ${r?`<div class="grade-list">${COOP_CRITERIA.map(([key,label,max])=>`<div><span>${label}</span><bdi>${number(r[key])} / ${max}</bdi></div>`).join("")}</div>${r.note?`<p class="muted">بازخورد: ${html(r.note)}</p>`:""}`:`<small class="muted">${w.available?"در انتظار ثبت نمره":"هنوز زمان ارزیابی نرسیده"}</small>`}</div>`;}).join("")}
    </section>`;
}
let scoreTab="individual", reviewWeek;
function weekFocus(){
    const {weeks=[],reviews=[]}=data.cooperation||{};
    const total=reviews.reduce((sum,r)=>sum+Number(r.total),0);
    const latest=weeks.filter(w=>reviews.some(r=>r.week_no===w.week_no)).at(-1);
    const w=weeks.find(x=>x.week_no===reviewWeek)||latest||weeks[0];
    if(!w)return '<p class="empty">هفته‌ای برای ارزیابی ثبت نشده است.</p>';
    const r=reviews.find(x=>x.week_no===w.week_no);
    const steps=weeks.map(x=>{
        const entry=reviews.find(item=>item.week_no===x.week_no);
        return `<button class="journey-stop ${entry?"checked":""}" data-action="review-week" data-id="${x.week_no}" aria-current="${w===x}">
         <span class="stop-symbol">${String(x.week_no).padStart(2,'0')}</span><span class="stop-info"><b>هفته ${x.week_no}</b><small>${html(cooperationDate(x))}</small></span>
         <bdi dir="ltr">${entry?number(entry.total)+" / 10":"—"}</bdi></button>`
    }).join("");
    const summary=`<bdi dir="ltr">${number(total)} / 50</bdi><div class="progress"><span style="width:${total*2}%"></span></div>`;
    const detail=`<div class="team-title"><h2>ارزیابی هفته ${w.week_no}</h2><bdi class="trial" dir="ltr">${r?number(r.total)+" / 10":"—"}</bdi></div>
        ${r?"":`<p class="muted">${w.available?"در انتظار ثبت نمره":"هنوز زمان ارزیابی نرسیده"}</p>`}
        ${COOP_CRITERIA.map(([key,label,max])=>`<div class="criterion"><div class="team-title"><span>${label}</span><bdi dir="ltr">${r?number(r[key]):"—"} / ${max}</bdi></div>
        <div class="progress"><span style="width:${r?100*Number(r[key])/max:0}%"></span></div></div>`).join("")}
        ${r?.note?`<div class="coach"><h3>بازخورد مربی</h3>${html(r.note)}</div>`:""}`;
    return routeShell("همکاری تیم من",summary,steps,detail);
}
function score(){
    const tabs=[["individual","امتیاز فردی"],["team","همکاری تیم"],["badges","دستاوردها"],["all","همه"]];
    const controls=`<div class="score-switch" role="group" aria-label="نوع امتیاز">
       ${tabs.map(([id,label])=>`<button class="quiet" data-action="score-tab" data-view="${id}" aria-pressed="${scoreTab===id}">${label}</button>`).join("")}
    </div>`;
    if(scoreTab==="all")return fullScore(controls);
    if(scoreTab==="individual")return fullScore(controls,true);
    return `<div class="panel routebox"><h1>امتیاز من</h1>${controls}${scoreTab==="team"?weekFocus():achievements()}</div>`;
}
function fullScore(controls,individualOnly=false) {
    const profile = data.profile;
    return `<div class="panel"><p class="eyebrow">امتیاز</p><h1>امتیاز من</h1>${controls}
      <div class="stats">
        <div class="tile"><small>آزمون‌های برگزارشده</small><strong>${(data.events||[]).filter(e=>e.kind==="exam"&&eventStatus(e)==="برگزار شد").length}</strong></div>
        <div class="tile"><small>غلطشو پیدا کن از 60</small><strong>${number(profile.mistake_points)}</strong></div>
        <div class="tile"><small>سؤال طلایی از 40</small><strong>${number(profile.golden_points)}</strong></div>
      </div>
      <div class="tile"><small>فلوچارت (سهم در لیگ از 200)</small><strong>${number(Math.round(["presentation1","presentation2","presentation3","presentation4"].reduce((sum,k)=>sum+Number(profile.marks?.[k]||0),0)/2*100)/100)}</strong></div>
      <div class="grade-list">${[["presentation1","فلوچارت اول",100],["presentation2","فلوچارت دوم",100],["presentation3","فلوچارت سوم",100],["presentation4","فلوچارت چهارم",100]].map(([key,title,max])=>`<div><span>${title}</span><bdi>${profile.marks?.[key]===undefined?"—":number(profile.marks[key])} / ${max}</bdi></div>`).join("")}</div>
      <p>جمع فردی بدون آزمون <bdi>${number(profile.visible_points)} / 300</bdi></p>
      ${data.rank ? `<p>رتبهٔ فردی ${number(data.rank)}</p>` : ""}
      <small class="muted">نمره‌های تشریحی بعد از تصحیح مدیر محاسبه می‌شن.</small></div>${individualOnly?"":achievements()+cooperationScore()}`;
}

function scheduleCalendarRefresh(){
    clearTimeout(calendarRefreshTimer);
    const now=Date.now(), next=(data?.events||[]).flatMap(e=>[new Date(e.opens_at).getTime(),new Date(e.closes_at).getTime()]).filter(t=>t>now).sort((a,b)=>a-b)[0];
    if(data.access?.mode==="today"){
        const midnight=Date.parse(todayTehran()+"T00:00:00+03:30")+86400000;
        if(!next||midnight<next){calendarRefreshTimer=setTimeout(()=>openPlayer(),Math.max(1000,midnight-now+500));return;}
    }
    if(!next)return;
    const wake=()=>{if(!data)return;if(view==="contest"||savingAnswer||document.activeElement?.closest?.("#calendar-answer,#answer-form")){calendarRefreshTimer=setTimeout(wake,15000);return;}openPlayer();};
    calendarRefreshTimer=setTimeout(wake,Math.min(2147483000,Math.max(1000,next-now+1000)));
}
let audioEngine;
function unlockJet(){
 try{audioEngine??=new (window.AudioContext||window.webkitAudioContext)();audioEngine.resume().catch(()=>{});}catch{}
}
function flyAway(){
 const jet=app.querySelector(".flight-jet");
 if(!jet)return;
 const mobile=matchMedia("(max-width:760px)").matches;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const rect=jet.getBoundingClientRect();
 const copy=jet.cloneNode(true);
 Object.assign(copy.style,{visibility:"visible",position:"fixed",left:rect.left+"px",top:rect.top+"px",margin:"0",zIndex:12,pointerEvents:"none",transition:"none",transformOrigin:"center",transform:"none"});
 const w=jet.offsetWidth,h=jet.offsetHeight;
 copy.style.left=(rect.left+(rect.width-w)/2)+"px";copy.style.top=(rect.top+(rect.height-h)/2)+"px";
 document.body.append(copy);jet.style.visibility="hidden";
 const base=mobile?"rotate(90deg)":"rotate(185deg)";
 const move=mobile?"translateX(48vw)":"translate(-4.9vh,56vh)";
 const animation=copy.animate(reduced?[{opacity:1},{opacity:0}]:[
 {transform:base},{transform:base+" scale(1.09)",offset:.32},
 {transform:move+" "+base+" scale(1.7)",filter:"drop-shadow(32px -60px 20px #0003)",opacity:0}],{duration:reduced?400:2250,easing:"cubic-bezier(.5,0,.85,.55)",fill:"forwards"});
 animation.onfinish=()=>copy.remove();
 try{
 const a=audioEngine,t=a.currentTime,g=a.createGain(),f=a.createBiquadFilter(),n=a.createBufferSource(),o=a.createOscillator(),hum=a.createGain();
 const buffer=a.createBuffer(1,Math.ceil(a.sampleRate*3),a.sampleRate),samples=buffer.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 n.buffer=buffer;f.type="lowpass";f.frequency.setValueAtTime(240,t);f.frequency.exponentialRampToValueAtTime(2700,t+1.35);f.frequency.exponentialRampToValueAtTime(350,t+2.7);
 n.connect(f).connect(g);hum.gain.value=.09;o.connect(hum).connect(g);o.frequency.setValueAtTime(75,t);o.frequency.exponentialRampToValueAtTime(360,t+1.5);o.frequency.exponentialRampToValueAtTime(125,t+2.7);
 g.connect(a.destination);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.32,t+1.4);g.gain.linearRampToValueAtTime(0,t+2.75);
 for(const source of [n,o]){source.start(t);source.stop(t+2.8)}
 }catch{}
}
let savingAnswer=false;
function beginSave(form){
 const button=form.querySelector('button[type=submit]'), label=button.textContent;
 savingAnswer=true;
 form.setAttribute("aria-busy","true");
 form.querySelector(".feedback").textContent="";
 button.textContent="در حال ثبت…";
 const fields=[...form.elements].filter(x=>!x.disabled);
 fields.forEach(x=>x.disabled=true);
 return ()=>{savingAnswer=false;form.removeAttribute("aria-busy");button.textContent=label;fields.forEach(x=>x.disabled=false)};
}
function showSaved(form,entry,creator=false){
 const y=window.scrollY;
 renderPlayer(true);
 if(!creator && entry){
   const area=app.querySelector(".event-body");
   if(area){
     const replay=area.querySelector('[data-action="replay"]');
     area.querySelector(".readout")?.remove();
     form.querySelector("button[type=submit]").textContent=entry.score==null?"پاسخ ثبت شد":(Number(entry.score)===100?"درست":"نادرست")+" · "+number(entry.score)+" از 100";
     form.removeAttribute("aria-busy");
     area.append(form);
     if(replay)area.append(replay);
   }
 }
 window.scrollTo({top:y,behavior:"instant"});
}
function centerStop(){
    const list=app.querySelector(".routebox:not(.cards) .journey-list");
    const active=list?.querySelector('[aria-current=true]');
    if(active){
        const position=active.offsetTop-(list.clientHeight-active.offsetHeight)/2;
        list.scrollTop=position<active.offsetHeight?0:position;
    }
}
let lastTab;
let offset=0,clockData,clockTick;
function timedOut(x){return x?.deadline&&Date.parse(x.deadline)<=Date.now()+offset}
function clockMarkup(x){
 if(simulation||(!x.timer_seconds&&!x.deadline)||x.submission&&x.kind!=="creator")return "";
 if(timedOut(x))return '<p class="countdown">فرصت پاسخ‌گویی تمام شد.</p>';
 if(!x.available)return "";
 return '<div class="countdown" data-clock="'+x.id+'" role="timer">در حال دریافت زمان…</div>';
}
let scoresDirty=false, updatingScores=false;
function mergeEvent(r,id){
 if(r.data)return r.data;
 if(r.event?.id!==id)throw Error("request_failed");
 return {...data,server_time:r.server_time,events:data.events.map(x=>x.id===id?r.event:x)};
}
async function refreshScores(){
 if(!scoresDirty||updatingScores||simulation||view==="questions")return;
 const initial=data;
 updatingScores=true;
 try{
   const r=await leagueAction("player","snapshot",{afterAnswer:true});
   if(initial===data && view!=="questions" && !savingAnswer){
     data=r.data;scoresDirty=false;renderPlayer();
   }
 }catch{if(initial===data){toast.textContent="برای دریافت آخرین امتیازها به‌روزرسانی کن.";toast.hidden=false}}
 finally{updatingScores=false}
}
async function runClock(){
 clearInterval(clockTick);
 const box=app.querySelector('[data-clock]');
 if(!box||simulation)return;
 const isEvent=!!data.events?.length;
 const x=(isEvent?data.events:data.questions).find(row=>row.id===box.dataset.clock);
 if(!x)return;
 if(!x.deadline){
   try{
    const r=await leagueAction("player","timer_start",{id:x.id,type:isEvent?"event":"manual",compact:1});
    if(!box.isConnected)return;
    data=mergeEvent(r,x.id);renderPlayer(isEvent);
   }catch{
    if(box.isConnected)box.innerHTML='زمان دریافت نشد. <button class="quiet" data-action="reload">تلاش دوباره</button>';
   }
   return;
 }
 const tick=()=>{
   if(!box.isConnected){clearInterval(clockTick);return}
   const remaining=Math.ceil((Date.parse(x.deadline)-Date.now()-offset)/1000);
   if(remaining<=0){
     if(savingAnswer)return;
     clearInterval(clockTick);
     if(!isEvent){openPlayer();return}
     renderPlayer(true);return;
   }
   box.classList.toggle("urgent",remaining<=10);
   box.textContent="زمان باقی‌مانده  "+remaining+" ثانیه";
 };
 clockTick=setInterval(tick,250);tick();
}

function renderPlayer(keepRoute=false) {
 if(clockData!==data){clockData=data;offset=data.server_time?Date.parse(data.server_time)-Date.now():0}

    const pos=playerTabs.findIndex(([key])=>key===view);
    const previous=lastTab;
    lastTab=pos;
    const content={home,questions:challenges,league,score,contest:()=>quizPanel(false)}[view]();
    const items=routeEvents(), completed=items.filter(finishedEvent).length;
    const selectedIndex=items.findIndex(e=>e.id===selectedEvent);
    const progress=items.length?Math.min(1,Math.max(0,selectedIndex<0?completed/items.length:selectedIndex/Math.max(1,items.length-1))):0;
    app.className="flight-screen";
    if(!app.querySelector(".flight-scene")){
      app.innerHTML=`<div class="flight-scene" aria-hidden="true"><div class="runway-markings"></div><div class="route-gates"></div><div class="flight-jet"><img src="../assets/runway-3b3989cb.webp" alt=""><i></i><i></i><i></i></div></div>
          <div class="flight-interface"><header class="workspace-header"><p class="eyebrow"><span class="brand" role="img" aria-label="کارگزاری مفید"></span><span class="league-name" lang="en" dir="ltr">Mofid Academy League</span></p><div class="header-actions"><button class="quiet" data-action="inbox" aria-label="مرکز اعلان‌ها"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 20q2 3 4 0"/></svg><span></span></button><button class="quiet tone" data-action="tone"></button><button class="quiet sky-action" data-action="reload" title="به‌روزرسانی" aria-label="به‌روزرسانی"><i class="sky-night"></i><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 5v6h-6M4 19v-6h6M20 11a8 8 0 0 0-14-4M4 13a8 8 0 0 0 14 4"/></svg></button><button class="quiet sky-action" data-action="logout" title="خروج" aria-label="خروج"><i class="sky-night"></i><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H5v16h5"/><path class="arrow" d="M10 12h11m-5-5 5 5-5 5"/></svg></button></div></header>
          <div class="flight-content"></div><nav class="flight-tabs" aria-label="منوی لیگ"></nav></div>`;
    }
    setTone(document.documentElement.classList.contains("daylight"));const jet=app.querySelector(".flight-jet");
    jet.style.visibility="";const routeProgress=progress;
    jet.style.setProperty("--route-progress",String(routeProgress));
    window.showRoute(app.querySelector(".route-gates"),items.map(e=>({name:eventLabel(e),timestamp:shortClock(e.opens_at)+" · "+eventStatus(e),current:e.id===selectedEvent,isCompleted:finishedEvent(e)})));
    const list=app.querySelector(".daily .journey-list");
    const area=app.querySelector(".daily .event-body");
    const partial=keepRoute===true && view==="questions" && area && list && items.length &&
      list.children.length===items.length && items.every((e,i)=>(list.children[i].dataset.id===e.id||e.parts?.some(x=>x.id===list.children[i].dataset.id)));
    if(partial){
      const next=document.createElement("template");
      next.innerHTML=content;
      const root=next.content;
      const scroll=list.scrollTop;
      root.querySelectorAll(".journey-stop").forEach((fresh,i)=>{
        const stop=list.children[i];stop.dataset.id=fresh.dataset.id;
        stop.setAttribute("aria-current",fresh.getAttribute("aria-current"));
        if(stop.title!==fresh.title || stop.className!==fresh.className){
          stop.title=fresh.title;
          stop.className=fresh.className;
          stop.innerHTML=fresh.innerHTML;
        }
      });
      const head=app.querySelector(".daily .journey-head");
      const summary=root.querySelector(".journey-head").innerHTML;
      if(head.innerHTML!==summary)head.innerHTML=summary;
      area.replaceChildren(...root.querySelector(".event-body").childNodes);
      list.scrollTop=scroll;
    }else{
    app.querySelector(".flight-content").innerHTML=content;
    app.querySelector(".flight-tabs").innerHTML=playerTabs.map(([key,label])=>`<button data-action="tab" title="${label}" aria-label="${label}" data-view="${key}" ${key===view?'aria-current="page"':""}>${navIcon(key)}</button>`).join("");
    centerStop();
    }
    const pass=app.querySelector(".pass");
    const motion=!matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(pass&&motion)pass.onpointermove=e=>pass.style.setProperty("--shine",(e.clientX-pass.getBoundingClientRect().left)+"px");
    if(motion && previous!=null && previous!==pos){
       const dir=Math.sign(pos-previous);
       app.querySelector(".flight-content").animate([{opacity:0,transform:"translateX("+(-dir*28)+"px)"},{opacity:1,transform:"none"}],{duration:340,easing:"ease-out"});
       const buttons=app.querySelectorAll(".flight-tabs button");
       const delta=buttons[previous].offsetLeft-buttons[pos].offsetLeft;
       const glide=document.createElement("i");
       glide.className="tab-glide";
       buttons[pos].append(glide);
       const move=glide.animate([{transform:"translateX("+delta+"px)",opacity:.75},{transform:"translateX(0)",opacity:0}],{duration:420,easing:"cubic-bezier(.22,.75,.22,1)"});
       move.onfinish=()=>glide.remove();
       buttons[pos].animate([{scale:".95"},{scale:"1.05",offset:.72},{scale:"1"}],{duration:370});
    }
    updateBell();
    if(simulation){
       app.querySelectorAll("form button,form input,form textarea,form select,[data-action=reload],[data-action=logout]").forEach(b=>b.disabled=true);
       return;
    }
    scheduleCalendarRefresh();runClock();
    const calendarForm=app.querySelector("#calendar-answer");
    if(calendarForm)calendarForm.addEventListener("submit",async event=>{
      event.preventDefault();if(savingAnswer)return;const values=new FormData(calendarForm), e=items.find(x=>x.id===selectedEvent);
      if(e.kind==="golden")unlockJet();const answer=e.kind==="creator"?{topic:values.get("topic"),prompt:values.get("prompt"),options:[1,2,3,4].map(i=>values.get("option"+i)),correct_index:Number(values.get("correct_index")),difficulty:values.get("difficulty"),reason:values.get("reason")}:e.format==="choice"?Number(values.get("answer")):values.get("answer");
      const restore=beginSave(calendarForm);
      try{const response=await leagueAction("player","calendar_submit",{id:e.id,answer,compact:1});data=mergeEvent(response,e.id);scoresDirty=!!response.event;
        const refreshed=routeEvents();showSaved(calendarForm,refreshed.find(x=>x.id===e.id)?.submission,e.kind==="creator");if(e.kind==="golden"&&selectedEvent===e.id&&refreshed.some(x=>x.id===e.id&&x.submission)){try{flyAway()}catch{jet.style.visibility=""}}toast.textContent=e.kind==="creator"?"سؤال ثبت شد؛ می‌تونی سؤال بعدی رو وارد کنی.":"پاسخ ثبت شد.";toast.hidden=false;setTimeout(()=>{toast.hidden=true;},3500);
      }catch(error){if(["player_relogin_required","player_password_change_required","session_expired","account_busy","not_a_member"].includes(error.message)){await openPlayer();return;}calendarForm.querySelector(".feedback").textContent=errorMessage(error);restore();}finally{savingAnswer=false;}
    });
    const form=app.querySelector("#answer-form");
    if(form)form.addEventListener("submit",async event=>{
      event.preventDefault();if(savingAnswer)return;const answer=new FormData(form).get("answer"), restore=beginSave(form);
      try{const result=await leagueAction("player","submit",{id:selectedStation,answer});data=result.data;renderPlayer();toast.textContent="پاسخ ثبت شد.";toast.hidden=false;setTimeout(()=>{toast.hidden=true;},3500);}
      catch(error){if(["player_relogin_required","player_password_change_required","session_expired","account_busy","not_a_member"].includes(error.message)){await openPlayer();return;}form.querySelector("#answer-error").textContent=errorMessage(error);restore();}finally{savingAnswer=false;}
    });
}
app.addEventListener("click",async event => {
    const button = event.target.closest("button[data-action]");
    if (!button || savingAnswer) return;
    switch (button.dataset.action) {
        case "inbox": openNotices();break;
        case "dismiss": button.closest("dialog").close();break;
        case "notice": {button.closest("dialog")?.close();const e=data.events.find(x=>x.id===button.dataset.id);if(e){calendarDate=e.date;selectedEvent=e.id;view="questions";renderPlayer()}break;}
        case "replay": unlockJet();flyAway();break;
        case "tone": {const light=!document.documentElement.classList.contains("daylight");setTone(light);try{localStorage.setItem("leagueTone",light?"light":"dark")}catch{}break;}
        case "layout": {
            cardView=!cardView;
            button.closest(".routebox").classList.toggle("cards",cardView);
            button.setAttribute("aria-pressed",String(cardView));
            button.innerHTML=layoutLabel();
            centerStop();
            break;
        }
        case "expand-route": {
            const open=app.querySelector("#stops").classList.toggle("open");
            button.setAttribute("aria-expanded",String(open));
            button.textContent=open?"بستن فهرست ↑":"نمایش فهرست ↓";
            centerStop();
            break;
        }
        case "review-week": reviewWeek=Number(button.dataset.id); renderPlayer(); break;
        case "score-tab": scoreTab=button.dataset.view;renderPlayer();break;
        case "tab": view = button.dataset.view; if(button.dataset.section)scoreTab=button.dataset.section;renderPlayer();refreshScores();break;
        case "day": day = Number(button.dataset.day); selectedStation = undefined; renderPlayer(); break;
        case "calendar-day": if(!previewDates([...new Set((data.events||[]).map(e=>e.date))]).includes(button.dataset.date))break; calendarDate=button.dataset.date;selectedEvent=undefined;renderPlayer();break;
        case "calendar-event":
            if(selectedEvent!==button.dataset.id){
                selectedEvent=button.dataset.id;
                renderPlayer(true);
            }
            break;
        case "station": selectedStation = button.dataset.station; renderPlayer(); break;
        case "reload": button.disabled = true; await openPlayer(); break;
        case "logout": button.disabled = true; await leaveSession(); playerLogin(); break;

    }
});
if(simulation){
 document.addEventListener("submit",e=>e.preventDefault(),true);
 window.addEventListener("message",e=>{
 if(e.origin!==location.origin||e.source!==parent||e.data?.type!=="league-preview")return;
 simulationTime=e.data.at;data=e.data.data;view="questions";renderPlayer()
 })
}else setInterval(()=>{updateBell();const n=document.querySelector("#notifications");if(n&&data&&view==="home")n.innerHTML=inbox()},30000);
if(!simulation)(async () => {
    try {
        if (await restoreSession()) await openPlayer();
        else playerLogin();
    } catch (error) { playerLogin(errorMessage(error)); }
})();

