const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const data=[];
 for(const file of ['../V7.2/Codex_FWD_V7.2.html','Codex_FWD_V7.3.html']){
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.setDefaultTimeout(90000);
  await p.setContent(fs.readFileSync(file,'utf8'));
  await p.waitForFunction(()=>document.querySelector('#verifySummary')?.textContent.includes('FAIL'));
  const d=await p.evaluate(()=>{
   const text=e=>{const t=e.cloneNode(true);t.querySelectorAll('button').forEach(n=>n.remove());return t.textContent.trim()};
   const rows=[...document.querySelectorAll('#verifyExtraBody tr')].map(r=>[...r.cells].map(text));
   return {rows,ratios:[...document.querySelectorAll('#cPresets span')].map(x=>parseFloat(x.textContent)),
     a7:text(document.querySelector('#a7VerifySummary')),a7table:text(document.querySelector('#a7VerifyTables')),
     summary:text(document.querySelector('#verifySummary')),top:document.querySelector('#cSvg').getBoundingClientRect().top,
     play:document.querySelector('#cPlayBtn').getBoundingClientRect().top,
     noLabel:[...document.querySelectorAll('input,select,textarea')].filter(x=>!x.labels?.length&&!x.getAttribute('aria-label')&&!x.getAttribute('aria-labelledby')&&x.type!=='hidden').map(x=>x.id)};
  });
  console.log(file,d.summary,d.a7,d.ratios,d.top,d.play,d.noLabel);
  data.push(d);
  if(data.length===2){
   for(const colorScheme of ['light','dark']){
    await p.emulateMedia({colorScheme});
    await p.screenshot({path:'/tmp/final69-'+colorScheme+'.png'});
    const results=await p.evaluate(()=>{
      const lum=s=>{const a=s.match(/\d+/g).slice(0,3).map(k=>k/255).map(k=>k<=.04045?k/12.92:((k+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]};
      return ['#basis69','#plans73 button','#cPlayBtn','#cDirBtn','#homeNav button','#modeMenu summary','#cPresets button[aria-pressed=true]','#view2dBtn','#tabBtnDetail'].map(s=>{
       const el=document.querySelector(s),st=getComputedStyle(el);let bg=el;
       while(getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;
       const a=lum(st.color),b=lum(getComputedStyle(bg).backgroundColor);
       return [s,Math.min(el.offsetHeight,el.offsetWidth),+((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)];
      });
    });
    console.log(colorScheme,JSON.stringify(results));
    assert.ok(results.every(([s,size,ratio])=>size>=44&&ratio>=4.5));
   }
  }
  assert.deepEqual(errors,[]);await p.close();
 }
 const [a,z]=data;
 assert.deepEqual(z.ratios,[3.684,1.723,1,.731]);assert.deepEqual(a.ratios,z.ratios);
 assert.ok(z.a7.includes('PASS')&&z.a7table.length>100);
 assert.equal(a.a7,z.a7);assert.equal(a.a7table,z.a7table);
 assert.deepEqual(a.rows,z.rows);assert.ok(z.rows.some(r=>r[2]?.includes('8.1005')));
 assert.deepEqual(z.noLabel,[]);assert.ok(z.play<=a.play&&z.top<=a.top);
 console.log('PASS identical verification rows and A7 table',z.rows.length,z.a7table.length);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,950));process.exitCode=1});
