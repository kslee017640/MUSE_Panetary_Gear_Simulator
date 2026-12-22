const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:1410,height:2400}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});await p.route(/^https?:/,r=>r.abort());
 const html=fs.readFileSync('Codex_FWD_V5.9.html','utf8').replace("window.nvLabApp={draw","window.nvLabApp={standalone,pinMoment,shape,toothWindow,clearances,draw");
 await p.setContent(html);await p.click('#tabBtnNV');
 const go=(k,v)=>p.locator('#nvLab [data-key="'+k+'"][data-v="'+v+'"]').first().click();
 await go('mode',3);await go('tab',1);
 const panel=p.locator('#nvLab'),read=()=>panel.innerText();
 console.log((await read()).slice(0,1150));
 assert((await read()).includes('22 ~ 28 T')&&(await read()).includes('21 ~ 23 T'));
 const data=await p.evaluate(()=>{
 const {standalone,pinMoment,shape,clearances}=nvLabApp;
 const near=(a,b)=>{if(!(Math.abs(a-b)<1e-8))throw Error([a,b].join(' != '))};
 for(const teeth of [[23,25],[33]])for(let i=0;i<6;i++){
 const d=teeth.length===2,z=d?29:28,r=d?89:95;
 const {t,sets:[g]}=standalone(z,teeth,r,3,i);
 near(t[0]+t[1]+t[2],0);near(t[0]*g.u+t[1]*g.v+t[2]*g.c,0);
 near(z*(g.u-g.c)+(d?-1:1)*r*(g.v-g.c),0);
 if(d)for(const k of [1,-1])for(const f of [15,20,25,30]){
 const [a,b]=pinMoment(g,100*t[0],f,k);near(a+b,-100*t[2]);
 }
 }
 near(+shape(29,89,10,20).valid,0);
 const g=standalone(29,[23,25],89,3,0).sets[0],gap=clearances(g,[0,120,240],1);
 near(gap[0],26*Math.sqrt(3)-25);near(gap[2],32*Math.sqrt(3)-27);
 return gap;
 });
 console.log(data);
 const triangle=panel.locator('svg[aria-label="기준원 중심 삼각형"]');
 const a=await triangle.innerHTML();
 await panel.screenshot({path:'design.png'});
 await go('mirror',1);assert.notEqual(a,await triangle.innerHTML());
 await go('opTeeth',21);assert.equal(await panel.locator('[data-in=z2]').inputValue(),'21');
 const phi=panel.locator('[data-in=pressure]');
 for(const f of ['23','90']){await phi.fill(f);await phi.press('Enter');await p.evaluate(()=>document.activeElement.blur());assert.equal(await phi.inputValue(),'23')}
 await go('tab',0);
 for(let j=0;j<6;j++){await panel.locator('select').selectOption(''+j);assert.equal(await p.evaluate(()=>nvLabApp.save().op),j);assert((await read()).includes('외부에서 기어계'))}
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
