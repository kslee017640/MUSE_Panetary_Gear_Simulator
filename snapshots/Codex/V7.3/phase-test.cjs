const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('Codex_FWD_V7.3.html','utf8');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{
 const p=await b.newPage({viewport:{width:1400,height:950},offline:true});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 p.setDefaultTimeout(10000);
 await p.setContent(html);
 await p.click('#tabBtnNV');
 await p.click('#nvLab [data-key="mode"][data-v="3"]');
 await p.click('#nvLab [data-key=tab][data-v="2"]');
 const guide=p.locator('.ph67');
 const save=()=>p.evaluate(()=>JSON.stringify(window.nvLabApp.save()));
 const orig=await save();
 for(const [i,orders,hits] of [[0,['42.05','43.02','43.50'],4],[1,['43.50','45.00','46.50'],4],[2,['44.00','45.00','46.00'],4]]){
 await guide.locator('[data-v="'+i+'"]').click();
 const figs=await guide.locator('figure').allTextContents();
 console.log(i,figs.map(x=>x.slice(0,110)));
 await guide.screenshot({path:'/tmp/phase'+i+'.png'});
 for(const t of orders)assert(figs[1].includes(t+'차'));
 assert(figs[2].includes('교차 후보 '+hits+'곳'));
 assert.equal(await save(),orig);
 const diffs=await guide.locator('tbody tr td:last-child').allTextContents();
 assert.equal(diffs.length,5);assert(diffs.every(v=>Math.abs(+v)<=.5));
 }
 await p.setViewportSize({width:390,height:2200});
 await guide.screenshot({path:'/tmp/phase-mobile.png'});
 assert(await guide.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 await guide.locator('[data-v="-1"]').click();
 assert.equal(await save(),orig);
 assert.deepEqual(errors,[]);
}finally{await b.close()}
})();
