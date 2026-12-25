// Presentation only. Never replace a calculated value or a control.
(()=>{
 // Displace the backdrop only. The field is neutral over the middle of
 // the lens and bends the four edges inwards. Text stays on a flat plane.
 if(CSS.supports('backdrop-filter','url("#rim71") blur(18px) saturate(210%)') && /Chrom(e|ium)/.test(navigator.userAgent)){
   const ns='http://www.w3.org/2000/svg';
   const defs=document.createElementNS(ns,'svg');
   defs.setAttribute('aria-hidden','true');
   defs.style.cssText='position:fixed;width:0;height:0;pointer-events:none';
   const field=`<svg xmlns="${ns}" width="320" height="80" viewBox="0 0 320 80" preserveAspectRatio="none">
    <defs><linearGradient id="x"><stop stop-color="#ff0000"/><stop offset=".05" stop-color="#800000"/><stop offset=".95" stop-color="#800000"/><stop offset="1" stop-color="#000000"/></linearGradient>
    <linearGradient id="y" x2="0" y2="1"><stop stop-color="#00ff00"/><stop offset=".22" stop-color="#008000"/><stop offset=".78" stop-color="#008000"/><stop offset="1" stop-color="#000000"/></linearGradient></defs>
    <rect width="320" height="80" fill="url(#x)"/><rect width="320" height="80" style="mix-blend-mode:screen" fill="url(#y)"/></svg>`;
   defs.innerHTML=`<defs><filter id="rim71" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
     <feImage href="data:image/svg+xml;base64,${btoa(field)}" preserveAspectRatio="none" result="map"/>
     <feDisplacementMap in="SourceGraphic" in2="map" scale="17" xChannelSelector="R" yChannelSelector="G"/>
   </filter></defs>`;
   document.body.append(defs);
   document.documentElement.classList.add('bend71');
 }
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const surface='.card,.view-seg,.tab-bar,.gear-overlay,.stat,.cxSection,.cxMetrics>div,.nvStats>div,.nvRail section,.nvResults>section,#info70,#modeMenu summary,#basis69,.playback button,.homeNav button,#open70,button[aria-pressed],button[aria-selected],#drive70 button';
 let hot,point,frame;
 function clear(){
   if(hot){hot.style.removeProperty('--gx');hot.style.removeProperty('--gy');hot=null}
 }
 function shine(){
   frame=0;
   const el=point.target.closest?.(surface);
   if(el!==hot)clear();
   if(!el||reduced.matches)return;
   hot=el;
   const rect=el.getBoundingClientRect();
   el.style.setProperty('--gx',Math.round(point.clientX-rect.left)+'px');
   el.style.setProperty('--gy',Math.round(point.clientY-rect.top)+'px');
 }
 for(const type of ['pointermove','pointerdown'])document.addEventListener(type,e=>{
   point=e;if(!frame)frame=requestAnimationFrame(shine);
 },{passive:true});
 document.addEventListener('pointerleave',clear);
 document.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')setTimeout(clear,250)});
 const group='.nvHead,.tab-bar,.gear-overlay,.view-seg,.homeNav,.cxNav,#nvLab nav,#drive70 nav,.nvBar,.cxBar';
 const on='button[aria-selected=true],button[aria-pressed=true]';
 const nums='.stat .v,.cxMetrics strong,.nvStats b,.nvStats strong,#info70 .nums b,.preset span';
 const last=new Map();
 let pending=0,force=false;
 function roll(){
   pending=0;
   if(reduced.matches)return;
   document.querySelectorAll(nums).forEach((el,i)=>{
     const value=el.textContent.trim();
     if(!/\d/.test(value)||!el.getClientRects().length)return;
     const key=el.id||i;
     if((force||last.get(key)!==value)&&el.getBoundingClientRect().top<innerHeight){
       el.animate([{translate:'0 .38em',opacity:.8},{translate:'0 -.06em',opacity:1,offset:.76},{translate:'0 0'}],{duration:315,easing:'ease-out'});
     }
     last.set(key,value);
   });
   force=false;
 }
 function schedule(){if(!pending)pending=requestAnimationFrame(roll)}
 function before(e){
   if(reduced.matches)return;
   const target=e.target.closest?.('button'),bar=target?.closest(group);
   const previous=bar?.querySelector(on);
   if(previous&&target!==previous){
     const a=previous.getBoundingClientRect();
     requestAnimationFrame(()=>{
       const active=bar.isConnected?bar.querySelector(on):document.elementFromPoint(e.clientX,e.clientY)?.closest(group)?.querySelector(on);
       if(!active||!a.width||active===previous)return;
       const b=active.getBoundingClientRect();
       if(!b.width||Math.abs(a.top-b.top)>100)return;
       active.style.setProperty('--slide-x',a.left-b.left+'px');
       active.style.setProperty('--slide-y',a.top-b.top+'px');
       active.style.setProperty('--slide-w',a.width/b.width);
       active.classList.add('arrival71');
     });
     force=true;
   }
   schedule();
 }
 document.addEventListener('click',before,true);
 document.addEventListener('animationend',e=>{if(e.animationName==='float71')e.target.classList.remove('arrival71')});
 document.addEventListener('change',schedule,true);
 document.addEventListener('input',schedule,true);
 new MutationObserver(records=>{
   if(records.some(r=>r.target.nodeType===1&&r.target.matches(nums+',#info70,.stat,.cxMetrics,.nvStats')))schedule()
 }).observe(document.body,{subtree:true,childList:true});
 schedule();
})();
