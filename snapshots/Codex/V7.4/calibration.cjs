const fs=require('fs'),assert=require('node:assert/strict');
const js=fs.readFileSync('nv.js','utf8');
const create=Function(`
const s={phaseFit:1,mode:3,q:0,edits:{},op:0,modal:{},max:4000,cap:4000,relative:1,quality:8,width:20,boost:2,weight1:1,weight2:1,weight3:1},combos=[[0,1]],abs=Math.abs,pi=Math.PI,finite=Number.isFinite,seq=n=>Array.from({length:n},(_,i)=>i);
const choice={z:29,r:89,p:[23,25],m:2581/60,n:3};
${js.slice(js.indexOf('const angleTolerance'),js.indexOf('let restoreWarning'))}
${js.slice(js.indexOf('function positions'),js.indexOf('function sources'))}
${js.slice(js.indexOf('const modalFields='),js.indexOf('let playing='))}
${js.slice(js.indexOf('function compliance('),js.indexOf('function responseInputs'))}
return (gear)=> (resHz,torque,calibrated=1,patch={})=>{Object.assign(choice,gear);Object.assign(s,{resHz,resOn:+!!resHz,torque,calibrated},patch);return responseModel()}
`)();
const get=create({});
const cases=[
 [16,500,100,1,728,.036],[17,1000,100,1,1183,.075],[17,1000,100,2,728,.007],
 [18,0,200,1,1183,.132],[18,0,200,1,1455,.230],
 ...[[1,728,.020],[1,1183,.073],[1,1455,.128],[1,2182,.355],[1,3364,.664],[1,3909,1],[2,728,.007],[2,1183,.028],[2,1728,.045],[3,455,.006],[3,728,.010],[3,1183,.060]].map(c=>[19,0,100,...c]),
 [20,522,100,1,728,.055],[21,542,100,1,728,.038],
 [22,1043,100,1,1455,.210],[22,1043,100,2,728,.011],[22,1043,100,2,819,.008],[22,1043,100,2,910,.008],[22,1043,100,2,1001,.014],
 [23,1565,100,1,2182,.499],[23,1565,100,3,728,.014],[24,2412,100,1,3364,.936],
 [25,2803,100,1,3909,1],[25,2803,100,1,3364,.502],[26,2803,100,1,2182,.268],[26,2803,100,2,1728,.034]];
const out=['시험,공진 Hz (0=OFF),토크 Nm,GMF,rpm,원본,V6.1,V7.4,V7.4 절대오차,비고'];
let total=0,old=0,worst=0;
for(const c of cases){
 const [id,f,t,h,r,a]=c,m=get(f,t),rpm=m.grids[h-1].find(x=>Math.round(x)===r);
 assert(rpm);
 const v=m.value(rpm,h),b=get(f,t,0).value(rpm,h),err=Math.abs(v-a);
 total+=err;old+=Math.abs(b-a);worst=Math.max(worst,err);
 out.push([...c,b.toFixed(6),v.toFixed(6),err.toFixed(6),id===21?'중심 주파수 추정':''].join(','));
}
console.log({count:cases.length,mae:total/cases.length,legacy:old/cases.length,worst});
assert(worst<.011&&total/cases.length<.004&&total<old);
for(const torque of [0,100,200]){
 const m=get(2803,torque);
 assert.deepEqual(m.grids.map(g=>g.length),[45,31,21]);
 const max=Math.max(...m.grids.flatMap((g,j)=>g.map(r=>m.value(r,j+1))));
 assert(Math.abs(max-(torque/100)**.85)<1e-10);
}
assert.equal(get(2803,100,1,{weight1:0,weight2:0,weight3:0}).value(728,1),0);
fs.writeFileSync('Codex_FWD_V7.4_Amplitude.csv','\ufeff'+out.join('\n')+'\n');
// Same 600 rpm input, 100 Nm, ring held, no external resonance.
const checks=[
 [27,29,4,[1054.80,1638.34,2507.75,2837.69,3887.05],[0,0,0],[[1,1455,.113],[1,2182,.369],[1,3364,.571],[2,1728,.040],[3,1183,.009]]],
 [28,29,3,[991.71,1638.34,2446.02,2837.69,3561.91],[0,0,1],[[3,1183,.060]]],
 [29,30,3,[1002,1638.34,2462.08,2837.69,3623.08],[1,1,1],[[1,1364,.101],[1,2182,.235],[1,3273,.781],[1,3909,1],[2,2364,.054],[3,1637,.008]]],
 [30,30,4,[1064,1638.34,2519.70,2837.69,3968.46],[0,1,0],[]]
];
const rows=['시험,Zs,IP,OP,Zr,N,GMF,rpm,Hz,원본,V6.2,V7.4,구분'];
for(const [id,z,n,modes,phase,points] of checks){
 const make=create({z,r:z+60,p:[23,23],m:z*(z+60)/60,n});
 const before=make(0,100,1,{phaseFit:0,weight1:1,weight2:1,weight3:1}),after=make(0,100,1,{phaseFit:1});
 assert.deepEqual(after.phase.map(Math.round),phase);
 assert.equal(after.modes.length,5);
 modes.forEach((v,i)=>assert(Math.abs(after.modes[i].hz-v)<(i===0&&z===30?.5:.005)));
 let total=0,prior=0;
 const peak=(m,h)=>m.grids[h-1].reduce((a,b)=>m.value(a,h)>m.value(b,h)?a:b);
 if(id===29)assert.equal(Math.round(peak(after,1)),3909);
 if(id===30){
  const r=peak(after,2);
  assert.equal(after.value(r,2).toFixed(2),'0.71');
  rows.push([id,z,23,23,z+60,n,2,'최대','','약 0.71',before.value(peak(before,2),2).toFixed(6),after.value(r,2).toFixed(6),'그래프 판독 · 잠정 보정 · 오차 집계 제외'].join(','));
 }
 for(const [h,r,a] of points){
  const rpm=after.grids[h-1].find(x=>Math.round(x)===r);
  assert(rpm);
  const b=before.value(rpm,h),v=after.value(rpm,h);
  total+=Math.abs(a-v);prior+=Math.abs(a-b);
  if(id<29)assert.equal(b,v);
  rows.push([id,z,23,23,z+60,n,h,r,(h*after.m*rpm/60).toFixed(1),a,b.toFixed(6),v.toFixed(6),id===29?'보정':'대조'].join(','));
 }
 if(points.length)console.log(id,prior/points.length,total/points.length);
 if(id===29)assert(total/6<.001 && total<prior);
}
fs.writeFileSync('Codex_FWD_V7.4_Phase.csv','\ufeff'+rows.join('\n')+'\n');
