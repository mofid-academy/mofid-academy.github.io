// Adapt the existing question bank and rail. The original buttons keep all
// permission, edit, publish, and reporting behavior.
(() => {
  const phone=matchMedia('screen and (max-width:640px)');
  const rail=document.querySelector('.studio .rail');
  const fields=document.querySelector('#fields');
  const status=document.querySelector('#status');
  if(!rail||!fields||!status)return;
  let board,observer,stats;
  const tabs=[
    ['[data-tab="questions"]','مدیریت سؤال‌ها'],
    ['[data-academy-tab="results"]','پاسخ‌ها و نتایج'],
    ['[data-academy-tab="archive"]','آزمون‌های گذشته']
  ];
  const render=()=>{
    if(!board)return;
    const bank=window.__ACADEMY_GET_QUESTION_BANK__?.();
    const available=bank?.mode==='managed'&&Array.isArray(bank.questions);
    stats.hidden=!available;
    if(available){
      const amounts=[bank.questions.length,bank.questions.filter(q=>q.type==='mcq').length,bank.questions.filter(q=>q.type==='desc').length];
      stats.querySelectorAll('strong').forEach((el,i)=>{el.textContent=amounts[i].toLocaleString('fa-IR')});
    }
    board.querySelectorAll('button').forEach((button,i)=>{
      const source=rail.querySelector(tabs[i][0]);
      button.hidden=!source||source.hidden;
      button.disabled=!source||source.disabled;
      button.setAttribute('aria-pressed',String(!!source?.classList.contains('active')));
    });
  };
  function adapt(){
    if(!phone.matches){
      observer?.disconnect();board?.remove();board=null;
      return;
    }
    if(board)return;
    board=document.createElement('section');
    board.id='phone-exam-board';
    board.setAttribute('aria-label','نمای کلی آزمون در ویرایشگر');
    stats=document.createElement('div');stats.className='phone-stats';
    for(const text of ['کل سؤال‌ها','تستی','تشریحی']){
      const item=document.createElement('div');
      item.append(text,document.createElement('strong'));stats.append(item);
    }
    const actions=document.createElement('div');actions.className='phone-tools';
    for(const [selector,text] of tabs){
      const b=document.createElement('button');b.type='button';b.textContent=text;
      b.onclick=()=>{const source=rail.querySelector(selector);if(source&&!source.hidden&&!source.disabled)source.click()};
      actions.append(b);
    }
    board.append(stats,actions);status.after(board);
    observer=new MutationObserver(render);
    observer.observe(rail,{childList:true,subtree:true,attributes:true,attributeFilter:['class','disabled','hidden']});
    observer.observe(fields,{childList:true,subtree:true,characterData:true});
    render();
  }
  phone.addEventListener('change',adapt);
  adapt();
})();
