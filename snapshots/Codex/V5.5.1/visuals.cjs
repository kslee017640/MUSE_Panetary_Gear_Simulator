const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:1410,height:2400}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});await p.route(/^https?:/,r=>r.abort());
 await p.setContent(fs.readFileSync('Codex_FWD_V5.5.1.html','utf8'));await p.waitForTimeout(800);await p.click('#tabBtnNV');
 const go=(k,v)=>p.click('#nvLab [data-key="'+k+'"][data-v="'+v+'"]');
 const snap=async name=>{
 const info=await p.locator('#nvLab').evaluate(e=>[...e.querySelectorAll('svg')].map(s=>s.outerHTML.includes('NaN')||s.outerHTML.includes('Infinity')));
 assert(!info.some(Boolean));await p.locator('#nvLab').screenshot({path:name+'.png'});
 };
 await snap('a7');await go('q',2);await go('tab',2);await snap('rear');
 await go('mode',3);await go('tab',0);await p.locator('#nvLab [data-in=rpm]').fill('600');await p.keyboard.press('Tab');await snap('double');await go('tab',5);await snap('water');await go('tab',6);await snap('rpm');await go('tab',5);
 await go('mode',1);await go('d',2);assert(!await p.locator('.nvWater').count());await go('d',3);await go('q',1);await snap('four');
 await p.setViewportSize({width:390,height:2300});await go('tab',0);await snap('phone');
 assert.deepEqual(errors,[]);console.log('PASS visual');
 }finally{await b.close()}
})()
