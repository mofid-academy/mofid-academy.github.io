const CLOUD_PUBLISHABLE_KEY = "sb_publishable_KlWyeLpvjoed8fDRtaEvYA_Ue16eVk9";

const teams=['عیار','الماس','حامی','پیشتاز','توسعه'],size=[4,4,4,3,3],q=[
['09:30 · صندوق‌ها','Find the Mistake','کدوم عبارت اشتباهه؟',['صندوق‌ها انواع مختلفی دارن','همهٔ صندوق‌ها بازدهی یکسان دارن','صندوق‌ها می‌تونن ریسک متفاوتی داشته باشن','ترکیب دارایی صندوق‌ها فرق می‌کنه']],
['11:15 · سفارش‌ها','Find the Mistake','کدوم عبارت اشتباهه؟',['ثبت سفارش همیشه به معنی انجام معامله‌ست','سفارش می‌تونه بخشی انجام بشه','سفارش ممکنه رد بشه','قیمت روی اجرای سفارش اثر داره']],
['16:15 · مشتری','★ Golden Question','مشتری می‌گه «پولم رو نمی‌بینم». اول چی می‌پرسی؟',['چرا زودتر تماس نگرفتین؟','حتماً سفارش گذاشتین؟','منظورتون موجودی بانک، قدرت خرید یا مبلغ قابل برداشته؟','فردا تماس می‌گیرین؟']]]
let data={},team=0,user=0,page=3
const fa=x=>x.toLocaleString('en-US',{maximumFractionDigits:2}),id=()=>team+'-'+user,opt=(a,v)=>a.map((x,i)=>'<option value="'+i+'" '+(i===v?'selected':'')+'>'+x+'</option>').join('')
const days=[q,[
['09:30 · ارتباط مؤثر','Find the Mistake','کدوم رفتار اشتباهه؟',['گوش دادن','قطع صحبت مشتری','پرسیدن سؤال روشن','جمع‌بندی درخواست']],
['11:15 · پیگیری','Find the Mistake','کدوم جمله نامناسبه؟',['بررسی می‌کنم','موضوع رو مرور کنیم','به من مربوط نیست','زمان پیگیری رو توضیح می‌دم']],
['16:15 · مشتری','Golden Question','مشتری می‌گه «دفعهٔ قبل هم پیگیری کردم». چی می‌گی؟',['متوجه‌ام، بیایید پیگیری قبلی رو مرور کنیم','مجدداً تماس بگیرین','کاری نمی‌شه کرد','صبر کنین']]],[
['09:30 · امنیت اطلاعات','Find the Mistake','کدوم کار اشتباهه؟',['حفظ محرمانگی','رعایت دستورالعمل','درخواست رمز ورود مشتری','استفاده از کانال رسمی']],
['11:15 · ثبت درخواست','Find the Mistake','کدوم مورد نباید در گزارش تماس بیاد؟',['موضوع تماس','حدس تأییدنشده به‌عنوان واقعیت','اقدام انجام‌شده','قدم بعدی']],
['16:15 · مشتری','Golden Question','مشتری می‌گه «توضیحتون رو متوجه نشدم». چی جواب می‌دی؟',['قبلاً گفتم','خودتون بخونید','بعداً تماس بگیرید','اجازه بدین با یه مثال توضیح بدم']]]]
let pos=-1,day=0,i=0
const key=()=>id()+'d'+day+'a'+i,pts=(t,u,d)=>[30,30,40].reduce((s,w,j)=>s+w*(data[t+'-'+u+'d'+d+'a'+j]??0),0),mean=t=>Array.from({length:size[t]},(_,u)=>days.reduce((a,_,d)=>a+pts(t,u,d),0)/3).reduce((a,b)=>a+b)/size[t],sum=t=>mean(t)+(data['f'+t+'0']??0)+(data['f'+t+'1']??0)
function jump(n){page=0;render();window.scrollTo({top:(trip.offsetHeight-stage.clientHeight)*n/9,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});render()}
const CLOUD_ENDPOINT = "https://siwmzffadbbhcyyppwzn.supabase.co/rest/v1/rpc/";
const PRACTICE_STORAGE_KEY = "mofidLeague.practiceDevice.v1";

let cloudReady = false;
let cloudBusy = false;

function practiceCode() {
    let code = localStorage.getItem(PRACTICE_STORAGE_KEY);
    if (!code || !/^[a-f0-9]{64}$/.test(code)) {
        code = Array.from(crypto.getRandomValues(new Uint8Array(32)),
            byte => byte.toString(16).padStart(2, "0")).join("");
        localStorage.setItem(PRACTICE_STORAGE_KEY, code);
    }
    return code;
}

function setCloudStatus(label, state, retry = false) {
    const status = document.getElementById("cloud-status");
    status.dataset.state = state;
    status.querySelector("span").textContent = label;
    status.querySelector("button").hidden = !retry;
}

async function cloudRequest(name, payload = {}) {
    const finishLoading=typeof runwayBegin === "function" ? runwayBegin() : () => {};
    try {
    const response = await fetch(CLOUD_ENDPOINT + name, {
        method: "POST",
        headers: { "apikey": CLOUD_PUBLISHABLE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ access_code: practiceCode(), ...payload }),
        signal: AbortSignal.timeout(12000)
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.message || "cloud_request_failed");
    if (!result || typeof result !== "object" || Array.isArray(result)) throw Error("invalid_cloud_response");
    return result;
    } finally { finishLoading(); }
}

async function loadPractice() {
    if (cloudBusy) return;
    cloudBusy = true;
    setCloudStatus("در حال اتصال…", "pending");
    try {
        data = await cloudRequest("academy_league_read");
        if (!cloudReady && Object.keys(data).length) sample = false;
        cloudReady = true;
        setCloudStatus("Supabase Connected", "online");
        render();
    } catch {
        setCloudStatus("اتصال برقرار نشد", "offline", true);
    } finally {
        cloudBusy = false;
    }
}

async function savePractice(action, payload, source) {
    if (cloudBusy) return;
    if (!cloudReady) {
        setCloudStatus("اتصال برقرار نشد", "offline", true);
        return;
    }
    cloudBusy = true;
    if (source) source.disabled = true;
    setCloudStatus("در حال ذخیره…", "pending");
    try {
        data = await cloudRequest("academy_league_change", { action, payload });
        sample = false;
        setCloudStatus("ذخیره شد", "online");
        render();
    } catch (error) {
        if (error.message === "previous_stop_required" || error.message === "essay_mode_locked") {
            setCloudStatus("صفحه رو همگام کن و دوباره امتحان کن", "offline", true);
        } else {
            setCloudStatus("ذخیره تأیید نشد", "offline", true);
        }
    } finally {
        if (source) source.disabled = false;
        cloudBusy = false;
    }
}

function submitQ(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const answer = form.elements.choice.value.trim();
    if (!answer) return;
    savePractice("answer", { team, member: user, day, stop: i, answer }, event.submitter);
}

function saveTeamScores(event) {
    event.preventDefault();
    const payload = { team };
    for (const field of event.currentTarget.querySelectorAll("input")) {
        if (field.value !== "") payload[field.name] = field.valueAsNumber;
    }
    if (Object.keys(payload).length > 1) savePractice("team_scores", payload, event.submitter);
}

function saveEssayGrade(event, member, dayIndex) {
    event.preventDefault();
    savePractice("essay_grade", {
        team, member, day: dayIndex, score: event.currentTarget.elements.mark.valueAsNumber
    }, event.submitter);
}

function switchEssayMode(select) {
    const enabled = select.value === "1";
    select.value = data.essay ? "1" : "0";
    savePractice("essay_mode", { enabled }, select);
}

function resetPractice() {
    if (confirm("همهٔ نتایج همین نسخهٔ آزمایشی پاک بشن؟")) savePractice("reset", {});
}

function escapeHTML(text) {
    return text.replace(/[&<>]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[character]);
}

const icons=['M3 10L12 3 21 10V21H15V14H9V21H3Z','M4 3H20V18H10L5 22V18H4Z M9 9a3 3 0 1 1 5 2l-2 2M12 15v.1','M7 3H17V9a5 5 0 0 1-10 0Z M7 5H3Q3 12 8 11M17 5H21Q21 12 16 11M12 14V20M7 21H17','M4 20V12H7V20ZM11 20V4H14V20ZM18 20V8H21V20Z']
const routes=[3,0,2,4]
function showTab(n){page=n;render();panel.scrollTop=0}
function menu(){
if(!document.getElementById('lens'))nav.innerHTML='<div id="lens"></div>'+['Home','Questions','League','My Score'].map((t,n)=>'<button onclick="showTab('+routes[n]+')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[n]+'"/></svg>'+t+'</button>').join('')
nav.querySelectorAll('button').forEach((el,n)=>el.classList.toggle('on',routes[n]===page))
let l=document.getElementById('lens');l.style.opacity=page===1?0:1;l.style.transform='translateX('+Math.max(0,routes.indexOf(page))*100+'%)'
stops.style.display=page===0?'block':'none'
}
function person(t,u){return 'کارآموز '+fa(size.slice(0,t).reduce((a,b)=>a+b,0)+u+1)}
let sample=true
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
function points(t,u){return sample?[[98,89,85,80],[88,84,81,75],[95,84,80,73],[83,73,71],[81,75,60]][t][u]:days.reduce((a,_,d)=>a+pts(t,u,d),0)/3}
function ranks(){return teams.map((name,t)=>{let average=sample?Array.from({length:size[t]},(_,u)=>points(t,u)).reduce((a,b)=>a+b)/size[t]:mean(t),extra=sample?[190,166,182,155,148][t]:sum(t)-average;return {name,average,extra,v:average+extra}}).sort((a,b)=>b.v-a.v)}
function mode(){return '<div class="switch"><button onclick="sample=!sample;render()">'+(sample?'Demo scores · نمایش نتایج من':'My results · نمایش نمونه')+'</button></div>'}
function podium(){
  const list = ranks();
  const leaders = list.filter((entry, index) => !index || list[index - 1].v !== entry.v).slice(0, 3);
  const podiumTiles = [1, 0, 2].map(index => {
    const entry = leaders[index];
    if (!entry || !entry.v) return '<div></div>';
    const rank = list.indexOf(entry) + 1;
    const names = list.filter(team => team.v === entry.v).map(team => team.name).join(' و ');
    return `<div class="cup c${rank}">${rank <= 3 ? prize(rank) : ''}<div dir="rtl">${names}<br><b>${fa(entry.v)}</b></div></div>`;
  }).join('');
  const standings = list.map(entry => `<div class="team-line">
    <div dir="rtl" style="text-align:left">${entry.name}</div><b>${fa(entry.v)}</b>
    <progress aria-label="${entry.name}" value="${entry.v}" max="300"></progress>
    <small dir="rtl" style="text-align:left">میانگین ${fa(entry.average)} + ارائه‌ها ${fa(entry.extra)}</small>
  </div>`).join('');
  const memberCount = size.reduce((total, count) => total + count, 0);
  return `<div class="dashboard-body">
    <nav class="dashboard-rail" aria-label="League navigation">
      <button title="Home" aria-label="Home" onclick="showTab(3)">⌂</button>
      <button title="Questions" aria-label="Questions" onclick="showTab(0)">◇</button>
      <button title="League" aria-label="League" aria-current="page" class="current">▥</button>
      <button title="My Score" aria-label="My Score" onclick="showTab(4)">◎</button>
    </nav>
    <div style="min-width:0"><header class="dash-header"><h2>League Dashboard</h2>${mode()}</header>
    <div class="dash-summary">
      <div class="dash-card"><div class="dash-caption">Teams</div><strong>${fa(list.length)}</strong></div>
      <div class="dash-card"><div class="dash-caption">Participants</div><strong>${fa(memberCount)}</strong></div>
      <div class="dash-card"><div class="dash-caption">Top score</div><strong>${fa(list[0].v)}</strong></div>
    </div>
    <div class="dash-columns">
      <div class="dash-card"><div class="dash-caption">Podium</div><div class="pod">${podiumTiles}</div><small>Team score / 300</small></div>
      <div class="dash-card"><div class="dash-caption">Team standings</div>${standings}</div>
    </div>
    </div></div>`;
}
function badge(){
let v=points(team,user),r=1+teams.flatMap((_,t)=>Array.from({length:size[t]},(_,u)=>points(t,u))).filter(a=>a>v).length
return mode()+'<div class="row">'+(v?prize(r,true):'')+'<div><b>'+(v?['Gold','Silver','Bronze'][r-1]||'Participant':'Unranked')+'</b><br>'+(v?'رتبهٔ '+fa(r)+' از 18':'هنوز امتیازی نداری')+'</div><strong>'+fa(v)+' / 100</strong></div>'
}

function info(personal){
let scores=days.map((_,d)=>pts(team,user,d)),done=0,first=-1
for(let n=0;n<9;n++){let z=id()+'d'+Math.floor(n/3)+'a'+n%3;if(data[z]!=null||data[z+'text'])done++;else if(first<0)first=n}
let h='<div class="en">'+(personal?'MY SCORE / INDIVIDUAL':'HOME / PROFILE')+'</div><br><div class="avatar">'+(user + 1)+'</div><strong>'+person(team,user)+'</strong><br><small>تیم '+teams[team]+' · '+fa(size[team])+' نفر</small><div style="clear:both"></div><div class="stat">My average <b>'+fa(scores.reduce((a,b)=>a+b)/3)+' / 100</b> <button class="minor" onclick="showTab('+(personal?3:4)+')">'+(personal?'Home':'Details ↗')+'</button></div>'
if(personal)h=h.split('<div class="stat">')[0]+badge()+(sample?'':scores.map((v,d)=>'<div class="stat">Day 0'+(d+1)+'<progress max="100" value="'+v+'"></progress><b>'+fa(v)+'</b><button onclick="jump('+3*d+')">Review</button></div>').join('')+'<small>میانگین سه روز با احتساب صفر برای پاسخ‌های ثبت‌نشده یا در انتظار تصحیح. نمرهٔ ارائه فقط برای تیمه.</small>')
else h+='<div class="stat">Team score <b>'+fa(sum(team))+' / 300</b></div><div class="en">TEAM MEMBERS</div><p>'+Array.from({length:size[team]},(_,u)=>person(team,u)).join(' · ')+'</p><small>'+fa(done)+' از 9 سؤال ثبت شده · نسخهٔ تمرینی</small><button class="go" onclick="jump('+Math.max(0,first)+')">'+(first<0?'Review Questions':'Continue Flight　 →')+'</button>'

return h}
function render() {
    menu();
    crew.innerHTML = '<select aria-label="تیم" onchange="team=+this.value;user=0;render()">'
        + opt(teams, team)
        + '</select><select aria-label="عضو" onchange="user=+this.value;render()">'
        + opt(Array.from({length: size[team]}, (_, index) => person(team, index)), user) + '</select>';
    stops.innerHTML = days.map((_, index) =>
        `<button class="${day === index ? "on" : ""}" onclick="jump(${index * 3})">Day 0${index + 1}</button>`
    ).join("") + '<button onclick="jump(9)">Finish</button>';

    let content;
    if (page === 3 || page === 4) content = info(page === 4);
    else if (page === 2) content = podium();
    else if (page === 1) content = adminPanel();
    else if (pos >= 9) {
        content = '<h2>پایان مسیر تمرینی</h2>'
            + days.map((_, index) => `<button onclick="jump(${index * 3})">روز ${fa(index + 1)} · ${fa(pts(team, user, index))} امتیاز</button>`).join("")
            + '<button class="go" onclick="showTab(2)">جدول تیم‌ها</button>';
    } else content = questionPanel();

    panel.classList.toggle("league-dashboard", page === 2);
    panel.innerHTML = content;
    panel.scrollTop = 0;
}

function questionPanel() {
    const answerKey = key();
    const [time, name, question, options] = days[day][i];
    const essay = data.essay && i === 2;
    const dayScore = pts(team, user, day);
    let header = `<b>روز ${fa(day + 1)}　 /　 ایستگاه ${fa(i + 1)} از 3</b>　${time}
        <progress max="100" value="${dayScore}"></progress>
        <small>امتیاز امروز　${fa(dayScore)} از 100</small>
        <h2 class="${i === 2 ? "gold" : ""}">${name}</h2>`;
    const missing = days[day].findIndex((_, index) => index < i && data[id() + "d" + day + "a" + index] == null);
    if (missing >= 0) {
        return header + `اول مرحلهٔ قبلی رو تکمیل کن.<button class="go" onclick="jump(${day * 3 + missing})">بازگشت به سؤال</button>`;
    }
    if (data[answerKey] != null || data[answerKey + "text"]) {
        let feedback;
        if (essay) feedback = data[answerKey] == null ? "در انتظار بررسی مدیر" : "امتیاز پاسخ " + fa(data[answerKey] * 40);
        else feedback = data[answerKey] ? "✓ درست جواب دادی" : "پاسخ درست　" + options[data[answerKey + "correct"]];
        const next = pos === 8 ? "نتیجهٔ مسیر" : i === 2 ? "ورود به باند روز بعد" : "Next Step";
        return header + `<p>${question}</p>${feedback}<button class="go" onclick="jump(${pos + 1})">${next}　←</button>`;
    }
    const fields = essay
        ? '<textarea name="choice" aria-label="پاسخ" required maxlength="600"></textarea>'
        : options.map((choice, index) =>
            `<label><input type="radio" name="choice" required value="${index}">${choice}</label>`
        ).join("");
    return header + `<form onsubmit="submitQ(event)">${question}${fields}<button class="go">Submit Answer</button></form>`;
}

function adminPanel() {
    const modeLocked = Object.keys(data).some(field => /d[0-2]a2/.test(field));
    const marks = [0, 1].map(index =>
        `<label>ارائهٔ ${fa(index + 1)} از 100 <input name="score${index}" type="number" step=".01" min="0" max="100" value="${data["f" + team + index] ?? ""}"></label>`
    ).join("");
    let content = `<h2>نمرهٔ ارائه‌های تیم ${teams[team]}</h2>
        <p><small>پنل تمرینی همین مرورگر. از اطلاعات واقعی استفاده نکن.</small></p>
        <form onsubmit="saveTeamScores(event)">${marks}<button class="go">Save Score</button></form>
        <p>سؤال طلایی <select aria-label="نوع سؤال طلایی" onchange="switchEssayMode(this)" ${modeLocked ? "disabled" : ""}>${opt(["تستی","تشریحی"], data.essay ? 1 : 0)}</select></p>`;
    for (let member = 0; member < size[team]; member++) {
        for (let dayIndex = 0; dayIndex < days.length; dayIndex++) {
            const answerKey = team + "-" + member + "d" + dayIndex + "a2";
            const response = data[answerKey + "text"];
            if (!response) continue;
            const grade = data[answerKey] == null ? "" : Math.round(data[answerKey] * 10000) / 100;
            content += `<section>عضو ${fa(member + 1)} · روز ${fa(dayIndex + 1)}
                <p>${escapeHTML(response)}</p><form onsubmit="saveEssayGrade(event,${member},${dayIndex})">
                <input type="number" aria-label="نمره" min="0" max="100" step=".01" required name="mark" value="${grade}"><button>ثبت از 100</button></form></section>`;
        }
    }
    return content + '<button type="button" onclick="resetPractice()">شروع دوباره</button>';
}

const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>x*x*(3-2*x),put=(e,k,v)=>e.style[k]=v,ground={current:apron},jet={current:plane},shadow={current:shade},items={current:document.querySelectorAll('.s-taxi-steps li')};let narrow;
const TAXI = {
  ground: 620, // height of the ground in units
  jetY: 43, // where the jet sits on the stage
  stations: [118, 214, 310], // where each step is painted
  runway: 372, // start of the runway
  lift: [452, 520], // wheels off → climbed away
};

function taxiX(y, narrow) {
  const sm = (a, b) => smooth(clamp((y - a) / (b - a)));
  const base = narrow ? 50 : 70;
  const bend = narrow ? 9 : 8;
  return base - bend * sm(140, 190) + bend * 1.25 * sm(236, 290);
}

/* Where the jet is on the ground for a scroll progress: steady, then
   faster and faster down the runway. */
function taxiY(p) {
  return 28 + 500 * (0.76 * p + 0.24 * p * p * p * p);
}

  const draw = (p, w, h) => {
    const y = p;
    const x = taxiX(y, narrow);
    // Heading from the line just ahead and behind, in pixels.
    const dx = ((taxiX(y + 2, narrow) - taxiX(y - 2, narrow)) / 100) * w;
    const dy = (4 / 100) * h;
    const angle = 180 - (Math.atan2(dx, dy) * 180) / Math.PI;
    const up = smooth(clamp((y - TAXI.lift[0]) / (TAXI.lift[1] - TAXI.lift[0])));
    put(
      ground.current,
      "transform",
      `translate3d(0, ${((-(y - TAXI.jetY) / TAXI.ground) * 100).toFixed(3)}%, 0)`,
    );
    const place = `translate3d(${x.toFixed(3)}vw, 0, 0)`;
    put(
      jet.current,
      "transform",
      `${place} translate(-50%, -50%) rotate(${angle.toFixed(2)}deg) scale(${(1 + up * 0.32).toFixed(4)})`,
    );
    // The shadow stays on the ground, low sun from the upper right, and
    // falls away as the jet climbs.
    const off = h * (0.05 + up * 0.16);
    put(
      shadow.current,
      "transform",
      `${place} translate(-50%, -50%) translate(${(-off * 0.9).toFixed(1)}px, ${(off * 0.8).toFixed(1)}px) rotate(${angle.toFixed(2)}deg) scale(${(1 - up * 0.08).toFixed(4)})`,
    );
    put(shadow.current, "opacity", (0.62 * (1 - up * 0.85)).toFixed(3));
    put(shadow.current, "filter", `blur(${(2 + up * 12).toFixed(1)}px)`);
    // A step lights up as the jet reaches its mark.
    // The first step is there from the start.
    const active = Math.max(0, TAXI.stations.reduce((n, s) => (y >= s - 6 ? n + 1 : n), 0) - 1);
    items.current.forEach(
      (li, i) => li && li.classList.toggle("is-on", i === active || (narrow ? false : i < active)),
    );
    items.current.forEach((li, i) => li && li.classList.toggle("is-now", i === active));
  };

function setup(){
 narrow=innerWidth<=760;TAXI.jetY=narrow?20:43
 let x=taxiX(372,narrow),w=narrow?34:17,line=[],at=y=>y/6.2+'%'
 for(let i=0;i<=376;i+=2)line.push(taxiX(i,narrow)+','+i)
 apron.innerHTML='<div class="s-taxi-runway" style="top:'+at(372)+';left:'+(x-w)+'%;right:'+(100-x-w)+'%"><div class="s-taxi-threshold">'+'<span></span>'.repeat(8)+'</div><span class="s-taxi-designator">27</span><span class="s-taxi-centre"></span></div><svg class="s-taxi-paint" viewBox="0 0 100 620" preserveAspectRatio="none">'+['tyres','line'].map(c=>'<polyline class="s-taxi-'+c+'" points="'+line.join(' ')+'"/>').join('')+'</svg>'
 for(let y=8;y<366;y+=22)for(let a of [-1,1])apron.insertAdjacentHTML('beforeend','<span class="s-taxi-light" style="top:'+at(y)+';left:calc('+taxiX(y,narrow)+'% + '+a*(narrow?30:13)+'vmin)"></span>')
 TAXI.stations.forEach((y,i)=>apron.insertAdjacentHTML('beforeend','<span class="s-taxi-mark" style="top:'+at(y)+';left:calc('+taxiX(y,narrow)+'% + 5vmin)">0'+(i+1)+'</span>'))
 let copy=apron.cloneNode(true);copy.removeAttribute('id');copy.style.top='100%';copy.style.height='100%';copy.style.transform='none';apron.append(copy)
 frame()
}
function frame(){
let v=clamp(scrollY/Math.max(1,trip.offsetHeight-stage.clientHeight))*9,n=Math.min(9,Math.round(v)),d=Math.min(2,Math.floor(v/3)),r=v-3*d
let y=r<1?94+r*96:r<2?190+(r-1)*96:286+(r-2)*(d===2?234:428)
if(y>=620)y-=620
if(matchMedia('(prefers-reduced-motion: reduce)').matches)y=190
draw(y,stage.clientWidth,stage.clientHeight)
if(n!==pos){pos=n;day=Math.min(2,Math.floor(n/3));i=Math.min(2,n-day*3);if(!page||!panel.innerHTML)render()}
}
plane.innerHTML=shade.innerHTML='<img class="s-jet" alt="" src="./assets/runway-3b3989cb.webp">'
plane.innerHTML+=['s-jet-light--port','s-jet-light--star','s-jet-strobe s-jet-strobe--star','s-jet-strobe s-jet-strobe--port','s-jet-beacon'].map(x=>'<span class="s-jet-light '+x+'"></span>').join('')
setup();addEventListener('resize',setup);addEventListener('scroll',()=>requestAnimationFrame(frame),{passive:true})

loadPractice();
