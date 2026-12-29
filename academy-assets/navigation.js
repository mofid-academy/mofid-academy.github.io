/* Shared presentation only: never reads answers, sessions, credentials or storage. */
(function () {
  'use strict';
  if (window.__ACADEMY_PREVIEW__ || document.getElementById('academyNavigation')) return;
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
            else window.alert('دسترسی شما به آزمون‌های آکادمی فعال نیست.');
          }catch{window.alert('بررسی دسترسی ممکن نشد. دوباره تلاش کنید.')}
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
