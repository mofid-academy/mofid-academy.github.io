"use strict";
(() => {
 let pending=0,boot=true,navigation=false,closing;
 function sync(){
   const loader=document.getElementById("runway-loader");
   if(!loader)return;
   if(boot||pending>0||navigation){
     if(closing){clearTimeout(closing);closing=undefined;}
     loader.classList.remove("runway-finish");
     if(!loader.matches(":modal")){
       if(loader.open)loader.close();
       try{loader.showModal();}catch{loader.setAttribute("open","");}
     }
   }else if(loader.open&&!closing){
     loader.classList.add("runway-finish");
     closing=setTimeout(()=>{
       closing=undefined;
       if(!boot&&pending===0&&!navigation&&loader.open)loader.close();
       loader.classList.remove("runway-finish");
     },matchMedia("(prefers-reduced-motion: reduce)").matches?0:340);
   }
 }
 window.runwayBegin=()=>{
   pending++;sync();let finished=false;
   return ()=>{if(!finished){finished=true;pending=Math.max(0,pending-1);sync();}};
 };
 document.addEventListener("DOMContentLoaded",()=>{
   document.getElementById("runway-loader")?.addEventListener("cancel",e=>e.preventDefault());
   boot=false;sync();
 });
 document.addEventListener("click",event=>{
   const link=event.target.closest?.("a.league-entry,a.back-link");
   if(link&&!event.defaultPrevented&&event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){
      navigation=true;sync();
   }
 });
 window.addEventListener("pageshow",()=>{navigation=false;sync();});
})();
