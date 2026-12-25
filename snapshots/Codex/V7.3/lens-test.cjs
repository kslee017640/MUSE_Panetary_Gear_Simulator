const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright'),{PNG}=require('pngjs');
const lum=rgb=>rgb.slice(0,3).reduce((v,x,i)=>v+[.2126,.7152,.0722][i]*(x<=10?x/3294.6:((x/255+.055)/1.055)**2.4),0);
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(process.env.NO_GPU?['--disable-webgl']:[])]});
 try{
 const p=await b.newPage({viewport:{width:360,height:844},isMobile:true,hasTouch:true,offline:true});
 p.setDefaultTimeout(90000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.setContent(fs.readFileSync('Codex_FWD_V7.3.html','utf8'));
 await p.waitForFunction(()=>document.querySelectorAll("#cSvg g[transform*=rotate]").length>=10);
 console.log(await p.evaluate(()=>document.documentElement.className));
 const a=await p.locator('#tabBtnMain').boundingBox(),b2=await p.locator('#tabBtnParts').boundingBox();
 await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();
 await p.waitForSelector('.travel72');
 await p.waitForTimeout(350);
 const clip={x:6,y:Math.floor(a.y)-4,width:345,height:Math.ceil(a.height)+8};
 const grab=async name=>PNG.sync.read(await p.screenshot({clip,path:'/tmp/lens-'+(process.env.NO_GPU?'cpu-':'')+name+'.png'}));
 const before=await grab('press');
 await p.mouse.up();
 await p.evaluate(()=>{document.addEventListener('click',()=>requestAnimationFrame(()=>{
 const anim=document.querySelector('.travel72')?.getAnimations()[0];
 if(anim){anim.pause();anim.currentTime=47}
 }),{once:true})});
 await p.mouse.click(b2.x+b2.width/2,b2.y+b2.height/2);
 await p.waitForSelector('.travel72');
 const bent=await grab('bent');
 const neutral=await p.addStyleTag({content:'.travel72{backdrop-filter:none!important}'});
 const flat=await grab('flat');
 let count=0;
 for(let j=0;j<flat.data.length;j+=4)if(Math.abs(flat.data[j]-bent.data[j])>16)count++;
 console.log('refraction pixels',count,errors);assert(count>40);assert.deepEqual(errors,[]);
 await neutral.evaluate(el=>el.remove());
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,550));process.exitCode=1});
