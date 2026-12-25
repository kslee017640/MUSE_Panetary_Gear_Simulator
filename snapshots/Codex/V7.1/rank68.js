  // All costs are minimized. A tie shares the same place, without index bias.
  function rank68Rows(picks,mechanics,vehicles,o){
    const rows=picks.map((p,i)=>{
      const r=mechanics[i],why=[];
      const check=(label,value,limit,lower,unit,digits)=>{
        if(!Number.isFinite(value)||!Number.isFinite(limit))why.push(label+' 계산 확인');
        else if(lower?value<limit:value>limit)
          why.push(label+' '+fmt(value,digits)+(lower?' < ':' > ')+fmt(limit,digits)+unit);
      };
      check('자유 요소',r.freeRpm,o.freeLimitRpm,false,' rpm',0);
      check('피니언 상대속도',r.pinRelRpm,o.maxBearingRpm,false,' rpm',0);
      check('효율',r.eta,o.minEta,true,'%',2);
      check('축 길이',r.axial,o.maxAxialMm,false,' mm',1);
      check('링 외경',r.outer,o.maxOuterMm,false,' mm',1);
      const valid=r.basis.tInMax>0&&o.minSf>0&&o.minSh>0&&Number.isFinite(r.sf)&&Number.isFinite(r.sh);
      if(valid){
        check('굽힘 SF',r.sf,o.minSf,true,'',3);
        check('접촉 SH',r.sh,o.minSh,true,'',3);
      }else why.push('강도 판정 보류');
      if(!(o.maxInputRpm>0))why.push('설계 회전수 확인');
      const margin=valid?(Math.min(r.sf/o.minSf,r.sh/o.minSh)-1)*100:null;
      const costs=[p.error,valid?-margin:null,r.massKg,r.outer,p.a.phase+p.b.phase];
      if(costs.some(x=>x!==null&&!Number.isFinite(x)))why.push('비교값 확인');
      const perf=vehicles?.[i]?.perf;
      const vehicle=perf?perf.hardFail.map(c=>c.label):['차량 입력 확인'];
      return {i,costs,why,vehicle,pass:!why.length&&!vehicle.length};
    });
    const allowed=rows.filter(r=>r.pass);
    for(const r of allowed){
      r.places=r.costs.map((value,k)=>1+allowed.filter(other=>other.costs[k]<value-1e-9).length);
      r.total=r.places.reduce((sum,x)=>sum+x,0);
    }
    const best=Math.min(...allowed.map(r=>r.total));
    return {rows,allowed,winners:allowed.filter(r=>r.total===best)};
  }

  function rank68Draw(q,vehicles){
    q.reportVehicles=vehicles;
    impact68Draw();
    const box=$('rank68');
    if(!box)return;
    const picks=q.result.picks,o=quick68Config();
    const {rows,allowed,winners}=rank68Rows(picks,q.mechanics,vehicles,o);
    const names=['기어비 오차','강도 여유','기어 질량','링 외경','동위상 성분'];
    const title=winners.length?(winners.length>1?'공동 추천':'추천')+' · '+winners.map(r=>quick68Name(picks[r.i])).join(' / '):'추천 보류';
    const shared=rows[0].vehicle.filter(v=>rows.every(r=>r.vehicle.includes(v)));
    const summary=!winners.length?'현재 조건을 모두 충족하는 후보가 없습니다.':
      allowed.length===1?'필수 조건을 충족한 유일한 후보입니다.':
      '통과한 후보 중 다섯 항목의 순위 합이 가장 작습니다.';
    const reasonsForTop=allowed.length>1?winners.map(r=>{
      const first=names.filter((n,k)=>r.places[k]===1);
      const low=names.filter((n,k)=>r.places[k]===allowed.length);
      return (winners.length>1?quick68Name(picks[r.i])+' · ':'')+
        (first.length?first.join(' · ')+' 1위':'여러 항목에서 고른 순위')+
        (low.length?'　|　상대적으로 불리한 항목은 '+low.join(' · '):'　|　모든 항목에서 '+Math.max(...r.places)+'위 이내');
    }).join('<br>'):'';
    const list=rows.map(r=>{
      const p=picks[r.i],win=winners.includes(r),c=r.costs;
      const values=[fmt(c[0],2)+'%',c[1]===null?'보류':fmt(-c[1],1)+'%',fmt(c[2],2)+' kg',fmt(c[3],1)+' mm',c[4]+' / 6'];
      const reasons=r.why.concat(r.vehicle.filter(v=>!shared.includes(v)));
      const verdict=win?'추천':r.pass?'조건 충족':'제외';
      return '<div class="rankCard '+(win?'rankBest':'')+'"><div class="rankLine"><h4>'+quick68Name(p)+'</h4><strong>'+verdict+'</strong></div>'+
        '<div class="rankRatios" aria-label="1단부터 4단까지 기어비">'+p.ratios.map(v=>fmt(v,3)).join('　')+'</div>'+
        names.map((n,k)=>{
          const place=r.places?.[k];
          return '<div class="rankLine"><span>'+n+'</span><b>'+values[k]+'</b>'+
            (place&&allowed.length>1?'<small class="'+(place===1?'top68':'')+'">'+place+'위</small>':'')+'</div>';
        }).join('')+
        '<p>'+(r.pass?(allowed.length>1?'순위 합 '+r.total+' · '+(win?'최소':'추천안과 '+(r.total-winners[0].total)+' 차이'):'필수 조건 충족'):
        (shared.length?'공통 미달 항목 적용':'')+(shared.length&&reasons.length?' · ':'')+reasons.map(v24Esc).join(' · '))+'</p>'+
        '<button type="button" data-rank68="'+r.i+'">레버선도로 비교</button></div>';
    }).join('');
    box.innerHTML='<h3>설계안 종합 비교</h3><div class="rankLead '+(!winners.length?'rankHold':'')+'"><b>'+title+'</b><p>'+summary+' ('+allowed.length+'/'+rows.length+'안 통과)</p>'+
      (reasonsForTop?'<p>'+reasonsForTop+'</p>':'')+
      (shared.length?'<p>공통 미달 · '+shared.map(v24Esc).join(' · ')+'</p>':'')+'</div>'+
      '<div class="rankGrid">'+list+'</div><details><summary>추천 기준과 해석 범위</summary>'+
      '<p>현재 표시된 후보만 비교합니다. 설계 회전수 '+fmt(o.maxInputRpm,0)+' rpm에서 자유 요소와 피니언 상대속도를 확인하고 효율, 축 길이, 외경, 선택한 하중의 굽힘·접촉 안전율 및 HEV 필수 조건을 검사합니다. 차속별 성능은 아래 차량 성능과 동일한 감속비를 사용합니다.</p>'+
      '<p>기어비 오차는 1·4단 중 큰 상대 오차입니다. 2단은 잇수로 결정됩니다. 강도 여유는 굽힘과 접촉 중 요구 안전율 대비 작은 여유입니다. 강도 여유는 클수록, 나머지는 작을수록 높은 순위입니다.</p>'+
      '<p>동위상 성분은 두 세트에서 1~3배 치합 주파수 중 위상이 겹치는 횟수입니다. 균등 하중을 가정한 NVH 참고값이며 소음 수준을 예측하지 않습니다. 다섯 항목은 같은 비중으로 원래 계산값에 따라 순위를 정하고, 같은 값은 같은 순위를 부여합니다. 순위 합이 같으면 공동 추천합니다.</p></details>';
    box.onclick=e=>{
      const id=e.target.dataset.rank68;
      if(id!==undefined&&q===quick68State&&q.key===quick68Key())quick68Preview(Number(id),true);
    };
  }
