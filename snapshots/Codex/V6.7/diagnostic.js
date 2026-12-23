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
