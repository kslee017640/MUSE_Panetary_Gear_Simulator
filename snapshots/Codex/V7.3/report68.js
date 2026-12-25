  function report68Html(q,index){
    const picks=q.result.picks,p=picks[index],m=q.mechanics[index],vs=q.reportVehicles;
    const o=quick68Config(),{rows,winners,allowed}=rank68Rows(picks,q.mechanics,vs,o);
    const win=i=>winners.some(r=>r.i===i);
    const num=(x,d=1)=>Number.isFinite(x)?fmt(x,d):'—';
    const txt=v24Esc,vehicle=vs?.[index],cfg=vehicle?.perf.cfg;
    const name=txt($('q68name').value.trim()||'4단 하이브리드 변속기');
    const date=new Date().toLocaleDateString('ko-KR');
    const title=winners.length?(winners.length>1?'공동 추천':'추천')+'　'+winners.map(r=>quick68Name(picks[r.i])).join(' / '):'추천 보류';
    const table=(headers,body)=>'<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body.map((r,i)=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
    const caps=['C1 + B1','C1 + B2','C1 + C2','C2 + B2'];
    const gears=['X 고정 · S₁ 입력','S₂ 고정 · S₁ 입력','두 클러치 직결','S₂ 고정 · X 입력'];
    const options=rows.map(({i,costs:c,pass,total})=>{
      const a=picks[i],r=q.mechanics[i];
      return [quick68Name(a),num(a.ratios[1],3),num(c[0],2)+'%',num(r.sf,3)+' / '+num(r.sh,3),
        num(r.massKg,2),num(r.outer),c[4]+'/6',pass?total:'—',win(i)?'<b>추천</b>':pass?'통과':'제외'];
    });
    const factors=rows.map(r=>r.why.concat(r.vehicle));
    const note=rows.filter(r=>!r.pass).map(r=>quick68Name(picks[r.i])+' 제외 · '+factors[r.i].map(txt).join(', '));
    const torque=Array.isArray(m.basis.tIn)?m.basis.tIn.map(t=>num(t)).join(' / '):num(m.basis.tIn);
    const weak=Number.isFinite(m.sf)&&Number.isFinite(m.sh)&&m.basis.tInMax>0&&o.minSf>0&&o.minSh>0;
    const stress=weak?(m.sf/o.minSf<=m.sh/o.minSh?'굽힘':'접촉')+' 안전율이 기준 대비 '+
      num(Math.abs(rows[index].costs[1]))+'% '+(rows[index].costs[1]>0?'부족합니다.':'여유가 있습니다.'):'토크 및 안전율 확인이 필요합니다.';
    const flow=window.cxFwd.snapshot(),plan=flow.plans[flow.active],v=plan.values;
    const target=cfg?'성능 계산 · P3→합류축 '+num(cfg.gp,3)+' × 종감속비 '+num(cfg.G,3)+' = '+num(cfg.gp*cfg.G,4)+'배 ('+
      (v24.status.fdr==='확정·고정'?'고정값':'탐색 중간값')+')':'성능 입력 확인 필요';
    const toothRatio=v.M&&v.P?num(v.M/v.P,4)+'배':'미정';
    const diagram='<svg viewBox="0 0 680 92" role="img" aria-label="전륜 동력 경로">'+
      '<path d="M91 22H340V46 M91 69H620" fill="none" stroke="#476e80" stroke-width="2"/>'+
      [[52,22,90,'엔진 + P2'],[181,22,90,'4단 AT'],[52,69,90,'P3 피니언'],...(v.I?[[181,69,90,'아이들 I']]:[]),[340,69,122,'M · 합류'],[493,69,112,'T / O · 동축'],[628,69,90,'디프 D']].map(([x,y,w,t])=>
      '<rect x="'+(x-w/2)+'" y="'+(y-17)+'" width="'+w+'" height="34" rx="7" fill="'+(x===340?'#06796f':'#193b55')+'"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" font-size="15" fill="white">'+t+'</text>').join('')+
      '<path fill="#476e80" d="M127 17l9 5-9 5z M335 43l5 9 5-9z '+(v.I?'M127 64l9 5-9 5z ':'')+'M270 64l9 5-9 5z M428 64l9 5-9 5z M574 64l9 5-9 5z"/></svg>';
    const vehicleRows=vs?.map(({name,perf:f,mesh})=>[name,num(f.launch.fWheel,0),Number.isFinite(f.acc.t)?num(f.acc.t,2):'도달 불가',
      f.sustained.ok?'충족':'미달',f.cons.find(c=>c.key==='vmax').ok?'충족':'미달',mesh.map(n=>num(n)).join(' / ')]);
    const vh=v24.inp.veh;
    return `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>MUSE 4단 설계 검토 · ${name}</title><style>
    @page{size:A4 portrait;margin:10mm}
    *{box-sizing:border-box}body{margin:0;background:#dce5ea;color:#18354b;font:12px/1.45 system-ui,"Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
    main{width:210mm;margin:0 auto;background:white;padding:10mm;min-height:297mm}
    header,.band{display:flex;justify-content:space-between;align-items:center;gap:12px}
    header{font-weight:700;letter-spacing:1px;color:#076b64;border-bottom:2px solid #18354b;padding-bottom:6px}
    h1{font-size:23px;line-height:1.25;margin:10px 0}h2{font-size:15px;margin:13px 0 5px}h2 span,b{color:#006d66}
    .band{background:#e6f5f2;border-left:4px solid #087a71;padding:9px 11px}.band b{font-size:16px}
    .warn{color:#90380f;background:#fff4e6;padding:6px 10px;margin-top:6px}
    p{margin:5px 0;color:#415b70}table{border-collapse:collapse;width:100%;font-size:11.5px;font-variant-numeric:tabular-nums}
    td,th{padding:5px 4px;text-align:center;border-bottom:1px solid #d9e3e9}th{background:#eef3f7;color:#2c4960}
    td:first-child,th:first-child{text-align:left}svg{width:100%;display:block}
    .split{display:grid;grid-template-columns:52% 46%;gap:2%;align-items:center}.split svg{background:#f6f9fc;border-radius:8px}
    .tiny,footer{font-size:11px}footer{margin-top:12px;border-top:1px solid #7894a4;padding-top:6px;color:#3c5467}
    ${note.length||name.length>25?'h1{font-size:19px;margin:5px 0}h2{margin:7px 0 3px}td,th{padding:3px 4px}.warn{font-size:11px;padding:2px 7px;margin-top:2px}p{margin:3px 0}footer{margin-top:6px}':''}
    @media print{main{zoom:${note.join('').length>210?0.85:0.95}}body,main{background:white;width:100%;min-height:0;padding:0;margin:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}section,table,tr{break-inside:avoid}header,h2{break-after:avoid}}
    </style><main><header><span>MUSE　 /　 P2 + P3　 ·　 4AT DESIGN REVIEW</span><span>V7.3　 ${date}</span></header>
    <h1>${name} · 설계 검토</h1>
    <div class="band"><b>${title}</b><span>필수 조건 통과　${allowed.length} / ${rows.length}안</span></div>
    <h2><span>01　</span>후보 비교　·　목표 1단 ${num(v24.inp.target.i1,3)} / 4단 ${num(v24.inp.target.i4,3)}</h2>
    ${table(['후보','2단','오차','굽힘 SF / 접촉 SH','질량 kg','외경 mm','동위상','순위 합','판정'],options)}
    <p class="tiny">1·4단 최대 상대 오차, 강도 여유, 기어 질량, 링 외경, 동위상 성분 수를 같은 비중으로 평가합니다. 순위 합이 작을수록 유리합니다.</p>
    ${note.map(t=>'<div class="warn">'+t+'</div>').join('')}
    <section><h2><span>02　</span>전륜 ${'ABC'[flow.active]}안 경로　·　${v.I?'아이들 '+v.I+'T 포함':'기존 직접 맞물림'}</h2>${diagram}
    <p>전륜 컨셉 목표 P3→M 3.14배　·　전륜안 잇수비 ${toothRatio}　·　${target}</p></section>
    <section><h2><span>03　</span>레버선도와 체결 요소　·　검토 대상 ${quick68Name(p)} ${rows[index].pass?'':'(조건 미달 또는 보류)'}</h2>
    <div class="split">${lever68Svg(p.ratios[0],p.ratios[3],'both')}
    <div>${table(['단','기어비','체결','동력 경로'],p.ratios.map((r,i)=>[(i+1)+'단',num(r,3),caps[i],gears[i]]))}
    <p>X는 링 1과 캐리어 2의 공통축입니다. 주황색 선은 2단과 4단이 공유하는 속도 관계입니다.</p></div></div>
    <p>잇수 (선 / 피니언 / 링)　${[p.a,p.b].map((g,i)=>'세트 '+(i+1)+'　'+[g.zs,g.zp,g.zr].join(' / ')+' T · 피니언 '+g.n+'개').join('　　 ')}　　축 길이 약 ${num(m.axial)} mm</p></section>
    <section><h2><span>04　</span>차량 성능 및 2단 치합 주파수</h2>
    ${vehicleRows?table(['후보','출발력 N','0→100 km/h (초)','등판','최고속','40 km/h 세트 1 / 2 (Hz)'],vehicleRows):'<div class="warn">차량 입력이 부족하거나 감속비 범위가 유효하지 않아 성능 비교를 보류합니다.</div>'}
    <p>총질량 ${num(v24Ctx(v24.inp).mass||null,0)} kg　·　등판 ${num(vh.gradePct)}% / ${num(vh.gradeSpeed)} km/h / ${num(vh.gradeTime)}분　·　목표 최고속 ${num(vh.vmax,0)} km/h</p></section>
    <section><h2><span>05　</span>강도 검토　·　${txt(m.basis.label)} ${torque} N·m</h2>
    <p>요구 SF ≥ ${num(o.minSf,2)}　·　SH ≥ ${num(o.minSh,2)}　|　${quick68Name(p)}의 ${stress}</p>
    ${weak?'<p>굽힘 최소　'+txt(m.sfInfo.elem)+' ('+m.sfInfo.gear+'단)　·　접촉 최소　'+txt(m.shInfo.elem)+' ('+m.shInfo.gear+'단)</p>':''}</section>
    <footer>컨셉 검토용　·　질량은 기어만, 축 길이는 치폭 합에 20 mm를 더한 추정치입니다. 동위상은 균등 하중에서 두 세트의 1~3차 치합 성분을 비교한 값입니다. 실제 소음과 피로 수명은 별도 검증이 필요합니다.</footer></main></html>`;
  }
  function report68Open(){
    if(!quick68State||quick68State.key!==quick68Key())$('q68run').click();
    const q=quick68State;
    if(!q?.result.picks){design68Message(q?.result.error||'후보 조건을 확인하세요.');return}
    compare68Draw();
    const {winners}=rank68Rows(q.result.picks,q.mechanics,q.reportVehicles,quick68Config());
    const dialog=document.createElement('dialog');
    dialog.id='review68';dialog.setAttribute('aria-label','설계 검토 보고서');
    dialog.innerHTML='<div><label>검토 대상 <select></select></label><button type="button">인쇄 · PDF 저장</button><button type="button">보고서 HTML</button><button type="button">닫기</button></div><p>인쇄 창에서 PDF로 저장을 선택하세요. A4 세로, 머리글과 바닥글 해제를 권장합니다.</p><iframe title="설계 검토 보고서 미리보기"></iframe>';
    const sel=dialog.querySelector('select'),frame=dialog.querySelector('iframe');
    const [print,save,close]=dialog.querySelectorAll('button');
    q.result.picks.forEach((p,i)=>sel.add(new Option(quick68Name(p),i)));
    sel.value=String(($('lvSource').value==='pick'?q.selected:null)??winners[0]?.i??0);
    const fit=()=>{
      const doc=frame.contentDocument,main=doc?.querySelector('main');
      if(!main)return;
      const scale=Math.min(1,doc.documentElement.clientWidth/main.offsetWidth);
      doc.body.style.zoom=scale;
    };
    frame.onload=()=>{
      const w=frame.contentWindow;
      w.onbeforeprint=()=>{w.document.body.style.zoom=1};
      w.onafterprint=fit;fit();print.disabled=false;
    };
    sel.onchange=()=>{print.disabled=true;frame.srcdoc=report68Html(q,+sel.value)};
    print.onclick=()=>frame.contentWindow.print();
    save.onclick=()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([frame.srcdoc],{type:'text/html;charset=utf-8'}));
      a.download='MUSE_4AT_'+(+sel.value+1)+'_'+Date.now()+'.html';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    };
    close.onclick=()=>dialog.close();
    dialog.onclose=()=>{window.removeEventListener('resize',fit);dialog.remove()};
    window.addEventListener('resize',fit);
    document.body.appendChild(dialog);dialog.showModal();sel.onchange();
  }
