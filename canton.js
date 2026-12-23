import * as T from './assets/three.module.js';
import {glass,lit,cyan,block,cyl,sphere,litTower} from './east.js';
// Based on architects' ellipse description and municipal silhouette data:
// https://www.archdaily.com/89849/canton-tower-information-based-architecture
// https://www.eguangzhou.gov.cn/exploreguangzhouworldroutes/content/post_31124.html
export function canton() {
  const g=new T.Group();
  const C=24,N=46, base=2.55,H=19.6;
  const rings=[],v=[],colors=[],norm=new T.Vector3(0,1,0),point=new T.Vector3(),rot=new T.Quaternion();
  const unit=new T.CylinderGeometry(1,1,1,6,1,true).toNonIndexed().attributes.position;
  const palette=[0xff8825,0xff392a,0xf10968,0xd420ff,0x6716ff,0x1e4cff,0x00dfff,0x15ffd3,0xffc52d,0xff5827,0xff2961].map(k=>new T.Color(k));
  const light=(t,l=1)=>{let f=Math.min(9.999,t*10),i=f|0;return palette[i].clone().lerp(palette[i+1],f-i).multiplyScalar(l)};
  const mat=c=>new T.MeshBasicMaterial({color:c,fog:false});
  function tube(a,b,r,c){
    const dir=b.clone().sub(a),len=dir.length();
    rot.setFromUnitVectors(norm,dir.normalize());
    for(let j=0;j<unit.count;j++){
      point.fromBufferAttribute(unit,j);point.x*=r;point.z*=r;point.y=(point.y+.5)*len;
      point.applyQuaternion(rot).add(a);v.push(...point.toArray());colors.push(c.r,c.g,c.b);
    }
  }
  const profile=(t,a)=>{
    const s=a+2.52;
    return new T.Vector3((1-t)*2.24*Math.cos(a)+t*1.63*Math.cos(s)+.17*t,base+H*t+.31*t**10*Math.cos(s),1.75*(1-t)*Math.sin(a)+1.37*t*Math.sin(s));
  };
  for(let i=0;i<N;i++){
    const t=i/(N-1);
    const ring=Array.from({length:C},(_,j)=>profile(t,Math.PI*2*j/C));
    rings.push(ring);
    let radius=ring.reduce((m,p)=>Math.max(m,Math.abs(p.x-.17*t)),0);
    const dark=light(t,.19);
    if(i<N-1)cyl(g,mat(dark),.17*t,base+t*H,-.02,radius*.78,radius*.78,H/N+.045,32);
    for(let j=0;j<C;j++){
      let a=ring[j],b=ring[(j+1)%C],bright=a.z>0?1:.4;
      tube(a,b,i%5===0?.026:.014,light(t,bright*.9));
      if(i>0){
        tube(rings[i-1][j],a,.031,light(t,bright*1.35).lerp(new T.Color(0xfff3ce),.17*bright));
        tube(rings[i-1][(j+1)%C],a,.018,light(t,bright*.82));
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,fog:false}));mesh.userData.lattice=true;g.add(mesh);
  const white=mat(0xffe9ab),rose=mat(0xff472b),ice=mat(0xd1edff),night=mat(0x4c2145);
  for(let i=0;i<5;i++){
    let y=base+H-.28+i*.085;
    const m=cyl(g,i%2===0?white:night,.17,y,0,1.59,1.59,.08,36);m.rotation.z=.175;
  }
  for(let j=0;j<16;j++){let p=profile(1,j*Math.PI/8);sphere(g,ice,p.x,p.y+.27,p.z,.092)}
  const y=base+H+.03;
  for(const [lo,h,r,rt,m] of [[0,1.83,.36,.21,rose],[1.83,1.3,.2,.135,white],[3.13,1.22,.135,.088,rose],[4.35,1.06,.084,.07,ice],[5.41,.99,.054,.031,rose]])cyl(g,m,.17,y+lo,0,rt,r,h,16);
  for(let i=0;i<13;i++)cyl(g,i%2?white:night,.17,y+.17+i*.21,0,.35-i*.014,.35-i*.014,.06,16);
  sphere(g,white,.17,y+6.4,0,.078);
  if(typeof document!=='undefined'){
  const cn=document.createElement('canvas');cn.width=cn.height=128;const c=cn.getContext('2d'),gr=c.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,'#fff');gr.addColorStop(.27,'#ffffff96');gr.addColorStop(1,'#ffffff00');c.fillStyle=gr;c.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(cn);
  for(let i=0;i<=16;i++){
    const t=i/16;
    const halo=new T.Sprite(new T.SpriteMaterial({map:tex,opacity:i===16?.75:.17,color:i===16?0xff3810:light(t),blending:T.AdditiveBlending,depthWrite:false,fog:false}));
    halo.scale.setScalar(i===16?1.7:6+.9*Math.sin(t*6));
    halo.position.set(.17*t,i===16?y+6.4:base+H*t,i===16?0:2.1);g.add(halo);
  }
  }
  const blue=glass(0x26415b,0x0d243f);
  for(const [x,h,w] of [[-6.2,16,2.65],[5.7,18.4,2.55]]){
    litTower(g,112+x,x,-4,w,h,2.6,blue,0xffdc98);
    for(const side of [-1,1])block(g,cyan,x+side*w*.48,h/2,-2.63,.055,h,.07);
    if(x<0) cyl(g,cyan,x,h,-4,1.32,1.32,.19,24);
    else for(let i=0;i<3;i++){
      block(g,blue,x-i*.23,h+i*.46,-4,w-i*.48,.92,2.58);
      block(g,lit,x-i*.23,h+.46+i*.46,-4,w-i*.48,.075,2.6);
    }
  }
  return g;
}
