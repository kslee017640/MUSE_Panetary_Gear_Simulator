const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:1350,height:2200},colorScheme:'dark'}),errors=[];
 p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.route(/^https?:/,r=>r.abort());
 await p.setContent(fs.readFileSync('Codex_FWD_V5.5.2.html','utf8'));await p.waitForTimeout(800);
 const go=(k,v=0)=>p.locator('#nvLab [data-key="'+k+'"][data-v="'+v+'"]').first().click();
 const set=(k,v)=>p.locator('#nvLab [data-in="'+k+'"]').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},v);
 const save=()=>p.evaluate(()=>JSON.stringify(window.nvLabApp.save()));
 const face=()=>p.locator('.nvRail svg').first().evaluate(e=>e.outerHTML);
 await p.click('#tabBtnNV');await go('mode',3);await go('tab',2);await set('a1',114);
 const old=await save(),svg=await face();
 for(const v of [360,361,-.0001,0,240,240.0000005,359.9999995,'']){
 await set('a1',v);assert.equal(await save(),old);assert.equal(await face(),svg);
 assert.equal(await p.locator('[data-in=a1]').inputValue(),'114');assert.equal(await p.locator('#nvLab [role=alert]').count(),1);
 }
 await set('a1',120);assert.notEqual(await save(),old);await go('reset');
 await go('tab',5);await set('fn',500);
 const theme=()=>p.evaluate(()=>['#nvLab nav','.nvWater','.nvWater svg','.nvWater text'].map((k,i)=>getComputedStyle(document.querySelector(k))[i===3?'fill':'backgroundColor']));
 const dark=await theme();await p.locator('#nvLab').screenshot({path:'dark.png'});
 await p.emulateMedia({colorScheme:'light'});const light=await theme();console.log({dark,light});
 dark.forEach((x,i)=>assert.notEqual(x,light[i]));
 await p.click('#tabBtnMain');await p.locator('#cxLab summary').first().click();await p.locator('#cxLab [data-action=demo]').click();
 await p.locator('#cxLab [data-step="3"]').click();
 const near=(a,b)=>assert(Math.abs(a-b)<1e-7,[a,b]);
 for(const sign of [1,-1]){
 for(const [k,v] of [['tp',60],['tm',200]])await p.locator('#cx_'+k).fill(String(sign*v));
 const val=await p.evaluate(()=>window.cxFwd.pack().plans[0].values);assert.equal(val.tp,sign*60);assert.equal(val.tm,sign*200);
 await p.click('#tabBtnNV');await go('mode',1);await go('tab',0);
 for(let j=0;j<4;j++){
 await go('d',j);await go('p3');
 const [r,n]=await p.evaluate(j=>[window.nvLabApp.read()[j],window.nvLabApp.save().rpm],j);
 const [pm,mt]=r.sets.slice(2);
 near(pm.u*n,-19000);near(pm.v*n,n/r.ratio);near(mt.u,pm.v);near(pm.m,-mt.m);near(mt.m*n/60,7600);near(mt.v*n,-19000*24/86);
 console.log(sign,j+1,n,pm.m,mt.m)
 }
 await p.click('#tabBtnMain');
 }
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})()
