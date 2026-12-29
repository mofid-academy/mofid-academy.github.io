(() => {
  "use strict";
  const root=document.documentElement;
  const rail=document.querySelector(".rail");
  const actions=document.querySelector(".topbar .actions");
  if(!rail||!actions)return;
  const storage="academy-admin-sidebar";
  const make=(tag,className,text)=>{
    const element=document.createElement(tag);
    element.className=className;
    if(text)element.textContent=text;
    return element;
  };
  const toggle=make("button","glass-nav-toggle","ناوبری فشرده");
  toggle.type="button";
  if(!rail.id)rail.id="academy-admin-navigation";
  toggle.setAttribute("aria-controls",rail.id);
  actions.prepend(toggle);
  const marker=make("div","glass-nav-marker");
  marker.setAttribute("aria-hidden","true");
  rail.prepend(marker);
  const tooltip=make("span","glass-tooltip");
  tooltip.setAttribute("aria-hidden","true");
  tooltip.hidden=true;
  document.body.append(tooltip);
  const desktop=matchMedia("(min-width:641px)");
  let compact=false, frame=0, target=null;
  try{compact=localStorage.getItem(storage)==="compact";}catch{}
  function refresh(){
    const active=rail.querySelector(":scope > button.active");
    const hasActive=Boolean(active?.offsetWidth);
    if(hasActive){
      marker.style.transform="translate("+active.offsetLeft+"px,"+active.offsetTop+"px)";
      marker.style.width=active.offsetWidth+"px";
      marker.style.height=active.offsetHeight+"px";
    }
    rail.classList.toggle("glass-slide-ready",hasActive);
  }
  function queue(){
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;refresh();});
  }
  function hideTooltip(){tooltip.hidden=true;}
  function render(){
    root.dataset.glassNav=compact&&desktop.matches?"compact":"expanded";
    toggle.textContent=compact?"گسترش ناوبری":"ناوبری فشرده";
    toggle.setAttribute("aria-expanded",String(!compact));
    hideTooltip();
    queue();
  }
  function showTooltip(button){
    if(root.dataset.glassNav!=="compact")return;
    const r=button.getBoundingClientRect();
    tooltip.textContent=button.getAttribute("aria-label");
    tooltip.hidden=false;
    const left=rail.matches(":dir(rtl)")?r.left-tooltip.offsetWidth-9:r.right+9;
    tooltip.style.left=Math.max(6,Math.min(left,innerWidth-tooltip.offsetWidth-6))+"px";
    tooltip.style.top=Math.max(6,Math.min(r.top+(r.height-tooltip.offsetHeight)/2,innerHeight-tooltip.offsetHeight-6))+"px";
  }
  function decorate(){
    const icons=[[/سؤال/,"▤"],[/زمان/,"◷"],[/همکار/,"♧"],[/نتایج|پاسخ/,"▥"],[/گذشته|آرشیو/,"□"],[/دسترسی|ورود/,"⚿"],[/ظاهر|رنگ/,"◈"],[/نوشته/,"✎"],[/تصویر/,"▧"]];
    for(const button of rail.querySelectorAll(":scope > button")){
      if(button.querySelector(".glass-nav-label"))continue;
      const nodes=[...button.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE);
      const name=nodes.map(node=>node.textContent).join(" ").trim()||button.textContent.trim();
      if(!name)continue;
      const label=make("span","glass-nav-label",name);
      button.setAttribute("aria-label",name);
      for(const node of nodes)node.remove();
      for(const prior of button.querySelectorAll(":scope > span"))prior.hidden=true;
      const icon=make("span","glass-icon",icons.find(([pattern])=>pattern.test(name))?.[1]||"◇");
      icon.setAttribute("aria-hidden","true");
      button.append(icon,label);
      button.addEventListener("pointerenter",()=>showTooltip(button));
      button.addEventListener("pointerleave",hideTooltip);
      button.addEventListener("focus",()=>showTooltip(button));
      button.addEventListener("blur",hideTooltip);
    }
    queue();
  }
  toggle.onclick=()=>{
    compact=!compact;
    try{localStorage.setItem(storage,compact?"compact":"expanded");}catch{}
    render();
  };
  new MutationObserver(entries=>{
    if(entries.some(entry=>entry.type==="childList"))decorate();
    if(entries.some(entry=>entry.target!==rail))queue();
  }).observe(rail,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});
  new ResizeObserver(queue).observe(rail);
  desktop.addEventListener("change",render);
  rail.addEventListener("scroll",hideTooltip,{passive:true});
  window.addEventListener("resize",hideTooltip,{passive:true});
  if(matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)").matches){
    let lightFrame=0,x=0,y=0;
    document.addEventListener("pointermove",event=>{
      target=event.target.closest?.(".qb-card,.academy-private-card,.academy-time-hero,.academy-colleagues form");
      if(!target)return;
      x=event.clientX;y=event.clientY;
      if(lightFrame)return;
      lightFrame=requestAnimationFrame(()=>{
        lightFrame=0;
        if(!target)return;
        const r=target.getBoundingClientRect();
        target.dataset.glassSpot="";
        target.style.setProperty("--glass-x",x-r.left+"px");
        target.style.setProperty("--glass-y",y-r.top+"px");
      });
    },{passive:true});
  }
  decorate();
  render();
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
