(() => {
  "use strict";
  const api = () => window.__ACADEMY_ADMIN__;
  const endpoint = "https://siwmzffadbbhcyyppwzn.supabase.co/functions/v1/academy-colleague-exams";
  const dialog = document.createElement("dialog");
  dialog.className = "academy-colleagues";
  const rail = document.querySelector(".rail");
  if (!rail) return;
  const tab = button("آزمون‌های همکاران", () => {
    if (!api()?.token()) { api()?.status("ابتدا از «اتصال ادمین» وارد شوید.", "error"); return; }
    dialog.showModal();
    run(refresh);
  });
  rail.insertBefore(tab, rail.querySelector(".rail-foot"));
  document.body.append(dialog);
  const style = document.createElement("style");
  style.textContent = ".academy-colleagues{width:min(780px,94vw);max-height:87dvh;overflow:auto;padding:22px;color:var(--ink,#17382f);background:var(--paper,#fff);border:1px solid #a8c4b9;border-radius:16px}.academy-colleagues::backdrop{background:#123a3377}.academy-colleagues form,.academy-colleagues fieldset,.academy-colleagues header,.academy-colleagues section{display:grid;gap:10px;margin:0 0 16px}.academy-colleagues label{display:block}.academy-colleagues input:not([type=checkbox]),.academy-colleagues select{width:100%;margin-top:4px}.academy-colleagues [role=status]{white-space:pre-wrap;overflow-wrap:anywhere}.academy-colleagues fieldset{max-height:250px;overflow:auto}.academy-colleagues legend{padding:0 5px}";
  document.head.append(style);
  let unit = "", state = {units:[],members:[],exams:[]}, pending = null, busy = false;
  const status = el("p");
  let colleagueDraft=false;
  let selectedExam="";
  let privateTiming=null;
  const draftBar=el("div");
  draftBar.className="glass-colleague-draft";
  draftBar.hidden=true;
  document.querySelector(".studio")?.before(draftBar);
  draftBar.append(el("strong","پیش‌نویس آزمون همکاران"),button("تخصیص، زمان‌بندی و انتشار",()=>{
    selectedExam="";
    dialog.showModal();
    run(refresh);
  }),button("خروج از حالت همکاران",()=>{
    colleagueDraft=false;
    draftBar.hidden=true;
  }));
  document.getElementById("publish")?.addEventListener("click",event=>{
    if(!colleagueDraft)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    selectedExam="";
    dialog.showModal();
    run(refresh);
  },true);
  function chooseExamFile(){
    if(window.AcademyFileImport?.busy())return "فایل در حال پردازش است.";
    colleagueDraft=true;
    selectedExam="";
    privateTiming=null;
    draftBar.hidden=false;
    dialog.close();
    document.querySelector('[data-tab="questions"]')?.click();
    if(!window.AcademyFileImport?.open()){
      api()?.status("از بخش ساخت آزمون جدید، فایل Word یا PDF را انتخاب کنید.");
      document.getElementById("academyImportBtn")?.focus();
    }
  }
  status.setAttribute("role", "status");
  function el(tag, text) { const n=document.createElement(tag); if(text!==undefined)n.textContent=text; return n; }
  function button(title, action) { const n=el("button",title); n.type="button"; n.onclick=action; return n; }
  function label(text, input) { const n=el("label",text); n.append(input); return n; }
  function field(name,title,max=120) {
    const input=el("input");input.name=name;input.maxLength=max;
    const row=label(title,input);
    if(name==="slug"){
      input.placeholder="ahd";
      input.dir="ltr";
      input.autocapitalize="none";
      input.spellcheck=false;
      const note=el("small","این شناسه بخشی از لینک ثابت واحد است. از حروف انگلیسی کوچک، عدد و خط تیره استفاده کنید. نمونه ahd");
      note.className="glass-field-note";
      note.id="colleague-unit-slug-note";
      input.setAttribute("aria-describedby",note.id);
      row.append(note);
    }
    return row;
  }
  function select(entries, value) {
    const input=el("select");
    for(const [id,title] of entries){const o=el("option",title);o.value=id;input.append(o);}
    input.value=value;
    return input;
  }
  function form(children, title, handler) {
    const n=el("form"), submit=el("button",title);
    submit.type="submit";n.append(...children,submit);
    n.onsubmit=e=>{e.preventDefault();const data=new FormData(n);run(()=>handler(data));};
    return n;
  }
  async function run(fn) {
    if(busy)return;
    busy=true; status.textContent="در حال انجام…";
    try{status.textContent=await fn()||"";}catch(e){status.textContent=e.message;}finally{busy=false;}
  }
  async function request(action, data={}) {
    const key=api()?.token();
    if(!key)throw Error("اتصال ادمین پایان یافته است.");
    const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","X-Academy-Admin-Key":key},body:JSON.stringify({action,unit,...data}),signal:AbortSignal.timeout(95000),credentials:"omit",cache:"no-store"});
    const value=await r.json();
    if(!r.ok)throw Error(value.error||"عملیات انجام نشد.");
    return value;
  }
  function unitLink(examId="") {
    const u=new URL("../colleagues.html",location.href);
    u.searchParams.set("unit",unit);
    if(examId)u.searchParams.set("exam",examId);
    return u.href;
  }
  function linkControls(examId,labelText){
    const row=el("section");
    const link=el("a",labelText);
    link.href=unitLink(examId);link.target="_blank";link.rel="noopener";
    row.append(link,button("کپی "+labelText,()=>run(async()=>{
      await navigator.clipboard.writeText(link.href);
      return "لینک کپی شد.";
    })));
    return row;
  }
  function timingFields(){
    const defaults=privateTiming||window.__ACADEMY_TIMING__||{};
    const box=el("fieldset");
    box.append(el("legend","زمان‌بندی همین آزمون · ساعت تهران"));
    const enabled=el("input");enabled.type="checkbox";enabled.name="timed";enabled.checked=defaults.enabled!==false;
    box.append(label("فعال‌کردن زمان‌بندی",enabled));
    for(const [name,title,type,value] of [
      ["openAt","زمان باز شدن","datetime-local",defaults.openAt||""],
      ["lastStartAt","آخرین فرصت شروع","datetime-local",defaults.lastStartAt||""],
      ["duration","مدت آزمون به دقیقه","number",defaults.durationMinutes||15]
    ]){
      const input=el("input");input.type=type;input.name=name;input.value=value;
      if(type==="number"){input.min="1";input.max="1440";input.required=true;}
      box.append(label(title,input));
    }
    box.oninput=()=>{
      const form=box.closest("form");
      if(form) privateTiming=readTiming(new FormData(form));
    };
    return box;
  }
  function readTiming(data){
    return {version:1,enabled:data.has("timed"),openAt:data.get("openAt")||"",lastStartAt:data.get("lastStartAt")||"",durationMinutes:Number(data.get("duration")),timeZone:"Asia/Tehran"};
  }
  async function refresh() {
    state=await request("admin-list");
    if(!state.units.some(u=>u.slug===unit)) unit=state.units[0]?.slug||"";
    if(unit&&!state.members.length&&!state.exams.length)state=await request("admin-list");
    render(selectedExam);
  }
  function choices(title,name,items,selected) {
    const box=el("fieldset");box.append(el("legend",title));
    for(const [value,text] of items){
      const x=el("input");x.type="checkbox";x.name=name;x.value=value;x.checked=selected.includes(value);
      const row=el("label");row.append(x," "+text);box.append(row);
    }
    if(!items.length)box.append(el("p","موردی ثبت نشده است."));
    return box;
  }
  function render(examId="") {
    const head=el("header");head.append(el("h2","آزمون‌های همکاران"),button("بستن",()=>dialog.close()),status);
    dialog.replaceChildren(head);
    const units=select([["","واحد را انتخاب کنید"],...state.units.map(u=>[u.slug,u.title])],unit);
    units.onchange=()=>{unit=units.value;selectedExam="";run(refresh);};
    const create=button("ساخت آزمون از Word یا PDF",()=>run(chooseExamFile));
    create.className="primary";
    dialog.append(create);
    dialog.append(label("واحد",units),form([field("title","نام واحد"),field("slug","شناسهٔ ثابت واحد با حروف انگلیسی و خط تیره",40)],"ساخت واحد",async d=>{
      const id=d.get("slug").trim().toLowerCase();
      await request("admin-unit",{unit:id,title:d.get("title")});unit=id;await refresh();
    }));
    if(!unit)return;
    dialog.append(linkControls("","لینک ثابت واحد"));
    const people=state.members.map(p=>[p.id,p.name+" ("+p.id.slice(0,6)+")"]);
    const editor=select([["","همکار جدید"],...people],"");
    const member=form([label("همکار",editor),field("name","نام و نام خانوادگی"),field("groups","گروه‌ها با جداکنندهٔ ویرگول",500)],"ذخیرهٔ همکار",async d=>{
      const result=await request("admin-member",{id:d.get("id"),name:d.get("name"),groups:d.get("groups").split(/[,،]/).map(s=>s.trim()).filter(Boolean),rotate:d.get("rotate")==="on"});
      await refresh();return result.code?"کد ورود این همکار را از مسیر خصوصی به او بدهید\n"+result.code:"مشخصات همکار ذخیره شد.";
    });
    editor.name="id";editor.onchange=()=>{const p=state.members.find(item=>item.id===editor.value);member.elements.name.value=p?.name||"";member.elements.groups.value=p?.groups.join("، ")||"";};
    const rotate=el("input");rotate.type="checkbox";rotate.name="rotate";
    member.insertBefore(label("صدور کد جدید برای همکار انتخاب‌شده",rotate),member.lastChild);
    dialog.append(member);
    const exams=select([["","انتشار آزمون فعلی ویرایشگر"],...state.exams.map(e=>[e.id,e.title])],examId);
    exams.onchange=()=>{selectedExam=exams.value;render(selectedExam);};
    const exam=state.exams.find(e=>e.id===examId);
    if(exam)dialog.append(linkControls(exam.id,"لینک اختصاصی این آزمون"));
    const groups=[...new Set(state.members.flatMap(p=>p.groups))].sort().map(g=>[g,g]);
    dialog.append(form([label("آزمون",exams),...(!exam?[timingFields()]:[]),choices("تخصیص گروهی","groups",groups,exam?.groups||[]),choices("تخصیص تکی","members",people,exam?.members||[])],exam?"ذخیرهٔ تخصیص":"انتشار آزمون فعلی برای این واحد",async d=>{
      const assignment={groups:d.getAll("groups"),members:d.getAll("members")};
      if(exam){await request("admin-assign",{id:exam.id,...assignment});await refresh();return "تخصیص ذخیره شد.";}
      if(window.AcademyFileImport?.busy())throw Error("ابتدا صبر کنید تا ساخت سؤال‌ها از فایل تمام شود.");
      const current=api().bank();
      if(!current?.questions?.length)throw Error("ابتدا سؤال‌ها را در ویرایشگر آکادمی آماده کنید.");
      const bank={...current,mode:"managed",submitApproved:true};
      const timing=readTiming(d);
      if(!timing.enabled){timing.openAt="";timing.lastStartAt="";}
      if(timing.enabled&&timing.openAt&&timing.lastStartAt&&timing.openAt>timing.lastStartAt)throw Error("آخرین فرصت شروع باید بعد از زمان باز شدن آزمون باشد.");
      const signature=JSON.stringify({bank,timing,unit,...assignment});
      if(pending?.signature!==signature)pending={signature,id:crypto.randomUUID()};
      await request("admin-publish",{id:pending.id,bank,source:api().sourceForBank(bank),timing,...assignment});
      selectedExam=pending.id;
      pending=null;
      privateTiming=null;
      await refresh();
      return "آزمون منتشر شد. لینک اختصاصی آن آمادهٔ کپی است.";
    }));
  }
  dialog.addEventListener("close",()=>{dialog.replaceChildren();status.textContent="";});
})();