const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']});
 try{
 let base,issues=[];
 for(const file of ['snapshot/index_muse_V7.10.html','index.html']){
  const old=file!=='index.html';
  const p=await browser.newPage({viewport:{width:360,height:844},isMobile:true,hasTouch:true,offline:true,colorScheme:'dark'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.setDefaultTimeout(90000);
  await p.setContent(fs.readFileSync(file,'utf8'));
  await p.waitForFunction(()=>document.querySelector('#verifySummary')?.textContent.includes('FAIL'));
  await p.waitForTimeout(1500);
  const data=await p.evaluate(()=>{
    const text=e=>{const t=e.cloneNode(true);t.querySelectorAll('button').forEach(n=>n.remove());return t.textContent.trim()};
    const rows=[...document.querySelectorAll('#verifyExtraBody tr')].map(r=>[...r.cells].map(text));
    return {rows,ratios:[...document.querySelectorAll('#cPresets span')].map(x=>parseFloat(x.textContent)),
     a7:text(document.querySelector('#a7VerifySummary')),a7table:text(document.querySelector('#a7VerifyTables')),
     summary:text(document.querySelector('#verifySummary')),span:rows.some(r=>r[2]?.includes('8.1005'))};
  });
  console.log('CALC',file,data.summary,data.a7,data.rows.length,data.ratios.join('/'),data.span);
  if(old)base=data;
  else {
   assert.deepEqual(data.ratios,[3.684,1.723,1,.731]);
   assert(data.span&&data.a7table.length>100&&data.rows.length>=134);
   assert.deepEqual(data,base);
   console.log('IDENTICAL rows and A7 tables');
  }
  const help=await p.evaluate(()=>{
   const all=[...new Map([...document.querySelectorAll('button[data-help]')].map(b=>[b.dataset.help,b])).values()];
   const bad=[];
   for(const b of all){
    b.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
    const h=document.querySelector('#modeHelpTitle').textContent;
    if(!h||document.querySelector('#modeHelpPop').hidden||/undefined|null/.test(h))bad.push([b.dataset.help,h]);
    document.querySelector('#modeHelpClose').click();
   }
   return {count:all.length,bad};
  });
  console.log('HELP',JSON.stringify(help));if(!old&&help.bad.length)issues.push(help.bad);
  await p.evaluate(()=>{document.getElementById('modeMenu').open=true});
  for(const colorScheme of old?['dark']:['dark','light']){
   await p.emulateMedia({colorScheme});
   for(const width of [360,390,430]){
    await p.setViewportSize({width,height:844});await p.waitForTimeout(250);
    const result=await p.evaluate(()=>{
     const el=document.querySelector('[data-mode=lep]'),b=el.getBoundingClientRect(),q=el.nextElementSibling.getBoundingClientRect();
     const r=document.createRange();r.selectNodeContents(el.firstChild);
     const rects=[...r.getClientRects()];
     const clipped=rects.some(x=>x.left<b.left-.5||x.right>b.right+.5||x.bottom>b.bottom+.5||x.right>q.left+.5&&x.bottom>q.top&&x.top<q.bottom);
     return {clipped,label:el.firstChild.textContent,lines:rects.length,overflow:Math.max(...[document.documentElement,document.querySelector('.wrap'),document.querySelector('#modeMenu')].map(e=>e.scrollWidth-e.clientWidth)),active:document.querySelector('#modeTitle').textContent};
    });
    console.log('MENU',colorScheme,width,JSON.stringify(result));
    if(!old&&(result.overflow||result.clipped||!result.lines))issues.push(result);
    await p.screenshot({path:'/tmp/'+colorScheme+width+'.png'});
   }
  }
  if(!old){
   await p.evaluate(()=>document.querySelector('#modeMenu').open=false);
   for(const width of [360,390,430]){
    await p.setViewportSize({width,height:844});
    for(const tab of ['Detail','Parts','Opt','NV','Data','Main']){
     await p.evaluate(t=>document.getElementById('tabBtn'+t).click(),tab);
     await p.waitForTimeout(250);
     const overflow=await p.evaluate(()=>Math.max(...[document.documentElement,document.querySelector('.wrap')].map(e=>e.scrollWidth-e.clientWidth)));
     if(overflow)issues.push({width,tab,overflow});
    }
    console.log('TABS',width,JSON.stringify(issues));
   }
   await p.waitForTimeout(1000);
  }
  console.log('ERRORS',file,JSON.stringify(errors.slice(0,5)),errors.length);
  if(!old&&errors.length)issues.push(errors.length);
  await p.close();
 }
 assert.deepEqual(issues,[]);console.log('MOBILE PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1000));process.exitCode=1});
