(()=>{
 'use strict';
 const slides=[...document.querySelectorAll('.slide')];
 const viewport=document.getElementById('viewport'),frame=document.getElementById('frame'),stage=document.getElementById('stage');
 const prev=document.getElementById('prev'),next=document.getElementById('next'),hint=document.getElementById('hint');
 let index=0,build=0;
 const reveals=()=>[...slides[index].querySelectorAll('.reveal')];
 slides.forEach((slide,i)=>{
  slide.setAttribute('data-component','slide-'+(i+1)+' '+slide.dataset.label);
  slide.querySelector('.pg').textContent=String(i+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0');
 });
 function fit(){const scale=Math.min(viewport.clientWidth/1280,viewport.clientHeight/720);frame.style.width=1280*scale+'px';frame.style.height=720*scale+'px';stage.style.transform='scale('+scale+')';}
 function render(){
  slides.forEach((slide,i)=>{slide.classList.toggle('on',i===index);slide.setAttribute('aria-hidden',String(i!==index));slide.inert=i!==index;});
  reveals().forEach((el,i)=>{el.classList.toggle('pending',i>=build);el.setAttribute('aria-hidden',String(i>=build));});
  slides[index].querySelectorAll('[data-loop-at]').forEach(el=>el.classList.toggle('pending',build<Number(el.dataset.loopAt)));
  const unit=slides[index].dataset.buildLabel||'item';
  document.getElementById('count').textContent=(index+1)+' / '+slides.length;
  prev.disabled=index===0&&build===0;next.disabled=index===slides.length-1&&build===reveals().length;
  hint.textContent=build<reveals().length?'Click to reveal '+unit+' '+(build+1):'';
  stage.style.cursor=next.disabled?'default':'pointer';
  document.getElementById('announcement').textContent='Slide '+(index+1)+': '+slides[index].dataset.label+(reveals().length?', '+build+' of '+reveals().length+' '+unit+'s revealed':'');
  try{history.replaceState(null,'','#s'+(index+1)+(reveals().length?'-'+build:''));}catch(e){}
 }
 function go(n,back=false,explicitBuild){index=Math.max(0,Math.min(slides.length-1,n));build=explicitBuild===undefined?(back?reveals().length:0):Math.max(0,Math.min(reveals().length,explicitBuild));render();}
 function advance(){if(build<reveals().length){build++;render();}else if(index<slides.length-1)go(index+1);}
 function retreat(){if(build>0){build--;render();}else if(index>0)go(index-1,true);}
 function fullscreen(){try{if(document.fullscreenElement)document.exitFullscreen()?.catch?.(()=>{});else document.documentElement.requestFullscreen?.()?.catch?.(()=>{});}catch(e){}}
 prev.addEventListener('click',retreat);next.addEventListener('click',advance);document.getElementById('fullscreen').addEventListener('click',fullscreen);
 stage.addEventListener('click',e=>{if(!window.__agentationActive&&!e.target.closest('a,button'))advance();});
 document.addEventListener('keydown',e=>{
  if(window.__agentationActive||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,[contenteditable=true]'))return;
  if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();advance();}
  else if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();retreat();}
  else if(e.key==='Home'){e.preventDefault();go(0);}
  else if(e.key==='End'){e.preventDefault();go(slides.length-1,true);}
  else if(e.key.toLowerCase()==='f')fullscreen();
 });
 function fromHash(){const m=/^#s(\d+)(?:-(\d+))?$/.exec(location.hash);go(m?Number(m[1])-1:0,false,m&&m[2]!==undefined?Number(m[2]):0);}
 window.addEventListener('resize',fit);if(window.ResizeObserver)new ResizeObserver(fit).observe(viewport);
 window.addEventListener('hashchange',fromHash);fromHash();fit();
})();
