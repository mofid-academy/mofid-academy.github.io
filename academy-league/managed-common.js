"use strict";

const LEAGUE_ROOT = "/academy-league/";
const SUPABASE_ORIGIN = "https://siwmzffadbbhcyyppwzn.supabase.co";
const SUPABASE_KEY = "sb_publishable_KlWyeLpvjoed8fDRtaEvYA_Ue16eVk9";
const SESSION_STORAGE_KEY = location.pathname.includes("/play") ? "league.player.auth.v1" : "league.auth.v1";
const ACCESS_LINK_KEY = "league.activation.v1";

let authSession;
let refreshRequest;

const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format;
const dateTime = new Intl.DateTimeFormat("fa-IR-u-nu-latn", {
    timeZone: "Asia/Tehran", dateStyle: "medium", timeStyle: "short"
});
const fullTehranTime = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
});

const messages = {
    session_expired: "برای ادامه دوباره وارد شو.",
    not_admin: "این حساب به پنل مدیریت دسترسی نداره.",
    not_a_member: "این حساب به کارآموز فعال وصل نشده.",
    invalid_activation: "این لینک فعال‌سازی معتبر نیست یا قبلاً استفاده شده.",
    invalid_invite: "این لینک دعوت معتبر نیست یا قبلاً استفاده شده.",
    already_linked: "این حساب قبلاً به یک کارآموز وصل شده.",
    link_unavailable: "برای این کارآموز امکان صدور لینک جدید وجود نداره.",
    unknown_member: "این کارآموز پیدا نشد.",
    unknown_team: "این تیم پیدا نشد.",
    weak_password: "رمز واردشده شرایط لازم رو نداره.",
    invalid_metrics: "مقدار امتیازها رو بررسی کن.",
    cooperation_not_open: "زمان ارزیابی این هفته هنوز نرسیده یا برنامه کلاس‌ها ثبت نشده.",
    cooperation_weekly_only: "امتیاز همکاری فقط از بخش ارزیابی هفتگی ثبت می‌شه.",
    invalid_marks: "نمره باید بین 0 و سقف همون بخش باشه.",
    invalid_grade: "نمرهٔ تشریحی باید بین 0 و 100 باشه.",
    invalid_options: "برای سؤال تستی چهار گزینه و پاسخ درست وارد کن.",
    golden_last: "سؤال طلایی باید آخرین مرحلهٔ آن روز باشه.",
    question_has_responses: "برای این سؤال پاسخ ثبت شده و متن و تنظیماتش قابل تغییر نیست.",
    question_locked: "زمان این مرحله هنوز نرسیده.",
    previous_station: "اول مرحله‌های قبلی همان روز رو تکمیل کن.",
    invalid_response: "پاسخ رو در حداکثر 1600 نویسه وارد کن.",
    invalid_option: "یکی از گزینه‌ها رو انتخاب کن.",
    creator_limit: "سقف ثبت 10 سؤال برای امروز تکمیل شده.",
    creator_duplicate: "این سؤال رو قبلاً امروز ثبت کردی.",
    invalid_schedule: "ردیف‌های برنامه رو بررسی کن؛ تاریخ، شروع، پایان، نام و نوع ضروریه.",
    invalid_bank: "ساختار سؤال یا شماره گزینه صحیح رو بررسی کن.",
    challenge_closed: "مهلت این چالش تموم شده یا هنوز شروع نشده.",
    challenge_not_ready: "سؤال این چالش هنوز آماده نیست.",
    invalid_credentials: "نام کاربری یا رمز اشتباهه.",
    invalid_username: "نام کاربری باید 3 تا 32 حرف یا عدد انگلیسی، با نقطه، خط تیره یا زیرخط بین آن‌ها باشه.",
    username_taken: "این نام کاربری قبلاً استفاده شده.",
    username_reserved: "برای این کارآموز نام کاربری قبلاً رزرو شده؛ همون نام رو وارد کن.",
    account_busy: "ساخت یا بازنشانی حساب در حال انجامه. اگر کامل نشد، دو دقیقه بعد دوباره امتحان کن.",
    account_exists: "این کارآموز قبلاً حساب ورود داره.",
    account_missing: "حساب ورود این کارآموز هنوز ساخته نشده یا در دسترس نیست.",
    account_auth_failed: "ساخت یا بازنشانی رمز کامل نشد. دو دقیقه بعد دوباره تلاش کن.",
    account_operation_expired: "عملیات کامل نشد. دوباره تلاش کن.",
    player_password_change_required: "برای ورود باید رمز موقتت رو تغییر بدی.",
    player_relogin_required: "لطفاً دوباره با رمز جدید وارد شو.",
    email_not_confirmed: "اول ایمیل حساب Supabase رو تأیید کن.",
    "23505": "نام تیم یا شمارهٔ مرحله تکراریه.",
    "23514": "یکی از مقدارها با بازهٔ مجاز سازگار نیست.",
    "23503": "فرد یا تیم انتخاب‌شده دیگه در فهرست نیست.",
    invalid_email_proof: "کد ایمیل یا آدرس دکمهٔ ورود ایمیل Supabase رو وارد کن.",
    otp_expired: "اعتبار کد یا لینک تمام شده. دوباره ایمیل ورود درخواست کن.",
    over_email_send_rate_limit: "محدودیت ارسال ایمیل فعال شده. کمی بعد دوباره امتحان کن.",
    email_address_not_authorized: "Supabase برای این نشانی اجازهٔ ارسال ایمیل نمی‌ده. حساب ایمیلی مجاز پروژه رو وارد کن."
};

function errorMessage(error) {
    return messages[error.message] || "درخواست انجام نشد. اتصال رو بررسی کن و دوباره امتحان کن.";
}

function html(value) {
    const chars = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(value ?? "").replace(/[&<>"']/g, character => chars[character]);
}

function formatDate(value) {
    return value ? dateTime.format(new Date(value)) : "—";
}

function dateTimeField(value) {
    if (!value) return "";
    const parts = Object.fromEntries(fullTehranTime.formatToParts(new Date(value)).map(part => [part.type, part.value]));
    return parts.year + "-" + parts.month + "-" + parts.day + "T" + parts.hour + ":" + parts.minute;
}

async function supabaseRequest(path, { method = "POST", body, bearer, timeout = 16000 } = {}) {
    const finishLoading = typeof runwayBegin === "function" ? runwayBegin() : () => {};
    try {
    const headers = { apikey: SUPABASE_KEY };
    if (bearer) headers.Authorization = "Bearer " + bearer;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const response = await fetch(SUPABASE_ORIGIN + path, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeout)
    });
    if (response.status === 204) return {};
    const data = await response.json();
    if (!response.ok) {
        const errorCode = data.error_code || data.code || data.error;
        if (response.status === 401 && bearer) throw Error("session_expired");
        throw Error(messages[errorCode] ? errorCode : data.message || errorCode || "request_failed");
    }
    return data;
    } finally { finishLoading(); }
}

function rememberSession(data) {
    if (!data.access_token || !data.refresh_token) throw Error("request_failed");
    authSession = {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        email: data.user?.email || authSession?.email,
        expires_at: Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600)
    };
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(authSession));
}

function forgetSession() {
    authSession = undefined;
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
}

function captureAccessLink(kind) {
    const key = ACCESS_LINK_KEY + "." + kind;
    const hash = new URLSearchParams(location.hash.slice(1));
    const value = hash.get(kind);
    if (/^[0-9a-f]{64}$/.test(value || "")) {
        sessionStorage.setItem(key, value);
        history.replaceState(null, "", location.pathname + location.search);
    }
    return sessionStorage.getItem(key) || null;
}

function consumeAccessLink(kind) {
    sessionStorage.removeItem(ACCESS_LINK_KEY + "." + kind);
}

async function restoreSession() {
    try { authSession = JSON.parse(sessionStorage.getItem(SESSION_STORAGE_KEY) || "null"); }
    catch { forgetSession(); }
    return Boolean(authSession);
}

async function enterWithEmail(email, password) {
    const data = await supabaseRequest("/auth/v1/token?grant_type=password", {
        body: { email, password }
    });
    rememberSession(data);
}

async function currentAccessToken() {
    if (!authSession) throw Error("session_expired");
    if (authSession.expires_at > Date.now() / 1000 + 60) return authSession.access_token;
    if (!refreshRequest) {
        refreshRequest = supabaseRequest("/auth/v1/token?grant_type=refresh_token", {
            body: { refresh_token: authSession.refresh_token }
        }).then(rememberSession).catch(() => {
            forgetSession();
            throw Error("session_expired");
        }).finally(() => { refreshRequest = undefined; });
    }
    await refreshRequest;
    return authSession.access_token;
}

async function leaveSession() {
    const session = authSession;
    forgetSession();
    if (!session) return;
    try {
        await supabaseRequest("/auth/v1/logout?scope=local", { bearer: session.access_token });
    } catch { /* The browser copy has already been cleared. */ }
}

async function leagueAction(role, action, payload = {}) {
    const bearer = await currentAccessToken();
    const result = await supabaseRequest("/rest/v1/rpc/academy_league_" + role, {
        bearer, body: { p_action: action, p_payload: payload }
    });
    if (!result.ok) throw Error(result.error || "request_failed");
    return result;
}

function formLogin(isAdmin, activation) {
    const label = isAdmin ? "ورود به پنل مدیریت" : "ورود به لیگ";
    const body = isAdmin
        ? (activation ? "با ایمیل حساب Supabase وارد شو تا لینک فعال‌سازی به همین حساب وصل بشه." : "با حسابی وارد شو که دسترسی مدیریت لیگ بهش اختصاص داده شده.")
        : (activation ? "با ایمیل خودت وارد شو تا عضویت لیگ فعال بشه." : "با همون حسابی وارد شو که دعوت لیگ رو باهاش فعال کردی.");
    return `<section class="auth-card">
        <p class="eyebrow" lang="en">MOFID ACADEMY LEAGUE</p>
        <h1>${label}</h1>
        <p class="muted">${body}</p>
        <form id="request-email" class="login-form">
            <label>ایمیل<input type="email" name="email" autocomplete="email" required dir="ltr"></label>
            <button type="submit" class="primary wide">ارسال لینک ورود به ایمیل</button>
        </form>
        <form id="verify-email" class="login-form" hidden>
            <label>کد یا آدرس لینک ایمیل<input name="proof" autocomplete="one-time-code" required dir="ltr"></label>
            <small class="muted">اگه ایمیل دکمهٔ ورود داره، آدرس دکمه رو کپی کن و اینجا بذار.</small>
            <button type="submit" class="primary wide">تأیید ورود</button>
        </form>
        <details><summary>ورود با حساب ایمیلی و رمز موجود</summary>
            <form id="email-login" class="login-form">
                <label>ایمیل<input type="email" name="email" autocomplete="username" required dir="ltr"></label>
                <label>رمز عبور<input type="password" name="password" autocomplete="current-password" required dir="ltr"></label>
                <button class="secondary wide" type="submit">ورود</button>
            </form>
        </details>
        <p id="login-error" class="feedback" aria-live="polite"></p>
        <a class="back-link" href="${LEAGUE_ROOT}">← بازگشت به سایت لیگ</a>
    </section>`;
}

function bindLogin(app, afterLogin) {
    const request = app.querySelector("#request-email");
    const verify = app.querySelector("#verify-email");
    const passwordForm = app.querySelector("#email-login");
    const feedback = app.querySelector("#login-error");
    let email;
    function bind(form, handler) {
        form.addEventListener("submit", async event => {
            event.preventDefault();
            const button = event.submitter;
            button.disabled = true;
            feedback.textContent = "";
            try { await handler(new FormData(form)); }
            catch (error) { feedback.textContent = errorMessage(error); }
            finally { button.disabled = false; }
        });
    }
    bind(request, async values => {
        email = values.get("email").trim();
        await supabaseRequest("/auth/v1/otp", { body: { email, create_user: true } });
        verify.hidden = false;
        verify.elements.proof.focus();
        feedback.textContent = "ایمیل ورود درخواست شد. کد یا آدرس دکمهٔ داخل ایمیل رو در کادر وارد کن.";
    });
    bind(verify, async values => {
        const proof = values.get("proof").trim();
        let body;
        if (/^[0-9]{6,8}$/.test(proof)) body = { email, token: proof, type: "email" };
        else {
            const url = URL.canParse(proof) ? new URL(proof) : null;
            const type = url?.searchParams.get("type");
            const hash = url?.searchParams.get("token");
            if (url?.origin !== SUPABASE_ORIGIN || url?.pathname !== "/auth/v1/verify"
                || !["magiclink","signup","email"].includes(type) || !hash) throw Error("invalid_email_proof");
            body = { token_hash: hash, type };
        }
        rememberSession(await supabaseRequest("/auth/v1/verify", { body }));
        await afterLogin();
    });
    bind(passwordForm, async values => {
        await enterWithEmail(values.get("email").trim(), values.get("password"));
        await afterLogin();
    });
}

function prize(rank,medal=false){
let id='ice'+rank+(medal?'m':'c'),t=['#ffcf64','#c5dcf4','#ff9c65','#61efcf'][Math.min(rank-1,3)]
let path=medal?'M60 39a42 42 0 1 1-.01 0Z':'M24 15Q24 9 31 9H89Q96 9 96 15Q95 62 66 74Q64 92 83 96L85 106H35L37 96Q56 92 54 74Q25 61 24 15Z'
return `<svg role="img" aria-label="Rank ${rank}" viewBox="0 0 120 135"><defs>
<linearGradient id="${id}" x2=".95" y2=".35"><stop stop-color="#fff"/><stop offset=".08" stop-color="${t}"/><stop offset=".18" stop-color="#fff" stop-opacity=".85"/><stop offset=".31" stop-color="${t}" stop-opacity=".45"/><stop offset=".61" stop-color="#19222a" stop-opacity=".56"/><stop offset=".82" stop-color="${t}" stop-opacity=".56"/><stop offset=".96" stop-color="#fff"/><stop offset="1" stop-color="${t}"/></linearGradient>
<linearGradient id="${id}r" x2=".45" y2="1"><stop stop-color="#fff"/><stop offset=".3" stop-color="${t}"/><stop offset=".52" stop-color="#36434a"/><stop offset=".84" stop-color="${t}"/><stop offset="1" stop-color="white"/></linearGradient>
<path id="${id}p" d="${path}"/><clipPath id="${id}clip"><use href="#${id}p"/></clipPath></defs>
<g stroke="url(#${id}r)" fill="url(#${id})">
${medal?'<path d="M12 5H43L84 64H52Z M108 5H77L36 64H68Z" fill="#08766c" stroke-width="3"/>':'<path d="M27 21H8Q9 59 42 58M93 21H112Q111 59 78 58" fill="none" stroke-width="7"/><rect x="28" y="106" width="64" height="17" rx="6" fill="#11181ecd" stroke-width="3"/><rect x="41" y="111" width="38" height="7" rx="2"/>'}
<use href="#${id}p" transform="translate(0 5)" stroke-width="3"/><use href="#${id}p" stroke-width="2.5"/>
<g clip-path="url(#${id}clip)"><path fill="#fff" opacity=".29" stroke="none" d="M0 0H120L0 78Z" transform="translate(0 ${medal?35:0})"/><path d="M0 108L112 30" stroke="#fff" opacity=".14" stroke-width="12"/></g>
${medal?'<circle cx="60" cy="81" r="35" fill="#10242966" stroke-width="2"/>':'<ellipse cx="60" cy="12" rx="35" ry="5" stroke="white"/><ellipse cx="60" cy="76" rx="10" ry="5"/>'}
</g><text direction="ltr" x="60" y="${medal?93:54}" text-anchor="middle" fill="#fff" style="font-size:32px;font-weight:850;filter:drop-shadow(0 2px 2px #0009)">${rank}</text><path fill="white" transform="translate(${medal?'89 50':'87 12'})" d="M0 -11L2 -2 9 0 2 2 0 11 -2 2 -9 0 -2 -2Z"/></svg>`
}


const COOP_CRITERIA = [
  ["participation","مشارکت همه اعضای تیم",3],
  ["support","همکاری و کمک به یکدیگر",3],
  ["responsibility","مسئولیت‌پذیری در فعالیت‌های گروهی",2],
  ["coordination","نظم و هماهنگی تیم",2]
];
function cooperationDate(week) {
  if (!week?.review_date) return "پس از ثبت برنامه";
  return new Intl.DateTimeFormat("fa-IR-u-nu-latn",{timeZone:"Asia/Tehran",weekday:"long",month:"long",day:"numeric"}).format(new Date(week.review_date+"T12:00:00Z"));
}
function cooperationTime(week) {
  return week?.opens_at ? new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Tehran",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(week.opens_at)) : "";
}
