document.addEventListener("pointermove",e=>{
 const card=e.target.closest(".flight-content :is(.challenge-card,.tile,form label)");
 if(!card)return;
 const r=card.getBoundingClientRect();
 card.style.setProperty("--x",e.clientX-r.left+"px");
 card.style.setProperty("--y",e.clientY-r.top+"px");
},{passive:true});
