const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:1380,height:2300}});p.setDefaultTimeout(12000);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))});p.on('dialog',d=>d.accept());
await p.route(/^https?:/,r=>r.abort());
const open=async f=>{await p.goto('about:blank');await p.setContent(fs.readFileSync('Codex_FWD_V6.1'+f+'.html','utf8'));await p.waitForTimeout(800);await p.click('#tabBtnNV')};
const go=(k,v=0)=>p.click('#nvLab [data-key="'+k+'"][data-v="'+v+'"]'),read=()=>p.evaluate(()=>window.nvLabApp.read().map(r=>r.sets.map(g=>g.m))),body=()=>p.locator('#nvLab').innerText(),fill=(k,v)=>p.locator('#nvLab [data-in="'+k+'"]').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},v);
const near=(x,y,t=1e-6)=>assert(Math.abs(x-y)<t,x+' vs '+y);
await open('');
const panel=p.locator('#nvLab');
await go('mode',3);await fill('rpm',600);await go('tab',5);await fill('max',4000);await go('relative',0);
const peaks=()=>panel.locator('.nvResults section').filter({hasText:'3D 워터폴'}).locator('tbody tr').evaluateAll(rs=>rs.map(r=>+r.cells[3].innerText));
const baseline=await peaks();console.log(baseline);assert(baseline[0]>.31);
await panel.screenshot({path:'displacement.png'});
await fill('fn',500);assert.deepEqual(await peaks(),baseline);
await fill('force1',2);near((await peaks())[0],2*baseline[0],.00005);
await fill('force2',0);assert.equal((await peaks())[1],0);
await fill('force1',1);await fill('force2',1);await fill('damp',10);assert((await peaks())[0]<baseline[0]);await fill('damp',5);
await go('tab',6);await panel.screenshot({path:'displacement-compare.png'});
const values=()=>panel.locator('.nvResults section').filter({hasText:'차수별 응답 비교'}).locator('tbody tr').evaluateAll(rs=>rs.map(r=>Array.from(r.cells).slice(2).map(x=>+x.innerText)));
console.log(await values());await fill('r2',600);await fill('r3',0);
for(const [a,b,c] of await values()){assert(a>0);assert.equal(a,b);assert.equal(c,0)}
await p.setViewportSize({width:390,height:1800});
for(const tab of [5,6]){
 await go('tab',tab);
 for(const mode of [0,1,2,3]){
 await go('mode',mode);
 const [w,r]=await panel.evaluate(e=>[e.clientWidth,e.scrollWidth]);assert(r<=w+1);
 assert(!/NaN|Infinity/.test(await panel.innerHTML()));
 }
}
await go('tab',5);for(let i=1;i<=3;i++)await fill('force'+i,0);
assert.deepEqual(await peaks(),[0,0,0]);assert(!/NaN|Infinity/.test(await panel.innerHTML()));
assert.deepEqual(errors,[]);console.log('PASS response')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
