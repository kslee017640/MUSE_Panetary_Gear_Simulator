const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright'),{PNG}=require('pngjs');
const lum=rgb=>rgb.slice(0,3).reduce((v,x,i)=>v+[.2126,.7152,.0722][i]*(x<=10?x/3294.6:((x/255+.055)/1.055)**2.4),0);
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:360,height:844},isMobile:true,hasTouch:true,offline:true});
 p.setDefaultTimeout(90000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.setContent(fs.readFileSync('Codex_FWD_V7.5.html','utf8'));
 await p.waitForFunction(()=>document.querySelector('#verifySummary')?.textContent.includes('FAIL'));
 await p.waitForFunction(()=>document.querySelectorAll("#cSvg g[transform*=rotate]").length>=10);
 async function check(name){
  await p.waitForTimeout(500);
  await p.screenshot({path:'/tmp/glass-'+name+'.png'});
  const labels=await p.evaluate(()=>{
   const list=[];
   for(const e of document.querySelectorAll('body *:not(svg *)')){
    const r=e.getBoundingClientRect();
    if(!r.width||r.bottom<0||r.top>innerHeight||e.closest('svg,canvas,[hidden],.wrap>header')||document.querySelector('dialog[open]')&&!e.closest('dialog'))continue;
    for(const t of e.childNodes){
     if(t.nodeType!==3||!t.textContent.trim())continue;
     const range=new Range();range.selectNodeContents(t);
     for(const {x,y,width,height} of range.getClientRects()){
      if(!width||!height||!e.contains(document.elementFromPoint(x+width/2,y+height/2)))continue;
      list.push([e.id||e.className||t.textContent.trim().slice(0,10),getComputedStyle(e).color,x,y,width,height]);
     }
    }
   }
   return list;
  });
  const hide=await p.addStyleTag({content:'body *:not(svg *){-webkit-text-fill-color:transparent!important;text-shadow:none!important}'});
  const im=PNG.sync.read(await p.screenshot());await hide.evaluate(e=>e.remove());
  const ratios=labels.map(([id,color,x,y,w,h])=>{
   const fg=lum(color.match(/\d+/g).map(Number));
   const samples=[.15,.5,.85].map(u=>{
    const k=4*(Math.floor(y+h*.5)*im.width+Math.floor(x+w*u)),bg=lum([...im.data.subarray(k,k+3)]);
    return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
   });
   return [id,+Math.min(...samples).toFixed(2)]
  });
  console.log(name,ratios.length,Math.min(...ratios.map(a=>a[1])),JSON.stringify(ratios.filter(a=>a[1]<4.5)).slice(0,450));
  assert.ok(ratios.length>0&&ratios.every(a=>a[1]>=4.5),name);
 }
 for(const colorScheme of ['light','dark']){
  await p.emulateMedia({colorScheme});
  for(const width of [430,390,360]){
   await p.setViewportSize({width,height:844});
   assert.deepEqual(await p.evaluate(()=>[document.documentElement,document.querySelector('.wrap')].map(e=>e.scrollWidth-e.clientWidth)),[0,0]);
  }
  await p.waitForFunction(()=>document.querySelectorAll("#cSvg g[transform*=rotate]").length>=10);
  await check(colorScheme);
  for(const tab of ['Detail','Parts','Opt','Data','Main']){
    await p.locator('#tabBtn'+tab).tap();
    await p.evaluate(()=>document.querySelector('.wrap').scrollTop=0);
    assert.deepEqual(await p.evaluate(()=>[document.documentElement,document.querySelector('.wrap')].map(e=>e.scrollWidth-e.clientWidth)),[0,0]);
    if(tab!=='Main')await check(tab+'-'+colorScheme);
  }
  await p.locator('#open70').tap();await check('drive-'+colorScheme);await p.locator('#exit70').tap();
  await p.locator('#tabBtnNV').tap();await check('nv-'+colorScheme);
  await p.locator('#tabBtnMain').tap();await p.evaluate(()=>document.querySelector('.wrap').scrollTop=0);
 }
 assert.deepEqual(errors,[]);console.log('No overflow or errors');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,480));process.exitCode=1})
