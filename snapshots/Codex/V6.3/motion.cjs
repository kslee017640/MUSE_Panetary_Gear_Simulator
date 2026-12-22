const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:1380,height:2300}});p.setDefaultTimeout(12000);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))});p.on('dialog',d=>d.accept());
await p.route(/^https?:/,r=>r.abort());
const open=async f=>{await p.goto('about:blank');await p.setContent(fs.readFileSync('Codex_FWD_V6.3'+f+'.html','utf8'));await p.waitForTimeout(800);await p.click('#tabBtnNV')};
const go=(k,v=0)=>p.click('#nvLab [data-key="'+k+'"][data-v="'+v+'"]'),read=()=>p.evaluate(()=>window.nvLabApp.read().map(r=>r.sets.map(g=>g.m))),body=()=>p.locator('#nvLab').innerText(),fill=(k,v)=>p.locator('#nvLab [data-in="'+k+'"]').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},v);
const near=(x,y,t=1e-6)=>assert(Math.abs(x-y)<t,x+' vs '+y);
await open('');
await go('mode',2);await go('tab',8);
const shapes=()=>p.locator('.nvModes article svg').evaluateAll(es=>es.map(e=>e.innerHTML));
const a=await shapes();await p.waitForTimeout(360);const b1=await shapes();
assert.equal(a[0],b1[0]);assert(a.slice(1).every((v,i)=>v!==b1[i+1]));
await go('play');const paused=await shapes();await p.waitForTimeout(250);assert.deepEqual(paused,await shapes());
await go('gain',1.5);await go('rate',2);await go('play');
await go('tab',5);
const graph=p.locator('.nvWater>svg'),start=await graph.innerHTML();
await graph.scrollIntoViewIfNeeded();
const box=await graph.boundingBox();
await p.mouse.move(box.x+80,box.y+65);await p.mouse.down();await p.mouse.move(box.x+200,box.y+95,{steps:5});await p.mouse.up();
assert.notEqual(await graph.innerHTML(),start);await go('orbit',4);assert.equal(await graph.innerHTML(),start);
assert(await p.locator('.nvWater title').count()>50);
await go('tab',4);assert((await body()).includes('역추적'));
assert.deepEqual(errors,[]);console.log('PASS motion');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
