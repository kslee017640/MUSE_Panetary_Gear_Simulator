const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']});
 try{
 let base,issues=[];
 for(const width of [360,1366]){
  const touch=width===360, errors=[];
  const page=await browser.newPage({viewport:{width,height:840},isMobile:touch,hasTouch:touch,colorScheme:touch?'dark':'light',offline:true});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
  await page.goto('file://'+process.cwd()+'/index.html');await page.waitForTimeout(1400);
  const audit=await page.evaluate(async()=>{
   const $=id=>document.getElementById(id), wrap=document.querySelector('.wrap');
   const paint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const results=[];
   for(const [m,name,id] of [['a7','A7','a7Presets'],['single','Single','presets'],['double','Double','dPresets'],['simpson','Simpson','sPresets'],['rav','Rav','rPresets'],['lep','Lep','lPresets'],['cst','Cst','cPresets']]){
     if(m!=='a7')document.querySelector('.mode-main[data-mode='+m+']').click();
     await paint();
     const fig=$('lever'+name), sample=()=>[...fig.querySelectorAll('.lv-axis,.lv-ref')].map(el=>el.getBoundingClientRect().top);
     if(!fig.getClientRects().length||sample().length!==3)throw Error(m+' lever not open');
     const gears=[...$(id).querySelectorAll('button.preset')];
     wrap.scrollTop+=sample()[0]-410; await paint();
     const init=sample(), rows=[];
     for(const b of [...gears,gears[0]]){
       b.click();await paint();
       rows.push([b.dataset.gear||b.dataset.preset,...sample()]);
     }
     const drift=Math.max(...rows.flatMap(r=>init.map((v,i)=>Math.abs(r[1+i]-v))));
     const spacing=Math.max(...rows.map(r=>Math.abs(r[3]-r[2]-(init[2]-init[1]))));
     results.push({m,n:gears.length,y:init[0],drift,spacing,overflow:document.documentElement.scrollWidth-innerWidth,rows:drift>1?rows:undefined});
     const fold=fig.closest('.lever-panel,.a7-lever-card')?.querySelector('.collapse-btn');
     if(fold){fold.click();if(fig.getClientRects().length)throw Error(m+' collapse');fold.click();if(!fig.getClientRects().length)throw Error(m+' expand')}
     wrap.scrollTop=0;await paint();
     if(m==='a7')$('view2dBtn').click();
   }
   return results;
  });
  for(const a of audit)console.log('LEVER',width,JSON.stringify(a));
  assert(audit.every(a=>a.y>0&&a.y<840&&a.drift<=1&&a.spacing<.1&&a.overflow===0&&a.n>=3));
  assert.deepEqual(errors,[]);await page.close();
 }

 for(const width of [1366,1024,768,360,390]){
   const small=width<700;
   const page=await browser.newPage({viewport:{width,height:small?800:860},isMobile:small,hasTouch:small,offline:true,colorScheme:small?'dark':'light'});
   page.setDefaultTimeout(5500);
   page.on('pageerror',e=>issues.push(e.message));
   page.on('console',m=>{if(m.type()==='error')issues.push(m.text())});
   await page.goto('file://'+process.cwd()+'/index.html');await page.waitForTimeout(1200);
   const tap=async sel=>{await page.locator(sel)[small?'tap':'click']();await page.waitForTimeout(350)};
   const positions=()=>page.evaluate(()=>['#modeMenu summary','.view-seg','.tab-bar','#homeNav','#cPresets'].map(sel=>{
     const {x,y,width,height}=document.querySelector(sel).getBoundingClientRect();return [x,y,width,height]
   }));
   assert(await page.evaluate(()=>view3dBtn.getAttribute("aria-pressed")==="true"&&document.querySelector("#stage3d-a7 canvas")?.clientWidth>0));
   console.log('TEST first A7 ISO',width);
   await tap('#a7Presets [data-gear="2"]');
   assert(await page.evaluate(()=>document.querySelector('.flow15 [data-role=out]')&&document.querySelector('.flow15 [data-role=fixed]')&&!!document.querySelector('.flow15 [data-role=inn]')));
   console.log('TEST shift',width);
   const base=await positions();
   if(width>=1024){
     assert.equal(base[0][2],0);const line=await page.evaluate(()=>[...document.querySelectorAll('.mode-main')].map(b=>[b.dataset.mode,b.offsetWidth,b.getBoundingClientRect().top,b.getBoundingClientRect().right,b.scrollWidth-b.clientWidth]));
     console.log('TEST desktop',width,JSON.stringify(line));
     assert(line.length===7&&line[6][0]==='cst'&&line.every((x,i)=>x[2]===line[0][2]&&x[1]>0&&(!i||x[3]>line[i-1][3])&&x[4]===0));
     for(const mode of ['rav','a7','cst']){
       await tap('.mode-main[data-mode='+mode+']');
       assert(await page.evaluate(m=>modeMenu.open&&document.querySelector('.mode-main[aria-pressed=true]').dataset.mode===m,mode));
       assert.deepEqual((await positions()).slice(0,3),base.slice(0,3));
     }
   }else{
   await tap('#modeMenu summary');const opened=await positions();
   const panel=await page.locator('#modeMenu .mode-seg').boundingBox();
   console.log('TEST dropdown',width,JSON.stringify({base,opened,panel}));
   if(JSON.stringify(base)!==JSON.stringify(opened)||panel.y<base[0][1]+base[0][3]||panel.x+panel.width>width+1)issues.push(['dropdown',width]);
   await tap('.mode-main[data-mode=rav]');
   assert(await page.evaluate(()=>!modeMenu.open&&modeTitle.textContent.includes('라비뇨')));
   await tap('#modeMenu summary');await page.keyboard.press('Escape');assert(await page.evaluate(()=>!modeMenu.open));
   await tap('#modeMenu summary');await tap('#view2dBtn');assert(await page.evaluate(()=>!modeMenu.open));
   await tap('#modeMenu summary');await tap('.mode-main[data-mode=cst]');
   }
   for(const target of ['cSchematic','homeLever','form','motion']){
     await tap('#homeNav [data-home='+target+']');
     if(target==='form'){await page.evaluate(()=>document.querySelector('.wrap').scrollTop=650);await page.waitForTimeout(260)}
     const row=await page.evaluate(t=>{
       const rect=s=>document.querySelector(s).getBoundingClientRect();
       const n=rect('#homeNav'),g=rect('#cPresets'),r=rect('#'+(t==='motion'?'homeLayout':t==='form'?'homeForm':t));
       const wrap=document.querySelector('.wrap');
       const stickyY=wrap.getBoundingClientRect().top+parseFloat(getComputedStyle(wrap).paddingTop)+parseFloat(getComputedStyle(document.querySelector('#homeNav')).top);
       const actual=document.elementFromPoint(n.x+n.width/2,n.y+n.height/2);
       return [n.top,n.bottom,g.top,g.bottom,r.top,document.querySelector('#homeNav [aria-pressed=true]').dataset.home,!!actual.closest('#homeNav'),document.documentElement.scrollWidth-innerWidth,stickyY]
     },target);
     console.log('TEST sticky',width,target,JSON.stringify(row));
     if(row[0]<0||row[5]!==target||!row[6]||row[7]||target!=='motion'&&!(Math.abs(row[0]-row[8])<=1)||target!=='motion'&&target!=='form'&&(row[2]<row[1]||row[4]<row[3]-1))issues.push([width,target,row]);
   }
   if(width===1366||width===360){
     await tap('#view2dBtn');await page.reload();await page.waitForTimeout(1000);
     assert(await page.evaluate(()=>view2dBtn.getAttribute('aria-pressed')==='true'));
     console.log('TEST restored 2D',width);
     await page.addInitScript(()=>{const k='muse.simulator.resume.v1:'+location.pathname,v=JSON.parse(localStorage.getItem(k));delete v.viewPolicy;v.mode='cst';v.view3D=false;v.internal[1].z=[42,102,42,114];localStorage.setItem(k,JSON.stringify(v))});
     await page.reload();await page.waitForTimeout(1400);
     assert(await page.evaluate(()=>isoStatus14.hidden&&view3dBtn.getAttribute('aria-pressed')==='true'&&document.querySelector('#stage3d-a7 canvas')?.clientWidth>0&&cxFwd.snapshot().plans[1].internal.z[0]===42));
     console.log('TEST legacy 2D migration',width);
   }
   await page.close();
 }
 {
  const page=await browser.newPage({offline:true,viewport:{width:360,height:800}});
  await page.addInitScript(()=>{const ctx=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.includes('webgl')?null:ctx.call(this,kind,...args)}});
  await page.goto('file://'+process.cwd()+'/index.html');await page.waitForTimeout(1100);
  assert(await page.evaluate(()=>document.querySelector('.mode-main[aria-pressed=true]').dataset.mode==='a7'&&view3dBtn.disabled&&view2dBtn.getAttribute('aria-pressed')==='true'));
  assert(await page.evaluate(()=>!isoStatus14.hidden&&isoStatus14.textContent.includes('WebGL')));console.log('TEST 2D fallback OK');await page.close();
 }

 for(const file of ['snapshot/index_muse_V7.13.html','index.html']){
  const old=file!=='index.html';
  const p=await browser.newPage({viewport:{width:360,height:844},isMobile:true,hasTouch:true,offline:true,colorScheme:'dark'});
  const errors=[];
  p.on('pageerror',e=>console.log('TEST exception',e.stack.slice(0,320))||errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.setDefaultTimeout(90000);
  let src=fs.readFileSync(file,'utf8');
  if(!old){
    src=src.replace('function verifyAll(){','function verifyAll(){window.calls.verifyAll=(calls.verifyAll||0)+1;')
      .replace('function verifyExtra(){','function verifyExtra(){window.calls.verifyExtra=(calls.verifyExtra||0)+1;')
      .replace('function runSelfCheck(verification){','function runSelfCheck(verification){window.calls.runSelfCheck=(calls.runSelfCheck||0)+1;')
      .replace('if(lite&&twistRate)','if(lite)window.lite++;if(lite&&twistRate)')
      .replace('function visibleVerify712(){',`window.calls={};window.lite=0;window.probe={cache:()=>{
 const arr=[];
 glScenes[activeMode].group.traverse(o=>{if(o.geometry)arr.push(o.geometry)});
 return [recent18.size,small18()?2:4,arr.length,new Set(arr).size];
},measure:()=>{
  const c=gl.renderer.domElement.getBoundingClientRect(),l=gl.legend712.getBoundingClientRect(),s=gl.wrap.closest('.stage').getBoundingClientRect();
  const n=gl.legend712.children.length;
  return {ok:!glLabels.visible&&n>0&&n===glLabels.children.length&&l.top>=c.bottom-1&&l.bottom<=s.bottom+1&&l.right<=s.right+1&&document.documentElement.scrollWidth===innerWidth,n,gap:l.top-c.bottom,space:s.bottom-l.bottom}
},verify:verifyAll,labels:()=>glLabels.children.map(s=>s.scale.x),snapshot:()=>({mode:activeMode,view:view3D,gear:a7.gear,lite:window.lite,cam:gl.camera.position.toArray()})};function visibleVerify712(){`);
  }
  const path='/tmp/qa712-'+old+'.html';fs.writeFileSync(path,src);
  await p.goto('file://'+path);await p.waitForTimeout(1000);
  await p.evaluate(()=>{document.querySelector('#view2dBtn').click();document.querySelector('.mode-main[data-mode=a7]').click();document.querySelector('.mode-main[data-mode=cst]').click();document.querySelector('#tabBtnData').click()});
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
  await p.evaluate(()=>document.querySelector('#tabBtnMain').click());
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
  const states=await p.evaluate(()=>{
   const controls=[...document.querySelectorAll('#cClutches [data-el],#cBrakes [data-el]')];
   const bad=[],missing=[],titles=new Set();
   for(let j=0;j<16;j++){
    const mask=j^(j>>1);
    controls.forEach((b,k)=>{if((b.getAttribute('aria-pressed')==='true')!==Boolean(mask&(1<<k)))b.click()});
    document.querySelector('[data-help=cstGear]').click();
    const title=document.querySelector('#modeHelpTitle').textContent;
    const summary=document.querySelector('#cExplain').textContent;
    if(!title||/undefined|null/.test(title))bad.push(j);
    if(!summary||/undefined|null/.test(summary))missing.push(j);
    titles.add(title);
    document.querySelector('#modeHelpClose').click();
   }
   document.querySelector('#cPresets button').click();
   return {controls:controls.length,bad,missing,titles:[...titles]};
  });
  console.log('STATES',file,JSON.stringify(states));
  if(!old&&(states.controls!==4||states.bad.length||states.missing.length))issues.push(states);
  await p.evaluate(()=>{document.getElementById('modeMenu').open=true});
  for(const px of [16,19]){
   const style=await p.addStyleTag({content:'#modeMenu .mode-main,#modeMenu .mode-main span{font-size:'+px+'px!important}'});
   const checks=await p.evaluate(()=>[...document.querySelectorAll('#modeMenu .mode-main')].map(el=>{
    const b=el.getBoundingClientRect(),q=el.nextElementSibling.getBoundingClientRect();
    const r=document.createRange();r.selectNodeContents(el);
    const bad=[...r.getClientRects()].some(x=>x.left<b.left-1||x.right>b.right+1||x.bottom>b.bottom+1||x.right>q.left+1&&x.bottom>q.top&&x.top<q.bottom);
    return bad?el.dataset.mode:null;
   }).filter(Boolean));
   console.log('LARGE',file,px,JSON.stringify(checks));if(!old&&checks.length)issues.push(checks);
   await style.evaluate(s=>s.remove());
  }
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
   for(const theme of ['dark','light'])for(const width of [360,390,430]){
    await p.emulateMedia({colorScheme:theme});
    await p.setViewportSize({width,height:844});
    for(const tab of ['Detail','Parts','Opt','NV','Data','Main']){
     await p.evaluate(t=>document.getElementById('tabBtn'+t).click(),tab);
     await p.waitForTimeout(250);
     const overflow=await p.evaluate(()=>Math.max(...[document.documentElement,document.querySelector('.wrap')].map(e=>e.scrollWidth-e.clientWidth)));
     if(overflow)issues.push({width,tab,overflow});
    }
    console.log('TABS',theme,width,JSON.stringify(issues));
   }
   await p.waitForTimeout(1000);
  }
  if(!old){
   const click=sel=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)throw Error(s);e.click()},sel);
   const wait=ms=>p.waitForTimeout(ms);
   for(const colorScheme of ['light','dark']){
    await p.emulateMedia({colorScheme});await p.setViewportSize({width:360,height:844});
    await click('#tabBtnNV');
    for(let i=1;i<=9;i++){
     await click('#nvLab nav button:nth-child('+i+')');await wait(100);
     const x=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,getComputedStyle(document.querySelector('.dock19 .shift19')).backgroundColor,document.querySelector('#nvLab nav [aria-pressed=true]')?.textContent]);
     console.log('TEST NV',colorScheme,i,x);assert.equal(x[0],0);assert(x[2]);
    }
    await click('#tabBtnMain');
    await click('#open70');assert(await p.locator('#drive70[open]').count());await p.evaluate(()=>document.querySelector('#drive70').close());
    await click('#resetDefaultsBtn');await click('#ask712 button:first-child');
    await click('[data-v24-act=hev3759]');await click('#ask712 button:first-child');
    await click('#q68report');await wait(500);
    console.log('TEST report',await p.locator('#review68[open]').count());
    await p.evaluate(()=>document.querySelector('#review68')?.close());
    await wait(500);
    const v=await p.evaluate(()=>{window.calls={};document.querySelector('#cPresets [data-gear="2"]').click();return window.probe.verify()});
    console.log('TEST residue',v.rows.length,v.max_residual);assert(v.ok&&v.rows.length===7&&v.max_residual<1e-9);
    await wait(800);
    console.log('TEST calls',await p.evaluate(()=>window.calls));assert.deepEqual(await p.evaluate(()=>calls),{verifyAll:1});
    await click('#view3dBtn');await wait(600);
    const labels=await p.evaluate(()=>probe.labels());console.log('TEST cover',JSON.stringify(await p.evaluate(()=>probe.measure())));console.log('TEST labels',colorScheme,JSON.stringify(labels));assert(labels.length&&labels.every(x=>[105,162].includes(x)));
    await click('#view2dBtn');
   }
   await p.evaluate(()=>{window.calls={};document.querySelector('#handoffDownloadBtn').click()});await wait(600);
   console.log('TEST export',await p.evaluate(()=>calls));
   assert.deepEqual(await p.evaluate(()=>calls),{verifyAll:1,verifyExtra:1,runSelfCheck:1});
   await click('.mode-main[data-mode=a7]');await click('#a7Presets [data-gear="4"]');await click('#view3dBtn');await wait(800);
   console.log('TEST A7cover',JSON.stringify(await p.evaluate(()=>probe.measure())));
   await p.evaluate(()=>document.querySelector('.gl-wrap canvas').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true})));await wait(900);
   const pre=await p.evaluate(()=>probe.snapshot());console.log('TEST A7',pre);
   await p.reload();await wait(1800);
   const post=await p.evaluate(()=>probe.snapshot());console.log('TEST reload',post);
   assert(Math.hypot(...post.cam.map((v,i)=>v-pre.cam[i]))<1);assert(post.mode==='a7'&&post.view&&post.gear==='4'&&post.lite>0);
   await click('#view2dBtn');await click('.mode-main[data-mode=cst]');await click('#plans73 [data-choice="1"]');
   await p.evaluate(()=>{let e=document.querySelector('#cS1Teeth');e.value=42;for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))});
   await click('#apply69');console.log('TEST applied',await p.evaluate(()=>[gear69.read(),document.querySelector('#toothMsg69').textContent]));
   await click('#cPresets [data-gear="3"]');await wait(600);await p.reload();await wait(1400);
   const back=await p.evaluate(()=>[gear69.read().z,cxFwd.snapshot().active,document.querySelector('#cPresets [aria-pressed=true]')?.dataset.gear]);
   console.log('TEST B',JSON.stringify(back));assert(back[0][0]===42&&back[1]===1&&back[2]==='3');
   await click('#resetDefaultsBtn');await click('#ask712 button:last-child');await wait(700);
   assert.equal(await p.evaluate(()=>gear69.read().z[0]),38);
   for(const sel of ['#cxLab [data-action=demo]','#cxLab [data-action=clear]','#cxLab [data-copy]']){
    await click(sel);await click('#ask712 button:first-child');
   }
   const sample=await p.evaluate(()=>JSON.stringify(cxFwd.snapshot()));
   for(const sel of ['#specImportFile','#cxFile']){
     await p.setInputFiles(sel,{name:'review.json',mimeType:'application/json',buffer:Buffer.from(sample)});
     await p.waitForSelector('#ask712[open]',{timeout:3500});await click('#ask712 button:last-child');
   }
   await p.evaluate(()=>document.querySelector('[data-v24="veh.tireR"]').setAttribute('aria-invalid','true'));
   await click('#handoffDownloadBtn');await click('#ask712 button:last-child');
   await p.evaluate(()=>document.querySelector('[data-v24="veh.tireR"]').removeAttribute('aria-invalid'));
   console.log('TEST modal cancel, imports and warnings OK');
   await click('#tabBtnMain');
   await click('.homeNav button:last-child');
   for(let i=0;i<7;i++){
    await click('#cxLab [data-step="'+i+'"]');await wait(120);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
   }
   await click('[data-home=motion]');
   for(const m of ['single','double','simpson','rav','lep','cst','a7']){
    await click('.mode-main[data-mode='+m+']');await click('#view3dBtn');await wait(400);
    for(const colorScheme of ['dark','light']){
      await p.emulateMedia({colorScheme});await wait(100);
      const cache=await p.evaluate(()=>probe.cache());console.log('TEST buffers',m,cache);
      assert(cache[0]<=cache[1]);if(m==='a7')assert(cache[2]>cache[3]);
      const dims=await p.evaluate(()=>probe.measure());console.log('TEST geometry',m,colorScheme,dims);
      if(!dims.ok)issues.push([m,colorScheme,dims]);
    }
    await click('#view2dBtn');
    if(['simpson','rav','lep'].includes(m)){
      await click('#tabBtnNV');
      const detail=await p.evaluate(()=>{const x=linkNV16();return [x.title,x.gear,x.valid,nvLabApp.read()[0]?.sets.map(g=>g.m),document.documentElement.scrollWidth-innerWidth]});
      console.log('TEST compound',detail);assert(detail[2]&&detail[3]?.length>=2&&!detail[4]);
      await click('#nvMenu19 [data-v="5"]');
      const fn=p.locator('#nvLab [data-in=fn]');await fn.fill('150');await fn.press('Tab');
      if(await p.locator('#nvLab button[data-hit16]').count()){await p.locator('#nvLab button[data-hit16]').first().click();assert((await p.locator('#hit16').innerText()).includes('rpm'))}
      await click('#tabBtnMain');
    }
   }
   await click('.mode-main[data-mode=cst]');await click('#tabBtnNV');await click('.mode-main[data-mode=rav]');
   assert(await p.evaluate(()=>!document.querySelector('#tabNV').hidden&&document.querySelector('#nvLab').innerText.includes('라비뇨')));
   await click('.mode-main[data-mode=cst]');assert(await p.isEnabled('#tabBtnNV'));
   const paths=await p.evaluate(()=>{
      const d=cxFwd.snapshot();const a=d.plans[d.active];Object.assign(a.values,{P:22,I:36,M:69,T:44,O:31,D:80});for(const k of ['P','I','M','T','O','D'])a.status[k]=1;
      cxFwd.load(cxFwd.validate(d));tabBtnMain.click();document.querySelector('#cPresets [data-gear="2"]').click();tabBtnNV.click();
      return [nvLabApp.save().d,nvLabApp.read()[1].sets.filter(g=>g.ext).map(g=>[g.name,g.m,g.u,g.v])];
   });
   console.log('TEST NVH P3',JSON.stringify(paths));assert.equal(paths[0],1);assert.equal(paths[1].length,4);assert(Math.abs(paths[1][0][1]+paths[1][1][1])<1e-8);assert(paths[1][0][2]>0&&paths[1][0][3]<0);
  }
  if(!old){
    const history=await p.evaluate(async()=>{
      tabBtnMain.click();
      let d=structuredClone(cxFwd.snapshot());d.step=0;
      delete d.schema;delete d.plans[d.active].note;delete d.plans[d.active].status;
      d.plans[d.active].values.v=210;d.plans[d.active].values.r=370;
      cxFwd.load(cxFwd.validate(d));
      const el=document.getElementById('cx_v');el.value='190';
      for(const type of ['input','change'])el.dispatchEvent(new Event(type,{bubbles:true}));
      await Promise.resolve();
      const delta=cxDelta.textContent;
      const speed=()=>cxFwd.snapshot().plans[d.active].values.v;
      const now=speed();cxUndo.click();const prev=speed();cxRedo.click();
      return [now,prev,speed(),delta];
    });
    console.log('TEST edits',history);assert.deepEqual(history.slice(0,3),[190,210,190]);assert(history[3].includes('휠'));
  }
  if(!old){
    const click=sel=>p.evaluate(s=>document.querySelector(s).click(),sel);
    for(const [m,n,rev] of [['rav',4,true],['simpson',3,true],['lep',6,true],['a7',7,true],['cst',4,false],['single',0,false],['double',0,false]]){
     await click('.mode-main[data-mode='+m+']');await click('#tabBtnNV');
     const details=await p.evaluate(({m,n,rev})=>{
       const root=document.querySelector('#nvLab'),box=document.querySelector('.wrap'),list=()=>[...root.querySelectorAll('[data-shift]')];
       const failures=[];
       if(root.querySelector('[data-key=mode]')||list().length!==n+Number(rev))failures.push('rail');
       if(!n)return [m,failures,root.textContent.slice(0,60)];
       for(const b of list()){
          const k=b.dataset.shift;
          root.querySelector('[data-shift="'+k+'"]').click();
          const selected=root.querySelector('[data-shift][aria-pressed=true]')?.dataset.shift;
          const main=nvPresets19().querySelector('[aria-pressed=true]')?.dataset.gear;
          const info=linkNV16(),actual=info.reverse?'R':info.gear;
          if(k!==selected||k!==actual||main!==k||!nvLabApp.read().length)failures.push([k,selected,main,actual]);
       }
       root.querySelector('[data-shift="2"]').click();
       box.scrollTop=box.scrollHeight;
       const dock=root.querySelector('.dock19').getBoundingClientRect(),bounds=box.getBoundingClientRect();
       const pos=list()[1].getBoundingClientRect();
       const top=document.elementFromPoint(pos.x+pos.width/2,pos.y+pos.height/2)?.closest('[data-shift]')?.dataset.shift;
       if(dock.top<bounds.top-1||dock.bottom>bounds.bottom||top!=='2'||document.documentElement.scrollWidth>innerWidth)failures.push([dock.top,dock.bottom,bounds.top,top]);
       box.scrollTop=0;
       return [m,failures,dock.top,dock.height];
     },{m,n,rev});console.log('TEST dock',JSON.stringify(details));assert.deepEqual(details[1],[]);
     if(n){
       await p.locator('[data-shift="1"]').click();
       assert.equal(await p.evaluate(()=>linkNV16().gear),'1');
       await p.locator('.open19').tap();await p.locator('#nvMenu19 [data-v="5"]').tap();
       await p.locator('[data-shift="2"]').click();
       assert.equal(await p.locator('#nvMenu19 [aria-pressed=true]').textContent(),'Campbell');
       await click('[data-key=main19]');assert.equal(await p.evaluate(()=>nvPresets19().querySelector('[aria-pressed=true]').dataset.gear),'2');
     }else await click('#tabBtnMain');
    }
  }
  if(!old){
   await p.setViewportSize({width:1366,height:860});
   await p.evaluate(()=>{document.querySelector('.mode-main[data-mode=a7]').click();tabBtnNV.click()});
   await p.locator('#nvMenu19 [data-v="5"]').click();
   const pc=await p.evaluate(()=>[document.querySelectorAll('#nvMenu19 button').length,document.querySelectorAll('#nvLab [data-key=mode]').length,document.documentElement.scrollWidth-innerWidth]);
   console.log('TEST desktop NVH',pc);assert.deepEqual(pc,[9,0,0]);
  }
  console.log('ERRORS',file,JSON.stringify(errors.slice(0,5)),errors.length);
  if(!old&&errors.length)issues.push(errors.length);
  await p.close();
 }
 console.log('TEST issues',JSON.stringify(issues));assert.deepEqual(issues,[]);console.log('MOBILE PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1000));process.exitCode=1});
