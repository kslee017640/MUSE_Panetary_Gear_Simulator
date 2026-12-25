const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true});
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('dialog',d=>d.accept());
 p.setDefaultTimeout(45000);
 await p.setContent(fs.readFileSync('Codex_FWD_V7.3.html','utf8'));
 const read=()=>p.evaluate(()=>({
 z:window.gear69.read().z,
 shape:[...document.querySelectorAll('#cSet1Sun path')].map(x=>x.getAttribute('d')).join(),
 ratios:[...document.querySelectorAll('#cPresets span')].map(el=>parseFloat(el.textContent)),
 lever:document.querySelector('#leverCst').textContent,
 sch:['S1','R1','S2','R2'].map(k=>parseInt(document.getElementById('sch'+k+'T').textContent)),
 basis:document.getElementById('basis69').getAttribute('aria-label')
 }));
 const edit=async z=>{
   for(const [i,k] of ['S1','R1','S2','R2'].entries())await p.fill('#c'+k+'Teeth',String(z[i]));
   await p.click('#apply69');
   console.log(await p.innerText('#toothMsg69'));
 };
 const choose=i=>p.locator('#plans73 button').nth(i).click();
 const a=await read();assert.deepEqual(a.ratios,[3.684,1.723,1,.731]);
 assert.equal(await p.locator('input[type=range][id$=Teeth]').count(),0);
 await choose(1);
 assert.equal(await p.inputValue('#plan69'),'1');
 await p.click('#basis69');
 await edit([30,79,24,72]);assert.deepEqual((await read()).z,a.z);
 await edit([30,78,24,72]);
 const alt=await read();console.log(alt.z,alt.sch,alt.ratios,alt.basis,alt.shape.length);
 assert.deepEqual(alt.ratios,[3.6,1.65,1,.75]);assert.deepEqual(alt.z,alt.sch);
 assert.notEqual(a.shape,alt.shape);assert.notEqual(a.lever,alt.lever);assert.match(alt.basis,/B안.*가정/);
 await p.locator('#tooth69').evaluate(el=>el.scrollIntoView({block:'start'}));
 await p.waitForTimeout(300);await p.screenshot({path:'/tmp/table69.png'});
 await choose(2);await edit([32,96,36,108]);
 const c=await read();assert.deepEqual(c.z,[32,96,36,108]);
 await p.click('[data-home=form]');await p.click('[data-plan="0"]');assert.deepEqual(await read(),a);
 await p.click('[data-plan="1"]');assert.deepEqual(await read(),alt);
 await p.locator('[data-action=demo]').evaluate(e=>e.click());
 assert.match(await p.textContent('#drive69'),/3.143/);assert.deepEqual(await read(),alt);
 const json=await p.evaluate(()=>window.cxFwd.pack());
 await p.evaluate(data=>window.cxFwd.load(window.cxFwd.validate(data)),json);
 await p.click('[data-home=motion]');await choose(2);assert.deepEqual(await read(),c);
 await choose(1);assert.deepEqual(await read(),alt);
 for(const width of [320,360,390,412]){
  await p.setViewportSize({width,height:844});
  const d=await p.evaluate(()=>[...document.querySelectorAll('.wrap,#modeCst,#homeLayout,.stage-card,.stage,#tooth69,#cPresets,#homeNav,#planBar69')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.id||e.className,e.clientWidth,e.scrollWidth]));
  console.log(width,d);assert.deepEqual(d,[]);
 }
 assert.deepEqual(errors,[]);console.log('PASS plan switching, tooth input, external path, diagrams and JSON');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1});
