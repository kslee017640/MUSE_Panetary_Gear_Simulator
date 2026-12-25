const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},offline:true,isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.setDefaultTimeout(30000);
 await p.setContent(fs.readFileSync('Codex_FWD_V7.5.html','utf8'));
 const shot=async name=>{await p.waitForTimeout(350);await p.screenshot({path:'/tmp/home-'+name+'.png'})};
 await shot('mobile');
 assert((await p.locator("#cPlayBtn").boundingBox()).y<700);
 assert.equal(await p.isVisible("#cxLab"),false);
 await p.click("#cPlayBtn");await p.click("#cPlayBtn");
 for(const s of ['#cSvg','#cPlayBtn','#homeLever','#cSchematic'])console.log(s,await p.locator(s).boundingBox());
 await p.click('#cPresets [data-gear="2"]');
 assert.match(await p.innerText("#homeRoles"),/B2/);
 await p.click('[data-home=cSchematic]');await shot('diagram');
 await p.click('#cSchematic .homeBack');
 await p.click('[data-home=homeLever]');await shot('lever');
 await p.click('#homeLever .homeBack');
 await p.click('[data-home=form]');await shot('form');
 assert(await p.isVisible('#cxLab'));
 await p.click('[data-home=motion]');
 assert.equal(await p.getAttribute('#cPresets [data-gear="2"]','aria-pressed'),'true');
 await p.click('#modeMenu summary');await p.click('[data-mode=a7].mode-main');
 assert(await p.isVisible('#modeA7'));
 await p.click('#modeMenu summary');await p.click('[data-mode=cst].mode-main');
 await p.setViewportSize({width:1440,height:950});await shot('desktop');
 assert.deepEqual(errors,[]);console.log('PASS home');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1});
