"use strict";

const app = document.getElementById("app");
const dialog = document.getElementById("editor");
const editorContent = document.getElementById("editor-content");
const toast = document.getElementById("toast");
const nav = [
    { id: "overview", label: "داشبورد", symbol: "⌂", title: "نمای کلی لیگ" },
    { id: "people", label: "افراد", symbol: "◎", title: "افراد و تیم‌ها" },
    { id: "rounds", label: "مرحله‌ها", symbol: "◇", title: "سؤال‌ها و مرحله‌ها" },
    { id: "reports", label: "گزارش‌ها", symbol: "▥", title: "گزارش‌های لیگ" }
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
        <p class="eyebrow" lang="en">MOFID ACADEMY LEAGUE</p>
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
        <p class="eyebrow" lang="en">SECURE YOUR ACCOUNT</p>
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
    return teams.map(team => `<div class="team-standing">
        <div class="team-title"><b>${html(team.name)}</b><strong dir="ltr">${number(team.total)}</strong></div>
        ${progress(team.total,1000)}<small class="muted">میانگین اعضا ${number(team.member_average)} · گروهی ${number(team.team_points)} · ${number(team.members)} عضو فعال</small>
    </div>`).join("");
}

function podium(teams) {
    const ranked = teams.filter(team => team.members > 0 && team.total > 0);
    const topScores = [...new Set(ranked.map(team => team.total))].slice(0,3);
    return '<div class="podium">' + [2,1,3].map(rank => {
        const matched = ranked.filter(team => team.total === topScores[rank - 1]);
        const label = matched.length ? matched.map(team => team.name).join("، ") : "—";
        return `<div class="place ${rank === 1 ? "champion" : ""}">${prize(rank)}
            <div class="place-plinth" dir="rtl">${html(label)}<strong dir="ltr">${matched.length ? number(matched[0].total) : "—"}</strong></div>
        </div>`;
    }).join("") + '</div>';
}

function overview() {
    const example = [
        { name: "عیار", total: 878, members: 4, member_average: 529, team_points: 349 },
        { name: "حامی", total: 814, members: 4, member_average: 494, team_points: 320 },
        { name: "الماس", total: 792, members: 4, member_average: 482, team_points: 310 },
        { name: "پیشتاز", total: 744, members: 3, member_average: 454, team_points: 290 },
        { name: "توسعه", total: 687, members: 3, member_average: 402, team_points: 285 }
    ];
    const teams = showExample ? example : state.teams;
    const pending = state.responses.filter(response => response.score === null).length;
    return `<div class="board">
      <div class="stats">
        ${tile("تیم‌ها",teams.length)}
        ${tile("کارآموزان فعال",showExample ? 18 : state.members.filter(member => member.active).length)}
        ${tile("بالاترین امتیاز تیم",teams[0]?.total || 0)}
        ${tile("پاسخ در انتظار تصحیح",showExample ? 3 : pending)}
      </div>
      <div class="double">
        <section class="panel">
          <div class="panel-head"><h2>سکوی قهرمانی</h2><button class="inline-button" data-action="toggle-example">${showExample ? "داده‌های لیگ" : "پیش‌نمایش سکو"}</button></div>
          ${showExample ? '<small class="status-tag neutral">امتیازهای نمونه</small>' : ""}
          ${podium(teams)}
          <small class="muted">امتیاز هر تیم از 1000</small>
        </section>
        <section class="panel"><div class="panel-head"><h2>رده‌بندی تیم‌ها</h2></div>${standings(teams)}</section>
      </div>
      <section class="panel"><div class="panel-head"><h2>پیگیری‌های دوره</h2></div>
        <div class="toolbar">
          <button class="secondary" data-action="navigate" data-view="people">مدیریت افراد</button>
          <button class="secondary" data-action="navigate" data-view="rounds">آماده‌سازی مرحله‌ها</button>
          <button class="secondary" data-action="pending-report">تصحیح پاسخ‌ها${pending ? " · " + number(pending) : ""}</button>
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
        `<bdi>${number(member.total)} / 600</bdi>`,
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
            html(team.name),number(team.members),`<bdi>${number(team.total)} / 1000</bdi>`,
            actionButton("ویرایش","team",team.id)+actionButton("امتیازهای گروهی","team-marks",team.id)
        ]),"تیمی ثبت نشده.")}
      </section>
    </div>`;
}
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
              number(answers.length),actionButton(answers.length ? "مشاهده" : "ویرایش","question",question.id)
          ];
      }),"سؤالی ثبت نشده. از «افزودن سؤال» می‌تونی اولین مرحله رو آماده کنی.")}
    </section>`;
}

function reportRows(kind) {
    if (kind === "members") {
        return {
            headers: ["کارآموز","تیم","وضعیت",...state.mark_types.filter(mark => mark.scope === "member").map(mark => mark.title), "غلطشو پیدا کن / 60","سؤال طلایی / 40","جمع / 600","ثبت پاسخ","در انتظار تصحیح"],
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
      <div class="tabs">${options.map(([id,label]) => `<button class="inline-button" data-action="report" data-view="${id}" aria-current="${id === report}">${label}</button>`).join("")}</div>
      ${table(answerReport ? [...data.headers,"مدیریت"] : data.headers,rows,"داده‌ای برای این گزارش ثبت نشده.")}
    </section>`;
}

function render() {
    if (!state) return;
    const title = nav.find(item => item.id === screen).title;
    const content = { overview, people, rounds: questions, reports }[screen]();
    app.className = "workspace";
    app.innerHTML = `<div class="shell">
      <div class="body-column">
        <header class="workspace-header">
          <div><p class="eyebrow" lang="en">MOFID LEAGUE / ADMIN</p><h1>${title}</h1></div>
          <div class="header-actions">
            <button type="button" class="quiet" data-action="reload">به‌روزرسانی</button>
            <a class="quiet" href="${LEAGUE_ROOT}play/">پنل کارآموز</a>
            <button type="button" class="quiet" data-action="logout">خروج</button>
          </div>
        </header>
        <div id="screen">${content}</div>
      </div>
      <nav class="rail" aria-label="منوی مدیریت">
        <span class="rail-mark" aria-hidden="true">M</span>
        ${nav.map(item => `<button type="button" class="rail-button" data-action="navigate" data-view="${item.id}" ${screen === item.id ? 'aria-current="page"' : ""}><span class="glyph" aria-hidden="true">${item.symbol}</span>${item.label}</button>`).join("")}
        <a class="rail-footer" href="${LEAGUE_ROOT}">سایت لیگ</a>
      </nav>
    </div>`;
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
    const result = await leagueAction("admin", action, payload);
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
    const item = scope === "member" ? state.members.find(row => row.id === id) : state.teams.find(row => String(row.id) === id);
    if (!item) return;
    editor("نمره‌ها · " + html(item.name),`<form><div class="form-grid">
      ${state.mark_types.filter(mark => mark.scope === scope).map(mark => `<label>${html(mark.title)} <small>سقف ${mark.max_points}</small>
        <input type="number" step=".01" min="0" max="${mark.max_points}" name="${mark.code}" value="${item.marks[mark.code] ?? ""}" dir="ltr"></label>`).join("")}
      </div><p class="muted"><small>برای نمرهٔ صفر، عدد 0 وارد کن.</small></p>${saveButton}</form>`,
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
        editor(html(q.class_name), '<p class="readout">' + html(q.prompt) + '</p>' + choices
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
    editorContent.querySelector("#question-format").addEventListener("change", event => {
        const fieldset = editorContent.querySelector("#choice-fields");
        fieldset.hidden = fieldset.disabled = event.target.value !== "choice";
    });
}
function gradeEssay(id, questionId) {
    const response = state.responses.find(row => row.member_id === id && row.question_id === questionId);
    const question = state.questions.find(row => row.id === questionId);
    if (!response || !question || response.response === null) return;
    editor("تصحیح پاسخ · " + html(memberName(id)), `<form>
      <p>${html(question.prompt)}</p><p class="readout">${html(response.response)}</p>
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
    switch (action) {
        case "navigate": showScreen(view); break;
        case "pending-report": report = "pending"; showScreen("reports"); break;
        case "report": report = view; render(); break;
        case "toggle-example": showExample = !showExample; render(); break;
        case "member": editMember(id); break;
        case "team": editTeam(id); break;
        case "member-marks": editMarks("member",id); break;
        case "team-marks": editMarks("team",id); break;
        case "create-account": editParticipantAccount(id,"create"); break;
        case "reset-account": editParticipantAccount(id,"reset"); break;
        case "question": editQuestion(id); break;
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
