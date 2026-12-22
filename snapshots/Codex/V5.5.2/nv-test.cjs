const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:1380,height:2300}});p.setDefaultTimeout(12000);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))});p.on('dialog',d=>d.accept());
await p.route(/^https?:/,r=>r.abort());
const open=async f=>{await p.goto('about:blank');await p.setContent(fs.readFileSync('Codex_FWD_V5.5.2'+f+'.html','utf8'));await p.waitForTimeout(800);await p.click('#tabBtnNV')};
const go=(k,v=0)=>p.click('#nvLab [data-key="'+k+'"][data-v="'+v+'"]'),read=()=>p.evaluate(()=>window.nvLabApp.read().map(r=>r.sets.map(g=>g.m))),body=()=>p.locator('#nvLab').innerText(),fill=(k,v)=>p.locator('#nvLab [data-in="'+k+'"]').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},v);
const near=(x,y,t=1e-6)=>assert(Math.abs(x-y)<t,x+' vs '+y);
await open('');
console.log(await read(),(await body()).slice(0,480));
await p.locator('#nvLab').screenshot({path:'nv.png'});
const all=await read();
assert.equal(all.length,7);
for(let i=0;i<7;i++){
 near(all[i][0],-31.061,.00051);near(all[i][1],[36.082,21.121,0,-21.636,0,21.121,36.082][i],.00051);near(all[i][2],[21.477,12.572,0,-12.879,18.939,50,72.001][i],.00051)
}
assert.equal((await body()).split('일치').length-1,7);
for(let j=1;j<8;j++){await go('tab',j);if(j===5){await fill('fn',500);await p.locator('#nvLab').screenshot({path:'camp.png'})}}
await go('mode',1);await go('pin');const old=await read();assert.equal(old[0].length,2);near(old[2][0],0);near(old[2][1],0);
await p.click('#tabBtnMain');await p.locator('#cS1Teeth').evaluate(el=>{el.value=42;el.dispatchEvent(new Event('input',{bubbles:true}))});
await p.click('#tabBtnNV');const fresh=await read();assert.notDeepEqual(old,fresh);console.log('4 UPDATE',old,fresh);
await go('tab',0);await go('mode',2);await fill('rpm',600);near((await read())[0][0]*10,216.26016,.00001);
await go('tab',2);assert((await body()).includes('1.000'));await fill('w0',2);assert((await body()).includes('0.250'));await fill('a1',118);assert((await body()).includes('보류'));
await go('mode',3);near((await read())[0][0]*10,430.16667,.00001);
await p.setViewportSize({width:390,height:844});await go('mode',0);
for(let j=0;j<8;j++){await go('tab',j);const width=await p.locator('#nvLab').evaluate(e=>[e.clientWidth,e.scrollWidth]);console.log(j,width);assert(width[1]<=width[0]+1)}
await open('_Example_Handoff');await go('mode',1);await go('tab',0);let ext=await read();console.log('ext',ext[0]);near(ext[0][2],-72*38/140);near(ext[0][3],-ext[0][2]);near(ext[0][4],-ext[0][3]*24/86);
await go('p3');assert((await body()).includes('19000.0 rpm'));
const [d]=await Promise.all([p.waitForEvent('download'),go('csv')]);const csv=fs.readFileSync(await d.path(),'utf8');assert.equal(csv.split('\n').length,21);
const [ho]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>document.querySelector('#handoffDownloadBtn').click())]);await ho.saveAs('Codex_FWD_V5.5.2_recheck.html');await open('_recheck');assert((await body()).includes('19000.0 rpm'));await p.click('#tabBtnMain');await p.locator('#cx_P').evaluate(el=>{el.value=26;el.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#tabBtnNV');assert((await body()).includes('26 / 72'));
assert.deepEqual(errors,[]);console.log('PASS NVH');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
