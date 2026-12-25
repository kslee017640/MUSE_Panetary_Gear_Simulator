  function drive70Step(dt){if($('drive70')?.open)drive70.step(dt)}
  const drive70=(()=>{
    const box=document.createElement('dialog');
    box.id='drive70';box.setAttribute('aria-label','전륜 전체 동력 경로');
    document.body.append(box);
    box.innerHTML=`<section>
      <header><strong>전륜 동력 경로</strong><button aria-label="그림 축소" id="less70">−</button><button aria-label="그림 확대" id="more70">＋</button><button id="exit70">닫기</button></header>
      <nav aria-label="전체 경로 설계안">${[...'ABC'].map((a,i)=>'<button data-plan="'+i+'">'+a+'안</button>').join('')}<button id="play70"></button></nav>
      <nav aria-label="4단 기어 선택">${['1단','2단','직결','4단'].map((a,i)=>'<button data-stage="'+(i+1)+'">'+a+'</button>').join('')}</nav>
      <div id="scope70"></div>
      <div class="plot" id="plot70"></div>
      <nav class="pick70" id="pick70" aria-label="기어 상세 선택"></nav><article aria-live="polite" id="info70"></article>
      <details><summary>계산 기준 · 예시값 확인</summary><div id="source70"></div></details>
    </section>`;
    const labels=['미정','가정','목표','확정','예시'];
    const names={P:'P3 피니언',I:'아이들',M:'TR 드라이브 · 합류',T:'TR 드리븐',O:'아웃풋',D:'디프',A:'4단 유성기어 출력'};
    const mint='#62ead0',blue='#84bdff',gold='#ffcb76';
    let selected='M',nodes={},rotors=[],zoom=1,phase=0,flow=0;
    const num=x=>x.toLocaleString('ko-KR',{maximumFractionDigits:1});
    function select(k){
      selected=k;
      box.querySelectorAll('[data-node]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.node===k));
      const a=nodes[k];
      $('info70').innerHTML='<b>'+a.title+'</b><div class="nums">'+
        [[(a.rpm>0?'↻ ':a.rpm<0?'↺ ':'')+num(Math.abs(a.rpm)),'rpm'],[num(a.torque),'N·m'],[a.hz.map(num).join(' / '),k==='A'?'Hz · 1/2세트':'Hz · GMF']].map(([x,y])=>'<div><b>'+x+'</b>'+y+'</div>').join('')+'</div><p>'+a.tip+'</p>';
    }
    function wheel(z,r){
      // One tooth per angular pitch. Phase zero puts a tooth on the positive x-axis.
      const pts=[];
      for(let i=0;i<z;i++)for(const [f,h] of [[-.32,-1],[-.21,0],[-.12,1],[.12,1],[.21,0],[.32,-1]]){
        const a=(i+f)*2*Math.PI/z,d=r*(1+2*h/z);
        pts.push((d*Math.cos(a)).toFixed(2)+','+(d*Math.sin(a)).toFixed(2));
      }
      return pts.join(' ');
    }
    function size(){
      const svg=box.querySelector('svg');
      if(svg)svg.style.width='min('+zoom*100+'%, '+zoom*480+'px)';
      $('less70').disabled=zoom<=1;$('more70').disabled=zoom>=2.5;
    }
    function draw(){
      const s=window.cxFwd.snapshot(),p=s.plans[s.active],v=p.values,ex=window.cxFwd.driveExample;
      const sol=solveCst(),i=sol.ratio;
      box.querySelectorAll('[data-plan]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.plan===s.active));
      box.querySelectorAll('[data-stage]').forEach(b=>{
        const g=CST_GEARS[b.dataset.stage];
        b.setAttribute('aria-pressed',['b1','b2','c1','c2'].every(k=>g[k]===cst[k]));
      });
      $('play70').textContent=state.playing?'정지':'재생';
      rotors=[];phase=0;
      if(sol.status!=='gear'||!(i>0)){
        $('scope70').textContent='4단 변속기의 운전 단수를 선택해 주세요.';
        for(const k of ['plot70','pick70','info70','source70'])$(k).textContent='';
        return;
      }
      const row=v.I?'PIMT':'PMT',keys=row+'ODmubj',z={};
      const missing=[...keys].filter(k=>v[k]==null||v[k]==='');
      for(const k of keys)z[k]=missing.includes(k)?ex[k]:v[k];
      const tag=k=>missing.includes(k)?'미정 → 예시':labels[p.status[k]];
      const n=-state.dir*hyb.inputRpm,m=n/i,pm=z.M/z.P,md=z.T*z.D/(z.M*z.O);
      const rpm={M:m,P:m*pm*(z.I?1:-1),T:-m*z.M/z.T};
      if(z.I)rpm.I=-m*z.M/z.I;
      rpm.O=rpm.T;rpm.D=m/md;
      const tp=v.tp??hyb.p3T,at=(hyb.engT+hyb.p2T)*i;
      const tq={P:tp,M:at+tp*pm};
      if(z.I)tq.I=tp*z.I/z.P;
      tq.O=tq.T=tq.M*z.T/z.M;tq.D=tq.M*md;
      const tip={P:'P3 → M 감속비 '+pm.toFixed(3)+'배 · 디프까지 '+(pm*md).toFixed(3)+'배',
        I:'아이들은 회전 방향을 바꾸며 P → M 감속비는 유지합니다.',
        M:'4단 출력 '+num(at)+' + P3 환산 '+num(tp*pm)+' N·m',
        T:'T와 O는 같은 축에서 같은 속도로 회전합니다.',
        O:'O가 디프 D와 맞물려 최종 감속합니다.',D:'M → D 감속비 '+md.toFixed(3)+'배 · 입력 기준 '+(i*md).toFixed(3)+'배'};
      nodes={A:{title:names.A+' · '+i.toFixed(3)+'배',rpm:m,torque:at,
        hz:[Math.abs(n*(sol.w.S1-sol.w.O)*cst.Zs1)/60,Math.abs(n*(sol.w.S2-sol.w.X)*cst.Zs2)/60],
        tip:$('basis69').textContent}};
      const a=z.m/Math.cos(z.b*Math.PI/180),b=z.u/Math.cos(z.j*Math.PI/180);
      const sum=[...row].reduce((t,k)=>t+z[k],0);
      const scale=Math.min(362/(a*sum),362/(b*(z.D+z.O)),126/(a*Math.max(...[...row].map(k=>z[k]))),126/(b*Math.max(z.O,z.D)));
      const pos={};
      function layout(seq,d,y){
        let x=200-[...seq].reduce((t,k)=>t+z[k]*d/2,0),f=0;
        for(const k of seq){
          const r=z[k]*d/2;
          pos[k]={x:x+r,y,r,f};x+=2*r;
          nodes[k]={title:k+' '+names[k]+' · '+z[k]+'T ('+tag(k)+')',rpm:rpm[k],torque:tq[k],hz:[Math.abs(rpm[k])*z[k]/60],tip:tip[k]};
          f=(.5-f)%1;
          if(seq.indexOf(k)+1<seq.length)f=(f+z[seq[seq.indexOf(k)+1]]/2)%1;
        }
      }
      layout(row,a*scale,149);layout('DO',b*scale,330);
      const {M,T,O,D,P}=pos;
      const path=(points,c)=>`<path d="${points}" fill="none" stroke="${c}" stroke-width="6" opacity=".25"/><path class="flow70" d="${points}" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="6 10"/>`;
      const txt=(x,y,t,c='#fff')=>`<text x="${x}" y="${y}" font-size="16" fill="${c}" font-weight="700" text-anchor="middle">${t}</text>`;
      const start=k=>`<g data-node="${k}" role="button" aria-label="${names[k]}" tabindex="0">`;
      let art=`<svg viewBox="0 0 400 410" role="group" aria-label="동력 경로 펼침도"><defs><linearGradient id="metal70" x2=".7" y2="1"><stop stop-color="#f6feff"/><stop offset=".55" stop-color="#829ab4"/><stop offset="1" stop-color="#dceefa"/></linearGradient></defs>`;
      art+=path('M22 28H303V62H'+M.x+'V149',blue)+path('M'+P.x+' 72V149H'+M.x,mint)+path('M'+M.x+' 149H'+T.x+'L'+O.x+' 330H'+D.x,gold);
      for(const [x,w,t] of [[6,66,'엔진'],[92,54,'E/C'],[165,52,'P2'],[242,150,'4AT × '+i.toFixed(3)]]){
        art+=(x===242?start('A'):'<g>')+`<rect x="${x}" y="6" width="${w}" height="44" rx="11" fill="#132d48" stroke="${blue}"/>`+txt(x+w/2,34,t,blue)+'</g>';
      }
      art+=txt(P.x,78,'P3',mint)+txt(200,246,'T ∥ O  동축',gold);
      for(const [k,{x,y,r,f}] of Object.entries(pos)){
        const c='PI'.includes(k)?mint:k==='M'?blue:gold;
        art+=start(k)+`<g transform="translate(${x} ${y})">
          <g id="spin70${k}"><polygon points="${wheel(z[k],r)}" fill="url(#metal70)" stroke="#091727" stroke-width=".6"/>
          <circle r="${r*.79}" fill="#11283e" stroke="${c}" stroke-width="1.5"/>
          ${Array.from({length:6},(_,j)=>`<path transform="rotate(${60*j})" d="M0 0H${r*.78}" stroke="${j?'#536d86':c}" stroke-width="${r*.13}"/>`).join('')}
          <circle cx="${r*.86}" cy="0" r="${Math.max(1.6,r*.047)}" fill="#082136"/>
          </g><circle r="${Math.min(13,r*.67)}" fill="#081423" stroke="${c}"/>${txt(0,6,k,c)}
          <circle r="${Math.max(23,r)}" fill="transparent" class="hit70"/></g></g>`;
      }
      $("pick70").innerHTML=[...row+"OD"].map(k=>'<button data-node="'+k+'">'+k+'</button>').join("");
      $('plot70').innerHTML=art+'</svg>';
      rotors=Object.entries(pos).map(([k,q])=>({el:$('spin70'+k),offset:q.f*360/z[k],rate:n?rpm[k]/n:0}));
      $('scope70').textContent=(missing.length?'예시 보완 · ':'')+'병렬 구동 가정 · 기어를 누르면 상세 표시';
      $('source70').innerHTML='<p>축 방향 펼침도 · 피치원 비례, 배치각 생략. 회전은 입력 기준 저속 재생입니다. 점선은 전달 경로입니다.</p><p>E/C 체결 가정 · 입력 '+num(n)+' rpm, 엔진 '+num(hyb.engT)+' + P2 '+num(hyb.p2T)+' N·m, P3 '+num(tp)+' N·m ('+(v.tp==null?'하이브리드 입력 가정':tag('tp'))+'). 손실과 모터 한계는 제외합니다. 치면 검토용 출력축 하중은 별도입니다.</p><p>'+[...keys].map(k=>k+' '+z[k]+' ('+tag(k)+')').join(' · ')+'</p>';
      size();select(nodes[selected]?selected:'M');step(0);
    }
    function step(dt){
      if(!rotors.length)return;
      phase-=dt*60*state.dir*state.speed;
      flow=(flow+dt*40*state.speed)%16;
      for(const q of rotors)q.el.setAttribute('transform','rotate('+(q.offset+phase*q.rate)+')');
      box.querySelectorAll('.flow70').forEach(el=>el.setAttribute('stroke-dashoffset',-flow));
    }
    $('open70').onclick=()=>{zoom=1;draw();box.showModal()};
    $('exit70').onclick=()=>box.close();
    $('play70').onclick=()=>{setPlaying(!state.playing);$('play70').textContent=state.playing?'정지':'재생'};
    $('less70').onclick=()=>{zoom=Math.max(1,zoom-.5);size()};
    $('more70').onclick=()=>{zoom=Math.min(2.5,zoom+.5);size()};
    box.addEventListener('click',e=>{
      const b=e.target.closest('button,[data-node]')?.dataset;
      if(b?.node)select(b.node);
      if(b?.plan){window.cxFwd.select(+b.plan);draw()}
      if(b?.stage){setCstGear(b.stage);draw()}
    });
    box.addEventListener('keydown',e=>{
      if(e.target.dataset.node&&['Enter',' '].includes(e.key)){e.preventDefault();select(e.target.dataset.node)}
    });
    return {step};
  })();
