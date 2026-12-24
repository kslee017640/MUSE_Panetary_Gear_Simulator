  // Freeze evaluated values. A later search may reorder or replace the candidates.
  let impact68Base=null;
  const impact68Fields=[
    ['force','출발 구동력 · N',0,1],['time','0 → 100 km/h · 초',2,-1],
    ['sf','굽힘 안전율 SF',3,1],['sh','접촉 안전율 SH',3,1],
    ['weight','기어 질량 · kg',2,-1],['outer','링 외경 · mm',1,-1],
    ['i1','1단',3],['i2','2단',3],['i3','3단',3],['i4','4단',3],
    ['G','종감속비',3],['gp','P3 → M',3],['total','P3 총감속비',4],
    ['hz1','2단 세트 1 · Hz',1],['hz2','2단 세트 2 · Hz',1],
    ['mass','차량 총질량 · kg',0],['radius','타이어 동반경 · mm',1]
  ];
  function impact68Read(b){
    if(b?.version!==1||!['name','teeth','status','conditions'].every(k=>typeof b[k]==='string'&&b[k].length<500)||
       !impact68Fields.every(([k])=>b[k]===null||Number.isFinite(b[k])))return null;
    return b;
  }
  function impact68Capture(){
    const q=quick68State,i=+$('impactPick').value,p=q?.result.picks?.[i],r=q?.mechanics?.[i];
    if(!p||!r||q.key!==quick68Key())return null;
    const x=v24.inp,v=q.reportVehicles?.[i],f=v?.perf,G=f?.cfg.G,gp=f?.cfg.gp;
    const [i1,i2,i3,i4]=p.ratios;
    const status=f?['등판 '+(f.sustained.ok?'충족':'미달'),'최고속 '+(f.cons.find(c=>c.key==='vmax').ok?'충족':'미달')].join(' · '):'차량 성능 보류';
    const a=x.veh,o=quick68Config();
    const b={version:1,name:[$('q68name').value.trim(),quick68Name(p)].filter(Boolean).join(' · '),
      teeth:[p.a,p.b].map(g=>[g.zs,g.zp,g.zr].join('/')+' ('+g.n+'개)').join('　|　'),
      status,conditions:'등판 '+a.gradePct+'% · '+a.gradeSpeed+' km/h · '+a.gradeTime+'분 / 최고속 '+a.vmax+' km/h / '+r.basis.label+' '+[r.basis.tIn].flat().join('/')+' N·m / SF ≥ '+o.minSf+' · SH ≥ '+o.minSh,
      i1,i2,i3,i4,G,gp,total:G*gp,force:f?.launch.fWheel,time:f?.acc.t,
      sf:r.basis.tInMax>0?r.sf:null,sh:r.basis.tInMax>0?r.sh:null,weight:r.massKg,outer:r.outer,
      hz1:v?.mesh[0],hz2:v?.mesh[1],mass:v24Ctx(x).mass,radius:a.tireR*1000};
    for(const [k] of impact68Fields)if(!Number.isFinite(b[k]))b[k]=null;
    return b;
  }
  function impact68Draw(){
    const box=$('impactOutput'),sel=$('impactPick'),q=quick68State;
    if(!box)return;
    if(sel.source!==q){
      sel.source=q;
      sel.replaceChildren(...(q?.result.picks||[]).map((p,i)=>new Option(quick68Name(p),String(i))));
    }
    const b=impact68Base,c=impact68Capture();
    sel.hidden=!c;
    $('impactSet').textContent=!c?'후보 찾기':b?'현재 후보로 기준 교체':'기준안 지정';
    $('impactClear').hidden=!b;
    const esc=v24Esc;
    const card=(x,label)=>'<div><strong>'+label+'　'+esc(x.name)+'</strong><br>'+esc(x.teeth)+'<br>'+esc(x.status)+'</div>';
    if(!b){box.textContent='비교할 후보를 기준으로 지정한 뒤 다른 후보를 선택하거나 조건을 변경하세요.';return}
    box.innerHTML='<div class="impPair">'+card(b,'기준')+(c?card(c,'현재'):'<div>기준안 유지 중 · 후보를 다시 찾아 주세요.</div>')+'</div>';
    if(!c)return;
    const val=(x,d)=>x===null?'—':fmt(x,d);
    let changed=0;
    const rows=impact68Fields.map(([k,title,d,dir])=>{
      const a=b[k],z=c[k],valid=a!==null&&z!==null;
      const diff=valid?Number((z-a).toFixed(d)):null;
      if(diff||valid===false&&a!==z)changed++;
      const tone=diff&&dir?(diff*dir>0?'gain':'loss'):'';
      const max=Math.max(Math.abs(a),Math.abs(z),1e-10);
      const bar=n=>'<i style="width:'+100*Math.abs(n)/max+'%"></i>';
      return '<div class="impLine"><span>'+title+(valid?'<span class="impBars">'+bar(a)+bar(z)+'</span>':'')+'</span><span>'+val(a,d)+'</span><span>'+val(z,d)+'</span><strong class="'+tone+'">'+(diff>0?'+':'')+val(diff,d)+'</strong></div>';
    }).join('');
    box.innerHTML+='<small>세트 1 | 세트 2　선 / 피니언 / 링 (피니언 수)</small>'+
      (b.conditions!==c.conditions?'<p class="loss">시험 조건 또는 강도 기준도 변경되었습니다.<br>기준　'+esc(b.conditions)+'<br>현재　'+esc(c.conditions)+'</p>':'<p>'+esc(c.conditions)+'</p>')+
      '<p><b>수치 변경 '+changed+'개</b> · 청록은 유리한 변화, 주황은 불리한 변화입니다. 기어비와 주파수는 증감만 표시합니다.</p>'+
      '<div class="impLine impHead"><b>항목</b><b>기준</b><b>현재</b><b>차이</b></div>'+rows+
      '<small>위 막대는 기준, 아래는 현재입니다. 항목별로 큰 값을 100%로 표시합니다. — 는 계산 보류 또는 도달 불가입니다. 출발은 2 km/h, 치합 주파수는 40 km/h 기준입니다. 감속비는 차량 성능 계산에 적용한 고정값 또는 탐색 중간값입니다.</small>';
  }
  function impact68Bind(){
    $('impactPick').onchange=impact68Draw;
    $('q68name').addEventListener('input',impact68Draw);
    $('impactSet').onclick=()=>{
      const c=impact68Capture();
      if(!c){$('q68run').click();return}
      impact68Base=c;impact68Draw();
    };
    $('impactClear').onclick=()=>{impact68Base=null;impact68Draw()};
  }
