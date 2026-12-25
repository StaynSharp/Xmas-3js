import * as T from '../../assets/three.module.js'
import {crystal} from '../crystal.js'

const lang=new URLSearchParams(location.search).get('lang') || (navigator.language.startsWith('zh')?'zh':'en')
if(lang==='zh'){
 document.documentElement.lang='zh-Hans'
 document.title='一束小小的光 · Staynsharp 圣诞手记'
 document.querySelectorAll('[data-zh]').forEach(el=>el.textContent=el.dataset.zh)
 const toggle=document.querySelector('#lang')
 toggle.href='?lang=en'
 toggle.textContent='English'
}
document.querySelectorAll('.send').forEach(a=>a.search='?lang='+lang)
for(let i=0;i<95;i++){
 const dot=document.createElement('i')
 const size=1+Math.random()*2
 dot.style.cssText='left:'+Math.random()*98+'%;top:'+Math.random()*100+'%;width:'+size+'px;height:'+size+'px;opacity:'+Math.random()+';animation-duration:'+(12+Math.random()*18)+'s;animation-delay:-'+Math.random()*30+'s'
 document.querySelector('#snow').append(dot)
}

const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),alpha:true,antialias:true})
const camera=new T.OrthographicCamera(-1.06,1.06,1.06,-1.06,.1,10)
camera.position.z=3
const scene=new T.Scene()
const heart=Array.from({length:121},(_,i)=>{
 const t=i*Math.PI/60
 return [16*Math.sin(t)**3,13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2*Math.sin(t)].map(value=>value/20)
})
const flake=crystal(T,heart)
scene.add(flake)
const slider=document.querySelector('input')
function draw(){
 const count=Number(slider.value)
 flake.rotation.z=Math.PI/2
 flake.children.forEach(part=>{
   if(part.geometry.type==='IcosahedronGeometry'){part.visible=count>1;return}
   const vertices=part.geometry.attributes.position.count
   part.geometry.setDrawRange(0,Math.round(vertices/6)*count)
   if(part.isPoints)part.material.size=5
   if(part.isLineSegments && part.material.color.getHex()===0xffd477)return
   part.visible=count>1||part.isPoints
 })
 renderer.render(scene,camera)
}
slider.oninput=draw
draw()
