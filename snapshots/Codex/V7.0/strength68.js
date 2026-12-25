  // Use the detailed optimizer's selected load case and strength engine.
  function strength68Peak(torques,input,set){
    const loads=torques.map((t,i)=>Math.abs(t['a'+set]*(Array.isArray(input)?input[i]:input)));
    const peak=Math.max(...loads);
    return peak>0?loads.flatMap((v,i)=>Math.abs(v-peak)<=peak*1e-9?[i+1]:[]):[];
  }
  function strength68Mark(g,elem,contact){
    const pitch=75*g.pitch/g.outer,sun=pitch*g.zs/g.zr,pin=pitch*g.zp/g.zr;
    const circle=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="#bd381a" stroke-width="4"/>';
    let marks='';
    if(!contact&&elem==='선기어')marks=circle(90,90,sun);
    else if(!contact&&elem==='링기어')marks=circle(90,90,(75+pitch)/2);
    else for(let i=0;i<g.n;i++){
      const t=2*Math.PI*i/g.n;
      const r=contact?(elem.includes('내접')?pitch:sun):sun+pin;
      const x=90+r*Math.sin(t),y=90-r*Math.cos(t);
      marks+=contact?'<circle cx="'+x+'" cy="'+y+'" r="7" fill="#bd381a" stroke="white" stroke-width="2"/>':circle(x,y,pin);
    }
    return '<svg viewBox="0 0 180 180" role="img" aria-label="'+elem+'">'+quick68Art(g,g.outer)+marks+'</svg>';
  }
  function strength68Metrics(p,o){
    const part=(g,j)=>optCandMetrics(g.zs,g.zr,g.zp,o['module'+j+'Mm'],g.n,adv.gstr['set'+j]);
    return optPairEval(part(p.a,1),part(p.b,2));
  }
  function strength68Card(p,o,r){
    const sets=[r.strength.set1,r.strength.set2];
    const torques=GearTorque.cst(r.a.k,r.b.k);
    const gears=[1,2].map(j=>strength68Peak(torques,r.basis.tIn,j));
    const score=n=>Number.isFinite(n)?fmt(n,3):'—';
    function cell(contact){
      const key=contact?'minSh':'minSf',min=contact?o.minSh:o.minSf;
      const idx=sets[0][key].v<=sets[1][key].v?0:1;
      const {elem,v,sigma}=sets[idx][key];
      const title=contact?'치면 접촉 SH':'치근 굽힘 SF';
      if(!elem||!Number.isFinite(v)||!(min>0))return '<div>'+title+'<p>판정 보류</p></div>';
      const fail=v<min;
      const diff=Math.abs(v/min-1)*100;
      const margin=diff===0?'기준과 동일':(diff<.05?'0.05% 미만':fmt(diff,1)+'%')+(fail?' 부족':' 여유');
      const label=contact?(elem.includes('내접')?'피니언 ↔ 링기어':'선기어 ↔ 피니언'):elem.split('(')[0];
      return '<div class="strCell"><b>'+title+'</b>'+strength68Mark(idx?p.b:p.a,elem,contact)+
        '<strong>세트 '+(idx+1)+' · '+gears[idx].join('·')+'단</strong><br>'+label+
        '<div class="strScore '+(fail?'strLow':'')+'">'+score(v)+' '+(fail?'미달':'충족')+'<br><span>'+margin+'</span></div>'+
        '<small>응력 '+fmt(sigma,1)+' MPa</small></div>';
    }
    return '<div class="strCard"><h4>'+quick68Name(p)+'</h4><div class="strGrid">'+cell(false)+cell(true)+'</div>'+
      '<details><summary>두 세트의 최소 안전율</summary>'+sets.map((s,i)=>
        '<p>세트 '+(i+1)+' · '+(gears[i].length?gears[i].join('·')+'단<br>SF '+score(s.sf)+'　SH '+score(s.sh):'전달 하중 없음')+'</p>').join('')+
      '<small>동일한 최소값은 대표 부품 한 곳을 그림에 표시합니다.</small></details></div>';
  }
  function strength68Draw(){
    const q=quick68State,box=$('strength68');
    if(!box||!q?.result.picks||checkingDesign68||v24VerifyRunning)return;
    const b=loadBasis(),o=quick68Config();
    const key=JSON.stringify([b.basis,b.tIn,adv.gstr,o,adv.muPct,adv.loss,adv.pf,adv.p2,adv.p3,hyb]);
    if(key===q.strengthKey)return;
    q.mechanics=q.result.picks.map(p=>strength68Metrics(p,o));
    const torque=Array.isArray(b.tIn)?'1~4단 '+b.tIn.map(t=>fmt(t,1)).join(' / '):fmt(b.tIn,1);
    const intro='<h3>기어 강도 · 가장 낮은 안전율</h3><p>'+b.label+' · 변속부 입력 '+torque+
      ' N·m · P3 토크 제외<br>요구 안전율　굽힘 SF ≥ '+fmt(o.minSf,2)+'　접촉 SH ≥ '+fmt(o.minSh,2)+'</p>';
    const valid=b.tInMax>0&&[o.minSf,o.minSh].every(v=>Number.isFinite(v)&&v>0);
    box.innerHTML=intro+(valid?
      '<p>왼쪽의 붉은 테두리는 이뿌리가 굽힘에 가장 취약한 부품, 오른쪽의 붉은 점은 접촉 안전율이 가장 낮은 맞물림 위치입니다.</p>'+
      '<div class="strCards">'+q.result.picks.map((p,i)=>strength68Card(p,o,q.mechanics[i])).join('')+'</div>'+
      '<p>안전율은 허용 응력을 계산 응력으로 나눈 값입니다. 백분율은 요구 안전율 대비 차이입니다. 간이 강도 계산이므로 최종 설계에는 상세 치형과 피로 수명 검토가 필요합니다.</p>':
      '<p role="alert">판정 보류 · 입력 토크와 요구 안전율을 확인하세요.</p>');
    q.strengthKey=key;
  }
