const fs=require('fs'),assert=require('node:assert/strict');
const js=fs.readFileSync('nv.js','utf8');
const get=Function(`
const s={mode:3,q:0,edits:{},op:0,modal:{},max:4000,cap:4000,relative:1,quality:8,width:20,boost:2,weight1:1,weight2:1,weight3:1},combos=[[0,1]],abs=Math.abs,pi=Math.PI,finite=Number.isFinite,seq=n=>Array.from({length:n},(_,i)=>i);
const choice={z:29,r:89,p:[23,25],m:2581/60,n:3};
${js.slice(js.indexOf('const angleTolerance'),js.indexOf('let restoreWarning'))}
${js.slice(js.indexOf('function positions'),js.indexOf('function sources'))}
${js.slice(js.indexOf('const modalFields='),js.indexOf('let playing='))}
${js.slice(js.indexOf('function compliance('),js.indexOf('function responseInputs'))}
return (resHz,torque,calibrated=1,patch={})=>{Object.assign(s,{resHz,resOn:+!!resHz,torque,calibrated},patch);return responseModel()}
`)();
const cases=[
 [16,500,100,1,728,.036],[17,1000,100,1,1183,.075],[17,1000,100,2,728,.007],
 [18,0,200,1,1183,.132],[18,0,200,1,1455,.230],
 ...[[1,728,.020],[1,1183,.073],[1,1455,.128],[1,2182,.355],[1,3364,.664],[1,3909,1],[2,728,.007],[2,1183,.028],[2,1728,.045],[3,455,.006],[3,728,.010],[3,1183,.060]].map(c=>[19,0,100,...c]),
 [20,522,100,1,728,.055],[21,542,100,1,728,.038],
 [22,1043,100,1,1455,.210],[22,1043,100,2,728,.011],[22,1043,100,2,819,.008],[22,1043,100,2,910,.008],[22,1043,100,2,1001,.014],
 [23,1565,100,1,2182,.499],[23,1565,100,3,728,.014],[24,2412,100,1,3364,.936],
 [25,2803,100,1,3909,1],[25,2803,100,1,3364,.502],[26,2803,100,1,2182,.268],[26,2803,100,2,1728,.034]];
const out=['시험,공진 Hz (0=OFF),토크 Nm,GMF,rpm,원본,V6.1,V6.2,V6.2 절대오차,비고'];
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
fs.writeFileSync('Codex_FWD_V6.2_Amplitude.csv','\ufeff'+out.join('\n')+'\n');
