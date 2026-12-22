const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{
const p=await b.newPage({viewport:{width:1350,height:2100}});
await p.route(/^https?:/,r=>r.abort());
await p.setContent(fs.readFileSync('Codex_FWD_V6.2_Example_Handoff.html','utf8'));await p.waitForTimeout(900);
await p.click('#tabBtnNV');
for(const mode of [0,1]){
 await p.click('#nvLab [data-key=mode][data-v="'+mode+'"]');
 const [d]=await Promise.all([p.waitForEvent('download'),p.locator('#nvLab [data-key=csv]').first().click()]);
 const file='Codex_FWD_V6.2_'+(mode?'FWD_Example':'A7')+'_1000rpm.csv';
 await d.saveAs(file);
 const rows=fs.readFileSync(file,'utf8').split('\n').slice(1).map(l=>l.split(','));
 assert.equal(rows.length,mode?20:21);
 for(const r of rows){assert.equal(+r[3],1000);assert(Math.abs(+r[8]-Math.abs(+r[6])*1000/60)<1e-8);assert(Math.abs(+r[7]-Math.abs(+r[6]*+r[2]))<1e-8)}
 console.log(file,rows.length);
}
}finally{await b.close()}
})()
