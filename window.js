import { t } from './i18n.js';
import * as T from './assets/three.module.js';
import {makeSleigh, makeVillage} from './flight.js';
const {lerp}=T.MathUtils;
const material = (color, extras={}) => new T.MeshStandardMaterial({color,roughness:.94,...extras});
const box = new T.BoxGeometry(1,1,1);
const oval = new T.SphereGeometry(1,10,7);
const cone = new T.ConeGeometry(1,1,6);
function mesh(parent,shape,paint,x,y,z,sx=1,sy=1,sz=1) {
  const node = new T.Mesh(shape,paint);
  node.position.set(x,y,z);
  node.scale.set(sx,sy,sz);
  parent.add(node);
  return node;
}
export function createWindow(host,card,reduced) {
  let renderer;
  try { renderer = new T.WebGLRenderer({antialias:true}); } catch { return null; }
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(50,1,.01,70);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.domElement.className = 'window-finale-canvas';
  host.append(renderer.domElement);
let seed=21
const rand=()=>T.MathUtils.seededRandom(seed++)
const basic=color=>new T.MeshBasicMaterial({color})
const wood=material(0x67372a),gold=material(0xffbc55,{metalness:.32,roughness:.34}),red=material(0xa91626)
function light(x,y,z,c,p,d){
 const lamp=new T.PointLight(c,p,d)
 lamp.position.set(x,y,z)
 scene.add(lamp)
}
scene.add(new T.HemisphereLight(0xbad8ff,0x7182be,1.25))
light(-1,-.7,-3.8,0xff9e48,4,3)
light(.4,-1,-4,0xffb04f,2,2)
light(0,1,-5,0xffc58b,6,3)
const glow=document.createElement('canvas')
glow.width=glow.height=128
const ctx=glow.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64)
;[ [0,1],[.12,.55],[.4,.16],[1,0] ].forEach(([t,a])=>gradient.addColorStop(t,'rgba(255,255,255,'+a+')'))
ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
const texture=new T.CanvasTexture(glow)
function halo(x,y,z,size,color=0xff952e){
 const s=new T.Sprite(new T.SpriteMaterial({map:texture,color,blending:T.AdditiveBlending,depthWrite:false}))
 s.scale.setScalar(size);s.position.set(x,y,z);scene.add(s);return s
}

const sky=new T.ShaderMaterial({uniforms:{bend:{value:0}},vertexShader:`varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`varying vec2 q;uniform float bend;
void main(){
 float x=q.x,y=q.y;
 vec3 c=mix(vec3(.024,.052,.144),vec3(.25,.39,.58),(1.-smoothstep(-4.,7.,y)));
 float h=y-(3.+1.4*sin(x*.67+bend)+.1*sin(x*3.));
 float curtain=exp(-abs(h)*mix(9.,.69,smoothstep(-.1,.1,h)));
 c+=vec3(.03,.61,.42)*curtain*(.68+.15*sin(x*14.+y*1.6)+.07*sin(x*47.+y*4.));
 c+=vec3(.05,.08,.22)*exp(-abs(h-1.));
 gl_FragColor=vec4(c,1.);
}`})
mesh(scene,new T.PlaneGeometry(90,24),sky,0,0,-22)
const snow=basic(0xddecff)
const flakes=[];
for(let i=0;i<480;i++){
 const r=.002+rand()**4*.015
 flakes.push(mesh(scene,oval,snow,(rand()-.5)*12,(rand()-.5)*8,-6-rand()*2,r,r,r))
}
const town=new T.Group();scene.add(town);makeVillage(town,rand)
town.scale.setScalar(.21);town.position.set(.26,-2.50,12.7)
town.traverse(o=>{if(o.isPointLight)o.intensity*=.038})
mesh(scene,oval,material(0xadbfde),0,-3.32,-10,12,1.02,5)
for(let i=0;i<48;i++){
 const x=rand()*7-3.5,y=-1.1-rand()*.6
 for(let j=0;j<4;j++)mesh(scene,cone,material(0x1d3654),x,y-j*.32,-14,.32+j*.09,1.3,.28)
}
const {root:sleigh,deer}=makeSleigh(scene)
sleigh.scale.setScalar(.19);sleigh.rotation.order='ZXY';sleigh.rotation.y=-1.45;sleigh.rotation.z=.26
sleigh.position.set(-.22,.43,-6.6)

const trail = Array.from({length:48},()=>new T.Vector3());
const thread = new T.Line(new T.BufferGeometry().setFromPoints(trail),new T.LineBasicMaterial({color:0xffe1a3}));
thread.frustumCulled=false;
scene.add(thread);
const sparks=trail.map(()=>halo(0,0,0,.19,0x824316));
for(const x of [-1.04,1.04])mesh(scene,box,wood,x,0,-5,.13,5,.22)
for(const y of [2.26,-1.43])mesh(scene,box,wood,0,y,-5,2.5,.16,.24)
mesh(scene,box,wood,0,-.23,-5,2.4,.065,.12)
mesh(scene,box,wood,-.68,0,-5,.05,3.6,.13)
mesh(scene,box,wood,0,-1.5,-4.83,3,.23,1.3)
mesh(scene,box,material(0x30202a),0,-2,-5,3,1,.3)
for(let i=0;i<100;i++){
 const x=rand()*2-1
 mesh(scene,oval,snow,x,-1.39,-5.22,.1,.05+rand()*.06+.19*x**8,.09)
}
const gift=new T.Group();scene.add(gift);gift.position.set(-.16,-1.13,-4.67);gift.rotation.y=-.32
mesh(gift,box,red,0,0,0,.62,.5,.54)
mesh(gift,box,material(0xca2033),0,.2,0,.65,.115,.57)
mesh(gift,box,gold,0,0,0,.094,.53,.58)
mesh(gift,box,gold,0,0,0,.66,.53,.09)
for(const side of [-1,1]){
 const loop=mesh(gift,new T.TorusGeometry(.103,.023,8,40),gold,.092*side,.32,0,1,.48,1)
 loop.rotation.z=side*.45
}
const evergreen=material(0x12352e),bulb=basic(0xffedaa)
for(let j=0;j<9;j++){
 for(let i=0;i<38;i++){
 const a=rand()*6.28,r=(j+2)*.054,x=.81+Math.cos(a)*r,y=-.29-j*.21-rand()*.13,z=-4.22+Math.sin(a)*r
 const branch=mesh(scene,cone,evergreen,x,y,z,.098,.52,.09)
 branch.rotation.z=Math.cos(a)*.89;branch.rotation.x=-Math.sin(a)*.89
 if(i%7===0){mesh(scene,oval,bulb,x,y,z+.08,.021,.021,.021);halo(x,y,z+.1,.31)}
 if(i%11===0)mesh(scene,oval,i%2?red:gold,x,y-.08,z+.07,.06,.07,.06)
 }}
for(const side of [-1,1]){
 for(let j=0;j<18;j++){
  const sprig=mesh(scene,cone,evergreen,side*j*.06,2.15+.1*Math.sin(j),-4.8,.18,.52,.18)
  sprig.rotation.z=side*.84
 }
}
const frostPaint=new T.MeshBasicMaterial({color:0xbadfff,transparent:true,opacity:.28,depthWrite:false})
for(let j=0;j<240;j++){
 const side=rand()>.5?1:-1,y=rand()*3.5-1.4,x=side*(1-rand()**3*(.06+.13*Math.abs(y)**2))
 const r=.002+rand()*.011
 mesh(scene,oval,frostPaint,x,y,-5.11,r,r*1.65,r)
}
for(let i=0;i<12;i++){
 const x=-1+rand()*2,y=1.85+.21*x*x
 mesh(scene,oval,bulb,x,y,-4.82,.025,.027,.025);halo(x,y,-4.8,.41)
}
const name=document.createElement('canvas');name.width=768;name.height=256
const pen=name.getContext('2d');pen.font='italic 148px Georgia';pen.fillStyle='#e6f6ff';pen.textAlign='center';function drawName(){
  pen.clearRect(0,0,name.width,name.height);
  pen.fillText(t('For '+card.to),384,173,735);
}
drawName();
const tag=mesh(scene,new T.PlaneGeometry(1.02,.34),new T.MeshBasicMaterial({map:new T.CanvasTexture(name),transparent:true,opacity:.91}),0,-.52,-4.99)

const wall=material(0x293939);
for(const side of [-1,1]){
  mesh(scene,box,wall,side*6.13,0,-5.14,10,8,.2);
  for(let i=0;i<30;i++){
    const x=side*(1.18+i*.12);
    mesh(scene,box,wood,x,0,-5,.052,6,.13);
    if(i%3===0) halo(x,1.36+.25*Math.sin(i*.35),-4.81,.42);
  }
}
const observer = new ResizeObserver(()=>{resize();if(reduced)draw(start);});
function resize(){
  const w=host.clientWidth,h=host.clientHeight;
  if(!w || !h)return;
  renderer.setSize(w,h,false);
  camera.aspect=w/h;
  camera.updateProjectionMatrix();
}
observer.observe(host);
resize();
const smooth = (x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const start=performance.now();
let frame;
function draw(now){
  const t=reduced?4:(now-start)/1000;
  const pull=smooth(t,0,3.4);
  camera.position.set(0,.38*(1-pull),-5.65*(1-pull));
  camera.rotation.x=-.06*(1-pull);
  const flight=reduced?.37:smooth(t,.3,7);
  sleigh.position.set(-1.57+flight*3.65,.44+.13*Math.sin(flight*5),-6.6);
  sleigh.rotation.z=.16*Math.cos(flight*5);
  deer.forEach(({legs},i)=>legs.forEach((leg,j)=>leg.rotation.x=.42*Math.sin(t*7+i+j*2)));
  const sample=card.turns?.[Math.min(48,Math.floor(t*8))];
  const turn=sample ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxy'.indexOf(sample)-25 : 0;
  sky.uniforms.bend.value=lerp(sky.uniforms.bend.value,.19*Math.sin(t*.5)+turn*.023,.06);
  const settle=reduced?1:smooth(t,3,5);
  const strength=1-smooth(t,5,6.8);
  thread.visible=strength>0;
  thread.material.transparent=true;
  thread.material.opacity=strength;
  for(let i=0;i<trail.length;i++){
    const u=i/(trail.length-1);
    const x=sleigh.position.x-.14-u*1.9;
    const y=sleigh.position.y-.05-.36*Math.sin(u*4);
    const p=trail[i];
    p.set(lerp(x,-.16,u*u*settle),lerp(y,-.83,u*u*settle),-6.61+u*u*settle*2);
    sparks[i].position.copy(p);
    sparks[i].material.opacity=strength;
    thread.geometry.attributes.position.setXYZ(i,p.x,p.y,p.z);
  }
  thread.geometry.attributes.position.needsUpdate=true;
  tag.material.opacity=.94*smooth(t,2.4,4);
  gift.scale.setScalar(.001+.999*smooth(t,2.3,3.6));
  for(const flake of flakes){
    flake.position.y=4-T.MathUtils.euclideanModulo(flake.id*1.37+t*(.28+.05*(flake.id%9)),8);
  }
  renderer.render(scene,camera);
  if(!reduced)frame=requestAnimationFrame(draw);
}
function updateName(){
  drawName();
  tag.material.map.needsUpdate=true;
  if(reduced)draw(start);
}
window.addEventListener('greeting-language',updateName);
draw(start);
return {dispose(){
  window.removeEventListener('greeting-language',updateName);
  cancelAnimationFrame(frame);
  observer.disconnect();
  const geometries=new Set(),materials=new Set();
  scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
  geometries.forEach(g=>g.dispose());
  materials.forEach(m=>m.dispose());
  tag.material.map.dispose();
  texture.dispose();
  renderer.dispose();
  renderer.domElement.remove();
}};
}
