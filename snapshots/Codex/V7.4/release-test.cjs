const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 for(const width of [1440,390]){
 const p=await b.newPage({viewport:{width,height:940},offline:true,hasTouch:width<500,isMobile:width<500});
 const errors=[],overflow=[];
 p.setDefaultTimeout(80000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))});
 const file='Codex_FWD_V7.4'+(width<500?'_Auto':'')+'.html';
 await p.route('https://offline.test/',r=>r.fulfill({path:file,contentType:'text/html'}));
 await p.goto('https://offline.test/');
 await p.waitForFunction(()=>document.querySelector('#verifySummary')?.textContent.includes('FAIL'));
 const rows=await p.locator('#verifyExtraBody tr').evaluateAll(rows=>rows.map(r=>[...r.cells].map(c=>c.textContent)));
 console.log(width,await p.textContent('#verifySummary'));
 if(width===1440)for(const [title,flag,info] of rows)if(flag!=='PASS')console.log(flag,title,info.slice(0,95));
 assert(rows.length>=134&&!rows.some(r=>r[1]==='FAIL'));
 async function check(id){
  const size=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  if(size[0]>size[1]+1)overflow.push([id,...size]);
 }
 for(const tab of ['Main','Detail','Parts','Opt','NV','Data']){
  await p.click('#tabBtn'+tab);await p.locator('#tab'+tab).waitFor({state:'visible'});
  await check(tab);
  if(tab==='Data'){
    const notes=p.locator('#verifyNotes67');
    assert.match(await notes.innerText(),/조립 위상/);
    await notes.locator('summary').click();
    assert.match(await notes.innerText(),/전위계수 대조/);
    assert.match(await notes.innerText(),/베어링 수명/);
    await check('review');
    await notes.locator('summary').click();
    for(const colorScheme of ['dark','light']){
      await p.emulateMedia({colorScheme});
      const contrast=await p.evaluate(()=>{
        const luminance=c=>c.match(/\d+/g).slice(0,3).reduce((a,x,i)=>{
          const f=Number(x)/255;
          return a+[.2126,.7152,.0722][i]*(f<=.04045?f/12.92:((f+.055)/1.055)**2.4);
        },0);
        const fg=luminance(getComputedStyle(document.querySelector('#verifySummary')).color);
        const bg=luminance(getComputedStyle(document.querySelector('#verifyPanel')).backgroundColor);
        return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
      });
      console.log(width,colorScheme,'contrast',contrast);
      await p.locator('#verifyPanel').screenshot({path:'/tmp/check67-'+width+colorScheme+'.png'});
      assert(contrast>=4.5);
      assert(await p.evaluate(()=>document.compatMode==='CSS1Compat'&&!document.getElementById('status')));
    }
  }
  if(tab==='NV'){
   await p.click('#nvLab [data-key=mode][data-v="3"]');
   for(let i=0;i<9;i++){
    await p.click('#nvLab [data-key=tab][data-v="'+i+'"]');await check('NV'+i);
   }
  }
 }
 await p.click('#tabBtnMain');
 await p.click('[data-home=form]');
 for(let i=0;i<7;i++){
  await p.locator('#cxLab [data-step="'+i+'"]').first().click();await check('FWD'+i);
 }
 console.log(width,'overflow',JSON.stringify(overflow),'errors',JSON.stringify(errors));
 assert.deepEqual(errors,[]);assert.deepEqual(overflow,[]);
 await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
