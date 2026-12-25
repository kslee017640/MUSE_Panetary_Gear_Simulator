// Generate static refraction fields once. The browser samples the LIVE backdrop,
// including moving labels, without reading the simulator's canvases or chart data.
(()=>{
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const fields=[['cap72',112,48,22,8],['rail72',344,54,23,9],['panel72',354,520,24,13],['travel72',100,52,25,10]];
 function gpu(canvas){
   const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});
   if(!gl)return;
   const program=gl.createProgram();
   function shader(type,src){
     const s=gl.createShader(type);
     gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s);
     gl.attachShader(program,s);gl.deleteShader(s);
   }
   shader(gl.VERTEX_SHADER,`void main(){
     gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
   }`);
   shader(gl.FRAGMENT_SHADER,`precision highp float;
     uniform vec4 shape;
     out vec4 color;
     void main(){
       vec2 p=(gl_FragCoord.xy-.5*shape.xy)*vec2(1.,-1.);
       vec2 q=abs(p)-.5*shape.xy+shape.z;
       vec2 a=max(q,vec2(0.));
       float d=shape.z-length(a)-min(max(q.x,q.y),0.);
       vec2 normal=sign(p)*a/max(.001,length(a));
       float edge=1.-smoothstep(0.,shape.w,d);
       float strength=edge*(.58+.42*sin(3.14159*clamp(d/shape.w,0.,1.)));
       color=vec4(.5-.49*normal*strength,0.,1.);
     }`);
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
   gl.useProgram(program);
   const shape=gl.getUniformLocation(program,'shape');
   return (w,h,r,b)=>{
     canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);
     gl.uniform4f(shape,w,h,r,b);gl.drawArrays(gl.TRIANGLES,0,3);
     if(gl.isContextLost())throw Error('lens context lost');
     return canvas.toDataURL();
   };
 }
 function cpu(w,h,r,b){
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h);
   for(let i=0;i<w*h;i++){
     const x=i%w+.5-w/2,y=Math.floor(i/w)+.5-h/2;
     const a=Math.max(0,Math.abs(x)-w/2+r),c=Math.max(0,Math.abs(y)-h/2+r);
     const len=Math.hypot(a,c),t=Math.max(0,Math.min(1,(r-len)/b));
     const power=125*(1-t*t*(3-2*t))*(.58+.42*Math.sin(Math.PI*t))/Math.max(.001,len);
     img.data[4*i]=127.5-power*a*Math.sign(x);img.data[4*i+1]=127.5-power*c*Math.sign(y);
     img.data[4*i+3]=255;
   }
   ctx.putImageData(img,0,0);return canvas.toDataURL();
 }
 if(CSS.supports('backdrop-filter','url("#cap72")')&&/Chrome|Chromium/.test(navigator.userAgent)){
   const defs=document.createElementNS('http://www.w3.org/2000/svg','svg');
   defs.setAttribute('aria-hidden','true');
   defs.style.cssText='position:fixed;width:0;height:0;pointer-events:none';
   let render;
   try{render=gpu(document.createElement('canvas'))}catch{}
   defs.innerHTML='<defs>'+fields.map(([id,w,h,r,b])=>{
     let map;
     if(render)try{map=render(w,h,r,b)}catch{render=null}
     return `<filter id="${id}" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
       <feImage href="${map||cpu(w,h,r,b)}" preserveAspectRatio="none" result="map"/>
       <feDisplacementMap in="SourceGraphic" in2="map" scale="${b*2.2}" xChannelSelector="R" yChannelSelector="G"/>
     </filter>`;
   }).join('')+'</defs>';
   document.body.append(defs);
   document.documentElement.classList.add('bend72',render?'gpu72':'cpu72');
 }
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
 const group='#plans73,.nvHead,.tab-bar,.gear-overlay,.view-seg,.homeNav,.cxNav,#nvLab nav,#drive70 nav,.nvBar,.cxBar';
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
 // Put the travelling lens ABOVE the controls, outside their backdrop roots.
 let lens,pressed,under;
 function remove(){under?.classList.remove("moving72");under=null;lens?.remove();lens=null;pressed=null}
 function create(target,rect){
   remove();
   const el=document.createElement('div');
   el.className='travel72';el.setAttribute('aria-hidden','true');
   Object.assign(el.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
   (target.closest('dialog')||document.body).append(el);
   if(target.matches(on)){under=target;under.classList.add('moving72')}
   lens=el;
   return el;
 }
 const rails='.view-seg,.tab-bar,#plans73,.gear-overlay,.homeNav,#drive70 nav,.cxBar,.cxNav,.nvBar';
 let swipe=null,blockClick=false,committing=false;
 function stopSwipe(){
   swipe=null;
   if(pressed)remove();
 }
 document.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   blockClick=false;stopSwipe();
   const target=e.target.closest?.('button'),bar=target?.closest(group);
   if(!bar||target.disabled)return;
   const rect=target.getBoundingClientRect();
   if(bar.matches(rails)&&target.matches('[aria-selected],[aria-pressed]')){
     const items=[...bar.querySelectorAll('button:is([aria-selected],[aria-pressed]):not(:disabled)')]
       .map(btn=>({btn,r:btn.getBoundingClientRect()}))
       .filter(({r})=>r.width&&Math.abs(r.top-rect.top)<rect.height*.5)
       .sort((a,b)=>a.r.left-b.r.left);
     if(items.length>1)swipe={id:e.pointerId,target,items,rect,x:e.clientX,y:e.clientY,bar};
   }
   if(reduced.matches)return;
   const el=create(target,rect);
   pressed=target;
   el.style.transformOrigin=(e.clientX-rect.x)+'px '+(e.clientY-rect.y)+'px';
   el.animate([{transform:'scale(.5)',opacity:.15},{transform:'scale(1.06)',opacity:1}],{duration:220,easing:'cubic-bezier(.22,1.35,.36,1)',fill:'forwards'});
 },true);
 function slide(e){
   const s=swipe;
   if(!s||s.id!==e.pointerId)return;
   const dx=e.clientX-s.x,dy=e.clientY-s.y;
   if(!s.drag){
     if(Math.abs(dy)>7&&Math.abs(dy)>Math.abs(dx)){stopSwipe();return}
     if(Math.abs(dx)<6)return;
     s.drag=true;
     s.target.setPointerCapture(e.pointerId);
     const current=s.bar.querySelector(on);
     if(!reduced.matches){
       create(current||s.target,s.rect);
       pressed=s.target;
       lens.style.transformOrigin='center';
       lens.classList.add('drag73');
     }
   }
   const center=r=>r.left+r.width/2;
   const x=Math.max(center(s.items[0].r),Math.min(center(s.items.at(-1).r),e.clientX));
   s.choice=s.items.reduce((a,b)=>Math.abs(center(b.r)-x)<Math.abs(center(a.r)-x)?b:a);
   if(lens&&pressed){
     lens.style.left=(x-s.rect.width/2)+'px';
     lens.style.transform='scale(1.07,1.12)';
   }
 }
 document.addEventListener('pointermove',slide,true);
 document.addEventListener('pointerup',e=>{
   const s=swipe;
   if(!s){if(pressed)remove();return}
   if(e.pointerId!==s.id)return;
   if(!s.drag){stopSwipe();return}
   slide(e);
   const {btn,r}=s.choice,from=lens?.getBoundingClientRect();
   blockClick=true;stopSwipe();
   if(Math.abs(e.clientY-s.y)>s.rect.height*1.3||!btn.isConnected)return;
   committing=true;
   try{btn.click()}finally{committing=false}
   if(!from||!btn.isConnected||!btn.matches(on))return;
   const dest=btn.getBoundingClientRect();
   if(!dest.width||Math.abs(dest.y-r.y)>r.height)return;
   const el=create(btn,dest);
   el.style.transformOrigin='center';
   el.animate([{transform:'translateX('+(from.left+from.width/2-dest.left-dest.width/2)+'px) scale(1.07,1.12)'},{transform:'none'}],
     {duration:235,easing:'cubic-bezier(.22,1.35,.36,1)'}).onfinish=()=>{if(lens===el)remove()};
 },true);
 window.addEventListener('click',e=>{
   if(blockClick&&e.isTrusted&&e.detail){e.preventDefault();e.stopImmediatePropagation();blockClick=false}
 },true);
 document.addEventListener('pointercancel',stopSwipe,true);
 document.addEventListener('scroll',stopSwipe,true);
 window.addEventListener('blur',()=>{stopSwipe();remove()});
 document.addEventListener('close',()=>{stopSwipe();remove()},true);
 function before(e){
   if(committing){force=true;schedule();return}
   if(reduced.matches)return;
   const target=e.target.closest?.('button'),bar=target?.closest(group);
   const previous=bar?.querySelector(on);
   if(previous&&target!==previous){
     const a=previous.getBoundingClientRect();
     requestAnimationFrame(()=>{
       const active=bar.isConnected?bar.querySelector(on):document.elementFromPoint(e.clientX,e.clientY)?.closest(group)?.querySelector(on);
       if(!active||!a.width||active===previous||pressed)return;
       const b=active.getBoundingClientRect();
       if(!b.width||Math.abs(a.top-b.top)>100)return;
       const el=create(active,b);
       const anim=el.animate([
         {transform:'translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px) scale('+(a.width/b.width)+',1)',opacity:.9},
         {transform:'translate(0,0) scale(1.04,1.03)',opacity:1,offset:.8},
         {transform:'none',opacity:0}
       ],{duration:480,easing:'cubic-bezier(.22,1.35,.36,1)'});
       anim.onfinish=()=>{if(lens===el)remove()};
     });
     force=true;
   }
   schedule();
 }
 document.addEventListener('click',before,true);
 document.addEventListener('change',schedule,true);
 document.addEventListener('input',schedule,true);
 new MutationObserver(records=>{
   if(records.some(r=>r.target.nodeType===1&&r.target.matches(nums+',#info70,.stat,.cxMetrics,.nvStats')))schedule()
 }).observe(document.body,{subtree:true,childList:true});
 schedule();
})();
