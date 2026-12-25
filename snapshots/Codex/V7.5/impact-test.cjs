const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('Codex_FWD_V7.5.html','utf8');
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
 await p.setContent(html);await p.click('#tabBtnOpt');
 await p.click('[data-v24-act=hev3759]');await p.click('#q68run');
 await p.click('#impact68 summary');
 await p.fill('#q68name','기준 A');
 await p.click('#impactSet');
 const read=()=>p.innerText('#impactOutput');
 assert.match(await read(),/수치 변경 0개/);
 const d=await save('#q68save');
 assert.ok(Math.abs(d.design.baseline.G-3.759)<1e-10);
 await p.selectOption('#impactPick','1');
 assert.match(await read(),/작은 외경/);
 assert.match(await read(),/수치 변경 [1-9]/);
 await p.setViewportSize({width:390,height:900});
 assert.ok(await p.locator('#impactOutput').evaluate(e=>e.scrollWidth<=e.clientWidth));
 const alt=await save('#q68save');
 assert.equal(alt.design.compareIndex,1);
 await p.setViewportSize({width:800,height:2400});
 await p.locator('#impact68').evaluate(e=>e.scrollIntoView({block:'center'}));
 await p.locator('#impact68').screenshot({path:'/tmp/impact68.png'});
 await p.setViewportSize({width:1440,height:1000});
 await p.click('[data-v24-act=hev3510]');await p.click('#q68run');
 assert.match(await read(),/-0.249/);
 await p.click('#impactClear');
 assert.match(await load(alt),/완료/);
 assert.equal(await p.inputValue('#impactPick'),'1');
 await p.selectOption('#impactPick','0');
 assert.match(await read(),/수치 변경 0개/);
 assert.deepEqual(errors,[]);console.log('PASS impact');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1});
