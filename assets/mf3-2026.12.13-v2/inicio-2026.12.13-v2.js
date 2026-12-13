(() => {
  const box=document.querySelector('.mf-show');
  if (new URLSearchParams(location.search).get('guia')==='1') {
    const title=document.querySelector('.home-module h1');
    const heading=document.createElement('h2');
    heading.className=title.className;heading.textContent=title.textContent;title.replaceWith(heading);
    const guide=document.getElementById('mf-guide').content.cloneNode(true);
    const label=guide.querySelector('[data-title]'),h1=document.createElement('h1');
    h1.textContent=label.textContent;label.replaceWith(h1);box.after(guide);
    box.querySelector('.mf-sign').textContent='Mediterranean Fusion · Valladolid';
  }
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const panels=[...box.querySelectorAll('article')],steps=[...box.querySelectorAll('.mf-steps button')];
  const [prev,play,next]=box.querySelectorAll('.mf-arrows button');
  let i=0,auto=!motion.matches,handle,touch,visible=true;
  function show(n){
    i=(n+panels.length)%panels.length;
    panels.forEach((v,k)=>{v.inert=k!==i;steps[k].setAttribute('aria-pressed',String(k===i))});
  }
  function run(value){
    auto=value;clearInterval(handle);
    play.textContent=auto?'Ⅱ':'▶';play.setAttribute('aria-label',auto?'Pausar carrusel':'Reproducir carrusel');
    if(auto && !document.hidden && visible)handle=setInterval(()=>show(i+1),5000);
  }
  function go(n){run(false);show(n)}
  box.querySelector('.mf-controls').hidden=false;
  prev.onclick=()=>go(i-1);next.onclick=()=>go(i+1);play.onclick=()=>run(!auto);
  steps.forEach((v,k)=>v.onclick=()=>go(k));
  box.addEventListener('focusin',e=>{if(e.target!==play)run(false)});
  box.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();go(i+(e.key==='ArrowRight'?1:-1));steps[i].focus();
  });
  box.addEventListener('touchstart',e=>touch=e.touches[0],{passive:true});
  box.addEventListener('touchcancel',()=>touch=null);
  box.addEventListener('touchend',e=>{
    if(!touch)return;
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy))go(i+(dx<0?1:-1));touch=null;
  });
  document.addEventListener('visibilitychange',()=>run(auto));
  motion.addEventListener('change',()=>run(false));
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;run(auto)}).observe(box);
  run(auto);
})();
