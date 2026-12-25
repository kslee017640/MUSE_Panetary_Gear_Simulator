const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright'),{PNG}=require('pngjs');
const lum=rgb=>rgb.slice(0,3).reduce((v,x,i)=>v+[.2126,.7152,.0722][i]*(x<=10?x/3294.6:((x/255+.055)/1.055)**2.4),0);
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(process.env.NO_GPU?['--disable-webgl']:[])]});
 try{
 const p=await b.newPage({viewport:{width:360,height:844},isMobile:true,hasTouch:true,offline:true});
 p.setDefaultTimeout(90000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.setContent(fs.readFileSync('Codex_FWD_V7.6.html','utf8'));
 await p.waitForFunction(()=>document.querySelectorAll("#cSvg g[transform*=rotate]").length>=10);
 await p.emulateMedia({colorScheme:'dark'});
 const c=await p.context().newCDPSession(p);
 const touch=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 const active=async(sel,n)=>{
   const state=await p.locator(sel+' [aria-pressed=true]').evaluateAll(els=>els.map(el=>[el.dataset.gear||el.dataset.mode,getComputedStyle(el).backgroundImage!=='none']));
   assert.deepEqual(state,[[n,true]]);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),360);
 };
 const drag=async(a,z)=>{
   const r=await p.locator(a).boundingBox(),t=await p.locator(z).boundingBox();
   const x=r.x+r.width/2,y=r.y+r.height/2;
   await touch('touchStart',x,y);
   for(let i=1;i<=5;i++)await touch('touchMove',x+(t.x+t.width/2-x)*i/5,y);
   await p.waitForSelector('.drag73');
   await touch('touchEnd');
   await p.waitForTimeout(480);
 };
 for(const colorScheme of ['dark','light']){
   await p.emulateMedia({colorScheme});
   await p.locator('#modeMenu summary').tap();
   await active('.mode-seg','cst');
   await p.screenshot({path:'/tmp/menu76-'+colorScheme+'.png'});
   await drag('[data-mode=cst]','[data-mode=single]');
   await p.locator('#modeMenu summary').tap();
   await active('.mode-seg','single');
   await p.locator('[data-mode=cst]').tap();
   await p.evaluate(()=>document.querySelector('.wrap').scrollTop=500);
   await p.waitForSelector('body>#cPresets.gear-pinned');
   for(const n of ['4','1','3','2']){
     await p.locator('#cPresets [data-gear="'+n+'"]').tap();
     await p.waitForTimeout(450);
     await active('body>#cPresets',n);
   }
   await p.screenshot({path:'/tmp/pinned76-'+colorScheme+'.png'});
   await drag('#cPresets [data-gear="2"]','#cPresets [data-gear="4"]');
   await active('body>#cPresets','4');
   await p.evaluate(()=>document.querySelector('.wrap').scrollTop=0);
   await p.waitForSelector('#modeCst #cPresets');
   await active('#cPresets','4');
   assert.match(await p.locator('#hybGear').textContent(),/4단/);
   console.log(colorScheme,'PASS');
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1});
