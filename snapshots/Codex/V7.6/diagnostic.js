// Presentation only. The domain solvers own all pass/fail decisions.
window.designReview=(items)=>{
 const levels={error:'수정 필요',warn:'설계 검토',check:'확인 필요',pass:'조건 충족',na:'미적용'};
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const ordered=items.slice().sort((a,b)=>Object.keys(levels).indexOf(a[0])-Object.keys(levels).indexOf(b[0]));
 if(!ordered.length)return '';
 const render=([level,title,reason,action,meter])=>{
   let gauge='';
   if(meter){
     const [rpm,max]=meter;
     const limit=100*max/Math.max(max*1.12,rpm);
     const fill=limit*Math.min(1,rpm/max),excess=Math.max(0,limit*(rpm/max-1));
     gauge='<div class="drTrack" aria-hidden="true"><i style="width:'+fill+'%"></i><i style="width:'+excess+'%"></i><em style="left:'+limit+'%"></em></div>';
   }
   return '<div class="drItem" data-level="'+level+'"><div><span>'+levels[level]+'</span> '+esc(title)+'</div>'+
    (reason?'<div>'+esc(reason)+'</div>':'')+gauge+(action?'<div class="drAction">'+esc(action)+'</div>':'')+'</div>';
 };
 return '<div class="drPanel" aria-live="polite">'+render(ordered[0])+(ordered.length>1?'<details><summary>나머지 판정 '+(ordered.length-1)+'건 보기</summary>'+ordered.slice(1).map(render).join('')+'</details>':'')+'</div>';
};

// Summarise the same rows as the detailed audit without changing any verdict.
window.reviewVerification=function(rows,v){
 const notes=[],pending=new Map();
 for(const row of rows){
  if(row.status==='NOT TESTED'){
   const group=row.name.includes('베어링')?'베어링 수명·지지반력은 지지 구조와 정격이 필요합니다.':
    row.name.includes('콘솔')?'콘솔 오류는 브라우저에서 별도로 확인합니다.':
    row.name.includes('가로 넘침')?'화면 폭은 기기별로 확인합니다.':
    row.name.includes('Worker')?'탐색은 작업을 나누어 실행하며 Web Worker를 사용하지 않습니다.':row.name;
   pending.set(group,(pending.get(group)||0)+1);
  }
  if(row.status==='FAIL')notes.push(['error',row.name,row.detail,'아래 교차 검증표에서 입력 조건과 계산값을 확인하세요.']);
  if(row.status!=='WARNING')continue;
  if(row.name.startsWith('레펠레티에 뒤 세트')&&rows.some(r=>r.name==='현재 잇수 조립 판정'&&r.status==='WARNING'&&r.detail.includes('레펠레티에')))continue;
  if(row.name==='현재 잇수 조립 판정'){
   notes.push(['warn','조립 위상 확인',row.detail,'피니언을 지정한 각도에 조립할 수 있는지 잇수와 배치 간격을 함께 확인하세요.']);
  }else if(row.name.includes('전위량 x=')){
   notes.push(['warn','7속 뒤 세트 · 전위계수 대조',row.detail,'원본 제원표에서 롱 피니언과 링기어의 전위량을 확인하세요.']);
  }else notes.push(['warn',row.name,row.detail]);
 }
 if(!v.ok)notes.unshift(['error','단별 계산 확인 필요','아래 표의 기어비와 토크·동력 평형 잔차를 확인하세요.']);
 if(v.overspeed_count)notes.push(['check','자유 요소 회전수 확인',v.overspeed_count+'건이 입력 회전수의 2배를 넘습니다.','선별 기준입니다. 부품별 허용 rpm과 비교하세요.']);
 for(const [title,n] of pending)notes.push(['na','내장 검사 제외 · '+n+'건',title]);
 return designReview(notes);
};
