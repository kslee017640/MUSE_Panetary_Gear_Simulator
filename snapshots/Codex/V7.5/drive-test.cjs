const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},offline:true,isMobile:true,hasTouch:true});
 p.setDefaultTimeout(30000);
 const errors=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.setContent(fs.readFileSync('Codex_FWD_V7.5.html','utf8'));
 const tap=async s=>{const l=p.locator(s);if(!s.includes("hit70"))return l.tap();const r=await l.boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)},info=()=>p.innerText('#info70');
 await tap('#open70');
 const axes=await p.evaluate(()=>["T","O"].map(k=>document.querySelector('[data-node="'+k+'"] .hit70').getBoundingClientRect()).map(r=>r.x+r.width/2));assert.ok(Math.abs(axes[0]-axes[1])<0.1);
 await p.screenshot({path:'/tmp/drive71.png'});
 for(const w of [320,360,390,1440]){
   await p.setViewportSize({width:w,height:844});
   assert.equal(await p.evaluate(()=>Math.max(...[document.documentElement,document.querySelector('#drive70')].map(e=>e.scrollWidth-e.clientWidth))),0)
 }
 await p.setViewportSize({width:390,height:844});
 for(const k of 'PIMTOD'){
   await tap('[data-node="'+k+'"] .hit70');console.log(k,(await info()).replaceAll('\n',' '));
   assert.ok((await info()).startsWith(k+' '));
 }
 await tap('[data-stage="3"]');await tap('[data-node="A"]');
 assert.match(await info(),/0 \/ 0/);
 const detail=await info();await tap("#depth71");assert.equal(await p.getAttribute("#depth71","aria-pressed"),"false");assert.equal(await info(),detail);await tap("#depth71");assert.equal(await info(),detail);
 await tap('#more70');await tap('#less70');
 const spin=()=>p.getAttribute('#spin70M','transform');
 if(await p.innerText('#play70')==='재생')await tap('#play70');
 const a=await spin();await p.waitForTimeout(300);assert.notEqual(a,await spin());
 await tap('#play70');const z=await spin();await p.waitForTimeout(200);assert.equal(z,await spin());
 await tap('#exit70');
 await p.evaluate(()=>{const f=window.cxFwd,s=structuredClone(f.snapshot());
 const q=s.plans[1];delete q.values.I;delete q.status.I;Object.assign(q.values,{M:60,P:20,tp:50});Object.assign(q.status,{M:1,P:1,tp:1});f.load(f.validate(s))});
 await tap('#open70');await tap('[data-stage="3"]');await tap('#drive70 [data-plan="1"]');
 assert.equal(await p.locator('#spin70I').count(),0);
 await tap('[data-node="P"] .hit70');assert.match(await info(),/3.000배/);
 await tap('#drive70 [data-plan="2"]');assert.equal(await p.locator('#spin70I').count(),1);
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.log(e.stack.slice(0,600));process.exitCode=1});
