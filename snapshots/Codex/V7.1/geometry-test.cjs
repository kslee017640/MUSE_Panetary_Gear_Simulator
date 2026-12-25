const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('Codex_FWD_V7.1.html','utf8');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{
 const p=await b.newPage({viewport:{width:1400,height:950},offline:true});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 p.setDefaultTimeout(10000);
 await p.setContent(html);
 await p.click('#tabBtnNV');
 await p.click('#nvLab [data-key="mode"][data-v="3"]');
 const guide=p.locator('#nvLab .dg67');
 const change=async(i,v)=>p.locator('#nvLab [data-in=z'+i+']').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},v);
 for(const [i,v] of [[0,30],[2,23],[3,90],[4,3]])await change(i,v);
 for(const n of [3,4,7]){
 await change(4,n);
 const labels=await guide.locator('strong').allTextContents();
 assert.match(labels[1],n===3?/여유 5.000/:n===4?/겹침 0.294/:/겹침/);
 assert.match(labels[2],n===7?/불일치/:/모든 쌍/);
 assert.equal(await guide.locator('path').count(),4);
 console.log(n,labels);
 await guide.screenshot({path:'/tmp/guide'+n+'.png'});
 }
 await p.click('#nvLab [data-key=tab][data-v="1"]');
 await p.setViewportSize({width:390,height:2200});
 await change(4,4);
 await guide.screenshot({path:'/tmp/guide-mobile.png'});
 assert(await guide.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 await change(1,4);await change(2,4);
 assert.match(await guide.innerText(),/삼각형 배치 불가/);
 assert.deepEqual(errors,[]);
}finally{await b.close()}
})();
