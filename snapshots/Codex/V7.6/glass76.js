// Generate static refraction fields once. The browser samples the LIVE backdrop,
// including moving labels, without reading the simulator's canvases or chart data.
(()=>{
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const fields=[['cap72',112,48,22,8],['rail72',344,54,23,9],['panel72',354,520,24,13],['travel72',100,52,25,10],['drag75',100,52,18,4]];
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
       <feDisplacementMap in="SourceGraphic" in2="map" scale="${id==='drag75'?2.5:b*2.2}" xChannelSelector="R" yChannelSelector="G"/>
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
   if(!el||reduced.matches||swipe?.drag)return;
   hot=el;
   const rect=el.getBoundingClientRect();
   el.style.setProperty('--gx',Math.round(point.clientX-rect.left)+'px');
   el.style.setProperty('--gy',Math.round(point.clientY-rect.top)+'px');
 }
 for(const type of ['pointermove','pointerdown'])document.addEventListener(type,e=>{
   if(swipe||reduced.matches)return;point=e;if(!frame)frame=requestAnimationFrame(shine);
 },{passive:true});
 document.addEventListener('pointerleave',clear);
 document.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')setTimeout(clear,250)});
 const group='.mode-seg,#plans73,.nvHead,.tab-bar,.gear-overlay,.view-seg,.homeNav,.cxNav,#nvLab nav,#drive70 nav,.nvBar,.cxBar';
 const on='button[aria-selected=true],button[aria-pressed=true]';
 const nums='.stat .v,.cxMetrics strong,.nvStats b,.nvStats strong,#info70 .nums b,.preset span';
 const last=new WeakMap();
 let pending=0;
 function roll(){
   pending=0;
   if(reduced.matches)return;
   document.querySelectorAll(nums).forEach(el=>{
     const value=el.textContent.trim();
     if(!/\d/.test(value)||last.get(el)===value)return;
     const box=el.getBoundingClientRect();
     if(box.width&&box.bottom>0&&box.top<innerHeight){
       el.animate([{translate:'0 .38em',opacity:.8},{translate:'0 -.06em',opacity:1,offset:.76},{translate:'0 0'}],{duration:315,easing:'ease-out'});
     }
     last.set(el,value);
   });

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
 const rails='.mode-seg,.view-seg,.tab-bar,#plans73,.gear-overlay,.homeNav,#drive70 nav,#nvLab nav,.cxBar,.cxNav,.nvBar';
 const center=r=>r.left+r.width/2;
 const closest=(items,x)=>items.reduce((a,b)=>Math.abs(center(b.r)-x)<Math.abs(center(a.r)-x)?b:a);
 let swipe=null,blockClick=false,committing=false;
 function stopSwipe(){
   if(swipe?.frame)cancelAnimationFrame(swipe.frame);
   if(swipe)for(const {btn} of swipe.items){
     btn.style.removeProperty('--zoom75');
     btn.classList.remove('zoom75');
   }
   swipe=null;
   if(pressed)remove();
 }
 document.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   blockClick=false;stopSwipe();
   const bar=e.target.closest?.(group);
   if(!bar)return;
   const hit=e.target.closest('button');
   if(hit?.matches(".mode-help")||hit?.disabled||(!hit&&e.target!==bar))return;
   let target=hit;
   if(bar.matches(rails)&&(!hit||hit.matches('[aria-selected],[aria-pressed]'))){
     const items=[...bar.querySelectorAll('button:is([aria-selected],[aria-pressed]):not(:disabled)')]
       .filter(btn=>btn.closest(group)===bar&&(!hit||btn.dataset.key===hit.dataset.key))
       .map(btn=>({btn,r:btn.getBoundingClientRect()}))
       .filter(({r})=>r.width&&e.clientY>=r.top-4&&e.clientY<=r.bottom+4)
       .sort((a,b)=>a.r.left-b.r.left);
     if(items.length>1&&(hit||!bar.matches('.cxBar,.nvBar'))){
       target=hit||closest(items,e.clientX).btn;
       swipe={id:e.pointerId,target,items,rect:target.getBoundingClientRect(),x:e.clientX,y:e.clientY,bar};
     }
   }
   if(!target||reduced.matches)return;
   const rect=target.getBoundingClientRect();
   const el=create(target,rect);
   pressed=target;
   el.style.transformOrigin=(e.clientX-rect.x)+'px '+(e.clientY-rect.y)+'px';
   el.animate([{transform:'scale(.96)',opacity:.65},{transform:'scale(1.06)',opacity:1}],{duration:155,easing:'cubic-bezier(.22,1.35,.36,1)',fill:'forwards'});
 },true);
 function slide(e){
   const s=swipe;
   if(!s||s.id!==e.pointerId)return;
   const dx=e.clientX-s.x,dy=e.clientY-s.y;
   if(!s.drag){
     if(Math.abs(dy)>6&&Math.abs(dy)>Math.abs(dx)){stopSwipe();return}
     if(Math.abs(dx)<4)return;
     s.drag=true;
     if(!s.bar.isConnected){stopSwipe();return}
     s.bar.setPointerCapture(e.pointerId);
     if(!reduced.matches){
       // Reuse the press layer instead of allocating another filtered surface.
       lens.getAnimations().forEach(a=>a.cancel());
       under?.classList.remove('moving72');
       under=s.bar.querySelector(on);
       under?.classList.add('moving72');
       pressed=s.target;
       lens.style.transformOrigin='center';
       lens.classList.add('drag73');
       for(const {btn} of s.items)btn.classList.add('zoom75');
     }
   }
   const x=Math.max(center(s.items[0].r),Math.min(center(s.items.at(-1).r),e.clientX));
   s.choice=closest(s.items,x);
   s.xNow=x;
   if(lens&&pressed&&!s.frame)s.frame=requestAnimationFrame(()=>paint(s));
 }
 function paint(s){
   s.frame=0;
   if(s!==swipe||!lens)return;
   const x=s.xNow;
   // Use original layout boxes throughout. Animated glyphs cannot move the hit targets.
   let width=0,sum=0;
   for(const {btn,r} of s.items){
     const d=Math.min(1,Math.abs(center(r)-x)/r.width);
     const weight=.5+.5*Math.cos(Math.PI*d);
     width+=weight*r.width;sum+=weight;
     const zoom=(1+weight*(r.width < 60 ? .19 : .14)).toFixed(3);
     if(btn.style.getPropertyValue('--zoom75')!==zoom)btn.style.setProperty('--zoom75',zoom);
   }
   const w=sum?width/sum:s.choice.r.width;
   lens.style.transform='translateX('+(x-center(s.rect))+'px) scale('+(1.085*w/s.rect.width)+',1.16)';
 }
 document.addEventListener('pointermove',slide,true);
 document.addEventListener('pointerup',e=>{
   const s=swipe;
   if(!s){if(pressed)remove();return}
   if(e.pointerId!==s.id)return;
   if(!s.drag){stopSwipe();return}
   slide(e);
   const {btn,r}=s.choice,from=lens?{left:s.xNow-r.width*.54,width:r.width*1.08}:null;
   blockClick=true;stopSwipe();
   if(Math.abs(e.clientY-s.y)>s.rect.height*1.3||!btn.isConnected)return;
   committing=true;
   try{btn.click()}finally{committing=false}
   if(!from||s.bar.matches('.mode-seg'))return;
   // Some tabs rebuild the row on selection.
   const active=btn.isConnected?btn:document.elementFromPoint(center(r),r.top+r.height/2)?.closest('button');
   if(!active?.matches(on))return;
   const dest=active.getBoundingClientRect();
   if(!dest.width||Math.abs(dest.y-r.y)>r.height)return;
   const el=create(active,dest),dx=center(from)-center(dest);
   el.style.transformOrigin='center';
   const timing={duration:265,easing:'ease-out'};
   active.animate([{scale:'1.14'},{scale:'.98',offset:.42},{scale:'1.04',offset:.68},{scale:'1'}],timing);
   el.animate([
     {transform:'translateX('+dx+'px) scale('+(from.width/dest.width)+',1.16)'},
     {transform:'translateX('+(-dx*.12)+'px) scale(1.09,.93)',offset:.42},
     {transform:'translateX('+(dx*.04)+'px) scale(.98,1.06)',offset:.69},
     {transform:'none'}
   ],timing).onfinish=()=>{if(lens===el)remove()};
 },true);
 window.addEventListener('click',e=>{
   if(blockClick&&e.isTrusted&&e.detail){e.preventDefault();e.stopImmediatePropagation();blockClick=false}
 },true);
 document.addEventListener('pointercancel',stopSwipe,true);
 document.addEventListener('scroll',stopSwipe,true);
 window.addEventListener('blur',()=>{stopSwipe();remove()});
 document.addEventListener('close',()=>{stopSwipe();remove()},true);
 function before(e){
   if(!reduced.matches&&e.target.closest?.('.mode-main')){
     const title=document.querySelector('#modeMenu summary');
     title.animate([{transform:'scale(.97)',boxShadow:'inset 0 2px 2px #ffffff88'},
       {transform:'scale(1.015)',offset:.55},{transform:'none',boxShadow:'inset 0 0 0 transparent'}],
       {duration:240,easing:'ease-out'});
   }
   if(committing){schedule();return}
   if(reduced.matches)return;
   const target=e.target.closest?.('button'),bar=target?.closest(group);
   const previous=bar?.querySelector(on);
   if(previous&&target!==previous&&!bar.matches('.mode-seg')){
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
       ],{duration:290,easing:'cubic-bezier(.22,1.35,.36,1)'});
       anim.onfinish=()=>{if(lens===el)remove()};
     });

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
