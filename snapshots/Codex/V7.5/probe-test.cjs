const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},offline:true,isMobile:true,hasTouch:true,colorScheme:'dark'});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 p.setDefaultTimeout(45000);
 await p.setContent(fs.readFileSync('Codex_FWD_V7.5.html','utf8'));
 await p.click('#tabBtnNV');await p.click('#nvLab [data-key=mode][data-v="3"]');
 await p.click('#nvLab [data-key=tab][data-v="5"]');
 const pane=p.locator('.nvProbe'),chart=p.locator('.nvWater>svg');
 const point=async loc=>{
  await loc.evaluate(el=>el.closest('svg').scrollIntoView({block:'center'}));await p.waitForTimeout(250);
  const b=await loc.boundingBox();return [b.x+b.width/2,b.y+b.height/2];
 };
 const check=async pat=>{
  await p.waitForTimeout(150);
  const txt=await pane.innerText({timeout:2000});console.log(txt.replaceAll('\n',' '));assert.match(txt,pat);
  const r=await pane.boundingBox(),s=p.viewportSize();assert(r.x>=0&&r.y>=0&&r.x+r.width<=s.width&&r.y+r.height<=s.height);
  assert.equal(await p.locator('.nvFocus').count(),2);
 };
 for(const h of [1,2,3]){
  const plot=p.locator('.nvWater>div svg').nth(h-1);
  const pt=await point(plot.locator('circle[r="2.5"]').first());
  await p.touchscreen.tap(...pt);await check(new RegExp(h+'× GMF · 운전점 A'));
  await pane.locator('button').tap();assert.equal(await pane.count(),0);
 }
 const pos=await point(chart.locator('circle[r="3"]').last());
 await p.touchscreen.tap(...pos);await check(/교차점/);
 assert.match(await pane.innerText(),/편차 0.00/);
 await p.screenshot({path:'/tmp/nv-probe.png'});
 await p.keyboard.press('Escape');
 const before=await chart.innerHTML();
 await p.mouse.move(...pos);await p.mouse.down();await p.mouse.move(pos[0]+42,pos[1]+13,{steps:4});await p.mouse.up();
 assert.notEqual(await chart.innerHTML(),before);assert.equal(await pane.count(),0);
 await p.setViewportSize({width:1400,height:940});
 await p.mouse.click(...await point(chart.locator('circle[r="3"]').last()));await check(/교차점/);
 await p.mouse.click(...await point(p.locator('.nvWater>div svg').first().locator('circle[r="5"]').nth(24)));await check(/1× GMF · 곡선 선택점/);
 assert.deepEqual(errors,[]);console.log('PASS tap, drag, desktop, close and viewport');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1});
