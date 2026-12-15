(() => {
  "use strict";
  const endpoint="https://siwmzffadbbhcyyppwzn.supabase.co/functions/v1/academy-colleague-exams";
  const url=new URL(location.href);
  const unit=url.searchParams.get("unit")||"";
  const id=url.searchParams.get("colleague")||"";
  const selectedExam=url.searchParams.get("exam")||"";
  const examLink=examId=>{
    const target=new URL("index.html",url);
    target.searchParams.set("unit",unit);
    target.searchParams.set("colleague",examId);
    return target.href;
  };
  const storage="academy-colleagues:"+unit;
  const portal=new URL("colleagues.html",url);
  portal.searchParams.set("unit",unit);
  const readCode=()=>sessionStorage.getItem(storage)||"";
  async function request(action,code,data={},signal) {
    const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},credentials:"omit",cache:"no-store",body:JSON.stringify({action,unit,code,...data}),signal:signal||AbortSignal.timeout(55000)});
    return response;
  }
  async function read(action,code,data) {
    const response=await request(action,code,data);
    const result=await response.json();
    if(!response.ok)throw Error(result.error||"دسترسی به آزمون برقرار نشد.");
    return result;
  }
  window.AcademyColleagues=Object.freeze({
    open:()=>read("open",readCode(),{id}),
    submit:(_url,options)=>request("submit",readCode(),{id,payload:JSON.parse(options.body)},options.signal),
    portal:portal.href
  });
  const form=document.querySelector("#colleague-login");
  if(!form)return;
  const notice=document.querySelector("#colleague-status"), list=document.querySelector("#colleague-exams");
  const logout=document.querySelector("#colleague-logout"), code=form.elements.code;
  async function show(access) {
    notice.textContent="در حال دریافت آزمون‌ها…";
    try{
      const result=await read("list",access);
      sessionStorage.setItem(storage,access);
      document.querySelector("h1").textContent=result.title;
      if(selectedExam&&result.exams.some(exam=>exam.id===selectedExam)){
        location.replace(examLink(selectedExam));
        return;
      }
      notice.textContent=selectedExam?"این آزمون به شما تخصیص داده نشده است.":result.exams.length?result.name:"هنوز آزمونی برای شما تخصیص داده نشده است.";
      list.replaceChildren(...result.exams.map(exam=>{
        const item=document.createElement("li"), a=document.createElement("a");
        a.href=examLink(exam.id);a.textContent=exam.title;item.append(a);return item;
      }));
      form.hidden=true;logout.hidden=false;code.value="";
    }catch(e){
      sessionStorage.removeItem(storage);notice.textContent=e.message;
    }
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    const submit=form.querySelector("button");submit.disabled=true;
    try{await show(code.value.trim().toLowerCase());}finally{submit.disabled=false;}
  };
  logout.onclick=()=>{sessionStorage.removeItem(storage);location.replace(portal);};
  if(readCode())void show(readCode());
})();