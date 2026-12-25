const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('Codex_FWD_V7.5.html','utf8');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:412,height:900},hasTouch:true,isMobile:true});
 p.setDefaultTimeout(20000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route(/^https?:/,r=>r.abort());
 const legacy=html.replace('<div id="conceptInputs"></div>','<div id="conceptInputs"><input data-v24="veh.tireR" value="0.370"></div>');
 await p.setContent(legacy);
 await p.click("[data-home=form]");
 assert.equal(await p.inputValue('[data-v24="veh.tireR"]'),'370');
 await p.tap('[data-action="fgr3759"]');
 await p.fill('#cx_g','10.7');await p.fill('#cx_h','3.7');
 await p.fill('#cx_r','0.370');
 await p.locator('#cxLab .cxGrid').screenshot({path:'radius-hint.png'});
 await p.tap('#cxRadius button');
 assert.equal(await p.inputValue('#cx_r'),'370');
 assert((await p.innerText('#cxResult')).includes('16,109.06'));
 await p.tap('#tabBtnOpt');
 const summary=p.locator('#ratio67');
 assert.match(await summary.innerText(),/일치합니다/);
 assert(await summary.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await p.fill('[data-v24="veh.tireR"]','0.325');
 await p.tap('#hevRadiusHint button');
 assert.equal(await p.inputValue('[data-v24="veh.tireR"]'),'325');
 assert.deepEqual(errors,[]);console.log('PASS mobile conversion, legacy metre input');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
