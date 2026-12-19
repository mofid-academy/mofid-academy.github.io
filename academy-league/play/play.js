"use strict";

const app = document.getElementById("app");
const toast = document.getElementById("toast");
const PARTICIPANT_DOMAIN = "@league-participant.example.com";
let data;
let view = "home";
let day;
let selectedStation;
const playerTabs = [["home","Home"],["questions","Questions"],["league","League"],["score","My Score"]];

function playerLogin(message = "") {
    data = undefined;
    app.className = "entry";
    app.innerHTML = `<section class="auth-card">
        <p class="eyebrow" lang="en">MOFID ACADEMY LEAGUE</p>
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
    data=undefined;
    app.className="entry";
    app.innerHTML=`<section class="auth-card">
      <p class="eyebrow" lang="en">SECURE YOUR ACCOUNT</p>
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
            if (["player_relogin_required","player_password_change_required","session_expired","account_busy","not_a_member"].includes(error.message)) { await openPlayer(); return; }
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

    }
});
(async () => {
    try {
        if (await restoreSession()) await openPlayer();
        else playerLogin();
    } catch (error) { playerLogin(errorMessage(error)); }
})();
