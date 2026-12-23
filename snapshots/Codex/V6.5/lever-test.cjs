const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('Codex_FWD_V6.5.html','utf8');
const api=Function('const hybInt=Math.round;'+html.slice(html.indexOf('  // Page 3 targets.'),html.indexOf('  function v25ThermalStep('))+'return {hev64Compare,hev64Inputs,v24Point,v24RegenPoint,v24Ctx,v24Defaults}')();
let base=api.v24Defaults().inp;
for(let G of [3.759,3.510]){
 let r=api.hev64Compare(base,G,60);
 console.log(G,r.p3,r.p2,r.total,r.pull.fWheel-r.required);
 assert(Math.abs(r.points[1].iAT-1.65)<1e-6);
 assert(r.points.every(p=>p.nP3===r.points[0].nP3));
 assert(r.p3<19000&&r.p2<6600);
 let x=api.hev64Inputs(base,G,false),cfg={i1:3.6,i4:.75,gp:3.14,G};
 let point=(speed,scenario='hev')=>api.v24Point(api.v24Ctx(x),cfg,{gear:1,vKmh:speed,scenario});
 x.eng.curve='1000:400,6000:400';
 let p=point(15); assert.equal(p.tEng+p.tP2,460);assert(p.tP3>0);
 assert.equal(point(15,'ev').tEng,0);assert(point(-5,'rev').tP2<0);
 x.veh.towMass=2267.96;assert.equal(point(15).fTrac,p.fTrac);
 x.drive.atNm=30;x.drive.p3Nm=40;
 assert.equal(point(10).tP3,40);assert.equal(point(10).tEng,30);
 let regen=api.v24RegenPoint(api.v24Ctx(x),cfg,10,1);
 assert.equal(regen.tP2,-30);assert.equal(regen.tP3,-40);
}
assert.equal(base.veh.mass,1650);
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:1440,height:1000}});p.setDefaultTimeout(20000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.route(/^https?:/,r=>r.abort());
 const read=k=>p.locator('[data-v24="'+k+'"]').first().inputValue();
 const act=k=>p.click('[data-v24-act="'+k+'"]');
 await p.setContent(html);await p.click('#tabBtnOpt');
 console.log(await p.locator('#verifySummary').textContent(),errors);
 await p.click('#lever65 > summary');
 const lv=p.locator('#lvPlot');
 await lv.locator('svg').waitFor();
 assert((await p.locator('#lvNumbers').textContent()).includes('1.723'));
 await p.locator('#lever65').screenshot({path:'lever65.png'});
 await p.selectOption('#lvSource','target');
 await act('hev3759');
 assert((await p.locator('#lvNumbers').textContent()).includes('1.650'));
 await p.selectOption('#lvSource','demo');
 await p.locator('#lv1').evaluate(el=>{el.value=3.7;el.dispatchEvent(new Event('input',{bubbles:true}))});
 assert((await p.locator('#lvNumbers').textContent()).includes('1.675'));
 assert.equal(await read('target.i1'),'3.6');
 for(const v of ['first','fourth','second','third','both']){await p.selectOption('#lvView',v);assert(await lv.locator('svg').count())}
 const [fig]=await Promise.all([p.waitForEvent('download'),p.click('#lvSave')]);
 const svg=fs.readFileSync(await fig.path(),'utf8');
 assert(svg.includes('2단  C1 입력')&&svg.includes('http://www.w3.org/2000/svg'));
 await p.click('#lvReset');
 assert.equal(await read('drive.atNm'),'460');assert.equal(await read('target.i2'),'2.05');
 await act('hev3510');assert.equal(await read('drive.GMin'),'3.4749');
 await act('hevTow');assert(Math.abs(+(await read('veh.towMass'))-2267.96)<.01);
 await act('hevSolo');assert.equal(await read('veh.towMass'),'0');
 await p.locator('#hev64').screenshot({path:'hev64.png'});
 const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>document.querySelector('#handoffDownloadBtn').click())]);
 const copy=fs.readFileSync(await dl.path(),'utf8');
 await p.goto('about:blank');await p.setContent(copy);await p.click('#tabBtnOpt');
 assert.equal(await read('drive.atNm'),'460');assert.equal(await read('p3.pDrive'),'80');
 await p.locator('#lever65').evaluate(el=>el.open=true);
 await p.selectOption('#lvSource','target');
 assert((await p.locator('#lvNumbers').textContent()).includes('1.650'));assert.equal(await read('p3.tDrive'),'350');
 await p.evaluate(()=>document.querySelector('[data-action="fgr3759"]').click());
 const plan=await p.evaluate(()=>window.cxFwd.pack().plans[0].values);
 assert.equal(plan.g,3.759*3.14);assert.equal(plan.r,370);
 await p.waitForTimeout(1200);console.log(await p.locator('#verifySummary').textContent(),await p.locator('#verifyExtraBody tr').filter({hasText:'FAIL'}).allTextContents(),errors);
 assert((await p.locator('#verifySummary').textContent()).includes('FAIL 0'));
 assert.deepEqual(errors,[]);console.log('PASS 6.5 lever and HEV');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
