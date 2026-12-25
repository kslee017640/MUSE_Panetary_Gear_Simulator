const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('Codex_FWD_V7.1.html','utf8');
const part=(a,b)=>html.slice(html.indexOf('  function '+a+'('),html.indexOf('  function '+b+'('));
const search=Function(part('validLeverPair','leverCheck')+part('v24Ratios','v24ParseCurve')+part('quick68Search','quick68Disc')+'return quick68Search')();
const o={zsMin:24,zsMax:40,zrMin:65,zrMax:120,zpMin:12,n1:4,n2:4,module1Mm:2,module2Mm:2,maxOuterMm:260,minClearM:.1,minBearingSpaceMm:5};
const t={i1:3.6,i4:.75},fixed={Zs1:30,Zr1:78,Zs2:24,Zr2:72};
const metric=(s,r)=>({geo:{coaxialOk:true},outer:r*2+10,clrMm:.2,space:6,beta:0});
const run=(opts={},lock=null)=>search(t,{...o,...opts},lock,metric);
const res=run();
assert.equal(res.picks[0].error,0);
for(const p of res.picks){
 for(const g of [p.a,p.b]){
  assert.equal(g.zs+2*g.zp,g.zr);
  assert.equal((g.zs+g.zr)%g.n,0);
  assert.ok(g.err<=.020000001);
 }
 assert.ok(Math.abs(p.ratios[1]-1-p.a.zr/p.a.zs*p.b.zs/(p.b.zs+p.b.zr))<1e-10);
}
const lock=run({},fixed);
assert.equal(lock.picks.length,1);
assert.deepEqual(lock.picks[0].a.harmonics,[0,1,0]);
assert.deepEqual(lock.picks[0].b.harmonics,[1,1,1]);
assert.ok(run({minClearM:.11}).error);
assert.ok(run({maxOuterMm:100}).error);
assert.ok(run({n1:5},fixed).error);
assert.ok(run({},{...fixed,Zr2:73}).error);
assert.ok(run({zrMax:1e6}).error);
assert.ok(search({...t,i4:.5},o,null,metric).error);
console.log('PASS quick search');
const mesh=Function(fs.readFileSync('compare68.js','utf8')+';return compare68Mesh')();
for(const p of res.picks){
 const [first,second]=mesh(p,3.759,.37);
 const output=40000/3600/(2*Math.PI*.37)*3.759;
 // Independent mesh checks via the other member in each set.
 assert.ok(Math.abs(first-output*p.a.zs*(p.ratios[1]-1))<1e-9);
 assert.ok(Math.abs(second-output*p.b.zr*(1-p.ratios[3]))<1e-9);
}
console.log('PASS 2nd gear mesh frequencies');
const pkg=Function('GearGeometry','fmt',fs.readFileSync('package68.js','utf8')+';return {gearPackage68,package68Length}')(
 {massInertia:({b})=>({massKg:b})},(n,d)=>n.toFixed(d));
const part68={n:4,b:25,outer:180,geo:{sp:{g1:{},g2:{}},rp:{g2:{}}}};
const dims=pkg.gearPackage68(part68,{...part68,b:35,outer:210,n:3});
assert.equal(dims.outer,210);
assert.equal(dims.axial,80);
assert.equal(dims.massKg,6*25+5*35);
assert.match(pkg.package68Length(dims.axial,70),/10\.0 mm 초과/);
assert.doesNotMatch(pkg.package68Length(dims.axial,80),/초과/);
console.log('PASS gear dimensions, counts and axial limits');
const peak=Function(fs.readFileSync('strength68.js','utf8')+';return strength68Peak')();
const loads=[{a1:1,a2:0},{a1:1,a2:.65},{a1:1/3.6,a2:0},{a1:0,a2:-.25}];
assert.deepEqual(peak(loads,450,1),[1,2]);
assert.deepEqual(peak(loads,450,2),[2]);
assert.deepEqual(peak(loads,[10,0,-200,400],1),[3]);
assert.deepEqual(peak(loads,[10,0,-200,400],2),[4]);
assert.deepEqual(peak(loads,0,1),[]);
console.log('PASS peak gears for tied, individual, negative and zero loads');
const rank=Function('fmt',fs.readFileSync('rank68.js','utf8')+';return rank68Rows')((v,n)=>v.toFixed(n));
const ok={freeRpm:9000,pinRelRpm:5000,eta:96,axial:80,outer:200,basis:{tInMax:450},sf:1.5,sh:1.3,massKg:10};
const limits={maxInputRpm:6000,freeLimitRpm:15000,maxBearingRpm:20000,minEta:95,maxAxialMm:120,maxOuterMm:340,minSf:1.2,minSh:1.1};
const identical=[res.picks[0],res.picks[0]],vehicles=identical.map(()=>({perf:{hardFail:[]}}));
const select=(a,b,vs=vehicles)=>rank(identical,[a,b],vs,limits);
assert.equal(select(ok,ok).winners.length,2);
assert.equal(select({...ok,sh:1,massKg:1},ok).winners[0].i,1);
assert.equal(select(ok,ok,null).winners.length,0);
assert.equal(select({...ok,basis:{tInMax:0}},{...ok,eta:90}).winners.length,0);
assert.equal(select(ok,ok,[vehicles[0],{perf:{hardFail:[{label:'등판'}]}}]).winners[0].i,0);
assert.equal(select(ok,{...ok,sh:limits.minSh}).allowed.length,2);
console.log('PASS equal ranks, exclusion, no data, no winner and inclusive limit');
