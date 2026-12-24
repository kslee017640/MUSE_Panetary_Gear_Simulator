  // Fixed counts and equal spacing make the two sets independent in this screen.
  function quick68Search(target,opt,locked,metric){
    if(!validLeverPair(target))return {error:"목표 기어비를 확인하세요. 1단은 2 초과, 4단은 0.5 초과 1 미만입니다."};
    const {zsMin,zsMax,zrMin,zrMax,zpMin}=opt;
    if(![opt.n1,opt.n2].every(n=>Number.isSafeInteger(n)&&n>=2&&n<=100)||
      ![opt.module1Mm,opt.module2Mm,opt.maxOuterMm,zpMin].every(x=>Number.isFinite(x)&&x>0)||
      ![opt.minClearM,opt.minBearingSpaceMm].every(x=>Number.isFinite(x)&&x>=0))
      return {error:"피니언 수, 모듈과 공간 조건을 확인하세요."};
    if(!locked&&(![zsMin,zsMax,zrMin,zrMax,zpMin].every(x=>Number.isSafeInteger(x)&&x>0)||
      zsMax<zsMin||zrMax<zrMin||(zsMax-zsMin+1)*(zrMax-zrMin+1)>50000))
      return {error:"상세 탐색에서 선·링 잇수 범위를 확인하세요. 빠른 비교는 세트당 5만 조합까지 지원합니다."};
    const sets=[1,2].map(j=>{
      const n=opt["n"+j],mn=opt["module"+j+"Mm"],goal=j===1?target.i1:target.i4;
      const list=[],stats={tested:0,shape:0,angle:0,fit:0};
      function check(zs,zr){
        stats.tested++;
        const zp=(zr-zs)/2;
        if(![zs,zr].every(z=>Number.isSafeInteger(z)&&z>0)||!Number.isInteger(zp)||zp<zpMin){stats.shape++;return}
        if((zs+zr)%n){stats.angle++;return}
        const a=metric(zs,zr,zp,mn,n,j);
        if(!a.geo.coaxialOk||![a.outer,a.space,a.clrMm].every(Number.isFinite)||
          a.outer>opt.maxOuterMm||a.space<opt.minBearingSpaceMm||
          a.clrMm<=0||a.clrMm<mn*opt.minClearM){stats.fit++;return}
        const ratio=j===1?1+zr/zs:zr/(zs+zr);
        const harmonics=[1,2,3].map(h=>+(h*zs%n===0));
        list.push({zs,zp,zr,n,ratio,err:Math.abs(ratio/goal-1),outer:a.outer,pitch:mn*zr/Math.cos(a.beta*Math.PI/180),gap:a.clrMm,
          harmonics,phase:harmonics.reduce((v,h)=>v+h,0)});
      }
      if(locked)check(locked['Zs'+j],locked['Zr'+j]);
      else for(let s=zsMin;s<=zsMax;s++)for(let r=zrMin;r<=zrMax;r++)check(s,r);
      list.sort((a,b)=>a.err-b.err||a.phase-b.phase||a.outer-b.outer);
      const near=list.filter(x=>x.err<=list[0].err+.02+1e-12);
      return {stats,count:list.length,near};
    });
    if(sets.some(s=>!s.count))return {sets,error:sets.map((s,i)=>s.count?'':(i+1)+'세트').filter(Boolean).join(' · ')+'에서 등간격 후보가 없습니다. '+(locked?'고정한 잇수와 피니언 수를 확인하세요.':'잇수 범위와 허용 외경, 피니언 수를 확인하세요.')};
    const picks=[];
    for(const key of ['err','outer','phase']){
      const [a,b]=sets.map(s=>s.near.slice().sort((x,y)=>x[key]-y[key]||x.err-y.err||x.outer-y.outer)[0]);
      const old=picks.find(p=>p.a===a&&p.b===b);
      if(old){old.keys.push(key);continue}
      const ratios=v24Ratios(a.ratio,b.ratio).ratios;
      picks.push({a,b,keys:[key],ratios,outer:Math.max(a.outer,b.outer),error:Math.max(a.err,b.err)*100});
    }
    return {sets,picks};
  }

  function quick68Art(g,max){
    const R=75*g.outer/max,scale=150*g.pitch/max/g.zr;
    const ring=g.zr*scale/2,sun=g.zs*scale/2,pin=g.zp*scale/2;
    const circle=(x,y,r,fill,stroke,w=1.5)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
    let art=circle(90,90,R,'#365776','#365776',0)+circle(90,90,ring,'#eff4fa','#365776',0)+circle(90,90,sun,'#ffdfa3','#a96510');
    for(let j=0;j<g.n;j++){
      const t=2*Math.PI*j/g.n,x=90+Math.sin(t)*(pin+sun),y=90-Math.cos(t)*(pin+sun);
      art+=circle(x,y,pin,'#a3e5da','#087667')+circle(x,y,2.4,'#087667','none');
    }
    return art;
  }
  function quick68Name(p){
    return p.keys.map(k=>({err:'목표 우선',outer:'작은 외경',phase:'위상 상쇄'})[k]).join(' · ');
  }
  function quick68Disc(g,i,max){
    const art=quick68Art(g,max);
    return '<svg viewBox="0 0 180 184" role="img" aria-label="'+i+'세트 피니언 '+g.n+'개">'+art+
      '<text text-anchor="middle" x="90" y="95" font-size="14" font-weight="750" fill="#613708">'+g.zs+'</text></svg>';
  }
  function quick68Cards(result,opt){
    const info=result.sets?'<details><summary>선별 기준과 제외 내역</summary>'+
      result.sets.map(({stats:t,count},i)=>'<p>세트 '+(i+1)+' · '+t.tested+'개 중 '+count+'개 통과<br>피니언 잇수 제외 '+t.shape+' · 등간격 조립 불가 '+t.angle+' · 동축·외경·공간·간극 제외 '+t.fit+'</p>').join('')+
      '<p>링 외경 한도 '+fmt(opt.maxOuterMm,1)+' mm · 피니언 최소 간극 '+fmt(opt.minClearM,2)+' 모듈 · 베어링 공간 '+fmt(opt.minBearingSpaceMm,1)+' mm 이상</p>'+
      '<p>목표 우선은 1단과 4단의 상대 오차를 각각 최소화합니다. 다른 안은 각 단의 최저 오차에서 2%p 이내로 제한합니다. 외경은 각 링의 소재 외경, 위상은 균등 분담 시 1~3배 치합 성분 중 동위상인 개수를 최소화합니다. 실제 소음과 강도, 차속별 성능은 별도 검토하세요.</p></details>':'';
    if(result.error)return '<p role="alert">'+result.error+'</p>'+info;
    const max=Math.max(...result.picks.map(p=>p.outer));
    return '<section id="rank68"></section>'+package68Panel(result.picks,opt)+'<section id="strength68"></section><div id="compare68"></div><p>노란색은 선기어, 초록색은 피니언, 남색은 링기어입니다. 2단은 두 세트의 잇수에 따라 결정됩니다.</p>'+
      (result.picks[0].error>2.000001?'<p role="alert">가장 가까운 조합도 1단 또는 4단 목표에서 2% 넘게 벗어납니다.</p>':'')+
      '<div class="q68cards">'+result.picks.map((p,i)=>{
      const gears=[p.a,p.b];
      return '<article><h4>'+quick68Name(p)+'</h4>'+
        '<div class="q68pair">'+gears.map((g,k)=>'<div>'+quick68Disc(g,k+1,max)+'<b>세트 '+(k+1)+'</b><br>'+[g.zs,g.zp,g.zr].join(' / ')+' T</div>').join('')+'</div>'+
        '<p class="q68ratios">'+p.ratios.map((v,j)=>'<span>'+(j+1)+'단<br><b>'+fmt(v,3)+'</b></span>').join('')+'</p>'+
        '<p>1·4단 최대 오차 <b>'+fmt(p.error,2)+'%</b><br>최대 링 외경 <b>'+fmt(p.outer,1)+' mm</b><br>최소 간극 <b>'+fmt(Math.min(p.a.gap,p.b.gap),2)+' mm</b></p>'+
        gears.map((g,j)=>'<div class="q68phase">세트 '+(j+1)+g.harmonics.map((v,h)=>'<span class="'+(v?'sum':'cancel')+'">'+(h+1)+'× '+(v?'합산':'상쇄')+'</span>').join('')+'</div>').join('')+
        '<button type="button" data-preview68="'+i+'">레버선도로 보기</button><button type="button" data-save68="'+i+'">이 안을 선택해 JSON 저장</button></article>';
    }).join('')+'</div><p>그림은 기준원과 링 외경을 같은 축척으로 표시합니다. 합산·상쇄는 균등 하중을 가정한 위상 예측입니다. 잇수는 선 / 피니언 / 링 순서입니다. 같은 후보는 한 장에 묶었습니다.</p>'+info;
  }
  var quick68State=null;
  function quick68Config(){
    const o={...adv.opt,n1:pinionCount.cst1,n2:pinionCount.cst2};
    if(v24.status.module==="확정·고정"){o.module1Mm=adv.gstr.set1.mn;o.module2Mm=adv.gstr.set2.mn}
    return o;
  }
  function quick68Key(){
    const o=quick68Config(),t=v24.inp.target;
    const spec=g=>[g.beta,g.alpha,g.b,g.x];
    return JSON.stringify([t.i1,t.i4,v24.status.teeth,v24.status.module,
      cst.Zs1,cst.Zr1,cst.Zs2,cst.Zr2,o.n1,o.n2,o.module1Mm,o.module2Mm,
      o.zsMin,o.zsMax,o.zrMin,o.zrMax,o.zpMin,o.maxOuterMm,o.maxAxialMm,o.minBearingSpaceMm,
      o.minClearM,o.pinDiaMm,adv.geom.rimMm,adv.geom.haStar,adv.geom.hfStar,
      spec(adv.gstr.set1),spec(adv.gstr.set2)]);
  }
  function quick68Reset(){
    const el=$('q68result');if(!el)return;
    quick68State=null;el.replaceChildren();
    impact68Draw();
    if($('lvSource').value==='pick')$('lvSource').value='actual';
    $('lvPick').hidden=true;
  }
  function quick68Update(){
    if(checkingDesign68||v24VerifyRunning||!$('q68caption'))return;
    if(quick68State&&quick68State.key!==quick68Key())quick68Reset();
    compare68Draw();
    const o=quick68Config(),t=v24.inp.target;
    $('q68caption').textContent='목표 1단 '+fmt(t.i1,3)+' · 4단 '+fmt(t.i4,3)+'　|　피니언 '+o.n1+'개 / '+o.n2+'개'+(v24.status.teeth==='확정·고정'?' · 현재 잇수 고정':'');
  }
  function quick68Bind(){
    impact68Bind();
    $('q68report').onclick=report68Open;
    quick68Reset();
    $('q68edit').onclick=()=>{
      const field=document.querySelector('[data-v24="target.i1"]');
      if(field){field.closest('details').open=true;field.focus();field.scrollIntoView({block:'center'})}
    };
    $('q68run').onclick=()=>{
      quick68Reset();quick68Update();lever65Draw();
      const o=quick68Config(),t=v24.inp.target;
      const result=quick68Search(t,o,v24.status.teeth==='확정·고정'?cst:null,
        (zs,zr,zp,mn,n,j)=>optCandMetrics(zs,zr,zp,mn,n,adv.gstr['set'+j]));
      quick68State={key:quick68Key(),result};
      $('q68result').innerHTML=quick68Cards(result,o);compare68Draw();
    };
    $('q68result').onclick=e=>{
      if(e.target.dataset.save68!==undefined)return design68Save(+e.target.dataset.save68);
      const idx=e.target.dataset.preview68;if(idx===undefined)return;
      if(!quick68State||quick68State.key!==quick68Key()){quick68Reset();lever65Draw();return}
      quick68Preview(+idx,true);
    };
  }
  function quick68Preview(idx,scroll){
      quick68State.selected=idx;
      const p=quick68State.result.picks[idx];
      quick68State.preview={i1:p.ratios[0],i4:p.ratios[3]};
      $('lvPick').hidden=false;$('lvPick').textContent='추천안 · '+p.a.zs+'/'+p.a.zr+' · '+p.b.zs+'/'+p.b.zr;
      $('lvSource').value='pick';$('lvView').value='both';$('lever65').open=true;
      lever65Draw();if(scroll)$('lever65').scrollIntoView({block:'start'});
  }