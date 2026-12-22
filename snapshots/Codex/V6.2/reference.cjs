const fs=require('fs'),assert=require('node:assert/strict');
const js=fs.readFileSync('nv.js','utf8');
const solve=Function(`
const s={mode:3,modal:{},op:0}, combos=[[0,1]],abs=Math.abs,pi=Math.PI,finite=Number.isFinite,seq=n=>Array.from({length:n},(_,i)=>i);
${js.slice(js.indexOf('const modalFields='),js.indexOf('let playing='))}
return (patch,g)=>{
 const b={...modalParams(),...patch};
 b.kpp=(b.ksp+b.krp)/2;
 return modalSolve(g,b,1,false).groups.slice(1).map(x=>x.hz);
}`)();
const base={z:29,p:[23,25],r:89,n:3};
let count=0,worst=0;
for(const [params,expected,g] of [
 [{ksp:22},[1310.50,2837.69,3836.76],{z:28,p:[33],r:95,n:3}],
 [{jp:.60},[1052.65,1638.34,2408.17],{z:28,p:[33],r:95,n:3}],
 [{},[988.53,1638.34,2443.89,2837.69,3564]],
 [{ksp:22},[1052.73,1951.53,2873.82]],
 [{krp:22},[1301.98,1951.53,2995.61]],
 [{jp:.6},[826.40,1158.48,1817.61]],
 [{jc:50},[950.43,1638.34,2441.73]],
 [{js:1},[857.09,1638.34,2239.37,2837.69,3172.06]],
 [{mp:160},[972.48,1638.34,2442.98]],
 [{rc:55.15},[1031.44,1638.34,2465.22,2837.69,3591.51]],
 [{rp:20},[1136.78,1927.46,2870.19,3338.46,4168.49]],
 [{jr:60},[988.53,1638.34,2443.89,2837.69,3564]],
 [{},[1054.80,1638.34,2507.75,2837.69,3887.05],{...base,p:[23,23],n:4}],
 [{},[1255.91,2316.97,2830.94],{z:28,p:[33],r:95,n:3}]
]){
 const result=solve(params,g||base);
 console.log(params,result.map(x=>x.toFixed(2)));
 expected.forEach((hz,i)=>{
 const error=Math.abs(result[i]-hz);
 assert(error<.0051,hz+' vs '+result[i]);count++;worst=Math.max(worst,error);
 });
}
console.log('PASS',count,'max error Hz',worst);
