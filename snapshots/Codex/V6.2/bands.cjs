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
const panel=p.locator('#nvLab'),records=()=>panel.locator('.nvBands tbody tr').evaluateAll(rs=>rs.map(r=>Array.from(r.cells,c=>c.innerText)));
await go('mode',3);await fill('rpm',600);await go('tab',3);
const table=()=>panel.locator('.nvPair tbody').evaluateAll(rs=>rs.map(r=>Array.from(r.rows,x=>Array.from(x.cells,c=>c.innerText))));
const verify=async (m,base,steps)=>{
 const tables=await table();
 for(let i=0;i<2;i++)for(let j=0;j<steps.length;j++)for(let k=-3;k<=3;k++)
 near(+tables[i][j][5+k],Math.abs(m+k*steps[j])/(i?base:1),.00501);
 const r=await records();
 near(+r.find(x=>x[1]==='1× GMF')[2],10*m,.00501);
 assert.equal(r.filter(x=>x[1].includes('Δ')).length,32*steps.length);
 const h=r.filter(x=>x[5]!=='—').map(x=>+x[4]);
 assert.deepEqual(h,[75,78,81,84,87,90,93,96,99,102].map(a=>base===29/60?a:a+6));
 console.log('matched',m,base,h,r.length);
};
let m=89*29/60;
await verify(m,29/60,[m/29,m/23,m/25,m/89]);
assert((await records()).some(x=>x[2]==='392.76'&&x[1].includes('IP')));
await panel.screenshot({path:'bands.png'});
await go('tab',4);await fill('target',43.0166667);await fill('tol',.01);
assert((await body()).includes('주기적 치합 가진'));
await go('output',1);await fill('target',90);
assert((await body()).includes('전달경로 변화'));
const hits=await panel.locator('section').filter({hasText:'차수 역추적'}).last().innerText();assert(hits.includes('링 +1')&&hits.includes('GMF +1×C'));console.log(hits.slice(-350));
await go('tab',3);await go('mode',2);
m=95*28/123;await verify(m,28/123,[m/28,m/33,m/95]);
await go('tab',2);await fill('w0',2);await go('tab',3);
assert.equal((await records()).filter(x=>x[5]!=='—').length,30);
await go('tab',2);await fill('a1',118);await go('tab',3);
assert.equal((await records()).filter(x=>x[5]!=='—').length,0);
await panel.locator('select').selectOption('1');assert(!(await body()).includes('×Δ'));
for(const mode of [0,1]){
 await go('mode',mode);
 for(let d=0;d<(mode?4:7);d++){
 await go('d',d);
 for(let q=0;q<(mode?2:3);q++){
 await go('q',q);assert(!/NaN|Infinity|undefined/.test(await panel.innerHTML()));
 }
 }
}
assert.deepEqual(errors,[]);console.log('PASS bands');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
