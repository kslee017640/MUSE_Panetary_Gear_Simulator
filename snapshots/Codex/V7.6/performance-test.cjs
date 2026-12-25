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
 await p.setContent(fs.readFileSync(process.argv[2]||'Codex_FWD_V7.6.html','utf8'));
 await p.waitForFunction(()=>document.querySelectorAll("#cSvg g[transform*=rotate]").length>=10);
 await p.emulateMedia({colorScheme:'dark'});
 const result=await p.evaluate(async()=>{
   const samples=[];
   for(const stage of [2,3,4,1,2,3,4,1]){
     await new Promise(requestAnimationFrame);
     const t=performance.now();
     document.querySelector('#cPresets [data-gear="'+stage+'"]').click();
     samples.push(Math.round(performance.now()-t));
     await new Promise(r=>setTimeout(r,550));
   }
   document.querySelector('.wrap').scrollTop=425;
   return samples;
 });
 await p.waitForTimeout(600);
 console.log(result,await p.evaluate(()=>{
   const b=document.querySelector('#cPresets [aria-pressed=true]');
   return [b.parentNode.className,b.dataset.gear,getComputedStyle(b).backgroundImage];
 }),errors);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
