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
 await p.setContent(fs.readFileSync('Codex_FWD_V7.3.html','utf8'));
 await p.waitForFunction(()=>document.querySelectorAll("#cSvg g[transform*=rotate]").length>=10);
 await p.emulateMedia({colorScheme:'dark'});
 const c=await p.context().newCDPSession(p);
 const touch=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 async function drag(bar,from,to,vertical=false){
   const list=p.locator(bar+' button'),first=list.nth(from),last=list.nth(to);
   await first.scrollIntoViewIfNeeded();
   const a=await first.boundingBox(),z=await last.boundingBox();
   const x=a.x+a.width/2,y=a.y+a.height/2,dx=vertical?0:z.x+z.width/2-x;
   await touch('touchStart',x,y);
   for(let i=1;i<=5;i++){
     await touch('touchMove',x+dx*i/5,y-(vertical?14*i:0));
     if(i===3&&!vertical){
      assert.equal(await p.locator('.drag73').count(),1);
      if(bar==='#cPresets')await p.screenshot({path:'/tmp/mid73.png'});
     }
   }
   await touch('touchEnd');
   await p.waitForTimeout(380);
   const sel=await (vertical?first:last).evaluate(el=>el.getAttribute('aria-pressed')||el.getAttribute('aria-selected'));
   console.log(bar,from,to,vertical,sel);
   assert.equal(sel,'true');
   assert.equal(await p.locator('.travel72').count(),0);
 }
 await drag('#cPresets',0,2);
 await drag('#cPresets',2,0);
 await drag('#plans73',0,2);
 await drag('#plans73',2,0);
 await drag('.tab-bar',0,2);
 await drag('.tab-bar',2,0);
 await drag('#cPresets',0,1,true);
 await p.locator('#cPresets button').nth(1).tap();
 assert.equal(await p.locator('#cPresets button').nth(1).getAttribute('aria-pressed'),'true');
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,500));process.exitCode=1})
