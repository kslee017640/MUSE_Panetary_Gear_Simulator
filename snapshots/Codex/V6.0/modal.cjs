const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:1380,height:2300}});p.setDefaultTimeout(12000);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))});p.on('dialog',d=>d.accept());
await p.route(/^https?:/,r=>r.abort());
const open=async f=>{await p.goto('about:blank');await p.setContent(fs.readFileSync('Codex_FWD_V6.0'+f+'.html','utf8'));await p.waitForTimeout(800);await p.click('#tabBtnNV')};
const go=(k,v=0)=>p.click('#nvLab [data-key="'+k+'"][data-v="'+v+'"]'),read=()=>p.evaluate(()=>window.nvLabApp.read().map(r=>r.sets.map(g=>g.m))),body=()=>p.locator('#nvLab').innerText(),fill=(k,v)=>p.locator('#nvLab [data-in="'+k+'"]').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},v);
const near=(x,y,t=1e-6)=>assert(Math.abs(x-y)<t,x+' vs '+y);
await open('');
const panel=p.locator('#nvLab'),modes=()=>panel.locator('.nvModes strong').evaluateAll(es=>es.map(e=>parseFloat(e.innerText)));
await go('tab',8);
for(const mode of [0,1]){
 await go('mode',mode);
 for(let q=0;q<(mode?2:3);q++){
 await go('q',q);
 console.log(mode,q,await modes());
 assert((await modes()).length>=4);
 assert(!/NaN|undefined|Infinity/.test(await panel.innerHTML()));
 }
}
await go('mode',2);
assert.deepEqual(await modes(),[0,1255.91,2316.97,2830.94]);
await go('mode',3);
const before=await modes();
assert.deepEqual(before,[0,988.53,1638.34,2443.89,2837.69,3564]);
await panel.screenshot({path:'modal.png'});
const first=await panel.locator('.nvModes').innerHTML();await go('wave',2);assert.notEqual(first,await panel.locator('.nvModes').innerHTML());assert((await body()).includes('240.0° / 120.0°'));
await fill('ksp',22);near((await modes())[2],1951.53);
await fill('ksp',0);assert((await body()).includes('이전 값'));
await fill('ksp',11);await fill('jp',.6);near((await modes())[2],1158.48);
await go('mode',2);near((await modes())[1],1255.91);
await go('mode',3);near((await modes())[2],1158.48);
await go('modalReset');assert.deepEqual(await modes(),before);
await go("old",1);await go('scaleR',1);assert.notDeepEqual(await modes(),before);await go('mode',2);await go('mode',3);assert.notDeepEqual(await modes(),before);await go('scaleR',0);await go("old",0);
await go('modalCamp',2);near(await p.evaluate(()=>nvLabApp.save().fn),1638.34,.01);
await go('tab',8);await p.setViewportSize({width:390,height:1600});
const widths=await panel.evaluate(e=>[e.clientWidth,e.scrollWidth]);console.log(widths);assert(widths[1]<=widths[0]+1);
await fill('ksp',22);
const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>document.querySelector('#handoffDownloadBtn').click())]);
await p.goto('about:blank');await p.setContent(fs.readFileSync(await dl.path(),'utf8'));await p.click('#tabBtnNV');await go('tab',8);near((await modes())[2],1951.53);
assert.deepEqual(errors,[]);console.log('PASS modal');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
