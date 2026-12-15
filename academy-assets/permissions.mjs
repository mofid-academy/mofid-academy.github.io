const modules={studio:'مفید استودیو',exam:'آزمون آکادمی',colleagues:'آزمون همکاران',videos:'ویدیوهای آموزشی'}
const actions={view:'مشاهده',create:'ایجاد',edit:'ویرایش',delete:'حذف',publish:'انتشار',report:'گزارش‌گیری'}
function el(tag,text){
 const node=document.createElement(tag)
 if(text)node.textContent=text
 return node
}
export async function allow(client,section,action='view'){
 const {data,error}=await client.rpc('academy_can',{p_module:section,p_action:action})
 if(data===true&&!error)return true
 const dialog=el('dialog'),close=el('button','متوجه شدم')
 dialog.dir='rtl'
 dialog.style.cssText='max-width:min(80vw,25rem);background:color-mix(in srgb, Canvas 90%, transparent);color:CanvasText;backdrop-filter:blur(20px);border:1px solid #087f8066;border-radius:20px;padding:24px;font:inherit'
 dialog.append(el('h2',error?'بررسی دسترسی ممکن نشد':'دسترسی محدود'),
 el('p',error?'لطفاً وضعیت ورود و اتصال خود را بررسی کنید.':'همکار گرامی، در حال حاضر دسترسی به این بخش برای شما فعال نیست. در صورت نیاز، لطفاً با مدیر سامانه در ارتباط باشید.'),close)
 close.onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 document.body.append(dialog)
 dialog.showModal()
 return false
}
export async function mountPermissions(root,client){
 root.replaceChildren()
 if(!await allow(client,'accounts','manage'))return
 const {data,error}=await client.rpc('academy_permissions')
 if(error||!data?.length){root.textContent=error?'دریافت حساب‌ها ممکن نشد.':'هنوز حسابی اضافه نشده است.';return}
 const panel=el('section'),select=el('select'),form=el('form'),status=el('p')
 panel.dir='rtl'
 panel.style.cssText='border:1px solid #087f8055;border-radius:20px;padding:20px;background:#ffffff12;backdrop-filter:blur(18px);line-height:2'
 status.setAttribute('role','status')
 select.setAttribute('aria-label','حساب کاربری')
 data.forEach(u=>select.add(new Option(u.username,u.id)))
 function render(){
 const user=data[select.selectedIndex]
 status.textContent=''
 form.replaceChildren()
 function checkbox(parent,title,key,checked){
 const label=el('label'),input=el('input')
 label.style.cssText='display:inline-flex;gap:6px;margin-inline-end:16px'
 input.type='checkbox';input.value=key;input.checked=checked
 label.append(input,title);parent.append(label);return input
 }
 const active=checkbox(form,'حساب فعال','active',user.enabled)
 for(const [m,title] of Object.entries(modules)){
 const group=el('fieldset')
 group.style.cssText='border:1px solid #087f8055;border-radius:16px;margin:12px 0;min-width:0'
 group.append(el('legend',title))
 for(const [a,name] of Object.entries(actions)){
 const key=m+'.'+a
 checkbox(group,name,key,user.permissions.includes(key))
 }
 form.append(group)
 }
 const save=el('button','ذخیره دسترسی‌ها')
 save.style.cssText='background:#066969;color:white;border:0;border-radius:16px;padding:10px 18px;font:inherit'
 form.append(save)
 form.onsubmit=async e=>{
 e.preventDefault()
 const rights=Array.from(form.querySelectorAll('fieldset input:checked'),i=>i.value)
 const enabled=active.checked
 select.disabled=form.inert=true
 status.textContent='در حال ذخیره…'
 try{
 const result=await client.rpc('academy_set_permissions',{target:user.id,active:enabled,rights})
 if(result.error)throw result.error
 Object.assign(user,{permissions:rights,enabled})
 status.textContent='دسترسی‌ها ذخیره شد.'
 }catch{status.textContent='ذخیره تأیید نشد. لطفاً صفحه را تازه کنید.'}
 finally{select.disabled=form.inert=false}
 }
 }
 select.onchange=render
 panel.append(el('h2','مدیریت دسترسی‌ها'),select,form,status)
 root.append(panel)
 render()
}