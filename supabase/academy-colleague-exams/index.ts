import { createHash, createHmac } from "node:crypto";
const origin = "https://mofid-academy.github.io";
const project = Deno.env.get("SUPABASE_URL");
const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const archive = "https://azmoon21final.app.n8n.cloud/webhook/academy-archive-v5";
const submit = "https://azmoon21final.app.n8n.cloud/webhook/academy-submit-v5";
const headers = {"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"content-type,x-academy-admin-key","Access-Control-Allow-Methods":"POST,OPTIONS","Cache-Control":"no-store"};
const hash = (s:string) => createHash("sha256").update(s).digest("hex");
const uid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const slug = /^[a-z0-9][a-z0-9-]{0,39}$/;
const codePattern = /^[a-f0-9]{32}$/;
const safe = (s:unknown,n:number) => typeof s === "string" ? s.normalize("NFKC").trim().slice(0,n) : "";
const reply = (value:unknown,status=200) => Response.json(value,{status,headers});
class Failure extends Error { constructor(message:string,readonly status=400){super(message);} }
type Row = Record<string,any>;
const eq = (name:string,value:string) => ({[name]:"eq."+value});
async function database(table:string, params:Record<string,string>, value?:Row, method="POST"):Promise<Row[]> {
 const r=await fetch(project+"/rest/v1/academy_colleague_"+table+"?"+new URLSearchParams(params),{
  method:value?method:"GET", headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:method==="PATCH"?"return=representation":"return=representation,resolution=ignore-duplicates"},
  body:value?JSON.stringify(value):undefined,signal:AbortSignal.timeout(15000)
 });
 if(!r.ok)throw new Failure("ذخیره یا دریافت اطلاعات انجام نشد.",502);
 return await r.json();
}
async function all(table:string, params:Record<string,string>) {
 const out:Row[]=[];
 for(let offset=0;;offset+=200){
  const page=await database(table,{...params,limit:"200",offset:String(offset)});
  out.push(...page);
  if(page.length<200)return out;
 }
}
async function academy(action:string,admin:string,payload:Row={}) {
 const r=await fetch(archive,{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8","X-Academy-Admin-Key":admin},body:JSON.stringify({action,...payload}),signal:AbortSignal.timeout(45000)});
 if(r.status===401||r.status===403)throw new Failure("ابتدا با دسترسی مدیریت آکادمی وارد شوید.",401);
 if(!r.ok)throw new Failure("سرویس آرشیو آکادمی پاسخ نداد.",502);
 return await r.json();
}
function names(value:unknown):string[] {
 if(!Array.isArray(value)||value.length>200)throw new Failure("گروه‌ها معتبر نیستند.");
 return [...new Set(value.map(v=>safe(v,80)).filter(Boolean))];
}
function members(value:unknown):string[] {
 if(!Array.isArray(value)||value.length>1000||value.some(v=>typeof v!=="string"||!uid.test(v)))throw new Failure("فهرست همکاران معتبر نیست.");
 return [...new Set(value)];
}
async function manage(req:Request,b:Row){
 const k=req.headers.get("X-Academy-Admin-Key")??"";
 if(!/^[\x21-\x7e]{16,128}$/.test(k))throw new Failure("ابتدا وارد پنل مدیریت شوید.",401);
 const health=await academy("health",k);
 if(health.ready!==true||health.protocol!=="academy-private-v5")throw new Failure("آرشیو آکادمی آماده نیست.",502);
 if(b.action==="admin-list"){
  const units=await all("units",{select:"slug,title",order:"slug"});
  if(!b.unit)return {units,members:[],exams:[]};
  if(!slug.test(b.unit))throw new Failure("شناسهٔ واحد معتبر نیست.");
  const [people,exams]=await Promise.all([
   all("members",{...eq("unit",b.unit),select:"id,name,groups",order:"name,id"}),
   all("exams",{...eq("unit",b.unit),select:"id,title,groups,members,created_at",order:"created_at.desc,id"})
  ]);
  return {units,members:people,exams};
 }
 const unit=safe(b.unit,40);
 if(!slug.test(unit))throw new Failure("شناسهٔ واحد معتبر نیست.");
 if(b.action==="admin-unit"){
  const title=safe(b.title,120);
  if(!title)throw new Failure("نام واحد را وارد کنید.");
  const rows=await database("units",{on_conflict:"slug"},{slug:unit,title});
  if(!rows.length)throw new Failure("این شناسه قبلاً استفاده شده است.",409);
  return {ok:true};
 }
 if(!(await database("units",eq("slug",unit))).length)throw new Failure("واحد پیدا نشد.",404);
 if(b.action==="admin-member"){
  const name=safe(b.name,120);
  if(!name)throw new Failure("نام همکار را وارد کنید.");
  const groups=names(b.groups),code=crypto.randomUUID().replaceAll("-","");
  if(b.id){
   if(!uid.test(b.id))throw new Failure("شناسهٔ همکار معتبر نیست.");
   const updated=await database("members",{...eq("unit",unit),...eq("id",b.id)},b.rotate===true?{name,groups,code_hash:hash(code)}:{name,groups},"PATCH");
   if(!updated.length)throw new Failure("همکار پیدا نشد.",404);
   return {ok:true,...(b.rotate===true?{code}:{})};
  }
  const created=await database("members",{},{unit,name,groups,code_hash:hash(code)});
  if(!created.length)throw new Failure("ثبت همکار انجام نشد.",409);
  return {ok:true,code};
 }
 if(b.action!=="admin-publish"&&b.action!=="admin-assign")throw new Failure("درخواست معتبر نیست.");
 const id=b.id, groupNames=names(b.groups), personIds=members(b.members);
 if(typeof id!=="string"||!uid.test(id)||groupNames.length+personIds.length===0)throw new Failure("یک گروه یا همکار انتخاب کنید.");
 const people=await all("members",{...eq("unit",unit),select:"id,groups",order:"id"});
 if(personIds.some(id=>!people.some(p=>p.id===id))||groupNames.some(g=>!people.some(p=>p.groups.includes(g))))throw new Failure("اعضای تخصیص باید در همین واحد ثبت شده باشند.");
 const identity={...eq("unit",unit),...eq("id",id)};
 if(b.action==="admin-assign"){
  if(!(await database("exams",identity,{groups:groupNames,members:personIds},"PATCH")).length)throw new Failure("آزمون پیدا نشد.",404);
  return {ok:true};
 }
 const run="run_"+createHmac("sha256",key).update("colleague-exam:"+unit+":"+id).digest("hex");
 if((await database("exams",{...identity,select:"id"})).length)return {ok:true};
 if(typeof b.source!=="string"||b.source.length>2_500_000||!Array.isArray(b.bank?.questions)||!b.bank.questions.length||!b.timing)throw new Failure("ابتدا آزمون و زمان‌بندی را در ویرایشگر آکادمی آماده کنید.");
 const prepared=await academy("prepare",k,{bank:b.bank,source:b.source,timing:b.timing,run_id:run});
 if(prepared.stored!==true||prepared.run_id!==run||typeof prepared.source!=="string"||!prepared.source.includes('id="academy-question-runtime"'))throw new Failure("ثبت نسخهٔ آزمون در آرشیو تأیید نشد.",502);
 const marker=/<script\b[^>]*\bid=["']academy-publication["'][^>]*>[\s\S]*?<\/script>/i;
 const source=prepared.source.replace(marker,"");
 if(source.includes(run))throw new Failure("نسخهٔ آزمون با انتشار خصوصی سازگار نیست.",502);
 const title=safe(prepared.bank?.examTitle||b.bank.examTitle,150);
 if(!title)throw new Failure("عنوان آزمون را وارد کنید.");
 await academy("activate",k,{key:run});
 await database("exams",{on_conflict:"id"},{id,unit,title,run_id:run,source,timing:b.timing,groups:groupNames,members:personIds});
 if(!(await database("exams",{...identity,select:"id"})).length)throw new Failure("انتشار در واحد تأیید نشد.",409);
 return {ok:true};
}
function assigned(exam:Row,person:Row){
 return exam.members.includes(person.id)||exam.groups.some((g:string)=>person.groups.includes(g));
}
function epoch(value:unknown){
 if(!value)return null;
 const ms=Date.parse(String(value)+(/(?:Z|[+-]\d{2}:\d{2})$/.test(String(value))?"":"+03:30"));
 return Number.isFinite(ms)?ms:null;
}
async function participant(b:Row){
 if(typeof b.unit!=="string"||!slug.test(b.unit)||typeof b.code!=="string"||!codePattern.test(b.code))throw new Failure("کد دسترسی معتبر نیست.",401);
 const [person]=await database("members",{...eq("unit",b.unit),...eq("code_hash",hash(b.code)),select:"id,name,groups"});
 if(!person)throw new Failure("کد دسترسی معتبر نیست.",401);
 if(b.action==="list"){
  const [unit]=await database("units",{...eq("slug",b.unit),select:"title"});
  const exams=await all("exams",{...eq("unit",b.unit),select:"id,title,timing,groups,members",order:"created_at.desc,id"});
  return {name:person.name,title:unit.title,exams:exams.filter(e=>assigned(e,person)).map(({id,title,timing})=>({id,title,openAt:timing.openAt,lastStartAt:timing.lastStartAt}))};
 }
 if(!["open","submit"].includes(b.action)||typeof b.id!=="string"||!uid.test(b.id))throw new Failure("درخواست آزمون معتبر نیست.");
 const [exam]=await database("exams",{...eq("id",b.id),...eq("unit",b.unit),select:b.action==="open"?"id,source,timing,groups,members":"id,run_id,groups,members"});
 if(!exam||!assigned(exam,person))throw new Failure("این آزمون در دسترس شما نیست.",404);
 if(b.action==="open"){
  const now=Date.now(), starts=epoch(exam.timing.openAt);
  if(starts!==null&&now<starts)throw new Failure("زمان شروع آزمون نرسیده است.",403);
  return {source:exam.source,timing:{...exam.timing,serverEpoch:now,accessLock:{locked:false}},participant:person.name,storageId:hash(person.id+exam.id).slice(0,32)};
 }
 const p=b.payload;
 if(!p||!Array.isArray(p.fields)||!Array.isArray(p.answers_v2)||!/^sub_[a-zA-Z0-9_-]{8,150}$/.test(p.submission_id||""))throw new Failure("پاسخ آزمون معتبر نیست.");
 const canonicalId="sub_"+hash(exam.id+":"+person.id);
 const result=await fetch(submit,{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify({...p,run_id:exam.run_id,submission_id:canonicalId,fields:p.fields.map((f:Row)=>f.id==="name"?{...f,answer:person.name}:f)}),signal:AbortSignal.timeout(35000)});
 if(!result.ok)throw new Failure("ثبت پاسخ در آکادمی تأیید نشد.",502);
 const ack=await result.json();
 if(ack.accepted!==true||ack.stored!==true||ack.run_id!==exam.run_id||ack.submission_id!==canonicalId)throw new Failure("ثبت پاسخ در آکادمی تأیید نشد.",502);
 return {accepted:true,stored:true,submission_id:p.submission_id,exam_id:ack.exam_id,bank_version:ack.bank_version};
}
Deno.serve(async req=>{
 if(req.headers.has("Origin")&&req.headers.get("Origin")!==origin)return reply({error:"مبدأ مجاز نیست."},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"روش درخواست معتبر نیست."},405);
 try{
  const raw=await req.text();
  if(raw.length>4_000_000)throw new Failure("حجم درخواست بیش از حد مجاز است.",413);
  let b;
  try{b=JSON.parse(raw);}catch{throw new Failure("درخواست معتبر نیست.");}
  if(!b||typeof b.action!=="string")throw new Failure("درخواست معتبر نیست.");
  return reply(await (b.action.startsWith("admin-")?manage(req,b):participant(b)));
 }catch(e){
  return e instanceof Failure?reply({error:e.message},e.status):reply({error:"سرویس آزمون موقتاً در دسترس نیست."},502);
 }
});