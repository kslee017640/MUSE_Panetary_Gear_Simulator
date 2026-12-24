  // 2nd gear C1+B2. R1 and C2 share a shaft, S2 is stationary.
  function compare68Mesh(p,G,radius){
    const output=40/3.6/(2*Math.PI*radius)*G;
    const common=output*p.ratios[3];
    return [p.a.zr*(output-common),p.b.zs*common];
  }
  function compare68Draw(){
    const q=quick68State,box=$('compare68');
    if(!box||!q?.result.picks||checkingDesign68||v24VerifyRunning)return;
    strength68Draw();
    const x=v24.inp,d=x.drive,v=x.veh,cur=v24CurrentCfg(),fixed=v24.status.fdr==='확정·고정';
    const G=fixed?cur.G:(d.GMin+d.GMax)/2,gp=fixed?cur.gp:(d.gpMin+d.gpMax)/2;
    const key=JSON.stringify([x,fixed,G,gp,q.strengthKey]);
    if(q.compared===key)return;
    const missing=v24Missing();
    if(missing.length||!(v.tireR>0&&v.mass>0&&G>0&&gp>0)||
      (!fixed&&!(d.GMin>0&&d.gpMin>0&&d.GMax>=d.GMin&&d.gpMax>=d.gpMin))){
      rank68Draw(q,null);
      box.textContent='차량 비교 보류 · '+(missing.slice(0,3).join(', ')||'차량 질량, 타이어 반경과 감속비 범위')+' 확인이 필요합니다.';
      q.compared=key;return;
    }
    const ctx=v24Ctx(x);
    const rows=q.result.picks.map(p=>({
      name:quick68Name(p),
      perf:v24Perf(ctx,{i1:p.ratios[0],i4:p.ratios[3],G,gp},true),
      mesh:compare68Mesh(p,G,v.tireR),gears:[p.a,p.b]
    }));
    rank68Draw(q,rows);
    function chart(title,unit,get,goal,digits,less,raw){
      const values=rows.map(r=>get(r.perf)),hasGoal=Number.isFinite(goal)&&goal>0;
      const potential=raw?rows.map(r=>raw(r.perf)):[];
      const max=Math.max(.001,hasGoal?goal:0,...potential.filter(Number.isFinite),...values.filter(Number.isFinite))*1.04;
      const pos=n=>Math.max(0,100*n/max);
      return '<section><h4>'+title+'</h4><small>'+(hasGoal?'기준선 '+fmt(goal,digits)+' '+unit+(less?' 이하':' 이상'):'목표 미설정')+'</small>'+
        rows.map((r,i)=>{
          const n=values[i],ok=Number.isFinite(n),fail=!ok||hasGoal&&(less?n>goal:n<goal);
          const capped=potential[i]>n;
          return '<div class="cmpLine '+(fail?'cmpFail':'')+'"><span>'+r.name+'</span><b>'+
            (ok?fmt(n,digits)+' '+unit+(fail?' · 미달':''):'도달 불가')+'</b></div>'+
            '<div class="cmpTrack">'+
            (capped?'<u style="width:'+pos(potential[i])+'%"></u>':'')+'<i style="width:'+(ok?pos(n):0)+'%"></i>'+
            (hasGoal?'<em style="left:'+pos(goal)+'%"></em>':'')+'</div>'+
            (capped?'<small>접지 제한 전 '+fmt(potential[i],0)+' N · 회색 구간은 타이어가 전달하지 못하는 힘</small>':'');
        }).join('')+'</section>';
    }
    const peak=Math.ceil(Math.max(...rows.flatMap(r=>r.mesh))/100)*100;
    const mesh=rows.map(r=>'<div class="cmpMesh"><strong>'+r.name+'</strong>'+
      r.mesh.map((hz,j)=>'<div class="cmpLine"><span>세트 '+(j+1)+' · '+(r.gears[j].harmonics[0]?'동위상':'상쇄 예상')+'</span><b>'+fmt(hz,1)+' Hz</b></div>'+
        '<div class="cmpTrack"><i style="width:'+100*hz/peak+'%"></i></div>').join('')+'</div>').join('');
    const checks=rows.map(({name,perf:f})=>'<div class="cmpLine"><strong>'+name+'</strong><span>'+
      (f.sustained.ok?'등판 충족':'등판 미달')+' · '+(f.cons.find(c=>c.key==='vmax').ok?'최고속 충족':'최고속 미달')+'</span></div>').join('');
    box.innerHTML='<h3>후보별 차량 성능 · HEV</h3><p>총질량 '+fmt(ctx.mass,0)+' kg · 종감속비 '+fmt(G,3)+' · P3 감속비 '+fmt(gp,3)+' · '+(fixed?'현재 고정값':'탐색 범위 중간값')+'</p>'+
      '<div class="cmpGrid">'+chart('출발 구동력 · 1단 2 km/h','N',f=>f.launch.fWheel,rows[0].perf.reqLaunch,0,false,f=>f.launch.fWheelRaw)+
      chart('0 → 100 km/h 가속 시간','초',f=>f.acc.t,v.accel100,2,true)+'</div>'+
      '<section><h4>지속 등판과 목표 최고속도</h4><small>경사 '+fmt(v.gradePct,1)+'% · '+fmt(v.gradeSpeed,1)+' km/h로 '+fmt(v.gradeTime,1)+'분 유지　|　최고속 '+fmt(v.vmax,0)+' km/h</small>'+checks+'</section>'+
      '<h3>2단 치합 주파수 · NVH</h3><p>40 km/h에서 1초 동안 톱니가 맞물리는 횟수입니다. 막대가 길수록 주파수가 높습니다.</p>'+
      '<div class="cmpGrid">'+mesh+'</div><p>두 세트 모두 0~'+peak+' Hz 기준입니다. 상쇄는 하중이 고르게 나뉜 경우의 1차 치합 성분 예측입니다. 실제 진동 크기와 소음은 공진 및 전달 경로에 따라 달라집니다.</p>';
    q.compared=key;
  }
