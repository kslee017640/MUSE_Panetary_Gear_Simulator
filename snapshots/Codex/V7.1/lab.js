/* Codex FWD V7.1 — independent concept workspace. No storage or network. */
(()=>{
'use strict';
const root=document.getElementById('cxLab'), $=id=>root.querySelector('#cx'+id);
const steps=['요구조건','기어 배치','고속 회전','이중 맞물림','지지 강성','치면 검토','설계안 비교'];
const labels=['미정','가정','목표','확정','예시'], names='PMTOD', abc='ABC';
const fields=[
 [['v','차량 최고속','km/h'],['r','타이어 동반경','mm'],['max','P3 회전수 상한','rpm'],['g','P3 총감속비 목표','배'],['h','4속 출력 → 디프 목표','배'],['w','가용 폭','mm'],['y','가용 높이','mm']],
 [['P','P3 피니언 P','잇수'],['M','TR 드라이브 M','잇수'],['T','TR 드리븐 T','잇수'],['O','아웃풋 O','잇수'],['D','디프 D','잇수'],['m','공통 모듈 P~T','mm'],['b','M 헬릭스각','°'],['u','OD 모듈','mm'],['j','O 헬릭스각','°'],['a','M → P 방향','°'],['c','M → T 방향','°'],['e','O → D 방향','°']],
 [['n','P3 검토 회전수','rpm'],['di','P3 베어링 내경','mm'],['do','베어링 외경','mm'],['lim','베어링 허용속도','rpm']],
 [['tp','P3 축 토크','N·m'],['tm','4속 출력축 토크','N·m'],['al','P~T 치직각 압력각','°'],['ao','OD 치직각 압력각','°']],
 [['L','M 베어링 간격','mm'],['x','A 기준 M 작용점','mm'],['d','M 축 외경','mm'],['E','탄성계수','GPa'],['ka','A 등가 지지강성','N/μm'],['kb','B 등가 지지강성','N/μm']],
 [['bp','P–M 유효 치폭','mm'],['bt','M–T 유효 치폭','mm'],['bo','O–D 유효 치폭','mm']],[]
];
fields[1].unshift(['bore','공통 하우징 내경','mm'],['cl','요구 간극 (편측)','mm'],['hx','내경 중심 X','mm'],['hy','내경 중심 Y','mm'],
 ...['A','B','C'].flatMap((k,i)=>['lo','hi'].map((lim,j)=>[k+lim,k+' · '+['P–M','M–T','O–D'][i]+(j?' 최대':' 최소'),'mm'])));
fields[1].push(['minAxis','D와 M·P·아이들 간 최소 축거리','mm']);
for(const k of names)fields[1].push(['pk'+k,k+' 포켓 내경','mm']);
for(const k of names)fields[1].push(['z'+k,k+' 중심 Z','mm'],['fw'+k,k+' 실제 치폭','mm']);
fields[1].push(['zGap','최소 축방향 간극 · 편측','mm'],['zMax','하우징 내부 폭','mm']);
fields[1].push(['zStart','내부 시작 Z · 비우면 자유 이동','mm']);
fields[1].push(['I','별도 아이들 I','잇수'],['pkI','I 포켓 내경','mm'],['zI','I 중심 Z','mm'],['fwI','I 실제 치폭','mm']);
const gearNames=v=>v.I?'PMTODI':'PMTOD';
const meshes=v=>v.I?[[0,5],[5,1],[1,2],[3,4]]:[[0,1],[1,2],[3,4]];
const defs=Object.fromEntries(fields.flat().map(f=>[f[0],f]));
const preset={I:36,max:19000,b:20,j:20,a:90,c:-90,e:-90,al:20,ao:20,E:210};
const example={...preset,pkI:76,zI:0,fwI:26,pkP:60,pkM:150,pkT:175,pkO:75,pkD:185,zP:0,zM:0,zT:0,zO:38,zD:38,fwP:24,fwM:30,fwT:30,fwO:34,fwD:34,zGap:3,zMax:80,Alo:130,Ahi:141,Blo:120,Bhi:130,Clo:104,Chi:115,bore:440,cl:5,minAxis:65,a:160,c:-80,e:30,v:210,r:370,g:3.759*3.14,h:3.759,w:480,y:540,P:21,M:66,T:79,O:25,D:78,m:1.6,u:2,n:19000,di:30,do:55,tp:60,tm:200,L:120,x:75,d:42,ka:150,kb:150,bp:22,bt:28,bo:32};
function plan(v=preset){return {internal:window.gear69.example(),values:{...v},sources:{},status:Object.fromEntries(Object.keys(v).map(k=>[k,v===example?4:1])),note:''}}
const fresh=()=>({active:0,step:0,plans:[plan(),plan(),plan()]});
let state=fresh(), msg='', candidates=[];
function valid(k,x){
 if(!Number.isFinite(x))return false;
 if(k==='I'||names.includes(k))return Number.isInteger(x)&&x>=6&&x<=1000;
 if(['b','j'].includes(k))return Math.abs(x)<60;
 if(['a','c','e'].includes(k))return Math.abs(x)<=360;
 if(['al','ao'].includes(k))return x>0&&x<45;
 if(/^z[PMTODI]$/.test(k)||['zStart','hx','hy','x','tp','tm'].includes(k))return Math.abs(x)<=1e7;
 return x<=1e7&&((k==='n'||k==='zGap'||k==='cl'||k.endsWith('lo'))?x>=0:x>0);
}
const active=()=>state.plans[state.active];
function capture(){active().internal=window.gear69.read()}
function selectPlan(i){
 if(!Number.isInteger(i)||!state.plans[i]||!permit())return false;
 capture();state.active=i;window.gear69.apply(active().internal);msg='';draw();return true;
}
function snapshot(){
 const plans=state.plans.slice();
 plans[state.active]={...active(),internal:window.gear69.read()};
 return {kind:'Codex-FWD',schema:1,active:state.active,step:state.step,plans};
}
const rad=Math.PI/180, cos=x=>Math.cos(rad*x),sin=x=>Math.sin(rad*x),tan=x=>Math.tan(rad*x);
const ok=Number.isFinite, fmt=(x,n=2)=>ok(x)?Number(x.toFixed(n)).toLocaleString('en-US',{maximumFractionDigits:n}):'—';
// Minimum enclosing disk for unequal gear tip circles. First try the
// limiting pair, then intersect feasible housing-center disks by bisection.
function envelope(xy,R){
 const idx=[0,1,R[2]>=R[3]?2:3,4];if(R.length===6)idx.push(5);
 let r=-1,x=0,y=0;
 for(const i of idx){
  const [a,b]=xy[i];
  if(R[i]>r){r=R[i];x=a;y=b}
  for(const j of idx){
   if(i>=j)continue;
   const dx=xy[j][0]-a,dy=xy[j][1]-b,d=Math.sqrt(dx*dx+dy*dy);
   const u=(d+R[i]+R[j])/2;
   if(u>r&&u>R[j]&&d>0){r=u;x=a+dx*(r-R[i])/d;y=b+dy*(r-R[i])/d}
  }
 }
 function inside(a,b,r){
  for(const i of idx)if((a-xy[i][0])**2+(b-xy[i][1])**2>(r-R[i]+1e-10)**2)return false;
  return true;
 }
 if(inside(x,y,r))return [x,y];
 let upper=0;
 for(const i of idx)upper=Math.max(upper,Math.hypot(x-xy[i][0],y-xy[i][1])+R[i]);
 function feasible(u){
  for(const i of idx)for(const j of idx){
   if(i>=j)continue;
   const [a,b]=xy[i],dx=xy[j][0]-a,dy=xy[j][1]-b,d=Math.sqrt(dx*dx+dy*dy),ri=u-R[i],rj=u-R[j];
   if(d===0||d>ri+rj||d<Math.abs(ri-rj))continue;
   const l=(ri*ri-rj*rj+d*d)/(2*d),h=Math.sqrt(Math.max(0,ri*ri-l*l));
   for(const dir of [1,-1]){
    const xx=a+(dx*l-dir*dy*h)/d,yy=b+(dy*l+dir*dx*h)/d;
    if(inside(xx,yy,u)){x=xx;y=yy;return true}
   }
  }
  return false
 }
 for(let n=0;n<36;n++){const mid=(r+upper)/2;if(feasible(mid))upper=mid;else r=mid}
 return [x,y]
}
const bounds=['A','B','C'],pairs=['P–M','M–T','O–D'],tol=1e-7;
function issues(v){
 let a=[];
 for(const k of bounds)if(v[k+'lo']>v[k+'hi'])a.push(k+' 최소 > 최대');
 if(ok(v.hx)!==ok(v.hy))a.push('중심 X·Y를 함께 입력하거나 모두 비우세요');
 if(v.cl*2>=v.bore)a.push('요구 간극이 하우징 반경 이상');
 return a;
}
function fits(v,k,value){
 return !(value<v[k+'lo']-tol||value>v[k+'hi']+tol);
}
function space(v,xy,R){
 if(!ok(xy.flat().reduce((s,x)=>s+x,0)+R.reduce((s,x)=>s+x,0))||ok(v.hx)!==ok(v.hy))return {walls:[],center:[]};
 const center=ok(v.hx)?[v.hx,v.hy]:envelope(xy,R);
 const edges=xy.map(([x,y],i)=>Math.hypot(x-center[0],y-center[1])+R[i]);
 const outer=Math.max(...edges),wall=v.bore/2-outer;
 return {center,outer,wall,walls:edges.map(u=>v.bore/2-u),critical:edges.indexOf(outer),reserve:wall-v.cl,required:2*(outer+v.cl)};
}
function axial(v,xy,R){
 const names=gearNames(v);
 const fail=[], pockets=[], spans=[], contact=[], clear=[];
 for(let i=0;i<names.length;i++){
  const k=names[i],d=v['pk'+k],x=v['z'+k],h=v['fw'+k]/2;
  const gap=d/2-R[i],extra=gap-v.cl;
  pockets.push({d,gap,extra}); spans.push([x-h,x+h]);
  if(gap< -tol||extra< -tol)fail.push(k+' 포켓 간극 부족 '+fmt(ok(extra)?-extra:-gap,3)+' mm');
 }
 for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++){
  const pair=names[i]+names[j], b={PM:v.I?null:'bp',PI:'bp',MI:'bp',MT:'bt',OD:'bo'}[pair];
  const overlap=Math.min(spans[i][1],spans[j][1])-Math.max(spans[i][0],spans[j][0]);
  if(b){
   contact.push({pair,overlap,target:v[b]});
   if(overlap<=0||overlap<v[b]-tol)fail.push(pair+' 축방향 치폭 겹침 부족');
  }else if(Math.hypot(xy[i][0]-xy[j][0],xy[i][1]-xy[j][1])<=R[i]+R[j]+tol){
   clear.push({pair,gap:-overlap});
   if(overlap>tol||-overlap<v.zGap-tol)fail.push(pair+' 축방향 간섭 또는 간극 부족');
  }
 }
 const known=spans.filter(a=>ok(a[0])),low=known.length?Math.min(...known.map(a=>a[0])):NaN,high=known.length?Math.max(...known.map(a=>a[1])):NaN,width=high-low,required=width+2*v.zGap;
 if(ok(v.zStart)&&(low<v.zStart+(v.zGap??0)-tol||high>v.zStart+v.zMax-(v.zGap??0)+tol))fail.push('고정 Z 구간 이탈');
 if(width>v.zMax+tol||required>v.zMax+tol)fail.push('축방향 하우징 폭 초과');
 return {fail,pockets,spans,contact,clear,low,high,width,required,complete:known.length===names.length&&ok(required+v.zMax)&&contact.every(r=>ok(r.target))&&pockets.every(p=>ok(p.extra))};
}
function rejected(v,z){
 return z.axial.fail.length>0||z.axisCross||bounds.some(k=>!fits(v,k,z[k]))||z.reserve < -tol||z.wall < -tol||z.gap < -tol||z.width>v.w+tol||z.height>v.y+tol||z.need>v.max+tol
}

function solve(v){
 const {P,M,T,O,D,m,u,b,j,a,c,e,v:km,r,max,tp,tm,n,di,do:out,L,x,d,E,ka,kb}=v;
 const wheel=tireRadiusUI.pending(r)?NaN:km*1e6/(120*Math.PI*r), ceiling=max/wheel, gp=M/P, gt=T/M, go=D/O, G=T*D/(P*O), H=gt*go;
 const diam=[P,M,T,O,D].map((z,i)=>i<3?z*m/cos(b):z*u/cos(j));
 const idle=v.I?m*v.I/cos(b):0;
 if(v.I)diam.push(idle);
 const [p,q,t,o,f]=diam, A=(p+q)/2+idle,B=(q+t)/2,C=(o+f)/2;
 const xy=[[A*cos(a),A*sin(a)],[0,0],[B*cos(c),B*sin(c)],[B*cos(c),B*sin(c)],[B*cos(c)+C*cos(e),B*sin(c)+C*sin(e)]];
 if(v.I)xy.push([(q+idle)/2*cos(a),(q+idle)/2*sin(a)]);
 const R=diam.map((z,i)=>z/2+(i<3||i===5?m:u));
 const bound=(i,s)=>Math.max(...xy.map((pt,k)=>s*pt[i]+R[k]));
 const left=bound(0,-1),top=bound(1,1),width=left+bound(0,1),height=top+bound(1,-1);
 const gap=Math.hypot(xy[0][0]-xy[2][0],xy[0][1]-xy[2][1])-R[0]-R[2];
 const rpm=[n,n/gp,n*P/T,n*P/T,n/G];
 if(v.I)rpm.push(n*P/v.I);
 const speed=diam.map((z,i)=>z*rpm[i]*Math.PI/60000);
 const Fp=2000*tp/p, Ft=Fp+2000*tm/q, Fo=Ft*t/o;
 // M viewed along +Z toward origin. Positive torque CCW. Separating force is radial inward.
 function force(F,ang){
  const fr=Math.abs(F)*tan(v.al)/cos(b);
  return [-fr*cos(ang)-F*sin(ang),-fr*sin(ang)+F*cos(ang),-F*tan(b)];
 }
 const U=force(Fp,a),V=force(-Ft,c),F=U.map((h,i)=>h+V[i]),Fr=Math.hypot(F[0],F[1]);
 const ra=Fr*(L-x)/L,rb=Fr*x/L, I=Math.PI*d**4/64;
 const flex=Fr*(x<0?x*x*(L-x):x>L?(x-L)**2*x:x*x*(L-x)**2/L)/(3*E*I);
 const support=(ra/ka)*(1-x/L)+(rb/kb)*x/L;
 const slip=meshes(v).map(([i,k])=>{
  const alpha=i===3?v.ao:v.al, beta=i===3?j:b, mn=i===3?u:m;
  const at=Math.atan(tan(alpha)/cos(beta));
  const run=l=>Math.sqrt(R[l]**2-(diam[l]*Math.cos(at)/2)**2)-diam[l]*Math.sin(at)/2;
  const contact=(run(i)+run(k))/(Math.PI*mn*Math.cos(at)/cos(beta));
  const vm=(rpm[i]+rpm[k])*Math.PI/30000*Math.max(run(i),run(k));
  return [vm,contact,Math.max(run(i)-diam[k]*Math.sin(at)/2,run(k)-diam[i]*Math.sin(at)/2)];
 });
 const axisNear=Math.min(v.I?Math.hypot(xy[4][0]-xy[5][0],xy[4][1]-xy[5][1]):Infinity,Math.hypot(...xy[4]),Math.hypot(xy[4][0]-xy[0][0],xy[4][1]-xy[0][1]));
 const axisCross=axisNear<tol||axisNear<v.minAxis-tol;
 return {...space(v,xy,R),axial:axial(v,xy,R),axisCross,axisNear,idler:v.I?{pi:v.I/P,im:M/v.I,piMm:(p+idle)/2,imMm:(q+idle)/2,rpm:-rpm[5]}:null,wheel,ceiling,gp,gt,go,G,H,diam,A,B,C,xy,R,left,top,width,height,gap,rpm,speed,need:wheel*G,ndm:out>di?n*(di+out)/2:NaN,Fp,Ft,Fo,U,V,F,Fr,ra,rb,flex,support,slip};
}
const hints=[
 '차량 최고속과 동반경부터 입력하세요. 빠른 체험은 아래 ‘설계 메모 · 복사 · 예시’에서 예시로 채우세요.',
 '배치·속도 판정은 확정값만 통과합니다. 가정·목표·예시는 보류되며 추천에서 제외됩니다. 공통 내경과 편측 간극을 입력하세요. 05·06에서 포켓과 축방향 조건을 추가할 수 있습니다. M축이 원점이며 내경 중심 X·Y를 모두 비우면 필요한 내경이 가장 작은 중심을 찾습니다.',
 '차량 최고속에서 필요한 rpm과 별도의 검토 운전점을 구분합니다. P3 직결·외륜 고정 기준입니다.',
 '동일 운전점의 토크를 입력하세요. 구동은 양수, 회생은 음수입니다. 헬릭스는 오른손 +, 왼손 −입니다.',
 '트랜스퍼 드라이브 M 축의 횡방향 변형을 추정합니다. 두 지지점을 A=0, B=L에 놓습니다. 오버행도 입력할 수 있습니다.',
 '표준 무전위 인벌류트 가정입니다. 미끄럼속도와 치근 하중 지표로 후보를 비교하세요.',
 '같은 운전조건에서 비교하세요. 빈칸은 미정이며 계산 가능한 항목만 표시합니다.'
];
function notices(v,z){
 const list=[];
 const warn=(t,a)=>list.push(['warn',t,'',a]);
 for(const t of issues(v))warn(t,'기어 배치에서 최소·최대 거리와 하우징 중심을 확인하세요.');
 for(const t of z.axial.fail)warn(t,t.includes('포켓')?'포켓 지름과 기어 외경을 비교하세요.':t.includes('치폭')?'맞물리는 두 기어의 축방향 위치를 맞추세요.':'기어의 축방향 위치와 치폭, 하우징 폭을 확인하세요.');
 if(z.axisCross)warn('디프축과 입력측 축의 중심 거리 부족','배치각을 조절해 축 사이 거리를 늘리세요.');
 for(const k of bounds)if(!fits(v,k,z[k]))warn(k+' 축간거리 범위 이탈','현재 '+fmt(z[k])+' mm입니다. 해당 기어의 잇수와 모듈을 확인하세요.');
 if(z.wall < -tol)warn('하우징 내벽 침범 '+fmt(-z.wall,3)+' mm','기어 외경 또는 배치각을 조정하세요.');
 else if(z.reserve < -tol)warn('간극 부족 '+fmt(-z.reserve,3)+' mm','하우징 내경과 배치 중심을 확인하세요.');
 if(tireRadiusUI.pending(v.r))list.push(['error','동반경 단위 확인','회전수 계산을 보류합니다.','미터값은 1,000을 곱해 mm로 입력하세요.']);
 const limit=Math.floor(z.ceiling*10000)/10000;
 for(const [title,speed,method] of [['목표비 적용 시 P3',v.g*z.wheel,'목표 총감속비를'],['실제 잇수 기준 P3',z.need,'P·T·O·D 잇수를 조정해 총감속비를']]){
  if(speed>v.max+tol)list.unshift(['warn',title+' 상한 초과',fmt(speed)+' rpm / 상한 '+fmt(v.max)+' rpm (+'+fmt(speed-v.max)+')',method+' '+fmt(limit,4)+' 이하로 낮추세요.',[speed,v.max]]);
 }
 if(z.width>v.w+tol||z.height>v.y+tol)warn('기어 투영 외곽 초과','기어 배치의 폭과 높이를 가용 공간과 비교하세요.');
 if(v.n>v.max)warn('검토 rpm이 모터 상한 초과','고속 회전에서 검토점을 '+fmt(v.max)+' rpm 이하로 설정하세요.');
 if(v.do<=v.di)list.push(['error','베어링 내·외경 확인','','고속 회전에서 외경을 내경보다 크게 입력하세요.']);
 if(Math.max(v.n??0,ok(z.need)?z.need:0)>v.lim)warn('베어링 허용속도 초과','허용값 '+fmt(v.lim)+' rpm과 최고속 필요 회전수 및 검토점을 비교하세요.');
 if(z.slip.some(t=>t[2]>0))warn('기초원 이하 물림 가능성','치면 검토에서 압력각과 잇수 조합을 확인하세요.');
 return list;
}
function risks(v,z){return notices(v,z).map(item=>item.slice(1,4).filter(Boolean).join(' · '))}

const gateKeys=['pkI','lim','max','bore','cl','zMax','zGap','zStart','w','y','minAxis','bp','bt','bo',...bounds.flatMap(k=>[k+'lo',k+'hi']),...[...names].map(k=>'pk'+k)];
function metadata(p){
 return Object.fromEntries(gateKeys.map(k=>[k,{value:p.values[k]??null,limitStatus:p.status[k]===3?'confirmed':p.status[k]===4?'example':'assumed',source:p.sources?.[k]||(p.status[k]===4?'내장 예시':!ok(p.values[k])?'미입력':'사용자 입력 · 출처 미기재')}]))
}
function judge(p,v,z){
 const names=gearNames(v),geoKeys=[...names,'m','u','b','j','a','c','e'];
 const codes=new Set(), q=z.axial, hard=new Set();
 if(tireRadiusUI.pending(v.r))codes.add('RADIUS_UNIT_UNKNOWN');
 const sure=k=>ok(v[k])&&p.status[k]===3;
 function check(bad,code,keys){
  if(!bad)return;
  codes.add(code);
  if(keys.every(sure))hard.add(code);else codes.add('LIMIT_UNCONFIRMED');
 }
 const core=[...geoKeys,'v','r','n','max','lim','bore','cl','zMax','bp','bt','bo','zGap',...bounds.flatMap(k=>[k+'lo',k+'hi'])];

 for(const k of names)core.push('fw'+k,'z'+k);
 for(const k of core)if(!ok(v[k]))codes.add(k==='zGap'?'AXIAL_GAP_UNKNOWN':'DIMENSION_UNKNOWN');
 for(const k of [...core,...gateKeys,'hx','hy'])if((k!=='pkI'||v.I)&&ok(v[k])&&!sure(k))codes.add('LIMIT_UNCONFIRMED');
 if(ok(v.hx)!==ok(v.hy))codes.add('DIMENSION_UNKNOWN');
 if(!sure('zGap'))codes.add('AXIAL_GAP_UNKNOWN');
 for(const [speed,keys] of [[v.n,['n']],[z.need,['v','r','P','O','T','D']]]){
  check(speed>v.lim+tol,'BEARING_RPM_EXCEEDED',[...keys,'lim']);
  check(speed>v.max+tol,'MOTOR_RPM_EXCEEDED',[...keys,'max']);
 }
 // A known subset can prove a violation even if the total envelope is unknown.
 const fixed=ok(v.zStart), known=q.spans.filter(a=>ok(a[0]));
 function spanBad(rows,gap){
  const low=Math.min(...rows.map(x=>x[0])),high=Math.max(...rows.map(x=>x[1]));
  return high-low+2*gap>v.zMax+tol||fixed&&(low<v.zStart+gap-tol||high>v.zStart+v.zMax-gap+tol)
 }
 const confirmed=q.spans.filter((_,i)=>sure('z'+names[i])&&sure('fw'+names[i]));
 const over=spanBad(known,v.zGap??0)||[...names].some(k=>v['fw'+k]+2*(v.zGap??0)>v.zMax+tol);
 const gap=sure('zGap')?v.zGap:0;
 const proven=sure('zMax')&&(spanBad(confirmed,gap)&&(!fixed||sure('zStart')||Math.max(...confirmed.map(a=>a[1]))-Math.min(...confirmed.map(a=>a[0]))+2*gap>v.zMax+tol)||[...names].some(k=>sure('fw'+k)&&v['fw'+k]+2*gap>v.zMax+tol));
 check(over||proven,'AXIAL_SPAN_EXCEEDED',proven?[]:['unresolved']);
 const face=pair=>[...pair].flatMap(k=>['z'+k,'fw'+k]);
 for(const {pair,overlap,target} of q.contact){
  const key={PM:'bp',PI:'bp',MI:'bp',MT:'bt',OD:'bo'}[pair];
  check(overlap<=0||overlap<target-tol,'MESH_OVERLAP_INSUFFICIENT',[...face(pair),key]);
  for(const k of pair)check(v['fw'+k]<target-tol,'MESH_OVERLAP_INSUFFICIENT',['fw'+k,key]);
 }
 for(const {pair,gap:g} of q.clear){
  const radial={PT:['P','M','T','m','b','a','c'],PO:['P','M','T','O','m','b','u','j','a','c'],MO:['M','T','O','m','b','u','j'],TO:[],TD:['T','O','D','m','b','u','j']}[pair]||geoKeys;
  check(g< -tol||g<v.zGap-tol,'AXIAL_OVERLAP',[...face(pair),...radial,...(v.I?['I']:[]),...(g< -tol?[]:['zGap'])]);
 }
 for(const [i,k] of bounds.entries()){
  const keys=[['P','M','m','b'],['M','T','m','b'],['O','D','u','j']][i];
  if(i===0&&v.I)keys.push('I');
  for(const s of ['lo','hi'])check(s==='lo'?z[k]<v[k+s]-tol:z[k]>v[k+s]+tol,'AXIS_RANGE_EXCEEDED',[...keys,k+s]);
 }
 check(z.axisCross,'AXIS_RANGE_EXCEEDED',[...geoKeys,...(z.axisNear<tol?[]:['minAxis'])]);

 check(z.wall< -tol||z.reserve< -tol,'HOUSING_EXCEEDED',[...geoKeys,'bore',...(ok(v.hx)?['hx','hy']:[]),...(z.wall< -tol?[]:['cl'])]);
 for(const [k,x] of [['w',z.width],['y',z.height]])check(x>v[k]+tol,'HOUSING_EXCEEDED',[...geoKeys,k]);
 q.pockets.forEach(({gap:g,extra},i)=>check(g< -tol||extra< -tol,'HOUSING_EXCEEDED',[names[i],'pk'+names[i],...(i<3||i===5?['m','b']:['u','j']),...(g< -tol?[]:['cl'])]));
 return {status:hard.size?'REJECTED':codes.size?'PENDING':'PASS',reasonCodes:[...codes],confirmedViolations:[...hard]};
}
function evaluate(p){
 const z=solve(p.values);
 return {flow:flowFor(p.values),...judge(p,p.values,z),limits:metadata(p),outputs:z,warnings:risks(p.values,z)}
}

function table(head,rs){return '<div class="cxScroll"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rs.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
let plane=0;
function plot(v,z){
 const names=gearNames(v);
 const has=ok(z.width+z.height);
 if(!has)return '<div class="cxBlank"><b>축 배치도</b><br>잇수와 모듈을 입력하거나 아래에서 후보를 탐색하세요.<br>미정인 M·T·D는 거리 상한으로 산출할 수 있습니다.</div>';
 const cx=z.center[0]??0,cy=z.center[1]??0,r=v.bore/2;
 const drawCase=ok(r)&&z.center.length===2;
 const x0=Math.min(-z.left,drawCase?cx-r:Infinity),y1=Math.max(z.top,drawCase?cy+r:-Infinity);
 const x1=Math.max(z.width-z.left,drawCase?cx+r:-Infinity),y0=Math.min(z.top-z.height,drawCase?cy-r:Infinity);
 const scale=Math.min(524/(x1-x0),370/(y1-y0)),X=x=>300+(x-(x1+x0)/2)*scale,Y=y=>217-(y-(y1+y0)/2)*scale;
 const line=(x,y,u,w,color,dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+w+'" stroke="'+color+'" stroke-width="1.4" stroke-dasharray="'+dash+'"/>';
 const disk=(x,y,R,f,stroke,extra='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+R+'" fill="'+f+'" stroke="'+stroke+'" '+extra+'/>';
 let g='<svg class="cxDrawing" viewBox="0 0 600 438" aria-label="하우징 내경과 외접기어 배치" role="img"><defs><pattern id="cxDots" patternUnits="userSpaceOnUse" width="16" height="16"><circle cx="2" cy="2" r=".9" fill="#cbd9e4"/></pattern>';
 const colors=['#d44c25','#0b8087','#355f91','#cc840e','#605597','#83549a'];
 colors.forEach((col,i)=>g+='<linearGradient id="cxGear'+i+'" x2="0.35" y2="1"><stop stop-color="'+col+'"/><stop offset="1" stop-color="'+col+'" stop-opacity=".68"/></linearGradient>');
 g+='</defs><rect width="600" height="438" fill="url(#cxDots)"/>';
 if(drawCase){
  const x=X(cx),y=Y(cy);
  g+=disk(x,y,r*scale+5,'none','#a4b7c7','stroke-width="9"')+disk(x,y,r*scale,'#ffffff60','#344d61','stroke-width="2"');
  if(v.cl>=0&&v.cl<r)g+=disk(x,y,(r-v.cl)*scale,'none','#d16817','stroke-dasharray="6 4" stroke-width="1.8"');
  g+=line(x-11,y,x+11,y,'#476278')+line(x,y-11,x,y+11,'#476278');
 }
 const pts=z.xy.map(([x,y])=>[X(x),Y(y)]);
 const order=plane===1?[1,2,0]:plane===2?[4,3]:[4,1,2,0,3];
 if(v.I&&plane!==2)order.push(5);
 for(const i of order){
  const [x,y]=pts[i],n=v[names[i]],R=z.R[i]*scale,p=z.diam[i]*scale/2,
        root=Math.max(p*.42,p-1.25*(R-p)),red=z.walls[i]<(v.cl??0)-tol;
  let path='';
  for(let l=0;l<n;l++)for(const [f,d] of [[0,root],[.18,root],[.35,R],[.65,R],[.82,root]]){
   const t=2*Math.PI*(l+f)/n;
   path+=(path?'L':'M')+(d*Math.cos(t)).toFixed(2)+' '+(d*Math.sin(t)).toFixed(2);
  }
  g+='<g transform="translate('+x+' '+y+')" opacity="'+(!plane&&i===4?'.82':'1')+'"><title>'+names[i]+' · '+n+'T · Ø'+fmt(z.R[i]*2)+'</title><path d="'+path+'Z" fill="url(#cxGear'+i+')" stroke="'+(red?'#c63724':colors[i])+'" stroke-width="'+(red?2:1)+'"/>'+disk(0,0,p,'none','#fff','stroke-dasharray="3 4" opacity=".75"')+disk(0,0,root*.76,'#ffffff24','#ffffff70');
  if(root>34)for(let h=0;h<6;h++)g+=disk(root*.54*cos(h*60),root*.54*sin(h*60),root*.13,'#f4f8fb','#203f522e');
  g+='</g>';
 }
 const show=plane===1?[0,1,2]:plane===2?[3,4]:[0,1,2,4];
 if(v.I&&plane!==2)show.push(5);
 for(const [i,j] of meshes(v))if(order.includes(i)&&order.includes(j))g+=line(...pts[i],...pts[j],'#102d49','5 4');
 for(const i of show){
  const [x,y]=pts[i],label=i===2&&!plane?'T/O':names[i];
  g+=disk(x,y,label.length>1?19:13,'#152f45','white','stroke-width="1.5"')+'<text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" font-size="14" font-weight="700" fill="white">'+label+'</text>';
 }
 if(drawCase&&order.includes(z.critical)){
  const i=z.critical,[x,y]=pts[i],t=Math.atan2(y-Y(cy),x-X(cx));
  for(const d of [z.R[i]*scale,z.R[i]*scale+scale*z.wall])g+=disk(x+d*Math.cos(t),y+d*Math.sin(t),3.6,z.reserve < -tol?'#bc2814':'#f08a19','white');
 }
 const size=10**Math.floor(Math.log10(85/scale)),bar=size*scale;
 g+=line(18,410,18+bar,410,'#31495f')+'<text x="18" y="429" fill="#345368" font-size="13">'+fmt(size,4)+' mm</text></svg>';
 return '<div class="cxCanvas"><div class="cxBar"><b>축 배치도</b><div>'+['전체',v.I?'P·I·M·T':'P·M·T','O·D'].map((l,i)=>'<button data-plane="'+i+'" aria-pressed="'+(i===plane)+'">'+l+'</button>').join('')+'</div></div>'+g+'<div class="cxLegend">실선 · 하우징 내벽　 <span>점선 · 간극 경계</span>　 흰 점선 · 피치원</div></div>';
}
function section(v,q){
 const names=gearNames(v);
 const chart=ok(q.width)&&q.spans.every(a=>ok(a[0]))?'<svg viewBox="0 0 480 230" role="img" aria-label="기어별 축방향 위치와 실제 치폭" style="width:100%;background:#102335;border-radius:12px;font:13px sans-serif"><g fill="#c1d9e6"><text x="18" y="23">Z　/　mm</text><text x="460" text-anchor="end" y="23">기어 점유 폭　'+fmt(q.width)+' mm</text>'+
 q.spans.map(([a,b],i)=>{
 const y=39+31*i,x=50+315*(a-q.low)/q.width,w=315*(b-a)/q.width;
 return '<text x="18" y="'+(y+15)+'">'+names[i]+'</text><rect x="50" y="'+y+'" width="315" height="20" fill="#21394d" rx="4"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="20" rx="4" fill="'+(i<3?'#48cdbe':'#8bbaff')+'"/><text x="468" y="'+(y+15)+'" text-anchor="end">'+fmt(a)+' ~ '+fmt(b)+'</text>'
 }).join('')+'</g></svg>':'<p>06에서 각 기어의 중심 Z와 실제 치폭을 입력하면 축방향 배치도가 표시됩니다.</p>';
 return '<details class="cxSection" '+(q.fail.length?'open':'')+'><summary>포켓 · 축방향 배치　'+(q.fail.length?'조건 초과 '+q.fail.length:q.complete?'치수 계산 완료':'일부 미정')+'</summary>'+chart+
 metric([['알려진 구간 필요 폭',q.required,'mm'],['축방향 여유',v.zMax-q.required,'mm']])+
 table(['기어','포켓 Ø','편측 간극','요구 대비'],q.pockets.map((p,i)=>[names[i],fmt(p.d),fmt(p.gap,3),fmt(p.extra,3)]))+
 table(['치합','겹침 mm','목표 유효폭','여유'],q.contact.map(r=>[r.pair,fmt(Math.max(0,r.overlap)),fmt(r.target),fmt(r.overlap-r.target)]))+
 table(['비치합 투영 중첩','축방향 간격','요구 대비'],q.clear.map(r=>[r.pair,fmt(r.gap),fmt(r.gap-v.zGap)]))+
 '<small>각 축과 동심인 포켓 기준입니다. 내부 시작 Z가 비어 있으면 전체 이동을 허용합니다. 입력 시 시작 Z부터 내부 폭만큼 고정됩니다. 필요 폭은 알려진 점유 폭과 양끝 간극의 합입니다. 음의 간격은 중첩입니다. 목표 유효폭은 STEP 6에서 설정합니다.</small></details>'
}
function layout(v,z){
 const names=gearNames(v);
 const head=v.I?idlerView(v,z):'';
 const rows=table(['구간','최소','계산 mm','최대','판정'],pairs.map((q,i)=>{
  let k=bounds[i],lo=v[k+'lo'],hi=v[k+'hi'];
  return [k+' · '+q,fmt(lo),fmt(z[k],3),fmt(hi),lo>hi?'범위 오류':!ok(z[k])?'미정':!fits(v,k,z[k])?'초과':ok(lo)&&ok(hi)?'범위 내':'일부 미정'];
 }));
 return head+plot(v,z)+section(v,z.axial)+metric([['필요 내경',z.required,'mm'],['최소 실제 간극',z.wall,'mm'],['요구 대비 여유',z.reserve,'mm'],['P–T 이끝 간격',z.gap,'mm'],['디프와 입력측 최소 축거리',z.axisNear,'mm'],['하우징 내경',v.bore,'mm']])+rows+
 '<div class="cxTools"><button class="cxNext" data-action="search">잇수 + 배치 탐색</button><button data-action="layout">배치만 탐색</button><button data-action="teeth">잇수만 탐색</button></div><div id="cxOptions" aria-live="polite"></div>'+
 '<p>하우징 중심 (X, Y)　'+(z.center.length?z.center.map(x=>fmt(x,3)).join(' / '):'—')+' mm · '+(ok(v.hx)?'직접 지정':'자동 중심')+'</p>'+
 table(['축','X','Y','이끝 Ø','벽 간극 mm'],[...names].map((l,i)=>[l,...z.xy[i].map(x=>fmt(x)),fmt(2*z.R[i]),(z.walls[i]<(v.cl??0)-tol?'⚠ ':'')+fmt(z.walls[i],3)]))+
 metric([['투영 폭',z.width,'mm'],['높이',z.height,'mm'],['P3 총감속비',z.G,'배',4],['4속 출력 → 디프',z.H,'배',4]])+
 '<small>전체 투영은 두 치합면을 겹쳐 봅니다. 주황 점은 전체에서 가장 좁은 간극의 양 끝입니다. 톱니는 설명용 근사입니다.</small>'
}

const guide=[
 '휠 rpm = km/h × 10⁶ ÷ (120πr). 감속비 상한은 P3 허용 rpm ÷ 휠 rpm입니다. 직결·직진이며 슬립 및 과속 여유는 제외합니다.',
 'PCD = mn·Z/cosβ, 작동거리 근사 = PCD 합/2. 이끝 반경 = PCD/2 + mn. 실제 벽 간극 = 하우징 내경/2 − 중심 편심 − 이끝 반경. 최소 간극에서 요구 간극을 뺀 여유가 0 이상이어야 합니다. 공통 원형 단면에서 자유 중심은 최소 포위원을 사용합니다. P와 T는 같은 평면, O와 D는 다른 평면입니다. 축·모터·리브·치형 간섭 및 공차는 별도 검토하세요. 탐색은 P·O·모듈·M→T 고정, M/T/D ±5(미정 시 거리 범위), 6~1000T. P와 D 배치각은 현재값 기준 30° 간격 12방향입니다. 확정값은 고정합니다. 잇수 조합별 가장 작은 내경을 선택하며 배치만 탐색은 각도별로 표시합니다. 최적해 보증은 없습니다.',
 '주속 = πdn / 60000, 치합 주파수 = Zn / 60. nDm = n(내경+외경)/2. 허용속도는 실제 윤활·부하·온도 조건의 제조사 값을 사용하세요. 수명, 스키딩, 위험회전수는 미검증입니다.',
 'M 양의 토크는 반시계 방향. 접선력 P3 경로 = 2000Tp/dP, T측 = −(P3 경로 + 2000Tm/dM). 반경력은 중심 방향, 축력은 −Ft·tanβ. 손실과 관성은 제외합니다. 두 접점이 반대 토크를 전달하면 교번 굽힘을 검토하세요. 같은 치합 주파수의 위상과 전달오차는 별도 검토합니다.',
 '단일 횡하중·중실 원형 보, I=πd⁴/64. 지지 변위는 A/B 반력÷강성의 선형 보간입니다. 베어링과 케이스의 직렬 등가강성을 사용하세요. 축력 편심 모멘트, 상대축 변형과 실제 치폭 편하중은 제외합니다. FEM·LTCA로 확인하세요.',
 '정면 접촉 경로에서 최대 이론 미끄럼속도 = 두 각속도 크기 합 × 피치점에서 먼 접촉 끝까지 거리. 이끝 높이 mn 가정. |Ft|/(치폭·mn)은 비교 지표입니다. 윤활유·온도·조도·하중분포가 없으므로 ISO/TS 6336-20/21 스커핑 판정은 보류합니다.',
 'JSON은 세 설계안과 입력 상태를 저장하고 복원 시 재계산합니다. 핸드오프 HTML에는 실행 코드와 기존 시뮬레이터도 포함됩니다. 저장하지 않고 닫으면 변경사항이 사라집니다.'
];
function metric(rows){return '<div class="cxMetrics">'+rows.map(([s,x,u='',n=2])=>'<div>'+s+'<strong>'+fmt(x,n)+' <small>'+u+'</small></strong></div>').join('')+'</div>'}
function arrows(z){
 if(!ok(z.Fr))return '';
 const scale=90/Math.max(1,z.Fr,Math.hypot(...z.U.slice(0,2)),Math.hypot(...z.V.slice(0,2)));
 return '<svg viewBox="0 0 380 240" aria-label="M 중심으로 옮긴 횡력 벡터"><circle cx="190" cy="105" r="82" fill="white" stroke="#ccdce1"/><path d="M90 105H290 M190 6V204" stroke="#ced8e2"/>'+[z.U,z.V,z.F].map(([x,y],i)=>{
 const col=['#00847e','#ac581a','#19417a'][i],len=Math.hypot(x,y)*scale;
 return (len>0?'<g transform="translate(190 105) rotate('+Math.atan2(-y,x)/rad+')"><path d="M0 0H'+len+'" stroke="'+col+'" stroke-width="3"/><path d="M'+len+' 0l-9 -5v10Z" fill="'+col+'"/></g>':'')+'<text x="'+(65+125*i)+'" y="230" font-size="12" text-anchor="middle" fill="'+col+'">'+[z.idler?'I측':'P측','T측','합력'][i]+' '+fmt(Math.hypot(x,y),0)+' N</text>'
 }).join('')+'</svg>'
}
function idlerView(v,z){
 const nodes=[[53,27,'P','#b54c26','P3'],[116,36,'I','#754396','아이들'],[208,56,'M','#00695f','4단 출력'],[326,62,'T','#285685','T / O']];
 const svg=nodes.map(([x,r,k,col,label],i)=>{
  const y=89;
  return '<g fill="'+col+'" text-anchor="middle"><text x="'+x+'" y="17" font-size="14">'+label+'</text>'+
   '<circle cx="'+x+'" cy="'+y+'" r="'+(r-1)+'" stroke="'+col+'" stroke-width="2" fill="'+col+'" fill-opacity=".10"/>'+
   '<text x="'+x+'" y="96" font-size="19" font-weight="700">'+k+(i%2?' ↺':' ↻')+'</text>'+
   '<text x="'+x+'" y="171" font-size="14">'+(v[k]?v[k]+' T':'미정')+'</text></g>';
 }).join('');
 return '<div style="background:#f6fafc;color:#163049;padding:10px;border-radius:12px;margin:10px 0"><b>전륜 P3 감속 경로 · HEV 기준</b>'+
  '<svg viewBox="0 0 400 230" role="img" aria-label="P3에서 아이들을 거쳐 같은 방향의 M으로 전달하고 4단 출력과 합류합니다.">'+svg+
  '<path d="M26 182v7h238v-7" fill="none" stroke="#00695f" stroke-width="2"/><text x="145" y="211" text-anchor="middle" fill="#00695f" font-size="15" font-weight="bold">합성 목표 3.14배</text><text x="328" y="211" text-anchor="middle" fill="#285685" font-size="14">O → 디프</text></svg>'+
  '<small style="color:#36526a">회전 방향 개념도 · P와 M은 같은 방향입니다. M 이후는 엔진·P2와 공유합니다.</small></div>'+
  (ok(z.gp)?'<p>실제 잇수비　P→I '+fmt(z.idler.pi,4)+' × I→M '+fmt(z.idler.im,4)+' = <b>'+fmt(z.gp,4)+'배</b></p>':'')+
  (ok(z.idler.piMm+z.idler.imMm)?'<p>축간거리　P–I '+fmt(z.idler.piMm)+' mm · I–M '+fmt(z.idler.imMm)+' mm</p>':'')+
  '<p>단일 아이들의 잇수는 합성비에서 약분됩니다. 축간거리와 아이들 회전수에는 영향을 줍니다.</p>';
}

function results(){
 window.gear69.update();
 recent=null;
 if($('Radius')){
  $('_r').setAttribute('aria-describedby','cxRadius');
  tireRadiusUI.show($('_r'),$('Radius'));
 }
 candidates=[];
 const v=active().values,z=solve(v),s=state.step,names=gearNames(v);
 $('Flow').textContent=flowFor(v);
 if($('IdlerOptions'))$('IdlerOptions').hidden=!v.I;
 const bad=notices(v,z);
 let out='';
 if(s===0)out=(v.I?idlerView(v,z):'')+metric([['휠 회전수',z.wheel,'rpm'],['P3 총감속비 상한',z.ceiling,'배',4],['목표비 적용 시',v.g*z.wheel,'rpm'],[v.I?'필요 P–I–M 합성비':'필요 P–M 감속비',v.g/v.h,'배',4]])+'<p>먼저 회전수 한계를 확인하세요. 등판·가속 요구와 모터 토크 맵이 있어야 감속비 하한을 정할 수 있습니다.</p>';
 if(s===1)out=layout(v,z);
 if(s===2)out=metric([['최고속 필요 P3',z.need,'rpm'],['검토점 nDm',z.ndm,'mm·rpm',0]])+table(['기어','PCD mm','rpm 크기','m/s','치합 Hz'],[...names].map((l,i)=>[l,fmt(z.diam[i]),fmt(z.rpm[i]),fmt(z.speed[i]),fmt(v[l]*z.rpm[i]/60)]))+'<p>모터축 직결 기준입니다. P3 회전수는 검토 운전점에 입력하세요.</p>';
 if(s===3)out=arrows(z)+metric([['M 합성 횡하중',z.Fr,'N'],['M 합성 축력',z.F[2],'N']])+table(['M 기준','Fx N','Fy N','Fa N'],[z.U,z.V,z.F].map((arr,i)=>[[v.I?'I측':'P측','T측','합계'][i],...arr.map(h=>fmt(h))]))+'<p>'+(z.Fp*z.Ft>0?'양 치면 교번 굽힘 검토 필요':'토크 방향과 부하 이력을 함께 검토하세요.')+'</p>';
 if(s===4)out=metric([['M 횡하중',z.Fr,'N'],['A 분담 하중',z.ra,'N'],['B 분담 하중',z.rb,'N'],['축 자체 처짐',z.flex,'μm'],['지지부 기여',z.support,'μm'],['M 작용점 총변위',z.flex+z.support,'μm'],['지지점 연결선 기울기',z.rb/v.kb/v.L-z.ra/v.ka/v.L,'mrad',4]])+'<p>음의 분담값은 기준 반대 방향입니다. 상대 치면 틀어짐은 추가 축계 정보가 필요합니다.</p>';
 if(s===5)out=table(['치합','정면 물림률','최대 슬립 m/s','|Ft|/b N/mm','|Ft|/(b·mn) N/mm²'],z.slip.map(([vm,eps,err],i)=>{
 const k=v.I?Math.max(0,i-1):i,load=Math.abs([z.Fp,z.Ft,z.Fo][k])/[v.bp,v.bt,v.bo][k];
 return [meshes(v)[i].map(j=>names[j]).join('–'),err>0?'보류':fmt(eps,3),err>0?'보류':fmt(vm),fmt(load),fmt(load/(k===2?v.u:v.m))]}))+'<p>모듈 변경 시 PCD, 잇수와 치폭을 함께 비교하세요. 스커핑 허용 여부는 미판정입니다.</p>';
 if(s===6){
 const plans=state.plans.map(p=>solve(p.values));
 out=table(['지표','A','B','C'],[['필요 내경 mm','required'],['최소 벽 간극 mm','wall'],['간극 여유 mm','reserve'],['축방향 필요 폭 mm',z=>z.axial.required],['A mm','A'],['B mm','B'],['C mm','C'],['총감속비','G'],['최고속 P3 rpm','need'],['기어 폭 mm','width'],['높이 mm','height'],['P 주속 m/s',z=>z.speed[0]],['M 횡하중 N','Fr'],['M 총변위 μm',z=>z.flex+z.support],['P–M 슬립 m/s',z=>z.slip[0][2]>0?NaN:z.slip[0][0]]].map(([l,key])=>[l,...plans.map(p=>fmt(typeof key==='string'?p[key]:key(p),3))]).concat([['배치·속도 판정',...state.plans.map((p,i)=>badge(judge(p,p.values,plans[i])))],['주의 사항',...state.plans.map((p,i)=>risks(p.values,plans[i]).join(' · ')||'—')]]));
 out+='<details><summary>세 설계안 입력 비교</summary>'+table(['입력','A','B','C'],Object.entries(defs).map(([k,f])=>[f[1]+' '+f[2],...state.plans.map(p=>p.status[k]?p.values[k]+' '+labels[p.status[k]]:'—')]))+'</details>';
 }
 const deps=[['v','r','max'],[...names,'m','u','b','j','a','c','e','bore','cl','Alo','Ahi','Blo','Bhi','Clo','Chi'],[...names,'n','m','b','u','j','di','do','lim'],['tp','tm','P','M','b','m','al','a','c'],['tp','tm','P','M','b','m','al','a','c','L','x','d','E','ka','kb'],[...names,'m','u','b','j','al','ao','n','tp','tm','bp','bt','bo'],[]][s];
 if(s===0&&ok(z.ceiling)&&ok(v.g)&&v.g*z.wheel<=v.max+tol){
  const speed=v.g*z.wheel;
  bad.push(['pass','목표비 기준 P3 회전수',fmt(speed)+' rpm / 상한 '+fmt(v.max)+' rpm · 여유 '+fmt(Math.max(0,v.max-speed))+' rpm','현재 입력 기준입니다. 실제 잇수와 구동력은 별도로 확인하세요.',[speed,v.max]]);
 }
 const missing=deps.filter(k=>!ok(v[k])).map(k=>defs[k][1]);
 $('Result').innerHTML=([1,2,6].includes(s)?badge(judge(active(),v,z)):'')+designReview(bad)+out+(missing.length?'<p class="cxNeed">추가 입력 · '+missing.join(', ')+'</p>':'')+'<details><summary>계산 근거와 한계</summary>'+guide[s]+'</details>';
 $('Count').textContent=Object.keys(v).length+' / '+Object.keys(defs).length+' 입력 · 확정 '+Object.values(active().status).filter(x=>x===3).length;
}
// Fixed P/O and M→T datum. Explore mounting angles and gear counts jointly.
function propose(p,mode){
 const iterator=enumerate(p,mode);
 let val;do{val=iterator.next()}while(!val.done);
 return val.value
}
function* enumerate(p,mode){
 const v=p.values, locked=k=>p.status[k]===3, errs=issues(v),fail=message=>({message,list:[]});
 if(errs.length)return fail(errs.join(' · '));
 const missing=['P','O','m','u','b','j','a','c','e','bore','cl'].filter(k=>!ok(v[k])).map(k=>defs[k][1]);
 if(missing.length)return fail('탐색에 필요 · '+missing.join(', '));
 const qa=v.m/(2*cos(v.b)),qb=v.u/(2*cos(v.j));
 function teeth(key,k,z,q){
  if(mode==='layout'||locked(key))return ok(v[key])?[v[key]]:[];
  let lo=Math.max(6,Math.ceil(((v[k+'lo']??0)-tol)/q-z)),hi=Math.min(1000,Math.floor(((v[k+'hi']??Infinity)+tol)/q-z));
  if(ok(v[key])){lo=Math.max(lo,v[key]-5);hi=Math.min(hi,v[key]+5)}
  return Array.from({length:Math.max(0,hi-lo+1)},(_,i)=>lo+i);
 }
 if(mode==='layout'&&['M','T','D'].some(k=>!ok(v[k])))return fail('배치만 탐색하려면 M·T·D 잇수도 입력하세요.');
 if(mode==='joint'&&['M','T','D'].some((k,i)=>!ok(v[k])&&!ok(v[bounds[i]+'hi'])))return fail('미정 잇수에 대응하는 축간거리 최대값이 필요합니다. M은 A, T는 B, D는 C입니다.');
 function angles(k){
  if(locked(k)||mode==='teeth')return [v[k]];
  return Array.from({length:12},(_,i)=>i===0?v[k]:((v[k]+i*30+900)%360)-180);
 }
 const aa=angles('a'),ee=angles('e'),sets=[];
 for(const M of teeth('M','A',v.P+2*(v.I||0),qa))for(const T of teeth('T','B',M,qa))for(const D of teeth('D','C',v.O,qb)){
  const A=qa*(M+v.P+2*(v.I||0)),B=qa*(M+T),C=qb*(D+v.O);
  if(mode!=='layout'&&[['A',A,'M'],['B',B,'T'],['C',C,'D']].some(([key,x,k])=>!locked(k)&&!fits(v,key,x)))continue;
  const G=T*D/(v.P*v.O),H=T*D/(M*v.O);

  const err=(v.g?Math.abs(G/v.g-1):0)+(v.h?Math.abs(H/v.h-1):0);
  sets.push({M,T,D,err});
  if(sets.length>3000)return fail('잇수 조합이 3,000개를 넘습니다. 축간거리 범위를 좁히거나 M·T·D 잇수의 시작값을 입력하세요.');
 }
 if(!sets.length)return fail('잇수·축간거리 또는 최고속 조건에서 후보가 없습니다. 각 최소·최대와 확정 잇수를 확인하세요.');
 sets.sort((a,b)=>a.err-b.err);
 const pass=[],pending=[],counts={},totals={PASS:0,PENDING:0,REJECTED:0};
 const rank=(a,b)=>a.reasonCodes.length-b.reasonCodes.length||a.err-b.err||a.z.outer-b.z.outer;
 let tested=0;
 // Exact inputs stay locked. Generated coordinates and teeth remain provisional.
 for(const {M,T,D,err} of sets){
  let best;
  for(const a of aa)for(const e of ee){
   const t={M,T,D,a,e},trial={...v,...t},z=solve(trial);
   const result=judge(p,trial,z),item={t,z,err,...result};
   totals[item.status]++;tested++;
   if(item.status==='REJECTED'){
    for(const c of item.reasonCodes)counts[c]=(counts[c]||0)+1;
    continue
   }
   if(item.status==='PASS')pass.push(item);
   else if(mode==='layout')pending.push(item);
   else if(!best||rank(item,best)<0)best=item;
  }
  if(best)pending.push(best);
  if(tested%24===0)yield tested
 }
 pass.sort(rank);pending.sort(rank);
 const list=pass.slice(0,5),held=pending.slice(0,5);
 return {list,held,counts,totals,tested,message:'검사 '+tested+' / '+sets.length*aa.length*ee.length+(tested<sets.length*aa.length*ee.length?' · 일부 탐색 (목표비 근접 순)':'')+' · 통과 '+totals.PASS+' · 보류 '+totals.PENDING+' · 제외 '+totals.REJECTED}
}
let recent=null;
let runID=0;
async function search(mode){
 const id=++runID,box=$('Options'),iter=enumerate(active(),mode);
 recent=null;candidates=[];
 let next=iter.next(),start=performance.now();
 while(!next.done){
  if(performance.now()-start>45){
   box.textContent='검사 중 · '+next.value+'건';
   await new Promise(done=>setTimeout(done,0));
   if(!box.isConnected||id!==runID)return;
   start=performance.now()
  }
  next=iter.next()
 }
 const answer=next.value;
 const held=answer.held||[];
 candidates=answer.list.concat(held);
 recent={mode,plan:state.active,message:answer.message,totals:answer.totals,counts:answer.counts,candidates:candidates.map(({t,status,reasonCodes})=>({t,status,reasonCodes}))};
 const rows=(items,start)=>table(['판정','M/T/D','P·D 각도','P3 / 메인','필요 Ø','간극 여유','선택'],items.map(({t,z,status,reasonCodes},i)=>[badge({status,reasonCodes}),[t.M,t.T,t.D].join('/'),t.a+'° / '+t.e+'°',fmt(z.G,3)+' / '+fmt(z.H,3),fmt(z.required),fmt(z.reserve),'<button data-pick="'+(start+i)+'">적용</button>']));
 box.innerHTML='<p role="status">'+answer.message+'</p>'+(answer.list.length?'<b>추천 · 통과안</b>'+rows(answer.list,0):'')+
 (held.length?'<details open class="cxSection"><summary>보류 예시 · 추천 제외 (최대 5건)</summary><div style="opacity:.82">'+rows(held,answer.list.length)+'</div></details>':'')+
 (answer.totals?.REJECTED?'<details><summary>제외 사유 · 중복 집계</summary>'+table(['사유','건수'],Object.entries(answer.counts).map(([k,n])=>[reasonText[k],n]))+'</details>':'')
}
const reasonText={BEARING_RPM_EXCEEDED:'베어링 허용속도 초과',AXIAL_SPAN_EXCEEDED:'축방향 공간 초과',AXIAL_GAP_UNKNOWN:'축방향 간극 미확정',DIMENSION_UNKNOWN:'필수 입력 미정',LIMIT_UNCONFIRMED:'가정·예시·목표 포함',MESH_OVERLAP_INSUFFICIENT:'치합 유효폭 미달',AXIAL_OVERLAP:'비치합 축방향 간섭',AXIS_RANGE_EXCEEDED:'축간거리 이탈',HOUSING_EXCEEDED:'하우징 또는 포켓 초과',TIP_INTERFERENCE:'P–T 이끝 간섭',MOTOR_RPM_EXCEEDED:'모터 회전수 초과'};
function badge(r){
 const text={REJECTED:'확정 제외',PENDING:'판정 보류',PASS:'통과'}[r.status];
 return '<div data-verdict="'+r.status+'" class="cxBadge '+(r.status==='REJECTED'?'cxBad':r.status==='PASS'?'cxGood':'')+'">'+text+'</div>'+(r.reasonCodes.length?'<small style="display:block;line-height:1.6">'+r.reasonCodes.map(k=>reasonText[k]).join(' · ')+'</small>':'')
}
function sources(p){
 return '<details class="cxSection"><summary>판정 한계값 출처</summary>'+gateKeys.map(k=>'<label style="display:block">'+defs[k][1]+' <input maxlength="100" data-source="'+k+'" placeholder="도면 번호 또는 근거" style="max-width:95%"></label>').join('')+'</details>'
}
function exportCSV(){
 const obj=pack(),rows=[['plan','status','reasonCodes','limit','value','limitStatus','source','candidate']];
 obj.results.forEach((r,i)=>{
  const write=(a,t)=>Object.entries(r.limits).forEach(([k,m])=>rows.push([abc[i],a.status,a.reasonCodes.join('|'),k,m.value,m.limitStatus,m.source,t]));
  write(r,'');
  if(obj.search?.plan===i)for(const a of obj.search.candidates)write(a,JSON.stringify(a.t))
 });
 const quote=v=>{let s=String(v??'');if(typeof v==='string'&&/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 const a=document.createElement('a');a.download='Codex_FWD_V7.1.csv';
 a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function flowFor(v){return v.I?'P3 피니언 P → 아이들 I → TR 드라이브 M → TR 드리븐 T ∥ O → 디프 D':'기존 직결안 · P3 피니언 P → M → T ∥ O → D';}
function inputGroups(s,p){
 const row=([k,l,u])=>'<div class="cxRow"><label for="cx_'+k+'">'+l+' <small>'+u+'</small></label><input id="cx_'+k+'" data-k="'+k+'" type="number" step="any" value="'+(p.values[k]??'')+'" placeholder="미정"><select data-st="'+k+'" aria-label="'+l+' 상태">'+labels.map((x,i)=>'<option value="'+i+'" '+((p.status[k]||0)===i?'selected':'')+'>'+x+'</option>').join('')+'</select></div>';
 if(s===0)return '<div class="cxBar"><b>HEV 목표 적용</b><button data-action="fgr3759">3.759</button><button data-action="fgr3510">3.510</button></div><p class="cxFoot">P3 → I → M 합성 3.14 · 총감속비는 FGR을 곱합니다. 확정값은 유지합니다.</p>'+fields[s].map(f=>row(f)+(f[0]==='r'?'<span id="cxRadius" class="radiusHint" aria-live="polite"></span>':'')).join('');
 if(s!==1)return fields[s].map(f=>row(p.values.I&&f[0]==='bp'?['bp','P–I 및 I–M 공통 유효 치폭','mm']:f)).join('');
 const group=(title,start,end,open=true)=>'<details class="cxSection" '+(open?'open':'')+'><summary>'+title+'</summary>'+fields[1].slice(start,end).map(row).join('')+'</details>';
 return '<details class="cxSection" open><summary>P3 감속 경로</summary>'+row(defs.I)+'<small>단일 아이들 · P–I–M 일직선 가정. 비우면 기존 P–M 직결안으로 계산합니다.</small></details>'+group('01　하우징과 내벽 간극',0,4)+group('02　축간거리 허용 범위',4,10)+group('03　기어 잇수와 치형',10,19)+group('04　축 방향 · 우측 0°, 위쪽 +90°',19,23)+group('05　기어별 포켓 내경',23,28,false)+group('06　축방향 위치와 치폭',28,41,false)+'<div id="cxIdlerOptions">'+group('07　아이들 포켓과 치폭',42,45,false)+'</div>'+'<p class="cxFoot">P·O 잇수와 모듈을 넣고 탐색하세요. 확정한 잇수와 각도는 유지합니다. M→T 각도는 탐색의 기준입니다.</p>';
}
function draw(){
 const s=state.step,p=active();root.dataset.stage=s;plane=0;
 candidates=[];
 root.innerHTML='<div class="cxHead"><div><small>CODEX　 /　 FWD　 ·　 V7.1</small><h2>전륜 4속 설계 검토</h2></div><div>'+[...abc].map((a,i)=>'<button data-plan="'+i+'" aria-pressed="'+(i===state.active)+'">안 '+a+'</button>').join('')+'</div></div>'+
 '<button type="button" id="cxInternal" data-action="internal"></button>'+
 '<div class="cxNav">'+steps.map((a,i)=>'<button data-step="'+i+'" aria-pressed="'+(i===s)+'">'+(i+1)+' '+a+'</button>').join('')+'</div>'+
 '<p class="cxHint">'+hints[s]+'</p><div class="cxGrid"><div><div class="cxBar"><b>'+abc[state.active]+'안 · '+steps[s]+'</b><small id="cxCount"></small></div>'+
 inputGroups(s,p)+([1,6].includes(s)?sources(p):'')+
 '<details '+(s===6?'open':'')+'><summary>설계 메모 · 복사 · 예시</summary><textarea id="cxNote" aria-label="설계 메모" maxlength="2000" placeholder="설계 근거, 미결 사항, 다음 검토자에게 남길 내용"></textarea><button data-action="demo">예시로 채우기</button>'+[...abc].map((a,i)=>i===state.active?'':'<button data-copy="'+i+'">'+a+'안으로 복사</button>').join('')+'<button data-action="clear">현재 안 초기화</button></details></div><div class="cxOut"><small id="cxFlow">'+flowFor(p.values)+'</small><div id="cxResult"></div></div></div>'+
 '<div class="cxBar"><div><button data-action="csv">판정 CSV</button><button data-action="save">스냅샷 JSON</button><button data-action="load">불러오기</button><input type="file" id="cxFile" aria-label="전륜 설계안 JSON 파일" accept=".json" hidden><button data-action="handoff">핸드오프 HTML</button></div><div>'+(s?'<button data-step="'+(s-1)+'">이전</button>':'')+(s<6?'<button data-step="'+(s+1)+'" class="cxNext">다음 →</button>':'')+'</div></div><small id="cxMsg" role="status"></small><p class="cxFoot">4속 기존 예시와 독립된 검토안 · — 미산출 · 간이 검토 · 종료 전 저장하세요. JSON은 A/B/C 전체, HTML은 프로그램까지 포함합니다.</p>';
 root.querySelectorAll('[data-source]').forEach(t=>t.value=p.sources[t.dataset.source]||'');$('Note').value=p.note;$('Msg').textContent=msg;results()
}
function pack(){
 return {kind:'Codex-FWD',schema:1,version:'7.1',saved:new Date().toISOString(),...snapshot(),results:state.plans.map(evaluate),search:recent,fields:defs,statusLabels:labels,steps,flow:flowFor(active().values),limitations:guide,next:'Muse 인수인계 · cxLab 및 codex_fwd 참조. 기어별 포켓과 Z 구간, 공통 원형 하우징, 이끝원 반경, 3쌍 거리 제한을 유지. 기존 예시와 분리. 확정값 보존. 모터 맵, 지지부 유격, LTCA와 윤활 자료 확인 후 상세 검증.'};
}
function restore(o){
 if(o?.kind!=='Codex-FWD'||o.schema!==1||!Array.isArray(o.plans)||o.plans.length!==3||![0,1,2].includes(o.active)||!Number.isInteger(o.step)||!steps[o.step])throw Error();
 const plans=o.plans.map(p=>{
 if(typeof p.note!=='string'||p.note.length>2000||Object.keys(p.status).length!==Object.keys(p.values).length)throw Error();
 const next=plan({});next.internal=p.internal===undefined?window.gear69.read():window.gear69.validate(p.internal);next.note=p.note;for(const k of gateKeys)if(typeof p.sources?.[k]==='string')next.sources[k]=p.sources[k].slice(0,100);
 for(const [k,x] of Object.entries(p.values)){
 if(!Object.prototype.hasOwnProperty.call(defs,k)||!valid(k,x)||![1,2,3,4].includes(p.status[k]))throw Error();
 next.values[k]=x;next.status[k]=p.status[k]
 }return next});
 return {plans,active:o.active,step:o.step};
}
function say(t){msg=t;$('Msg').textContent=t}
function save(){
 const obj=pack(),a=document.createElement('a');
 a.download='Codex_FWD_V7.1_'+abc[state.active]+'_'+obj.saved.replace(/[^0-9]/g,'')+'.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);say('A/B/C 스냅샷 다운로드 요청 · '+a.download)
}
function permit(){return !root.querySelector('[aria-invalid="true"]')||(say('범위를 벗어난 입력을 수정하세요.'),false)}
root.addEventListener('input',({target:t})=>{
 if(t===$('Note')){active().note=t.value;say('메모 변경 · 저장 전');return}
 if(t.dataset.source){active().sources[t.dataset.source]=t.value;return}const k=t.dataset.k;if(!k)return;
 if(k==='r'&&!tireRadiusUI.show(t,$('Radius'))){
  $('Result').innerHTML=designReview([['error','동반경 단위 확인','회전수 계산을 보류합니다.','0.370 m라면 370 mm로 변환하세요.']]);
  recent=null;return;
 }
 const p=active(),sel=root.querySelector('[data-st="'+k+'"]');
 if(t.validity.badInput||(t.value!==''&&!valid(k,+t.value))){
 t.setAttribute('aria-invalid','true');$('Result').textContent='입력 범위를 확인하세요. 잇수 6~1000 정수, 압력각 0~45° 미만(0 제외), 헬릭스각 ±60° 미만, 배치각 ±360°. 길이와 강성은 양수입니다.';return
 }
 t.removeAttribute('aria-invalid');
 if(t.value===''){delete p.values[k];delete p.status[k];delete p.sources[k]}else{
 if(p.values[k]!==+t.value){if([3,4].includes(p.status[k]))p.status[k]=1;delete p.sources[k];const f=root.querySelector('[data-source="'+k+'"]');if(f)f.value="";}
 p.values[k]=+t.value;p.status[k]??=1}
 sel.value=p.status[k]||0;say('변경됨 · 저장 전');if(permit())results()
});
root.addEventListener('change',async({target:t})=>{
 const k=t.dataset.st;
 if(k){
 if(k==='r'&&+t.value&&$('_r').hasAttribute('aria-invalid')){t.value=active().status.r||0;return}
 const p=active();
 if(!+t.value){delete p.sources[k];delete p.status[k];delete p.values[k];$('_'+k).value='';$('_'+k).removeAttribute('aria-invalid')}
 else if(ok(p.values[k]))p.status[k]=+t.value;else{t.value=0;say('값을 먼저 입력하세요.');return}
 say('변경됨 · 저장 전');if(permit())results()
 }
 if(t===$('File')&&t.files.length){
 try{const next=restore(JSON.parse(await t.files[0].text()));if(confirm('현재 A/B/C를 파일의 세 설계안으로 교체할까요?')){window.cxFwd.load(next)}}
 catch{say('호환되지 않는 파일입니다. 기존 설계안을 유지합니다.')}t.value=''
 }
});
root.addEventListener('click',ev=>{
 const btn=ev.target.closest('button');if(!btn)return;
 const {action,step,plan:id,copy,pick}=btn.dataset;
 if(action!=='clear'&&!permit())return;
 if(btn.dataset.plane!=null){plane=+btn.dataset.plane;root.querySelector('.cxCanvas').outerHTML=plot(active().values,solve(active().values));return}
 if(['layout','teeth','search'].includes(action))return search(action==='search'?'joint':action);
 if(action==='fgr3759'||action==='fgr3510'){
  const p=active(),h=action==='fgr3759'?3.759:3.51,values={v:210,r:370,max:19000,h,g:h*3.14};
  if(Object.entries(values).some(([k,v])=>p.status[k]===3&&Math.abs(p.values[k]-v)>1e-8))return say('확정값과 제안 사양이 달라 변경하지 않았습니다.');
  for(const [k,v] of Object.entries(values))if(p.status[k]!==3){
   p.values[k]=v;p.status[k]=2;delete p.sources[k];
  }
  if(!p.values.I){p.values.I=36;p.status.I=1}
  msg='HEV 요구조건을 목표로 반영했습니다.';draw();return;
 }
 if(action==='csv')return exportCSV();
 if(action==='save')return save();
 if(action==='load')return $('File').click();
 if(action==='handoff'){document.getElementById('handoffDownloadBtn').click();say(document.getElementById('handoffStatus').textContent);return}
 msg='';
 if(step!=null)state.step=+step;
 else if(id!=null)return selectPlan(+id);
 else if(action==='internal'){document.querySelector('[data-home=motion]').click();document.getElementById('basis69').click();return}
 else if(copy!=null){if(!confirm(abc[copy]+'안을 현재 안으로 덮어쓸까요?'))return;capture();state.plans[copy]=JSON.parse(JSON.stringify(active()));msg=abc[copy]+'안에 복사했습니다.'}
 else if(action==='demo'||action==='clear'){if(!confirm('현재 안의 입력과 메모를 교체할까요?'))return;const internal=window.gear69.read();state.plans[state.active]=plan(action==='demo'?example:preset);active().internal=internal;msg=action==='demo'?'내장 예시입니다. 확정 전에는 판정을 보류합니다.':'초기 가정으로 복원했습니다.'}
 else if(pick!=null){for(const [k,x] of Object.entries(candidates[pick].t))if(active().values[k]!==x){active().values[k]=x;active().status[k]=1}msg='후보 적용 · 변경한 잇수와 각도는 가정입니다.'}
 else return;
 draw();if(step!=null)root.scrollIntoView({block:'start'})
});
try{const o=JSON.parse(document.getElementById('handoff-data').textContent).codex_fwd;if(o?.plans)state=restore(o)}catch{msg='저장본 형식을 확인하세요. 기본 상태로 열었습니다.'}
window.cxFwd={driveExample:{...example},pack,permit,validate:restore,
 snapshot,select:selectPlan,
 load(next){state=next;window.gear69.apply(active().internal);recent=null;candidates=[];msg='JSON 복원 완료 · 결과 재계산';draw()},
 reset(){state=fresh();window.gear69.apply(active().internal);msg='';draw()}};
window.gear69.apply(active().internal);
draw()
})();
