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
 await p.setContent(fs.readFileSync('Codex_FWD_V7.5.html','utf8'));
 await p.waitForFunction(()=>document.querySelectorAll("#cSvg g[transform*=rotate]").length>=10);
 await p.emulateMedia({colorScheme:'dark'});
 const c=await p.context().newCDPSession(p);
 const touch=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 for(const bar of ['#cPresets','.tab-bar','#plans73','.view-seg','#homeNav']){
   const track=p.locator(bar),next=track.locator('button').nth(1);
   const a=await track.boundingBox(),b=await next.boundingBox();
   const y=a.y+a.height/2,x=b.x+b.width/2;
   assert(await track.evaluate((el,y)=>document.elementFromPoint(el.getBoundingClientRect().x+1,y)===el,y),bar);
   await touch('touchStart',a.x+1,y);
   for(const pos of [x-b.width*.4,x]){
     await touch('touchMove',pos,y);
     await p.waitForFunction(x=>{const r=document.querySelector('.drag73')?.getBoundingClientRect();return r&&Math.abs(r.x+r.width/2-x)<2},pos,{timeout:3000});
     const r=await p.locator('.drag73').boundingBox();
     assert(r&&Math.abs(r.x+r.width/2-pos)<2,bar+' lens position');
   }
   const scaled=await next.boundingBox();
   assert(scaled.width>b.width*1.1,bar+' magnification');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),360);
   if(bar==='#cPresets')await p.screenshot({path:'/tmp/track75.png'});
   await c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
   assert.equal(await p.locator('.zoom75,.travel72').count(),0);
   console.log(bar,scaled.width/b.width);
 }
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,500));process.exitCode=1})
