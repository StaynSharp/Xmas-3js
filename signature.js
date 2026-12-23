// Stylized silhouettes from the audited identity catalog. No downloaded meshes.
import * as T from './assets/three.module.js';
import {distance,cityName} from './greeting.js';
const sites=[
 [1927639,'Yueyang',29.37455,113.09481,'Yueyang Tower','yueyang','https://whhlyt.hunan.gov.cn/whhlyt/english/Tourism/5AScenicAreas/202206/t20220607_25268077.html'],
 [1795565,'Shenzhen',22.54554,114.0683,'Ping An Finance Centre','glass','https://en.wikipedia.org/wiki/Ping_An_Finance_Centre'],
 [1792947,'Tianjin',39.14222,117.17667,'Tianjin Radio and Television Tower','needle','https://towertj.net/en/about/jianjie.html'],
 [6167865,'Toronto',43.65333,-79.38389,'CN Tower','cn','https://en.wikivoyage.org/wiki/Toronto/Entertainment_and_Financial_Districts#See'],
 [1791247,'Wuhan',30.58333,114.26667,'Yellow Crane Tower','crane','https://en.wikivoyage.org/wiki/Wuhan/Wuchang#See'],
 [1790630,'Xi’an',34.25833,108.92861,'Giant Wild Goose Pagoda','brick','https://en.xa.gov.cn/CultureTravel/Attractions/1691691504798126082.html'],
 [1808926,'Hangzhou',30.29365,120.16142,'Leifeng Pagoda','lake','https://eng.hangzhou.gov.cn/art/2021/3/10/art_811216_58875579.html'],
 [745044,'Istanbul',41.01384,28.94966,'Sultanahmet Mosque','dome','https://en.wikivoyage.org/wiki/Istanbul/Historical_Peninsula#See']
];
export function signatureFor(place){
  const found=sites.find(([id,name,lat,lon])=>(place.id ? place.id===id :
    cityName(place).replaceAll("'",'’').toLowerCase()===name.toLowerCase()) && distance(place,{lat,lon})<15);
  if(!found)return null;
  const [id,,,,label,key,reference]=found;
  return {label,reference,skyline:'signature-'+id,source:'procedural',build:()=>build(key)};
}

function build(key){
  const g=new T.Group();
  const lit=color=>new T.MeshBasicMaterial({color});
  const body=color=>new T.MeshStandardMaterial({color,emissive:0x18111b,roughness:.65});
  const gold=lit(0xffcc70),ice=lit(0x93eaff),red=lit(0xff5750),glass=body(0x32618c),
    dark=body(0x152d49),stone=body(0xf1c7a3),tile=body(0xb74323),white=lit(0xfffada);
  function mesh(geometry,m,x,y,z){
    const o=new T.Mesh(geometry,m);
    o.position.set(x,y,z); g.add(o); return o;
  }
  const taper=(y,h,base,top,m,n=16,x=0,z=0)=>mesh(new T.CylinderGeometry(top,base,h,n,1,false,Math.PI/n),m,x,y+h/2,z);
  const block=(x,y,z,w,h,d,m)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z);
  if(key==='glass'){
    taper(0,19,3.8,2.16,glass,8);
    for(const sign of [-1,1])for(let i=0;i<3;i++)
      block(sign*(.43+i*.42),11,2.74,.052,11,.075,ice).rotation.x=-.078;
    taper(19,4.5,2.16,.19,glass,8);
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4;
      const points=[[3.81,0],[2.18,19],[.2,23.5]].map(([r,y])=>new T.Vector3(Math.sin(a)*r,y,Math.cos(a)*r));
      mesh(new T.TubeGeometry(new T.LineCurve3(points[0],points[1]),1,.065,5),ice,0,0,0);
      mesh(new T.TubeGeometry(new T.LineCurve3(points[1],points[2]),1,.06,5),white,0,0,0);
    }
    for(let i=1;i<38;i++)taper(i/2,.042,3.83-i*.043,3.83-i*.043,i%8===0?gold:dark,8);
  }else if(key==='needle'||key==='cn'){
    const cn=key==='cn';
    taper(0,15,cn?2.25:1.55,.63,stone,cn?3:18);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      block((cn?2.59:3.26)*Math.sin(a),15.25,(cn?2.59:3.26)*Math.cos(a),.085,.74,.085,gold);
    }
    taper(14.3,1.3,.8,cn?2.58:3.25,glass);
    taper(15.6,1.1,cn?2.58:3.25,2,dark);
    for(let i=0;i<4;i++)taper(15.55+i*.3,.105,(cn?2.65:3.32)-i*(cn?.14:.31),(cn?2.65:3.32)-i*(cn?.14:.31),i%2?gold:ice);
    taper(16.7,3,1,.42,stone);
    if(cn)taper(19.35,.65,.85,.51,red);
    for(let i=0;i<9;i++)taper(19.7+i*.48,.48,.23-i*.02,.21-i*.02,i%2?white:red);
    if(cn) for(const x of [-.47,.47])block(x,8,.97,.12,15,.12,red).rotation.z=x*.07;
  }else if(key==='dome'){
    // Keep the outer minarets inside the narrowest phone framing.
    g.scale.x=.87;
    const dome=(x,y,z,r)=>{
      taper(y-3,3,r,r,stone,16,x,z);
      mesh(new T.SphereGeometry(r,20,10,0,Math.PI*2,0,Math.PI/2),glass,x,y,z);
      for(let j=0;j<12;j++){
        const rib=mesh(new T.TorusGeometry(r+.02,.03,4,16,Math.PI/2),gold,x,y,z);
        rib.rotation.y=j*Math.PI/6;
      }
      taper(y+r,.95,.12,0,gold,8,x,z);
      for(let i=-3;i<=3;i++) block(x+i*r*.23,y-1,z+r*Math.sqrt(1-(i*.23)**2),.18,.85,.14,gold);
    };
    block(0,4,0,13,8,6,stone);
    dome(0,12,0,4.3);
    for(const x of [-4,4])dome(x,9,2,2.4);
    dome(0,9,3.4,2.8);
    for(const x of [-8,-6.2,-4.9,4.9,6.2,8]){
      const h=21-Math.abs(x)*.54,z=Math.abs(x)===8?3:-2;
      taper(0,h,.48,.23,stone,10,x,z);
      for(const y of [h-6,h-3.5,h-1])taper(y,.32,.32,.58,gold,10,x,z);
      taper(h,2.8,.35,0,dark,10,x,z);
    }
  }else if(key==='yueyang'){
    block(0,1.2,0,16,2.4,10,stone);
    block(0,.15,-10,72,.3,13,glass);
    for(let i=0;i<3;i++){
      const y=2.4+i*4.35,w=13.7-i*1.45;
      block(0,y+1.7,0,w-2,3.4,5.4,dark);
      for(let j=-3;j<=3;j++){
        block(j*w/8,y+1.7,2.75,.26,3.4,.28,tile);
        if(j<3)block((j+.5)*w/8,y+1.7,2.73,.76,1.6,.13,gold);
      }
      for(let j=-3;j<=3;j++)block(j*w/8,y+2.75,2.86,.7,.13,.12,red);
      // Swept gold eaves and a rounded helmet roof on the third floor.
      block(0,y+3.45,0,w,.24,7,gold);
      const roof=mesh(new T.SphereGeometry(1,24,10,0,Math.PI*2,0,Math.PI/2),stone,0,y+3.52,0);
      roof.scale.set(w/2,i===2?2.05:.85,3.5);
      for(const x of [-w/2,w/2])
        block(x,y+3.72,2.9,1.15,.16,.25,gold).rotation.z=Math.sign(x)*.38;
    }
  }else if(key==='brick'){
    const trimStone=lit(0xffdd9d);
    for(let i=0;i<7;i++){
      const w=6.2-i*.53,y=i*2.85;
      taper(y,2.8,w,w-.32,stone,4);
      taper(y+2.55,.3,w+.12,w+.12,gold,4);
      for(const x of [-1,1])block(x*w*.63,y+1.36,w*.709,.1,2.56,.09,trimStone);
      block(0,y+1.28,w*.707,.73,1.7,.1,dark);
    }
    taper(19.94,1.5,1.7,.06,stone,4);
  }else{
    const crane=key==='crane',n=crane?4:8;
    block(0,2,0,10,4,7,stone);
    for(let i=0;i<5;i++){
      const w=(crane?7:6.1)-i*.58,y=4+i*3.1;
      taper(y,2.2,w*.67,w*.67,tile,n);
      taper(y+.6,1,w*.675,w*.675,gold,n);
      for(let j=-2;j<=2;j++)block(j*w*.18,y+1.1,w*.67*Math.cos(Math.PI/n),.18,2.2,.22,dark);
      for(let j=-3;j<=3;j++)block(j*w*.153,y+.38,w*.66,.105,.62,.12,crane?tile:ice);
      taper(y+2,.16,w,w,gold,n);
      taper(y+2.16,i===4?2.3:1.1,w,i===4?.12:w*.4,crane?tile:dark,n);
      for(let j=0;j<n;j++){
        const a=(j+.5)*2*Math.PI/n;
        taper(y+2,.72,.18,0,gold,5,w*Math.sin(a),w*Math.cos(a));
      }
    }
    taper(20.8,2.2,.26,0,gold);
  }
  return g;
}
