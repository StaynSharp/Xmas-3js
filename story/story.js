const $=s=>document.querySelector(s);
const zh=document.documentElement.lang==='zh-Hans';
if(zh){
 document.title='圣诞来信 · Staynsharp 圣诞手记';
 document.querySelectorAll('[data-zh]').forEach(el=>el.textContent=el.dataset.zh);
 document.querySelectorAll('[data-alt]').forEach(el=>el.alt=el.dataset.alt);
 document.querySelectorAll('.send').forEach(el=>el.href='/?window=1&lang=zh');
 document.querySelectorAll('.light-link,.light-chapter-copy .source').forEach(el=>el.href='../light/?lang=zh');
 document.querySelectorAll('.agent-link').forEach(el=>el.href='../agents/?lang=zh');
 $('#lang').textContent='EN';$('#lang').href='?lang=en';
 $('.brand').href='https://staynsharp.com/zh/';
 $('input').ariaLabel='线框图占比';document.querySelector('[data-light-story-range]')?.setAttribute('aria-label','雪花变化');$('dialog').ariaLabel='圣诞短片';$('#close').ariaLabel='关闭';
}
document.querySelectorAll('.send').forEach(el=>{
 const url=new URL(el.href,location.href);
 if(url.pathname==='/'&&!url.searchParams.has('window'))url.searchParams.set('window','1');
 el.href=url.pathname+url.search+url.hash;
});
$('input').oninput=e=>$('.compare').style.setProperty('--pos',e.target.value+'%');
const film=$('video'),modal=$('dialog');
function playFilm(file){
 modal.showModal();
 if(film.getAttribute('src')!==file)film.src=file;
 film.currentTime=0;
 film.play().catch(()=>{film.controls=true});
};
$('#watch').onclick=()=>playFilm(zh?'zh.mp4':'invite.mp4');
$('#memory').onclick=()=>playFilm(zh?'memory-zh.mp4':'memory.mp4');
$('#close').onclick=()=>modal.close();
modal.onclose=()=>film.pause();
for(let i=1;i<230;i++){
 const dot=document.createElement('i');
 const size=1+2*(i%9)/9;
 dot.style.cssText='left:'+i*67.74%100+'%;top:'+(i*i*13.31%120-20)+'%;width:'+size+'px;height:'+size+'px;opacity:'+(0.2+i%7/10)+';animation-duration:'+(23+i%22)+'s;animation-delay:-'+i%(23+i%22)+'s';
 $('#snow').append(dot);
}
