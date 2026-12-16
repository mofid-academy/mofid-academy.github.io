"use strict";

const app = document.getElementById("app");
const toast = document.getElementById("toast");
let invite = captureAccessLink("join");
let data;
let view = "home";
let day;
let selectedStation;
const playerTabs = [["home","Home"],["questions","Questions"],["league","League"],["score","My Score"]];

function playerLogin(message = "") {
    data = undefined;
    app.className = "entry";
    app.innerHTML = formLogin(false, invite);
    const feedback = app.querySelector("#login-error");
    feedback.textContent = message;
    bindLogin(app, openPlayer);
}

async function openPlayer() {
    try {
        const response = await leagueAction("player","snapshot");
        data = response.data;
        if (invite) {
            invite = null;
            consumeAccessLink("join");
        }
        renderPlayer();
    } catch (error) {
        if (error.message === "session_expired") {
            forgetSession();
            playerLogin(errorMessage(error));
            return;
        }
        const joinable = error.message === "not_a_member" && Boolean(invite);
        app.className = "entry";
        app.innerHTML = `<section class="confirm-card"><p class="eyebrow" lang="en">MOFID ACADEMY LEAGUE</p>
          <h1>${joinable ? "فعال‌سازی عضویت" : "دسترسی کارآموز"}</h1>
          <p class="muted">${joinable ? "عضویت لیگ به همین حساب ورود وصل می‌شه." : html(errorMessage(error))}</p>
          ${authSession?.email ? `<p dir="ltr">${html(authSession.email)}</p>` : ""}
          <div class="form-actions">${joinable ? '<button class="primary" data-action="join">فعال‌کردن عضویت</button>' : ""}
          <button class="secondary" data-action="logout">خروج از حساب</button></div>
          <p id="player-feedback" class="feedback" aria-live="polite"></p>
        </section>`;
    }
}

function home() {
    const profile = data.profile;
    return `<div class="panel">
       <p class="eyebrow" lang="en">HOME / PROFILE</p><h1>${html(profile.name)}</h1>
       <p class="muted">تیم ${html(data.teams.find(team => team.id === profile.team_id)?.name)}</p>
       <div class="stats">
         <div class="tile"><small>امتیاز فردی</small><strong>${number(profile.total)}</strong></div>
         <div class="tile"><small>پاسخ ثبت‌شده</small><strong>${number(profile.submitted)}</strong></div>
         <div class="tile"><small>منتظر تصحیح</small><strong>${number(profile.pending)}</strong></div>
       </div>
       <button class="primary" data-action="tab" data-view="questions">ورود به مسیر سؤال‌ها</button>
    </div>`;
}

function questions() {
    const allDays = [...new Set(data.questions.map(question => question.day_no))];
    if (!allDays.length) return '<div class="panel"><h2>مرحله‌های لیگ</h2><p class="empty">مدیر هنوز مرحله‌ای برای این دوره منتشر نکرده.</p></div>';
    if (!allDays.includes(day)) day = data.questions.find(question => question.available && !question.submission)?.day_no || allDays[0];
    const stations = data.questions.filter(question => question.day_no === day);
    if (!stations.some(question => question.id === selectedStation)) {
        selectedStation = (stations.find(question => question.available && !question.submission) || stations[0]).id;
    }
    const question = stations.find(item => item.id === selectedStation);
    const when = question.opens_at && new Date(question.opens_at) > new Date();
    const reason = when ? "زمان باز شدن " + formatDate(question.opens_at) : "مرحله‌های قبلی همان روز رو تکمیل کن.";
    let content = `<h2>${question.kind === "golden" ? "سؤال طلایی" : "غلطشو پیدا کن"} · ${html(question.class_name)}</h2>`;
    if (question.submission) {
        const attempt = question.submission;
        const answer = attempt.response ?? question.options?.[attempt.option_index];
        const expected = question.options?.[attempt.correct_index];
        content += `<p>${html(question.prompt)}</p><p class="readout">${html(answer)}</p>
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
        content += `<form id="answer-form"><p>${html(question.prompt)}</p>${fields}
            <button type="submit" class="primary">ثبت پاسخ</button><p class="feedback" id="answer-error" aria-live="polite"></p></form>`;
    }
    return `<div class="panel"><p class="eyebrow" lang="en">DAILY ROUTE</p><h1>مسیر روز ${day}</h1>
      <div class="day-tabs" aria-label="روزها">${allDays.map(value => `<button class="quiet" data-action="day" data-day="${value}" aria-current="${value === day}">روز ${value}</button>`).join("")}</div>
      <div class="station-list" aria-label="مرحله‌ها">${stations.map(item =>
          `<button class="quiet" data-action="station" data-station="${item.id}" aria-current="${item.id === question.id}">${item.submission ? "✓ " : ""}مرحلهٔ ${item.station}</button>`
      ).join("")}</div>${content}</div>`;
}

function league() {
    return `<div class="panel"><p class="eyebrow" lang="en">LEAGUE</p><h1>رده‌بندی تیم‌ها</h1>
       ${data.teams.map(team => `<div class="team-standing"><div class="team-title"><b>${html(team.name)}</b><strong>${number(team.total)} / 1000</strong></div>
        <div class="progress"><span style="width:${team.total / 10}%"></span></div><small>${number(team.members)} عضو فعال</small></div>`).join("")}</div>`;
}

function score() {
    const profile = data.profile;
    return `<div class="panel"><p class="eyebrow" lang="en">MY SCORE</p><h1>امتیاز من</h1>
      <div class="stats">
        <div class="tile"><small>آزمون‌ها از 500</small><strong>${number(profile.exam_points)}</strong></div>
        <div class="tile"><small>غلطشو پیدا کن از 60</small><strong>${number(profile.mistake_points)}</strong></div>
        <div class="tile"><small>سؤال طلایی از 40</small><strong>${number(profile.golden_points)}</strong></div>
      </div>
      <p>جمع فردی <bdi>${number(profile.total)} / 600</bdi></p>
      ${profile.total ? `<p>رتبهٔ فردی ${number(data.rank)}</p>` : ""}
      <small class="muted">نمره‌های تشریحی بعد از تصحیح مدیر محاسبه می‌شن.</small></div>`;
}

function renderPlayer() {
    const content = {home,questions,league,score}[view]();
    const placement = data.questions.find(question => question.id === selectedStation)?.station || 1;
    const heading = 184 + 22 * Math.min(1, (placement - 1) / 11);
    app.className = "flight-screen";
    app.innerHTML = `<div class="flight-scene" aria-hidden="true"><div class="runway-markings"></div>
      <img class="flight-jet" style="--heading:${heading}deg" src="../assets/runway-3b3989cb.webp" alt=""></div>
      <header class="workspace-header"><p class="eyebrow" lang="en">MOFID ACADEMY LEAGUE</p>
       <div class="header-actions"><button class="quiet" data-action="reload">به‌روزرسانی</button><button class="quiet" data-action="logout">خروج</button></div>
      </header><div class="flight-content">${content}</div>
      <nav class="flight-tabs" aria-label="منوی لیگ">${playerTabs.map(([key,label]) =>
        `<button data-action="tab" data-view="${key}" ${key === view ? 'aria-current="page"' : ""}>${label}</button>`).join("")}</nav>`;
    const form = app.querySelector("#answer-form");
    if (form) form.addEventListener("submit",async event => {
        event.preventDefault();
        event.submitter.disabled = true;
        const formData = new FormData(form);
        try {
            const result = await leagueAction("player","submit",{id:selectedStation,answer:formData.get("answer")});
            data = result.data;
            renderPlayer();
            toast.textContent = "پاسخ ثبت شد.";
            toast.hidden = false;
            setTimeout(() => { toast.hidden = true; },3500);
        } catch (error) {
            form.querySelector("#answer-error").textContent = errorMessage(error);
            event.submitter.disabled = false;
        }
    });
}
app.addEventListener("click",async event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    switch (button.dataset.action) {
        case "tab": view = button.dataset.view; renderPlayer(); break;
        case "day": day = Number(button.dataset.day); selectedStation = undefined; renderPlayer(); break;
        case "station": selectedStation = button.dataset.station; renderPlayer(); break;
        case "reload": button.disabled = true; await openPlayer(); break;
        case "logout": button.disabled = true; await leaveSession(); playerLogin(); break;
        case "join":
            button.disabled = true;
            try {
                const result = await leagueAction("player","join",{code:invite});
                data = result.data;
                invite = null;
                consumeAccessLink("join");
                renderPlayer();
            } catch (error) {
                app.querySelector("#player-feedback").textContent = errorMessage(error);
                button.disabled = false;
            }
            break;
    }
});
(async () => {
    try {
        if (await restoreSession()) await openPlayer();
        else playerLogin();
    } catch (error) { playerLogin(errorMessage(error)); }
})();
