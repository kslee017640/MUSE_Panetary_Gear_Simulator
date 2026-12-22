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
const panel=p.locator('#nvLab');
await go('mode',3);await fill('rpm',600);await go('tab',5);await fill('max',4000);
await fill('z0',30);await fill('z2',23);await fill('z3',90);
assert((await body()).includes('㉙ 사진 6점'));
const titles=()=>panel.locator('.nvWater title').allTextContents();
assert((await titles()).some(x=>x.includes('2454.6')&&x.includes('0.7812')));
await go('phaseFit',0);
assert((await titles()).some(x=>x.includes('2454.6')&&x.includes('1.000')));
await go('phaseFit',1);await go('tab',3);
assert((await body()).includes('44.8%'));
await fill('z4',4);
assert((await body()).includes('44차와 46차'));
await go('tab',5);
assert((await body()).includes('교대위상'));
assert((await titles()).some(x=>x.includes('3955.')&&x.includes('0.7071')));
const [dl]=await Promise.all([p.waitForEvent('download'),go('report')]);
const html=fs.readFileSync(await dl.path(),'utf8');
assert(html.includes('0.707078')&&html.includes('그래프 판독값')&&html.includes('44차와 46차'));
assert.deepEqual(errors,[]);console.log('PASS phase UI and report')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
