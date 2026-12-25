  // The program version is informational. Migrate by file kind and schema only.
  function design68Message(text){
    for(const id of ['q68msg','handoffStatus'])if($(id))$(id).textContent=text;
  }
  function design68Snapshot(selected){
    const d=specSnapshot(), q=quick68State;
    const picks=q?.key===quick68Key()?q.result.picks||[]:[];
    const f=window.cxFwd.snapshot();
    d.design={schema:1,name:$('q68name').value.trim(),fwd:f,
      selected:selected??($('lvSource').value==='pick'?q?.selected:null)??null,
      candidates:picks.map(({a,b,keys})=>({Zs1:a.zs,Zr1:a.zr,Zs2:b.zs,Zr2:b.zr,keys}))};
    if(impact68Base){
      d.design.baseline=impact68Base;
      if(picks.length)d.design.compareIndex=$('impactPick').selectedIndex;
    }
    return d;
  }
  function design68Save(selected){
    if(!window.cxFwd.permit())return design68Message('전륜 설계안의 입력 범위를 확인하세요.');
    const d=design68Snapshot(selected);
    if(d.design.selected!=null&&!d.design.candidates[d.design.selected])
      return design68Message('설계 조건이 바뀌었습니다. 후보를 다시 찾아 주세요.');
    const a=document.createElement('a');
    a.download=(d.design.name||'MUSE_설계안').replace(/[^가-힣a-zA-Z0-9_-]/g,'_')+'_'+d.exported_at.replace(/\D/g,'')+'.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}));
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    design68Message('JSON 다운로드 요청 · '+a.download);
  }
  function design68Check(d){
    const bad=()=>{throw Error('파일 형식 또는 설계값을 확인하세요.')};
    if(d?.kind==='Codex-FWD')return {fwd:window.cxFwd.validate(d),onlyFwd:true};
    if(d?.kind!=='planetary-gear-spec'||!Number.isInteger(d.version)||d.version<1||d.version>8||
       (d.design!==undefined&&d.design?.schema!==1))throw Error('지원하지 않는 JSON 형식입니다. 파일을 만든 버전도 확인하세요.');
    if(![d.teeth,d.hyb,d.adv,d.v24,d.force,d.stress,d.a7,d.v23].some(x=>x&&typeof x==='object'&&Object.keys(x).length))bad();
    for(const k of ['mode','gear'])if(d[k]!=null&&!/^[a-z0-9_-]+$/i.test(d[k]))bad();
    if(d.teeth)for(const group of Object.values(d.teeth)){
      if(!group||typeof group!=='object'||Object.values(group).some(z=>!Number.isSafeInteger(z)||z<1||z>10000))bad();
    }
    if(!d.design)return {};
    const {name,fwd,candidates,selected}=d.design;
    if(typeof name!=='string'||name.length>80||!Array.isArray(candidates)||candidates.length>3||
       (selected!=null&&(!Number.isInteger(selected)||!candidates[selected]))||!d.v24?.inp?.target||!d.adv?.opt||!d.teeth?.cst)bad();
    for(const c of candidates){
      if(!c||!Array.isArray(c.keys)||!c.keys.length||c.keys.length>3||
         !c.keys.every(k=>['err','outer','phase'].includes(k)))bad();
      for(const j of [1,2]){
        const s=c['Zs'+j],r=c['Zr'+j],n=d.pinionCount?.['cst'+j];
        if(![s,r,n].every(Number.isSafeInteger)||s<1||r<=s||r>10000||n<2||n>8||(s+r)%n||(r-s)%2)bad();
      }
    }
    return {fwd:window.cxFwd.validate(fwd)};
  }
  function design68Apply(d,plan){
    if(plan.onlyFwd){window.cxFwd.load(plan.fwd);return}
    if(!applySpec(d))throw Error();
    quick68Reset();quick68Update();lever65Draw();
    const ext=d.design;
    $('q68name').value=ext?.name||'';
    if(!ext)return;
    // Earlier combined files have one shared 4AT, available only after applySpec.
    plan.fwd.plans.forEach((p,i)=>{
      if(ext.fwd.plans[i].internal===undefined)p.internal=window.gear69.read();
    });
    window.cxFwd.load(plan.fwd);
    const o=quick68Config(),picks=ext.candidates.map(c=>{
      const result=quick68Search(v24.inp.target,o,c,(s,r,p,m,n,j)=>optCandMetrics(s,r,p,m,n,adv.gstr['set'+j]));
      if(result.error)throw Error(result.error);
      return {...result.picks[0],keys:c.keys};
    });
    if(picks.length){
      quick68State={key:quick68Key(),result:{picks}};
      $('q68result').innerHTML='<p>저장 당시의 후보 · 현재 계산식으로 다시 계산했습니다.</p>'+quick68Cards({picks},o);
      compare68Draw();
      if(ext.selected!=null)quick68Preview(ext.selected,false);
      const i=ext.compareIndex??ext.selected;
      if(Number.isInteger(i)&&picks[i]){$('impactPick').selectedIndex=i;impact68Draw()}
    }
  }
  function design68Bind(){
    $('q68save').onclick=$('specExportBtn').onclick=()=>design68Save();
    const file=$('specImportFile');
    $('q68load').onclick=$('specImportBtn').onclick=()=>file.click();
    file.onchange=async()=>{
      const input=file.files[0];if(!input)return;
      file.value='';
      try{
        const d=JSON.parse(await input.text(),(k,v)=>{
          if(['__proto__','constructor','prototype'].includes(k)||typeof v==='number'&&!Number.isFinite(v))throw Error();
          return v;
        });
        const plan=design68Check(d);
        const scope=plan.onlyFwd?'전륜 A/B/C만':d.design?'제원과 전륜 A/B/C, 4단 설계안':'구버전 제원과 포함된 설정';
        if(v24.search.running||optState.running)throw Error('탐색 종료 후 다시 불러오세요.');
        if(!confirm('불러올 항목 · '+scope+'\n 저장하지 않은 해당 변경 사항을 교체하시겠습니까?'))return;
        const before=structuredClone(design68Snapshot());
        try{design68Apply(d,plan)}
        catch(e){design68Apply(before,design68Check(before));throw e}
        if(!plan.onlyFwd&&!impact68Base){impact68Base=impact68Read(d.design?.baseline);impact68Draw()}
        design68Message('불러오기 완료 · '+scope+(d.design?' · 후보 '+d.design.candidates.length+'개':''));
      }catch(e){design68Message('불러오기 실패 · '+(e instanceof SyntaxError?'JSON 문법을 확인하세요.':e.message||'파일 형식을 확인하세요.'))}
    };
  }
