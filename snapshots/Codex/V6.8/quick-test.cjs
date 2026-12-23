const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('Codex_FWD_V6.8.html','utf8');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:412,height:900},offline:true});
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.setDefaultTimeout(45000);
 await p.setViewportSize({width:1440,height:1000});
 await p.setContent(html); await p.click('#tabBtnOpt');p.once('dialog',d=>d.accept());await p.click('[data-v24-act=hev3759]');
 await p.click('#q68run');
 const panel=p.locator('#quick68');
 console.log((await panel.innerText()).slice(0,700));
 await p.locator('#compare68').screenshot({path:'/tmp/compare68.png'});
 assert.equal(await p.locator('.cmpMesh').count(),3);
 assert.match(await p.innerText('#compare68'),/3.759/);
 await panel.screenshot({path:'/tmp/auto68.png'});
 assert.equal(await p.locator('#compare68 .cmpTrack u').count(),3);
 assert.match(await p.innerText('#compare68'),/350\.3 Hz/);
 await p.click('[data-v24-act=hevTow]');
 assert.match(await p.innerText('#compare68'),/5268 kg/);
 assert.ok(await p.locator('#q68result article').count()>0);
 await p.setViewportSize({width:390,height:1100});
 assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 await p.locator('[data-preview68]').first().click();
 assert.equal(await p.inputValue('#lvSource'),'pick');
 assert.match(await p.innerText('#lvNumbers'),/1\.650/);
 console.log(await p.innerText('#lvNumbers'));
 await p.click('#q68edit');
 await p.fill('[data-v24="target.i4"]','0.73');await p.keyboard.press('Tab');
 assert.equal(await p.locator('#q68result article').count(),0);
 assert.equal(await p.inputValue('#lvSource'),'actual');
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,500));process.exitCode=1});
