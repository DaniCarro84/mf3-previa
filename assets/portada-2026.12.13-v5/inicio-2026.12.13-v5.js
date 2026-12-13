(() => {
  const box=document.querySelector('.mf-show');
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
    play.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><path d="'+(auto?'M9 5V19M15 5V19':'M7 5L19 12L7 19Z')+'"/></svg>';play.setAttribute('aria-label',auto?'Pausar carrusel':'Reproducir carrusel');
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
(()=>{
const root=document.querySelector('.drawing'),frame=root.querySelector('.plate'),stops=[...root.querySelectorAll('.stops button')],play=root.querySelector('.play'),note=root.querySelector('.note'),dialog=document.querySelector('.sheet'),close=dialog.querySelector('.sheet-close'),place=document.createComment('lámina');
root.before(place);
const hero=document.querySelector('.mf-arrows button:nth-child(2)'),mode=new URLSearchParams(location.search).get('casa'),home=['1','franjas'].includes(mode),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let now=0,timer=null,touch=null,dragged=false,restore=false,bands=false,interacted=false,split,watch;
let captions=['Dibujo realizado para esta portada a partir del proyecto y la fotografía de la sala terminada.','La mesa de cata mide nueve metros. El plano muestra su posición y la unión de la estructura de acero con la encimera de madera.','La vista en 3D permite comprobar la altura de las lámparas y el paso entre la mesa y los botelleros.','En la sala terminada, una línea de luz recorre la mesa de madera bajo los paneles suspendidos.'];
if(home){
 root.classList.add('residence');
 root.querySelector('.origin').textContent='Vivienda con patio · Propuesta conceptual';
 dialog.setAttribute('aria-label','Vivienda con patio. Propuesta conceptual');
 stops[3].textContent='Materiales';
 root.querySelector('.stops').setAttribute('aria-label','Del boceto a los materiales');
 frame.querySelectorAll('.panel-art').forEach(el=>el.remove());
 frame.prepend(document.querySelector('#mf-home-art').content.cloneNode(true));
 split=document.createElement('button');split.type='button';split.className='split';split.title='Ver las cuatro fases en franjas';split.setAttribute('aria-label','Cuatro fases en franjas');
 split.innerHTML='<svg viewBox="0 0 26 20" aria-hidden="true"><rect x="1" y="2" width="24" height="16"/><path d="M7 2V18M13 2V18M19 2V18"/></svg>';
 root.querySelector('.routebar').append(split);
 captions=['Un olivo junto al patio, el salón abierto al jardín y la cocina al fondo.','El alzado sitúa la cubierta, los apoyos y las carpinterías en relación con el mobiliario.','En el modelo sin acabados se aprecia cómo entra la luz entre los listones de la fachada.','En esta visualización de la vivienda, la madera de la fachada se repite en la cocina y en la biblioteca.','El mismo alzado en cuatro fases. De izquierda a derecha, boceto, plano, modelo en 3D y propuesta de materiales.'];
}
if(!home)frame.querySelectorAll('img[data-file]').forEach(im=>im.src=im.dataset.file);
const frames=[...frame.querySelectorAll('.panel-art')];
function icon(running){play.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="'+(running?'M7 3V17M13 3V17':'M6 3L16 10L6 17Z')+'"/></svg>';play.setAttribute('aria-label',running?'Pausar recorrido':'Reproducir recorrido');play.title=play.getAttribute('aria-label')}
function resume(){if(restore&&hero.getAttribute('aria-label')==='Reproducir carrusel')hero.click();restore=false}
function stop(){clearTimeout(timer);timer=null;icon(false);if(!dialog.open)resume()}
function hold(){if(hero.getAttribute('aria-label')==='Pausar carrusel'){hero.click();restore=true}}
function choose(i,all=false){
 now=(i+4)%4;bands=all;
 frame.classList.toggle('with-bands',bands);
 if(split){split.setAttribute('aria-pressed',String(bands));split.title=bands?'Ver la fase de materiales':'Ver las cuatro fases en franjas'}
 frames.forEach((v,j)=>{v.classList.toggle('live',!bands&&j===now);v.classList.toggle('covered',home&&j<=now);v.setAttribute('aria-hidden',String(!bands&&j!==now));stops[j].setAttribute('aria-pressed',String(!bands&&j===now))});
 note.textContent=captions[all?4:now];frame.setAttribute('aria-label',(dialog.open?'':'Ampliar · ')+(all?'Cuatro fases':stops[now].textContent)+'. '+note.textContent);
}
function go(i,all=false){interacted=true;stop();choose(i,all)}
function advance(){timer=setTimeout(()=>{choose(now+1);if(now===3)stop();else advance()},home?2750:3400)}
function start(){if(timer!==null){stop();return}hold();if(now===3||bands)choose(0);icon(true);advance()}
play.onclick=()=>{interacted=true;start()};
stops.forEach((btn,i)=>btn.onclick=()=>go(i));
if(split)split.onclick=()=>go(bands?3:0,!bands);
root.addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();e.stopPropagation();go(e.key==='End'?3:e.key==='Home'?0:now+(e.key==='ArrowRight'?1:-1));stops[now].focus({preventScroll:true})}});
frame.addEventListener('touchstart',e=>{dragged=false;touch=e.touches[0]},{passive:true});
frame.addEventListener('touchend',e=>{if(!touch)return;const x=e.changedTouches[0].clientX-touch.clientX,y=e.changedTouches[0].clientY-touch.clientY;touch=null;if(Math.abs(x)>35&&Math.abs(x)>Math.abs(y)){dragged=true;go(now+(x<0?1:-1));setTimeout(()=>dragged=false,420)}});
function zoom(){if(dragged||dialog.open)return;interacted=true;stop();hold();dialog.append(root);dialog.showModal();note.hidden=false;frame.removeAttribute('role');frame.removeAttribute('tabindex');choose(now,bands);close.focus({preventScroll:true})}
frame.onclick=zoom;
frame.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();zoom()}};
close.onclick=()=>dialog.close();
dialog.onclose=()=>{stop();place.after(root);note.hidden=true;frame.setAttribute('tabindex','0');frame.setAttribute('role','button');choose(now,bands);frame.focus({preventScroll:true});resume()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
reduced.addEventListener('change',()=>{stop();restore=false});
choose(0,mode==='franjas');icon(false);
requestAnimationFrame(()=>requestAnimationFrame(()=>frame.classList.add('motion')));
if('IntersectionObserver' in window){
 watch=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting&&!dialog.open)stop();
  if(entry.intersectionRatio>=.58&&mode==='1'&&!reduced.matches&&!interacted&&!document.hidden){
    Promise.all([...frame.querySelectorAll('img')].map(img=>img.decode())).then(()=>{
      const pos=frame.getBoundingClientRect();
      if(interacted||document.hidden||reduced.matches||pos.top>innerHeight-60||pos.bottom<60)return;
      interacted=true;start();
    }).catch(()=>{});
  }
 },{threshold:[0,.58]});
 watch.observe(frame);
}
})();
