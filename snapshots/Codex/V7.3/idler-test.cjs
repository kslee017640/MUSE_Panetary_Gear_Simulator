const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('Codex_FWD_V7.3.html','utf8');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:1440,height:1050},offline:true});
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.setDefaultTimeout(60000);
 p.on('dialog',d=>d.accept());
 await p.setContent(html);
 await p.click("[data-home=form]");
 const click=sel=>p.locator('#cxLab '+sel).first().click();
 const read=()=>p.evaluate(()=>window.cxFwd.pack().results[0].outputs);
 await click('[data-action=fgr3759]');
 const values=await p.evaluate(()=>window.cxFwd.snapshot().plans[0].values);
 assert.equal(values.g,3.14*3.759);
 await p.locator('#cxLab details:has([data-action=demo])').evaluate(e=>e.open=true);
 await click('[data-action=demo]');
 await click('[data-step="1"]');
 const a=await read();
 console.log(a.idler,a.gp,a.A,a.axial.fail);
 assert.equal(a.xy.length,6);assert.equal(a.slip.length,4);
 assert.equal(a.axial.contact.length,4);
 assert.ok(Math.abs(a.idler.pi*a.idler.im-a.gp)<1e-10);
 assert.ok(Math.abs(a.A-a.idler.piMm-a.idler.imMm)<1e-8);
 await p.locator('#cxResult div:has(> svg[aria-label^="P3에서"])').first().screenshot({path:'/tmp/idler68.png'});
 await p.fill('#cx_I','32');
 const b2=await read();
 assert.equal(b2.G,a.G);assert.equal(b2.gp,a.gp);assert.ok(b2.A<a.A);
 assert.ok(Math.abs(b2.idler.rpm)>Math.abs(a.idler.rpm));
 await p.fill('#cx_I','');
 assert.equal((await read()).xy.length,5);
 await p.evaluate(()=>{
   const legacy=JSON.parse(JSON.stringify(window.cxFwd.snapshot()));
   for(const plan of legacy.plans)for(const k of ['I','fwI','zI','pkI']){
     delete plan.values[k];delete plan.status[k];
   }
   window.cxFwd.load(window.cxFwd.validate(legacy));
 });
 assert.equal((await read()).idler,null);
 await p.fill('#cx_I','36');
 await p.setViewportSize({width:390,height:1024});
 assert.ok(await p.locator('#cxLab').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 for(const i of [2,3,4,5,6])await click('[data-step="'+i+'"]');
 await click('[data-step="5"]');
 assert.match(await p.innerText('#cxResult'),/P–I/);assert.match(await p.innerText('#cxResult'),/I–M/);
 assert.deepEqual(errors,[]);console.log('PASS FWD idler');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1});
