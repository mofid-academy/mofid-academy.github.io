"use strict";

const app = document.getElementById("app");
const dialog = document.getElementById("editor");
const editorContent = document.getElementById("editor-content");
const toast = document.getElementById("toast");
const nav = [
    { id: "overview", label: "داشبورد", symbol: "⌂", title: "نمای کلی لیگ" },
    { id:"contest", label:"مسابقه", title:"مسابقه زنده" },
    {id:"courses",label:"دوره‌ها",symbol:"▤",title:"مدیریت دوره‌ها"},
    { id: "people", label: "افراد", symbol: "◎", title: "افراد و تیم‌ها" },
    { id: "calendar", label: "برنامه هفتگی", symbol: "▦", title: "برنامه کلاس‌ها و چالش‌ها" },
    {id:"grades",label:"نمره‌ها",title:"مدیریت نمره‌ها"},
    {id:"bank",label:"بانک سؤالات",title:"بانک سؤالات"},
    { id: "cooperation", label: "همکاری تیمی", symbol: "♧", title: "ارزیابی همکاری تیمی" },
    { id: "rounds", label: "مرحله‌های دستی", symbol: "◇", title: "مرحله‌های دستی" },
    { id: "reports", label: "گزارش‌ها", symbol: "▥", title: "گزارش‌های لیگ" },
    {id:"tools",label:"ابزارها",symbol:"◈",title:"ابزارهای دوره"},
];
const kinds = { mistake: "غلطشو پیدا کن", golden: "سؤال طلایی" };

const ADMIN_USERNAME = "m.mirsheri";
const ADMIN_IDENTITY = ADMIN_USERNAME + "@academy-league.example.com";
let state;
let screen = "overview";
let report = "members";
let search = "";
let teamFilter = "";
let showExample = false;
let toastTimer;
let saving = false;

function notify(message) {
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 4500);
}

function adminError(error) {
    const local = {
        invalid_credentials: "نام کاربری یا رمز عبور اشتباهه.",
        admin_password_change_required: "برای ورود به داشبورد باید رمز اولیه رو تغییر بدی.",
        admin_relogin_required: "رمز تغییر کرده. لطفاً با رمز جدید وارد شو."
    };
    return local[error.message] || errorMessage(error);
}

function showLogin(message = "") {
    state = undefined;
    app.className = "entry";
    app.innerHTML = `<section class="auth-card">
        <p class="eyebrow">لیگ آکادمی مفید</p>
        <h1>ورود به پنل مدیریت</h1>
        <form id="admin-login" class="login-form">
            <label>نام کاربری<input name="username" autocomplete="username" required dir="ltr" spellcheck="false" autocapitalize="none"></label>
            <label>رمز عبور<input type="password" name="password" autocomplete="current-password" required dir="ltr"></label>
            <button type="submit" class="primary wide">ورود</button>
        </form>
        <p id="login-error" class="feedback" aria-live="polite">${html(message)}</p>
        <a class="back-link" href="${LEAGUE_ROOT}">← بازگشت به سایت</a>
    </section>`;
    const form = app.querySelector("#admin-login");
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const feedback = app.querySelector("#login-error");
        const button = form.querySelector("button");
        button.disabled = true;
        feedback.textContent = "";
        try {
            const username = form.elements.username.value.trim().toLowerCase();
            if (username !== ADMIN_USERNAME) throw Error("invalid_credentials");
            await enterWithEmail(ADMIN_IDENTITY, form.elements.password.value);
            form.reset();
            await openPanel();
        } catch (error) {
            feedback.textContent = adminError(error);
        } finally { button.disabled = false; }
    });
}

function showChangePassword() {
    state = undefined;
    app.className = "entry";
    app.innerHTML = `<section class="auth-card">
        <p class="eyebrow">امنیت حساب</p>
        <h1>تغییر رمز اولیه</h1>
        <p class="muted">برای ورود به پنل مدیریت، یک رمز جدید با حداقل 12 کاراکتر انتخاب کن.</p>
        <form id="admin-password-change" class="login-form">
            <label>رمز جدید<input type="password" name="new_password" autocomplete="new-password" minlength="12" maxlength="72" required dir="ltr"></label>
            <label>تکرار رمز جدید<input type="password" name="confirm_password" autocomplete="new-password" minlength="12" maxlength="72" required dir="ltr"></label>
            <button type="submit" class="primary wide">ذخیره رمز جدید و ورود مجدد</button>
            <button type="button" class="secondary wide" data-action="logout">خروج</button>
        </form>
        <p id="change-error" class="feedback" aria-live="polite"></p>
    </section>`;
    const form = app.querySelector("#admin-password-change");
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const feedback = app.querySelector("#change-error");
        const password = form.elements.new_password.value;
        if (password.length < 12 || new TextEncoder().encode(password).length > 72) {
            feedback.textContent = "رمز باید حداقل 12 کاراکتر و حداکثر 72 بایت باشه.";
            return;
        }
        if (password !== form.elements.confirm_password.value) {
            feedback.textContent = "رمز جدید و تکرارش یکی نیستن.";
            return;
        }
        const buttons = [...form.querySelectorAll("button")];
        buttons.forEach(b => b.disabled = true);
        feedback.textContent = "";
        let updated = false;
        try {
            const bearer = await currentAccessToken();
            await supabaseRequest("/auth/v1/user", { method:"PUT", bearer, body:{password} });
            updated = true;
            form.reset();
            // The server timestamps the password rotation and rejects all older sessions.
            try { await leagueAction("admin","snapshot"); }
            catch (error) {
                if (error.message !== "admin_relogin_required") throw error;
            }
        } catch (error) {
            if (!updated) {
                feedback.textContent = adminError(error);
                buttons.forEach(b => b.disabled = false);
                return;
            }
        }
        // Invalidate refresh tokens for the dedicated admin account as well.
        try {
            const bearer = await currentAccessToken();
            await supabaseRequest("/auth/v1/logout?scope=global", { bearer });
        } catch { /* The backend still rejects sessions created before rotation. */ }
        forgetSession();
        showLogin("رمز جدید ذخیره شد. با رمز جدید وارد شو.");
    });
}

async function openPanel() {
    try {
        const result = await leagueAction("admin", "snapshot");
        state = result.data;
        render();
    } catch (error) {
        if (error.message === "admin_password_change_required") {
            showChangePassword();
        } else if (error.message === "admin_relogin_required") {
            await leaveSession();
            showLogin(adminError(error));
        } else {
            forgetSession();
            showLogin(adminError(error));
        }
    }
}

function teamName(id) {
    return state.teams.find(team => team.id === id)?.name || "—";
}
function memberName(id) {
    return state.members.find(member => member.id === id)?.name || "—";
}
function progress(value, max) {
    const ratio = Math.min(100, Math.max(0, 100 * value / max));
    return `<div class="progress" role="progressbar" aria-label="امتیاز" aria-valuenow="${value}" aria-valuemax="${max}"><span style="width:${ratio}%"></span></div>`;
}
function tile(label, value) {
    return `<div class="tile"><small>${label}</small><strong dir="ltr">${number(value)}</strong></div>`;
}
function standings(teams) {
    if (!teams.length) return '<p class="empty">تیمی ثبت نشده.</p>';
    const {ranked}=leagueBoard(teams);
    return teams.map(team => `<div class="team-standing">
        <div class="team-title"><b class="team-medal">${+team.members>0&&+team.total>0?rankMedal(ranked,team):""}${html(team.name)}</b><strong dir="ltr">${number(team.total)}</strong></div>
        ${progress(team.total,1000)}<small class="muted">میانگین اعضا ${number(team.member_average)} · گروهی ${number(team.team_points)} · ${number(team.members)} عضو فعال</small>
    </div>`).join("");
}

function overview() {
    const example = [
        { name: "عیار", total: 878, members: 4, member_average: 529, team_points: 349 },
        { name: "حامی", total: 814, members: 4, member_average: 494, team_points: 320 },
        { name: "الماس", total: 792, members: 4, member_average: 482, team_points: 310 },
        { name: "پیشتاز", total: 744, members: 3, member_average: 454, team_points: 290 },
        { name: "توسعه", total: 687, members: 3, member_average: 402, team_points: 285 }
    ];
    const real=leagueBoard(state.teams).board;
    const {board:teams,ranked}=leagueBoard(showExample ? example : real);
    const pending = state.responses.filter(response => response.score === null).length + (state.entries || []).filter(r=>r.score===null).length;
    return `<div class="board">
      <div class="stats">
        ${tile("تیم‌ها",real.length)}
        ${tile("کارآموزان فعال",state.members.filter(member => member.active).length)}
        ${tile("بالاترین امتیاز تیم",real[0]?.total || 0)}
        ${tile("پاسخ در انتظار تصحیح",pending)}
      </div>
      <div class="double">
        <section class="panel">
          <div class="panel-head"><h2>سکوی قهرمانی</h2><button class="inline-button" data-action="toggle-example">${showExample ? "داده‌های لیگ" : "پیش‌نمایش سکو"}</button></div>
          ${showExample ? '<small class="status-tag neutral">امتیازهای نمونه · فقط در این پنل</small>' : ""}
          ${winners(ranked)}
          <small class="muted">امتیاز هر تیم از 1000</small>
          <div class="fast"><h3>دسترسی سریع</h3>${["preview","batch","cards","audit"].map(k=>`<button class="secondary" data-action="quick" data-view="${k}">${featureTabs[k]}</button>`).join("")}</div>
        </section>
        <section class="panel"><div class="panel-head"><h2>رده‌بندی تیم‌ها${showExample?" (نمونه)":""}</h2></div>${standings(teams)}</section>
      </div>
      <section class="panel"><div class="panel-head"><h2>پیگیری‌های دوره</h2></div>
        <div class="toolbar">
          <button class="secondary" data-action="navigate" data-view="people">مدیریت افراد</button>
          <button class="secondary" data-action="navigate" data-view="calendar">برنامه هفتگی</button>
          <button class="secondary" data-action="navigate" data-view="cooperation">ارزیابی همکاری تیمی${cooperationPending() ? " · "+number(cooperationPending())+" ارزیابی باقی‌مانده" : ""}</button>
          <button class="secondary" data-action="pending-report">پاسخ‌های دستی · ${state.responses.filter(x=>x.score===null).length}</button>
          <button class="secondary" data-action="calendar-pending">پاسخ‌های تقویمی · ${state.entries.filter(x=>x.score===null).length}</button>
        </div>
      </section>
    </div>`;
}

function table(columns, rows, empty) {
    if (!rows.length) return `<p class="empty">${empty}</p>`;
    return '<div class="table-scroll"><table><thead><tr>'
        + columns.map(column => "<th scope=\"col\">" + column + "</th>").join("")
        + "</tr></thead><tbody>" + rows.map(row => "<tr>"
            + row.map(value => "<td>" + value + "</td>").join("") + "</tr>").join("")
        + "</tbody></table></div>";
}
function actionButton(label, action, id) {
    return `<button class="inline-button" data-action="${action}" data-id="${html(id)}">${label}</button>`;
}
function teamsOptions(chosen, includeAll = false) {
    const options = [...state.teams].sort((a,b) => a.id - b.id).map(team =>
        `<option value="${team.id}" ${String(team.id) === String(chosen) ? "selected" : ""}>${html(team.name)}</option>`
    );
    return (includeAll ? '<option value="">همهٔ تیم‌ها</option>' : "") + options.join("");
}
function filteredMembers() {
    const query = search.trim().toLocaleLowerCase("fa");
    return state.members.filter(member =>
        (!teamFilter || String(member.team_id) === teamFilter)
        && (!query || (member.name.toLocaleLowerCase("fa").includes(query) || (member.username || "").toLowerCase().includes(query))));
}
function peopleTable() {
    return table(["نام کارآموز","تیم","وضعیت","ورود","امتیاز فردی","مدیریت"],filteredMembers().map(member => [
        html(member.name),html(teamName(member.team_id)),
        `<span class="status-tag ${member.active ? "" : "off"}">${member.active ? "فعال" : "غیرفعال"}</span>`,
        member.username ? '<bdi>' + html(member.username) + '</bdi><br><small class="muted">' + (member.account_pending ? "عملیات در انتظار تکمیل" : member.linked ? (member.password_change_required ? "در انتظار تغییر رمز" : "حساب فعال") : "ساخت حساب ناقص") + "</small>" : "بدون حساب",
        `<bdi>${number(member.total)} / 800</bdi>`,
        actionButton("ویرایش","member",member.id) + actionButton("نمره‌ها","member-marks",member.id)
            + (member.active ? actionButton(member.linked ? "بازنشانی رمز" : "ساخت حساب",member.linked ? "reset-account" : "create-account",member.id) : "")
    ]),"کارآموزی با این مشخصات پیدا نشد.");
}
function people() {
    return `<div class="board">
      <section class="panel">
        <div class="panel-head"><h2>کارآموزان</h2><button class="primary" data-action="member">افزودن کارآموز</button></div>
        <div class="toolbar">
          <label>جست‌وجو<input id="people-query" type="search" value="${html(search)}" placeholder="نام یا نام کاربری"></label>
          <label>فیلتر تیم<select id="people-team">${teamsOptions(teamFilter,true)}</select></label>
        </div>
        <div id="people-list">${peopleTable()}</div>
      </section>
      <section class="panel"><div class="panel-head"><h2>تیم‌ها</h2><button class="secondary" data-action="team">افزودن تیم</button></div>
        ${table(["نام تیم","اعضای فعال","امتیاز تیم","مدیریت"],state.teams.map(team => [
            `<span class="league-team-name">${html(team.name)}</span>`,number(team.members),`<bdi>${number(team.total)} / 1000</bdi>`,
            actionButton("ویرایش","team",team.id)+actionButton("همکاری تیمی","team-marks",team.id)
        ]),"تیمی ثبت نشده.")}
      </section>
    </div>`;
}
const challengeNames = { mistake:"غلطشو پیدا کن", golden:"سؤال طلایی روز", memory:"حافظه بازار سرمایه", creator:"این بار شما سؤال طرح کنین", exam:"آزمون", flowchart:"ارائه فلوچارت" };
const digitMap = "۰۱۲۳۴۵۶۷۸۹";
function latinDigits(value) { return String(value).replace(/[۰-۹]/g,c=>digitMap.indexOf(c)).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632); }
function scheduleDate(raw) {
    const s=latinDigits(raw.trim()).replaceAll("/","-"), match=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if(!match) throw Error("invalid_schedule");
    const [,ys,ms,ds]=match;const y=Number(ys),m=Number(ms),d=Number(ds);
    if(y>=1700){const date=new Date(Date.UTC(y,m-1,d));if(date.getUTCMonth()!==m-1||date.getUTCDate()!==d)throw Error("invalid_schedule");return date.toISOString().slice(0,10);}
    const fmt=new Intl.DateTimeFormat("en-u-ca-persian",{timeZone:"UTC",year:"numeric",month:"numeric",day:"numeric"});
    for(let i=0;i<370;i++){
        const date=new Date(Date.UTC(y+621,2,18+i));const parts=Object.fromEntries(fmt.formatToParts(date).map(p=>[p.type,p.value]));
        if(+parts.year===y&&+parts.month===m&&+parts.day===d)return date.toISOString().slice(0,10);
    }throw Error("invalid_schedule");
}
function scheduleTime(raw) {const s=latinDigits(raw.trim()),m=s.match(/^(\d{1,2}):(\d{2})$/);if(!m||+m[1]>23||+m[2]>59)throw Error("invalid_schedule");return m[1].padStart(2,"0")+":"+m[2];}
function separatedRows(value){return value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(line=>(line.includes("\t")?line.split("\t"):line.split("|")).map(x=>x.trim()));}
function preSlots(s){
 return state.events.filter(e=>e.kind==="memory"&&e.event_key?.split(":")[0]===s.id).sort((a,b)=>a.event_key.localeCompare(b.event_key,"en",{numeric:true}));
}
function preCells(s){
 if(s.kind!=="class")return ["—","—"];
 const slots=preSlots(s), n=slots.filter(e=>e.bank_id).length;
 const controls=(s.pre_enabled?"فعال":"خاموش")+" · "+n+" سؤال "+actionButton(s.pre_enabled?"خاموش کن":"فعال کن","pre-toggle",s.id)+actionButton("مرور و افزودن سؤال","pre-fill",s.id);
 const end=state.events.find(e=>e.event_key===s.id+":mistake");
 const scores=e=>new Map(state.entries.filter(r=>r.event_id===e?.id&&r.score!=null).map(r=>[r.member_id,Number(r.score)]));
 const before=slots.filter(e=>e.bank_id).map(scores), after=scores(end);
 const paired=[...after.keys()].filter(id=>before.length>0&&before.every(m=>m.has(id)));
 if(!paired.length)return [controls,"هنوز پاسخ کامل نداریم"];
 const pre=paired.reduce((sum,id)=>sum+before.reduce((v,m)=>v+m.get(id),0),0)/(before.length*paired.length);
 const post=paired.reduce((sum,id)=>sum+after.get(id),0)/paired.length;
 return [controls,"قبل "+number(pre.toFixed(1))+"٪ · بعد "+number(post.toFixed(1))+"٪<br>تغییر <bdi>"+(post>pre?"+":"")+number((post-pre).toFixed(1))+"</bdi> واحد درصد · "+paired.length+" نفر"];
}
function preFill(id){
 const s=state.calendar.find(x=>x.id===id), existing=preSlots(s), missing=[existing.find(e=>!e.bank_id)||{topic:s.subject}], slots=[...existing.filter(e=>e.bank_id),...missing];
 let form="<form><p>"+html(s.subject)+" · "+html(s.session_date)+"</p><p>برای هر سؤال جدید، فرم پایین رو پر کن و ذخیره کن. برای افزودن سؤال بعدی دوباره همین پنجره رو باز کن.</p>";
 slots.forEach((e,i)=>{
 const b=state.bank.find(x=>x.id===e.bank_id);
 form+="<h3>سؤال "+(i+1)+"</h3>";
 if(b){form+="<p>"+html(b.prompt)+"</p><ol>"+b.options.map((o,j)=>"<li>"+html(o)+(j===b.correct_index?" ✓":"")+"</li>").join("")+"</ol>";return}
 form+='<label>صورت سؤال<textarea name="q'+i+'" required minlength="3" maxlength="800"></textarea></label>'+[0,1,2,3].map(j=>'<label>گزینه '+(j+1)+'<input required maxlength="250" name="a'+i+j+'"></label>').join("")+'<label>گزینه درست<select required name="c'+i+'"><option value="">انتخاب کنید</option>'+[0,1,2,3].map(j=>'<option value="'+j+'">'+(j+1)+'</option>').join("")+"</select></label>";
 });
 editor("پیش‌آزمون همین کلاس",form+(missing.length?saveButton:"")+"</form>",v=>mutate("calendar_bank",{pre_session:id,rows:missing.map(e=>{
 const i=slots.indexOf(e);
 return {slot:e.id,topic:s.subject,kind:"memory",format:"choice",prompt:v.get("q"+i).trim(),options:[0,1,2,3].map(j=>v.get("a"+i+j).trim()),correct_index:Number(v.get("c"+i))};
 })},"سؤال‌های جلسه ذخیره شدند."));
}
function calendarScreen(){
    const events=state.events||[], bank=state.bank||[], sessions=state.calendar||[], entries=state.entries||[];
    return `<div class="board">
      <section class="panel"><div class="panel-head"><h2>برنامهٔ هفتگی</h2><button class="primary" data-action="schedule-import">وارد کردن برنامه</button></div>
      <p class="muted">برنامهٔ کلاس‌ها رو یک‌بار ثبت کن. پیش‌آزمون حافظه در ۱۰ دقیقه اول هر کلاس به وقت تهران با یک یا چند سؤال چهارگزینه‌ای فعال می‌شه. برای هر سؤال ۶۰ ثانیه فرصت هست. زمان رو از بخش چالش‌ها تغییر بده. امتیاز تیم بر اساس مشارکته.</p><p class="muted">مقایسه فقط برای کسانیه که به همهٔ سؤال‌ها و «غلطشو پیدا کن» همین جلسه پاسخ دادن و تصحیح شدن. اختلاف درصدها به سختی سؤال‌ها هم بستگی داره.</p>
      ${table(["تاریخ","ساعت","موضوع","نوع","پیش‌آزمون حافظه","مقایسه یادگیری"],sessions.map(s=>[html(s.session_date),html(s.start_time.slice(0,5)+" – "+s.end_time.slice(0,5)),html(s.subject),({class:"کلاس",exam:"آزمون دوره‌ای",final:"آزمون نهایی"})[s.kind],...preCells(s)]),"هنوز برنامه‌ای وارد نشده.")}
      </section>
      <section class="panel"><div class="panel-head"><h2>بانک سؤال</h2><button class="primary" data-action="bank-import">وارد کردن سؤالات</button></div>
      <p class="muted">${number(bank.length)} سؤال ثبت شده. سؤال مناسب با نام درس و نوع چالش خودکار انتخاب می‌شه.</p>
      ${table(["موضوع","نوع","سؤال","وضعیت"],bank.map(b=>[html(b.topic),challengeNames[b.kind],`<span class="prompt">${html(b.prompt.slice(0,100))}</span>`,entries.some(r=>r.approved_bank_id===b.id)?"تأییدشده برای دوره بعد":events.some(e=>e.bank_id===b.id)?"اختصاص داده شده":"آماده"]),"هنوز سؤال واقعی ثبت نشده.")}
      </section>
      <section class="panel"><div class="panel-head"><h2>چالش‌های تولیدشده</h2></div>
      ${table(["چالش","درس","شروع / پایان","وضعیت","مدیریت"],events.filter(e=>e.kind!=="memory"||e.bank_id).map(e=>{
      const ready=e.ready, start=new Date(e.opens_at), end=new Date(e.closes_at), now=new Date();
      return [`<b class="prompt"><bdi class="step-no">${String(events.filter(x=>(x.date||x.opens_at.slice(0,10))===(e.date||e.opens_at.slice(0,10))).sort((a,b)=>Number(a.kind==="golden")-Number(b.kind==="golden")||new Date(a.opens_at)-new Date(b.opens_at)).indexOf(e)+1).padStart(2,"0")}</bdi> ${challengeNames[e.kind]} ${e.kind==="memory"?(e.event_key.split(":")[2]||1):""}</b>`,html(e.topic),html(formatDate(e.opens_at)+" – "+new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Tehran",hour:"2-digit",minute:"2-digit",hour12:false}).format(end)),e.kind==="memory"&&!e.pre_live?"غیرفعال یا ناقص":!ready?"منتظر بانک سؤال":end<=now?"پایان‌یافته":start>now?"زمان‌بندی شده":"باز",
      actionButton("زمان","event-time",e.id)+(["exam","flowchart"].includes(e.kind)?"":timerButton(e,"event"))+(e.mark_code?actionButton("ثبت نمرات فردی","event-grades",e.id):"")];
      }),"بعد از ورود برنامه، این جدول به صورت خودکار ساخته می‌شه.")}
      </section>
      <section class="panel"><div class="panel-head"><h2>پاسخ‌ها و سؤال‌های پیشنهادی (${number(entries.filter(r=>r.kind==="creator"&&!r.approved_bank_id).length)} سؤال تأییدنشده)</h2></div>
      ${table(["چالش","فرد / تیم","پاسخ","نمره","مدیریت"],entries.map(r=>{
      const e=events.find(e=>e.id===r.event_id),answer=r.kind==="creator"?r.answer.prompt:typeof r.answer==="number"?"گزینه "+(r.answer+1):String(r.answer);
      return [challengeNames[r.kind],html(memberName(r.member_id))+(r.kind==="creator"?" · "+html(teamName(r.team_id)):""),html(answer.slice(0,120)),r.score===null?"منتظر تصحیح":number(r.score),
      actionButton("بررسی و نمره","entry-grade",r.id)+(r.kind==="creator"&&!r.approved_bank_id?actionButton("تأیید برای بانک","entry-approve",r.id):r.approved_bank_id?"تأیید شده":"")];
      }),"هنوز پاسخی ثبت نشده.")}
      </section></div>`;
}
function importSchedule(){
    editor("ورود برنامه هفتگی",`<form><p class="muted">از اکسل کپی کن یا هر سطر رو به شکل زیر بنویس. تاریخ شمسی یا میلادی قابل قبوله. قسمت نوع: کلاس، آزمون، نهایی. در ستون آخر فقط برای درس پرتکرار بنویس «پرتکرار»؛ دفعات بعد همان درس خودکار حافظه می‌گیره.</p>
    <p dir="ltr" class="readout">1405/09/28 | 08:00 | 09:30 | نام درس | کلاس | پرتکرار</p>
    <label>ردیف‌های برنامه<textarea name="rows" required rows="10" placeholder="تاریخ | شروع | پایان | نام درس | نوع | پرتکرار"></textarea></label>${saveButton}</form>`, values=>{
      const rows=separatedRows(values.get("rows")).map(row=>{
       if(row.length<4||row.length>6)throw Error("invalid_schedule");
       const kind=({"کلاس":"class","آزمون":"exam","آزمون دوره‌ای":"exam","نهایی":"final","آزمون نهایی":"final",class:"class",exam:"exam",final:"final"})[row[4]||"کلاس"];
       const start=scheduleTime(row[1]),end=scheduleTime(row[2]);if(!kind||!row[3]||end<=start)throw Error("invalid_schedule");
       return {date:scheduleDate(row[0]),start,end,subject:row[3],kind,recurring:["پرتکرار","بله","1","true"].includes(row[5])};
      });
      if(!rows.length||rows.length>60)throw Error("invalid_schedule");
      return mutate("calendar_save",{rows},"برنامه و چالش‌ها ذخیره شدند.");
    });
}
function importBank(){
    editor("ورود بانک سؤالات",`<form><p class="muted">نام موضوع باید با نام درس برنامه هماهنگ باشه. برای سؤال طلایی عمومی، موضوع رو «عمومی» بذار. حافظه و سؤال طلایی باید 4 گزینه و شماره جواب درست داشته باشه. برای بقیه سؤال‌های تشریحی سه ستون اول کافیه.</p>
     <p class="readout" dir="rtl">نوع | موضوع | متن سؤال | گزینه 1 | گزینه 2 | گزینه 3 | گزینه 4 | شماره جواب درست</p>
     <label>حداکثر 10 سؤال در هر بار<textarea name="rows" rows="9" required placeholder="غلطشو پیدا کن | نام درس | متن سؤال | ..."></textarea></label>${saveButton}</form>`, values=>{
      const rows=separatedRows(values.get("rows")).map(r=>{
        const kind=({"غلطشو پیدا کن":"mistake","غلطش رو پیدا کن":"mistake","طلایی":"golden","سؤال طلایی":"golden","سؤال طلایی روز":"golden","حافظه":"memory","حافظه بازار سرمایه":"memory",mistake:"mistake",golden:"golden",memory:"memory"})[r[0]];
        if(!kind||(["memory","golden"].includes(kind)&&r.length!==8)||![3,8].includes(r.length)||!r[1]||!r[2])throw Error("invalid_bank");
        if(r.length===3)return {kind,topic:r[1],prompt:r[2],format:"essay",options:[]};
        const correct=Number(latinDigits(r[7]))-1;if(![0,1,2,3].includes(correct)||r.slice(3,7).some(x=>!x))throw Error("invalid_bank");
        return {kind,topic:r[1],prompt:r[2],format:"choice",options:r.slice(3,7),correct_index:correct};
      });
      if(!rows.length||rows.length>10||JSON.stringify(rows).length>14500)throw Error("invalid_bank");
      return mutate("calendar_bank",{rows},"بانک ذخیره و سؤال‌های مناسب به چالش‌ها متصل شدند.");
    });
}
function timerButton(item,type){
 return actionButton("تایمر · "+(item.timer_seconds?item.timer_seconds+" ثانیه":"خاموش"),"timer-"+type,item.id)
}
function editTimer(id,type){
 const item=(type==="event"?state.events:state.questions).find(x=>x.id===id);
 editor("زمان پاسخ‌گویی",`<form><h3>${html(item.topic||item.class_name)}</h3>
 <label>مهلت هر نفر به ثانیه<input required type="number" min="0" max="86400" step="1" name="seconds" value="${item.timer_seconds||0}"></label>
 <p>0 یعنی بدون تایمر فردی. شمارش از اولین نمایش مرحله شروع می‌شود و با خروج متوقف نمی‌شود. مهلت عمومی هم برقرار است.</p>
 <p>تغییر زمان برای کسانی است که هنوز تایمرشان شروع نشده است.</p>${saveButton}</form>`,v=>mutate("set_timer",{id,type,seconds:Number(v.get("seconds"))},"زمان پاسخ‌گویی ذخیره شد."));
}
function eventTime(id){
    const e=state.events.find(x=>x.id===id);if(!e)return;
    editor("زمان چالش",`<form><label>شروع<input type="datetime-local" name="opens_at" required value="${dateTimeField(e.opens_at)}"></label><label>پایان<input type="datetime-local" name="closes_at" required value="${dateTimeField(e.closes_at)}"></label>${saveButton}</form>`,v=>mutate("calendar_time",{id,opens_at:v.get("opens_at")+":00+03:30",closes_at:v.get("closes_at")+":00+03:30"}));
}
function eventGrades(id){
    const e=state.events.find(x=>x.id===id),mark=state.mark_types.find(x=>x.code===e?.mark_code&&x.scope==="member");if(!mark)return;
    editor(html(mark.title),`<form><p>سقف نمره ${mark.max_points}</p><div class="form-grid">${state.members.filter(m=>m.active).map(m=>`<label>${html(m.name)}<input type="number" step=".01" min="0" max="${mark.max_points}" name="${m.id}" value="${m.marks[mark.code]??""}" dir="ltr"></label>`).join("")}</div>${saveButton}</form>`,v=>mutate("calendar_marks",{code:mark.code,rows:[...v].filter(([,n])=>n!=="").map(([id,n])=>({id,points:Number(n)}))}));
}
function entryGrade(id){const r=state.entries.find(x=>x.id===id);if(!r)return;const b=state.bank.find(b=>b.id===state.events.find(e=>e.id===r.event_id)?.bank_id);const answer=r.kind==="creator"?[r.answer.difficulty||"—",r.answer.topic,r.answer.prompt,...r.answer.options.map((x,i)=>(i+1)+". "+x), "پاسخ "+(r.answer.correct_index+1),r.answer.reason].join("\n"):[b?.prompt,typeof r.answer==="number"?"گزینه "+(r.answer+1)+" · "+b?.options?.[r.answer]:r.answer].join("\n");
    editor("بررسی پاسخ",`<form><p class="readout" style="white-space:pre-wrap">${html(answer)}</p><label>نمره از 100<input name="score" type="number" min="0" max="100" step=".01" required value="${r.score??""}"></label>${saveButton}</form>`,v=>mutate("calendar_grade",{id,score:Number(v.get("score"))}));
}
function entryApprove(id){const r=state.entries.find(x=>x.id===id);if(!r)return;editor("تأیید برای بانک",`<form><small>سطح · ${html(r.answer.difficulty||"—")}</small><h3>${html(r.answer.prompt)}</h3><ol>${r.answer.options.map((x,i)=>`<li>${html(x)} ${i===Number(r.answer.correct_index)?'<span class="status-tag">پاسخ صحیح</span>':""}</li>`).join("")}</ol><p class="readout">${html(r.answer.reason)}</p><label>نوع بانک<select name="kind"><option value="memory">حافظه بازار سرمایه</option><option value="mistake">غلطشو پیدا کن</option><option value="golden">سؤال طلایی</option></select></label>${saveButton}</form>`,v=>mutate("calendar_approve",{id,kind:v.get("kind")}));}

function questions() {
    return `<section class="panel">
      <div class="panel-head"><h2>مرحله‌های روزانه</h2><button class="primary" data-action="question">افزودن سؤال</button></div>
      ${table(["روز / مرحله","نوع چالش","کلاس","قالب","زمان باز شدن","وضعیت","پاسخ‌ها","مدیریت"],state.questions.map(question => {
          const answers = state.responses.filter(response => response.question_id === question.id);
          const future = question.opens_at && new Date(question.opens_at) > new Date();
          return [
              `<bdi>${question.day_no} / ${question.station}</bdi>`,kinds[question.kind],html(question.class_name),
              question.format === "choice" ? "تستی" : "تشریحی",formatDate(question.opens_at),
              `<span class="status-tag ${question.is_published ? (future ? "neutral" : "") : "off"}">${question.is_published ? (future ? "زمان‌بندی شده" : "منتشر شده") : "پیش‌نویس"}</span>`,
              number(answers.length),timerButton(question,"manual")+actionButton(answers.length ? "مشاهده" : "ویرایش","question",question.id)
          ];
      }),"سؤالی ثبت نشده. از «افزودن سؤال» می‌تونی اولین مرحله رو آماده کنی.")}
    </section>`;
}

function reportRows(kind) {
    if (kind === "members") {
        return {
            headers: ["کارآموز","تیم","وضعیت",...state.mark_types.filter(mark => mark.scope === "member").map(mark => mark.title), "غلطشو پیدا کن / 60","سؤال طلایی / 40","جمع / 800","ثبت پاسخ","در انتظار تصحیح"],
            rows: [...state.members].sort((a,b) => b.total - a.total).map(member => [
                member.name,teamName(member.team_id),member.active ? "فعال" : "غیرفعال",
                ...state.mark_types.filter(mark => mark.scope === "member").map(mark => member.marks[mark.code] ?? ""),
                member.mistake_points,member.golden_points,member.total,member.submitted,member.pending
            ])
        };
    }
    if (kind === "teams") {
        const teamTypes = state.mark_types.filter(mark => mark.scope === "team");
        return {
            headers: ["تیم","اعضای فعال","میانگین اعضا",...teamTypes.map(mark => mark.title),"جمع گروهی","امتیاز / 1000"],
            rows: state.teams.map(team => [team.name,team.members,team.member_average,
                ...teamTypes.map(mark => team.marks[mark.code] ?? ""),team.team_points,team.total])
        };
    }
    if (kind === "question-stats") {
        return {
            headers: ["روز / مرحله","کلاس","نوع","تعداد پاسخ","نمره‌دار","در انتظار تصحیح","میانگین نمره از 100"],
            rows: state.questions.map(question => {
                const answers = state.responses.filter(response => response.question_id === question.id);
                const graded = answers.filter(response => response.score !== null);
                const average = graded.length ? Number((graded.reduce((total,row) => total + Number(row.score),0) / graded.length).toFixed(2)) : "";
                return [question.day_no + " / " + question.station,question.class_name,kinds[question.kind],answers.length,
                    graded.length,answers.length - graded.length,average];
            })
        };
    }
    return {
        headers: ["کارآموز","تیم","روز / مرحله","کلاس","پاسخ","نمره / 100","زمان ثبت"],
        rows: state.responses.filter(response => kind !== "pending" || response.score === null).map(response => {
            const question = state.questions.find(item => item.id === response.question_id);
            const member = state.members.find(item => item.id === response.member_id);
            return [memberName(response.member_id),teamName(member?.team_id),
                question ? question.day_no + " / " + question.station : "—",
                question?.class_name ?? "—",
                response.response ?? question?.options[response.option_index] ?? "—",
                response.score ?? "منتظر تصحیح",formatDate(response.submitted_at)];
        })
    };
}
function reports() {
    const options = [["members","امتیاز افراد"],["teams","امتیاز تیم‌ها"],["responses","پاسخ‌ها"],["question-stats","آمار سؤال‌ها"],["pending","در انتظار تصحیح"]];
    const data = reportRows(report);
    const responseRows = state.responses.filter(response => report !== "pending" || response.score === null);
    const answerReport = report === "responses" || report === "pending";
    const rows = data.rows.map((row,index) => {
        const cells = row.map(value => value === "" ? "—" : html(value));
        if (answerReport) {
            const response = responseRows[index];
            cells[4] = '<div class="readout">' + cells[4] + '</div>';
            cells.push(response.response !== null
                ? `<button class="inline-button" data-action="grade" data-id="${response.member_id}" data-question="${response.question_id}">${response.score === null ? "تصحیح" : "ویرایش نمره"}</button>`
                : "تستی");
        }
        return cells;
    });
    return `<section class="panel">
      <div class="panel-head"><h2>گزارش‌ها</h2><button class="secondary" data-action="export">دریافت CSV</button></div>
      <p class="muted">گزارش پاسخ‌ها و آمار سؤال‌ها مربوط به مرحله‌های دستی است. پاسخ‌های تقویمی در برنامه هفتگی هستند.</p><div class="tabs">${options.map(([id,label]) => `<button class="inline-button" data-action="report" data-view="${id}" aria-current="${id === report}">${label}</button>`).join("")}</div>
      ${table(answerReport ? [...data.headers,"مدیریت"] : data.headers,rows,"داده‌ای برای این گزارش ثبت نشده.")}
    </section>`;
}


function cooperationPending() {
    const {weeks=[],reviews=[]}=state.cooperation||{};
    return weeks.filter(w=>w.available).reduce((sum,w)=>sum+state.teams.filter(t=>Number(t.members)>0&&!reviews.some(r=>r.team_id===t.id&&r.week_no===w.week_no)).length,0);
}
function cooperationScreen() {
    const {weeks=[],reviews=[]}=state.cooperation||{};
    const pending=cooperationPending();
    return `<div class="board"><section class="panel"><div class="panel-head"><h2>همکاری تیمی · 50 امتیاز</h2><span class="status-tag ${pending?"":"neutral"}">${pending?number(pending)+" ارزیابی باقی‌مانده":"ارزیابی هفتگی"}</span></div>
      <p class="muted">هر چهارشنبه پس از آخرین کلاس، 10 امتیاز برای هر تیم. نمرات ثبت‌شده قابل اصلاح هستن و مستقیماً در لیگ محاسبه می‌شن.</p>
      <div class="stats">${COOP_CRITERIA.map(([key,label,max])=>tile(label,max)).join("")}</div>
      ${!weeks.some(w=>w.review_date)?'<p class="empty">ابتدا برنامه هفتگی کلاس‌ها را وارد کن تا تاریخ پنج چهارشنبه مشخص بشه.</p><button class="secondary" data-action="navigate" data-view="calendar">برنامه هفتگی</button>':""}
      ${table(["تیم",...weeks.map(w=>`هفته ${w.week_no}<small class="muted" style="display:block">${html(cooperationDate(w))} ${html(cooperationTime(w))}</small>`),"مجموع از 50"],state.teams.map(t=>[html(t.name),...weeks.map(w=>{
        const r=reviews.find(r=>r.team_id===t.id&&r.week_no===w.week_no);
        return w.available?`<button class="inline-button" data-action="cooperation-edit" data-id="${t.id}" data-week="${w.week_no}">${r?number(r.total)+" / 10 · ویرایش":"ثبت نمره"}</button>`:'<small class="muted">هنوز باز نشده</small>';
      }),`<bdi>${number(reviews.filter(r=>r.team_id===t.id).reduce((sum,r)=>sum+Number(r.total),0))} / 50</bdi>`]),"تیمی ثبت نشده.")}
      </section></div>`;
}
function editCooperation(id,weekNo) {
    const team=state.teams.find(t=>String(t.id)===String(id));
    const {weeks=[],reviews=[]}=state.cooperation||{};
    const week=weeks.find(w=>w.week_no===weekNo);
    if(!team||!week?.available)return;
    const r=reviews.find(r=>r.team_id===team.id&&r.week_no===weekNo);
    editor("همکاری "+html(team.name)+" · هفته "+weekNo,`<form><p class="muted">${html(cooperationDate(week))} · سقف 10 امتیاز</p>
        <div class="form-grid">${COOP_CRITERIA.map(([key,label,max])=>`<label>${label} <small>از ${max}</small><input type="number" name="${key}" min="0" max="${max}" step="0.01" value="${r?.[key]??""}" required dir="ltr"></label>`).join("")}</div>
        <label>بازخورد قابل مشاهده برای اعضای تیم<textarea name="note" maxlength="1000" rows="3" placeholder="نکته‌ای برای بهتر شدن هفته بعد">${html(r?.note)}</textarea></label>${saveButton}</form>`,
        values=>mutate("cooperation_save",{team_id:team.id,week_no:weekNo,...Object.fromEntries(COOP_CRITERIA.map(([key])=>[key,Number(values.get(key))])),note:values.get("note").trim()},"ارزیابی همکاری ثبت شد."));
}

function liveCourse(){return state?.courses?.find(c=>c.status==="active")}
function courseDate(d){
 return new Intl.DateTimeFormat("fa-IR-u-nu-latn",{dateStyle:"full",timeZone:"UTC"}).format(new Date(d+"T12:00Z"))
}
function courses(){
 const c=liveCourse();
 if(!c)return '<p>پنل را به‌روزرسانی کنید.</p>';
 const dates=[...new Set(state.events.map(e=>e.session_date))].sort();
 const groups=new Map();
 for(const d of dates){
   const t=new Date(d+"T12:00Z"); t.setUTCDate(t.getUTCDate()-(t.getUTCDay()+1)%7);
   const k=t.toISOString();if(!groups.has(k))groups.set(k,[]);groups.get(k).push(d)
 }
 return `<section class="panel"><div class="panel-head"><h2>${html(c.name)}</h2><button class="primary" data-action="new-course">＋ دوره جدید</button></div>
 <p>${courseDate(c.starts)} تا ${courseDate(c.ends)}</p>
 <p class="muted">${state.members.length} کارآموز · ${state.teams.length} تیم · ${dates.length} روز آموزشی</p>
 <button class="secondary" data-action="navigate" data-view="calendar">برنامه هفتگی و چالش‌ها</button>
 <button class="quiet" data-action="navigate" data-view="people">افراد و تیم‌ها</button></section>
 <section class="panel" id="course-access"><h2>دسترسی کارآموزان</h2>
 <select id="access-mode"><option value="today" ${c.mode==="today"?"selected":""}>تقویمی · فقط امروز به وقت تهران</option><option value="manual" ${c.mode==="manual"?"selected":""}>دستی · انتخاب روزهای باز</option></select>
 <p class="muted">در حالت تقویمی روزهای دیگر پنهان هستند. زمان پاسخ‌گویی هر چالش طبق برنامه باقی می‌ماند.</p>
 <div id="course-days" ${c.mode==="today"?"hidden":""}><p>روزهای تیک‌خورده باز هستند. بقیه با قفل نمایش داده می‌شوند.</p>
 ${[...groups.values()].map((g,i)=>`<div style="padding:12px 0;border-top:1px solid #7996b744"><b>هفته ${i+1}</b>
 <button class="quiet" data-action="week-all">باز کردن</button> <button class="quiet" data-action="week-none">قفل کردن</button>
 <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:12px">${g.map(d=>`<label style="display:flex;align-items:center;gap:6px"><input style="width:18px;height:18px;min-height:0" type="checkbox" value="${d}" ${c.blocked.includes(d)?"":"checked"}>${courseDate(d)}</label>`).join("")}</div></div>`).join("")||"ابتدا برنامه هفتگی را وارد کن."}</div>
 <button class="primary" data-action="save-access">ذخیره دسترسی</button></section>
 <section class="panel"><h2>دوره‌های دیگر</h2>${state.courses.filter(x=>x.id!==c.id).map(x=>`<div class="panel-head"><div><b>${html(x.name)}</b><p>${courseDate(x.starts)} تا ${courseDate(x.ends)}</p></div><button class="secondary" data-id="${x.id}" data-action="${x.status==="archive"?"past-course":"start-course"}">${x.status==="archive"?"گزارش آرشیو":"فعال‌سازی پیش‌نویس"}</button></div>`).join("")||'<p class="muted">هنوز دوره دیگری نساخته‌ای.</p>'}</section>`
}
function newCourse(){
 const marks=state.mark_types.filter(m=>m.scope==="member");
 editor("دوره جدید",`<form><label>نام دوره<input required maxlength="90" name="name"></label>
 <div class="form-grid">${["starts","ends"].map((k,i)=>`<label>${i?"پایان":"شروع"} · شمسی یا میلادی<input required name="${k}" dir="ltr" placeholder="1406/01/15"></label>`).join("")}</div>
 <label><input style="width:auto" type="checkbox" name="teams" checked> کپی نام تیم‌ها بدون اعضا</label>
 <label><input style="width:auto" type="checkbox" name="bank"> انتقال سؤال‌های تأییدشده و بانک غیرآزمایشی</label>
 <details><summary>سقف نمره‌ها · برگرفته از دوره فعال</summary><p>جمع آزمون‌ها 500 و جمع فلوچارت‌ها 400 باشد. برای محاسبه پیشرفت، آزمون اول و سوم از 100 هستند.</p><div class="form-grid">${marks.map(m=>`<label>${html(m.title)}<input name="${m.code}" type="number" min="1" required value="${m.max_points}" ${["exam1","exam3"].includes(m.code)?"readonly":""}></label>`).join("")}</div></details>
 <p class="feedback" id="validation"></p><p>این دوره به شکل پیش‌نویس ساخته می‌شود. پس از فعال‌سازی، اعضا و برنامه را جداگانه وارد کن.</p>
 <button class="primary" type="submit">ساخت پیش‌نویس</button></form>`,v=>{
 const starts=scheduleDate(v.get("starts")),ends=scheduleDate(v.get("ends")),caps=Object.fromEntries(marks.map(m=>[m.code,+v.get(m.code)]));
 const sum=b=>marks.filter(m=>m.code.startsWith("presentation")===b).reduce((s,m)=>s+caps[m.code],0);
 if(starts>ends||sum(true)!==400||sum(false)!==500||!v.get("name").trim()) {document.querySelector("#validation").textContent="نام، ترتیب تاریخ‌ها و مجموع سقف نمره‌ها را بررسی کن.";return}
 return mutate("course_create",{name:v.get("name"),starts,ends,teams:v.has("teams"),bank:v.has("bank"),caps},"پیش‌نویس ساخته شد.")
 })
}
document.addEventListener("change",e=>{if(e.target.id==="access-mode")document.querySelector("#course-days").hidden=e.target.value==="today"});
async function courseButton(button,action,id){
 const x=state.courses.find(c=>c.id===+id);
 if(action==="new-course")return newCourse();
 if(action.startsWith("week-"))return button.parentElement.querySelectorAll("input").forEach(i=>i.checked=action==="week-all");
 if(action==="start-course")return editor("فعال‌سازی دوره",`<form><p>با فعال‌سازی «${html(x.name)}»، دوره «${html(liveCourse().name)}» برای همیشه فقط خواندنی می‌شود و کارآموزان قبلی دیگر وارد آن نمی‌شوند. دوره جدید بدون عضو و برنامه شروع می‌شود.</p><label>برای تأیید، نام دوره جدید را بنویس<input name="confirm" required></label><button class="primary" type="submit">آرشیو و فعال‌سازی</button></form>`,v=>v.get("confirm").trim()===x.name?mutate("course_activate",{id:x.id},"دوره فعال شد."):notify("نام دوره تطابق ندارد."));
 button.disabled=true;
 try{
 if(action==="save-access")return await mutate("course_access",{mode:document.querySelector("#access-mode").value,blocked:[...document.querySelectorAll("#course-days input:not(:checked)")].map(i=>i.value)},"دسترسی ذخیره شد.");
 const old=state, result=await leagueAction("admin","course_report",{id:x.id,course:liveCourse().id});
 try{
 state=result.data;
 editor("آرشیو · "+html(x.name),["members","teams","responses","question-stats"].map((k,i)=>{
 const r=reportRows(k);
 return `<details ${i===0?"open":""}><summary>${["افراد","تیم‌ها","پاسخ‌های دستی","آمار سؤال‌ها"][i]}</summary><div style="overflow:auto"><table>${[r.headers,...r.rows].map(row=>"<tr>"+row.map(v=>"<td>"+html(v??"—")+"</td>").join("")+"</tr>").join("")}</table></div></details>`
 }).join("")+`<p>${state.entries.length} پاسخ تقویمی · ${state.calendar.length} جلسه</p><button class="secondary" id="archive-file">دریافت کل آرشیو (JSON)</button>`);
 document.querySelector("#archive-file").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify({course:x,...result.data},null,2)],{type:"application/json"}));a.download="academy-"+x.id+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
 }finally{state=old}
 }catch(e){notify(errorMessage(e))}finally{button.disabled=false}
}

function render() {
    if (!state) return;
    if(lastCourse!==liveCourse()?.id){
        lastCourse=liveCourse()?.id;search="";teamFilter="";showExample=false;panels={calendar:0,people:0};
    }
    const title = nav.find(item => item.id === screen).title;
    const content = { contest:()=>quizPanel(true), grades:gradeBook,bank:questionBank,tools:toolbox, courses, overview, people, calendar: calendarScreen, cooperation: cooperationScreen, rounds: questions, reports }[screen]();
    app.className = "workspace";
    app.innerHTML = `<div class="shell">
      <div class="body-column">
        <header class="workspace-header">
          <div><p class="eyebrow">مدیریت لیگ آکادمی · ${html(liveCourse()?.name||"")}</p><h1>${title}</h1></div>
          <div class="airstrip" aria-hidden="true"><div><img src="../assets/runway-3b3989cb.webp" alt=""><i></i><i></i><i></i></div></div>
          <div class="header-actions"><button class="quiet" data-action="inbox" aria-label="مرکز اعلان‌ها"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 20q2 3 4 0"/></svg><span></span></button><button class="quiet tone" data-action="tone"><i class="sky-night"></i><i class="orb moon"></i><i class="orb sun"></i></button><button class="quiet sky-action" data-action="reload" title="به‌روزرسانی" aria-label="به‌روزرسانی"><i class="sky-night"></i><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 5v6h-6M4 19v-6h6M20 11a8 8 0 0 0-14-4M4 13a8 8 0 0 0 14 4"/></svg></button><button class="quiet sky-action" data-action="logout" title="خروج" aria-label="خروج"><i class="sky-night"></i><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H5v16h5"/><path class="arrow" d="M10 12h11m-5-5 5 5-5 5"/></svg></button><a class="quiet" href="${LEAGUE_ROOT}play/">پنل کارآموز</a></div>
        </header>
        ${(state.calendar||[]).some(s=>s.subject?.startsWith("آزمایشی | "))?'<details class="demo"><summary>دوره آزمایشی · توضیحات</summary><p class="muted">برنامه و سؤال‌ها نمونه‌اند. مهلت پاسخ‌دهی برای تست باز است؛ قبل از شروع دوره واقعی داده‌های آزمایشی باید جدا شوند.</p></details>':""}<div id="screen">${content}</div>
      </div>
      <nav class="rail" aria-label="منوی مدیریت">
        <span class="rail-mark">مدیریت لیگ</span>
        ${nav.map(item => `<button type="button" class="rail-button" data-action="navigate" data-view="${item.id}" ${screen === item.id ? 'aria-current="page"' : ""}>${cockpitIcon(({contest:"reports",grades:"reports",bank:"courses"})[item.id]||item.id)}${item.label}</button>`).join("")}
        <a class="rail-footer" href="${LEAGUE_ROOT}">سایت لیگ</a>
      </nav>
    </div>`;
    cockpitRender();if(screen!=="contest")screenFilters();
}

function editor(title, form, callback) {
    editorContent.innerHTML = `<div class="panel-head"><h2 id="dialog-title">${title}</h2><button type="button" class="inline-button" data-action="close-dialog" aria-label="بستن">×</button></div>${form}<p class="feedback" aria-live="polite"></p>`;
    const formElement = editorContent.querySelector("form");
    if (formElement && callback) formElement.addEventListener("submit", async event => {
        event.preventDefault();
        if (saving) return;
        event.submitter.disabled = true;
        saving = true;
        try {
            await callback(new FormData(formElement), formElement);
        } catch (error) {
            editorContent.querySelector(".feedback").textContent = errorMessage(error);
        } finally {
            saving = false;
            event.submitter.disabled = false;
        }
    });
    if (!dialog.open) dialog.showModal();
}
const saveButton = '<div class="form-actions"><button class="primary" type="submit">ذخیره تغییرات</button></div>';

async function mutate(action, payload, message = "ذخیره شد") {
    const result = await leagueAction("admin", action, {...payload,course:liveCourse()?.id});
    state = result.data;
    render();
    if (dialog.open) dialog.close();
    notify(message);
    return result;
}

function editMember(id) {
    const member = state.members.find(item => item.id === id);
    editor(member ? "ویرایش کارآموز" : "افزودن کارآموز", `<form>
        <div class="form-grid">
          <label class="field-wide">نام و نام خانوادگی<input name="name" required minlength="2" maxlength="100" value="${html(member?.name)}"></label>
          <label>تیم<select name="team_id" required>${teamsOptions(member?.team_id)}</select></label>
          <label class="inline-check"><input name="active" type="checkbox" ${member?.active === false ? "" : "checked"}> عضویت فعال</label>
        </div>${saveButton}</form>`,
        values => mutate("member_save",{id:member?.id,name:values.get("name").trim(),team_id:Number(values.get("team_id")),active:values.has("active")}));
}
function editTeam(id) {
    const team = state.teams.find(item => String(item.id) === String(id));
    editor(team ? "ویرایش تیم" : "افزودن تیم", `<form>
        <label>نام تیم<input name="name" required maxlength="60" value="${html(team?.name)}"></label>
        ${saveButton}</form>`,values => mutate("team_save",{id:team?.id,name:values.get("name").trim()}));
}
function editMarks(scope,id) {
    if(scope==="team"){showScreen("cooperation");return;}
    const item = scope === "member" ? state.members.find(row => row.id === id) : state.teams.find(row => String(row.id) === id);
    if (!item) return;
    editor("نمره‌ها · " + html(item.name),`<form><div class="form-grid">
      ${state.mark_types.filter(mark => mark.scope === scope && (scope!=="team" || mark.code==="cooperation")).map(mark => `<label>${html(mark.title)} <small>سقف ${mark.max_points}</small>
        <input type="number" step=".01" min="0" max="${mark.max_points}" name="${mark.code}" value="${item.marks[mark.code] ?? ""}" dir="ltr"></label>`).join("")}
      </div><p class="muted"><small>برای نمرهٔ صفر، عدد 0 وارد کن.${scope==="team"?" امتیاز طراحی سؤال، حافظه و پیشرفت علمی خودکار محاسبه می‌شن.":""}</small></p>${saveButton}</form>`,
      values => {
          const marks = Object.fromEntries([...values].filter(([,value]) => value !== "").map(([key,value]) => [key,Number(value)]));
          return mutate(scope + "_marks",{id:item.id,marks});
      });
}
function editQuestion(id) {
    const q = state.questions.find(item => item.id === id);
    if (q && state.responses.some(response => response.question_id === q.id)) {
        const choices = q.format === "choice" ? '<ul>' + q.options.map((option,index) =>
            `<li>${html(option)} ${index === q.correct_index ? '<span class="status-tag">کلید</span>' : ""}</li>`
        ).join("") + '</ul>' : "";
        editor(html(q.class_name), '<p class="readout prompt">' + html(q.prompt) + '</p>' + choices
            + '<p class="muted">برای این سؤال پاسخ ثبت شده و متن و تنظیماتش ثابت می‌مونه.</p>');
        return;
    }
    const choice = !q || q.format === "choice";
    editor(q ? "ویرایش مرحله" : "افزودن سؤال", `<form>
      <div class="form-grid">
        <label>روز<input type="number" name="day_no" min="1" max="35" value="${q?.day_no ?? 1}" required dir="ltr"></label>
        <label>ترتیب در روز<input type="number" name="station" min="1" max="12" value="${q?.station ?? 1}" required dir="ltr"></label>
        <label>نوع چالش<select name="kind"><option value="mistake">غلطشو پیدا کن</option><option value="golden" ${q?.kind === "golden" ? "selected" : ""}>سؤال طلایی</option></select></label>
        <label>قالب<select name="format" id="question-format"><option value="choice">تستی</option><option value="essay" ${!choice ? "selected" : ""}>تشریحی</option></select></label>
        <label class="field-wide">نام کلاس<input name="class_name" required maxlength="100" value="${html(q?.class_name)}"></label>
        <label class="field-wide">متن سؤال<textarea name="prompt" required minlength="3" maxlength="1600">${html(q?.prompt)}</textarea></label>
        <fieldset class="field-wide form-grid" id="choice-fields" ${choice ? "" : "hidden disabled"}>
          <legend>گزینه‌ها</legend>
          ${[0,1,2,3].map(index => `<label>گزینهٔ ${index+1}<input name="option${index}" maxlength="500" required value="${html(q?.options[index])}"></label>`).join("")}
          <label>پاسخ درست<select name="correct_index">${[0,1,2,3].map(index => `<option value="${index}" ${q?.correct_index === index ? "selected" : ""}>گزینهٔ ${index+1}</option>`).join("")}</select></label>
        </fieldset>
        <label>زمان باز شدن به وقت تهران<input type="datetime-local" name="opens_at" value="${dateTimeField(q?.opens_at)}" dir="ltr"><small>در صورت خالی بودن، پس از انتشار باز می‌شود.</small></label>
        <label class="inline-check"><input type="checkbox" name="is_published" ${q?.is_published ? "checked" : ""}> انتشار برای کارآموزان</label>
      </div>${saveButton}</form>`,
      values => {
          const opens = values.get("opens_at");
          const format = values.get("format");
          return mutate("question_save",{
              id:q?.id,day_no:Number(values.get("day_no")),station:Number(values.get("station")),
              kind:values.get("kind"),format,class_name:values.get("class_name").trim(),prompt:values.get("prompt").trim(),
              correct_index:format === "choice" ? Number(values.get("correct_index")) : null,
              options:format === "choice" ? [0,1,2,3].map(index => values.get("option"+index).trim()) : [],
              is_published:values.has("is_published"),opens_at:opens ? new Date(opens + "+03:30").toISOString() : null
          });
      });
    const kindInput=editorContent.querySelector('[name="kind"]'), fmt=editorContent.querySelector("#question-format");
    function enforceChoice(){
      fmt.options[1].disabled=kindInput.value==="golden";
      if(fmt.options[1].disabled){fmt.value="choice";const fields=editorContent.querySelector("#choice-fields");fields.hidden=fields.disabled=false}
    }
    kindInput.addEventListener("change",enforceChoice);enforceChoice();
    editorContent.querySelector("#question-format").addEventListener("change", event => {
        const fieldset = editorContent.querySelector("#choice-fields");
        fieldset.hidden = fieldset.disabled = event.target.value !== "choice";
    });
}
function gradeEssay(id, questionId) {
    const response = state.responses.find(row => row.member_id === id && row.question_id === questionId);
    const question = state.questions.find(row => row.id === questionId);
    if (!response || !question ) return;
    editor("تصحیح پاسخ · " + html(memberName(id)), `<form>
      <p class="prompt">${html(question.prompt)}</p><p class="readout">${html(response.response??("گزینه "+(response.option_index+1)))}</p>
      <label>نمره از 100<input name="score" type="number" required min="0" max="100" step=".01" value="${response.score ?? ""}" dir="ltr"></label>
      ${saveButton}</form>`,values => mutate("essay_grade",{member_id:id,question_id:questionId,score:Number(values.get("score"))}));
}

async function participantAccount(mode, id, fields) {
    const bearer = await currentAccessToken();
    const result = await supabaseRequest("/functions/v1/league-participant-accounts", {
        bearer, timeout: 60000, body: {mode, id, ...fields}
    });
    if (!result.ok) throw Error(result.error || "account_auth_failed");
    state = result.data;
    render();
    if (dialog.open) dialog.close();
    notify(mode === "create" ? "حساب ورود با رمز اولیه ساخته شد." : "رمز بازنشانی شد؛ تغییر رمز در ورود بعدی اجباریه.");
}

function editParticipantAccount(id, mode) {
    const member = state.members.find(item => item.id === id);
    if (!member || !member.active || (mode === "reset" && !member.linked)) return;
    if (mode === "create") {
        editor("ساخت حساب · " + html(member.name), `<form>
            <label>نام کاربری<input name="username" required minlength="3" maxlength="32" pattern="[a-zA-Z0-9]+([._\\-][a-zA-Z0-9]+)*" autocomplete="off" dir="ltr" value="${html(member.username)}" ${member.username ? "readonly" : ""}></label>
            <p class="muted">رمز اولیه ثابت آکادمی اعمال می‌شه. کارآموز در اولین ورود باید رمز خودش رو انتخاب کنه.</p>
            <div class="form-actions"><button class="primary" type="submit">ساخت حساب</button></div>
        </form>`, values => participantAccount("create",id,{username:String(values.get("username")).trim().toLowerCase()}));
    } else {
        editor("بازنشانی رمز · " + html(member.name), `<form>
            <p>نام کاربری <bdi>${html(member.username)}</bdi></p>
            <label>رمز موقت جدید (اختیاری)<input type="password" name="password" minlength="9" maxlength="72" autocomplete="new-password" dir="ltr"></label>
            <p class="muted">اگه خالی بذاری، رمز اولیه ثابت آکادمی اعمال می‌شه. رمز قبلی دیگه معتبر نیست و کارآموز باید رمز رو تغییر بده.</p>
            <div class="form-actions"><button class="primary" type="submit">بازنشانی رمز</button></div>
        </form>`, values => participantAccount("reset",id,{password:String(values.get("password")||"")}));
    }
}

function exportCSV() {
    const reportData = reportRows(report);
    const quote = value => {
        let field = String(value ?? "");
        if (/^[\s\u200b]*[=+@-]/.test(field) || /^[\t\r\n]/.test(field)) field = "'" + field;
        return '"' + field.replaceAll('"','""') + '"';
    };
    const csv = [reportData.headers,...reportData.rows].map(row => row.map(quote).join(",")).join("\r\n");
    const link = document.createElement("a");
    const file = URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));
    link.href = file;
    link.download = "academy-league-" + report + "-" + new Date().toISOString().slice(0,10) + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(file),1000);
}
function showScreen(view) {
    screen = view;
    render();
}
document.addEventListener("input",event => {
    if (event.target.id === "people-query") {
        search = event.target.value;
        app.querySelector("#people-list").innerHTML = peopleTable();
    }
});
document.addEventListener("change",event => {
    if (event.target.id === "people-team") {
        teamFilter = event.target.value;
        app.querySelector("#people-list").innerHTML = peopleTable();
    }
});
document.addEventListener("click",async event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const {action,id,view,question} = button.dataset;
    if(["new-course","week-all","week-none","start-course","past-course","save-access"].includes(action))return courseButton(button,action,id);
    switch (action) {
        case "navigate": showScreen(view); break;
        case "tone": switchAdminTone(); break;
        case "inbox": openTasks();break;
        case "task": {const t=dashboardTasks()[+id];dialog.close();if(t)goTo(t[2],t[3]);break;}
        case "part":setPanel(+id);break;
        case "calendar-pending":goTo("calendar",3);break;
        case "quick":feature=view;showScreen("tools");break;
        case "pending-report": report = "pending"; showScreen("reports"); break;
        case "report": report = view; render(); break;
        case "toggle-example": showExample = !showExample; render(); break;
        case "member": editMember(id); break;
        case "team": editTeam(id); break;
        case "member-marks": editMarks("member",id); break;
        case "team-marks": showScreen("cooperation"); break;
        case "cooperation-edit": editCooperation(id,Number(button.dataset.week)); break;
        case "create-account": editParticipantAccount(id,"create"); break;
        case "reset-account": editParticipantAccount(id,"reset"); break;
        case "question": editQuestion(id); break;
        case "pre-fill":preFill(id);break;
        case "pre-toggle":await mutate("pre_toggle",{id,enabled:!state.calendar.find(s=>s.id===id).pre_enabled});break;
        case "schedule-import": importSchedule(); break;
        case "bank-import": importBank(); break;
        case "timer-event": case "timer-manual": editTimer(id,action.slice(6));break;
        case "event-time": eventTime(id); break;
        case "event-grades": eventGrades(id); break;
        case "entry-grade": entryGrade(id); break;
        case "bank-detail":bankDetail(id);break;
        case "entry-approve": entryApprove(id); break;
        case "grade": gradeEssay(id,question); break;
        case "export": exportCSV(); break;
        case "close-dialog": if (!saving) dialog.close(); break;
        case "copy-invite": {
            const input = document.getElementById("invite-value");
            try { await navigator.clipboard.writeText(input.value); notify("لینک کپی شد."); }
            catch { input.focus(); input.select(); }
            break;
        }
        case "reload":
            button.disabled = true;
            await openPanel();
            break;
        case "logout":
            button.disabled = true;
            await leaveSession();
            showLogin();
            break;

    }
});
dialog.addEventListener("cancel",event => { if (saving) event.preventDefault(); });

(async () => {
    try {
        if (await restoreSession()) await openPanel();
        else showLogin();
    } catch (error) { showLogin(adminError(error)); }
})();



function gradeBook(){
 const types=state.mark_types.filter(x=>x.scope==="member");
 const people=state.members.map(m=>[html(m.name),html(state.teams.find(t=>t.id===m.team_id)?.name||"—"),...types.map(t=>m.marks?.[t.code]??"—"),actionButton("ثبت یا ویرایش","member-marks",m.id)]);
 const rows=state.entries.map(r=>{
 const e=state.events.find(x=>x.id===r.event_id);
 return [html(memberName(r.member_id)),html(e?.session_date||"—"),html(e?.topic||r.answer?.topic||"—"),challengeNames[r.kind],r.score??"منتظر تصحیح",actionButton("بررسی و ویرایش","entry-grade",r.id)]
 });
 for(const r of state.responses){
 const q=state.questions.find(x=>x.id===r.question_id);
 if(q)rows.push([html(memberName(r.member_id)),"روز "+q.day_no,html(q.class_name||q.prompt),kinds[q.kind]||"دستی",r.score??"منتظر تصحیح",r.response==null?"تستی · خودکار":'<button class="inline-button" data-action="grade" data-id="'+r.member_id+'" data-question="'+q.id+'">ویرایش</button>'])
 }
 return '<div class="board"><section class="panel"><h2>آزمون‌ها و فلوچارت‌ها</h2>'+table(["کارآموز","تیم",...types.map(t=>html(t.title)),"نمره‌ها"],people,"کارآموزی ثبت نشده.")+'</section><section class="panel"><h2>نمرهٔ پاسخ‌ها</h2><p class="muted">نمره از ۱۰۰ است. امتیاز تیم در حافظه با مشارکت محاسبه می‌شود.</p>'+table(["کارآموز","تاریخ","کلاس","چالش","نمره","مدیریت"],rows,"هنوز پاسخی ثبت نشده.")+'</section></div>'
}
function questionBank(){
 const proposals=state.entries.filter(r=>r.kind==="creator");
 const origin=new Map(proposals.filter(r=>r.approved_bank_id).map(r=>[r.approved_bank_id,r]));
 const rows=state.bank.map(b=>{
 const r=origin.get(b.id);
 return [r?"کارآموز":"آکادمی",r?html(memberName(r.member_id)):"آکادمی",html(b.topic),challengeNames[b.kind],html(r?.answer?.difficulty||"—"),html(b.prompt),actionButton("مشاهده","bank-detail",b.id)]
 });
 return '<div class="board"><section class="panel"><div class="panel-head"><h2>بانک سؤالات</h2><button class="primary" data-action="bank-import">افزودن سؤال آکادمی</button></div>'+table(["منبع","طراح","درس","نوع","سطح","سؤال","جزئیات"],rows,"بانک هنوز خالی است.")+'</section><section class="panel"><h2>سؤال‌های طراحی‌شده توسط کارآموزان</h2>'+table(["طراح","درس","سطح","سؤال","وضعیت","بررسی"],proposals.map(r=>[html(memberName(r.member_id)),html(r.answer.topic),html(r.answer.difficulty||"—"),html(r.answer.prompt),r.approved_bank_id?"تأیید شده":"در انتظار بررسی",r.approved_bank_id?actionButton("مشاهده","bank-detail",r.approved_bank_id):actionButton("بررسی و تأیید","entry-approve",r.id)]),"هنوز پیشنهادی ثبت نشده.")+'</section></div>'
}
function bankDetail(id){
 const b=state.bank.find(x=>x.id===id);
 if(b)editor("جزئیات سؤال",'<p>'+html(b.prompt)+'</p><ol>'+b.options.map((v,i)=>'<li>'+html(v)+(i===b.correct_index?" ✓":"")+'</li>').join("")+'</ol>')
}
function screenFilters(){
 const root=app.querySelector("#screen");
 if(!root)return;
 const targets=[...root.querySelectorAll('tbody tr,.team-standing,.tile,.lab-tabs button,.lab-bar,#course-access~section>div,.fast button,.win,.grade-list>div,.challenge-card')];
 const panels=[...root.querySelectorAll("section.panel")];
 if(screen==="courses")targets.length=0;
 const pool=targets.length?targets:panels;
 const wrap=document.createElement("div");wrap.className="toolbar";wrap.style.marginBottom="14px";
 wrap.innerHTML='<input type="search" placeholder="فیلتر این بخش…" aria-label="فیلتر این بخش" style="flex:1;min-width:140px"><select aria-label="ستون فیلتر" style="width:auto;max-width:45%"><option value="">همه ستون‌ها</option></select><button class="inline-button" type="button">پاک کردن</button>';
 const [input,select,clear]=wrap.children;
 const headers=new Set([...root.querySelectorAll("th")].map(x=>x.textContent.trim()).filter(Boolean));
 for(const name of headers)select.add(new Option(name,name));
 select.hidden=!headers.size;
 const category=document.createElement("select");
 category.style.cssText="width:auto;max-width:50%";
 category.setAttribute("aria-label","فیلتر سریع");
 const categories=screen==="bank"?["آسان","متوسط","سخت","آکادمی","در انتظار بررسی","تأیید شده"]:screen==="grades"?["منتظر تصحیح",...Object.values(challengeNames)]:screen==="calendar"?Object.values(challengeNames):[];
 category.add(new Option("همه موارد",""));for(const v of categories)category.add(new Option(v,v));
 if(categories.length)wrap.insertBefore(category,clear);
 const norm=v=>latinDigits(v).replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[\s‌]/g,"").toLowerCase();
 const apply=()=>{
 for(const row of (targets.length?root.querySelectorAll("tbody tr,.team-standing,.tile,.lab-tabs button,.lab-bar,#course-access~section>div,.fast button,.win,.grade-list>div,.challenge-card"):pool)){
 const col=select.value&&row.cells?[...row.closest("table").querySelectorAll("th")].findIndex(x=>x.textContent.trim()===select.value):-1;
 const txt=select.value?row.cells?.[col]?.textContent||"":row.textContent;
 row.style.display=norm(row.textContent).includes(norm(category.value))&&norm(txt).includes(norm(input.value))?"":"none";
 }
 };
 input.oninput=select.onchange=category.onchange=apply;clear.onclick=()=>{input.value=select.value=category.value="";apply()};
 root.prepend(wrap)
}

