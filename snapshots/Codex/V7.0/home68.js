(function(){
  const id=s=>document.getElementById(s),menu=id('modeMenu'),nav=id('homeNav');
  const layout=id('homeLayout'),form=id('homeForm');
  const mobile=matchMedia('(max-width:700px)');
  function placeNav(){
    if(mobile.matches&&form.hidden)document.querySelector('#modeCst .playback').after(nav);
    else form.before(nav);
  }
  mobile.addEventListener('change',placeNav);placeNav();
  const label=()=>{id('modeTitle').textContent=menu.querySelector('[aria-pressed=true][data-mode]').firstChild.textContent};
  label();
  menu.addEventListener('click',e=>{
    if(!e.target.closest('[data-mode]'))return;
    label();menu.open=false;
    if(!id('modeCst').hidden)show('motion');
  });
  function show(view){
    const design=view==='form';
    form.hidden=!design;layout.hidden=design;id('planBar69').hidden=design;placeNav();
    nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.home===view)));
    window.dispatchEvent(new Event('resize'));
    if(view==='motion'||design)document.querySelector('.wrap').scrollTop=0;
    else id(view).scrollIntoView({block:'start'});
  }
  id('basis69').onclick=()=>id('tooth69').scrollIntoView({block:'start'});
  nav.onclick=e=>{const b=e.target.closest('button');if(b)show(b.dataset.home)};
  document.querySelectorAll('.homeBack').forEach(b=>b.onclick=()=>show('motion'));
  for(const el of [id('view2dBtn'),id('view3dBtn'),id('tabBtnMain')])
    el.addEventListener('click',()=>{if(!id('modeCst').hidden)show('motion')});
})();
