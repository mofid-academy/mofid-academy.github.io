(()=>{
const host=location.pathname.includes('/admin/')
async function api(a,p={}){
 return supabaseRequest('/rest/v1/rpc/academy_graduation',{inline:true,bearer:await currentAccessToken(true),body:{a,p}})
}
function modal(markup){
 const el=document.createElement('dialog')
 el.className='gradModal'
 el.innerHTML='<button class="quiet" type="button" aria-label="بستن">×</button>'+markup
 el.firstChild.onclick=()=>el.close()
 el.onclose=()=>el.remove()
 document.body.append(el);el.showModal();return el
}
async function manage(){
 const el=modal('<h2>اختتامیه</h2><p role="status">دریافت فهرست…</p><section></section>')
 const msg=el.querySelector('p'),area=el.querySelector('section')
 try{
 const r=await api('list')
 if(!el.open)return
 el.querySelector('h2').textContent='اختتامیه · '+r.title
 const selected=new Set(r.ids)
 area.innerHTML='<input type="search" placeholder="جست‌وجوی نام یا تیم"><div class="gradList"></div><button class="primary">ذخیره و انتشار</button>'
 const list=area.querySelector('div'),save=area.querySelector('button')
 const refresh=()=>msg.textContent=selected.size+' نفر از '+r.members.length+' نفر انتخاب شده‌اند. فقط این افراد بلیت قبولی می‌گیرند.'
 for(const m of r.members){
 const row=document.createElement('label')
 row.innerHTML='<input type="checkbox"><b></b><small></small>'
 row.children[1].textContent=m.name
 row.lastChild.textContent=(m.team||'')+(m.active?'':' · غیرفعال')
 const input=row.firstChild
 input.checked=selected.has(m.id)
 input.onchange=()=>{if(input.checked)selected.add(m.id);else selected.delete(m.id);refresh()}
 list.append(row)
 }
 refresh()
 area.firstChild.oninput=e=>{for(const row of list.children)row.hidden=!row.textContent.toLowerCase().includes(e.target.value.trim().toLowerCase())}
 save.onclick=async()=>{
 const removed=r.ids.filter(id=>!selected.has(id)).length
 if(!confirm('انتشار نتیجه برای '+selected.size+' نفر در '+r.title+'؟'+(removed?' بلیت '+removed+' نفر به حالت عادی برمی‌گردد.':'')))return
 save.disabled=true;list.inert=true
 try{
 const result=await api('save',{ids:[...selected],course:r.course,rev:r.rev})
 if(result.rev!==r.rev+1)throw Error()
 r.rev=result.rev;r.ids=result.ids
 msg.textContent='نتیجه برای '+result.ids.length+' نفر منتشر شد.'
 save.disabled=false;list.inert=false
 }catch{msg.textContent='ذخیره تأیید نشد. پنجره را ببندید و فهرست را دوباره بررسی کنید.'}
 }
 }catch{msg.textContent='فهرست دوره دریافت نشد. دوباره تلاش کنید.'}
}
let current,pending=false
async function sync(){
 if(host){
 const create=document.querySelector('[data-action="new-course"]')
 if(create&&!document.querySelector('#graduationOpen')){
 const button=document.createElement('button')
 button.id='graduationOpen';button.className='secondary';button.textContent='اختتامیه';button.onclick=manage;create.before(button)
 }
 return
 }
 const pass=document.querySelector('.flight-content .pass')
 if(!pass||pending||document.hidden)return
 current=pass;pending=true
 try{
 const result=await api('mine')
 if(!pass.isConnected)return
 let hint=pass.querySelector('.gradHint')
 if(!result.accepted){
 if(hint){hint.remove();pass.classList.remove('gradReady');pass.onclick=pass.onkeydown=null;pass.removeAttribute('tabindex');pass.removeAttribute('role')}
 return
 }
 if(hint)return
 hint=document.createElement('span');hint.className='gradHint';hint.textContent='✦ باز کردن بلیت اختتامیه'
 pass.firstElementChild.append(hint);pass.classList.add('gradReady');pass.tabIndex=0;pass.setAttribute('role','button')
 pass.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();pass.click()}}
 pass.onclick=()=>{
 const el=modal('<article class="gradGold" aria-label="بلیت افتخار آکادمی"><small dir="ltr">MOFID ACADEMY　 /　 FIRST CLASS</small><div class="gradFlight"><svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M4 17v-2a12 12 0 0 1 24 0v5q0 7-10 7"/><g fill="currentColor" stroke="none"><rect x="2" y="13" width="6" height="10" rx="3"/><rect x="24" y="13" width="6" height="10" rx="3"/><rect x="13" y="25" width="7" height="4" rx="2"/><path d="M10 15a6 7 0 1 1 12 0c0 4-3 8-6 8s-6-4-6-8"/></g></svg></div><div class="gradMain"><div class="gradSeal" aria-hidden="true"><i></i><span>✓</span></div><div class="gradInfo"><h2></h2><b>پذیرفته شدید</b><p></p></div></div><footer aria-hidden="true"><i></i></footer></article>')
 el.classList.add('honorPass')
 el.firstChild.setAttribute('aria-label','بستن بلیت')
 el.querySelector('h2').textContent=pass.querySelector('div > b').textContent
 el.querySelector('p').textContent=result.title
 }
 }catch{}finally{pending=false;if(!pass.isConnected)scan()}
}
function scan(){if(host||document.querySelector('.flight-content .pass')!==current)sync()}
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true})
scan()
if(!host){setInterval(sync,20000);document.addEventListener('visibilitychange',sync)}
})()
