const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('Codex_FWD_V6.8.html','utf8');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:412,height:900},offline:true});
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.setDefaultTimeout(45000);
 await p.setViewportSize({width:1440,height:1000});
 p.on('dialog',d=>d.accept());
 const save=async sel=>{
   const [dl]=await Promise.all([p.waitForEvent('download'),p.locator(sel).first().evaluate(e=>e.click())]);
   return JSON.parse(fs.readFileSync(await dl.path(),'utf8'));
 };
 const load=async data=>{
   await p.evaluate(()=>document.getElementById('q68msg').textContent='');
   await p.setInputFiles('#specImportFile',{name:'design.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
   await p.waitForFunction(()=>document.getElementById('q68msg').textContent.length>0);
   const msg=await p.innerText('#q68msg');console.log(msg);return msg;
 };
 await p.setContent(fs.readFileSync('../V6.7/Codex_FWD_V6.7.html','utf8'));
 const old=await save('#specExportBtn');console.log(old.version,old.mode,old.gear);
 await p.goto('about:blank');await p.setContent(html);await p.click('#tabBtnOpt');
 await p.click('[data-v24-act=hev3759]');await p.click('#q68run');
 await p.evaluate(()=>{const f=window.cxFwd.snapshot();f.plans[1].note='대안 B';f.active=1;window.cxFwd.load(f)});
 await p.fill('#q68name','견인 A');
 const d=await save('[data-save68="1"]');
 assert.equal(d.design.selected,1);
 assert.equal(d.design.candidates.length,3);
 assert.match(await load(old),/완료/);
 assert.equal(await p.locator('[data-save68]').count(),0);
 await p.evaluate(()=>window.cxFwd.reset());
 assert.match(await load(d),/완료/);
 assert.equal(await p.inputValue('#q68name'),'견인 A');
 assert.equal(await p.locator('.cmpMesh').count(),3);
 assert.equal(await p.locator('.pkgCard svg').count(),3);
 console.log('restored cards',await p.locator('[data-save68]').count());
 assert.equal(await p.inputValue('#lvSource'),'pick');
 assert.match(await p.innerText('#lvNumbers'),/1\.696/);
 const saved=await save('#q68save');
 assert.equal(saved.design.fwd.plans[1].note,'대안 B');
 assert.deepEqual(saved.design,d.design);
 assert.deepEqual(saved.v24.inp,d.v24.inp);
 assert.deepEqual(saved.teeth,d.teeth);
 assert.match(await load({...d,version:99}),/실패/);
 assert.match(await load({...d,design:{...d.design,schema:2}}),/실패/);
 assert.match(await load({...d,design:{...d.design,selected:42}}),/실패/);
 assert.equal(await p.inputValue('#q68name'),'견인 A');
 assert.equal(await p.locator('.cmpMesh').count(),3);
 assert.equal(await p.locator('.pkgCard svg').count(),3);
 assert.match(await load(d.design.fwd),/완료/);
 console.log('restored cards',await p.locator('[data-save68]').count());
 assert.equal(await p.inputValue('#lvSource'),'pick');
 await p.setViewportSize({width:390,height:1100});
 assert.ok(await p.locator('#quick68').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 assert.deepEqual(errors,[]);console.log('PASS JSON compatibility');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1});
