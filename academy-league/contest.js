function quizPanel(host){
 queueMicrotask(()=>{const root=document.querySelector('#qLive');if(root&&!root.dataset.on)startQuiz(root,host)})
 return '<section id="qLive" class="panel"></section>'
}
function startQuiz(root,host){
 root.dataset.on=1
 const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const digits=s=>s.replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776)
 const btn=(id,label)=>'<button type="button" data-q="'+id+'">'+label+'</button>'
 root.innerHTML='<header><b>مسابقه زنده</b>'+(host?'<select aria-label="موسیقی مسابقه" id="qTune"><option value="0">ضربان · الکترونیک</option><option value="1">فینال · ارکسترال</option><option value="2">شتاب · فانک راک</option><option value="3">تم اصلی لیگ</option></select>'+btn('tv','تمام‌صفحه'):'')+btn('sound','فعال کردن صدا')+btn('back',host?'مدیریت':'خروج از اتاق')+'</header><div role="status"></div><article></article>'
 const $=s=>root.querySelector(s),box=$('article'),msg=$('[role=status]')
 let d,busy=false,stamp='',deadline=0,poll=0,ctx,music=new Audio(),sound=false,seq=0
 music.loop=true;music.volume=.38
 function tone(hz){
 if(!sound||!ctx)return
 const o=ctx.createOscillator(),v=ctx.createGain();o.frequency.value=hz;o.connect(v);v.connect(ctx.destination)
 v.gain.setValueAtTime(.08,ctx.currentTime);v.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.25);o.start();o.stop(ctx.currentTime+.26)
 }
 let tune=0,loaded=-1,preview=false
 const tv=$('[data-q=tv]'),picker=$('#qTune')
 function fullscreen(on){
 root.classList.toggle('qTV',on)
 tv.textContent=on?'خروج از تمام‌صفحه':'تمام‌صفحه'
 root.scrollTop=0
 }
 root.onfullscreenchange=()=>fullscreen(document.fullscreenElement===root)
 root.onkeydown=e=>{if(e.key==='Escape'&&host)fullscreen(false)}
 function unlock(){
 ctx??=new AudioContext();ctx.resume();sound=true
 $('[data-q=sound]').textContent='قطع صدا'
 }
 if(host)picker.onchange=()=>{
 tune=Number(picker.value);unlock();preview=!d;track()
 if(d)send('music',{track:tune})
 }
 async function track(){
 if(!sound||!root.isConnected||!(preview||d&&['wait','open','board'].includes(d.stage))){music.pause();return}
 if(loaded!==tune){
 music.pause()
 if(tune===3&&!window.quizTrack){
 await new Promise(resolve=>{let script=document.createElement('script');script.src='../contest-audio.js';script.onload=resolve;script.onerror=resolve;document.head.append(script)})
 if(!sound||!root.isConnected||tune!==3||!window.quizTrack)return
 }
 music.src=tune===3?window.quizTrack:'../quiz-'+tune+'.mp3'
 loaded=tune
 }
 music.play().catch(e=>{if(e.name!=='AbortError')msg.textContent='پخش نشد. صدا را دوباره فعال کنید.'})
 }
 function home(){
 seq++;busy=false;d=null;preview=false;track();stamp='';msg.textContent=''
 box.innerHTML=host?'<h2>ساخت مسابقه</h2><label>شماره سؤال طلایی (اختیاری)<input id="gold" type="number" min="1" max="15"></label><label>نام مسابقه<input id="qt" maxlength="100"></label><label>زمان پیش‌فرض هر سؤال (۱ تا ۶۰ ثانیه)<input id="qs" type="number" value="30" min="1" max="60"></label><p>هر سؤال را در یک خط بنویسید. ستون‌ها را با | یا تب اکسل جدا کنید.</p><small>سؤال | گزینه ۱ | گزینه ۲ | گزینه ۳ | گزینه ۴ | شماره پاسخ درست | ثانیه | توضیح پاسخ</small><textarea rows="7" placeholder="دو به توان سه چند است؟ | ۴ | ۶ | ۸ | ۹ | ۳ | ۲۰ | دو را سه بار در خودش ضرب می‌کنیم."></textarea><p>تا ۱۵ سؤال · زمان و توضیح هر ردیف اختیاری است.</p>'+btn('create','ساخت و دریافت کد')+'<h3>مسابقه‌های اخیر</h3><div id="recent"></div>':'<h2>ورود به مسابقه</h2><p>کد شش‌رقمی برگزارکننده را وارد کنید.</p><input id="pin" inputmode="numeric" maxlength="6" aria-label="کد مسابقه" placeholder="۰۰۰۰۰۰">'+btn('join','ورود به اتاق')+'<p>پاسخ درست ۷۰۰ امتیاز دارد. با سرعت بیشتر تا ۳۰۰ امتیاز اضافه می‌گیرید.</p>'
 box.insertAdjacentHTML('beforeend','<small>هر سه پاسخ درست پیاپی ۱۵۰ امتیاز اضافه دارد. سؤال طلایی امتیاز پاسخ و سرعت را دو برابر می‌کند.</small>')
 if(host)send('list')
 }
 async function send(a,p={}){
 if(busy&&a==='state')return
 if(busy&&a!=='state'&&(!d||d.pending))return
 const id=++seq;busy=true
 if(d)d.pending=a!=='state'
 if(a!=='state')msg.textContent='در حال ثبت…'
 try{
 const r=await supabaseRequest('/rest/v1/rpc/academy_quiz',{inline:true,bearer:await currentAccessToken(true),body:{a,p:{...(a==='create'?{track:tune}:{}),pin:d?.pin,n:d?.n,stage:d?.stage,...p}}})
 if(id!==seq||!root.isConnected)return
 msg.textContent=''
 if(r.err){msg.textContent=({code:'کد مسابقه معتبر نیست.',closed:'ورود به این دور بسته شده است.',empty:'هنوز کسی وارد نشده است.'})[r.err];return}
 if(r.list){$('#recent').innerHTML=r.list.map(g=>btn(g.pin,esc(g.title)+' · '+g.pin+' · '+({wait:'انتظار',read:'مطالعه',open:'پاسخ‌ها',board:'جدول',end:'پایان'})[g.stage])).join('')||'هنوز مسابقه‌ای ثبت نشده است.';return}
 d=r;preview=false
 if(Number.isInteger(r.track)){tune=r.track;if(host)picker.value=String(tune)}
 if(stamp&&loaded!==tune)track();paint()
 }catch(e){if(id===seq)msg.textContent='ارتباط برقرار نشد. اتصال و ورود به حساب را بررسی کنید.'}
 finally{if(seq===id){busy=false;if(d)d.pending=false;poll=Date.now()+(d?.stage==='read'?350:1200)}}
 }
 function paint(){
 const {stage:s,n,total,people,size,count,mine}=d
 const tag=[s,n,mine,s==='wait'?size:''].join('/')
 if(s==='open')deadline=Date.now()+1000*d.left
 if(stamp===tag){if($('#count'))$('#count').textContent=count;return}
 stamp=tag;track();if(s==="end") [520,660,780,1040].forEach((v,i)=>setTimeout(()=>{if(root.isConnected&&d?.stage==="end")tone(v)},i*180));tone(s==='result'?880:s==='board'?660:480)
 let out='<small>'+esc(d.title)+'　·　کد '+d.pin+'　·　'+size+' نفر</small>'
 if(s==='wait')out+='<h2>اتاق انتظار</h2><strong>'+d.pin+'</strong><p>منتظر شروع برگزارکننده هستیم</p>'+people.map(r=>'<span class="chip">'+esc(r.name)+'</span>').join('')
 else out+='<progress max="'+total+'" value="'+(n+1)+'"></progress>سؤال '+(n+1)+' از '+total
 if(d.gold&&['read','open','result'].includes(s))out+='<div class="qGold">★ سؤال طلایی · امتیاز دوبرابر</div>'
 if(s==='result'&&d.streak)out+='<p>'+d.streak+' پاسخ درست پیاپی'+(d.streak%3===0?' · ۱۵۰ امتیاز تشویقی در امتیاز این دور لحاظ شد':'')+'</p>'
 if(['read','open','result'].includes(s))out+='<h2>'+esc(d.text)+'</h2>'
 if(s==='read')out+='<p>برای پاسخ '+d.sec+' ثانیه فرصت دارید. زمان با نمایش گزینه‌ها شروع می‌شود.</p>'
 if(s==='open')out+='<strong id="tick">'+Math.ceil(d.left)+'</strong><p><b id="count">'+count+'</b> پاسخ از '+size+' نفر'+(mine!=null?' · پاسخ شما ثبت شد':'')+'</p>'
 if(s==='result')out+='<h3>پاسخ صحیح · '+esc(d.opts[d.key])+'</h3><p>'+esc(d.why)+'</p>'
 if(s==='open'&&!host&&mine!=null&&d.points>0){
 out+='<div role="status" class="qEarn">✓ پاسخ درست <b dir="ltr">+'+d.points+'</b> امتیاز</div>'
 tone(784);setTimeout(()=>{if(root.isConnected)tone(1047)},150)
 }
 if(d.opts)out+='<div class="answers">'+d.opts.map((v,i)=>'<button type="button" data-q="opt'+i+'" '+(host||mine!=null||s!=='open'?'disabled':'')+' class="'+(i===d.key||i===mine&&d.points>0?'right ':'')+(mine===i?'picked':'')+'">'+(i===d.key?'✓ ':'')+esc(v)+(mine===i?' · انتخاب شما':'')+(d.votes?'<br>'+d.votes[i]+' نفر<progress max="'+size+'" value="'+d.votes[i]+'"></progress>':'')+'</button>').join('')+'</div>'
 if(s==='result')out+='<p>بی‌پاسخ '+(size-count)+' نفر'+(host?'':'　·　امتیاز شما '+(d.points||0))+'</p>'
 if(s==='board'||s==='end'){
 const rank=(r,key)=>1+people.filter(x=>x[key]>r[key]).length
 const rise=r=>n?rank(r,'prev')-rank(r,'score'):0
 const jump=Math.max(0,...people.map(rise))
 if(s==='end'){
 out+='<div class="qCups" dir="ltr">'+[2,1,3].map(i=>{
 const group=people.filter(r=>r.score>0&&rank(r,'score')===i)
 return group.length?'<div dir="rtl"><img alt="رتبه '+i+'" src="../icons/classic-'+['gold','silver','bronze'][i-1]+'.svg"><b>'+group.map(r=>esc(r.name)).join('، ')+'</b><br>'+group[0].score+'</div>':''
 }).join('')+'</div>'
 }
 if(jump)out+='<div class="qGold">بیشترین صعود این دور · '+people.filter(r=>rise(r)===jump).map(r=>esc(r.name)).join('، ')+' · '+jump+' پله</div>'
 let old=people.slice().sort((a,b)=>b.prev-a.prev||a.name.localeCompare(b.name,'en'))
 out+='<h2>'+(s==='end'?'نتیجه نهایی':'جدول زنده')+'</h2>'+people.map((r,i)=>{
 const delta=rise(r)
 return '<div class="rank '+(r.me?'self':'')+'" data-shift="'+(old.indexOf(r)-i)+'"><b>'+rank(r,'score')+'</b><span>'+esc(r.name)+(r.me?' (شما)':'')+'</span><small dir="ltr">'+(delta>0?'↑ '+delta:delta<0?'↓ '+(-delta):'—')+'</small><b>'+r.score+'</b></div>'
 }).join('')
 }
 if(host&&s==='end'&&d.report){
 out+='<div class="teacherOnly"><h2>گزارش مدرس</h2>'+btn('again','اجرای مجدد با کد تازه')+d.report.map(({q,answers,correct,answered},i)=>'<details><summary>سؤال '+(i+1)+' · '+Math.round(correct*100/size)+'٪ درست · '+(answered-correct)+' اشتباه · '+(size-answered)+' بی‌پاسخ</summary><b>'+esc(q.text)+'</b>'+q.opts.map((v,j)=>'<div>'+(j===q.key?'✓ ':'')+esc(v)+' · '+answers[j]+' نفر</div>').join('')+'<p>'+esc(q.why)+'</p></details>').join('')+'</div>'
 }
 if(host&&s!=='end'&&s!=='open')out+='<footer>'+btn('next',({wait:'شروع مسابقه',read:'نمایش گزینه‌ها و شروع زمان',result:'نمایش رتبه‌ها',board:n+1===total?'پایان مسابقه':'سؤال بعدی'})[s])+'</footer>'
 box.innerHTML=out
 if(host&&root.classList.contains('qTV'))root.scrollTop=0
 if(s==='board'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)box.querySelectorAll('.rank').forEach(el=>el.animate([{transform:'translateY('+el.dataset.shift*(el.offsetHeight+6)+'px)'},{transform:'none'}],{duration:2200,easing:'ease-in-out',delay:350,fill:'backwards'}))
 }
 root.onclick=async e=>{
 const k=e.target.closest('[data-q]')?.dataset.q;if(!k)return
 if(k==='tv'&&host){
 if(document.fullscreenElement===root)return document.exitFullscreen()
 if(root.classList.contains('qTV'))return fullscreen(false)
 fullscreen(true)
 try{await root.requestFullscreen()}catch{root.tabIndex=-1;root.focus()}
 return}
 if(k==='sound'){
 if(sound){sound=false;preview=false;e.target.textContent='فعال کردن صدا'}
 else{unlock();preview=host&&!d;tone(600)}
 track();return}
 if(k==='back')return home()
 if(k==='again'&&host&&d?.report)return send('create',{title:d.title,qs:d.report.map(({q})=>{
 const opts=q.opts.slice();for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]]}
 return {...q,opts,key:opts.indexOf(q.opts[q.key])}
 })})
 if(k==='create'){
 if(busy)return
 const title=$('#qt').value.trim(),qs=[]
 if(!title){msg.textContent='نام مسابقه را وارد کنید.';return}
 for(const row of $('textarea').value.trim().split(/\n/)){
 let [text,...a]=row.split(/[|\t]/).map(s=>s.trim()),opts=a.slice(0,4),key=Number(digits(a[4]||''))-1,sec=Number(digits(a[5]||$('#qs').value))
 if(!text||opts.some(v=>!v)||new Set(opts).size!==4||!Number.isInteger(key)||key<0||key>3||!Number.isInteger(sec)||sec<1||sec>60||a.length>7||qs.length>=15){msg.textContent='ردیف '+(qs.length+1)+' را بررسی کنید.';return}
 let correct=opts[key];for(let i=3;i>0;i--){let j=Math.floor(Math.random()*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]]}
 qs.push({gold:Number($("#gold").value)===qs.length+1,text,opts,key:opts.indexOf(correct),sec,why:a[6]||''})
 }
 if($('#gold').value&&!qs.some(q=>q.gold)){msg.textContent='شماره سؤال طلایی را بررسی کنید.';return}
 return send(k,{title,qs})
 }
 if(k==='join')return send(k,{pin:digits($('#pin').value.trim())})
 if(k==='next')return send(k)
 if(k.startsWith('opt'))return send('vote',{opt:Number(k.slice(3))})
 if(/^\d{6}$/.test(k))send('state',{pin:k})
 }
 home()
 const loop=setInterval(()=>{
 if(!root.isConnected){clearInterval(loop);music.pause();ctx?.close();return}
 if(!d||d.stage==='end')return
 if(d.stage==='open'){
 const t=Math.max(0,Math.ceil((deadline-Date.now())/1000))
 if($('#tick').textContent!==String(t)){if(t<=5)tone(760);$('#tick').textContent=t;if(!t){poll=0;box.querySelectorAll('.answers button').forEach(b=>b.disabled=true)}}
 }
 if(Date.now()>poll)send('state')
 },150)
}


