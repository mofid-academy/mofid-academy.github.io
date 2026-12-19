document.addEventListener('pointermove',event=>{
 const card=event.target.closest('.team-standing,.grade-list>div,.win>div,.place-plinth,.shell .tile,.auth-card,.shell .panel,.hud #panel');
 if(!card)return;
 const rect=card.getBoundingClientRect();
 card.style.setProperty('--x',event.clientX-rect.left+'px');
 card.style.setProperty('--y',event.clientY-rect.top+'px');
},{passive:true});
