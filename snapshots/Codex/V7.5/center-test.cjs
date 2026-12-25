const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright'),{PNG}=require('pngjs');
const lum=rgb=>rgb.slice(0,3).reduce((v,x,i)=>v+[.2126,.7152,.0722][i]*(x<=10?x/3294.6:((x/255+.055)/1.055)**2.4),0);
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:360,height:844},isMobile:true,hasTouch:true,offline:true});
 p.setDefaultTimeout(90000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.setContent(fs.readFileSync('Codex_FWD_V7.5.html','utf8'));
 await p.waitForFunction(()=>document.querySelector('#verifySummary')?.textContent.includes('FAIL'));
 await p.waitForFunction(()=>document.querySelectorAll("#cSvg g[transform*=rotate]").length>=10);
 for(const colorScheme of ['light','dark']){
  await p.emulateMedia({colorScheme});
  for(const width of [360,390,430,768]){
   await p.setViewportSize({width,height:844});
   await p.waitForTimeout(450);
   const result=await p.evaluate(()=>{
    const offsets=[];
    for(const el of document.querySelectorAll('#cPresets button,#plans73 button,#homeNav button,.view-seg button,#basis69,#cDirBtn,#open70,#cPlayBtn,.wrap>.tab-bar button')){
     const r=el.getBoundingClientRect();
     if(!r.width)continue;
     if(el.closest('.tab-bar')){
      const css=getComputedStyle(el);
      if(css.alignItems!=='center'||css.justifyContent!=='center')throw Error('Tab alignment');
      continue;
     }
     const range=document.createRange();
     range.selectNodeContents(el);
     const rects=[...range.getClientRects()].filter(x=>x.width&&x.height);
     if(!rects.length)throw Error(el.outerHTML);
     const mid=(a,b)=>(Math.min(...rects.map(x=>x[a]))+Math.max(...rects.map(x=>x[b]))-r[a]-r[b])/2;
     offsets.push([el.textContent.trim(),mid('left','right'),mid('top','bottom')]);
    }
    return {count:offsets.length,miss:offsets.filter(([,x,y])=>Math.abs(x)>1.5||Math.abs(y)>1.5),overflow:document.querySelector('.wrap').scrollWidth-document.querySelector('.wrap').clientWidth};
   });
   console.log(colorScheme,width,result);
   assert(result.count>=14);
   assert.deepEqual(result.miss,[]);
   assert.equal(result.overflow,0);
  }
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
