(()=>{
 const script=document.currentScript,mode=script.dataset.orb,body=document.body;
 if(!body||document.getElementById('academy-orb'))return;
 const layer=document.createElement('div');
 layer.id='academy-orb';layer.setAttribute('role','status');layer.dir='rtl';
 layer.style.cssText='position:fixed;inset:0;z-index:2147483646;visibility:visible;display:grid;place-content:center;justify-items:center;gap:12px;font:600 15px/1.8 "Pinar VF",Tahoma,sans-serif;pointer-events:none';
 const dark=document.documentElement.dataset.academyTheme==='dark'||document.documentElement.dataset.theme==='dark'||(!document.documentElement.dataset.academyTheme&&matchMedia('(prefers-color-scheme:dark)').matches);
 layer.style.background=dark?'radial-gradient(circle,#113f40,#082230 70%)':'radial-gradient(circle,#fcfffd,#dcf4ee 76%)';
 layer.style.color=dark?'#d8fff5':'#104e46';
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 canvas.setAttribute('aria-hidden','true');canvas.style.cssText='width:164px;height:164px;display:block';
 canvas.width=canvas.height=164*Math.min(2,devicePixelRatio||1);
 ctx.scale(canvas.width/164,canvas.height/164);ctx.translate(82,82);
 const label=document.createElement('div');
 label.textContent=script.dataset.label||'در حال بارگذاری…';
 layer.append(canvas,label);
 const points=Array.from({length:1050},(_,i)=>{
 const y=1-2*(i+.5)/1050,r=Math.sqrt(1-y*y),a=i*2.39996323;
 return [r*Math.cos(a),y,r*Math.sin(a),a];
 });
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 let frame=0,last=-100,expired=false,timeout;
 function draw(now){
 if(!layer.isConnected)return;
 if(!still.matches)frame=requestAnimationFrame(draw);
 if(now-last<32)return;last=now;
 ctx.clearRect(-83,-83,166,166);
 const t=now*.001,c=Math.cos(t*.68),s=Math.sin(t*.68);
 for(const [x,y,z,a] of points){
 const u=x*c-z*s,v=x*s+z*c;
 const radius=54+4*Math.sin(3*t+y*6)+3*Math.sin(a*4+t*2)+3*Math.sin(t*1.6);
 const depth=(v+1)*.5;
 ctx.globalAlpha=.16+.82*depth;
 ctx.fillStyle=dark?(y<0?'#62f4d0':'#36cdc7'):(y<0?'#009d90':'#055a63');
 ctx.beginPath();ctx.arc(u*radius,(y*.94+v*.34)*radius,.55+depth*.95,0,Math.PI*2);ctx.fill();
 }
 }
 function close(){cancelAnimationFrame(frame);clearTimeout(timeout);layer.remove()}
 function sync(){
 if(expired)return;
 const active=mode==='home'?document.documentElement.hasAttribute('data-checking'):
 mode==='login'?document.getElementById('go')?.disabled&&!document.getElementById('login')?.hidden:
 mode==='video'?document.querySelector('#videoApp:not([hidden]) .initial-loader'):
 document.querySelector('[data-orb-wait]');
 if(!active){close();if(mode==='wait'&&document.readyState!=='loading')observer.disconnect();return}
 if(layer.isConnected)return;
 body.append(layer);draw(performance.now());
 timeout=setTimeout(()=>{expired=true;close()},45000);
 }
 const observer=new MutationObserver(sync);
 observer.observe(body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','hidden','data-orb-wait']});
 if(mode==='home')observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-checking']});
 window.addEventListener('pagehide',()=>{observer.disconnect();close()},{once:true});
 window.addEventListener('pageshow',e=>{if(e.persisted){expired=false;sync();if(mode==='home')observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-checking']});else observer.observe(body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','hidden']})}});
 sync();
})();