const fs=require('node:fs'), assert=require('node:assert/strict');
const html=fs.readFileSync('Codex_FWD_V6.7.html','utf8');
const nv=fs.readFileSync('nv.js','utf8');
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
