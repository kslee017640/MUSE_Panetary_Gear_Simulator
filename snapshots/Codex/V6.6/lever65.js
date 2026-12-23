  function lever65Draw(){
    const host=$("lever65");
    if(!host?.open)return;
    const source=$("lvSource").value,view=$("lvView").value,manual=source==="demo";
    $("lvSliders").hidden=!manual;
    const cfg=manual?{i1:+$("lv1").value,i4:+$("lv4").value}:source==="actual"?v24CurrentCfg():v24.inp.target;
    const {i1,i4}=cfg,plot=$("lvPlot"),stats=$("lvNumbers"),note=$("lvNote");
    $("lvSave").disabled=!(i1>1&&i4>0&&i4<1&&Number.isFinite(i1));
    if(!(i1>1&&i4>0&&i4<1&&Number.isFinite(i1))){
      stats.textContent="1단은 1보다 크고 4단은 0과 1 사이여야 합니다.";
      plot.replaceChildren();note.textContent="";return;
    }
    const {ratios,k1,k2}=v24Ratios(i1,i4);
    stats.innerHTML=ratios.map((v,i)=>'<b>'+ (i+1)+'단　'+fmt(v,3)+'</b>').join("");
    stats.append(source==="actual"?"선 / 링 잇수　"+cst.Zs1+" / "+cst.Zr1+"　·　"+cst.Zs2+" / "+cst.Zr2:
      manual?"두 레버의 길이를 조절해 보십시오.":"2단 목표는 참고값입니다.");
    const messages={
      both:"같은 출력 속도에서 2단과 4단은 S₂를 고정합니다. 주황색 선을 따라 X에서 S₁으로 이동하면 2단 입력점이 보입니다.",
      first:"C1과 B1을 체결합니다. X를 고정하고 출력점을 지나 S₁까지 연장한 높이가 1단 입력 속도입니다.",
      fourth:"C2와 B2를 체결합니다. S₂를 고정하고 X로 입력합니다. 출력 속도가 입력 속도보다 높습니다.",
      second:"C1과 B2를 체결합니다. 4단과 같은 선에서 입력점이 X에서 S₁으로 옮겨갑니다. S₁의 가로 위치는 1단에서 이미 정해졌습니다.",
      third:"C1과 C2를 함께 체결하면 S₁과 X의 속도가 같아집니다. 모든 요소가 같은 속도로 회전합니다."
    };
    note.textContent=messages[view];
    const ink="#102d42",green="#008373",blue="#245bca",red="#c44418",gray="#536b7a";
    const L=104,R=967,dx=(R-L)/(i1+k2),X=L+k2*dx,O=X+dx;
    const zero=145+400*i1/(i1+k2),dy=400/(i1+k2),out=zero-dy;
    const y=r=>zero-r*dy,one=view==="both"||view==="first",shared=["both","second","fourth"].includes(view);
    let svg='<svg viewBox="0 0 1080 625" role="img" aria-label="출력 속도를 고정한 4단 공통 레버선도" style="font-family:system-ui,sans-serif">';
    const line=(x,y,u,v,c,w=2,d="")=>svg+='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+(d||"none")+'" stroke-linecap="round"/>';
    const text=(x,y,s,c=ink,size=18,anchor="middle")=>svg+='<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" text-anchor="'+anchor+'" font-weight="700">'+s+'</text>';
    const dot=(x,y,c,r=8)=>svg+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="white" stroke="'+c+'" stroke-width="5"/>';
    const chip=(x,y,s,c)=>{svg+='<rect x="'+(x-73)+'" y="'+(y-18)+'" width="146" height="36" rx="9" fill="'+c+'"/>';text(x,y+6,s,"white",17)};
    const brake=(x,s,c)=>{svg+='<path d="M'+x+' '+zero+'l-13 20h26z" fill="'+c+'"/>';line(x-16,zero+23,x+16,zero+23,c,3);dot(x,zero,c);chip(x,zero+51,s,c)};
    const dense=dx<121;
    line(L,88,R,88,gray,6);line(X,88,O,88,green,7);
    for(const [x,s,desc] of [[L,"S₂","선기어 2"],[X,"X","링 1 · 캐리어 2"],[O,"OUT","캐리어 1 · 링 2"],[R,"S₁","선기어 1"]]){
      line(x,88,x,557,"#c9d7df",1.5,"5 6");dot(x,88,x===O?green:ink,6);
      text(x,36,s,x===O?green:ink,23);
      if(!dense||x===L||x===R)text(x,63,desc,gray,15);
    }
    line(48,zero,1032,zero,ink);text(1030,zero+25,"정지",gray,15);
    line(48,out,1032,out,green,2,"7 6");
    text(26,138,"속도 ↑",gray,14,"start");
    if(one){
      line(L,y(-k2),R,y(i1),blue,5);dot(R,y(i1),blue);dot(L,y(-k2),blue,6);
      chip(R-98,y(i1),"1단  C1 입력",blue);brake(X,"1단  B1 고정",blue);
      text(L+10,570,"S₂ 역회전",blue,16);
    }
    if(shared){
      line(L,zero,R,y(ratios[1]),red,6);
      brake(L,view==="both"?"2·4단  B2 고정":"B2 고정",red);
      if(view!=="second"){
        dot(X,y(i4),red,10);
        line(X-8,y(i4)-9,X-36,y(i4)-43,red,3);
        chip(X-93,y(i4)-58,"4단  C2 입력",red);
      }
      if(view!=="fourth"){
        dot(R,y(ratios[1]),red,11);
        chip(R-12,y(ratios[1])-41,"2단  C1 입력",red);
      }
    }
    if(view==="third"){
      line(L,out,R,out,green,6);dot(L,out,green);dot(X,out,green);dot(R,out,green);
      chip(X,out-40,"C2 입력",ink);chip(R,out-40,"C1 입력",ink);
    }
    dot(O,out,green,11);
    line(O+10,out+10,O+33,out+36,green,3);text(O+39,out+44,"출력",green,18,"start");
    text(540,607,"가로 위치는 두 세트의 잇수비로 결정됩니다. 각 단의 출력 속도는 같은 높이에 맞췄습니다.",gray,17);
    plot.innerHTML=svg+'</svg>';
  }
  function lever65Bind(){
    const box=$("lever65");
    box.addEventListener("toggle",lever65Draw);
    box.addEventListener("input",lever65Draw);
    $("lvReset").onclick=()=>{
      $("lvSource").value="actual";$("lvView").value="both";$("lv1").value=3.6;$("lv4").value=.75;lever65Draw();
    };
    $("lvSave").onclick=()=>{
      const chart=$("lvPlot").querySelector("svg");
      if(!chart)return;
      const copy=chart.cloneNode(true);
      copy.setAttribute("width","1080");copy.setAttribute("height","625");
      copy.insertAdjacentHTML("afterbegin",'<rect width="1080" height="625" fill="white"/>');
      const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:"image/svg+xml"}));
      const a=document.createElement("a");a.href=url;a.download="P2_P3_4AT_"+$("lvView").value+".svg";a.click();
      setTimeout(()=>URL.revokeObjectURL(url),5000);
    };
    $("lvFile").onclick=()=>{
      const a=document.createElement("a");a.href=$("lvOriginal").src;a.download="P2_P3_4AT_Lever.svg";a.click();
    };
    lever65Draw();
  }
