  // One active 4AT model. Each front-drive plan owns its own internal tooth set.
  window.gear69=(()=>{
    const ids=['cS1Teeth','cR1Teeth','cS2Teeth','cR2Teeth'];
    const example=()=>({z:[38,102,42,114],n:[4,4],scope:'탐색 범위'});
    const read=()=>({z:[cst.Zs1,cst.Zr1,cst.Zs2,cst.Zr2],n:[pinionCount.cst1,pinionCount.cst2],scope:v24.status.teeth});
    const validate=g=>{
      if(!Array.isArray(g?.z)||g.z.length!==4||!Array.isArray(g.n)||g.n.length!==2||
         !V24_STATUS.includes(g.scope)||!g.n.every(n=>Number.isInteger(n)&&n>=2&&n<=8)||
         !g.z.every((t,i,z)=>Number.isInteger(t)&&t>=10&&t<=200&&(!(i%2)||t>z[i-1]&&(t-z[i-1])%2===0)))throw Error('4단 내부 잇수 또는 피니언 개수를 확인하세요.');
      return {z:g.z.slice(),n:g.n.slice(),scope:g.scope};
    };
    function source(g){
      if(g.scope==='확정·고정')return '확정·고정';
      return g.z.join()===example().z.join()&&g.n.join()==='4,4'?'예시':'가정';
    }
    function update(){
      if(!window.cxFwd||checkingDesign68||v24VerifyRunning)return;
      const data=window.cxFwd.snapshot(),p=data.plans[data.active],v=p.values,g=read();
      const name='ABC'[data.active]+'안',basis=name+' · 4단 '+source(g)+'　'+g.z.slice(0,2).join('/')+' · '+g.z.slice(2).join('/')+' T';
      $('basis69').textContent=basis.split(' · ').slice(1).join(' · ').replace('　',matchMedia('(max-width:490px)').matches?'\n':'　');
      $('basis69').setAttribute('aria-label',basis+' 내부 잇수 편집');
      $('plan69').value=data.active;
      for(const button of $('plans73').children)button.setAttribute('aria-pressed',+button.dataset.choice===data.active);
      const ratio=solveCst().ratio,H=v.T*v.D/(v.M*v.O),gp=v.M/v.P;
      const value=x=>Number.isFinite(x)?fmt(x,3):'미정';
      const state=keys=>{
        const a=[...keys].map(k=>p.status[k]);
        if(a.some(x=>!x))return '미정';
        return a.includes(4)?'예시':a.includes(1)?'가정':a.includes(2)?'목표':'확정';
      };
      const tagged=(x,k)=>Number.isFinite(x)?value(x)+' ('+state(k)+')':'미정';
      const path='P3 → '+(v.I?'I → ':'')+'M '+tagged(gp,'PM')+' · M → 디프 '+tagged(H,'MTOD');
      const total='현재 단 × 종감속비 '+(Number.isFinite(ratio*H)?value(ratio*H):'—')+' · P3 총감속비 '+value(v.T*v.D/(v.P*v.O));
      $('drive69').textContent=!v.P&&!v.M&&!v.T&&!v.O&&!v.D?
        '전륜 감속비 미정 · 단수별 숫자는 4단 내부 기어비입니다.':path+' · '+total;
      $('sch69').textContent=basis+' · '+path;
      $('lever69').textContent=basis+' · 내부 기어비 '+(Number.isFinite(ratio)?value(ratio):'—');
      $('table69Title').textContent=name+' · 4단 내부 잇수 ('+source(g)+')';
      if($('cxInternal'))$('cxInternal').textContent=basis+' · '+[1,2,3,4].map(i=>$('cPresets').querySelector('[data-gear="'+i+'"] span').textContent.split(' ')[0]).join(' / ');
    }
    function apply(g){
      validate(g);
      const prev=read();
      if(JSON.stringify(prev)!==JSON.stringify(g)){
        [cst.Zs1,cst.Zr1,cst.Zs2,cst.Zr2]=g.z;
        [pinionCount.cst1,pinionCount.cst2]=g.n;
        v24.status.teeth=g.scope;
        buildCst();resyncCst();cstRefresh();cstDraw();
        renderHybridDrive();renderAdv();v24MarkStale();v24RenderInputs();v24RenderResults();
        quick68Update();lever65Draw();
      }
      ids.forEach((id,i)=>$(id).value=g.z[i]);
      $('toothMsg69').textContent='';
      update();
    }
    $('apply69').onclick=()=>{
      const g=read(),msg=$('toothMsg69');
      if(g.scope==='확정·고정')return msg.textContent='설계 최적화에서 잇수 고정을 먼저 해제하세요.';
      const z=ids.map(id=>$(id).valueAsNumber);
      for(let j=0;j<2;j++){
        const s=z[2*j],r=z[2*j+1],n=g.n[j];
        if(!Number.isInteger(s)||!Number.isInteger(r)||s<10||r>200||r<=s||!validCombo(s,r,n)||(s+r)%n){
          msg.textContent=(j+1)+'번 세트 입력을 확인하세요. 선 ≥ 10, 링 ≤ 200, 피니언 12~38 정수, 선과 링의 합은 '+n+'의 배수여야 합니다. 기존 값을 유지합니다.';return;
        }
      }
      apply({...g,z});msg.textContent='현재 안의 애니메이션·구조도·레버선도에 적용했습니다.';
    };
    $('cancel69').onclick=()=>apply(read());
    $('plans73').onclick=e=>{
      const b=e.target.closest('button');
      if(b&&b.getAttribute('aria-pressed')!=='true'&&!window.cxFwd.select(+b.dataset.choice))update();
    };
    $('plan69').onchange=e=>{if(!window.cxFwd.select(+e.target.value))update()};
    return {read,validate,apply,update,example,source};
  })();
