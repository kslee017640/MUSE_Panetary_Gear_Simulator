const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('Codex_FWD_V7.3.html','utf8');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:412,height:900},offline:true});
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.setDefaultTimeout(45000);
 await p.setViewportSize({width:1440,height:1000});
 await p.setContent(html); await p.click('#tabBtnOpt');p.once('dialog',d=>d.accept());await p.click('[data-v24-act=hev3759]');
 await p.fill('#q68name','전륜 P2 + P3 4단 HEV');
 await p.click('#q68report');
 const frame=p.frameLocator('#review68 iframe');
 await frame.locator('main').waitFor();
 const markup=()=>p.locator('#review68 iframe').evaluate(e=>e.srcdoc);
 const report=await b.newPage({offline:true});
 async function pdf(name){
  await report.setContent(await markup());
  const data=await report.pdf({path:'/tmp/'+name+'.pdf',format:'A4',preferCSSPageSize:true,printBackground:true});
  assert.equal(data.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length,1,name);
  console.log(name,(await report.innerText('main')).slice(0,180));
 }
 await pdf('MUSE68');
 assert.match(await report.innerText('main'),/추천\s+목표 우선/);
 assert.match(await report.innerText('main'),/3.140/);
 await p.selectOption('#review68 select','1');
 await pdf('MUSE68B');
 assert.match(await report.innerText('main'),/검토 대상 작은 외경/);
 await p.setViewportSize({width:390,height:950});
 await p.waitForTimeout(400);
 await p.screenshot({path:'/tmp/modal68.png'});
 await p.locator('#review68 button').last().click();
 await p.locator('[data-adv="opt.minSh"]').first().evaluate(e=>{e.value=2;e.dispatchEvent(new Event('input',{bubbles:true}))});
 await p.fill('#q68name','<b>안전성 검토</b>');
 await p.click('#q68report');
 await pdf('MUSE68hold');
 assert.match(await report.innerText('main'),/추천 보류/);
 assert.match(await report.innerText('main'),/<b>안전성 검토<\/b>/);
 assert.deepEqual(errors,[]);console.log('PASS review');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,550));process.exitCode=1});
