  function drive70Step(dt){if($('drive70')?.open)drive70.step(dt)}
  const drive70=(()=>{
    const box=document.createElement('dialog');
    box.id='drive70';box.setAttribute('aria-label','전륜 전체 동력 경로');
    document.body.append(box);
    box.innerHTML=`<section>
      <header><strong>전륜 동력</strong><button id="depth71" aria-label="입체 보기" aria-pressed="true">입체</button><button aria-label="그림 축소" id="less70">−</button><button aria-label="그림 확대" id="more70">＋</button><button id="exit70">닫기</button></header>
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
    let depth=true;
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
      const scale=Math.min(352/(Math.max((sum-z.T/2)*a,(z.D+z.O/2)*b)+Math.max(z.T*a,z.O*b)/2),362/(a*sum),362/(b*(z.D+z.O)),126/(a*Math.max(...[...row].map(k=>z[k]))),126/(b*Math.max(z.O,z.D)));
      const pos={};
      function layout(seq,d,y){
        const axis=200+scale*(Math.max((sum-z.T/2)*a,(z.D+z.O/2)*b)-Math.max(z.T*a,z.O*b)/2)/2;
        let x=axis-(seq===row?sum-z.T/2:z.D+z.O/2)*d,f=0;
        for(const k of seq){
          const r=z[k]*d/2;
          pos[k]={x:x+r,y,r,f};x+=2*r;
          nodes[k]={title:k+' '+names[k]+' · '+z[k]+'T ('+tag(k)+')',rpm:rpm[k],torque:tq[k],hz:[Math.abs(rpm[k])*z[k]/60],tip:tip[k]};
          f=(.5-f)%1;
          if(seq.indexOf(k)+1<seq.length)f=(f+z[seq[seq.indexOf(k)+1]]/2)%1;
        }
      }
      layout(row,a*scale,149);layout('DO',b*scale,323);
      const {M,T,O,D,P}=pos;
      const path=(points,c)=>`<path d="${points}" fill="none" stroke="${c}" stroke-width="6" opacity=".25"/><path class="flow70" d="${points}" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="6 10"/>`;
      const txt=(x,y,t,c='#fff',size=16)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" font-weight="700" text-anchor="middle">${t}</text>`;
      const start=k=>`<g data-node="${k}" role="button" aria-label="${names[k]}" tabindex="0">`;
      const tilt=depth ? .78 : 1,thick=depth?12:0;
      let art=`<svg viewBox="0 0 400 410" role="group" aria-label="동력 경로 펼침도"><defs>
        <linearGradient id="metal70" x2=".65" y2=".95"><stop stop-color="#c9e5f4"/><stop offset=".26" stop-color="#6886a3"/><stop offset=".58" stop-color="#edf7ff"/><stop offset="1" stop-color="#7994b2"/></linearGradient>
        <linearGradient id="shaft71"><stop stop-color="#855829"/><stop offset=".32" stop-color="#ffebbb"/><stop offset=".6" stop-color="#c69955"/><stop offset="1" stop-color="#56371c"/></linearGradient>
        <radialGradient id="well71"><stop stop-color="#34516c"/><stop offset=".8" stop-color="#112439"/><stop offset="1" stop-color="#06111d"/></radialGradient>
        <pattern id="mesh71" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 24V0H24" fill="none" stroke="#799bb3" opacity=".12"/></pattern>
        </defs><rect width="400" height="410" fill="url(#mesh71)"/>`;
      const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
      const chip=(x,y,w,t,c)=>`<rect x="${x-w/2}" y="${y-14}" width="${w}" height="27" rx="7" fill="#0c1c2f" stroke="${c}" stroke-opacity=".65"/>`+txt(x,y+5,t,c,15);
      const arrow=(x,y,angle,c)=>`<path d="M-5 -6L4 0L-5 6" transform="translate(${x} ${y}) rotate(${angle})" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`;
      const px=clamp(P.x,27,345),mx=clamp(M.x,px+71,357);
      art+=path('M22 28H319V63H'+mx+'V85L'+M.x+' 149',blue)+path('M'+px+' 80L'+P.x+' 149',mint);
      for(const [x,w,t] of [[6,66,'엔진'],[92,54,'E/C'],[165,52,'P2'],[242,150,'4AT × '+i.toFixed(3)]]){
        art+=(x===242?start('A'):'<g>')+`<rect x="${x}" y="6" width="${w}" height="44" rx="11" fill="#132d48" stroke="${blue}"/>`+txt(x+w/2,34,t,blue)+'</g>';
      }
      art+=chip(px,74,48,'P3',mint)+chip(mx,74,82,'4단 출력',blue);
      art+=`<rect x="${T.x-9}" y="149" width="18" height="174" fill="url(#shaft71)" rx="6"/>`+path('M'+T.x+' 149V323',gold);
      const labelX=clamp(T.x-65,63,332);
      art+=chip(labelX,252,105,'T · O 동축',gold)+arrow(T.x,252,90,gold);
      art+=path('M'+P.x+' 149V219',mint)+path('M'+M.x+' 149V219',blue);
      for(const [k,{x,y,r,f}] of Object.entries(pos)){
        const c='PI'.includes(k)?mint:k==='M'?blue:gold;
        const h=Math.min(15,r*.68);
        art+=start(k)+`<g transform="translate(${x} ${y})">
          <ellipse cy="${thick+4}" rx="${r+2}" ry="${tilt*r+3}" fill="#020b15" opacity=".63"/>
          <g transform="scale(1 ${tilt})">
          <defs><polygon id="teeth71${k}" points="${wheel(z[k],r)}"/></defs>
          ${depth?Array.from({length:8},(_,j)=>`<use href="#spin70${k}" y="${(8-j)*thick/8/tilt}" fill="${j===0?'#0b1725':j===2?'#6c8499':'#415970'}" stroke="#0a1725" stroke-width=".45"/>`).join(''):''}
          <g id="spin70${k}">
            <use href="#teeth71${k}"/>
          </g>
          <use href="#teeth71${k}" id="face71${k}" fill="url(#metal70)" stroke="#091727" stroke-width=".6"/>
          <circle r="${r*.82}" fill="url(#well71)" stroke="${c}" stroke-width="1.6"/>
          <g id="hub71${k}">
          ${Array.from({length:6},(_,j)=>`<g transform="rotate(${60*j})"><path d="M0 0H${r*.8}" stroke="${j?'#708ba6':c}" stroke-width="${r*.14}"/><circle cx="${r*.7}" r="${r*.043}" fill="#0a1929"/></g>`).join('')}
          <circle cx="${r*.87}" r="${Math.max(1.8,r*.043)}" fill="#061525"/>
          </g></g>
          <circle r="${h}" fill="#081423" stroke="${c}" stroke-width="1.5"/>${txt(0,6,k,c)}
          <ellipse rx="${Math.max(24,r)}" ry="${Math.max(24,r*tilt)}" fill="transparent" class="hit70"/></g></g>`;
      }
      // Highlight torque handoff separately from the rotating teeth.
      const mid=clamp(M.x,60,333);
      art+='<g pointer-events="none">'+path('M'+P.x+' 219H'+mid,mint)+path('M'+mid+' 219H'+T.x,gold);
      if(mid-P.x>63)art+=arrow((P.x+mid)/2,219,0,mint);
      if(T.x-mid>63)art+=arrow((T.x+mid)/2,219,0,gold);
      art+=chip(mid,219,86,'M 합류',gold)+txt(clamp(D.x,48,350),404,'디프 출력',gold,15)+'</g>';
      const short={P:'피니언',I:'아이들',M:'합류',T:'전달',O:'출력',D:'디프'};
      $("pick70").innerHTML=[...row+"OD"].map(k=>'<button data-node="'+k+'">'+k+'<small>'+short[k]+'</small></button>').join("");
      $('plot70').innerHTML=art+'</svg>';
      rotors=Object.entries(pos).map(([k,q])=>({els:['spin70','face71','hub71'].map(id=>$(id+k)),offset:q.f*360/z[k],rate:n?rpm[k]/n:0}));
      $('scope70').textContent=(missing.length?'예시 보완 · ':'')+'병렬 구동 가정 · 기어를 누르면 상세 표시';
      $('source70').innerHTML='<p>입체 버튼으로 평면과 전환합니다. 축 방향 펼침도 · 피치원 비례, 배치각 생략. 회전은 입력 기준 저속 재생입니다. 점선은 전달 경로입니다.</p><p>E/C 체결 가정 · 입력 '+num(n)+' rpm, 엔진 '+num(hyb.engT)+' + P2 '+num(hyb.p2T)+' N·m, P3 '+num(tp)+' N·m ('+(v.tp==null?'하이브리드 입력 가정':tag('tp'))+'). 손실과 모터 한계는 제외합니다. 치면 검토용 출력축 하중은 별도입니다.</p><p>'+[...keys].map(k=>k+' '+z[k]+' ('+tag(k)+')').join(' · ')+'</p>';
      size();select(nodes[selected]?selected:'M');step(0);
    }
    function step(dt){
      if(!rotors.length)return;
      phase-=dt*60*state.dir*state.speed;
      flow=(flow+dt*40*state.speed)%16;
      for(const q of rotors)for(const el of q.els)el.setAttribute('transform','rotate('+(q.offset+phase*q.rate)+')');
      box.querySelectorAll('.flow70').forEach(el=>el.setAttribute('stroke-dashoffset',-flow));
    }
    $('open70').onclick=()=>{zoom=1;draw();box.showModal()};
    $('depth71').onclick=()=>{
      depth=!depth;$('depth71').setAttribute('aria-pressed',depth);
      const angle=phase;draw();phase=angle;step(0);
    };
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
