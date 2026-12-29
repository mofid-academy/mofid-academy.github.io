/* Decorative Mofid adaptation of the requested Hero / Lamp lighting references. */
(function () {
  'use strict';
  function mount() {
    if (!document.body || document.getElementById('academyTopLight')) return;
    const light = document.createElement('div');
    light.id = 'academyTopLight';
    light.className = 'academy-top-light';
    light.setAttribute('aria-hidden', 'true');
    light.inert = true;
    for (const kind of ['wash', 'cone', 'halo', 'core', 'line']) {
      const layer = document.createElement('i');
      layer.className = 'academy-lamp-' + kind;
      light.append(layer);
    }
    document.documentElement.dataset.academyLighting = 'ready';
    // Last in the background stack, above existing gradient decorations.
    document.body.append(light);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true});
  else mount();
})();

;(()=>{
 const mount=()=>{
  if(!document.body||document.querySelector('.academy-mesh-focus')||!matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches)return;
  const spot=document.createElement('div');
  spot.className='academy-mesh-focus';spot.setAttribute('aria-hidden','true');spot.inert=true;
  document.body.append(spot);
  let frame=0,x,y;
  const hide=()=>{cancelAnimationFrame(frame);frame=0;spot.style.opacity='0'};
  window.addEventListener('pointermove',ev=>{
   if(ev.pointerType!=='mouse'||ev.clientX>Math.max(700,Math.min(innerWidth*.55,innerHeight*.78))+100){hide();return}
   x=ev.clientX;y=ev.clientY;
   if(!frame)frame=requestAnimationFrame(()=>{
    frame=0;spot.style.setProperty('--x',x+'px');spot.style.setProperty('--y',y+'px');spot.style.opacity='.32';
   });
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',hide);
  window.addEventListener('blur',hide);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
