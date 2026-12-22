import numpy as np,json,subprocess
from pathlib import Path
js=Path('nv.js').read_text()
script="""const abs=Math.abs,pi=Math.PI,finite=Number.isFinite,seq=n=>Array.from({length:n},(_,i)=>i),s={modal:{}};
"""+js[js.index("function compliance("):js.index("function responseModel(")]+js[js.index("const modalFields="):js.index("let playing=")]+"""
const results=[];
for(const p of [[33],[23,25],[23,25,40]])for(const n of [1,2,3,5,12])for(const hold of [0,1,2])for(const scaled of (hold===1&&p.length<3?[0,1,2]:[0,1]))for(const changed of [0,1,2,3]){
const g={z:p.length===1?28:29,r:p.length===1?95:89,n,p:p.slice(0,2),large:p[2]};
const b=modalParams();
if(changed===1)b.ksp*=2;
if(changed===2)b.jp*=2;
if(changed===3)for(const k of ['ksp','krp','kl','kpp'])b[k]*=2;
if(scaled===2){b.ref=true;b.kpp=(b.ksp+b.krp)/2}
const modes=modalSolve(g,b,hold,scaled).groups;
const elastic=modes.filter(x=>x.hz>0);
const gains=[0,430.17,1090,2222,elastic[0].hz,elastic.at(-1).hz].map(f=>compliance(elastic,f,.05));
results.push({g,b,hold,scaled,changed,gains,f:modes.flatMap(x=>Array(x.mult).fill(x.hz))});
}
console.log(JSON.stringify(results))
"""
cases=json.loads(subprocess.check_output(['node','-e',script]))
worst=0; mismatch=0
for i,test in enumerate(cases):
 g,b,h,scaled,case,gains,f=test.values()
 z,r,n,p=g['z'],g['r'],g['n'],g['p']
 d=len(p)
 ref=scaled==2
 orbit=1+p[1]/p[0] if ref and d==2 else d
 arm=b['rp']*(1+z/p[0]) if d==1 else b['rc']
 mass=[b['js'],b['jr'],b['jc']+n*orbit*b['mp']*b['rc']**2*1e-5]+([b['jl']] if 'large' in g else [])
 start=len(mass)
 mass=np.array(mass+n*d*[b['jp']])*1e-4
 K=np.zeros((len(mass),)*2)
 def spring(j,k,a,c,v):
  u=np.zeros(len(mass));u[j]=a;u[k]=c;u[2]=-a-c
  if ref:
   out=b['rp']*p[-1]/p[0]
   u[2]=-(arm+b['rp']) if j==0 else out-arm if j==1 else -b['rp']-out
  K[:]+=v*np.outer(u,u)
 for j in range(n):
  a=start+j*d;o=a+d-1
  x=b['rp'];y=x*p[-1]/p[0] if scaled==1 else x
  spring(0,a,x*z/p[0],x,b['ksp'])
  spring(1,o,y*r/p[-1],-y,b['krp'])
  if d==2:spring(a,o,x,y,b['kpp'])
  if 'large' in g:spring(3,o,y*g['large']/p[-1],y,b['kl'])
 A=K/np.sqrt(np.outer(mass,mass))
 eig=np.linalg.eigvalsh(np.delete(np.delete(A,h,0),h,1))
 # Assemble full-system modal damping, solve the complex dynamic stiffness directly.
 B=np.delete(np.delete(A,h,0),h,1)
 vals,U=np.linalg.eigh(B)
 C=(U*(.1*np.sqrt(np.maximum(vals,0))))@U.T
 probe=np.zeros(len(mass));probe[0]=x*z/p[0];probe[start]=x;probe[2]=-sum(probe)
 if ref:probe[2]=-arm-x
 load=np.delete(probe*.001/np.sqrt(mass),h)
 for freq,gain in zip([0,430.17,1090,2222,f[1],f[-1]],gains):
  w=2*np.pi*freq
  q=np.linalg.solve(B-w*w*np.eye(len(B))+1j*w*C,load) if w else np.linalg.pinv(B)@load
  expected=abs(load@q)*1e6
  mismatch=max(mismatch,abs(expected-gain))
  assert abs(expected-gain)<1e-8,(expected,gain)
 assert abs(eig[0])<1e-5 and f[0]==0 and len(f)==len(eig)
 err=max(abs(np.sqrt(eig[1:])/(2*np.pi)-f[1:]))
 assert err<1e-7
 worst=max(worst,err)
 if case==3:assert np.allclose(f,np.sqrt(2)*np.array(cases[i-3]['f']),rtol=1e-9)
 if h==1 and n==3 and not scaled and 'large' not in g:print(p,case,np.round(f,3))
print('PASS',len(cases),'max Hz error',worst)

print('Response PASS',len(cases)*6,'max absolute error um/N',mismatch)
