import * as T from '../assets/three.module.js'
import {crystal,sparkle,SPARKLE_SHAPES} from './crystal.js'
const $=s=>document.querySelector(s), pi=Math.PI, tau=2*pi, sin=Math.sin,cos=Math.cos
let seed=534
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const scene=new T.Scene(), cam=new T.PerspectiveCamera(46,1,.05,100), overlay=new T.Scene(), flat=new T.OrthographicCamera(-1,1,1,-1,.01,30)
flat.position.z=8
function makeLightRenderer(canvas,alpha=false){
 const attempts=[
  ['webgl2',{alpha,antialias:true}],
  ['webgl2',{alpha,antialias:false,powerPreference:'low-power'}],
  ['webgl',{alpha,antialias:true}],
  ['webgl',{alpha,antialias:false,powerPreference:'low-power'}]
 ]
 for(const [kind,opts] of attempts){
  const context=canvas.getContext(kind,opts)
  if(context){try{return new T.WebGLRenderer({canvas,context,antialias:opts.antialias})}catch{}}
 }
 return null
}
const renderer=makeLightRenderer($('#sky'),false), ice=makeLightRenderer($('#ice'),true)
const webglReady=Boolean(renderer&&ice)
let w,h,unit,distance,dpr,dirty=true
function resize(){
 dirty=true;w=innerWidth;h=innerHeight;unit=Math.min(w*.38,h*.208);dpr=Math.min(devicePixelRatio,2)
 for(const r of [renderer,ice]){if(r){r.setPixelRatio(dpr);r.setSize(w,h,false)}}
 flat.left=-w/2/unit;flat.right=-flat.left;flat.top=h/2/unit;flat.bottom=-flat.top;flat.updateProjectionMatrix()
 cam.aspect=w/h;cam.updateProjectionMatrix();distance=Math.max(13.9,6.4/cam.aspect)
}
resize();onresize=()=>{resize();if(nameLights)writeName()}
scene.background=new T.Color(0x041328)
const sky=new T.Mesh(new T.SphereGeometry(60,48,32),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;void main(){
 float a=normalize(v).y;vec3 c=mix(vec3(.025,.04,.125),vec3(.14,.39,.56),exp(-abs(a+.15)*4.));
 c+=vec3(.12,.12,.21)*exp(-abs(a+.12)*11.);gl_FragColor=vec4(c,1.);}`}))
scene.add(sky)
const dummy=new T.Object3D(),up=new T.Vector3(0,1,0)
function batch(geo,material){
 const list=[]
 return {put(x,y,z,a,b,c,color,dir){dummy.position.set(x,y,z);dummy.scale.set(a,b,c);dummy.quaternion.identity();if(dir)dummy.quaternion.setFromUnitVectors(up,dir.normalize());dummy.updateMatrix();list.push([dummy.matrix.clone(),new T.Color(color)])},
 finish(){const m=new T.InstancedMesh(geo,material,list.length);list.forEach(([mat,col],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,col)});scene.add(m)}}
}
const cone=batch(new T.ConeGeometry(1,1,7),new T.MeshStandardMaterial({flatShading:true})),balls=batch(new T.SphereGeometry(1,12,10),new T.MeshStandardMaterial({metalness:.43,roughness:.21})),houses=batch(new T.BoxGeometry(),new T.MeshStandardMaterial()),windows=batch(new T.BoxGeometry(),new T.MeshBasicMaterial())
scene.add(new T.HemisphereLight(0xcceaff,0x513951,1.7))
const moon=new T.DirectionalLight(0xaadaff,2.5);moon.position.set(-7,7,2);scene.add(moon)
const fire=new T.PointLight(0xffad49,38);fire.position.set(2,0,4);scene.add(fire)
function dots(data,opacity=1){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(data.flatMap(a=>a.slice(0,3)),3))
 geo.setAttribute('size',new T.Float32BufferAttribute(data.map(a=>a[3]),1))
 geo.setAttribute('tint',new T.Float32BufferAttribute(data.flatMap(a=>a[4]),3))
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{fade:{value:opacity},time:{value:0},px:{value:h*dpr}},
 vertexShader:`attribute float size;attribute vec3 tint;varying vec3 col;uniform float px,time;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*px/-mv.z,1.5,240.);col=tint*(.9+.15*sin(time*2.+position.x*14.+position.y*32.));}`,
 fragmentShader:`varying vec3 col;uniform float fade;void main(){float r=length(gl_PointCoord-.5)*2.;float l=1.3*(1.-smoothstep(.06,.15,r))+.62*exp(-5.*r)+.08*(1.-smoothstep(.0,1.,r));gl_FragColor=vec4(col,l*fade);}`})
 const obj=new T.Points(geo,mat);scene.add(obj);return obj
}
const warm=[1,.57,.18],lights=[],stars=[]
for(let i=0;i<1450;i++)stars.push([(rand()-.5)*76,rand()*23-6,-22-rand()*8,.07+rand()**5*.48,[.64,.8,1]])
dots(stars)
for(let i=0;i<78;i++){
 const x=(rand()-.5)*55,z=-6-rand()*14,y=-4.4+rand()*2
 cone.put(x,y,z,2,2+rand()*9,2,0x385578)
 houses.put(x,y-1,z+3,1.7,2,1.5,0x6c4741)
 cone.put(x,y+.45,z+3,1.5,1.25,1.5,0xcce6ff)
 for(let j=-1;j<=1;j++){windows.put(x+j*.47,y-.45,z+3.77,.21,.38,.05,0xffcb79);lights.push([x+j*.47,y-.45,z+3.81,1.6,warm])}
}
houses.put(0,-4.45,0,60,.3,60,0x94b4d6)
const R=y=>.08+(3.8-y)*.345
for(let i=0;i<19;i++){
 const y=3.46-i*.39,r=R(y)
 cone.put(0,y,0,r,1.1+i*.095,r,0x093427)
 for(let j=0;j<15+12*r;j++){
 const a=j*2.4+i,dx=cos(a),dz=sin(a),l=.27+r*.19,rad=r*(.81+.23*rand()),yy=y-.19-r*.23+rand()*.24
 const dir=new T.Vector3(dx,-.35-rand()*.62,dz)
 cone.put(dx*rad,yy,dz*rad,l*.32,l,l*.32,[0x0a4f41,0x135545,0x153e37,0x22624b][j%4],dir)
 if(rand()<.25)cone.put(dx*rad,yy+l*.19,dz*rad,l*.22,l*.92,l*.22,0xbad4df,dir)
 if(rand()<.25){const s=.045+rand()*.09;balls.put(dx*(rad+l*.35),yy-.1,dz*(rad+l*.35),s,s,s,j%3?0xe41127:0xffb436)}
 }
}
for(let i=0;i<880;i++){
 const f=Math.sqrt(i/880),a=f*tau*10,y=3.72-f*7.86+.16*cos(4*a),r=R(y)+.15
 lights.push([r*cos(a),y,r*sin(a),.25+rand()*.24,warm])
}
for(let i=0;i<5;i++){const a=i*tau/5;cone.put(sin(a)*.26,3.99+cos(a)*.26,0,.165,.58,.11,0xffcd68,new T.Vector3(sin(a),cos(a),0))}
lights.push([0,4,.22,3,warm],[0,4,.22,1.6,[1,.9,.55]])
for(const b of [cone,balls,houses,windows])b.finish()
const garland=dots(lights)
const snow=dots(Array.from({length:1150},()=>[(rand()-.5)*26,rand()*18-9,rand()*18-8,.015+rand()*.06,[.9,.95,1]]))
snow.material.vertexShader=snow.material.vertexShader.replace('vec4(position,1.)','vec4(position.x+.22*sin(time+position.y),mod(position.y-time*(.38+size*7.)+9.,18.)-9.,position.z,1.)').replace('size*px','size*4.*px')
let paths=[],inks=[]
let nameLights,phase='draw',points=[],stroke,flake,down=false,start=0,drag=0,offset=0,music,audible=true
const name=()=> ($('input').value.trim()||'Nat').slice(0,48)
const languageQuery=new URLSearchParams(location.search).get('lang')
let chinese=languageQuery==='zh'||(languageQuery!=='en'&&navigator.language.toLowerCase().startsWith('zh'))
function readSurprise(hash) {
 const params=new URLSearchParams((hash||'').replace(/^#/,'').replace(/^\?/,'') )
 const rawName=params.get('n')||params.get('name')
 if(!rawName)return null
 const rawShape=(params.get('s')||params.get('shape')||'star').trim().toLowerCase()
 if(rawShape==='none')return null
 const shape=SPARKLE_SHAPES.includes(rawShape)?rawShape:'star'
 const value=rawName.trim().slice(0,48)
 return value?{shape,name:value}:null
}
const surprise=readSurprise(location.hash)
let cameFromLetter=false
try{cameFromLetter=sessionStorage.getItem('oms_return')==='1';sessionStorage.removeItem('oms_return')}catch{}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let combined=!!surprise,recipient=!!surprise,copied=false
const tr=(en,zh)=>chinese?zh:en
function renderCopy(){
 document.documentElement.lang=tr('en','zh-Hans')
 document.title=tr('A Little Light · Christmas','一束小小的光 · 圣诞')
 $('#story').textContent=tr('Story','故事')
 $('#story').href=tr('/story/?lang=en','/story/?lang=zh')
 $('#language').textContent=tr('中文','English')
 $('header small').textContent=tr('A LITTLE LIGHT','一束小小的光')
 $('h1').textContent=recipient?tr('For '+name(),'送给 '+name()):phase==='draw'?tr('Draw a little wish','画一个小小的心愿'):tr('One of a kind','独一无二的雪花')
 $('header p').textContent=recipient?(combined?tr('A little light is waiting for you.','一束小小的光正在等你。'):tr('Someone drew this snowflake for you.','有人亲手为你画了这片雪花。')):phase==='draw'?tr('Lift your finger and keep drawing.','抬起手指，还可以继续画。'):tr('A snowflake made from your wish.','你的心愿变成了一片雪花。')
 $('#hint').textContent=tr('Your touch becomes a snowflake','让你的笔迹变成雪花')
 $('label').firstChild.nodeValue=tr('For ','送给 ')
 $('input').setAttribute('aria-label',tr('Recipient name','收件人名字'))
 $('#audio').setAttribute('aria-label',tr('Toggle music','切换音乐'))
 $('#undo').textContent=tr('Undo','撤销')
 $('#reset').textContent=tr('Redraw','重画')
 $('#go').textContent=phase==='draw'?(paths.length?tr('Make snowflake','生成雪花'):tr('Try a heart','试试爱心')):tr('Light the tree','点亮圣诞树')
 $('#end small').textContent=tr('MERRY CHRISTMAS','圣诞快乐')
 $('#end p').textContent=tr('Drag the lights apart. Let go to find your name.','拖动时灯光会散开，松手后又拼成你的名字。')
 $('#again').textContent=tr('Make another','再做一份')
 $('#return').textContent=tr('Back to your letter','返回贺卡')
 $('#return').hidden=!(combined&&cameFromLetter)
 $('#share').hidden=combined
 document.querySelectorAll('.privacy').forEach(node=>node.textContent=tr('Your name stays in this link only. Nothing is stored.','你的名字只保留在链接里，不会被保存。'))
 $('#share').textContent=copied?tr('Link copied ✓','链接已复制 ✓'):tr('Copy greeting link','复制祝福链接')
}
$('#language').onclick=()=>{
 chinese=!chinese
 const url=new URL(location.href)
 url.searchParams.set('lang',tr('en','zh'))
 history.replaceState(null,'',url)
 renderCopy()
}
function remove(obj){if(!obj)return;obj.removeFromParent();obj.traverse(n=>{n.geometry?.dispose();n.material?.dispose()})}
function writeName(){
 remove(nameLights)
 const c=document.createElement('canvas');c.width=1200;c.height=300
 const ctx=c.getContext('2d');ctx.textAlign='center';ctx.font='italic bold 214px Georgia, serif';ctx.fillText(name(),600,212,1160)
 const px=ctx.getImageData(0,0,1200,300).data,ww=Math.min(1160,ctx.measureText(name()).width+22),data=[]
 const span=Math.min(4.52,ww*.008),scale=span/ww,step=Math.max(4,Math.round(.049/scale))
 for(let y=0;y<300;y+=step)for(let x=0;x<1200;x+=step){
 if(px[(x+y*1200)*4+3]<110)continue
 const z=2.65+rand()*1.75,k=(distance-z)/distance
 data.push([(x-600)*scale*k,((147-y)*scale-.4)*k,z,.186+rand()*.065,[1,.49,.105]])
 }
 nameLights=dots(data,0);nameLights.frustumCulled=false
}
const heart=Array.from({length:121},(_,i)=>{const a=i*tau/120;return [.75*sin(a)**3,(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/22+.07]})
function line(pts,ghost=false){
 remove(stroke)
 const path=new T.CatmullRomCurve3(pts.map(([x,y])=>new T.Vector3(x,y,0)))
 stroke=new T.Mesh(new T.TubeGeometry(path,Math.min(350,pts.length*3),ghost?.009:.014,6,false),new T.MeshBasicMaterial({color:0xffda88,transparent:true,opacity:ghost?.55:1}))
 overlay.add(stroke)
}
function bell(n=0,delay=0){
 if(!audible||!music)return
 const t=music.currentTime+delay
 for(const mult of [1,2.01,3]){
 const a=music.createOscillator(),g=music.createGain()
 a.frequency.value=523.25*2**(n/12)*mult;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.075/mult,t+.016);g.gain.exponentialRampToValueAtTime(.0001,t+2/mult)
 a.connect(g).connect(music.destination);a.start(t);a.stop(t+2.1)}
}
function unlock(){music??=new AudioContext();music.resume()}
$('#audio').onclick=()=>{unlock();audible=!audible;$('#audio').textContent=audible?'♫':'×';if(audible)bell()}
function clearInk(){
 inks.forEach(remove);inks=[];paths=[];remove(stroke);stroke=null
 $('#undo').hidden=true
}
function updateDraw(){
 $('#undo').hidden=!paths.length
 $('#hint').hidden=!!paths.length
 renderCopy()
 if(!paths.length)line(heart,true)
}
$('#undo').onclick=()=>{
 if(down)return
 paths.pop();remove(inks.pop());updateDraw()
}
function freeze(saved=false){
 if(!saved){
 const strokes=paths.length?paths:[heart]
 points=[]
 for(const path of strokes){
 const n=Math.min(path.length,Math.floor(180/strokes.length),60)
 if(points.length)points.push([128/126,128/126])
 for(let i=0;i<n;i++)points.push(path[Math.round(i*(path.length-1)/(n-1))].map(v=>Math.round(v*126)/126))
 }
 }
 clearInk()
 remove(stroke);remove(flake);flake=crystal(T,points);overlay.add(flake)
 phase='frozen';start=performance.now()
 renderCopy()
 $('#hint').hidden=true;$('#reset').hidden=false
 ;[0,7,12,16].forEach((n,i)=>bell(n,i*.115))
}
function play(){
 writeName();$('#haze').hidden=true;phase=reduced.matches?'end':'flight';start=performance.now();$('#start').hidden=true;$('header').style.opacity=0;$('#sky').classList.remove('frost')
 if(reduced.matches)$('#end').hidden=false
 ;[4,4,4,4,4,4,4,7,0,2,4].forEach((n,i)=>bell(n,[0,.3,.6,1.2,1.5,1.8,2.4,2.7,3,3.35,3.8][i]))
}
$('#go').onclick=()=>{if(down)return;unlock();phase==='draw'?freeze():play()}
$('#reset').onclick=$('#again').onclick=()=>{
 combined=false;cameFromLetter=false;recipient=false;copied=false;clearInk();history.replaceState(null,'',location.pathname+location.search);dirty=true;phase='draw';$('#haze').hidden=false;points=[];remove(flake);flake=null;remove(nameLights);nameLights=null
 $('label').hidden=false;$('#start').hidden=false;$('#hint').hidden=false;$('#end').hidden=true;$('#reset').hidden=true;$('#sky').classList.add('frost')
 $('header').style.opacity=1;renderCopy();line(heart,true)
}
async function copyUrl(text){
 try{
  if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);return true}
 }catch{/* Fall back to execCommand for older WebViews such as WeChat. */}
 const area=document.createElement('textarea')
 area.value=text;area.readOnly=true;area.style.cssText='position:fixed;opacity:0;top:0;left:0;pointer-events:none'
 document.body.append(area)
 try{area.focus();area.setSelectionRange(0,text.length);return document.execCommand?.('copy')===true}
 catch{return false}
 finally{area.remove()}
}
$('#share').onclick=async()=>{
 const payload=points.flat().map(x=>Math.round(127+126*x))
 const base=new URL(location.href);base.hash='';base.searchParams.set('lang',tr('en','zh'))
 const url=base.href+'#'+encodeURIComponent(name())+':'+btoa(String.fromCharCode(...payload)).replaceAll('/','_').replaceAll('+','-')
 if(await copyUrl(url)){copied=true;renderCopy()}else{prompt(tr('Copy greeting','复制祝福链接'),url)}
}
function returnToLetter(event) {
 event?.preventDefault()
 document.body.classList.add('returning')
 const canGoBack=cameFromLetter&&history.length>1
 setTimeout(()=>{
  if(canGoBack)history.back()
  else location.assign('/?lang='+tr('en','zh'))
 },reduced.matches?0:240)
}
$('#return').onclick=returnToLetter
const touch=$('#touch')
let origin=0
function add(e){
 const clamp=x=>Math.min(1,Math.max(-1,x)),x=clamp((e.clientX-w/2)/unit),y=clamp((h/2-e.clientY)/unit)
 if(points.length&&Math.hypot(x-points.at(-1)[0],y-points.at(-1)[1])<.019)return
 if(points.length<600)points.push([x,y])
 if(points.length>1)line(points)
}
touch.onpointerdown=e=>{
 if(down||!e.isPrimary)return
 unlock();touch.setPointerCapture(e.pointerId);down=true;origin=e.clientX
 if(phase==='draw'){points=[];remove(stroke);add(e)}
}
touch.onpointermove=e=>{
 if(!down||!e.isPrimary)return
 if(phase==='draw')add(e)
 if(phase==='end')drag=Math.max(-1,Math.min(1,(e.clientX-origin)/w*2))
}
touch.onpointerup=touch.onpointercancel=e=>{
 if(!down||!e.isPrimary)return
 down=false;drag=0
 if(phase==='draw'){
 if(points.length>1){paths.push(points);inks.push(stroke);stroke=null}
 updateDraw()
 if(paths.length>=24)freeze()
 }
}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function frame(ms){
 requestAnimationFrame(frame)
 const t=ms*.001,age=(ms-start)*.001
 if(combined&&phase==='frozen'&&age>(reduced.matches?1.5:2.4))play()
 const f=phase==='end'?1:phase==='flight'?ease((ms-start)*.001/4.5):0
 if(phase==='flight'&&age>4.9){phase='end';$('#end').hidden=false}
 offset+=(drag-offset)*.09
 const a=(1-f)*1.55+offset*.92
 cam.position.set(sin(a)*(3.9+(distance-3.9)*f),1.2*(1-f),cos(a)*(3.9+(distance-3.9)*f));cam.lookAt(0,.65*(1-f),0)
 garland.material.uniforms.fade.value=1-.36*f
 if(nameLights)nameLights.material.uniforms.fade.value=ease((f-.46)/.54)*.86
 for(const obj of [garland,snow,nameLights])if(obj){obj.material.uniforms.time.value=t;obj.material.uniforms.px.value=h*dpr}
 if(flake){
 const k=reduced.matches?1:(phase==='frozen'?ease(age/.64):1)
 const size=combined?1.2:1
 flake.scale.setScalar((.18+.82*k)*(1-.87*f)*size);flake.rotation.z=reduced.matches?0:(1-k)*-.75+.09*sin(t)+f*tau;flake.rotation.y=reduced.matches?0:.22*sin(t*1.2)
 flake.position.set(.36*f,(-2.1*f+.03*sin(t))*h/unit/13,0)
 }
 if(renderer&&(dirty||phase==='flight'||phase==='end')){renderer.render(scene,cam);dirty=false}
 if(ice)ice.render(overlay,flat)
}
function startCombined() {
 if(!surprise)return
 $('input').value=surprise.name
 remove(stroke);stroke=null;remove(flake)
 points=[];flake=sparkle(T,surprise.shape,surprise.name);overlay.add(flake)
 phase='frozen';start=performance.now();recipient=combined=true
 $('label').hidden=true;$('#undo').hidden=true;$('#reset').hidden=true;$('#hint').hidden=true
 renderCopy()
}
line(heart,true)
if(surprise)startCombined()
else try{
 const [who,code]=location.hash.slice(1).split(':')
 if(code&&code.length<=560){
 const raw=atob(code.replaceAll('_','/').replaceAll('-','+'))
 if(raw.length>=4&&!(raw.length%2)){
 $('input').value=decodeURIComponent(who).slice(0,16)
 for(let i=0;i<raw.length;i+=2)points.push([(raw.charCodeAt(i)-127)/126,(raw.charCodeAt(i+1)-127)/126])
 recipient=true;freeze(true);$('label').hidden=true;$('#reset').hidden=true;$('#again').addEventListener('click',()=>{$('label').hidden=false})
 }}
}catch{}
if(webglReady){
 requestAnimationFrame(frame)
 renderCopy()
}else{
 renderCopy()
 $('header p').textContent=tr('3D graphics are unavailable in this browser. You can return to your letter or open in another browser.','当前浏览器暂不支持 3D 画面，你可以返回贺卡或换浏览器打开。')
 $('#start').hidden=true;$('#hint').hidden=true;$('#end').hidden=false;$('#share').hidden=true
}
