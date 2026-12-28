import {VideoApp as BaseVideoApp} from './app.mjs?v=compact-1227';
import {esc,fa,lessons} from './model.mjs';
import {icon} from './icons.mjs?v=20261107-player-1';

const nav=[['library','ویدیوهای آموزشی','video'],['manage','مدیریت مجموعه‌ها','book'],['access','کاربران و انتشار','user'],['activity','گزارش فعالیت','clock'],['settings','اتصال آروان','cloud']];
const symbol=(name)=>name==='rail'?'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16M8 9l3 3-3 3"/></svg>':icon(name);
const person='<svg class="vb-person" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#d2eee6"/><path fill="#278572" d="M6 45Q8 34 19 33V29H29V33Q40 34 42 45L42 49H6Z"/><rect x="14" y="9" width="20" height="23" rx="10" fill="#57aa99"/></svg>';
const action=(key,title,ico,attrs='')=>`<button type="button" title="${esc(title)}" aria-label="${esc(title)}" data-action="${key}" ${attrs}>${ico?symbol(ico):''}<span>${esc(title)}</span></button>`;
function watchLabel(seconds){
  if(seconds<60)return fa(seconds)+' ثانیه';
  const minutes=Math.floor(seconds/60),hours=Math.floor(minutes/60);
  return [hours?fa(hours)+' ساعت':'',minutes%60?fa(minutes%60)+' دقیقه':''].filter(Boolean).join(' و ');
}

export class VideoApp extends BaseVideoApp {
  cards=false;
  compact=false;
  recentOpen=true;
  recent=[];
  side(){
    const active=this.view==='player'?'library':this.view;
    const history=this.recent.map(id=>this.courses.find(c=>c.id===id)).filter(Boolean);
    const quick=history.length?history:this.courses.slice(0,3);
    return `<aside class="vb-side" id="vb-side" aria-label="مدیریت ویدیو">
      <div class="vb-head">${action('vb-toggle',this.compact?'باز کردن منو':'جمع کردن منو','rail','class="vb-toggle" aria-controls="vb-side" aria-expanded="'+!this.compact+'"')}<strong>مدیریت ویدیو</strong></div>
      <nav aria-label="بخش‌های مدیریت ویدیو">${nav.map(([key,title,ico])=>action(key,title,ico,active===key?'aria-current="page"':'')).join('')}
      ${quick.length?`<div class="vb-recent">${action('vb-recent',history.length?'مجموعه‌های اخیر':'دسترسی سریع','clock','aria-expanded="'+(this.recentOpen&&!this.compact)+'"')}
      <div class="vb-links" ${this.recentOpen?'':'hidden'}>${quick.map(c=>action('edit-course',c.title,null,'data-id="'+esc(c.id)+'"')).join('')}</div></div>`:''}</nav>
      <div class="vb-profile">${person}<div><bdi>${esc(this.username)}</bdi><small>مدیریت</small></div></div>
    </aside>`;
  }
  shell(content){
    if(this.readOnly)return super.shell(content);
    const expanded=!(globalThis.matchMedia?.('(max-width:760px)').matches||this.compact);
    const label=nav.find(([key])=>key===this.view)?.[1]||'پخش ویدیو';
    return `<div class="vb-frame" dir="rtl" data-compact="${this.compact}">
      ${this.side()}
      <div class="vb-content"><div class="vb-bar">
        ${action('vb-toggle',expanded?'جمع کردن منو':'باز کردن منو','rail','class="vb-toggle" aria-controls="vb-side" aria-expanded="'+expanded+'"')}
        <strong>${label}</strong>
        <span class="chip public-state"><i class="status-dot"></i>نمایش کاربران: ${this.releaseEnabled?'فعال':'به‌زودی'}</span>
        ${action('logout','خروج از مدیریت','logout','class="icon-btn vb-exit"')}
      </div>
      <div class="video-shell">${content}
        <footer class="video-footer"><span>آکادمی مفید · ویدیوهای آموزشی</span><a href="/videoo/" target="_blank" rel="noopener">مشاهدهٔ صفحهٔ کاربران</a></footer>
      </div></div></div>`;
  }
  summary(){
    const courses=this.courses, published=courses.filter(c=>c.status==='published');
    const count=published.flatMap(lessons).filter(l=>l.objectKey||l.available).length;
    const status=this.overview?.revision===this.catalog.revision?this.overview:null;
    const stats=new Map((status?.courses||[]).map(r=>[r.id,r]));
    const fallback=this.fetchError?'—':'…';
    const total=status?watchLabel(status.courses.reduce((acc,row)=>acc+row.seconds,0)):fallback;
    const measure=(title,value,ico)=>`<div class="vb-stat"><span>${title}</span><strong>${value}</strong><i>${symbol(ico)}</i></div>`;
    return `<div class="vb-stats">${measure('مجموعه‌ها',fa(courses.length),'book')}${measure('قسمت‌های منتشرشده',fa(count),'video')}${measure('زمان تماشای همکاران',total,'clock')}</div>
    <section class="vb-list"><div class="vb-caption"><h2>مجموعه‌های آموزشی</h2>
      ${action('vb-refresh','به‌روزرسانی آمار',null,'class="btn small-btn"')}
      ${action('activity','گزارش فعالیت','clock','class="btn small-btn"')}</div>
      ${this.dirty?'<p class="helper-box">تغییرات ذخیره نشده‌اند. آمار تماشا مربوط به نسخهٔ ذخیره‌شده است.</p>':''}
      <div class="vb-table"><table><thead><tr><th>عنوان</th><th>قسمت‌ها</th><th>بینندگان</th><th>وضعیت</th><th>عملیات</th></tr></thead>
      <tbody>${courses.map(c=>{
        const stat=stats.get(c.id),attrs='data-id="'+esc(c.id)+'"';
        const label=c.status==='published'?'منتشرشده':c.status==='draft'?'پیش‌نویس':'آمادهٔ نمایش';
        return `<tr><td>${action('open-course',c.title,'play',attrs+' class="vb-title"')}</td>
          <td>${fa(lessons(c).length)}</td><td>${stat?fa(stat.viewers)+' نفر':status?'—':fallback}</td>
          <td><span class="chip ${c.status==='draft'?'draft':''}">${label}</span></td>
          <td>${action('edit-course','جزئیات','edit',attrs+' class="btn small-btn"')}</td></tr>`;
      }).join('')||'<tr><td colspan="5">هنوز مجموعه‌ای ساخته نشده است.</td></tr>'}</tbody></table></div>
      <small role="status">${this.fetchError?esc(this.fetchError):status?'بینندگان هر مجموعه بدون تکرار شمرده می‌شوند. زمان تماشا شامل بازپخش بخش‌های تکراری یا تماشای مدیران نیست.':'در حال دریافت آمار تماشا…'}</small>
    </section>`;
  }
  library(){
    if(this.readOnly)return super.library();
    return `<div class="vb-heading"><div><h1>ویدیوهای آموزشی</h1><p>مجموعه‌ها، قسمت‌ها و دسترسی همکاران</p></div>
      <div class="button-group">${action('new-course','مجموعهٔ جدید','plus','class="btn primary"')}${action('new-single','ویدیوی مستقل','video','class="btn"')}</div></div>
      <div class="vb-tabs">${action('vb-summary','نمای کلی','grid','aria-pressed="'+!this.cards+'"')}${action('vb-cards','کارت‌ها و جست‌وجو','search','aria-pressed="'+this.cards+'"')}</div>
      ${this.cards?'<div class="vb-original">'+super.library()+'</div>':'<div data-vb-stats>'+this.summary()+'</div>'}`;
  }
  render(){
    const id=this.view==='manage'?this.selected?.id:this.view==='player'?this.courseId:null;
    if(id&&!this.readOnly)this.recent=[id,...this.recent.filter(x=>x!==id)].slice(0,3);
    super.render();
    if(!this.readOnly&&this.view==='library'&&!this.cards)this.refreshOverview();
  }
  async refreshOverview(){
    const host=this.root.querySelector('[data-vb-stats]');
    if(!host||this.readOnly)return;
    const seq=this.seq=(this.seq||0)+1;
    this.fetchError='';host.setAttribute('aria-busy','true');
    try{
      const data=await this.api('video_overview');
      if(seq!==this.seq||!host.isConnected)return;
      if(data.revision!==this.catalog.revision)throw Error('نسخهٔ دوره‌ها تغییر کرده است. پس از ذخیرهٔ تغییرات صفحه را تازه کنید.');
      this.overview=data;
    }catch(error){
      if(seq!==this.seq||!host.isConnected)return;
      this.overview=null;
      this.fetchError=error.status===403?'برای مشاهدهٔ آمار به مجوز گزارش نیاز دارید.':error.message||'آمار تماشا دریافت نشد.';
    }finally{
      if(seq===this.seq&&host.isConnected){host.innerHTML=this.summary();host.removeAttribute('aria-busy');}
    }
  }
  async click(event){
    const target=event.target.closest('[data-action]'),action=target?.dataset.action;
    if(this.readOnly||!action?.startsWith('vb-'))return super.click(event);
    event.preventDefault();
    const frame=this.root.querySelector('.vb-frame');
    if(action==='vb-toggle'||action==='vb-recent'){
      const mobile=window.matchMedia('(max-width:760px)').matches;
      if(action==='vb-toggle'){
        if(mobile)frame.classList.toggle('vb-open');
        else this.compact=!this.compact;
      }else if(this.compact&&!mobile){this.compact=false;this.recentOpen=true}
      else this.recentOpen=!this.recentOpen;
      frame.dataset.compact=String(this.compact);
      const expanded=mobile?frame.classList.contains('vb-open'):!this.compact;
      frame.querySelectorAll('.vb-toggle').forEach(el=>{
        el.setAttribute('aria-expanded',String(expanded));
        el.title=expanded?'جمع کردن منو':'باز کردن منو';el.setAttribute('aria-label',el.title);
      });
      const links=frame.querySelector('.vb-links');if(links)links.hidden=!this.recentOpen;
      frame.querySelector('[data-action="vb-recent"]')?.setAttribute('aria-expanded',String(expanded&&this.recentOpen));
      return;
    }
    if(action==='vb-refresh')return this.refreshOverview();
    if(action==='vb-summary'||action==='vb-cards'){this.cards=action==='vb-cards';this.render()}
  }
}
