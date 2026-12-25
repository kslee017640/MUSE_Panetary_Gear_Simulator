// Codex V6.8 | all speeds normalized to transmission input unless explicitly stated.
(()=>{
'use strict';
const root=document.getElementById('nvLab'), pi=Math.PI, abs=Math.abs, finite=Number.isFinite;
const fmt=(x,n=3)=>finite(x)?(abs(x)<.5*10**-n?0:x).toFixed(n):'—';
const seq=n=>Array.from({length:n},(_,i)=>i), gcd=(a,b)=>b?gcd(b,a%b):a;
const names=['A7TR1H · 7속','전륜 · 4속','독립 · 싱글','독립 · 더블'];
const tabs=['운동학','조립·헌팅','위상·분담','사이드밴드','스펙트럼','Campbell','RPM 비교','설계 비교','모달 해석'];
const ref=[21.477,12.572,0,-12.879,18.939,50,72.001];
const mid=[36.082,21.121,0,-21.636,0,21.121,36.082];
const state={phaseFit:1,calibrated:1,hideA:0,hideB:0,hideC:0,cap:4000,relative:1,quality:8,resOn:0,resHz:500,width:20,boost:2,weight1:1,weight2:1,weight3:1,force1:1,force2:1,force3:1,modal:{},wave:1,op:0,mirror:0,pressure:20,mode:0,damp:5,tab:0,d:0,torque:100,rpm:1000,max:4000,fn:0,band:20,q:0,target:1,tol:.1,r2:1500,r3:3000,output:0,
 single:[28,33,95,3],double:[29,23,25,89,3],edits:{}};
const defaults=JSON.stringify(state),base={}, colors=['var(--nv-one)','var(--nv-two)','var(--nv-three)','var(--nv-four)','var(--nv-five)','var(--nv-six)'];
// Compare on a circle, including across the 0/360 degree seam.
const angleTolerance=1e-6;
function angleIssue(a){
 if(a.some(x=>!finite(x)||x<0||x>=360))return '위치각은 0° 이상 360° 미만으로 입력하십시오.';
 for(let j=1;j<a.length;j++)for(let i=0;i<j;i++){
  const d=abs(a[i]-a[j]);
  if(Math.min(d,360-d)<=angleTolerance+360*Number.EPSILON)
   return 'P'+(i+1)+'과 P'+(j+1)+'의 위치각이 겹칩니다. 원주상 간격을 0.000001°보다 크게 설정하십시오.';
 }
 return '';
}
let restoreWarning=false;
const cleanList=v=>Array.isArray(v)&&v.length<=16&&v.every(x=>finite(x)&&abs(x)<1e6);
try{
 const v=JSON.parse(document.getElementById('handoff-data').textContent).nvh;
 if(v){
 if(v.phaseFit===undefined)state.phaseFit=0;
 if(v.calibrated===undefined)state.calibrated=0;
 for(const [key,obj] of Object.entries(v.modal||{}))if(/^[0-3]_[0-2]$/.test(key)&&obj&&typeof obj==='object')
 state.modal[key]=Object.fromEntries(Object.entries(obj).filter(([k,x])=>/^[a-z]{2,3}$/.test(k)&&finite(x)));
 for(const k in state)if(typeof state[k]==='number'&&finite(v[k])&&v[k]>=0&&v[k]<=1e6)state[k]=v[k];
 for(const k of ['single','double'])if(cleanList(v[k])&&v[k].length===state[k].length)state[k]=v[k];
 for(const [k,p] of Object.entries(v.edits||{}))if(/^\d+-\d+-\d+$/.test(k) ){
  const n=Number(k.split('-')[2]);
  if(cleanList(p?.a)&&p.a.length===n&&!angleIssue(p.a)&&cleanList(p.w)&&p.w.length===n&&p.w.every(x=>x>=0)&&p.w.some(x=>x>0))state.edits[k]={a:p.a,w:p.w};
  else restoreWarning=true;
 }
 }
}catch{}
if(!state.max)state.max=6000;
if(!(state.damp>0&&state.damp<=100))state.damp=5;
if(!names[state.mode])state.mode=0;if(!tabs[state.tab])state.tab=0;
const s=state;
const bounds={cap:[0,1e6],quality:[.5,10000],resHz:[.001,1e6],width:[.001,1e6],boost:[1,1000],max:[.001,1e6]};
for(const [k,[lo,hi]] of Object.entries(bounds))if(s[k]<lo||s[k]>hi)s[k]=JSON.parse(defaults)[k];
for(const k of ['phaseFit','calibrated','relative','resOn','hideA','hideB','hideC'])if(s[k]!==1)s[k]=0;

if(!Number.isInteger(s.wave)||s.wave<1||s.wave>11)s.wave=1;
if(!Number.isInteger(s.op)||s.op>5)s.op=0;
if(s.mirror!==1)s.mirror=0;
if(!(s.pressure>0&&s.pressure<90))s.pressure=20;
function set(name,z,p,r,n,u,c,v,extra={}){
 const m=(u-c)*z;
 return {name,z,p,r,n,u,c,v,m:abs(m)<1e-9?0:m,...extra};
}
function model(src){
 const {a,c,counts:h,fwd}=src;
 if(s.mode===0)return src.seven.map(({sol:{w,ratio}})=>({ratio,sets:[
 set('FRONT',a.Zs1,[a.Zp1],a.Zr1,h.a7F,w.S1,w.C1,w.R1),
 set('MID',a.Zs2,[a.Zin,a.Zout],a.Zr2,h.a7M,w.S2,w.C2,w.R2),
 set('REAR',a.Zs4,[a.Zshort,a.Zlong],a.Zr34,h.a7R,w.S4,w.C34,w.R34,{large:a.Zs3,ls:w.S3})
 ]}));
 if(s.mode===1){
 const v=fwd.plans[fwd.active].values;
 return src.four.map(({ratio,w,Zp1,Zp2})=>{
 const sets=[set('SET 1',c.Zs1,[Zp1],c.Zr1,h.cst1,w.S1,w.O,w.X,{geo:src.geom[0]}),
 set('SET 2',c.Zs2,[Zp2],c.Zr2,h.cst2,w.S2,w.X,w.O,{geo:src.geom[1]})];
 // The AT output drives M. T and O are one shaft. P is backdriven at -M/P.
 const {P,M,T,O,D}=v, ext=(name,z,r,u)=>sets.push({ext:true,name,z,r,u,v:-u*z/r,m:u*z,c:0});
 if(P&&M)ext('P–M',P,M,-w.O*M/P);
 if(M&&T)ext('M–T',M,T,w.O);
 if(M&&T&&O&&D)ext('O–D',O,D,-w.O*M/T);
 return {ratio,sets};
 });
 }
 const arr=s.mode===2?s.single:s.double,[z,...p]=arr,n=p.pop(),r=p.pop();
 if(!arr.every(x=>Number.isInteger(x)&&x>0&&x<=500)||n>12||r<=z||r<=p.at(-1))return [];
 return [standalone(z,p,r,n,s.op)];
}
function positions(g,i,edits=s.edits){
 const key=[s.mode,i,g.n].join('-'),p=edits[key]||{a:seq(g.n).map(j=>360*j/g.n),w:seq(g.n).map(()=>1)};
 const sum=p.w.reduce((a,b)=>a+b,0),K=g.r+(g.p.length===1?g.z:-g.z);
 const ok=p.a.length===g.n&&p.w.length===g.n&&!angleIssue(p.a)&&p.w.every(x=>x>=0)&&sum>0;
 const fits=k=>p.a.every(x=>abs(k*(x-p.a[0])/360-Math.round(k*(x-p.a[0])/360))<1e-6);
 const fit=ok&&fits(K)&&(!g.large||fits(g.large+g.r));
 function H(z,k){
 if(!fit)return NaN;
 const arg=p.a.map(x=>x*pi/180*z*k);
 return Math.hypot(...[Math.cos,Math.sin].map(f=>arg.reduce((t,x,j)=>t+f(x)*p.w[j],0)))/sum;
 }
 return {...p,key,sum,ok,fit,H,K};
}
function regularGroups(p){
 const a=p.a.slice().sort((x,y)=>x-y);
 return p.fit&&p.w.every(w=>abs(w/p.sum-1/a.length)<1e-8)&&a.every((x,i)=>abs(x-a[0]-360*i/a.length)<1e-6);
}
function sources(g){
 if(g.ext)return [[g.name[0],g.u],[g.name.at(-1),g.v]];
 return [['선',g.u-g.c],...g.p.map((p,i)=>[g.large?['숏','롱'][i]:g.p.length>1?['IP','OP'][i]:'피니언',(i?1:-1)*g.m/p]),['링',g.v-g.c],...(g.large?[['싱글선',g.ls-g.c]]:[])];
}
const tb=(h,rows)=>'<div class="nvScroll"><table><thead><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const button=(key,v,t,on=false)=>'<button type="button" data-key="'+key+'" data-v="'+v+'" aria-pressed="'+on+'">'+t+'</button>';
const input=(key,title,v=s[key])=>'<label>'+title+'<input type="number" step="any" data-in="'+key+'" value="'+(v??'')+'"></label>';
const bar=x=>'<div class="nvBar">'+x+'</div>',note=x=>'<p>'+x+'</p>';
const card=(t,x)=>'<section><h3>'+t+'</h3>'+x+'</section>';
const dot=(g,i)=>'<i style="background:'+colors[i]+'"></i>'+g.name;
const title=['Zs','Zp','Zr','N'], double=['선기어','안쪽 IP','바깥쪽 OP','링기어','피니언 쌍 수'];
let src,all,row,pg,frequency,ratio,choice,output,scope;
// Independent set only. Velocities are affine in the Willis lever coordinate.
const nodesNV=['선','링','캐리어'], combos=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
const operation=()=>combos[s.op].map(i=>nodesNV[i]);
function operationBar(){
 const [drive,hold,out]=operation();
 return bar('<label>입력 → 출력 · 고정<select data-op="1">'+combos.map(([a,b,c],i)=>'<option value="'+i+'" '+(i===s.op?'selected':'')+'>'+nodesNV[a]+' → '+nodesNV[c]+' · '+nodesNV[b]+' 고정</option>').join('')+'</select></label>'+
 (s.mode===3?button('mirror',0,'A · 시계',!s.mirror)+button('mirror',1,'B · 반시계',!!s.mirror):''));
}
function standalone(z,p,r,n,op){
 const [a,b,c]=combos[op],x=[1,(p.length===1?-1:1)*z/r,0];
 const w=x.map(i=>(i-x[b])/(x[a]-x[b])),ratio=1/w[c];
 // External torques into the assembly for unit input torque.
 const t=[];t[a]=1;t[c]=-ratio;t[b]=ratio-1;
 return {ratio,t,sets:[set(p.length===1?'싱글':'더블',z,p,r,n,w[0],w[2],w[1])]};
}
function roleTable(){
 if(s.mode<2)return '';
 const g=choice,w=[g.u,g.v,g.c];
 return card('운전 조합 · 외부에서 기어계에 가하는 토크',tb(['역할','요소','rpm','토크 N·m','동력 kW'],combos[s.op].map((j,i)=>[['입력','고정','출력'][i],nodesNV[j],fmt(w[j]*s.rpm,2),fmt(row.t[j]*s.torque,2),fmt(row.t[j]*s.torque*w[j]*s.rpm*pi/30000)]))+note('정상·무손실 가정입니다. 출력 요소가 부하에 전달하는 토크는 이 표의 출력 반력과 부호가 반대입니다.'));
}
function shape(z,r,p,q){
 const A=(z+p)/2,B=(r-q)/2,C=(p+q)/2;
 const valid=A+B>C&&abs(A-B)<C;
 if(!valid)return {valid:false};
 const alpha=Math.acos((A*A+B*B-C*C)/(2*A*B)),beta=Math.acos((A*A+C*C-B*B)/(2*A*C));
 return {valid,A,B,C,alpha,beta,gamma:pi-alpha-beta,betaOK:A*A+C*C>=B*B};
}
function toothWindow(z,r,p){
 // beta <= 90°, q <= p. Two addendum allowances at the ring.
 const top=Math.floor((r-z)/2)-2;
 const ip=[],op=[];
 for(let i=1;i<=top;i++)if(shape(z,r,i,i).betaOK)ip.push(i);
 for(let j=1;j<=p;j++)if(shape(z,r,p,j).betaOK)op.push(j);
 return {ip,op};
}
function layoutDouble(g,angles,sign){
 const [p,q]=g.p,d=shape(g.z,g.r,p,q);
 if(!d.valid)return {d};
 const points=angles.flatMap((deg,j)=>[0,1].map(i=>{
   const t=deg*pi/180+i*sign*d.alpha,R=i?d.B:d.A;
   return {j,i,x:R*Math.sin(t),y:-R*Math.cos(t),r:g.p[i]/2+1,name:(i?'OP':'IP')+(j+1)};
 }));
 const mins=[Infinity,Infinity,Infinity,(g.r-g.z)/2-p-2,(g.r-g.z)/2-q-2];
 const sun={x:0,y:0,r:g.z/2+1,name:'선기어'},ring={x:0,y:0,r:g.r/2-1,name:'링기어'};
 const pairs=[null,null,null,[points[0],ring],[points[1],sun]];
 for(const a of points)for(const b of points)if(a.j<b.j){
   const k=a.i+b.i,v=Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r;
   if(v<mins[k]-1e-12){mins[k]=v;pairs[k]=[a,b]}
 }
 const gap=Math.min(...mins),pair=pairs[mins.indexOf(gap)];
 return {d,points,mins,gap,pair,sun,ring};
}
function clearances(g,angles,sign){return layoutDouble(g,angles,sign).mins||[]}
function assemblyReview(g,pos,sign){
 const {d,gap,pair}=layoutDouble(g,pos.a,sign);
 if(!d.valid)return designReview([['error','세 중심을 삼각형으로 배치할 수 없습니다.','현재 잇수에서는 중심거리 조건이 맞지 않습니다.','조립·헌팅에서 IP와 OP 잇수 후보를 확인하세요. 일직선 배치는 별도 검토가 필요합니다.']]);
 const rows=[];
 if(!pos.fit||gap<=1e-9){
   // Test only the two named conditions. Custom positions and weights stay intact.
   const counts=seq(11).map(i=>i+2).filter(n=>pos.K%n===0&&layoutDouble(g,seq(n).map(i=>360*i/n),sign).gap>1e-9);
   const suggestion=counts.length?'같은 잇수의 등간격 후보 · '+counts.map(n=>n+'쌍').join(' / ')+' (각도·간극 기준)':'2~12쌍에서 두 조건을 만족하는 등간격 후보가 없습니다. 잇수 조합을 바꿔 보세요.';
   if(!pos.fit)rows.push(['error','현재 위치각으로 조립 불가','첫 쌍 기준 '+fmt(360/pos.K,3)+'°의 정수배 위치가 필요합니다.','위상·분담에서 각도를 확인하세요. '+suggestion]);
   if(gap<=1e-9)rows.push(['warn',pair.map(m=>m.name).join(' ↔ ')+' 이끝원 '+(gap< -1e-9?'중첩':'접촉'),'동일 평면 가정 · 최소 간극 '+fmt(gap,3)+' mₜ',pos.fit?suggestion:'축방향 단차와 실제 치형도 확인하세요.']);
 }else rows.push(['pass','조립 각도와 이끝원 간극 충족','최소 간극 '+fmt(gap,3)+' mₜ · 동일 평면 기준']);
 if(!d.betaOK)rows.push(['warn','안쪽 피니언의 중심각이 90°를 넘습니다.','β = '+fmt(d.beta*180/pi,1)+'°','조립·헌팅에서 배치 선별 조건을 확인하세요.']);
 return designReview(rows);
}
function doubleGuide(g,pos,sign){
 const {d,points,ring,sun,gap,pair}=layoutDouble(g,pos.a,sign);
 const ink='#183852',teal='#007567',blue='#2456ad',gold='#945609',red='#bf3026',slate='#677d92';
 const point=(r,a)=>[150+r*Math.sin(a),150-r*Math.cos(a)];
 const circle=([x,y],r,c,f='none',w=2,extra='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'" '+extra+'/>';
 const line=([x,y],[u,v],c,w=2,dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+(dash||'none')+'"/>';
 const label=([x,y],t,c=ink,n=14)=>'<text x="'+x+'" y="'+(y+5)+'" font-size="'+n+'" font-weight="750" text-anchor="middle" fill="'+c+'">'+t+'</text>';
 const center=[150,150],badge=(pt,t,c)=>circle(pt,12,'white',c,2)+label(pt,t,'white',13);
 const panel=(num,title,art,status,caption,ok)=>'<figure><h4><span>'+num+'</span>'+title+'</h4><svg viewBox="0 0 300 300" role="img" aria-label="'+title+' · '+status+'">'+art+'</svg><figcaption><strong style="color:'+(ok?teal:red)+'">'+status+'</strong>'+caption+'</figcaption></figure>';
 const shell='<div class="dg67"><div class="dgTitle"><b>더블 피니언 조립 가이드</b><span>선 '+g.z+'　·　안쪽 '+g.p[0]+'　·　바깥쪽 '+g.p[1]+'　·　링 '+g.r+'　 /　'+g.n+'쌍</span></div>';
 if(!d.valid){
   const A=(g.z+g.p[0])/2,B=(g.r-g.p[1])/2,C=(g.p[0]+g.p[1])/2;
   const parts=[['선 중심 ↔ 안쪽',A],['선 중심 ↔ 바깥쪽',B],['피니언 사이',C]].sort((a,b)=>b[1]-a[1]);
   const k=245/parts[0][1],mid=25+k*parts[1][1];
   const bars=line([25,98],[270,98],red,8)+label([150,70],parts[0][0]+'  '+fmt(parts[0][1],1))+
    line([25,177],[mid,177],teal,8)+line([mid,177],[mid+k*parts[2][1],177],blue,8)+label([150,150],'나머지 두 거리의 합  '+fmt(parts[1][1]+parts[2][1],1))+
    label([150,224],'중심거리 비교 · 모듈 배수',slate);
   return shell+panel('01','중심거리 확인',bars,'삼각형 배치 불가','가장 긴 거리가 나머지 두 거리의 합보다 짧아야 합니다. 일직선 배치는 이 모델의 검토 범위에서 제외합니다.',false)+'</div>';
 }
 const scale=124/(g.r/2),at=a=>[150+a.x*scale,150+a.y*scale];
 const node=(a,pitch)=>circle(at(a),scale*(a.r-(pitch?1:0)),a.i?blue:teal,a.i?'#dbe8ff':'#c7f1e7',2);
 const rim=r=>circle(center,r+6,ink,'none',10)+circle(center,r,slate,'none',1);
 const single=layoutDouble(g,[0],sign),[ip,op]=single.points;
 const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);
 // 20° involute flanks for the introductory sketch. Roots are schematic.
 const geared=Math.min(g.z,...g.p)>=17&&g.r<=180&&g.r>=40;
 function outline(o,z,theta,c,fill,inward=false){
   const R=z/2,base=R*Math.cos(pi/9),step=2*pi/z;
   const rootR=R+(inward?1.25:-1.25),tip=R+(inward?-1:1);
   const inv=r=>{const t=Math.acos(Math.min(1,base/r));return Math.tan(t)-t};
   const half=r=>step/4+(inward?-1:1)*(inv(R)-inv(r));
   const pts=[];
   function pt(r,t){pts.push((o[0]+r*scale*Math.cos(t)).toFixed(2)+','+(o[1]+r*scale*Math.sin(t)).toFixed(2))}
   for(let j=0;j<z;j++){
     const t=theta+j*step;
     for(const side of [-1,1])for(let k=0;k<=6;k++){
       const r=rootR+(tip-rootR)*(side===1?6-k:k)/6;
       pt(r,t+side*half(r));
     }
   }
   return '<path d="M'+pts.join('L')+'Z'+(inward?'M12 150a138 138 0 1 0 276 0a138 138 0 1 0 -276 0Z':'')+'" fill-rule="evenodd" stroke-linejoin="round" stroke-width="1" stroke="'+c+'" fill="'+fill+'"/>';
 }
 const [P,Q]=g.p,axis=Math.atan2(op.y-ip.y,op.x-ip.x),radial=Math.atan2(op.y,op.x);
 const opPhase=axis+pi+((axis-pi/2)*P-pi)/Q;
 const ringPhase=radial-((radial-opPhase)*Q+pi)/g.r;
 let mesh=geared?outline(center,g.r,ringPhase,ink,'#35526b',true)+
   outline(center,g.z,-pi/2+pi/g.z,gold,'#ffe3a6')+
   outline(at(ip),P,pi/2,teal,'#c7f1e7')+outline(at(op),Q,opPhase,blue,'#dbe8ff')+
   [[ip,P],[op,Q],[sun,g.z],[ring,g.r]].map(([m,z])=>circle(at(m),z*scale/2,slate,'none',.85,'stroke-dasharray="3 3"')).join(''):
   rim(124)+circle(center,g.z*scale/2,gold,'#ffe3a6')+node(ip,true)+node(op,true);
 mesh+=label(center,'선',gold)+label(at(ip),'IP',teal)+label(at(op),'OP',blue)+label([150,254],'링',ink);
 mesh+=badge(mix(center,at(ip),g.z/(g.z+g.p[0])),1,ink)+badge(mix(at(ip),at(op),g.p[0]/(g.p[0]+g.p[1])),2,ink)+badge(point(124,sign*d.alpha),3,ink);
 const color=gap<=1e-9?red:teal;
 let plan=rim(ring.r*scale)+circle(center,sun.r*scale,gold,'#ffe3a6');
 for(const a of points)plan+=node(a,false);
 const [a,b]=pair;
 const ends=(a,b,dir=1)=>{
   const A=at(a),B=at(b),dist=Math.hypot(B[0]-A[0],B[1]-A[1]);
   return dist>1e-8?mix(A,B,dir*a.r*scale/dist):A;
 };
 const u=ends(a,b,b===ring?-1:1),v=ends(b,a);
 for(const m of pair)plan+=circle(at(m),m.r*scale,color,'none',3);
 plan+=line(u,v,color,5)+circle(mix(u,v,.5),10,color,'none',3)+circle(mix(u,v,.5),3,'white',color);
 for(const m of points)if(m.r*scale>16&&g.n<7)plan+=label(at(m),m.name,m.i?blue:teal,12);
 const K=pos.K,angles=pos.a.map(x=>(x-pos.a[0])*pi/180);
 const match=t=>abs(t*K/(2*pi)-Math.round(t*K/(2*pi)))<1e-6;
 const fit=angles.every(match);
 let dial=circle(center,108,'#dde6ef','#f4f8fc',1);
 for(let j=0;j<K;j++)dial+=line(point(110,j*2*pi/K),point(119,j*2*pi/K),slate,K>180?1:2);
 angles.forEach((t,i)=>{
   const c=match(t)?teal:red;
   dial+=line(point(74,t),point(123,t),c,3)+badge(point(129,t),i+1,c);
 });
 dial+=label([150,130],'조립 가능 위치',slate,14)+label([150,158],K+'곳',ink,25)+label([150,182],fmt(360/K,2)+'° 간격',ink,14);
 const missed=angles.map((t,i)=>match(t)?null:(i+1)+'번').filter(Boolean);
 const message=gap< -1e-9?'겹침':gap<=1e-9?'접촉':'여유';
 return shell+'<div class="dgGrid">'+
 panel('01','한 쌍은 어디서 맞물릴까요?',mesh,'① 선 → IP　② IP → OP　③ OP → 링','안쪽 피니언(IP)은 선기어와, 바깥쪽 피니언(OP)은 링기어와 맞물립니다. 번호는 피치원이 닿는 세 지점입니다.',true)+
 panel('02','옆 기어와 부딪힐까요?',plan,a.name+' ↔ '+b.name+' · '+message+' '+fmt(abs(gap),3)+' mₜ','작은 원은 서로 맞물리지 않는 기어가 가장 가까운 곳입니다. '+(gap<=1e-9?'이끝원 여유가 없습니다. 잇수나 쌍 수를 검토하세요.':'이끝원 사이에 공간이 있습니다.'),gap>1e-9)+
 panel('03','잇니가 제자리에 들어갈까요?',dial,fit?'모든 쌍의 조립 각도 일치':'조립 각도 불일치', (fit?'각 쌍의 위치가 모두 눈금에 맞습니다.':missed.join('·')+' 쌍이 눈금을 벗어납니다.')+' 1번 쌍을 기준으로 숫자는 각 쌍의 위치, 눈금은 조립 가능한 각도입니다.',fit)+'</div>'+
 '<div class="dgFoot">첫 그림은 피치원 기준의 설명용 모식도입니다. 둘째 그림은 이끝원으로 비교합니다. mₜ는 횡모듈 한 단위입니다. 공통 모듈·무전위·같은 평면을 가정하며 실제 치형 간섭과 축방향 단차는 별도 확인이 필요합니다.</div></div>';
}
function pinMoment(g,tin,phi,sign){
 // Positive tangential direction CCW. IP reference radial axis. OP clockwise for sign +1.
 const {A,B,beta,gamma}=shape(g.z,g.r,...g.p);
 const u=-sign*Math.sign(tin)*Math.tan(phi*pi/180),F=2*tin/g.z;
 return [F*A*(1-Math.cos(beta)-u*Math.sin(beta)), F*B*(-1-Math.cos(gamma)+u*Math.sin(gamma))];
}
function envelope(){
 const phi=s.pressure,mu=s.mode===3&&s.mirror?-1:1;
 return card('압력각별 모멘트 계수 · 참고식',bar(input('pressure','횡압력각 °'))+
 tb(['φ',mu===1?'더블 A · 1+sinφ':'더블 B · 1−sinφ','싱글 2sinφ','더블 / 싱글','β 기준','γ 기준'],[...new Set([15,20,25,30,phi])].sort((a,b)=>a-b).map(f=>{
 const x=Math.sin(f*pi/180);
 return [(f===phi?'● ':'')+f+'°',fmt(1+mu*x),fmt(2*x),fmt((1+mu*x)/(2*x)),fmt(90+f,1)+'°',fmt(90-f,1)+'°'];
 }))+note('사진의 무차원 비교식입니다. β·γ 기준각은 각각 90° + φ, 90° − φ입니다. 실제 핀의 굽힘 모멘트는 지지 간격과 치폭 방향 하중 분포가 필요합니다.'));
}
function checks(){
 const g=choice,[p,q]=g.p,pos=positions(g,s.q);
 if(g.large)return card('REAR · 라비뇨',note('롱과 숏의 축방향 물림 구간이 다릅니다. 독립 더블의 잇수 선별식은 적용하지 않습니다.'));
 if(!q){
 const delta=g.r-g.z-2*p,A=(g.z+p)/2,B=(g.r-p)/2;
 return card(g.name+' · 무전위 기준 중심거리',tb(['선–피니언 / mₜ','링–피니언 / mₜ','차이 / mₜ','ΔZ'],[[fmt(A),fmt(B),fmt(B-A),delta]])+note(delta?'표준 중심거리가 다릅니다. 실제 전위와 작동 중심거리를 확인하십시오.':'표준 중심거리가 일치합니다. 치형 간섭은 별도 검토하십시오.'))+(s.mode===2?envelope():'');
 }
 const d=shape(g.z,g.r,p,q),deg=x=>fmt(x*180/pi,2)+'°';
 let result=card(g.name+' · 피니언 중심 삼각형',d.valid?tb(['선–IP','선 중심–OP','IP–OP','α','β','γ'],[[fmt(d.A,1),fmt(d.B,1),fmt(d.C,1),deg(d.alpha),deg(d.beta),deg(d.gamma)]])+note('길이 단위 mₜ · 공통 횡모듈 무전위 기준. '+(d.betaOK?'β ≤ 90° 성립':'β > 90° · 배치 검토')):note('중심 삼각형이 성립하지 않습니다. 위치각·간극·핀 반력 계산을 보류합니다.'));
 if(s.mode!==3)return result+note('7속은 제원 참조용입니다. 독립 더블의 잇수 선별 조건은 적용하지 않습니다.');
 const {ip,op}=toothWindow(g.z,g.r,p),range=v=>v.length?v[0]+' ~ '+v.at(-1)+' T':'후보 없음';
 const status=ok=>ok?'범위 내':'<b>범위 밖</b>';
 result+=card('잇수 역산 · 독립 더블',tb(['구분','현재','후보 범위','선별'],[['IP',p,range(ip),status(ip.includes(p))],['OP',q,range(op),status(op.includes(q))]])+
 note('IP 상한 = floor((Zr − Zs) / 2) − 2. OP ≤ IP, β ≤ 90° 및 삼각형 성립 조건에서 정수 후보를 찾습니다. OP는 현재 IP 기준입니다. 이 범위는 예제 선별 규칙이며 제조 가능성을 보장하지 않습니다.')+
 (ip.includes(p)&&op.length?bar(op.map(j=>button('opTeeth',j,'OP '+j+'T',q===j)).join('')):''));
 if(d.valid){
 const sign=s.mirror?-1:1,variants=[1,-1];
 const label=k=>(k===sign?'● ':'')+(k===1?'A 시계':'B 반시계');
 const values=variants.map(k=>clearances(g,pos.a,k));
 result+=card('A/B 배치 · 비치합 이끝원 간극',tb(['배치','IP–IP','타 그룹 IP–OP','OP–OP','IP–링','OP–선'],values.map((v,i)=>[label(variants[i]),...v.map(x=>finite(x)?(x<=1e-9?'<b>'+fmt(x)+'</b>':fmt(x)):'—')]))+
 note('단위 mₜ · IP에서 OP까지의 방향 기준입니다. 동평면·표준 이끝 높이 1 mₜ를 가정합니다. 음수는 중첩, 0은 접촉이며 제조 여유가 없습니다. 같은 그룹의 의도된 IP–OP 물림은 제외합니다.'));
 result+=card('핀을 통해 캐리어에 전달되는 축 토크',bar(input('torque','입력 N·m'))+
 tb(['배치','IP 합계','OP 합계','순합계','평형 잔차'],variants.map(k=>{
 const [u,v]=pinMoment(g,s.torque*row.t[0],s.pressure,k);
 return [label(k),fmt(u),fmt(v),fmt(u+v),fmt(u+v+s.torque*row.t[2],6)];
 }))+note('단위 N·m · 평기어, 공통 횡압력각 '+s.pressure+'°, 마찰·손실 무시. IP와 OP 핀의 접선 반력을 공전 반경에 곱한 전 그룹 합계입니다. 입력 토크는 양의 반시계 방향입니다. 잇수 선별과 독립적인 이상 정역학 계산입니다.'));
 }
 return result+envelope();
}
function specs(){
 if(s.mode<2)return '';
 const k=s.mode===2?'single':'double';
 return bar(s[k].map((v,i)=>input('z'+i,(s.mode===2?title:double)[i],v)).join(''))+operationBar();
}
function geometry(){
 return checks()+card('조립 위상과 치수',tb(['세트','선 / 피니언 / 링','N','조건 계수 ÷ N','배치 위상','중심거리 검토','인접 간극'],pg.map((g,i)=>{
 const {K,fit}=positions(g,i),gap=g.geo?.clrMm;
 return [dot(g,i),teeth(g),g.n,fmt(K/g.n)+(g.large?' · '+fmt((g.large+g.r)/g.n):''),fit?'성립':'<b>재검토</b>',g.p.length===1?'ΔZ = '+(g.r-g.z-2*g.p[0]):'복합 · 별도 검토',finite(gap)?fmt(gap)+' mm':'미평가'];
 }))+note('싱글 ΔZ = Zr − Zs − 2Zp. 0이 아니면 전위와 작동 중심거리를 확인하십시오. 배치 위상은 위상·분담 시트의 상대각 기준입니다. 4속 간극은 메인 설계 배치 기준이며 사용자 지정 각도에는 적용되지 않습니다.'))+
 card('치쌍 반복 주기',tb(['세트','맞물림 잇수','최대공약수','반복 치합 수','헌팅'],row.sets.flatMap((g,i)=>{
 const z=[g.z,...(g.p||[]),g.r],pairs=z.slice(1).map((x,j)=>[z[j],x]);
 if(g.large)pairs.push([g.large,g.p[1]]);
 return pairs.map(([a,b])=>{const d=gcd(a,b);return [dot(g,i),a+' × '+b,d,a*b/d,d===1?'전 치 조합':'부분 반복']});
 })));
}
function teeth(g){return [g.large?g.large+'·'+g.z:g.z,...(g.p||[]),g.r].join(' / ')}
function kine(){
 const check=s.mode===0&&pg.map(teeth).join('|')==='50 / 17 / 82|34 / 18 / 19 / 82|50·34 / 22 / 23 / 94';
 return localSpectrum()+roleTable()+card('전 단수 비교 · 입력축 기준 부호 오더',tb(['단','기어비',...row.sets.map(dot),...(check?['사진 대조¹']:[])],all.map((a,j)=>[button('d',j,'D'+(j+1),s.d===j),fmt(a.ratio),...a.sets.map(g=>fmt(g.m)),...(check?[a.sets.every((g,i)=>abs(g.m-[-31.061,mid[j],ref[j]][i])<=.00051)?'일치':'확인']:[])]))+
 note('부호는 선기어의 캐리어 상대속도 기준이며 REAR는 더블선 기준입니다. 외접은 앞 기어 기준입니다. GMF는 절댓값입니다.'+(check?' ¹ 사진의 FRONT·MID·REAR 3자리 값과 대조합니다.':'')))+
 card('이상 전달 토크 · 단일 입력',bar(input('torque','입력 N·m')+'　출력 '+fmt(s.torque*ratio,2)+' N·m')+note('출력축에 전달하는 부호 토크입니다. 정상상태·무손실로 가정하며 4속은 P3 토크와 종감속을 제외한 변속기 출력입니다.'))+
 card('D'+(s.d+1)+'　치합 주파수',tb(['세트','잇수','GMF · Hz','입력 차수','출력 차수','캐리어 rpm','통과 Hz¹'],row.sets.map((g,i)=>[dot(g,i),teeth(g),fmt(abs(g.m)*frequency),fmt(abs(g.m)),fmt(abs(g.m*ratio)),g.ext?'—':fmt(g.c*s.rpm),g.ext?'—':fmt(abs(g.c)*frequency*g.n)]))+note('¹ 고정 센서에서의 평균 통과율 N × |캐리어 Hz|. 0 Hz는 상대 회전이 없는 상태입니다. 하중 전달 여부는 별도로 확인하십시오.'))+
 card('요소별 회전속도',tb(['세트','요소','절대 rpm','캐리어 상대 rpm','절대 Hz'],row.sets.flatMap((g,i)=>sources(g).map(([k,u])=>[dot(g,i),k,fmt((u+g.c)*s.rpm),g.ext?'—':fmt(u*s.rpm),fmt(abs(u+g.c)*frequency)]))));
}
function picker(){
 return bar(pg.map((g,i)=>button('q',i,g.name,i===s.q)).join(''));
}
// Reference cases use independent inputs. They must never overwrite a design.
const photo67=[
 {z:29,n:3,hz:[991.71,1638.34,2446.02,2837.69,3562]},
 {z:30,n:3,hz:[1002,1638.34,2462.08,2837.69,3623.08]},
 {z:30,n:4,hz:[1064,1638.34,2519.70,2837.69,3968.46]}
];
let photoIndex=-1;
function guideData(index){
 const ref=photo67[index];
 const g=ref?standalone(ref.z,[23,23],ref.z+60,ref.n,0).sets[0]:choice;
 const pos=positions(g,s.q,ref?{}:s.edits);
 const hold=ref?1:combos[s.op][1];
 const params=ref?{...Object.fromEntries(Object.entries(modalFields).map(([k,v])=>[k,v[1]])),ref:true}:modalParams();
 let modes=[];
 try{modes=modalSolve(g,params,hold,!ref&&scaledRadius()).groups.filter(o=>o.hz>0)}catch{}
 const m=abs(g.m),rpm=ref?600:s.rpm;
 const sb=bands(g,s.q,pos).filter(a=>a[3]==='통과 변조');
 const near=sign=>sb.filter(a=>(a[2]-m)*sign>1e-7).sort((a,b)=>abs(a[2]-m)-abs(b[2]-m))[0];
 return {ref,g,pos,modes,m,rpm,low:near(-1),high:near(1)};
}
function phaseGuide(index){
 const {ref,g,pos,modes,m,rpm,low,high}=guideData(index);
 const controls=bar(button('photo',-1,'현재 설계',!ref)+photo67.map(({z,n},i)=>button('photo',i,z+' / '+(z+60)+'T · '+n+'쌍',i===index)).join(''));
 const header='<div class="dg67 ph67"><div class="dgTitle"><b>그림으로 보는 기어 진동</b><span>'+(ref?'사진 예시 · 선 입력 · 링 고정 · IP / OP 각 23T':'현재 설계 · '+teeth(g)+' · '+g.n+'쌍')+'</span></div>'+controls;
 const message=ref?'예시만 전환합니다. 아래 설계 입력과 계산 결과는 유지됩니다.':'현재 잇수와 위상·분담 설정을 반영합니다.';
 if(!pos.fit||!m)return header+note(!pos.fit?'조립 각도가 맞지 않아 위상 합산을 보류합니다. 각도와 잇수를 확인하세요.':'상대 회전이 없어 치합 주파수가 0입니다.')+'</div>';
 const ink='#173750',green='#007566',blue='#245bb7',red='#b6491d',gray='#667b90';
 const text=(x,y,t,c=ink,n=13,anchor='middle')=>'<text x="'+x+'" y="'+y+'" font-size="'+n+'" fill="'+c+'" font-weight="650" text-anchor="'+anchor+'">'+t+'</text>';
 const seg=(x,y,a,b,c,w=1,d='none')=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'" stroke-linecap="round"/>';
 const dot=(x,y,c,r=5)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="white" stroke-width="1.5" fill="'+c+'"/>';
 const fig=(n,t,a,b,c)=>'<figure><h4><span>0'+n+'</span>'+t+'</h4><svg viewBox="0 0 320 235" role="img" aria-label="'+t+' · '+b+'">'+a+'</svg><figcaption><strong style="color:'+green+'">'+b+'</strong>'+c+'</figcaption></figure>';
 const H=pos.H(g.z,1),off=H<1e-8,co=H>1-1e-8;
 const arrow=(x,y,deg,len,c)=>'<g transform="translate('+x+' '+y+') rotate('+(-deg)+')">'+seg(-len/2,0,len/2-5,0,c,3)+'<path d="M'+len/2+' 0l-10 -6v12Z" fill="'+c+'"/></g>';
 let ph='';
 const cols=Math.min(4,g.n),nr=Math.ceil(g.n/cols),height=142/nr;
 pos.a.forEach((a,i)=>{
  const x=160+(i%cols-(cols-1)/2)*76,y=height*(Math.floor(i/cols)+.5)-3;
  const ang=((a-pos.a[0])*g.z%360+360)%360;
  const r=Math.min(29,height*.31);
  ph+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#edf4fb" stroke="#bed2e3"/>';
  ph+=arrow(x,y,ang,r*1.52,blue)+text(x,y+r+14,'P'+(i+1)+' · '+fmt(ang,0)+'°',ink,11);
 });
 ph+=seg(18,147,302,147,'#d8e5ee')+text(160,169,'선기어 위상 합성계수 |H|',gray);
 for(let i=1;i<=3;i++){
  const v=pos.H(g.z,i),x=60+100*(i-1);
  ph+=text(x,191,i+'×',ink)+text(x,214,fmt(v,2),i===1?blue:green,18);
 }
 const left=fig(1,'왜 더해지거나 사라질까요?',ph,off?'1배 성분이 상쇄됩니다':co?'1배 성분이 더해집니다':'1배 성분이 일부 남습니다',
 '화살표는 첫 번째 쌍 기준의 치합 위상입니다. 같은 방향은 더해지고, 균등한 세 화살표가 120°씩 벌어지거나 크기가 같은 두 화살표가 반대면 상쇄됩니다. 0은 상쇄, 1은 동위상입니다.');
 const center=text(160,23,'입력축 기준 · '+fmt(rpm,0)+' rpm',gray);
 let sp=center+seg(15,158,305,158,gray)+seg(160,45,160,158,'#b5c9da',2,'4 5');
 const span=Math.max(low?m-low[2]:0,high?high[2]-m:0,.000001);
 for(const [v,h,c,name] of [[low?.[2],low?.[4],blue,'하측'],[m,pos.H(g.r,1),green,'치합'],[high?.[2],high?.[4],blue,'상측']]){
  if(!finite(v))continue;
  const x=160+122*(v-m)/span,y=158-95*h;
  sp+=seg(x,158,x,y,c,4)+dot(x,y,c,6)+text(x,y-13,fmt(h,2),c)+text(x,180,fmt(v,2)+'차',c,12)+text(x,200,fmt(v*rpm/60,1)+' Hz',ink,11)+text(x,221,name,gray);
 }
 const middle=fig(2,'어느 차수에 나타날까요?',sp,'기어 맞물림 주파수 '+fmt(m*rpm/60,1)+' Hz',
 '중앙이 기본 치합 성분입니다. 양옆은 캐리어 회전으로 생길 수 있는 가장 가까운 측대역입니다. 높이는 링 기준 위상계수이며 실제 진폭과 다릅니다.');
 const xmax=ref?4000:Math.max(1,s.max),ymax=Math.max(100,m*xmax/60,...modes.map(o=>o.hz))*1.13;
 const X=x=>36+260*x/xmax,Y=y=>188-151*y/ymax;
 let cp=text(160,20,'1× 치합 주파수와 고유진동수',gray)+seg(36,31,36,188,gray)+seg(36,188,298,188,gray)+text(13,33,'Hz',gray,11)+text(36,207,'0')+text(298,207,fmt(xmax,0),ink,12,'end')+text(160,225,'입력 회전수 (rpm)',gray);
 let hits=[];
 for(const o of modes){
  const r=o.hz*60/m,y=Y(o.hz);
  cp+=seg(36,y,296,y,'#a9bdce',1,'4 4')+text(32,y+4,fmt(o.hz,0),gray,10,'end');
  if(r<=xmax)hits.push([r,y]);
 }
 cp+=seg(36,188,296,Y(xmax*m/60),green,3);
 hits.forEach(([r,y])=>{cp+=dot(X(r),y,red)+text(X(r)-8,y-7,fmt(r,0),red,12,'end')});
 const right=fig(3,'어떤 회전수를 확인할까요?',cp,modes.length?'교차 후보 '+hits.length+'곳':'모드 계산 보류',
 '초록선이 가로 점선과 만나는 지점입니다. 주황색 숫자는 입력 rpm입니다. 실제 공진 크기는 가진력과 감쇠, 모드에 따라 달라집니다.');
 const compare=ref&&modes.length===ref.hz.length?'<details><summary>사진과 고유진동수 비교 · 5개 모드</summary>'+tb(['모드','사진 (Hz)','계산 (Hz)','차이 (Hz)'],modes.map((o,i)=>[o.title,ref.hz[i],fmt(o.hz,2),fmt(o.hz-ref.hz[i],2)]))+'사진에 표시된 자릿수로 대조했습니다. 동일 자료에 맞춘 모델이므로 실측 검증은 별도로 필요합니다.</details>':'';
 return header+'<div class="dgGrid">'+left+middle+right+'</div><div class="dgFoot">'+message+' 위상 상쇄는 이상적인 합성 결과이며 개별 기어 진동은 남을 수 있습니다.'+(ref&&index===2?' 이 4쌍 예시는 동일 평면 가정에서 이끝원이 중첩됩니다.':'')+'</div>'+compare+'</div>';
}
function phase(){
 const g=choice,p=positions(g,s.q);
 return phaseStrip()+card('피니언 그룹 배치 · 시계 방향',bar('<div>'+p.a.map((v,i)=>bar(input('a'+i,'P'+(i+1)+' 각도 °',v)+input('w'+i,'하중 비중',p.w[i])+(p.ok?fmt(p.w[i]*100/p.sum,1)+'%':''))).join('')+'</div>')+button('reset',0,'등간격 · 균등 분담 복원')+note('NVH 전용 가정입니다. 위치각은 0° 이상 360° 미만이고 최소 간격은 0.000001° 초과입니다. 하중 비중은 합계로 정규화합니다. 메인 설계는 변경하지 않습니다.'))+
 (!p.fit?note('배치 위상 또는 입력값을 확인하십시오. 위상 합산은 보류합니다.'):card('정규화 위상 합성계수 |H|',tb(['기준','1×','2×','3×','4×','5×'],[g.z,g.r,...(g.large?[g.large]:[])].map(z=>[z+'T',...seq(5).map(k=>fmt(p.H(z,k+1)))]))+note('0은 이상적인 스칼라 상쇄, 1은 동위상 합산입니다. 실제 방사소음은 전달경로와 구조 응답에 따라 달라집니다.')+tb(['그룹','선 1×','링 1×'],p.a.map((x,i)=>['P'+(i+1),fmt(x*g.z%360,2)+'°',fmt(x*g.r%360,2)+'°']))));
}
// All frequencies here are normalized to the input shaft.
function bands(g,i,p=positions(g,i)){
 const rows=[],m=abs(g.m),c=abs(g.c);
 if(!m||g.ext)return rows;
 const push=(name,u,type,h)=>{if(abs(u)>1e-9)rows.push([i,name,abs(u),type,h])};
 const signed=n=>(n>0?'+':'−')+abs(n);
 if(c>1e-9){
 // Fixed observer, rotating carrier. Ring mesh phase advances by Zr*(C-R).
 if(p.fit&&abs(g.c-g.v)>1e-9){
 const sign=Math.sign((g.c-g.v)*g.c);
 for(let j=-5*g.n;j<=5*g.n;j++){
 if(!j)continue;
 const h=p.H(g.r+sign*j,1);
 if(h>1e-8)push('GMF '+signed(j)+'×C',m+j*c,'통과 변조',h);
 }
 }
 for(const [t,u] of sources(g)){
 if(abs(u)<1e-9)continue;
 for(const k of [-2,-1,1,2])for(const j of [-4,-3,-2,-1,1,2,3,4])
 push(t+' · GMF '+signed(k)+'×Δ '+signed(j)+'×C',m+k*abs(u)+j*c,'런아웃 + AM');
 }
 }
 return rows;
}
function diagnosis(t,type){
 if(type==='통과 변조')return '캐리어 회전에 따른 전달경로 변화';
 if(type)return '편심과 캐리어 진폭변조의 조합';
 if(t.includes('GMF'))return '주기적 치합 가진';
 if(t.includes('통과'))return '피니언 그룹의 평균 통과';
 if(t.includes('회전'))return '축 회전 동기 성분 · 불평형 등';
 return '상대 회전 또는 축 회전에 따른 변조';
}
function bandRows(list){
 return tb(['세트','성분','Hz','입력차수','출력차수','|H|','발생 원인 후보'],list.map(([i,t,u,type,h])=>[row.sets[i].name,t,fmt(u*frequency,2),fmt(u),fmt(u*abs(ratio)),finite(h)?fmt(h):'—',diagnosis(t,type)]));
}
function bandPanel(){
 const g=choice,m=abs(g.m),c=abs(g.c),p=positions(g,s.q);
 if(!m)return note('상대 회전이 없어 이 세트의 측대역 분석을 보류합니다.');
 const list=lines().filter(([i,t,u,type])=>i===s.q&&(type||t==='1× GMF'||/ [+-][123]$/.test(t)));
 const span=Math.max(.01,...list.map(x=>abs(x[2]-m)))*1.08;
 const left=Math.max(0,m-span),right=m+span,X=u=>45+600*(u-left)/(right-left);
 let plot='';
 for(let j=0;j<7;j++){
 const u=left+(right-left)*j/6,x=X(u);
 plot+=line(x,20,x,162)+txt(x,181,fmt(u*output,2),'var(--muted)',12);
 }
 for(const y of [35,72,109,146])plot+=line(35,y,655,y);
 for(const [,t,u,type,h] of list){
 const x=X(u),[y,color]=type==='통과 변조'?[72,purple]:type?[146,red]:t==='1× GMF'?[35,blue]:[109,green];
 plot+='<g><title>'+t+' · '+fmt(u*frequency)+' Hz · '+fmt(u*output)+'차 · '+diagnosis(t,type)+(finite(h)?' · |H| '+fmt(h):'')+'</title>'+line(x,y+14,x,y,color,1.6)+circ(x,y,3,color,color)+'</g>';
 }
 const summary=!c?'캐리어 고정 · 통과 및 복합변조 제외':!p.fit?'조립 위상 재검토 · 통과 위상 합산 보류':'링 치합 위상 합성 |H₁| '+fmt(p.H(g.r,1))+' · 평균 통과 '+fmt(g.n*c*frequency)+' Hz';
 return card(g.name+' · '+scope+' 변조 성분',bar([['중심',blue],['통과 변조',purple],['기어별 변조',green],['런아웃 + AM',red]].map(([t,k])=>'<span style="color:'+k+'">● '+t+'</span>').join(''))+
 svg(690,210,'변조 종류별 차수',plot+txt(345,204,scope+' 차수'))+note(summary)+
 note('세로 위치는 성분 종류를 나타냅니다. |H|는 입력한 위치각과 분담에 따른 위상 합성계수입니다. 전달경로와 실제 진폭은 미평가입니다.'))+
 card('주파수 성분과 발생 원인 · '+list.length+'개',note('Δ는 요소별 캐리어 상대 회전 차수, C는 캐리어 절대 회전 차수입니다. 런아웃 1·2차와 C 1~4차의 합·차를 계산합니다. 통과 변조는 고정 관측점에서 ±5N 이내의 위상 합성계수가 0이 아닌 후보입니다. 겹치는 원인은 각각 표시합니다.')+
 '<div class="nvBands">'+bandRows(list)+'</div>');
}
function lines(){
 const list=[];
 row.sets.forEach((g,i)=>{
 const rot=sources(g).map(([k,u])=>[k,u+g.c]);
 if(!g.ext)rot.push(['캐리어',g.c],['평균 통과율',g.c*g.n]);
 for(const [k,u] of rot)if(abs(u)>1e-9)list.push([i,k==='평균 통과율'?k:k+' 회전',abs(u)]);
 if(!g.m)return;
 list.push(...bands(g,i));
 for(let h=1;h<=3;h++){
 const m=h*abs(g.m);
 list.push([i,h+'× GMF',m]);
 if(h===1)for(const [t,u] of sources(g)){
 if(abs(u)<1e-9)continue;
 for(const j of [-3,-2,-1,1,2,3])list.push([i,t+' '+(j>0?'+':'')+j,abs(m+j*abs(u))]);
 }
 }
 });
 return list.sort((a,b)=>a[2]-b[2]);
}
function axis(){return bar(button('output',0,'입력축 기준',!s.output)+button('output',1,'출력축 기준',!!s.output))}
function referenceSpectrum(){
 if(s.mode!==3||s.op!==0||s.rpm!==600||s.torque!==100||s.mirror||!regularGroups(positions(choice,s.q)))return '';
 const data={
 '29,23,23,89,4':['㉗',[42.53,44.47,40.60,46.40,38.67],[.85,.85,.55,.55,.30],'런아웃 49.7%, 측대역 46.4%, 축 3.8%, 억제 0.1%'],
 '29,23,23,89,3':['㉘',[42.05,43.50,40.60,44.95,39.15],[.85,.85,.55,.55,.30],'런아웃 48.7%, 측대역 47.3%, 축 3.8%, 억제 0.1%'],
 '30,23,23,90,3':['㉙',[45,43.50,46.50,90,42],[1,.50,.50,.40,.25],'런아웃 44.8%, 측대역 32.8%, 치합 18.8%, 축 3.5%'],
 '30,23,23,90,4':['㉚']
 }[s.double.join(',')];
 if(!data)return '';
 const [id,orders,amps,energy]=data;
 return card(id+' · 원본 보고서 대조 · 입력축 600 rpm',orders?
 note('사진에서 읽은 상위 5개 성분입니다. Campbell 상대진폭과 기준이 다릅니다.')+
 tb(['입력축 차수','주파수 Hz','원본 상대진폭'],orders.map((o,i)=>[fmt(o,2),fmt(o*10,1),fmt(amps[i],3)]))+
 note('원본 성분별 에너지 비중 · '+energy):note('원본 그래프의 주요 측대역은 44차와 46차입니다. 보고서의 진폭과 에너지 비중은 미확인입니다.'));
}
function side(){
 const table=(title,f)=>card(title,tb(['세트','변조원','−3','−2','−1','GMF','+1','+2','+3'],row.sets.filter(g=>g.m).flatMap(g=>sources(g).filter(([,u])=>abs(u)>1e-9).map(([t,u])=>[g.name,t,...seq(7).map(j=>{const x=fmt(abs(abs(g.m)+(j-3)*abs(u))*f,2);return j===3?'<strong>'+x+'</strong>':x})]))));
 return axis()+referenceSpectrum()+'<div class="nvPair">'+table('입력축 기준 · 1× GMF',1)+table('출력축 기준 · 1× GMF',abs(ratio))+'</div>'+note('중심 차수 ± k × 변조 차수의 절댓값입니다. 유성기어는 캐리어 상대 회전, 외접은 축 회전을 사용합니다. 변조 간격이 0인 행은 제외합니다.')+bandPanel()+
 card('캐리어 기준 간격 · 입력축 부호 오더',tb(['세트','−2','−1','중심','+1','+2'],pg.filter(g=>g.m).map((g,i)=>[g.name,...seq(5).map(j=>fmt(g.m+(j-2)*g.c))])));
}
function graph(xMax,yMax,paths,xlabel,ylabel){
 const X=x=>70+x*700/xMax,Y=y=>276-y*240/yMax;
 let svg='<svg viewBox="0 0 800 332" role="img" aria-label="'+xlabel+' / '+ylabel+'"><g fill="var(--muted)" font-size="13">';
 for(let i=0;i<=5;i++){
 const x=X(xMax*i/5),y=Y(yMax*i/5);
 svg+='<path stroke="var(--nv-grid)" d="M70 '+y+'H770 M'+x+' 36V276"/><text x="61" y="'+(y+4)+'" text-anchor="end">'+fmt(yMax*i/5,yMax<10?1:0)+'</text><text x="'+x+'" y="298" text-anchor="middle">'+fmt(xMax*i/5,xMax<10?2:1)+'</text>';
 }
 return svg+'<text x="16" y="21">'+ylabel+'</text><text x="410" y="322" text-anchor="middle">'+xlabel+'</text></g>'+paths(X,Y)+'</svg>';
}
function spectrum(){
 const ls=lines(),max=Math.max(1,...ls.map(a=>a[2]*output))*1.04;
 const matches=ls.filter(a=>abs(a[2]*output-s.target)<=s.tol/100*s.target+1e-9);
 return axis()+localSpectrum()+card('차수 스펙트럼 · 후보 위치',graph(max,row.sets.length+1,(X,Y)=>ls.map(([i,t,u,type])=>{
 const x=X(u*output),y=Y(i+1),gm=!type&&t.includes('GMF'),rot=t.includes('회전')||t.includes('통과');
 return '<path stroke="'+(gm?'var(--nv-one)':rot?'var(--nv-blue)':'var(--nv-amber)')+'" stroke-width="'+(gm?3:1)+'" d="M'+x+' '+(y+11)+'v-'+(gm?30:15)+'"><title>'+row.sets[i].name+' '+t+' · '+fmt(u*output)+'차 · '+fmt(u*frequency,2)+' Hz · '+diagnosis(t,type)+'</title></path>';
 }).join('')+row.sets.map((g,i)=>'<text fill="var(--ink)" x="5" y="'+(Y(i+1)+4)+'" font-size="12">'+g.name+'</text>').join('')+'<path stroke="var(--ink)" stroke-dasharray="3 4" d="M'+X(Math.min(s.target,max))+' 36V276" opacity="'+(s.target>max?0:1)+'"/>',scope+' 차수','세트')+note('청록은 GMF 1~3배, 파랑은 회전·통과, 주황은 1배의 측대역과 복합변조 후보입니다. 선 높이는 성분 구분용입니다.'))+
 card('차수 역추적 · '+matches.length+'개',note('검색 축과 허용 오차를 기준으로 가능한 원인을 모두 표시합니다. 원인 확정에는 측정 데이터가 필요합니다.')+bar(input('target','검색 차수')+input('tol','오차 ± %'))+(matches.length?bandRows(matches):note('범위에 해당하는 성분이 없습니다.')));
}
function camp(){
 const mx=Math.max(1,s.fn+s.band,...row.sets.map(g=>abs(g.m)*s.max/20))*1.05;
 const hits=[];
 const plot=graph(s.max,mx,(X,Y)=>{
 let out='';
 if(s.fn)out+='<rect x="70" y="'+Y(s.fn+s.band)+'" width="700" height="'+240*Math.min(s.fn+s.band,2*s.band)/mx+'" fill="#ffbc64" opacity=".18"/><path d="M70 '+Y(s.fn)+'H770" stroke="var(--nv-amber)"/>';
 row.sets.forEach((g,i)=>{
 if(!g.m)return;
 for(let h=1;h<=3;h++){
 const k=abs(g.m)*h/60,n=s.fn/k;
 out+='<path stroke="'+colors[i]+'" stroke-width="3" stroke-dasharray="'+['','9 4','2 4'][h-1]+'" d="M70 276L770 '+Y(k*s.max)+'"/>';
 if(s.fn&&n<=s.max){hits.push([g.name,h,fmt(n,1),fmt(Math.max(0,(s.fn-s.band)/k),1)+' – '+fmt(Math.min(s.max,(s.fn+s.band)/k),1)]);out+='<circle cx="'+X(n)+'" cy="'+Y(s.fn)+'" r="4" fill="var(--nv-amber)"/>'}
 }
 });
 return out;
 },'입력 rpm','Hz');
 return bar(input('max','최대 입력 rpm')+input('fn','도표 기준 Hz · 0 해제')+input('band','검토폭 ± Hz'))+waterfall()+card('Campbell · 회전수별 가진 주파수',plot+bar(row.sets.map((g,i)=>'<span>'+dot(g,i)+'</span>').join(''))+note('실선 1×　긴 파선 2×　점선 3× · 단수 고정 기구학 스윕입니다. 축별 허용속도는 별도 검토하십시오.'))+
 card('도표 기준 주파수 교차 후보',!s.fn?note('시험 또는 해석에서 확보한 고유주파수를 입력하십시오.'):hits.length?tb(['세트','배수','입력 rpm','검토 구간 rpm'],hits):note('범위 안에 중심 교차점이 없습니다.'));
}
function tracking(){
 const ns=[s.rpm,s.r2,s.r3];
 return compareResponse(ns)+runs(ns)+card('운전점별 치합 주파수 · Hz',bar(input('r2','입력 B rpm')+input('r3','입력 C rpm'))+tb(['세트','배수','입력 차수',...ns.map((n,i)=>'ABC'[i]+' · '+fmt(n,0)+' rpm')],row.sets.flatMap((g,i)=>seq(3).map(j=>[dot(g,i),j+1,fmt(abs(g.m)*(j+1)),...ns.map(n=>fmt(abs(g.m)*(j+1)*n/60))])))+note('동일 단수에서 입력 회전수가 변하면 주파수는 비례해 변하고 차수는 유지됩니다.'));
}
function snapshot(){
 return {label:names[s.mode]+(s.mode>=2?" · 입력/고정/출력 "+operation().join("/")+(s.mode===3?(s.mirror?" B":" A"):""):"")+(s.mode===1?' · '+plan()+'안':''),rpm:s.rpm,rows:all.map(r=>r.sets.map(g=>({name:g.name,z:teeth(g),m:g.m})))};
}
function compare(){
 const old=base[s.mode],now=snapshot();
 return card('변경 전후 · '+now.label,bar(button('pin',0,old?'현재안으로 기준 교체':'현재안을 기준으로 고정')+button('csv',0,'전체 단수 CSV'))+note('기준은 이 탭을 열어 둔 동안 모델별로 유지됩니다. 메인에서 제원을 수정한 뒤 NVH 탭으로 돌아오면 결과가 갱신됩니다.')+
 (!old?'':note(old.label+' · '+old.rpm+' rpm → '+now.label+' · '+now.rpm+' rpm')+tb(['단','세트','기준 잇수','현재 잇수','기준 차수','현재 차수','Δ 절대차수','Δ Hz'],now.rows.flatMap((r,i)=>[...new Set([...r,...old.rows[i]].map(g=>g.name))].map(t=>{
 const a=old.rows[i].find(g=>g.name===t),b=r.find(g=>g.name===t);
 return ['D'+(i+1),t,a?.z||'—',b?.z||'—',fmt(a?.m),fmt(b?.m),fmt(abs(b?.m)-abs(a?.m)),fmt((abs(b?.m)*now.rpm-abs(a?.m)*old.rpm)/60)];
 })))));
}
function plan(){return 'ABC'[src.fwd.active]}
function csv(){
 const rows=[['model','gear','ratio','input_rpm','mesh','teeth','signed_input_order','output_order_abs','GMF_Hz','2x_Hz','3x_Hz','carrier_rpm','phase_H1','phase_H2','phase_H3','status']];
 all.forEach((r,j)=>r.sets.forEach((g,i)=>{
 const hz=abs(g.m)*frequency;
 rows.push([snapshot().label,j+1,r.ratio,s.rpm,g.name,g.ext?g.z+'T / '+g.r+'T':teeth(g)+'T',g.m,abs(g.m*r.ratio),hz,2*hz,3*hz,g.ext?'':g.c*s.rpm,...[1,2,3].map(k=>{const h=g.ext?NaN:positions(g,i).H(g.z,k);return finite(h)?h:''}),s.mode===1?'concept':'kinematic']);
 }));
 const a=document.createElement('a');a.download='Codex_NVH_V7.2.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.join(',')).join('\r\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
// Scalable pitch-circle schematic. Angles clockwise from 12 o'clock.
const ink='var(--nv-ink)',grid='var(--nv-grid)',blue='var(--nv-blue)',green='var(--nv-green)',purple='var(--nv-violet)',red='var(--nv-red)';
const svg=(w,h,label,x)=>'<svg class="plate" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+label+'">'+x+'</svg>';
const line=(x,y,X,Y,c=grid,w=1,d='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>';
const circ=(x,y,r,f,c=ink,w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+c+'" fill="'+f+'" stroke-width="'+w+'"/>';
const txt=(x,y,t,c=ink,size=13,anchor='middle')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" font-weight="600" text-anchor="'+anchor+'">'+t+'</text>';
const poly=(pts,c,w=2)=>'<polyline points="'+pts.map(x=>x.join(',')).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round"/>';
function triangle(g){
 const [p,q]=g.p,A=(g.z+p)/2,B=(g.r-q)/2,C=(p+q)/2;
 const cos=(A*A+B*B-C*C)/(2*A*B);
 if(abs(cos)>=1)return '';
 const rev=s.mode===3&&s.mirror,ox=rev?188:92,dir=rev?-1:1;
 const a=Math.acos(cos),b=Math.acos(Math.max(-1,Math.min(1,(A*A+C*C-B*B)/(2*A*C))));
 const scale=Math.min(110/Math.max(A,B),62/Math.max(p/2,q/2,g.z/2)),O=[ox,154],P=[ox,154-A*scale],Q=[ox+dir*B*scale*Math.sin(a),154-B*scale*Math.cos(a)];
 const detail=poly([O,P,Q,O],ink,1.5)+circ(...P,scale*p/2,'var(--nv-triA)',green)+circ(...Q,scale*q/2,'var(--nv-triB)',blue)+circ(...O,scale*g.z/2,'var(--nv-triS)',green);
 return card('피니언 위치각',svg(280,225,'기준원 중심 삼각형',detail+poly([P,O,Q,P],purple,1.4)+txt(P[0]-14*dir,P[1]+4,g.large?'숏':'IP')+txt(Q[0]+15*dir,Q[1]+4,g.large?'롱':'OP')+txt(ox-14*dir,165,'S')+txt(ox+9*dir,134,'α',purple)+txt(ox+10*dir,P[1]+18,'β',purple))+
 '<div class="nvKey"><span>α '+fmt(a*180/pi,1)+'°</span><span>β '+fmt(b*180/pi,1)+'°</span><span>γ '+fmt(180-(a+b)*180/pi,1)+'°</span></div>'+note('공통 횡모듈과 무전위를 가정한 중심각입니다.'));
}
function runs(ns){
 const g=choice,m=abs(g.m),max=Math.max(1,...ns)*Math.max(m,.1)/20*1.08;
 let art='';
 for(let i=0;i<=4;i++){
 const x=112+i*134;
 art+=line(x,14,x,195)+txt(x,214,fmt(max*i/4,0),ink,12);
 }
 ns.forEach((n,i)=>{
 const y=48+i*61;
 art+=txt(99,y+4,fmt(n,0)+' rpm',ink,13,'end')+line(112,y,650,y);
 for(let k=1;k<=3;k++){
 const f=n*m*k/60,x=112+536*f/max,c=[blue,red,green][k-1];
 if(f>0)art+='<g><title>'+k+'× GMF · '+fmt(f)+' Hz</title>'+line(x,y,x,y-25,c,2)+circ(x,y-25,4,c,c)+'</g>';
 }
 });
 return card(g.name+' · 회전수별 주파수 위치',svg(690,245,'세 운전점 치합 주파수',art+txt(380,239,'주파수 Hz'))+note('파랑 1×　빨강 2×　초록 3× · 모든 선의 높이는 동일합니다.'));
}

function gearFace(g){
 const p=positions(g,s.q),is2=g.p.length===2,[ip,op]=g.p;
 const A=g.z+ip,B=g.r-(op||ip),C=ip+(op||0);
 const a=is2?A:(A+B)/2,unit=104/Math.max(g.r,a+ip,g.large||0);
 const cos=is2?(A*A+B*B-C*C)/(2*A*B):1;
 if((is2&&abs(cos)>=1)||!p.ok)return note('배치각 또는 기준원 삼각형을 확인하십시오.');
 const angle=(s.mode===3&&s.mirror?-1:1)*Math.acos(cos),xy=(r,t)=>[150+r*Math.sin(t),139-r*Math.cos(t)];
 const disk=(x,y,r,l,f,c)=>circ(x,y,r,f,c,1.5)+circ(x,y,.84*r,'none',c,.55)+txt(x,y+4,l,c,Math.min(13,r*.74));
 const R=unit*g.r;
 let art=circ(150,139,R+7,'var(--nv-outline)',ink,1.4)+circ(150,139,R,'var(--nv-ring)',ink,1.5);
 for(let j=0;j<g.r;j++)art+=line(...xy(R+1,j*2*pi/g.r),...xy(R+5,j*2*pi/g.r),'#7f95b5',1.3);
 art+=line(16,139,284,139,'#95b0cc',.8,'5 4')+line(150,15,150,263,'#95b0cc',.8,'5 4');
 for(const d of p.a){
 const t=d*pi/180,P=xy(a*unit,t),Q=xy(B*unit,t+angle);
 art+=line(150,139,...P,'#849ab8',1.2,'4 3');
 if(is2)art+=line(...P,...Q,'#8ca2bb',2)+line(150,139,...Q,'#8ca2bb',1,'4 3');
 }
 if(g.large)art+='<g stroke-dasharray="4 3">'+circ(150,139,g.large*unit,'none',purple,2)+'</g>';
 art+=disk(150,139,g.z*unit,'S','var(--nv-sun)','var(--nv-sunInk)');
 for(const [j,d] of p.a.entries()){
 const t=d*pi/180;
 art+=disk(...xy(a*unit,t),unit*ip,is2?(g.large?'숏':'IP'):'P'+(j+1),is2?'var(--nv-ip)':'var(--nv-planet)',is2?'var(--nv-ipInk)':'var(--nv-planetInk)');
 if(is2)art+=disk(...xy(B*unit,t+angle),unit*op,g.large?'롱':'OP','var(--nv-op)','var(--nv-opInk)');
 const [x,y]=xy(125,t);
 art+=txt(x,y+4,fmt(d,d%1?1:0)+'°',ink,11);
 }
 return svg(300,277,'피니언 배치각',art)+
 '<div class="nvKey">'+[['선',g.z],...[...(g.large?[['싱글선',g.large]]:[])],...g.p.map((z,i)=>[g.large?['숏','롱'][i]:is2?['IP','OP'][i]:'피니언',z]),['링',g.r]].map(([k,v])=>'<span>'+k+' <b>'+v+'T</b></span>').join('')+'</div>'+
 note((g.large?'점선 원은 다른 단면의 싱글선입니다. ':'')+'잇수 비례 개념도 · 전위와 치끝 간극 제외');
}
function lever(g){
 // Choose coordinates so the velocities form an affine line through R and C.
 const nodes=[['S',1,g.u,blue],['C',0,g.c,green],['R',(g.p.length===1?-1:1)*g.z/g.r,g.v,red]];
 if(g.large)nodes.push(['S3',-g.z/g.large,g.ls,purple]);
 if(g.large)nodes[0][0]='S4';
 nodes.sort((a,b)=>a[1]-b[1]);
 const y=k=>28+142*(k-nodes[0][1])/(1-nodes[0][1]);
 let a=line(85,22,85,176,ink,3);
 nodes.forEach(([k,r,u,c],i)=>{
 const Y=y(r),label=28+142*i/(nodes.length-1);
 a+=line(92,Y,134,label,'#809bb9',1.3)+circ(85,Y,6,c,'white',1.5)+txt(67,Y+4,k,c,14,'end')+txt(143,label+4,(u*s.rpm>0?'+':'')+fmt(u*s.rpm,1)+' rpm',c,14,'start');
 });
 return svg(295,198,'레버 선도',a);
}
function rail(){
 const g=choice,p=positions(g,s.q);
 return '<div class="nvRail">'+card('기어 파라미터',picker()+gearFace(g)+
 '<div class="nvStatus '+(p.fit?'':'warn')+'">'+(p.fit?'✓　배치 위상 성립':'△　배치 위상 재검토')+'　·　'+g.n+'그룹</div>')+
 card('레버 선도',lever(g)+note('S 선기어　 C 캐리어　 R 링기어'))+(g.p.length===2?triangle(g):'')+'</div>';
}
function stats(){
 const g=choice,f=abs(g.m)*frequency;
 return '<div class="nvStats">'+[['기어비',fmt(ratio)],['출력 rpm',fmt(s.rpm/ratio,1)],['기어 메쉬 Hz',fmt(f,2)],['평균 통과 Hz',fmt(g.n*abs(g.c)*frequency,2)],['입력축 차수',fmt(abs(g.m))],['출력축 차수',fmt(abs(g.m*ratio))]].map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')+'</div>';
}
function localSpectrum(){
 const g=choice,center=abs(g.m)*output;
 if(!center)return card('치합 차수',note('이 세트는 상대 회전이 없어 치합 주파수가 0 Hz입니다.'));
 const list=lines().filter(([i,t])=>i===s.q&&(t==='1× GMF'||/ [+-][123]$/.test(t)));
 const span=Math.max(...list.map(x=>abs(x[2]*output-center)),.01)*1.15;
 const X=u=>345+(u-center)/span*295;
 let a='';
 for(let j=-3;j<=3;j++){
 const u=center+span*j/3;
 a+=line(X(u),26,X(u),157)+txt(X(u),178,fmt(u,2),'var(--muted)',12);
 }
 for(const y of [54,89,124,157])a+=line(40,y,650,y);
 for(const [,t,u] of list){
 const main=t.includes('GMF'),x=X(u*output),y=main?28:57+30*(+t.at(-1)-1),c=main?blue:purple;
 a+='<g><title>'+t+' · '+fmt(u*output)+'차 / '+fmt(u*frequency)+' Hz</title>'+line(x,157,x,y,c,main?2.6:1.6)+circ(x,y,3.7,c,c)+'</g>';
 }
 return card(g.name+' · 1× GMF 주변 측대역',svg(690,204,'측대역 차수 분포',a+txt(345,17,fmt(center)+'차',blue)+txt(345,198,scope+' 차수'))+note('파랑은 중심, 보라는 ±1~3차 변조 후보입니다. 선 높이는 변조 차수를 구분합니다.'));
}
function phaseStrip(){
 const g=choice,p=positions(g,s.q);
 if(!p.fit)return '';
 return card('선기어 하모닉 위상', '<div class="nvStrip">'+seq(5).map(i=>{
 const k=i+1;let a=circ(60,60,48,'var(--nv-tint)',ink,1.4)+circ(60,60,16,'var(--nv-warm)','#a57210')+txt(60,64,'S');
 p.a.forEach((d,j)=>{
 const t=d*pi/180,x=60+33*Math.sin(t),y=60-33*Math.cos(t),u=t*k*g.z,c=Math.cos(u),f=c>.00001?'var(--nv-pos)':c<-.00001?'var(--nv-neg)':'var(--nv-neutral)';
 a+=circ(x,y,Math.min(13,82/p.a.length),f,ink)+line(x,y,x+9*Math.sin(u),y-9*c,ink,1.7);
 });
 return '<div>'+svg(120,120,k+'차 위상',a)+k+'×　'+fmt(p.H(g.z,k),2)+'</div>';
 }).join('')+'</div>'+note('피니언 안의 선은 위상각, 빨강과 초록은 코사인 성분의 양·음입니다. 숫자는 하중 비중을 반영한 |H|입니다.'));
}
// Local mesh compliance under a single harmonic force on group 1.
function compliance(modes,f,z){
 let re=0,im=0;
 for(const {hz,residue} of modes){
 const a=(hz-f)*(hz+f),b=2*z*hz*f,t=residue*1e6/((2*pi)**2*(a*a+b*b));
 re+=t*a;im-=t*b;
 }
 return Math.hypot(re,im);
}
function responseGrid(modes,m,z,h,boosted=true){
 const end=s.relative&&s.cap?Math.min(s.max,60*s.cap/(m*h)):s.max;
 const samples=new Set(seq(361).map(j=>end*j/360));
 function add(f){
 const r=f*60/(m*h);
 if(r>0&&r<=end)samples.add(r);
 }
 for(const {hz} of modes){
 for(const k of [0,-.25,.25,-.5,.5,-1,1,-2,2,-4,4])add(hz*(1+k*z));
 add(hz*Math.sqrt(Math.max(0,1-2*z*z)));
 }
 if(boosted&&s.relative&&s.resOn)for(let i=-24;i<=24;i++)add(s.resHz+s.width*i/6);
 return [...samples].sort((x,y)=>x-y);
}
function systemGain(f){
 if(!s.relative||!s.resOn)return 1;
 return 1+(s.boost-1)/(1+((f-s.resHz)/s.width)**2);
}
// Empirical envelope fitted to the fixed-ring double set. Modal frequencies
// come from modalSolve. Coefficients are dimensionless, not measured damping.
// 29: fit the response shape only. Eigenfrequencies remain those of modalSolve.
function coherentGain(modes,f,q,added){
 let sum=0,i=0,j=0;
 for(const o of modes){
  const weight=o.d?([1.51,3.65][j++]??3.65):([1.51,5.99,8.94][i++]??8.94);
  sum+=weight/(1+abs(1.27*q*(f/o.hz-1.02))**1.579);
 }
 return (1+q/8*(sum+added))**.6953;
}
function modalEnvelope(modes,phase,n,f,h,external,profile){
 const q=s.quality;
 let ip=0,seqMode=0,i=0,j=0;
 for(const o of modes){
  const detune=1.27*q*(f/o.hz-(1-.79/Math.max(4,q*q)));
  const shape=1/(1+abs(detune)**1.579);
  if(o.d)seqMode+=shape*o.mult*([4.046,3.699][j++]??3.699);
  else ip+=shape*([4.16,3.542,3.357][i++]??3.357);
 }
 const a=phase[h-1];
 const excitation=1+(n-1)*a;
 const modal=ip*(1+3.148*a)+seqMode*(1-.838*a);
 const added=external?5.448*(systemGain(f)-1):0;
 if(profile==='coherent'){
  const response=coherentGain(modes,f,q,added);
  return Math.min(n*q,response)*excitation*[1,.222,.080][h-1]/h;
 }
 const gain=(1+q/8*(modal+added))**.6953;
 // 30: provisional second harmonic adjustment from rounded chart label.
 const adjust=profile==='counter'&&h===2?1.55:1;
 return adjust*Math.min(n*q,gain)*excitation*[1,.377,.2703][h-1]/h;
}
function sampleGrid(m,h){
 const end=s.cap?Math.min(s.max,60*s.cap/(m*h)):s.max;
 const start=Math.min(1,end/2);
 const grid=seq(45).map(i=>start+(s.max-start)*i/44).filter(r=>r<=end);
 return grid.length>1?grid:[start,end];
}
function responseModel(){
 if(!choice.m)return null;
 try{
 const hold=s.mode<2?1:combos[s.op][1];
 const modes=modalSolve(choice,modalParams(),hold,choice.p.length===2&&scaledRadius()).groups.filter(a=>a.hz>0);
 const m=abs(choice.m),z=s.relative?1/(2*s.quality):s.damp/100;
 const fitted=s.relative&&s.calibrated;
 const grids=[1,2,3].map(h=>fitted?sampleGrid(m,h):responseGrid(modes,m,z,h));
 const pos=positions(choice,s.q);
 const phase=[1,2,3].map(h=>pos.fit?Math.min(1,(pos.H(choice.z,h)+pos.H(choice.r,h))/2):0);
 const eligible=fitted&&s.phaseFit&&s.mode===3&&s.op===0&&regularGroups(pos);
 const profile=eligible&&choice.n===3&&phase.every(x=>x>1-1e-8)?'coherent':
 eligible&&choice.n===4&&phase[0]<1e-8&&phase[1]>1-1e-8&&phase[2]<1e-8?'counter':'base';
 const factor=(f,h)=>fitted?modalEnvelope(modes,phase,choice.n,f,h,true,profile)/modalEnvelope(modes,phase,choice.n,f,h,false,profile):systemGain(f);
 const scale=(s.torque/100)**.85;
 // Keep a fixed, unboosted 100 N·m reference when the torque or system gain changes.
 const raw=(r,h)=>r>0?(r/1000)**1.6*compliance(modes,r*h*m/60,z):0;
 const weighted=(r,h)=>(r/1000)**1.6*modalEnvelope(modes,phase,choice.n,r*h*m/60,h,true,profile)*s['weight'+h];
 const ref=fitted?(Math.max(...grids.flatMap((grid,j)=>grid.map(r=>weighted(r,j+1))))||1):s.relative?Math.max(...grids.flatMap((_,j)=>responseGrid(modes,m,z,j+1,false).map(r=>raw(r,j+1)))):1;
 if(!finite(ref)||ref<=0)return null;
 const value=(r,h)=>r<=0?0:fitted?weighted(r,h)*scale/ref:s.relative?
 raw(r,h)*scale*systemGain(r*h*m/60)*s['weight'+h]/ref:
 s['force'+h]*compliance(modes,r*h*m/60,z);
 const unit=s.relative?'상대진폭':'µm';
 const describe=(h,r,f,v)=>{
 const o=modes.reduce((a,b)=>abs(a.hz-f)<abs(b.hz-f)?a:b);
 const delta=abs(f-o.hz),band=2*z*o.hz;
 return h+'× GMF · '+fmt(r,1)+' rpm · '+fmt(f,2)+' Hz · '+v.toPrecision(4)+' '+unit+
 ' · 최근접 '+o.title+' '+fmt(o.hz,2)+' Hz · Δ '+fmt(delta,1)+' Hz · 모드 검토폭 ±'+fmt(band,1)+' Hz '+(delta<=band?'이내':'밖')+
 (s.relative&&s.resOn?' · 시스템 '+fmt(s.resHz,1)+' Hz '+(abs(f-s.resHz)<=s.width?'대역 내':'대역 외')+' · 배율 '+fmt(factor(f,h)):'');
 };
 return {modes,m,z,value,factor,hold,scale,unit,describe,grids,fitted,ref,profile,phase,fit:pos.fit};
 }catch{return null}
}
function responseInputs(model){
 const toggle=bar(button('relative',1,'상대진폭',!!s.relative)+button('relative',0,'치합 변위 · V6.0',!s.relative)+button('tab',8,'모달 제원'));
 if(!s.relative)return toggle+bar(input('damp','감쇠비 %')+[1,2,3].map(h=>input('force'+h,h+'× 가진력 N')).join(''))+
 note('그룹 1의 선–첫 피니언 치합에 조화력을 가정한 상대 변위입니다. '+nodesNV[model.hold]+' 고정 · 세트 단독 · 전 모드 동일 감쇠비. 토크·속도 보정과 시스템 증폭을 제외합니다.');
 return toggle+bar(button('calibrated',1,'공통 정규화',!!s.calibrated)+button('calibrated',0,'V6.1 · 고정 기준',!s.calibrated))+
 (model.fitted?bar(button('phaseFit',1,'V6.8 · 위상 보정',!!s.phaseFit)+button('phaseFit',0,'V6.2 · 기본식',!s.phaseFit))+
 note(model.profile==='coherent'?'동위상 · 3그룹 · ㉙ 사진 6점으로 보정한 추정값입니다.':model.profile==='counter'?'교대위상 · 4그룹 · ㉚의 2× 최대 약 0.71은 그래프 판독값입니다. 개별 진폭은 미확인입니다.':'V6.2 기본식을 사용합니다.')+
 note('더블 피니언 사진 기반 추정 · 최대 45개 회전수 표본 · 공진과 가중치 적용 후 1~3차 공통 최대값으로 나눕니다. 기준값 '+model.ref.toPrecision(5)+' · 위상 합 '+(model.fit?model.phase.map(x=>fmt(x,2)).join(' / '):'조립 조건 미충족으로 0 가정')+' · 다른 제원은 미검증입니다.'):'')+
 bar(input('torque','입력 토크 N·m')+input('quality','품질계수 Q')+input('cap','워터폴 상한 Hz · 0 전체')+'토크 배율 ×'+fmt(model.scale)+'　속도 지수 1.6')+
 bar(button('resOn',1,'시스템 공진 켜기',!!s.resOn)+button('resOn',0,'끄기',!s.resOn)+
 input('resHz','중심 Hz')+input('width','반폭 ± Hz')+input('boost',model.fitted?'공진 강도 · 1은 끔':'중심 배율 · 가정'))+
 (s.resOn?note('Lorentzian 증폭 · 중심 교차 회전수　'+[1,2,3].map(h=>h+'× '+fmt(s.resHz*60/(model.m*h),1)+' rpm').join('　')+' · 반폭에서 추가 증폭분이 절반이 됩니다.'):'')+
 '<details><summary>상대진폭 기준과 배수별 가중치</summary>'+bar([1,2,3].map(h=>input('weight'+h,h+'× 가중치')).join(''))+
 note(model.fitted?'속도 지수 1.6, 토크 지수 0.85를 사용합니다. 모드별 경험식에 Lorentzian 성분을 더하고 포화 한도 N×Q를 적용합니다. 공진 강도는 추가항의 크기를 조절합니다. 표본 사이의 좁은 공진은 놓칠 수 있으며 임의 운전점은 표본 최댓값을 넘을 수 있습니다.':'세트 단독 추정값입니다. 모드 합성 응답에 (rpm/1000)^1.6과 (입력 토크/100)^0.85를 적용합니다. 기준 1은 0~'+fmt(s.max,1)+' rpm에서 100 N·m, 공진 끔, 가중치 1일 때 표시 주파수 범위 내 세 배수의 공통 최대 표본입니다. 표시 범위·Q·제원을 바꾸면 기준이 바뀝니다. 감쇠비 1/(2Q), 모드 검토폭 ±고유주파수/Q 및 배수별 가중치는 모델 가정입니다. 원본 진폭과 실차 소음은 별도 검증이 필요합니다.')+'</details>';
}
function responseMissing(){
 return note(choice.m?'모달 해석 입력과 수치 검증을 확인하십시오.':'선택한 세트의 GMF가 0 Hz입니다. 다른 세트를 선택하십시오.');
}
function compareResponse(ns){
 const model=responseModel();
 if(!model)return responseMissing();
 const {m,value,unit,describe}=model;
 const rows=[1,2,3].map(h=>ns.map(n=>value(n,h)));
 const hidden=i=>s['hide'+'ABC'[i]];
 const top=Math.max(0,...rows.flatMap(r=>r.filter((_,i)=>!hidden(i))))||1;
 const cs=[blue,red,green];
 let art='';
 for(let i=0;i<=4;i++){
 const y=205-i*44;
 art+=line(74,y,664,y)+txt(68,y+4,+(top*i/4).toPrecision(3),ink,11,'end');
 }
 rows.forEach((r,j)=>{
 const x=170+j*195;
 art+=txt(x,228,fmt(m*(j+1),2)+'차',ink,12);
 r.forEach((v,i)=>{
 if(hidden(i))return;
 const X=x+(i-1)*22,y=205-v/top*176;
 art+='<g><title>'+'ABC'[i]+' · '+describe(j+1,ns[i],ns[i]*m*(j+1)/60,v)+'</title>'+line(X,205,X,y,cs[i],3)+circ(X,y,4,cs[i],cs[i])+'</g>';
 });
 });
 return card(choice.name+' · 입력축 차수별 응답 비교',responseInputs(model)+
 bar(ns.map((n,i)=>button('hide'+'ABC'[i],hidden(i)?0:1,'ABC'[i]+' · '+fmt(n,1)+' rpm '+(hidden(i)?'숨김':'표시'),!hidden(i))).join(''))+
 (ns.some(n=>n>s.max||s.relative&&s.cap&&n*m/20>s.cap)?note('워터폴 범위를 벗어나는 운전점도 같은 기준으로 계산합니다.'):'')+
 svg(690,250,'운전점별 치합 상대변위',txt(32,15,unit,ink,12)+art)+
 tb(['배수','입력 차수',...['A','B','C'].map(k=>k+' '+unit)],rows.map((r,j)=>[j+1,fmt(m*(j+1)),...r.map(x=>+x.toPrecision(5))]))+
 note('동일 차수의 A·B·C는 좌우로 나누어 표시합니다. 차수는 같아도 회전수에 따라 가진 주파수와 변위가 달라집니다.'));
}
let yaw=.86,pitch=.48,renderWater,drag;
function rotateWater(dx,dy,reset=false){
 clearProbe();
 yaw=reset ? .86:yaw+dx;
 pitch=reset ? .48:Math.max(.09,Math.min(1.42,pitch+dy));
 const el=root.querySelector('.nvWater>svg');
 if(el&&renderWater)el.innerHTML=renderWater();
}
function clearProbe(){
 root.querySelector('.nvProbe')?.remove();
 root.querySelectorAll('.nvFocus').forEach(el=>el.remove());
}
function showProbe(svg,x,y){
 const water=svg.closest('.nvWater'),matrix=svg.getScreenCTM();
 if(!matrix||!renderWater?.tracks)return;
 const id=[...water.querySelectorAll('svg')].indexOf(svg);
 const hits=[];
 // Measure in screen pixels, even when SVG viewBoxes are scaled on a phone.
 for(const t of renderWater.tracks){
  if(id&&t.h!==id)continue;
  const points=id?t.flat:t.space;
  const pos=([u,v])=>new DOMPoint(u,v).matrixTransform(matrix);
  const hit=(pt,r,label='',priority=0)=>{
   const dist=Math.hypot(pt.x-x,pt.y-y);
   if(dist<=(priority?10:24))hits.push({t,r,label,dist,score:dist-priority});
  };
  let a=pos(points[0]);
  hit(a,t.curve[0][0]);
  for(let i=1;i<points.length;i++){
   const b=pos(points[i]),dx=b.x-a.x,dy=b.y-a.y;
   const u=Math.min(1,Math.max(0,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
   const start=t.curve[i-1][0],end=t.curve[i][0];
   hit({x:a.x+u*dx,y:a.y+u*dy},start+(end-start)*u);
   a=b;
  }
  for(const [r,label] of (id?t.runs:t.crossings))hit(pos(t.project(r,id)),r,label,7);
  hit(pos(t.project(t.peak,id)),t.peak,'표본 최대',5);
 }
 clearProbe();
 const best=hits.sort((a,b)=>a.score-b.score||a.dist-b.dist)[0];
 if(!best)return;
 const {t,r,label}=best,{h,model}=t,{m,modes,z,value,unit}=model;
 const f=r*h*m/60,v=value(r,h);
 const o=modes.reduce((a,b)=>abs(a.hz-f)<=abs(b.hz-f)?a:b);
 const delta=abs(f-o.hz),band=2*z*o.hz,near=delta<=band;
 const plots=water.querySelectorAll('svg');
 for(const i of [0,h]){
  const chart=plots[i],scale=chart.getScreenCTM().a;
  const at=t.project(r,i);
  chart.insertAdjacentHTML('beforeend','<g class="nvFocus" pointer-events="none">'+
   circ(...at,8/scale,'none','var(--ink)',2/scale)+circ(...at,5/scale,t.color,'var(--panel)',2/scale)+'</g>');
 }
 const box=document.createElement('aside');
 box.className='nvProbe';box.setAttribute('aria-live','polite');
 const reason=o.d?'피니언 사이의 위상차로 생기는 순차위상 가진과 사이드밴드를 확인하세요.':
 '여러 피니언의 치합력이 같은 위상으로 더해지는지 확인하세요.';
 box.innerHTML='<button type="button" aria-label="상세정보 닫기">✕</button><strong>'+h+'× GMF · '+(label||'곡선 선택점')+'</strong>'+
  '<div>'+fmt(r,1)+' rpm　'+fmt(f,2)+' Hz</div><div>'+(unit==='µm'?'치합 변위':'상대진폭')+'　<b>'+Number(v.toPrecision(5))+(unit==='µm'?' µm':'')+'</b></div>'+
  '<hr><b class="'+(near?'nvNear':'')+'">'+(near?'공진 검토폭 이내':'최근접 모드 검토폭 밖')+'</b>'+
  '<div>'+o.title+' ('+(o.d?'SEQ':'IP')+') · '+fmt(o.hz,2)+' Hz</div>'+
  '<div>편차 '+fmt(delta,2)+' Hz　검토폭 ±'+fmt(band,2)+' Hz</div>'+
  (s.relative&&s.resOn?'<div>시스템 '+fmt(s.resHz,1)+' Hz · '+(abs(f-s.resHz)<=s.width?'대역 내':'대역 밖')+' · '+fmt(model.factor(f,h),2)+'배</div>':'')+
  (near?'<p>'+reason+' 주파수 근접만으로 공진이 확정되지는 않습니다.</p>':'');
 box.querySelector('button').onclick=clearProbe;
 root.appendChild(box);
 const w=box.offsetWidth,bh=box.offsetHeight;
 box.style.left=Math.max(8,Math.min(innerWidth-w-8,x+18+w<innerWidth?x+18:x-w-18))+'px';
 const rect=svg.getBoundingClientRect();
 const above=y>bh+28&&(y<rect.top+rect.height/2||y+bh+28>innerHeight);
 box.style.top=Math.max(8,Math.min(innerHeight-bh-8,above?y-bh-20:y+20))+'px';
}
root.addEventListener('pointerdown',e=>{
 const el=e.target.closest('.nvWater svg');
 if(!el||e.button!==0||!e.isPrimary)return;
 el.setPointerCapture(e.pointerId);
 drag={el,x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};
});
root.addEventListener('pointermove',e=>{
 if(drag?.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)<7)return;
 drag.moved=true;
 if(drag.el.matches('.nvWater>svg'))rotateWater(dx*.009,-dy*.007);
 drag.x=e.clientX;drag.y=e.clientY;
});
root.addEventListener('pointerup',e=>{
 if(drag?.id!==e.pointerId)return;
 const d=drag;drag=null;
 if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)showProbe(d.el,e.clientX,e.clientY);
});
for(const event of ['lostpointercapture','pointercancel'])root.addEventListener(event,e=>{
 if(drag?.id===e.pointerId)drag=null;
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')clearProbe()});
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('.nvProbe,.nvWater'))clearProbe();
});
document.querySelector('.wrap').addEventListener('scroll',()=>{if(root.querySelector('.nvProbe'))clearProbe()},{passive:true});
window.addEventListener('resize',clearProbe);
function waterfall(){
 const model=responseModel();
 if(!model)return responseMissing();
 const {modes,m,z,value}=model,limit=m*s.max/60;
 const {unit,describe,grids}=model;
 const endHz=s.relative&&s.cap?Math.min(3*limit,s.cap):3*limit;
 const curves=grids.map((grid,j)=>grid.map(r=>[r,r*m*(j+1)/60,value(r,j+1)]));
 const peaks=curves.map(c=>c.reduce((a,b)=>a[2]>=b[2]?a:b));
 const max=Math.max(...peaks.map(p=>p[2]),...[s.rpm,s.r2,s.r3].flatMap(r=>curves.map((c,j)=>r<=c.at(-1)[0]?value(r,j+1):0)))||1;
 let plots='';
 renderWater=()=>{
 renderWater.tracks=[];
 plots='';
 const xy=(f,r,v=0)=>{
 const x=(f/(endHz)-.5)*335,y=(r/s.max-.5)*371;
 return [307-x*Math.cos(yaw)+y*Math.sin(yaw),177-(x*Math.sin(yaw)+y*Math.cos(yaw))*Math.sin(pitch)*.55-(v/max-.5)*135*Math.cos(pitch)];
 };
 let a='';
 for(let i=0;i<=4;i++){
 const r=s.max*i/4,f=endHz*i/4;
 a+=line(...xy(f,0),...xy(f,s.max))+line(...xy(0,r),...xy(endHz,r));
 const [x,y]=xy(0,r),[u,v]=xy(f,0);
 a+=txt(x+10,y+16,fmt(r,0),ink,12);
 if(i)a+=txt(u-6,v+17,fmt(f,0),ink,12);
 }
 a+=line(...xy(0,0),...xy(0,0,max),ink,1.4)+txt(...xy(0,0,max*1.07),(+max.toPrecision(3))+ ' '+unit,ink,12)+txt(...xy(endHz*.55,0,max*.16),'Hz')+txt(...xy(0,s.max*.55,max*.16),'rpm');
 if(s.relative&&s.resOn&&s.resHz<=endHz)a+=line(...xy(s.resHz,0),...xy(s.resHz,s.max),red,2,'6 3')+txt(...xy(s.resHz,s.max,max*.08),fmt(s.resHz,1)+' Hz',red,12);
 for(const {hz,title} of modes)if(hz<=endHz)a+='<g><title>'+title+' · '+fmt(hz,2)+' Hz</title>'+line(...xy(hz,0),...xy(hz,s.max),'#c58430',1.5,'5 4')+'</g>';
 for(const h of [3,2,1]){
 const c=[blue,red,green][h-1],curve=curves[h-1],pts=curve.map(([r,f,v])=>xy(f,r,v));
 const area=(p,end)=>'<polygon points="'+p.concat(end).map(t=>t.join(',')).join(' ')+'" fill="'+c+'" opacity=".12"/>'+poly(p,c,2.3);
 a+=area(pts,[xy(curve.at(-1)[1],curve.at(-1)[0]),xy(0,0)]);
 for(const [r,f,v] of curve.filter((_,i)=>i%16===0))a+=line(...xy(f,r),...xy(f,r,v),c,.6);
 for(const {hz,title} of modes)if(hz<=Math.min(endHz,h*limit)){
 const r=hz*60/(m*h);
 a+='<g><title>'+describe(h,r,hz,value(r,h))+'</title>'+circ(...xy(hz,r,value(r,h)),3,'var(--panel)',c,1.5)+'</g>';
 }
 for(const [r,f,v] of curve.filter(([r,f],i)=>model.fitted||i%4===0||s.resOn&&abs(f-s.resHz)<.001)){
 const label=describe(h,r,f,v);
 a+='<g><title>'+label+'</title>'+circ(...xy(f,r,v),5,'transparent','none')+'</g>';
 }
 const path=curve.map(([r,f,v])=>[17+228*r/s.max,81-60*v/max]);
 const project=(r,flat)=>flat?[17+228*r/s.max,81-60*value(r,h)/max]:xy(r*h*m/60,r,value(r,h));
 const crossings=modes.filter(o=>o.hz<=Math.min(endHz,h*limit)).map(o=>[o.hz*60/(m*h),'모드 교차점']);
 const runs=[s.rpm,s.r2,s.r3].map((r,i)=>[r,'운전점 '+'ABC'[i]]).filter(([r],i)=>!s['hide'+'ABC'[i]]&&r<=curve.at(-1)[0]);
 renderWater.tracks.push({h,model,curve,color:c,space:pts,flat:path,project,crossings,runs,peak:peaks[h-1][0]});
 const hover=curve.map(([r,f,v],i)=>{
 if(!model.fitted&&i%4&&i!==curve.length-1&&abs(f-s.resHz)>.001)return '';
 return '<g><title>'+describe(h,r,f,v)+'</title>'+circ(...path[i],5,'transparent','none')+'</g>';
 }).join('');
 const marks=[s.rpm,s.r2,s.r3].map((r,i)=>{
 if(s['hide'+'ABC'[i]]||r>curve.at(-1)[0])return '';
 const f=r*h*m/60,v=value(r,h),x=17+228*r/s.max,y=81-60*v/max;
 return '<g><title>'+'ABC'[i]+' · '+describe(h,r,f,v)+'</title>'+circ(x,y,2.5,[blue,red,green][i],'var(--panel)',1)+'</g>';
 }).join('');
 plots=svg(262,101,h+'배 응답',txt(17,14,h+'× GMF',c,12,'start')+txt(245,14,(+peaks[h-1][2].toPrecision(4))+ ' '+unit,c,12,'end')+line(17,81,245,81)+line(17,21,17,81)+area(path,[[path.at(-1)[0],81],[17,81]])+txt(17,96,'0',ink,11)+txt(245,96,fmt(s.max,0)+' rpm',ink,11,'end')+hover+marks)+plots;
 }
 return a;
 };
 const a=renderWater();
 return card('3D 워터폴 · '+choice.name+' · 모드 합성',responseInputs(model)+
 bar('곡선 터치 · 상세정보　드래그 · 회전 '+['왼쪽','오른쪽','위','아래','시점 복원'].map((t,i)=>button('orbit',i,t)).join(''))+
 '<div class="nvWater">'+svg(615,354,'주파수·회전수·치합 변위',a)+'<div>'+plots+'</div></div>'+
 bar(button('toCompare',6,'RPM 비교 · A/B/C 설정')+' 배수별 곡선의 색 점은 A·B·C 운전점입니다.')+
 note('금색 점선은 모달 해석의 고유주파수, 원은 교차점입니다. 세 그래프는 같은 진폭 축을 사용합니다. 최대값은 표시 구간의 표본 기준입니다.')+
 tb(['GMF','최대 응답 rpm','Hz',unit],peaks.map(([r,f,v],j)=>[j+1,v?fmt(r,1):'—',v?fmt(f,2):'—',+v.toPrecision(5)])))+
 card('모드별 교차 회전수 · rpm',tb(['모드','고유 Hz','1×','2×','3×','단독 응답 µm/N'],modes.map(o=>[o.title,fmt(o.hz,2),...[1,2,3].map(h=>o.hz<=Math.min(endHz,limit*h)?fmt(o.hz*60/(m*h),1):'—'),+compliance([o],o.hz,z).toPrecision(4)]))+
 note('단독 응답은 해당 모드의 고유주파수에서 구한 변위입니다. V6.8 상대진폭은 모드별 경험식을 사용합니다. 교차점과 최대 응답점은 다를 수 있습니다. 수동 기준 Hz는 아래 Campbell 도표에만 적용합니다.'));
}
// Per-set torsional model. Identical planet trains allow exact block reduction.
const modalFields={
 ksp:['선–IP 강성 MN/m',11],krp:['링–피니언 강성 MN/m',11],kpp:['IP–OP 강성 MN/m',11],
 rp:['피니언 등가 반경 mm',17],jp:['피니언 J kg·cm²',.3],js:['선 J kg·cm²',.5],
 jr:['링 J kg·cm²',30],jc:['캐리어 J kg·cm²',25],mp:['피니언 질량 g',80],rc:['공전 반경 mm',39],
 jl:['추가 선 J kg·cm²',.5],kl:['추가 선–롱 강성 MN/m',11]};
const modalValid=x=>finite(x)&&x>=.0001&&x<=1e5;
function scaledRadius(){return s.modal[s.mode+"_"+s.q]?.rad===1}
function referenceModel(){
 return s.mode>=2&&combos[s.op][1]===1&&s.modal[s.mode+'_'+s.q]?.old!==1;
}
function modalParams(){
 const v=s.modal[s.mode+'_'+s.q]||{};
 const b=Object.fromEntries(Object.entries(modalFields).map(([k,[,d]])=>[k,modalValid(v[k])?v[k]:d]));
 b.ref=referenceModel();
 if(b.ref)b.kpp=(b.ksp+b.krp)/2;
 return b;
}
function eigenBlock(mass,springs,free){
 const n=mass.length;
 const matrix=fn=>seq(n).map(i=>seq(n).map(j=>fn(i,j)));
 const K=matrix((i,j)=>springs.reduce((u,[k,b])=>u+k*b[i]*b[j],0));
 const a=matrix((i,j)=>K[i][j]/Math.sqrt(mass[i]*mass[j])),v=matrix((i,j)=>+(i===j));
 const scale=Math.max(...a.map((r,i)=>r[i]));
 for(let iter=0;iter<100*n*n;iter++){
 let p=0,q=0,max=0;
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(abs(a[i][j])>max){max=abs(a[i][j]);p=i;q=j}
 if(max<=scale*1e-14)break;
 const r=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]),c=Math.cos(r),t=Math.sin(r);
 const rotate=b=>{const x=b[p],y=b[q];b[p]=c*x-t*y;b[q]=t*x+c*y};
 a.forEach(rotate);v.forEach(rotate);
 for(let i=0;i<n;i++){const x=a[p][i],y=a[q][i];a[p][i]=c*x-t*y;a[q][i]=t*x+c*y}
 a[p][q]=a[q][p]=0;
 }
 const modes=seq(n).sort((i,j)=>a[i][i]-a[j][j]).map((i,l)=>{
 const raw=a[i][i],zero=free&&l===0;
 if(!finite(raw)||(zero?abs(raw)>scale*1e-10:raw<=scale*1e-12))throw Error('singular');
 const lambda=zero?0:raw,x=v.map((r,j)=>r[i]/Math.sqrt(mass[j]));
 const err=Math.hypot(...K.map((r,j)=>(r.reduce((u,b,k)=>u+b*x[k],0)-lambda*mass[j]*x[j])/Math.sqrt(mass[j])))/(zero?scale:lambda);
 if(!finite(err)||err>1e-6)throw Error('residual');
 return {hz:Math.sqrt(lambda)/(2*pi),x,err};
 });
 return {mass,K,modes};
}
function modalSolve(g,b,hold,scaled){
 const n=g.n,L=g.p.length,rootN=Math.sqrt(n),r=b.rp/1000;
 const labels=['선','링','캐리어',...(g.large?['추가 선']:[])],h=labels.length;
 // Inferred carrier coupling for isolated fixed-ring sets only.
 const ref=b.ref&&hold===1&&!g.large, ratio=g.p.at(-1)/g.p[0];
 const orbit=ref&&L===2?1+ratio:L;
 const inertia=[b.js*1e-4,b.jr*1e-4,b.jc*1e-4+n*orbit*b.mp*.001*(b.rc*.001)**2,b.jl*1e-4].slice(0,h);
 const central=seq(h).filter(i=>i!==hold),pin=seq(L).map(()=>b.jp*1e-4);
 const chains=[];
 function mesh(k,terms){
 const u=seq(h+L).map(()=>0);
 for(const [i,x] of terms){u[i]+=x;u[2]-=x}
 chains.push([k*1e6,u]);
 }
 const last=h+L-1,R=scaled&&!ref?r*g.p.at(-1)/g.p[0]:r;
 mesh(b.ksp,[[0,r*g.z/g.p[0]],[h,r]]);
 mesh(b.krp,[[1,R*g.r/g.p.at(-1)],[last,-R]]);
 if(L===2)mesh(b.kpp,[[h,r],[last,R]]);
 if(g.large)mesh(b.kl,[[3,R*g.large/g.p.at(-1)],[last,R]]);
 if(ref){
 const arm=L===1?r*(1+g.z/g.p[0]):b.rc*.001;
 chains[0][1][2]=-(arm+r);
 chains[1][1][2]=-(arm-r*ratio);
 if(L===2)chains[2][1][2]=-r*(1+ratio);
 }
 const common=eigenBlock([...central.map(i=>inertia[i]),...pin],chains.map(([k,u])=>[k,[...central.map(i=>rootN*u[i]),...u.slice(h)]]),true);
 const diff=n>1?eigenBlock(pin,chains.map(([k,u])=>[k,u.slice(h)]),false):null;
 const groups=[common,diff].flatMap((block,d)=>block?block.modes.map((a,j)=>{
 const center=labels.map((_,i)=>d||hold===i?0:a.x[central.indexOf(i)]);
 const spin=a.x.slice(-L).map(x=>x/rootN),max=Math.max(...[...center,...spin].map(abs));
 // Absolute projection on the first local mesh. The differential projector has diagonal 1−1/N.
 const projection=chains[0][1].reduce((u,k,i)=>u+k*(i<h?center[i]:spin[i-h]),0);
 const residue=projection**2*(d?n-1:1);
 return {...a,residue,center:center.map(x=>x/max),spin:spin.map(x=>x/max),d,mult:d?n-1:1,title:d?'순차위상 '+(j+1):j?'동위상 '+j:'강체 운동'};
 }):[]).sort((a,b)=>a.hz-b.hz);
 return {common,diff,groups,labels};
}
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,rate=1,gain=1,clock=0,frame;
function modePic(g,a,wave){
 const n=g.n,dual=g.p.length===2;
 const shift=dual?(shape(g.z,g.r,...g.p).alpha||pi/n)*(s.mode===3&&s.mirror?-1:1):0;
 const shade=a.d?'#249c76':'#bb4758';
 let art=circ(90,90,83,a.hz?shade:'none',ink,2).replace('<circle','<circle fill-opacity=".36"');
 function wheel(t,R,r,u,phase,l){
 const x=90+R*Math.sin(t),y=90-R*Math.cos(t);
 const attr=a.hz?' data-motion="'+[x,y,u,phase,t,R].join(',')+'"':'';
 return circ(x,y,r,'#fff','#455568')+'<g'+attr+' transform="translate('+x+' '+y+')">'+
 circ(0,0,r,R?(dual?(l?'#df565b':'#39a775'):(a.hz?'#df565b':'#e6ebef')):'#f8c451','#613e42',1.4)+line(0,0,0,-r*.92,'#592a31',2)+'</g>';
 }
 art+=wheel(0,0,dual?19:21,a.center[0],0)+txt(90,96,'S','#542f16',13);
 for(let j=0;j<n;j++)a.spin.forEach((u,l)=>{
 const t=j*2*pi/n+l*shift;
 art+=wheel(t,dual?(l?64:41):52,Math.min(dual?16:26,110/n),u,a.d?2*pi*j*wave/n:0,l);
 });
 return svg(180,180,a.title,art);
}
function animateModes(){
 cancelAnimationFrame(frame);
 const parts=[...root.querySelectorAll('[data-motion]')].map(el=>[el,...el.dataset.motion.split(',').map(Number)]);
 if(!parts.length)return;
 let last=performance.now();
 function tick(now){
 if(!parts[0][0].isConnected)return;
 if(playing)clock=(clock+Math.min(80,now-last)*rate*2*pi/2250)%(2*pi);
 last=now;
 if(root.getClientRects().length)for(const [el,x,y,u,phase,t,R] of parts){
 const d=gain*u*Math.sin(clock+phase),offset=R?d*8:0;
 el.setAttribute('transform','translate('+(x+offset*Math.cos(t))+' '+(y+offset*Math.sin(t))+') rotate('+(t*180/pi+52*d)+')');
 }
 if(playing)frame=requestAnimationFrame(tick);
 }
 tick(last);
}
function modal(){
 const g=choice,b=modalParams(),hold=s.mode<2?1:combos[s.op][1],dual=g.p.length===2;
 const keys=Object.keys(modalFields).filter(k=>(dual&&!b.ref||k!=='kpp')&&(g.large||!['jl','kl'].includes(k)));
 const form=card(g.name+' · 비틀림 모달 해석',bar((s.mode>=2&&hold===1?button('old',0,'사진 대조 모델',b.ref)+button('old',1,'V5.9 모델',!b.ref):'')+(dual&&!b.ref?button('scaleR',0,'등가 반경 동일',!scaledRadius())+button('scaleR',1,'잇수 비례 반경',!!scaledRadius()):'')+button('modalReset',0,'이 세트 초기화'))+
 '<div class="nvMass">'+keys.map(k=>input(k,modalFields[k][0],b[k])).join('')+'</div>'+
 note(b.ref?'링 고정 · 사진 대조용 추정식입니다. '+(dual?'IP–OP 강성은 양쪽 강성의 평균 '+fmt(b.kpp,2)+' MN/m입니다. 공전 관성의 OP 질량계수는 OP/IP 잇수비입니다.':'선 기준 피치 중심거리를 강성에 사용합니다. 공전 반경 입력은 관성에 적용합니다.')+' 실제 설계 적용 전 별도 검증이 필요합니다.':(s.mode<2?'세트 단독 · 링 고정 가정입니다. 변속기 전체의 축·클러치 결합과 단수별 경계 조건은 제외합니다.':nodesNV[hold]+' 고정 · 나머지 축은 자유입니다.')+' 입력은 세트별 예시값입니다. Jc는 피니언 공전 관성을 제외하고 각 피니언에 동일한 J와 질량을 적용합니다. '+(dual?'IP–OP 강성은 가정값입니다. 잇수 비례 선택 시 OP 반경 = IP 반경 × OP 잇수 / IP 잇수입니다.':'싱글은 선–피니언과 링–피니언 강성을 사용합니다.')));
 if(!Number.isInteger(g.n)||g.n<1||g.n>12||![g.z,g.r,...g.p].every(x=>finite(x)&&x>0))return form+note('그룹 수와 잇수를 확인하십시오.');
 let solution;
 try{solution=modalSolve(g,b,hold,dual&&scaledRadius())}catch{return form+note('고유값 검증에 실패했습니다. 관성·반경·강성 값과 단위를 확인하십시오.')}
 const {groups,labels,common,diff}=solution,wave=Math.max(1,Math.min(s.wave,g.n-1)),pos=positions(g,s.q);
 const regular=pos.a.every((x,i)=>abs(((x-pos.a[0]+360)%360)-i*360/g.n)<1e-6);
 const phases=seq(g.n).map(i=>fmt((i*360*wave/g.n)%360,1)+'°').join(' / ');
 const refCase=s.mode>=2&&hold===1&&!g.large&&[g.z,...g.p,g.r,g.n].join()===(dual?'29,23,25,89,3':'28,33,95,3')&&keys.every(k=>b[k]===modalFields[k][1])&&(b.ref||!dual||!scaledRadius());
 const refHz=dual?[0,988.53,1638.34,2443.89,2837.69,3564]:[0,1255.91,2316.97,2830.94];
 const namesP=dual?['IP','OP']:['P'];
 const matrix=(block,names)=>tb(['자유도','M 대각 kg·m²',...names.map(x=>'K · '+x)],names.map((t,i)=>[t,block.mass[i].toExponential(4),...block.K[i].map(x=>fmt(x,3))]));
 return form+card('고유진동수와 위상 패턴 · '+groups.reduce((u,a)=>u+a.mult,0)+' 자유도',
 note('등간격·동일 물성·무감쇠 선형 모델입니다. '+(!regular||!pos.fit?'현재 배치를 이상화했습니다. 조립 조건을 확인하십시오. ':'')+'강체 운동은 치합 변형이 없는 0 Hz 모드입니다. 순차위상은 같은 고유값을 갖는 부분공간의 대표 파형입니다.')+
 (diff?bar(seq(g.n-1).map(i=>button('wave',i+1,'m = '+(i+1),i+1===wave)).join('')):'')+
 bar(button('play',0,playing?'일시정지':'재생',playing)+[.5,1,2].map(x=>button('rate',x,'속도 '+x+'×',rate===x)).join('')+[.5,1,1.5].map(x=>button('gain',x,'변위 '+x+'×',gain===x)).join(''))+
 '<div class="nvModes" style="--count:'+groups.length+'">'+groups.map((a,i)=>'<article><strong>'+fmt(a.hz,2)+' Hz</strong>'+modePic(g,a,wave)+'<b>'+a.title+'</b><small>중복도 '+a.mult+'</small></article>').join('')+'</div>'+
 note((dual?'IP는 녹색, OP는 적색입니다. ':'')+'강체는 정지하고 동위상은 적색, 순차위상은 녹색 배경입니다. 흰 원은 기준 위치입니다. 고유벡터를 과장한 개념도이며 1×에서 한 주기는 2.25초입니다. '+(diff?'순차위상 대표각은 '+phases+'입니다.':''))+
 tb(['모드','Hz','중복도',...labels,...namesP,'Campbell'],groups.map((a,i)=>[a.title,fmt(a.hz,2),a.mult,...a.center.concat(a.spin).map(x=>fmt(x)),a.hz?button('modalCamp',i,'교차 검토'):'—']))+
 note('피니언 값은 첫 번째 그룹 기준입니다. 최대 절대 각변위를 1로 정규화합니다. 고유벡터 전체의 부호는 임의입니다. 교차 검토를 누르면 해당 주파수를 Campbell 시트에 복사합니다. 제원을 변경하면 다시 선택하십시오.'))+
 (refCase?card('사진 예제 대조 · 근삿값',tb(['모드','사진 Hz','계산 Hz','차이 %'],groups.slice(1).map((a,j)=>[a.title,refHz[j+1],fmt(a.hz,2),fmt(100*(a.hz/refHz[j+1]-1),2)]))+note('원본의 질량·강성 행렬은 미확인입니다. 사진 판독값을 계산에 사용하지 않습니다.')):'')+
 card('행렬 및 수치 검증','<details><summary>최대 정규화 잔차 '+Math.max(...groups.map(a=>a.err)).toExponential(2)+' · 축소 행렬 보기</summary>'+note('K 단위 N·m/rad. 동일 위상 좌표는 피니언 각변위 합을 √N으로 나눕니다. 순차위상 블록은 N−1회 반복됩니다.')+matrix(common,[...labels.filter((_,i)=>i!==hold),...namesP])+(diff?matrix(diff,namesP):'')+'</details>');
}
function exportReport(){
 const saved=renderWater,doc=document.createElement('main');
 doc.id='nvLab';
 try{
 const model=responseModel(),g=choice;
 const sampling=model?.fitted?(s.phaseFit?'V6.8 공통 정규화':'V6.2 기본식'):s.relative?'V6.1 고정 기준':'치합 변위';
 const config=names[s.mode]+' · D'+(s.d+1)+' · '+g.name+' · '+teeth(g)+' · N='+g.n;
 const setup=bar(config+'　'+fmt(s.rpm,1)+' rpm　'+fmt(s.torque,1)+' N·m　'+sampling)+
 note('상한 '+s.max+' rpm · '+(s.relative&&s.cap?s.cap+' Hz':'주파수 제한 없음')+' · 시스템 공진 '+(s.relative&&s.resOn?s.resHz+' ± '+s.width+' Hz':'꺼짐'));
 const samples=model?card('워터폴 표본 · 토크 반영 후',tb(['배수','rpm','Hz',model.unit],model.grids.flatMap((grid,j)=>grid.map(r=>[j+1,fmt(r,2),fmt(r*model.m*(j+1)/60,2),fmt(model.value(r,j+1),6)])))):'';
 doc.innerHTML='<h1>유성기어 NVH 분석 보고서 · V7.2</h1>'+setup+stats()+(s.mode===3?doubleGuide(choice,positions(choice,s.q),s.mirror?-1:1):'')+kine()+geometry()+phase()+side()+modal()+waterfall()+tracking()+samples+
 note('설계 검토용 추정입니다. 실제 진동과 소음 수준을 판단하려면 계측 자료가 필요합니다.');
 }finally{renderWater=saved}
 doc.querySelectorAll('button').forEach(b=>b.replaceWith(b.getAttribute('aria-pressed')==='true'?b.textContent:''));
 doc.querySelectorAll('input').forEach(e=>e.replaceWith(' '+e.value+' '));
 doc.querySelectorAll('details').forEach(e=>e.open=true);
 const css=[...document.querySelectorAll('style')].find(e=>e.textContent.includes('#nvLab .nvHead'))?.textContent||'';
 const html='<!doctype html><html lang="ko"><meta charset="utf-8"><title>NVH V7.2</title><style>'+css+
 'body{margin:4% auto;width:92%;max-width:1050px;font-family:system-ui;--ink:#183451;--line:#cedae3;--panel:white;--muted:#486077}#nvLab .nvBands .nvScroll,#nvLab .nvScroll{max-height:none;overflow:visible}#nvLab .nvBands th{position:static}#nvLab table{width:100%;min-width:0;font-size:11px}#nvLab th,#nvLab td{white-space:normal;overflow-wrap:anywhere;padding:4px}#nvLab svg{max-width:100%;break-inside:avoid}tr,article{break-inside:avoid}h3{break-after:avoid}thead{display:table-header-group}@media print{@page{size:A4;margin:12mm}body{width:100%;margin:0}#nvLab section{padding:6px}#nvLab .nvPair{display:block}}</style>'+doc.outerHTML+'</html>';
 const a=document.createElement('a');
 a.download='Codex_NVH_V7.2_Report.html';
 a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function draw(){
 cancelAnimationFrame(frame);renderWater=null;drag=null;
 src=window.nvSource();all=model(src);
 if(!all[s.d])s.d=0;
 row=all[s.d];frequency=s.rpm/60;ratio=row?.ratio;output=s.output?abs(ratio):1;scope=s.output?'출력축':'입력축';
 pg=row?.sets.filter(g=>!g.ext)||[];if(!pg[s.q])s.q=0;choice=pg[s.q];
 const v=src.fwd.plans[src.fwd.active].values;
 const header='<div class="nvHead"><div><small>CODEX　 /　 NVH　 V7.2</small><h2>유성기어 시스템 NVH 분석</h2></div>'+bar(names.map((t,i)=>button('mode',i,t,i===s.mode)).join(''))+'</div>';
 let html=header+(restoreWarning?'<p role="alert">저장본에 유효하지 않은 위상 설정이 있어 해당 그룹에 등간격과 균등 분담을 적용했습니다.</p>':'')+'<nav>'+tabs.map((t,i)=>button('tab',i,t,i===s.tab)).join('')+'</nav>'+specs();
 if(!row){root.innerHTML=html+note('잇수 1~500, 링 > 선 및 외측 피니언, 그룹 수 1~12의 정수를 입력하십시오.');return}
 const p=row.sets.find(g=>g.name==='P–M'),p3=p&&abs(p.u);
 html+=bar(all.map((_,j)=>button('d',j,'D'+(j+1),s.d===j)).join('')+input('rpm','입력 A rpm')+button('csv',0,'CSV ↓')+button('report',0,'NVH 보고서 ↓')+(p3&&v.n?button('p3',0,'P3 '+v.n+' rpm 적용'):''));
 if(s.mode===1)html+=note('전륜 '+plan()+'안 · 컨셉 검토용 가정 포함　|　M = 4속 출력 · T = O　|　P3 '+fmt(p3*s.rpm,1)+' rpm'+(p3&&v.max&&p3*s.rpm>v.max?' · <b>P3 상한 초과</b>':'')+'　|　'+['P–M','M–T','O–D'].filter(t=>!row.sets.some(g=>g.name===t)).map(t=>t+' 미평가').join(' · ')+'　메인 4속에서 잇수와 A/B/C안을 변경합니다.');
 if(s.mode===3&&s.tab===2)html+=phaseGuide(photoIndex);
 if(s.mode===3&&[0,1,2].includes(s.tab)){
   const pos=positions(choice,s.q),sign=s.mirror?-1:1;
   html+=assemblyReview(choice,pos,sign);
   if(s.tab!==2)html+=doubleGuide(choice,pos,sign);
 }
 html+='<div class="nvWorkspace'+(s.tab===0?'':' nvCompact')+'">'+rail()+'<div class="nvResults">'+stats();
 root.innerHTML=html+[kine,geometry,phase,side,spectrum,camp,tracking,compare,modal][s.tab]()+note('이론 계산 · 출력축은 변속기 출력 기준입니다. CSV에는 현 모델의 전 단수 계산값을 저장합니다.')+'</div></div>';
 if(s.tab===8)animateModes();
}
root.addEventListener('click',e=>{
 const {key,v}=e.target.dataset;if(!key)return;
 if(['phaseFit','calibrated','relative','resOn','hideA','hideB','hideC'].includes(key)){s[key]=+v;draw();return}
 if(key==='photo'){photoIndex=+v;draw();return}
 if(key==='report'){exportReport();return}
 if(key==='toCompare'){s.tab=6;draw();return}
 if(key==='orbit'){rotateWater(...[[-.22,0],[.22,0],[0,.14],[0,-.14],[0,0,true]][+v]);return}
 if(key==='play'||key==='rate'||key==='gain'){
 if(key==='play')playing=!playing;
 if(key==='rate')rate=+v;
 if(key==='gain')gain=+v;
 draw();return;
 }
 if(key==='modalCamp'){
 const result=modalSolve(choice,modalParams(),s.mode<2?1:combos[s.op][1],choice.p.length===2&&scaledRadius());
 s.fn=result.groups[+v].hz;s.tab=5;draw();return;
 }
 if(key==='modalReset'){delete s.modal[s.mode+'_'+s.q];s.wave=1;draw();return}
 if(key==='old'){(s.modal[s.mode+'_'+s.q]??={}).old=+v;draw();return}
 if(key==='scaleR'){(s.modal[s.mode+'_'+s.q]??={}).rad=+v;draw();return}
 if(key==='wave'){s[key]=+v;draw();return}
 if(key==='csv')return csv();
 if(key==='mirror'){s.mirror=+v;draw();return}
 if(key==='opTeeth'){s.double[2]=+v;draw();return}
 if(key==='pin')base[s.mode]=snapshot();
 else if(key==='reset')delete s.edits[positions(choice,s.q).key];
 else if(key==='p3'){const g=row.sets.find(g=>g.name==='P–M');s.rpm=src.fwd.plans[src.fwd.active].values.n/abs(g.u)}
 else if(['d','mode','q','tab','output'].includes(key)){s[key]=+v;if(key==='mode')s.d=s.q=0}
 draw();
});
root.addEventListener('change',e=>{
 if(e.target.matches('[data-op]')){s.op=Number(e.target.value);draw();return}
 const k=e.target.dataset.in,x=e.target.valueAsNumber;if(!k)return;
 if(Object.hasOwn(modalFields,k)){
 if(!modalValid(x)){e.target.value=modalParams()[k];const section=e.target.closest('section');section.querySelector('[role=alert]')?.remove();section.insertAdjacentHTML('afterbegin','<p role="alert">0.0001~100000 범위의 값을 입력하십시오. 이전 값을 유지했습니다.</p>');return}
 (s.modal[s.mode+'_'+s.q]??={})[k]=x;draw();return
 }
 if(/^[aw]\d+$/.test(k)){
  const old=positions(choice,s.q),i=Number(k.slice(1)),field=k[0];
  const next={a:[...old.a],w:[...old.w]};
  next[field][i]=x;
  const issue=angleIssue(next.a)||(next.w.some(w=>!finite(w)||w<0||w>1e6)||!next.w.some(w=>w>0)?'하중 비중은 0~1,000,000 사이이며 합계가 양수여야 합니다.':'');
  if(issue){
   e.target.value=old[field][i];
   const panel=e.target.closest('section');
   panel.querySelector('[role=alert]')?.remove();
   const alert=document.createElement('p');
   alert.setAttribute('role','alert');alert.textContent=issue+' 기존 값을 유지했습니다.';
   e.target.closest('.nvBar').after(alert);
   return;
  }
  s.edits[old.key]=next;
  draw();return;
 }
 if(Object.hasOwn(bounds,k)){
 const [lo,hi]=bounds[k];
 if(!finite(x)||x<lo||x>hi){draw();root.insertAdjacentHTML('afterbegin','<p role="alert">입력 범위 '+lo+' ~ '+hi+' · 이전 값을 유지합니다.</p>');return}
 }
 if((k==='pressure'&&(!x||x>=90))||!finite(x)||x<0||x>1e6||(k==='damp'&&(!x||x>100))||(k==='max'&&x===0)){draw();root.insertAdjacentHTML('afterbegin','<p role="alert">입력 범위를 확인하십시오. 압력각은 0° 초과 90° 미만, 최대 회전수는 양수, 감쇠비는 0 초과 100% 이하입니다. 이전 값을 유지합니다.</p>');return}
 if(/^z\d/.test(k))s[s.mode===2?'single':'double'][+k[1]]=x;
 else s[k]=x;
 draw();
});
window.nvLabApp={draw,save:()=>state,read:()=>all,reset(){
 photoIndex=-1;restoreWarning=false;Object.assign(s,JSON.parse(defaults));for(const k of Object.keys(base))delete base[k];
 if(!root.parentElement.hidden)requestAnimationFrame(draw);
}};
if(!root.parentElement.hidden)draw();
})();
