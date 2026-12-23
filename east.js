import * as T from './assets/three.module.js';

const box = new T.BoxGeometry(1, 1, 1);
const glass = (color, glow=0x101d38) => new T.MeshStandardMaterial({color, roughness:.32, metalness:.36, emissive:glow});
const metal = (color, glow=0x182639) => new T.MeshStandardMaterial({color, roughness:.38, metalness:.62, emissive:glow});
const lit = new T.MeshBasicMaterial({color:0xffd58b});
const cyan = new T.MeshBasicMaterial({color:0x7de8ff});
const pink = new T.MeshBasicMaterial({color:0xff8fc8});
function block(g, mat, x,y,z,w,h,d) { const m=new T.Mesh(box,mat); m.position.set(x,y,z); m.scale.set(w,h,d); g.add(m); return m; }
function cyl(g, mat, x,y,z, r1,r2,h, sides=12) { const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,sides),mat); m.position.set(x,y+h/2,z); g.add(m); return m; }
function sphere(g, mat,x,y,z,r) { const m=new T.Mesh(new T.SphereGeometry(r,16,10),mat); m.position.set(x,y,z); g.add(m); return m; }
function line(g,mat,a,b,r=.045) { const d=new T.Vector3().subVectors(b,a), m=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),6),mat); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()); g.add(m); }
function windows(g, seed, x,y,z,w,h,d, rows=16, cols=6, probability=.62, color=0xffc879) {
  let s=seed, rand=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;}; const pts=[];
  for(let r=0;r<rows;r++) for(let c=0;c<cols;c++) if(rand()<probability){ const xx=x-w/2+(c+.5)*w/cols, yy=y+(r+.5)*h/rows; pts.push(xx,yy,z+d/2+.012); }
  const geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  g.add(new T.Points(geo,new T.PointsMaterial({color,size:.105,sizeAttenuation:true})));
}
function litTower(g,seed,x,z,w,h,d,mat,accent=0xffc879){
  block(g,mat,x,h/2,z,w,h,d); windows(g,seed,x,.65,z,w*.83,h*.82,d,Math.ceil(h/.72),Math.max(3,Math.floor(w/.48)),.54,accent);
}

function hongKong(g) {
  for(const [x,h] of [[-2.35,16],[-.45,21]]) windows(g,72+x,x,1,1.002,1.75,h-1,.01,30,5,.46,0xa6f4ff);
  const blue=glass(0x375775,0x16283d), silver=metal(0xb6c8d8), gold=metal(0xb59a67,0x342614);
  // Bank of China: four rising triangular prism faces, crossed by its exposed diagonal braces.
  for(const [x,h] of [[-2.35,16],[-.45,21]]){
    block(g,blue,x,h/2,0,1.9,h,2);
    for(const edge of [-.95,.95]) block(g,cyan,x+edge,h/2,1.02,.07,h,.07);
  }
  for(let i=0;i<4;i++){
    const y=1+i*3.75;
    for(const sign of [-1,1]) line(g,lit,new T.Vector3(-1.4+sign*1.9,y,1.05),new T.Vector3(-1.4-sign*1.9,y+3.75,1.05),.052);
  }
  line(g,cyan,new T.Vector3(-3.3,16,1.05),new T.Vector3(.5,21,1.05),.085);
  for(const x of [-1.25,.35]) cyl(g,silver,x,21,0,.035,.07,3.1);
  // ICC at Kowloon: sheer dark monolith with a bright crown.
  litTower(g,41,4.9, -1.3,3.05,21.5,2.7,blue,0x9adfff); cyl(g,silver,4.9,21.5,-1.3,1.3,1.05,1.1,8); cyl(g,cyan,4.9,22.6,-1.3,.035,.06,2.8,8);
  // Central Plaza's triangular crown and the convention-centre sweep.
  litTower(g,17,-6.6,-1.4,2.6,12.5,2.5,glass(0x5d7182,0x263546),0xffd58b);
  const crown=new T.Mesh(new T.ConeGeometry(1.34,2.7,3),gold); crown.position.set(-6.6,13.85,-1.4); crown.rotation.y=Math.PI/2; g.add(crown);
  block(g,blue,0,4.3,-5.2,8.4,4.2,2.8); const roof=new T.Mesh(new T.CylinderGeometry(4.3,4.3,1.6,32,1,false,Math.PI,Math.PI),silver); roof.rotation.z=Math.PI/2; roof.position.set(0,6.8,-5.2); g.add(roof);
  for(let i=0;i<9;i++) block(g,lit,-3.8+i*.95,4.4,-3.76,.035,2.6,.025);
}

function shanghai(g) {
  const blue=glass(0x316386,0x102e48), silver=metal(0xaec9dc), jade=glass(0x477c79,0x123b38);
  // Shanghai Tower's gently tapered, twisting glass shaft and luminous crown.
  for(let i=0;i<22;i++){ const y=1+i*.91, t=i/21, r=1.62*(1-.52*t); const ring=cyl(g,blue,0,y,0,r*.97,r,.91,12); ring.rotation.y=t*.62; const rib=new T.Mesh(new T.TorusGeometry(r+.045,.038,5,12),cyan); rib.rotation.x=Math.PI/2; rib.position.y=y+.04; g.add(rib); }
  cyl(g,silver,0,21,0,.72,.33,2.1,10); cyl(g,cyan,0,23.1,0,.025,.06,3.2,8);
  for(const part of g.children) part.position.x-=4.8;
  // Oriental Pearl: two unmistakable spheres on a tripod with a needle mast.
  for(const xx of [-1.1,0,1.1]) line(g,pink,new T.Vector3(xx*1.6,1,-3.4),new T.Vector3(xx*.55,18,-3.4),.11);
  cyl(g,pink,0,1,-3.4,.54,.8,2,12); sphere(g,pink,0,7.5,-3.4,1.68); sphere(g,lit,0,10,-3.4,.36); sphere(g,pink,0,15.4,-3.4,1.12); cyl(g,lit,0,16.5,-3.4,.06,.14,5.5,8);
  for(const [y,r] of [[7.5,1.68],[15.4,1.12]]){
    for(const dy of [-.36,0,.36]){
      const belt=new T.Mesh(new T.TorusGeometry(r*Math.sqrt(1-dy*dy),.052,5,32),dy===0?lit:cyan);
      belt.rotation.x=Math.PI/2; belt.position.set(0,y+dy*r,-3.4); g.add(belt);
    }
  }
  sphere(g,cyan,0,18.5,-3.4,.43);
  // Jin Mao's pagoda-like setbacks.
  let y=1; for(let i=0;i<8;i++){const w=3.15-i*.31,h=2.5; block(g,jade,5.4,y+h/2,-1.5,w,h,2.6); block(g,lit,5.4,y+h,-1.5,w+.12,.1,2.7); windows(g,71+i,5.4,y+.18,-1.5,w*.85,h-.25,2.62,4,8,.48,0xffdb9b); y+=h;}
  cyl(g,silver,5.4,21, -1.5,.48,.78,2.4,8);
}

function backdrop(g, city) {
  let seed=city==='hong-kong'?891:city==='shanghai'?417:2203; const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const m=[glass(0x253a52,0x0b1524),glass(0x30465e,0x101d2c),glass(0x3b4c63,0x121d2a)];
  for(let layer=0;layer<3;layer++) for(let x=-44;x<=44;x+=2.2){if(Math.abs(x)<9&&layer===0)continue; const h=4+rand()*8, z=-7-layer*3.5, w=1.85; litTower(g,seed+x*11+layer,x,z,w,h,2,m[Math.floor(rand()*m.length)],rand()<.5?0xffc879:0x9adfff);}
}

export function easternSkyline(city) {
  const g=new T.Group();
  if(city==='hong-kong') hongKong(g); else if(city==='shanghai') shanghai(g); else throw new Error(`Unknown eastern skyline: ${city}`);
  backdrop(g,city);
  return g;
}

export {glass,lit,cyan,block,cyl,sphere,litTower};
