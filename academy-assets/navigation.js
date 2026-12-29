/* Shared presentation only: never reads answers, sessions, credentials or storage. */
(function () {
  'use strict';
  if (window.__ACADEMY_PREVIEW__ || document.getElementById('academyNavigation')) return;
function examNotice(error=false,direct=false){
 const el=(tag,value)=>{const node=document.createElement(tag);if(value)node.textContent=value;return node};
 if(!document.getElementById('ac-exam-notice-css')){
 const style=el('style',"dialog.ac-notice{--accent:#08786e;--ink:#10473f;--copy:#395e57;--tint:#d8f4ec;box-sizing:border-box;width:min(390px,calc(100vw - 32px));margin:auto;padding:26px;border:1px solid #fff;border-radius:24px;color:var(--ink);background:radial-gradient(ellipse at 92% 0%,#d6f6edaa,transparent 58%),#fbfffeef;box-shadow:0 24px 80px #072f3438,inset 0 1px #fff9;backdrop-filter:blur(20px);font:inherit;text-align:right}\ndialog.ac-notice::backdrop{background:#072e384f;backdrop-filter:blur(5px)}\n[data-academy-theme=dark] dialog.ac-notice{--ink:#eefffb;--copy:#c1dfd9;--tint:#1d4746;--accent:#72ead5;background:linear-gradient(145deg,#133f40fa,#0a2733fa);border-color:#b0ffed33}\n.ac-notice .ac-head{display:flex;align-items:center;gap:13px}\n.ac-notice .ac-icon{display:grid;place-items:center;width:48px;height:48px;background:var(--tint);border-radius:16px;color:var(--accent);box-shadow:inset 0 0 0 1px #10988326}\n.ac-notice .ac-head h2{outline:none;margin:0;color:var(--ink);font:inherit;font-weight:850;font-size:21px;line-height:1.55}\n.ac-notice p.ac-copy{margin:17px 0 21px;color:var(--copy);font:inherit;font-size:15px;line-height:2}\n.ac-notice button.ac-ok{display:block;width:100%;margin:0;border:0;border-radius:14px;padding:11px 16px;font:inherit;font-size:15px;font-weight:750;color:white;line-height:1.6;background:linear-gradient(110deg,#07645e,#087f75);box-shadow:0 5px 13px #066e6222;cursor:pointer;transition:filter .2s}\n.ac-notice button.ac-ok:hover{filter:brightness(.92)}\n.ac-notice button.ac-ok:focus-visible{outline:2px solid var(--accent);outline-offset:3px}\n@font-face{font-family:AcademyNotice;src:url('/Academy-Exam/assets/Pinar-VF.woff2') format('woff2');font-display:swap}dialog.ac-notice{font-family:AcademyNotice,sans-serif}");
 style.id='ac-exam-notice-css';document.head.append(style);
 }
 const dialog=el('dialog'),close=el('button','متوجه شدم')
 dialog.dir='rtl'
 dialog.className='ac-notice'
 const head=el('div'),icon=el('span'),title=el('h2',error?'بررسی دسترسی ممکن نشد':'دسترسی محدود')
 const section='exam';const name={studio:'مفید استودیو',exam:'آزمون‌های آکادمی',videos:'ویدیوهای آموزشی',accounts:'مدیریت کاربران'}[section]||'این بخش'
 const copy=el('p',error?'لطفاً اتصال اینترنت و وضعیت ورود به حساب خود را بررسی کنید و دوباره تلاش کنید.':'دسترسی شما به «'+name+'» فعال نیست. برای فعال‌سازی، لطفاً با مدیر سامانه تماس بگیرید.')
 head.className='ac-head'
 icon.className='ac-icon'
 icon.setAttribute('aria-hidden','true')
 icon.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(error?'<circle cx="12" cy="12" r="9"/><path d="M12 7v5m0 4h.01"/>':'<rect x="4.5" y="10" width="15" height="11" rx="3"/><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 14.5v2"/>')+'</svg>'
 title.tabIndex=-1;title.autofocus=true;title.id='ac-title';copy.id='ac-description';copy.className='ac-copy';close.className='ac-ok'
 dialog.setAttribute('aria-labelledby',title.id)
 dialog.setAttribute('aria-describedby',copy.id)
 head.append(icon,title)
 dialog.append(head,copy,close)
 close.onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 document.body.append(dialog)
 dialog.showModal()

 if(direct){close.textContent=error?'تلاش دوباره':'بازگشت به خانه';dialog.onclose=()=>error?location.reload():location.replace('/home/')}
}
  const root = document.documentElement;
  const section = document.currentScript?.dataset.academySection ||
    (location.pathname.startsWith('/videoo/') ? 'videos' :
      location.pathname.startsWith('/Academy-Exam/') ? 'exam' :
      location.pathname.startsWith('/learning-studio/') ? 'studio' : 'home');
  root.dataset.academyApp = section;
  const glass = ['home', 'studio', 'videos'].includes(section);
  if (glass) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/academy-assets/liquid-navigation.css?v=20261216-1';
    document.head.append(style);
  }
  const header = document.createElement('header');
  header.id = 'academyNavigation';
  header.className = 'academy-navigation';
  const inner = document.createElement('div');
  inner.className = 'academy-navigation-inner';
  const brand = document.createElement('a');
  brand.className = 'academy-navigation-brand';
  brand.href = '/';
  const logo = document.createElement('img');
  logo.src = '/Academy-Exam/assets/mofid-academy-logo-small.webp';
  logo.alt = '';
  logo.width = 46;
  logo.height = 46;
  const label = document.createElement('span');
  const name = document.createElement('strong');
  name.textContent = 'آکادمی مفید';
  const caption = document.createElement('small');
  caption.textContent = 'ACADEMY MOFID';
  caption.lang = 'en';
  caption.dir = 'ltr';
  label.append(name, caption);
  brand.append(logo, label);
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'بخش‌های آکادمی مفید');
  const icons = {
    home: '<path d="m3 10 9-7 9 7v10H3Z"/><path d="M9 20v-6h6v6"/>',
    studio: '<path d="M12 6c-3-3-7-3-10-1v14c3-2 7-2 10 1 3-3 7-3 10-1V5c-3-2-7-2-10 1Zm0 0v14"/>',
    exam: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="m8 11 2 2 5-5m-7 9h8"/>',
    videos: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="m10 9 5 3-5 3Z"/>'
  };
  const modules = [
    ['home', glass ? '/home/' : '/', 'خانه'],
    ['studio', 'https://mofid-academy.github.io/learning-studio/academy/', 'مفید استودیو'],
    ['exam', 'https://mofid-academy.github.io/Academy-Exam/', 'آزمون‌ها'],
    ['videos', '/videoo/', 'ویدیوهای آموزشی']
  ];
  const protectCurrentPage = section === 'exam';
  function protect(link) {
    if (!protectCurrentPage || new URL(link.href, location.href).pathname.startsWith('/learning-studio/')) return;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.title = 'باز شدن در تب جدید؛ صفحهٔ فعلی باز می‌ماند';
    const note = document.createElement('span');
    note.className = 'academy-visually-hidden';
    note.textContent = ' (در تب جدید)';
    link.append(note);
  }
  protect(brand);
  for (const [id, href, text] of modules) {
    const item = document.createElement(id === section ? 'span' : 'a');
    item.className = 'academy-navigation-item';
    if (glass) {
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('width','16');icon.setAttribute('height','16');
      icon.setAttribute('viewBox', '0 0 24 24');
      icon.setAttribute('fill', 'none');
      icon.setAttribute('stroke', 'currentColor');
      icon.setAttribute('stroke-linecap', 'round');
      icon.setAttribute('stroke-linejoin', 'round');
      icon.setAttribute('stroke-width', '1.6');
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = icons[id];
      item.append(icon);
    }
    item.append(document.createTextNode(text));
    if (id === section) item.setAttribute('aria-current', 'page');
    else {
      item.href = href; protect(item);
      if(id==='exam' && (section==='studio'||section==='videos')){
        let pending=false;
        item.addEventListener('click',async event=>{
          if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
          event.preventDefault();
          if(pending)return;
          pending=true;item.setAttribute('aria-busy','true');
          let timer;
          try{
            const allowed=await Promise.race([
              import('/academy-assets/central-session.mjs').then(({client})=>client.rpc('academy_can',{p_module:'exam',p_action:'view'})),
              new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),12000)})
            ]);
            if(allowed.error)throw allowed.error;
            if(allowed.data===true)location.assign(item.href);
            else examNotice();
          }catch{examNotice(true)}
          finally{clearTimeout(timer);pending=false;item.removeAttribute('aria-busy')}
        });
      }
    }
    nav.append(item);
  }
  inner.append(brand, nav);
  header.append(inner);
  document.body.prepend(header);
  const measure = () => root.style.setProperty('--academy-navigation-height', Math.ceil(header.getBoundingClientRect().height) + 'px');
  measure();
  if (glass) {
    const active = nav.querySelector('[aria-current]');
    const move = item => {
      if (!item) return;
      for (const [name, value] of Object.entries({sx:item.offsetLeft,sy:item.offsetTop,sw:item.offsetWidth,sh:item.offsetHeight})) {
        nav.style.setProperty('--' + name, value + 'px');
      }
    };
    const reset = () => move(nav.querySelector(':focus-visible') || active);
    for (const item of nav.children) {
      item.addEventListener('pointerenter', () => move(item));
      item.addEventListener('focus', () => move(item));
      item.addEventListener('pointerdown', () => move(item));
    }
    nav.addEventListener('pointerleave', reset);
    nav.addEventListener('focusout', () => requestAnimationFrame(reset));
    nav.addEventListener('pointercancel', reset);
    if (typeof ResizeObserver === 'function') new ResizeObserver(reset).observe(nav);
    document.fonts?.ready.then(reset);
    reset();
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(measure).observe(header);
})();
