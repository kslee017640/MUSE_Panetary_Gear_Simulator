const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:1280,height:2200}});p.setDefaultTimeout(25000)
let errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))})
p.on('dialog',async d=>d.accept())
await p.route(/^https?:/,r=>r.abort())
async function open(f){await p.goto('about:blank');await p.setContent(fs.readFileSync(f,'utf8'));await p.waitForTimeout(900);assert((await p.locator("#verifySummary").textContent()).includes("FAIL 0"));console.log(await p.evaluate(()=>[document.querySelector('#verifySummary').textContent,document.querySelector('#a7VerifySummary').textContent,window.cxFwd?.pack().active,document.querySelector('#cxLab').getBoundingClientRect().width]))}
const click=sel=>p.locator('#cxLab '+sel).first().click(),act=k=>click('[data-action="'+k+'"]'),step=i=>click('[data-step="'+i+'"]')
await open('Codex_FWD_V6.3.html')
assert.equal(await p.locator("#fricPanel,#a7FricPanel,[data-a7fric],[data-fric-apply]").count(),0);console.log(await p.evaluate(()=>Array.from(document.querySelectorAll("#verifyExtraBody tr,#a7VerifyBody tr")).filter(t=>/WARNING|NOT TESTED/.test(t.innerText||t.textContent)).map(t=>t.textContent.trim().slice(0,60))))
await p.locator('#cxLab').screenshot({path:'lab.png'})
await click('summary');await act('demo')
await step(1);await act('search');await p.waitForSelector('#cxOptions [role=status]');console.log((await p.locator('#cxOptions').innerText()).slice(0,130))
await p.locator('#cxLab').screenshot({path:'geom.png'})
assert(await p.locator('[data-pick]').count()>0)
await click('[data-pick="0"]')
assert((await p.evaluate(()=>window.cxFwd.pack().results[0].outputs.reserve))>=0)
await p.fill('#cx_bore','200');await p.selectOption('[data-st=bore]','3')
assert((await p.locator('#cxResult').innerText()).includes('내벽 침범'))
await act('search');await p.waitForSelector('#cxOptions [role=status]')
assert.equal(await p.locator('#cxOptions [data-verdict=PASS]').count(),0)
await p.fill('#cx_bore','355')
await p.fill('#cx_Ahi','60')
assert((await p.locator('#cxResult').innerText()).includes('최소 > 최대'))
await p.fill('#cx_Ahi','86')
await click('[data-plane="1"]')
await click('[data-plane="0"]')
for(let i=2;i<7;i++){await step(i);console.log((await p.locator('#cxResult').innerText()).slice(0,120))}
await p.fill('#cxNote','검증 <test> & A')
await click('[data-copy="1"]');await click('[data-plan="1"]');await step(0);await p.fill('#cx_max','18000');await p.selectOption('[data-st=max]','3')
const save=async(k,f)=>{let d=p.waitForEvent('download');await act(k);let file=await d;console.log(file.suggestedFilename());await file.saveAs(f)}
await save('save','trial.json')
await save('handoff','trial.html')
await open('trial.html')
const verify=async()=>{let data=await p.evaluate(()=>window.cxFwd.pack());assert.equal(data.active,1);assert.equal(data.plans[1].status.max,3);assert.equal(data.plans[1].values.max,18000);assert.equal(data.plans[0].values.max,19000);assert.equal(data.plans[1].note,'검증 <test> & A')}
await verify()
await save("handoff","trial2.html");await open("trial2.html");await verify()
if(fs.existsSync("trial.html")&&await p.evaluate(()=>window.cxFwd.pack().active===1)){console.log("snapshot restored")}
await open('Codex_FWD_V6.3.html')
await p.setInputFiles('#cxFile','trial.json');await p.waitForTimeout(500);await verify()
if(fs.existsSync("trial.html")&&await p.evaluate(()=>window.cxFwd.pack().active===1)){console.log("snapshot restored")}
await p.setViewportSize({width:390,height:850})
for(let i=0;i<7;i++){await step(i);console.log(i,await p.evaluate(()=>{let e=document.querySelector('#cxLab');return [e.clientWidth,e.scrollWidth,document.documentElement.scrollWidth]}))}
await p.setViewportSize({width:1280,height:2200});await open("Codex_FWD_V6.3.html");await save("save","Codex_FWD_V6.3_Start.json");await click("summary");await act("demo");await step(1);await save("save","Codex_FWD_V6.3_Example.json");await save("handoff","Codex_FWD_V6.3_Example_Handoff.html");await step(3);await p.locator("#cxLab").screenshot({path:"forces.png"})
assert.equal(errors.length,0)
}finally{await b.close()}
})()
