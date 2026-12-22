const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:1380,height:2300}});p.setDefaultTimeout(12000);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))});p.on('dialog',d=>d.accept());
await p.route(/^https?:/,r=>r.abort());
const open=async f=>{await p.goto('about:blank');await p.setContent(fs.readFileSync('Codex_FWD_V6.2'+f+'.html','utf8'));await p.waitForTimeout(800);await p.click('#tabBtnNV')};
const go=(k,v=0)=>p.click('#nvLab [data-key="'+k+'"][data-v="'+v+'"]'),read=()=>p.evaluate(()=>window.nvLabApp.read().map(r=>r.sets.map(g=>g.m))),body=()=>p.locator('#nvLab').innerText(),fill=(k,v)=>p.locator('#nvLab [data-in="'+k+'"]').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},v);
const near=(x,y,t=1e-6)=>assert(Math.abs(x-y)<t,x+' vs '+y);
await open('');
const panel=p.locator('#nvLab');
await go('mode',3);await fill('rpm',600);await go('tab',5);await fill('max',4000);await go('calibrated',0);
const peaks=()=>panel.locator('.nvResults section').filter({hasText:'3D 워터폴'}).locator('tbody tr').evaluateAll(rs=>rs.map(r=>+r.cells[3].innerText));
const torqueFactor=2**.85;
await fill('cap',1000);assert((await panel.locator('.nvWater>svg title').allTextContents()).filter(t=>t.includes('rpm')).every(t=>parseFloat(t.split('rpm · ')[1])<=1000));await fill('cap',4000);
near(Math.max(...await peaks()),1);
await fill('torque',200);near(Math.max(...await peaks()),torqueFactor,.00005);
assert((await body()).includes('1.803'));
await fill('torque',100);
await go('tab',6);
const values=()=>panel.locator('.nvResults section').filter({hasText:'차수별 응답 비교'}).locator('tbody tr').evaluateAll(rs=>rs.map(r=>Array.from(r.cells).slice(2).map(x=>+x.innerText)));
const m=29*89/60;
await fill('rpm',500*60/m);await fill('r2',520*60/m);await fill('r3',250*60/m);
const base=await values();
await go('hideB',1);assert.equal(await p.evaluate(()=>nvLabApp.save().hideB),1);await go('hideB',0);assert.deepEqual(await values(),base);
await go('resOn',1);const peak=await values();
near(peak[0][0]/base[0][0],2,.0003);near(peak[0][1]/base[0][1],1.5,.0003);near(peak[1][2]/base[1][2],2,.0003);
await fill('resHz',1000);await fill('boost',3);near((await values())[1][0]/base[1][0],3,.0003);
await fill('width',0);assert.equal(await panel.locator('[data-in=width]').inputValue(),'20');
await fill('torque',0);assert.equal(Math.max(...(await values()).flat()),0);
await fill('torque',200);await fill('rpm',1183);await fill('r2',1455);await fill('r3',3000);
await go('resOn',0);console.log('estimated 1x', (await values())[0]);
await panel.screenshot({path:'compare.png'});
await go('tab',5);near(Math.max(...await peaks()),torqueFactor,.00005);
await go('resOn',1);
assert((await panel.locator('.nvWater title').allTextContents()).some(t=>t.includes('1000.00 Hz')&&t.includes('배율 3.000')));
await panel.screenshot({path:'response.png'});
await go('tab',8);assert(await panel.locator('.nvModes [fill="#39a775"]').count()>0);
await go('tab',5);
const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>document.querySelector('#handoffDownloadBtn').click())]);
await p.goto('about:blank');await p.setContent(fs.readFileSync(await dl.path(),'utf8'));await p.click('#tabBtnNV');await go('tab',5);
const saved=await p.evaluate(()=>nvLabApp.save());
assert.equal(saved.resOn,1);assert.equal(saved.boost,3);assert.equal(saved.resHz,1000);assert.equal(saved.torque,200);
await p.setViewportSize({width:390,height:1600});
for(const tab of [5,6])for(const mode of [0,1,2,3]){
 await go('tab',tab);await go('mode',mode);
 const [w,r]=await panel.evaluate(e=>[e.clientWidth,e.scrollWidth]);assert(r<=w+1);
 assert(!/NaN|Infinity/.test(await panel.innerHTML()));
}
assert.deepEqual(errors,[]);console.log('PASS resonance')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
