  // Page 3 targets. Keep the reference vehicle and the actual tooth model separate.
  function hev64Inputs(base,G,tow){
    var x=JSON.parse(JSON.stringify(base));
    Object.assign(x.veh,{mass:3000,addMass:0,towMass:tow?5000*0.45359237:0,tireR:0.37,vmax:210,accel100:0});
    Object.assign(x.target,{i1:3.6,i2:2.05,i4:0.75});
    Object.assign(x.drive,{gpMin:3.14,gpMax:3.14,GMin:G,GMax:G,atNm:460,p3Nm:350,p2Always:1,p3Always:1});
    Object.assign(x.p2,{tDrive:264,pDrive:54,nMax:6600});
    Object.assign(x.p3,{tDrive:350,pDrive:80,nMax:19000});
    return x;
  }
  function hev64Compare(base,G,speed){
    var x=hev64Inputs(base,G,false),ctx=v24Ctx(x),cfg={i1:3.6,i4:.75,gp:3.14,G:G};
    var wheel=210/3.6*60/(2*Math.PI*x.veh.tireR),p3=wheel*G*cfg.gp;
    var tow=v24Ctx(hev64Inputs(base,G,true)),v=x.veh.gradeSpeed;
    var pull=v24Point(tow,cfg,{gear:2,vKmh:v,scenario:'hev'});
    var points=[1,2,3,4].map(function(gear){
      return v24Point(ctx,cfg,{gear:gear,vKmh:speed,scenario:'hev'});
    });
    return {G:G,p3:p3,p2:wheel*G*cfg.i4,points:points,pull:pull,
      top:v24BestPoint(ctx,cfg,210,'hev',false),road:v24RoadForce(ctx,210,0),
      required:v24RoadForce(tow,v,x.veh.gradePct),total:G*cfg.gp};
  }
  function hev64Panel(){
    var box=$('hev64'); if(!box)return;
    var b=v24.inp,v=Math.abs(v24.chartSpeed);
    var html='<h3 class="sheet-h">P2 + P3　4단 HEV · 제안 사양 비교</h3>'+
      '<p class="hint">GVW 3,000 kg · 동반경 0.37 m · 210 km/h · 전륜 P3 → 아이들 I → M 합성 3.14 · 견인 시에만 5,000 lb 추가<br>'+
      'P2 264 N·m / 54 kW / 6,600 rpm　·　P3 350 N·m / 80 kW / 19,000 rpm</p>'+
      '<div class="v24-actions"><button type="button" data-v24-act="hev3759">FGR 3.759 적용</button>'+
      '<button type="button" data-v24-act="hev3510">FGR 3.510 적용</button>'+
      '<button type="button" data-v24-act="hevTow">견인 5,000 lb 설정</button>'+
      '<button type="button" data-v24-act="hevSolo">견인 해제</button></div>'+
      '<p class="hint">적용 시 정수 잇수 후보를 위해 gp와 FGR을 목표 ±1%로 탐색합니다. 범위는 변경할 수 있습니다. 기존 잇수와 외접기어는 유지합니다. 아래 비교는 두 제안 사양을 고정하고 엔진 곡선, 배터리 한도, 효율, 등판 조건은 현재 입력을 사용합니다.</p>'+
      '<p class="hint">컨셉 자료의 2단 2.05는 참고값입니다. 1단 3.60과 4단 0.75를 적용하면 2단은 1.65입니다. 위 레버선도에서 1단과 4단에 따른 변화를 확인하실 수 있습니다.</p>';
    if(v24Missing().length){box.innerHTML=html+'<p>필수 입력을 확인하십시오.</p>';return}
    var a=[3.759,3.510].map(function(G){return hev64Compare(b,G,v)});
    html+='<p class="hint">현재 입력 · 4AT 한도 '+(b.drive.atNm?fmt(b.drive.atNm,0)+' N·m':'미적용')+'　P3 한도 '+(b.drive.p3Nm?fmt(b.drive.p3Nm,0)+' N·m':'미적용')+'　견인 '+fmt(b.veh.towMass,1)+' kg　FGR 탐색 '+fmt(b.drive.GMin,4)+' ~ '+fmt(b.drive.GMax,4)+'</p>';
    html+=v24Table("최고속 회전수와 구동력 · 4단 구조 기준",["FGR","P3 총감속비","210 km/h P3 rpm","4단 P2 rpm","210 km/h 구동력 여유","2단 견인 여유"],
      a.map(function(r){return [fmt(r.G,3),fmt(r.total,4),hybInt(r.p3)+(r.p3>19000?' 초과':' 이내'),
        hybInt(r.p2)+(r.p2>6600?' 초과':' 이내'),r.top.allMechFail?'회전 제한':fmt(r.top.fWheel-r.road,0)+' N',
        r.pull.mechOk?fmt(r.pull.fWheel-r.required,0)+' N':'회전 제한'];}));
    html+='<p class="hint">견인 조건은 '+fmt(b.veh.gradeSpeed,1)+' km/h, 경사 '+fmt(b.veh.gradePct,1)+'%, 총 5,268 kg입니다. 순간 구동력에서 주행저항을 뺀 값입니다. 트레일러 공력 변화와 수직하중, 열 지속성은 제외합니다.</p>';
    html+=v24Table("단별 동력 분담 · "+fmt(v,1)+" km/h 병렬 HEV",["FGR","단","기어비","P2 rpm","P3 rpm","엔진 + P2 N·m","P3 N·m","구동력 N","제한"],
      a.flatMap(function(r){return r.points.map(function(p){return [fmt(r.G,3),p.gear,fmt(p.iAT,2),hybInt(p.nIn),hybInt(p.nP3),
        fmt(p.tEng+p.tP2,1),fmt(p.tP3,1),fmt(p.fWheel,0),p.mechOk?(p.limits.join(' · ')||'—'):p.mechReasons.join(' · ')];})}));
    html+='<p class="hint">4AT 입력은 엔진과 P2 합계 460 N·m, P3 감속부는 모터축 350 N·m를 상한으로 둡니다. P3는 변속부 뒤에서 합류합니다. 회전수 충족만으로 최고속과 견인 성능을 보장할 수 없습니다. 0→100 km/h는 상대 비교 대상입니다.</p>';
    box.innerHTML=html;
  }
  function reviewHEV(perf,miss){
    if(miss.length)return designReview([['check','차량 성능 계산 보류',miss.join(' · '),'표시된 항목만 확인하세요. 나머지 제원은 기존 가정값을 유지할 수 있습니다.']]);
    const hints={
      launch:'1단 총감속비와 타이어 접지 한도를 확인하세요.',
      grade:'등판 시간 동안 모터 연속 출력과 배터리 잔량을 확인하세요.',
      accel:'출발 구동력과 변속 중 토크 보상, 배터리 방전 한도를 확인하세요.',
      overtake:'추월 속도 구간의 사용 단수와 모터 출력 한도를 확인하세요.',
      vmax:'회전수 제한을 먼저 확인하고 최고속에서 구동력과 주행저항을 비교하세요.',
      cruise:'순항 기어비와 주행저항을 확인하세요. 목표 회전수 허용 범위는 ±30%입니다.',
      ev:'EV 목표 속도에서 모터 회전수와 구동력을 확인하세요.',
      rev:'후진은 엔진 분리 조건입니다. P2·P3 역구동 토크와 접지 한도를 확인하세요.',
      p2over:'최고속에서 4단 기어비와 최종감속비를 함께 확인하세요.',
      p3over:'P3 감속비와 최종감속비의 곱을 낮추고 등판 성능을 다시 확인하세요.',
      nop3launch:'P3 없이 출발 가능한 1단비와 P2 토크를 확인하세요.',
      nop3grade:'P3 없이 지속 가능한 엔진·P2 연속 출력을 확인하세요.'
    };
    const rows=perf.cons.filter(c=>!c.ok).map(c=>[
      c.key==='p2over'||c.key==='p3over'?'error':'warn','현재 사양 · '+c.label,c.detail,hints[c.key]]);
    if(!rows.length)rows.push(['pass','현재 사양 · 평가한 성능 조건 충족','현재 입력과 가정값 기준입니다.']);
    if(!perf.inp.veh.accel100)rows.push(['na','0→100 km/h 목표 시간','목표 시간이 0이므로 필수 판정에서 제외했습니다.']);
    return designReview(rows);
  }
