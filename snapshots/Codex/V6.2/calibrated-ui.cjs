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
await go('mode',3);await fill('rpm',600);await go('tab',5);await fill('max',4000);
assert.equal(await p.evaluate(()=>nvLabApp.save().calibrated),1);
await go('resOn',1);await fill('resHz',2803);
assert((await panel.locator('.nvWater title').allTextContents()).some(x=>x.includes('1564.')&&x.includes('0.2697')));
await panel.screenshot({path:'calibrated.png'});
const [dl]=await Promise.all([p.waitForEvent('download'),go('report')]);
const html=fs.readFileSync(await dl.path(),'utf8');
assert(html.includes('2803 ± 20 Hz')&&html.includes('0.269748')&&!html.includes('<script'));
await p.setContent(html);
assert.equal(await p.locator('section').filter({hasText:'워터폴 표본 · 토크'}).locator('tbody tr').count(),97);
assert.equal(await p.locator('input,button').count(),0);
assert.equal(await p.locator(".nvBands .nvScroll").evaluate(e=>getComputedStyle(e).maxHeight),"none");
await p.pdf({path:'check.pdf',format:'A4'});
assert.deepEqual(errors,[]);console.log('PASS calibrated report')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
