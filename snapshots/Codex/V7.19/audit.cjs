const fs=require('node:fs'), assert=require('node:assert/strict');
const html=fs.readFileSync('Codex_FWD_V7.19.html','utf8');
const nv=html.slice(html.indexOf('// Codex V6.8 | all speeds'));
function fn(src,name){
 const i=src.indexOf('function '+name+'(');
 assert(i>=0);
 return src.slice(i,src.indexOf('\n'+(src===nv?'':'  ')+'}',i)+(src===nv?2:4));
}
const {standalone,combos}=Function('const abs=Math.abs, '+nv.match(/combos=\[\[.*?\]\]/)[0]+';'+fn(nv,'set')+fn(nv,'standalone')+';return {standalone,combos}')();
let checks=0;
function near(a,b){assert(Math.abs(a-b)<1e-7*Math.max(1,Math.abs(b)),a+' vs '+b);checks++}
for(const double of [false,true]){
 const solve=Function(double?'dbl':'state',fn(html,double?'solveDbl':'solve')+';return '+(double?'solveDbl':'solve')+'()');
 for(const [Zs,Zr] of [[30,90],[28,84],[32,104]]){
 const names=['sun','ring','carrier'];
 const p=(Zr-Zs)/(double?4:2);
 for(const [op,[a,b,c]] of combos.entries()){
 const {w,ratio}=solve({Zs,Zr,input:names[a],fixed:names[b]});
 const s=standalone(Zs,double?[p,p]:[p],Zr,3,op);
 const g=s.sets[0],speeds=[g.u,g.v,g.c];
 near(speeds[a],1);near(speeds[b],0);near(ratio,s.ratio);
 names.forEach((k,i)=>near(w[k],speeds[i]));
 near(Zs*(w.sun-w.carrier),(double?1:-1)*Zr*(w.ring-w.carrier));
 near((w[double?'planetIn':'planet']-w.carrier)*p,-g.m);
 if(double)near((w.planetOut-w.carrier)*p,g.m);
 near(s.t.reduce((x,y)=>x+y),0);
 near(s.t.reduce((x,y,i)=>x+y*speeds[i],0),0);
 if(double&&op===0&&Zs===30){near(g.c*600,-300);near(Math.abs(g.m)*600/60,450)}
 }
 const lock=solve({Zs,Zr,fixed:'lock'});Object.values(lock.w).forEach(v=>near(v,1));
 }
}
console.log('Kinematics, mesh and balance',checks);
const api=Function('const hybInt=Math.round;'+html.slice(html.indexOf('  // Page 3 targets.'),html.indexOf('  function v25ThermalStep('))+'return {hev64Inputs,v24RegenPoint,v24Ctx,v24Defaults,v24MotorEta}')();
const x=api.hev64Inputs(api.v24Defaults().inp,3.51,false),cfg={i1:3.6,i4:.75,gp:3.14,G:3.51};
const regen=v=>api.v24RegenPoint(api.v24Ctx(x),cfg,v,1);
Object.assign(x.drive,{etaAT:90,etaDown:95,etaP3gear:85,atNm:30,p3Nm:40});
x.batt.chgKw=100;
for(const mu of [1,.001,0]){
 x.veh.muRoad=mu;
 for(const v of [10,-10,0]){
 const r=regen(v);
 assert(r.mechOk);
 const p2=-r.tP2*r.nIn*Math.PI/30000,p3=-r.tP3*r.nP3*Math.PI/30000;
 near(-r.fRegen*v/3600,(p2/.90+p3/.85)/.95);
 near(x.batt.auxKw-r.battKw,p2*api.v24MotorEta(x.p2)+p3*api.v24MotorEta(x.p3));
 if(!mu||!v)near(r.fRegen,0);
 if(mu===1&&v){near(Math.abs(r.tP2),30);near(Math.abs(r.tP3),40)}
 if(mu===.001&&v)near(Math.abs(r.fRegen),mu*(x.veh.mass+x.veh.addMass)*9.81*x.veh.drivenPct/100);
 }
}
x.veh.muRoad=1;x.batt.chgKw=.3;near(regen(10).battKw,-.3);
for(const bad of [0,101,NaN]){x.drive.etaDown=bad;near(regen(10).fRegen,0);near(regen(10).battKw,x.batt.auxKw)}
console.log('PASS total',checks);

// Compare the actual clutch-constrained two-equation solver with the concept
// calculator, including free members and signed pinion spin at fixed output.
const section=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const four=Function(section('  var CST_GEARS={','  var CST_TEXT=')+
 section('  function solveCstWith(','  function solveCst()')+
 section('  function v24Ratios(','  function v24ParseCurve(')+
 section('  function v25ElementSpeeds(','  function v25MechCheck(')+
 section('  function validLeverPair(','  function leverComparison(')+
 'return {solveCstWith,v24Ratios,v25ElementSpeeds,validLeverPair,leverCheck}')();
const before=checks;
const schedule=[[1,0,1,0],[1,0,0,1],[1,1,0,0],[0,1,0,1]];
for(const [i1,i4] of [[2,.75],[3.6,.5],[3.6,1],[null,.75],[3.6,NaN]]){
 assert.equal(four.leverCheck({i1,i4},false),null);
}
for(const [i1,i4,i2] of [[3.6,.75,1.65],[3.6,.73,1.702],[3.7,.75,1.675]]){
 const result=four.leverCheck({i1,i4},false);
 assert(result.ok);near(result.solved[1],i2);
}
const teeth=[[30,78],[30,90],[36,96],[40,100],[42,114],[32,104]];
for(const [Zs1,Zr1] of teeth)for(const [Zs2,Zr2] of teeth){
 const spec={Zs1,Zr1,Zs2,Zr2};
 const solved=schedule.map(row=>four.solveCstWith(...row.map(Boolean),spec));
 const cfg={i1:solved[0].ratio,i4:solved[3].ratio};
 const rr=four.v24Ratios(cfg.i1,cfg.i4);
 for(const [i,sol] of solved.entries()){
   assert.equal(+sol.gear,i+1);near(rr.ratios[i],sol.ratio);
   for(const rpm of [-900,0,1000]){
     const el=four.v25ElementSpeeds(cfg,i+1,rpm);
     near(el.nIn,sol.ratio*rpm);
     for(const key of ['S1','X','O','S2','p1','p2']){
       near(el[key.startsWith('p')?key+'Abs':key],sol.w[key]*sol.ratio*rpm);
     }
     schedule[i].forEach((active,j)=>{
       if(active)near(el.fricRel[['C1','C2','B1','B2'][j]],0);
     });
   }
 }
}
console.log('PASS 4AT',checks-before,'numeric comparisons across 36 tooth pairs and concept targets');

const getDef=name=>{
 const start=html.indexOf("  var "+name+"=");
 assert(start>=0);
 return html.slice(start,html.indexOf(";",start)+1);
};
const model=Function(["A7_SPEC_DEF","A7_GEARS","a7","CST_GEARS","cst"].map(getDef).join("\n")+
 section("  function a7C1Speed","  function a7Els")+section("  function solveCstWith","  function solveCst()")+
 "return {a7SolveEls,A7_GEARS,CST_GEARS,solveCstWith}")();
const a7r=Object.values(model.A7_GEARS).map(es=>model.a7SolveEls(es).ratio);
const cstr=Object.values(model.CST_GEARS).map(({c1,c2,b1,b2})=>model.solveCstWith(c1,c2,b1,b2).ratio.toFixed(3));
assert.equal(cstr.join('/'),'3.684/1.723/1.000/0.731');
assert.equal((a7r[0]/a7r[6]).toFixed(4),'8.1005');
console.log('4AT',cstr,'A7',a7r,'span',a7r[0]/a7r[6]);

const compound=Function(['simp','GEARS','rav','RAV_SETS','RAV_GEARS','RAV_EL','lep','LEP_SETS','LEP_GEARS','LEP_EL'].map(getDef).join('\n')+'var lepGeom={};'+['solveSimp','solveRav','solveLep'].map(k=>fn(html,k)).join('\n')+';return {simp,GEARS,rav,RAV_SETS,RAV_GEARS,lep,LEP_SETS,LEP_GEARS,lepGeom,solveSimp,solveRav,solveLep}')();
const startMesh=checks;
for(const es of Object.values(model.A7_GEARS)){
 const {w}=model.a7SolveEls(es);
 near(50*(w.S1-w.C1),-82*(w.R1-w.C1));near(34*(w.S2-w.C2),82*(w.R2-w.C2));
 near(50*(w.S3-w.C34),-94*(w.R34-w.C34));near(34*(w.S4-w.C34),94*(w.R34-w.C34));
}
for(const {c1,c2,b1,b2} of Object.values(model.CST_GEARS)){
 const {w}=model.solveCstWith(c1,c2,b1,b2);
 near(38*(w.S1-w.O),-102*(w.X-w.O));near(42*(w.S2-w.X),-114*(w.O-w.X));
}
const sameMesh=(z,u,c,r,v,p,planet)=>{
 near(z*(u-c),-r*(v-c));near(z*(u-c),-p*(planet-c));
};
for(const [key,el] of Object.entries(compound.GEARS)){
 const {Zs,Zrf,Zrr}=Object.assign(compound.simp,el);
 const {gear,w,Zpf,Zpr}=compound.solveSimp();assert.equal(gear,key);
 sameMesh(Zs,w.S,w.O,Zrf,w.Rf,Zpf,w.pf);sameMesh(Zs,w.S,w.Cr,Zrr,w.O,Zpr,w.pr);
}
for(const [set,t] of compound.RAV_SETS.entries())for(const [k,el] of Object.entries(compound.RAV_GEARS)){
 Object.assign(compound.rav,el,{set});const {gear,w}=compound.solveRav();assert.equal(gear,k);
 sameMesh(t.Zs,w.S,w.C,t.Zr,w.R,t.Zpl,w.pl);
 near(t.Zl*(w.L-w.C),t.Zr*(w.R-w.C));near(t.Zl*(w.L-w.C),-t.Zps*(w.ps-w.C));
}
for(const [set,t] of compound.LEP_SETS.entries())for(const [k,el] of Object.entries(compound.LEP_GEARS)){
 Object.assign(compound.lep,el,{set});compound.lepGeom.Zp1=(t.Zr1-t.Zs1)/2;
 const {gear,w}=compound.solveLep();assert.equal(gear,k);
 sameMesh(t.Zs1,w.Sf,w.Cf,t.Zr1,w.Rf,compound.lepGeom.Zp1,w.pf);
 sameMesh(t.Zlarge,w.large,w.C,t.Zring,w.R,t.Zlong,w.pl);
 near(t.Zsmall*(w.small-w.C),t.Zring*(w.R-w.C));near(t.Zsmall*(w.small-w.C),-t.Zshort*(w.ps-w.C));
}
console.log("Order identities",checks-startMesh);
