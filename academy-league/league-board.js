function leagueBoard(teams){
 const board=teams.map(t=>({...t,total:Number(t.total)||0})).sort((a,b)=>b.total-a.total);
 return {board,ranked:board.filter(t=>+t.members>0&&t.total>0)};
}
function winners(teams){
 const ranks=[...new Set(teams.filter(t=>+t.total>0).map(t=>+t.total))].sort((a,b)=>b-a).slice(0,3);
 return '<div class="winners" dir="ltr">'+[2,1,3].map(n=>{
 const names=teams.filter(t=>+t.total===ranks[n-1]).map(t=>html(t.name)).join("، ");
 return `<div class="win w${n}"><img class="classic-cup" alt="رتبه ${n}" src="../icons/${n===2?'silver-full':'classic-'+["gold","silver","bronze"][n-1]}.svg"><div dir="rtl">${names||"—"}<strong>${names?number(ranks[n-1]):"جایگاه آزاد"}</strong></div></div>`;
 }).join("")+'</div>';
}
function rankMedal(teams,t){
 const n=[...new Set(teams.map(x=>+x.total))].sort((a,b)=>b-a).indexOf(+t.total)+1;
 return n>0&&n<=3?prize(n,true).replaceAll("ice"+n+"m","ice"+n+"m"+t.id+"a"):"";
}
