// UI in mm. HEV stores metres, FWD stores millimetres.
window.tireRadiusUI=(()=>{
 const mm=m=>Number.isFinite(m)?Number((m*1000).toFixed(9)):null;
 const pending=x=>Number.isFinite(x)&&x<2;
 function show(input,hint){
  const x=input.valueAsNumber;
  const invalid=input.validity.badInput||pending(x);
  if(invalid)input.setAttribute('aria-invalid','true');
  else input.removeAttribute('aria-invalid');
  const candidate=mm(x);
  let message='예시　0.370 m → 370 mm';
  if(invalid)message='양수인 동반경을 mm로 입력하십시오. 예시 370 mm';
  else if(Number.isFinite(x))message=x+' mm · '+Number((x/1000).toFixed(9))+' m';
  const unusual=x>=2&&(x<100||x>1500);
  if(unusual)message+=' · 승용차 기준으로 단위와 소수점을 확인하십시오.';
  hint.classList.toggle('radiusAlert',invalid||unusual);
  if(invalid&&x>0&&candidate>=100&&candidate<=1500){
   message='현재 '+x+' mm입니다. m로 입력하셨다면 변환하십시오.';
   hint.textContent=message+' ';
   const b=document.createElement('button');
   b.type='button';b.textContent=candidate+' mm로 변환';
   // Keep focus until conversion. A blur can resize the results above this field.
   b.onmousedown=e=>e.preventDefault();
   b.onclick=()=>{
    input.value=String(candidate);
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
   };
   hint.appendChild(b);
  }else hint.textContent=message;
  return !invalid;
 }
 return {mm,pending,show};
})();
