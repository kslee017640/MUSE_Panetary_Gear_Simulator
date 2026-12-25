  // Both optimization and quick comparison use the same gear-only estimate.
  function gearPackage68(A,B){
    const b1=A.b||adv.gstr.set1.b,b2=B.b||adv.gstr.set2.b;
    const allowance=20;
    function mass(c,b){
      const g=c.geo;
      const ring=GearGeometry.massInertia({internal:true,
        dOuter:g.ringOuter,da:g.rp.g2.da,b}).massKg;
      const sun=GearGeometry.massInertia({da:g.sp.g1.da,b}).massKg;
      const pin=c.n*GearGeometry.massInertia({da:g.sp.g2.da,b}).massKg;
      return ring+sun+pin;
    }
    return {outer:Math.max(A.outer,B.outer),axial:b1+b2+allowance,
      b1,b2,allowance,massKg:mass(A,b1)+mass(B,b2)};
  }

  function package68Plot(p,m,limit,scale){
    const mid=106,blue='#365776',line='#58758b',teal='#087667';
    const path=(d,color=line,dash='')=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="1.2" stroke-dasharray="'+dash+'"/>';
    const text=(x,y,t)=>'<text x="'+x+'" y="'+y+'" fill="#1a405c" font-size="14" font-weight="650" text-anchor="middle">'+t+'</text>';
    const label='세트 1 외경 '+fmt(p.a.outer,1)+' mm, 세트 2 외경 '+fmt(p.b.outer,1)+' mm, 축 길이 추정 '+fmt(m.axial,1)+' mm';
    let svg='<svg viewBox="0 0 360 235" role="img" aria-label="'+label+'">';
    const r=scale*limit/2;
    for(const [j,g] of [p.a,p.b].entries()){
      const x=j?286:74;
      svg+=text(x,19,'세트 '+(j+1))+
        '<circle cx="'+x+'" cy="'+mid+'" r="'+r+'" stroke="#8099ab" stroke-width="1.3" stroke-dasharray="4 3" fill="#f5f9fc"/>'+
        '<g transform="translate('+(x-90)+' '+(mid-90)+')">'+quick68Art(g,150/scale)+'</g>'+
        text(x,199,'Ø '+fmt(g.outer,1))+
        text(x,220,'치폭 '+fmt(j?m.b2:m.b1,1));
    }
    const left=180-scale*m.axial/2,right=360-left;
    const rect=(x,y,w,h,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>';
    svg+=text(180,19,'옆면');
    const gap=scale*m.allowance;
    svg+=rect(left+scale*m.b1,mid-r,gap,2*r,'#e4ebf1');
    for(const [j,g] of [p.a,p.b].entries()){
      const w=scale*(j?m.b2:m.b1),x=j?right-w:left;
      const R=scale*g.outer/2,P=scale*g.pitch/2,S=P*g.zs/g.zr;
      svg+=rect(x,mid-R,w,2*R,blue)+rect(x,mid-P,w,2*P,'#90dace')+
        rect(x,mid-S,w,2*S,'#ffcf78')+
        path('M'+x+' '+(mid-P)+'h'+w+'M'+x+' '+(mid+P)+'h'+w,teal);
    }
    svg+=path('M'+(left-7)+' '+mid+'H'+(right+7),blue,'5 2')+
      path('M'+left+' 177v10m0 -5H'+right+'m0 -5v10')+
      text(180,199,fmt(m.axial,1))+text(180,220,'축 길이');
    return svg+'</svg>';
  }
  function package68Length(length,limit){
    const spare=limit-length;
    return '<p'+(spare<0?' role="alert"':'')+'>공통 축 길이 '+fmt(length,1)+' mm · 한도 '+fmt(limit,1)+' mm · '+
      fmt(Math.abs(spare),1)+' mm '+(spare<0?'초과 · 치폭과 설치 공간을 확인하세요.':'여유')+'</p>';
  }
  function package68Panel(picks,o){
    const rows=picks.map(p=>{
      const part=(g,j)=>optCandMetrics(g.zs,g.zr,g.zp,o['module'+j+'Mm'],g.n,adv.gstr['set'+j]);
      return gearPackage68(part(p.a,1),part(p.b,2));
    });
    const limit=o.maxOuterMm,scale=Math.min(136/limit,58/Math.max(...rows.map(m=>m.axial)));
    const min=Math.min(...rows.map(m=>m.outer));
    return '<section id="package68"><h3>두 기어 세트의 설치 공간</h3>'+
      '<p>점선은 허용 링 외경 Ø '+fmt(limit,1)+' mm입니다. 정면과 옆면은 모든 후보에 같은 축척을 적용했습니다.</p>'+
      package68Length(rows[0].axial,o.maxAxialMm)+
      '<div class="pkgKey"><span>선기어</span><span>피니언</span><span>링기어</span><span>축 방향 여유 가정</span></div>'+
      '<div class="pkgGrid">'+rows.map((m,i)=>{
        const p=picks[i],delta=m.outer-min;
        return '<div class="pkgCard"><h4>'+quick68Name(p)+'</h4>'+
          package68Plot(p,m,limit,scale)+
          '<div class="pkgSize"><b>Ø '+fmt(m.outer,1)+' × '+fmt(m.axial,1)+' mm</b><span>'+
          (delta<.05?'최소 외경':'최소 대비 +'+fmt(delta,1)+' mm')+'</span></div>'+
          '<p>외경 한도까지 '+fmt(limit-m.outer,1)+' mm<br>기어 질량 추정 '+fmt(m.massKg,2)+' kg</p></div>';
      }).join('')+'</div><p>단위는 mm입니다. 축 길이는 두 치폭에 여유 '+rows[0].allowance+
      ' mm를 더한 추정치입니다. 옆면의 회색 띠는 여유를 한곳에 모아 표시했습니다.</p>'+
      '<details><summary>크기와 질량의 계산 범위</summary><p>가장 큰 링기어 소재 외경과 두 세트의 축 길이를 비교합니다. 외경 여유는 지름 차이입니다. 하우징과 클러치, 베어링을 포함한 변속기 전체 크기는 별도 검토가 필요합니다.</p>'+
      '<p>강재 원판과 고리로 선기어·피니언·링기어 질량을 근사했습니다. 이 사이 공간과 축 구멍은 빼지 않았으며 캐리어와 축은 제외했습니다.</p></details></section>';
  }
