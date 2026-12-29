(()=>{
 const script=document.currentScript,mode=script.dataset.orb,body=document.body;
 if(!body||document.getElementById('academy-orb'))return;
 if(!document.querySelector('link[href*="/academy-assets/lighting.css"],link[href*="/academy-assets/constellation.css"]')){
  const pattern=document.createElement('link');
  pattern.rel='stylesheet';pattern.href='/academy-assets/constellation.css?v=1229';document.head.append(pattern);
 }
 const layer=document.createElement('div');
 layer.id='academy-orb';layer.setAttribute('role','status');layer.dir='rtl';
 layer.style.cssText='position:fixed;inset:0;z-index:2147483646;visibility:visible;display:grid;place-content:center;justify-items:center;gap:12px;font:600 15px/1.8 "Pinar VF",Tahoma,sans-serif;pointer-events:none';
 // Match the academy's saved theme even before the studio shell loads.
 const system=matchMedia('(prefers-color-scheme: dark)');
 function paint(){
  let theme;
  try{theme=localStorage.getItem('mofid-academy-theme')}catch{}
  const dark=theme==='dark'||(theme!=='light'&&system.matches);
  document.documentElement.dataset.academyTheme=dark?'dark':'light';
  layer.style.background=dark?'#0d1916':'#f2faf5';
  layer.style.color=dark?'#ddfff7':'#103e39';
 }
 layer.setAttribute('aria-label',script.dataset.label||'در حال بارگذاری');
 const ns='http://www.w3.org/2000/svg';
 const wheel=document.createElementNS(ns,'svg');
 wheel.setAttribute('viewBox','0 0 24 24');
 wheel.setAttribute('aria-hidden','true');
 wheel.style.cssText='display:block;width:28px;height:28px;color:inherit;direction:ltr';
 for(let i=0;i<12;i++){
  const ray=document.createElementNS(ns,'line');
  for(const [name,value] of Object.entries({x1:12,x2:12,y1:1.75,y2:6.25,stroke:'currentColor','stroke-width':2,'stroke-linecap':'round',transform:'rotate('+i*30+' 12 12)',opacity:1-i*.077}))ray.setAttribute(name,value);
  wheel.append(ray);
 }
 layer.append(wheel);
 let expired=false,timeout,motion;
 function close(){motion?.cancel();clearTimeout(timeout);layer.remove()}
 function sync(){
 if(expired)return;
 const active=mode==='home'?document.documentElement.hasAttribute('data-checking'):
 mode==='login'?document.getElementById('go')?.disabled&&!document.getElementById('login')?.hidden:
 mode==='video'?document.querySelector('#videoApp:not([hidden]) .initial-loader'):
 document.querySelector('[data-orb-wait]');
 if(!active){close();if(mode==='wait'&&document.readyState!=='loading')observer.disconnect();return}
 if(layer.isConnected)return;
 paint();body.append(layer);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&wheel.animate)
  motion=wheel.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{iterations:Infinity,duration:900,easing:'steps(12,end)'});
 timeout=setTimeout(()=>{expired=true;close()},45000);
 }
 const observer=new MutationObserver(sync);
 observer.observe(body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','hidden','data-orb-wait']});
 if(mode==='home')observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-checking']});
 window.addEventListener('pagehide',()=>{observer.disconnect();close()},{once:true});
 window.addEventListener('pageshow',e=>{if(e.persisted){expired=false;sync();if(mode==='home')observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-checking']});else observer.observe(body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','hidden']})}});
 sync();
})();