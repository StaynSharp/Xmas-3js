// Procedural architectural miniatures for destinations 78–102.
// Local units; the visitor-facing side is +Z. Geometry is instanced by primitive.
import * as T from './assets/three.module.js';

export const zh={
  78:'费萨拉巴德钟楼',79:'日产体育场',80:'天一阁',81:'西樵山观音像',82:'哈桑二世清真寺',
  83:'可可之家大厦',84:'戚城东门',85:'阿尼特卡比陵墓',86:'紫霄宫',87:'大召寺',
  88:'唐山博物馆',89:'拉瓦尔品第基督教堂',90:'安国寺',91:'乌沙卡海洋世界',92:'玉佛苑',
  93:'常州天宁寺',94:'广安大桥',95:'马德里王宫',96:'五一体育场',97:'达加杜谢特哈拉瓦伊象神庙',
  98:'华严寺',99:'布尔萨大清真寺',100:'杜甫江阁',101:'圣多明各教堂',102:'风之宫'
};

const C={
  snow:0xfff5df,ivory:0xe6d8b8,limestone:0xc8b89c,stone:0x887b6b,brick:0xa94632,
  red:0x9e2e25,rose:0xd96e56,pink:0xd87868,ochre:0xc8893c,gold:0xdba446,
  brass:0xb87932,green:0x397b68,jade:0x387c6e,teal:0x376d77,blue:0x315b86,
  glass:0x7bb9d0,ice:0x9de8ff,amber:0xffbd55,coral:0xef5540,ink:0x25334b,
  slate:0x39475a,dark:0x282a32,wood:0x5b3929,cream:0xf4e6c6,white:0xf2eee3
};
const pi=Math.PI,tau=2*pi,up=new T.Vector3(0,1,0),sides=[-1,1];

export function build(i){
  if(!Object.hasOwn(zh,i))throw new RangeError('Unknown collection index '+i);
  const group=new T.Group(),batches=new Map(),geometries=new Map(),pose=new T.Object3D();
  const glowing=new Set([C.ice,C.amber,C.coral]);
  function geometry(kind){
    if(!geometries.has(kind))geometries.set(kind,
      kind==='box'?new T.BoxGeometry():
      kind==='sphere'?new T.SphereGeometry(1,16,10):
      kind==='oct'?new T.CylinderGeometry(1,1,1,8):
      kind==='cone8'?new T.CylinderGeometry(.08,1,1,8):
      kind==='cone4'?new T.CylinderGeometry(.08,1,1,4,1,false,pi/4):
      kind==='cyl'?new T.CylinderGeometry(1,1,1,16):
      kind==='cyl6'?new T.CylinderGeometry(1,1,1,6):
      new T.CylinderGeometry(1,1,1,12));
    return geometries.get(kind);
  }
  function put(kind,x,y,z,w,h,d,color,rotation=null){
    const lit=glowing.has(color),key=kind+(lit?':lit':':mat');
    if(!batches.has(key))batches.set(key,{geo:geometry(kind),lit,items:[]});
    pose.position.set(x,y,z);pose.scale.set(w,h,d);
    if(Array.isArray(rotation))pose.rotation.set(rotation[0]||0,rotation[1]||0,rotation[2]||0);
    else if(rotation&&rotation.isVector3)pose.quaternion.setFromUnitVectors(up,rotation.clone().normalize());
    else pose.rotation.set(0,0,rotation||0);
    pose.updateMatrix();batches.get(key).items.push([pose.matrix.clone(),new T.Color(color)]);
  }
  const box=(x,y,z,w,h,d,c,a=0)=>put('box',x,y,z,w,h,d,c,a);
  const ball=(x,y,z,w,h,d,c)=>put('sphere',x,y,z,w,h,d,c);
  const cyl=(x,y,z,r,h,c,n=16,top=1,depth=1)=>put(n===8?'oct':'cyl',x,y,z,r,h,r*depth,c);
  const cone=(x,y,z,r,h,c,n=8)=>put(n===4?'cone4':'cone8',x,y,z,r,h,r,c);
  function rod(a,b,r,c){
    const dir=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=dir.length();if(!len)return;
    put('cyl6',(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,c,dir);
  }
  function beam(a,b,r,c){rod(a,b,r,c)}
  function ring(x,y,z,r,ry,c,n=32){
    for(let j=0;j<n;j++){
      const a=tau*j/n,b=tau*(j+1)/n;
      rod([x+r*Math.cos(a),y+ry*Math.sin(a),z+r*Math.sin(a)],
          [x+r*Math.cos(b),y+ry*Math.sin(b),z+r*Math.sin(b)],.095,c);
    }
  }
  function frontWindow(x,y,z,w,h,c=C.ice){
    box(x,y,z,w,h,.13,C.ink);box(x,y,z+.075,w*.72,h*.75,.06,c);
    box(x,y,z+.13,.055,h,.05,C.brass);box(x,y,z+.13,w,.055,.05,C.brass);
  }
  function clock(x,y,z,r){
    ball(x,y,z,r,r,.18,C.cream);ball(x,y,z+.115,r*.84,r*.84,.08,C.white);
    for(let k=0;k<12;k++){
      const a=tau*k/12;ball(x+Math.sin(a)*r*.67,y+Math.cos(a)*r*.67,z+.17,.055,.055,.055,C.brass);
    }
    rod([x,y,z+.2],[x-r*.03,y+r*.39,z+.2],.055,C.ink);
    rod([x,y,z+.2],[x+r*.36,y-r*.08,z+.2],.045,C.ink);
    ball(x,y,z+.23,.085,.085,.065,C.coral);
  }
  function arcade(x,y,z,w,h,n,c=C.ivory,depth=.28){
    box(x,y+h/2,z,w,h,depth,C.ink);
    const gap=w/n;
    for(let j=0;j<n;j++){
      const xx=x+(j-(n-1)/2)*gap;
      box(xx,y+h*.28,z+depth*.52,gap*.45,h*.55,.07,c);
      ball(xx,y+h*.69,z+depth*.52,gap*.23,.2,.08,c);
      box(xx-gap*.33,y+h*.32,z+depth*.56,.12,h*.61,.1,C.brass);
      box(xx+gap*.33,y+h*.32,z+depth*.56,.12,h*.61,.1,C.brass);
    }
    box(x,y+h,z,w+.18,.18,depth+.2,C.cream);
  }
  // Raised foundations anchor the landmarks in the shared village scene. Bridges and
  // stadium bowls supply their own low datum so their silhouettes remain readable.
  function footing(width=18.6,depth=4.8){
    box(0,1.18,0,width,4.36,depth,C.slate);
    box(0,3.34,depth*.51,width+.12,.16,.22,C.brass);
    for(let j=-7;j<=7;j++)box(j*width/16,2.23,depth*.51,.34,.72,.13,j%3?C.amber:C.ice);
  }
  function asianRoof(x,eaveY,z,w,d,rise,c=C.green){
    // Two deep pitched planes, a visible front gable, ridged cap and lifted corners.
    const slope=Math.atan2(2*rise,d),len=Math.hypot(d/2,rise);
    box(x,eaveY+rise/2,z+d/4,w,.25,len,c,[slope,0,0]);
    box(x,eaveY+rise/2,z-d/4,w,.25,len,c,[-slope,0,0]);
    box(x,eaveY+.08,z+d/2,w*1.12,.2,.16,C.brass);
    box(x,eaveY+rise,z,w*1.04,.26,.3,C.ochre);
    beam([x-w*.5,eaveY,z+d*.5],[x,eaveY+rise,z+d*.5],.105,C.brass);
    beam([x,eaveY+rise,z+d*.5],[x+w*.5,eaveY,z+d*.5],.105,C.brass);
    for(const sx of sides)for(const sz of sides){
      beam([x+sx*w*.48,eaveY,z+sz*d*.48],[x+sx*w*.56,eaveY+.56,z+sz*d*.57],.105,C.brass);
    }
    for(let sx=-1;sx<=1;sx+=2)ball(x+sx*w*.48,eaveY-.2,z+d*.48,.2,.3,.2,C.coral);
  }
  function chineseHall(x,z,w,d,y,h,wall=C.red,roof=C.green,cols=5){
    box(x,y+h/2,z,w,h,d,wall);
    box(x,y+.23,z+d*.51,w+.2,.22,.12,C.ochre);
    for(let j=0;j<cols;j++){
      const xx=x+(j-(cols-1)/2)*w/cols;
      box(xx,y+h*.52,z+d*.51,.24,h*.86,.24,C.ochre);
      if(j>0&&j<cols-1)frontWindow(xx,y+h*.61,z+d*.51,w/cols*.48,h*.35,C.cream);
    }
    asianRoof(x,y+h,z,w*1.13,d*1.17,Math.min(1.45,h*.36),roof);
  }
  function pagodaTier(x,y,z,r,bodyH,roofColor=C.green,wall=C.red){
    cyl(x,y+bodyH/2,z,r*.72,bodyH,wall,8);
    for(let k=-1;k<=1;k++){
      const xx=x+k*r*.37;
      box(xx,y+bodyH*.62,z+r*.69,.28,bodyH*.48,.1,C.cream);
    }
    const ew=r*1.24,rise=r*.24;
    asianRoof(x,y+bodyH,z,ew,r*1.12,rise,roofColor);
    box(x,y+bodyH+.05,z,ew*1.08,.17,r*1.2,C.brass);
  }
  function minaret(x,z,h,r,body=C.cream,cap=C.green){
    box(x,3+(h-3)/2,z,r*1.65,h-3,r*1.65,body);
    for(let y=6;y<h-2;y+=2.25){
      box(x,y,z+r*.83,r*1.72,.17,.14,C.brass);
      box(x,y+.72,z+r*.83,r*.68,.83,.11,C.ink);
    }
    for(const y of [h*.57,h*.78,h-.85]){
      box(x,y,z,r*2,.25,r*2,C.brass);
      for(let j=0;j<8;j++){
        const a=tau*j/8;rod([x+Math.cos(a)*r*.9,y,z+Math.sin(a)*r*.9],
          [x+Math.cos(a)*r*1.05,y+.35,z+Math.sin(a)*r*1.05],.045,C.cream);
      }
    }
    cone(x,h-.68,z,r*1.45,1.45,cap,8);rod([x,h+.02,z],[x,h+.85,z],.09,C.gold);
  }
  function dome(x,y,z,r,c=C.green){
    cyl(x,y,z,r*.78,.55,C.brass,16,.86);
    ball(x,y+r*.32,z,r,r*.77,r,c);
    ring(x,y+r*.65,z,r*.5,r*.28,C.cream,20);
    cone(x,y+r*.95,z,.24,.72,C.gold,8);
  }

  if(i===78){ // Faisalabad Clock Tower: eight-sided British-Raj clock tower and cupola.
    footing(15.5,4.6);
    cyl(0,5.1,0,3.65,3.6,C.ochre,8);cyl(0,8.15,0,3.92,.62,C.cream,8);
    cyl(0,12.25,0,3.0,7.7,C.rose,8);
    for(let y=9;y<=15.7;y+=1.16){
      cyl(0,y,0,3.08,.16,C.cream,8);
      for(let k=0;k<8;k++){
        const a=tau*k/8,x=2.74*Math.cos(a),z=2.74*Math.sin(a);
        if(z>.7)frontWindow(x,y+.47,z,.42,.74,C.ice);
      }
    }
    cyl(0,16.56,0,3.42,.48,C.brass,8);
    cyl(0,18.38,0,2.55,3.45,C.ochre,8);
    for(const a of [0,pi/2,pi,3*pi/2]){
      const x=2.57*Math.cos(a),z=2.57*Math.sin(a);
      if(z>0)clock(x,18.35,z,.76);
    }
    cyl(0,20.25,0,2.8,.4,C.cream,8);cone(0,21.02,0,2.52,1.35,C.red,8);
    cyl(0,21.72,0,.23,.5,C.gold,8);
  }else if(i===79){ // Nissan Stadium: broad open oval bowl under a continuous trussed roof.
    cyl(0,3.65,0,1,1,C.slate,16); // small anchor beneath the elliptical construction
    box(0,3.65,0,19.6,1.55,10.2,C.ink);
    box(0,4.52,0,17.7,.5,8.7,C.green);
    for(let row=0;row<6;row++){
      const w=18.7-row*.62,z=4.35-row*.28,y=4.25+row*.49;
      box(0,y,0,w,.38,9.25-row*.67,row%2?C.blue:C.slate);
      for(const s of sides)box(s*w*.48,y+.26,z,.34,.38,.3,C.cream);
    }
    for(let row=0;row<4;row++){
      box(0,5.15+row*.42,4.87-row*.22,17.8-row*.92,.24,.09,row%2?C.ice:C.amber);
    }
    // Sculpted end arches carry a lattice canopy but preserve the pitch opening.
    for(const sx of sides){
      for(let k=0;k<9;k++){
        const z=-4.5+k*1.12,x=sx*(8.2-.12*Math.abs(z));
        rod([x,5.1,z],[x*1.04,13.3-.13*Math.abs(z),z],.105,C.cream);
        rod([x*1.04,13.3-.13*Math.abs(z),z],[x*.8,13.6,z],.105,C.ice);
      }
    }
    for(let k=0;k<44;k++){
      const a=tau*k/44,x=9.5*Math.cos(a),z=4.9*Math.sin(a),y=11.7+.6*Math.cos(2*a);
      rod([x*.91,7.4,z*.91],[x,y,z],.11,k%3?C.cream:C.brass);
      rod([x,y,z],[x*.91,10.6,z*.91],.12,C.cream);
    }
    ring(0,11.85,0,9.45,4.9,C.cream,48);ring(0,11.56,0,8.65,4.5,C.ice,48);
    for(const x of [-8.6,-4.3,0,4.3,8.6])box(x,12.4,-4.5,1.1,.6,.45,C.snow);
  }else if(i===80){ // Tianyi Ge: low six-bay library, garden halls and the taller Zunjing pavilion.
    footing(19.2,4.5);
    box(0,5.1,-.1,18.5,.55,4.4,C.cream);
    chineseHall(-2.1,0,7.3,4.5,5.3,3.7,C.wood,C.slate,6);
    for(let x=-4.75;x<=.56;x+=1.06){box(x,7.45,2.31,.15,1.15,.14,C.ochre)}
    box(-2.1,7.4,2.32,7.6,.12,.16,C.brass);
    chineseHall(5.8,-.6,5.2,4.5,5.3,4.1,C.red,C.green,5);
    chineseHall(-7.2,-.6,4.4,4.5,5.3,3.5,C.red,C.green,4);
    // Zunjing Pavilion is a two-storey, double-eaved landmark inside the book garden.
    box(0,6.25,-2.05,19,.42,.28,C.limestone);
    box(5.8,8.05,-2.1,3.5,5.2,3.1,C.wood);
    for(const xx of [4.55,5.8,7.05])for(const yy of [7.2,8.5])frontWindow(xx,yy,-.46,.47,.72,C.cream);
    asianRoof(5.8,10.8,-2.1,4.5,3.8,1.1,C.slate);
    box(5.8,11.35,-2.1,3.7,.35,3.15,C.brass);
    asianRoof(5.8,11.55,-2.1,5.0,4.1,1.25,C.green);
    cyl(-5.2,5.7,1.2,1.4,.18,C.teal,24);
    for(let k=0;k<7;k++){const a=tau*k/7;ball(-5.2+1.8*Math.cos(a),5.8,1.2+1.1*Math.sin(a),.45,.55,.32,k%2?C.ivory:C.stone)}
    for(const x of [-8.6,8.6])box(x,6.2,-2,.16,2.5,.16,C.brass);
  }else if(i===81){ // Guanyin of Mount Xiqiao: monumental seated bodhisattva on a lotus.
    footing(15.8,4.5);
    for(let y=4.25;y<6.15;y+=.48)cyl(0,y,0,4.9-(y-4.25)*.22,.38,C.gold,32,1.1);
    for(let k=0;k<24;k++){
      const a=tau*k/24,x=4.45*Math.cos(a),z=4.45*Math.sin(a);
      ball(x,6.48,z,.48,1.6,.58,k%3?C.brass:C.gold);
      rod([x*.91,6.3,z*.91],[x*1.12,7.35,z*1.12],.07,C.cream);
    }
    ball(0,8.1,0,4.35,2.75,3.6,C.ochre);
    cone(0,11.15,0,3.35,6.6,C.gold,8);ball(0,14.32,0,2.15,2.2,1.7,C.gold);
    // Soft, long sleeves and hands meet at the lap in the seated pose.
    ball(-2.3,10.1,1.15,1.13,3.0,1.08,C.brass);ball(2.3,10.1,1.15,1.13,3.0,1.08,C.brass);
    ball(0,8.45,1.95,2.15,.67,.6,C.gold);ball(0,8.8,2.27,.57,.5,.38,C.cream);
    ball(0,16.2,0,1.2,1.38,1.08,C.gold);ball(0,17.16,0,1.52,.66,1.31,C.brass);
    // Crown points, urna, calm face and front-facing aureole.
    for(let k=-3;k<=3;k++){
      const x=k*.34,y=17.35+Math.max(0,1.0-Math.abs(k)*.27);
      rod([x,17.3,0],[x,y,0],.095,C.gold);ball(x,y,0,.12,.2,.12,C.cream);
    }
    ball(-.43,16.37,.93,.13,.095,.07,C.ink);ball(.43,16.37,.93,.13,.095,.07,C.ink);
    ball(0,16.06,.96,.1,.2,.1,C.brass);
    ring(0,15.8,-.65,3.25,3.65,C.cream,48);
    for(let k=0;k<8;k++){const a=tau*k/8;ball(3.3*Math.cos(a),15.8+3.7*Math.sin(a),-.57,.1,.1,.1,C.ice)}
  }else if(i===82){ // Hassan II Mosque: Atlantic-facing prayer hall with its towering square minaret.
    footing(20,4.8);
    box(0,6.7,-.35,17.6,6.3,8.0,C.cream);
    for(let j=0;j<9;j++){
      const x=(j-4)*1.92;
      box(x,6.72,3.75,1.42,5.25,.32,j%2?C.ivory:C.snow);
      ball(x,9.35,3.92,.7,1.05,.28,C.brass);
      box(x,6.3,4.0,.17,4.75,.16,C.ochre);
    }
    for(const z of [-3.8,0,3.8]){
      box(0,10.05,z,18.4,.33,1.0,C.green);
      for(const x of sides.map(s=>s*8.7))box(x,8.1,z,.38,4.1,.38,C.brass);
    }
    for(const x of [-5.4,-1.8,1.8,5.4])dome(x,10.25,-.4,1.25,C.green);
    box(0,10.1,-.5,18.8,.45,8.8,C.brass);
    // The square minaret carries a green lantern crown and unmistakable high shaft.
    minaret(8.2,-1.55,21.35,1.34,C.limestone,C.green);
    for(let y=5.2;y<18.7;y+=1.35){box(8.2,y,.0,1.62,.1,.15,C.green)}
    box(-8.4,8.4,-1.6,.35,11,.38,C.cream);box(-8.4,14.1,-1.6,.65,.28,.65,C.brass);
  }else if(i===83){ // Cocoa House: curved-corner concrete slab tower with deep vertical fins.
    footing(14.5,4.6);
    box(0,5.0,0,11.7,3.1,5.8,C.stone);box(0,6.62,0,12.5,.22,6.2,C.ivory);
    box(0,13.0,-.05,7.3,14.7,4.4,C.limestone);
    ball(-3.63,13.0,-.05,.68,7.35,2.19,C.limestone);ball(3.63,13.0,-.05,.68,7.35,2.19,C.limestone);
    for(let level=0;level<25;level++){
      const y=6.2+level*.55;
      box(0,y,2.22,7.24,.095,.13,level%4===0?C.brass:C.cream);
      for(let col=-4;col<=4;col++){
        const x=col*.77;
        if(Math.abs(x)<3.4)box(x,y+.23,2.25,.47,.27,.1,(level+col)%5?C.blue:C.ice);
      }
    }
    for(let col=-4;col<=4;col++)box(col*.79,13.05,2.35,.19,14.2,.18,C.stone);
    box(0,20.7,0,7.8,.52,4.8,C.cream);box(0,21.2,0,4.6,.5,3.2,C.stone);
    for(const x of [-1.65,-.55,.55,1.65])rod([x,21.45,0],[x*.78,22,0],.07,C.ice);
  }else if(i===84){ // Qicheng East Gate: massive arched city wall and a two-eave gate tower.
    footing(20,4.8);
    box(0,6.0,-.35,20,5.7,3.4,C.brick);
    // Portal reveal, dark opening and heavy curved arch voussoirs.
    box(0,5.7,1.48,4.8,5.1,.22,C.ink);
    box(-3.35,5.78,1.63,1.25,5.15,.38,C.ochre);box(3.35,5.78,1.63,1.25,5.15,.38,C.ochre);
    for(let k=0;k<=12;k++){
      const a=pi*k/12;
      box(2.4*Math.cos(a),8.25+2.24*Math.sin(a),1.67,.47,.58,.44,k%2?C.ochre:C.cream);
    }
    for(let x=-9.4;x<=9.5;x+=1.8){
      box(x,9.0,1.47,.95,.75,.55,C.ochre);
      for(const y of [3.7,5.3,7.0])box(x,y,1.55,.36,.9,.12,C.amber);
    }
    box(0,9.05,-.3,12.8,1.1,4.35,C.red);
    chineseHall(0,-.2,10.7,4.1,9.5,3.5,C.red,C.green,7);
    asianRoof(0,14.6,-.2,12.2,5.5,1.7,C.green);
    for(const x of [-5.8,5.8])box(x,10.8,-.2,.3,2.4,.3,C.brass);
  }else if(i===85){ // Anıtkabir: long ceremonial podium, columned Hall of Honor and stone sarcophagus.
    footing(20.5,5.2);
    for(let step=0;step<4;step++)box(0,4.3+step*.65,-.4,19.4-step*.85,1.18,8.1-step*.52,C.limestone);
    box(0,9.1,-.45,14.5,6.5,7.0,C.ivory);
    for(const x of [-6.4,-4.8,-3.2,-1.6,0,1.6,3.2,4.8,6.4]){
      cyl(x,9.2,3.05,.42,6.45,C.cream,12);
      cyl(x,6.15,3.05,.56,.31,C.brass,12);cyl(x,12.28,3.05,.56,.31,C.brass,12);
    }
    box(0,12.6,-.4,15.8,.6,8.1,C.limestone);box(0,13.05,-.4,15.0,.32,7.7,C.cream);
    box(0,10.25,3.62,4.2,2.15,.55,C.ochre);
    for(const y of [8.0,8.35])for(let x=-6;x<=6;x+=1.2)box(x,y,-4.0,.72,.1,.12,C.brass);
    for(let k=0;k<14;k++)box(0,3.15+k*.27,4.25+k*.13,6.4+k*.28,.18,.23,C.cream);
  }else if(i===86){ // Purple Cloud Temple: high stone stair, axial red halls and gilded double eaves.
    footing(20,4.9);
    for(let k=0;k<8;k++)box(0,4.0+k*.49,3.7-k*.61,15.5-k*.77,.32,1.15,C.limestone);
    for(const x of [-8.2,8.2]){
      chineseHall(x,-1.0,4.4,3.7,4.9,3.2,C.red,C.green,4);
      box(x,8.35,-1.1,5.15,.22,4.4,C.brass);
    }
    chineseHall(0,-1.35,10.2,5.0,7.4,4.4,C.red,C.green,7);
    asianRoof(0,12.2,-1.35,11.8,5.8,1.55,C.green);
    box(0,14.2,-1.35,8.1,.42,3.7,C.red);
    asianRoof(0,14.55,-1.35,10.7,5.2,1.47,C.slate);
    box(0,16.1,1.25,4.2,1.1,.24,C.dark);box(0,16.1,1.42,3.5,.82,.11,C.gold);
    for(const x of [-5.2,5.2]){
      cyl(x,9.0,-3.15,.27,4.5,C.brass,8);ball(x,11.35,-3.15,.35,.42,.35,C.coral);
    }
    box(0,5.3,4.35,1.0,1.7,.7,C.brass);cone(0,6.37,4.35,.68,.62,C.brass,8);
  }else if(i===87){ // Da Zhao: red-and-gold central lamasery on a long north–south temple axis.
    footing(19.6,4.7);
    chineseHall(0,1.0,14.6,4.1,4.7,3.7,C.red,C.green,9);
    chineseHall(0,-1.2,12.5,4.2,8.4,3.9,C.wood,C.green,8);
    box(0,12.45,-1.25,10.2,.4,3.9,C.brass);
    chineseHall(0,-1.35,11.2,4.4,12.8,4.2,C.red,C.slate,7);
    asianRoof(0,17.2,-1.35,13.1,5.4,1.65,C.green);
    for(const x of [-7.9,7.9]){
      box(x,8.1,-.6,1.55,6.2,1.5,C.red);asianRoof(x,11.2,-.6,2.3,2.0,.63,C.green);
      cone(x,12.5,-.6,.36,.65,C.gold,8);
    }
    // Silver Buddha glints through the broad central hall doorway.
    box(0,8.3,1.42,3.0,4.3,.25,C.dark);ball(0,9.1,1.64,.91,1.7,.46,C.ivory);
    ball(0,10.62,1.64,.63,.61,.44,C.cream);ball(0,10.83,1.88,.11,.11,.08,C.gold);
    for(const x of [-.38,.38])ball(x,10.72,1.94,.07,.065,.05,C.ink);
    box(0,12.1,1.5,2.55,.5,.28,C.gold);
  }else if(i===88){ // Tangshan Museum: folded mineral-like galleries wrapped around a glazed central hall.
    footing(19,4.8);
    box(0,6.1,-.3,17.4,4.6,7.0,C.stone);
    box(0,6.65,3.32,16.3,3.2,.25,C.glass);
    for(let x=-7.4;x<=7.5;x+=1.48)box(x,6.45,3.52,.16,3.9,.18,C.cream);
    // Three offset galleries make the museum read as a compact campus, not a box.
    box(-4.3,9.55,-.65,8.4,3.2,5.1,C.limestone);
    box(4.2,10.0,-.55,8.0,3.7,5.4,C.ivory);
    box(0,12.15,-.3,7.7,3.4,4.5,C.stone);
    for(const j of [-1,1]){
      const x=j*4.15;
      for(let k=0;k<8;k++){
        const xx=x+j*k*.22;
        box(xx,11.75-k*.27,-.5,1.35,.22,5.65,C.cream);
      }
    }
    // Angular roof ribbons recall a folded shard of Tangshan ceramic.
    for(let k=0;k<9;k++){
      const x=-8+k*2;
      rod([x,12.0,-3.3],[x*.82,15.5,-.2],.16,k%3?C.limestone:C.cream);
      rod([x*.82,15.5,-.2],[x*.77,12.7,2.4],.16,C.ivory);
    }
    box(0,15.3,-.2,6.9,.34,3.2,C.glass);box(0,15.55,-.2,5.8,.18,2.4,C.ice);
    for(const x of [-7.8,7.8])box(x,8.9,3.64,.24,5.0,.25,C.brass);
  }else if(i===89){ // Christ Church, Rawalpindi: red-brick nave, lancets and square bell tower.
    footing(17.6,4.6);
    box(0,7.3,-.5,13.7,8.4,7.5,C.brick);
    for(let x=-5.6;x<=5.7;x+=1.4){
      box(x,7.7,3.34,.63,2.5,.17,C.ink);cone(x,9.13,3.34,.43,1.2,C.cream,4);
      box(x,7.6,3.46,.09,2.25,.12,C.cream);
    }
    // High, steep gabled nave with a cross-lit rose window.
    for(let j=0;j<22;j++)box(0,11.6+j*.2,-.5,13.8*(1-j/22),.22,7.5,C.brick);
    for(const sx of sides)box(sx*3.45,13.75,-.5,8.65,.42,8.15,C.slate,-sx*Math.atan2(4.5,6.9));
    ball(0,13.2,3.35,1.08,1.08,.15,C.cream);
    ball(0,13.2,3.48,.83,.83,.15,C.ice);
    box(0,11.5,-.5,14.2,.35,8.1,C.slate);
    box(-5.65,11.9,2.1,3.1,15.7,3.25,C.brick);
    for(let y=5.2;y<17;y+=1.55)frontWindow(-5.65,y,3.82,.68,1.12,C.ice);
    for(const x of [-6.7,-4.6])cone(x,19.85,2.1,.65,1.9,C.slate,4);
    box(-5.65,20.1,2.1,3.5,.48,3.7,C.cream);cone(-5.65,21.3,2.1,1.5,1.4,C.brick,4);
    rod([-5.65,21.5,2.1],[-5.65,22,2.1],.11,C.gold);
    // West entrance porch and a small cross on the gable.
    arcade(1.9,4.7,3.72,4.0,4.1,3,C.cream,.36);
    box(0,16.65,0,.18,1.55,.18,C.cream);box(0,16.9,0,.85,.18,.18,C.cream);
  }else if(i===90){ // Anguo Temple: cliffside three-eye stone gate below a mural hall and bronze pavilion.
    footing(20,4.8);
    for(let k=0;k<5;k++)box(0,4.1+k*.55,3.75-k*.75,19-k*.72,.34,1.5,C.stone);
    box(0,6.25,-1.5,18.5,5.0,3.3,C.brick);
    for(const x of [-5.25,0,5.25]){
      box(x,6.25,.25,4.1,4.4,.44,C.ink);
      for(let j=0;j<=12;j++){
        const a=pi*j/12;
        box(x+1.95*Math.cos(a),8.32+1.75*Math.sin(a),.29,.36,.45,.4,C.limestone);
      }
    }
    box(0,9.15,-1.3,12.8,1.1,4.4,C.brass);
    chineseHall(0,-1.4,12.8,5.0,10.0,4.6,C.red,C.slate,5);
    asianRoof(0,15.05,-1.4,14.5,6.0,1.55,C.green);
    box(0,16.3,-1.4,5.2,.32,3.2,C.brass);box(0,16.5,-1.4,4.0,.22,2.6,C.gold);
    // Cliff-side mural panels and paired bronze guardian lamps.
    for(const sx of sides){
      box(sx*7.2,8.3,.26,2.2,3.3,.15,C.ochre);
      for(let k=0;k<4;k++)box(sx*7.2,7.2+k*.65,.38,1.65,.13,.1,k%2?C.brass:C.cream);
      cyl(sx*8.2,7.2,3.1,.55,.6,C.brass,12);cone(sx*8.2,8.0,3.1,.44,1.2,C.brass,8);
    }
  }else if(i===91){ // uShaka Marine World: the Phantom Ship on a wave-shaped aquarium plinth.
    footing(19,4.8);
    // Sea trough and its segmented rolling foam line.
    box(0,4.7,1.0,18.5,2.0,6.5,C.teal);
    for(let k=0;k<32;k++){
      const x=-9+k*.58,y=5.65+.48*Math.sin(k*.56);
      ball(x,y,4.25,.44,.28,.24,k%3?C.ice:C.cream);
    }
    // Side-on wreck silhouette, with raised bow, stern, keel and deck gunwales.
    box(0,7.15,-.1,16.2,1.5,3.6,C.wood);
    for(const s of sides)rod([s*8.1,6.4,-1.7],[s*5.7,4.7,-1.7],.34,C.brass);
    box(0,8.0,0,15.5,.42,3.4,C.brass);
    for(const x of [-6.8,6.8])box(x,9.4,-.2,2.8,3.2,3.1,C.stone);
    // Mast, triangular sails and rigging.
    for(const x of [-3.0,1.8]){
      rod([x,8.1,0],[x,19.5,0],.19,C.wood);
      for(const y of [11.5,14.2,16.8])rod([x-2,y,0],[x+2,y,0],.1,C.brass);
      const top=[x,18.7,.15];
      for(const s of sides){
        const p=[x+s*(x<0?1.9:2.0),14.6,.12];
        // A warm canvas panel is assembled from a narrow stack of instanced strips.
        for(let q=0;q<7;q++)box(x+s*(q*.25),17.8-q*.43,.15,1.85-q*.25,.34,.09,q%2?C.cream:C.ivory);
        rod(top,p,.055,C.dark);rod([x,10.0,.05],[p[0],p[1],.12],.05,C.cream);
      }
    }
    for(const x of [-7,-4.5,4.5,7])rod([x,8.2,0],[x,11.0,0],.09,C.cream);
    box(0,4.05,3.4,10,.2,.2,C.ice);
  }else if(i===92){ // Jade Buddha Palace: monumental two-storey hall protecting a single jade carving.
    footing(19.8,4.8);
    box(0,5.2,-.2,16.0,3.0,6.3,C.brick);
    chineseHall(0,-.2,16.2,6.4,6.2,7.0,C.red,C.green,9);
    box(0,13.4,-.2,17.2,.4,6.9,C.brass);
    chineseHall(0,-.2,12.6,5.6,13.8,4.1,C.red,C.slate,7);
    asianRoof(0,18.25,-.2,15.1,7.2,1.8,C.green);
    cone(0,20.45,-.2,.9,1.0,C.gold,8);
    // Pale green single-stone Buddha, visible in the great central opening.
    box(0,9.2,3.14,4.2,5.9,.3,C.dark);
    ball(0,9.8,3.38,1.58,2.5,.57,C.jade);ball(0,12.05,3.38,1.05,1.2,.55,C.jade);
    ball(0,12.65,3.42,1.22,.36,.42,C.jade);
    for(const x of [-.45,.45])ball(x,12.18,3.69,.085,.08,.05,C.ink);
    ball(0,11.9,3.7,.09,.16,.06,C.cream);
    ball(-1.05,8.15,3.45,.6,.5,.5,C.gold);ball(1.05,8.15,3.45,.6,.5,.5,C.gold);
    for(const x of [-6.6,6.6])chineseHall(x,-1.6,3.0,3.2,5.1,3.8,C.wood,C.green,3);
  }else if(i===93){ // Tianning Temple: 13 octagonal storeys and the soaring Tang-Song style pagoda.
    footing(14.5,4.5);
    chineseHall(-5.4,1.1,6.5,4.3,4.8,4.3,C.red,C.green,5);
    // Each octagonal level contracts gently; repeated deep eaves create the tower rhythm.
    const x=2.8,z=-.5;
    for(let level=0;level<13;level++){
      const r=3.45-level*.17,y=5.0+level*1.13;
      cyl(x,y+.4,z,r*.67,.85,C.red,8);
      for(let k=0;k<8;k++){
        const a=tau*k/8,xx=x+r*.64*Math.cos(a),zz=z+r*.64*Math.sin(a);
        if(zz>0)box(xx,y+.39,zz,.36,.54,.13,level%3?C.cream:C.gold);
      }
      // Projected galleries and eaves form the defining layered silhouette.
      cone(x,y+.97,z,r,1.02,C.green,8);
      ring(x,y+.56,z,r*.97,.25,C.brass,24);
      for(let k=0;k<8;k++){
        const a=tau*k/8;
        beam([x+r*.8*Math.cos(a),y+.65,z+r*.8*Math.sin(a)],
             [x+r*1.06*Math.cos(a),y+1.17,z+r*1.06*Math.sin(a)],.08,C.brass);
      }
    }
    cyl(x,20.45,z,.35,1.25,C.gold,8);cone(x,21.38,z,.44,.85,C.brass,8);
    for(let k=0;k<9;k++){
      const a=tau*k/9;rod([x+2.2*Math.cos(a),7.2,z+2.2*Math.sin(a)],[x+2.7*Math.cos(a),7.2,z+2.7*Math.sin(a)],.06,C.ice);
    }
  }else if(i===94){ // Gwangan Grand Bridge: lit double deck with twin cable-stayed towers.
    // Water cut and pier stems keep the long span grounded without a square plinth.
    box(0,1.0,0,22,2.0,3.7,C.teal);
    for(const x of [-9,-6,6,9])box(x,3.5,0,1.0,5.0,1.5,C.stone);
    box(0,6.2,0,22,.55,2.25,C.slate);box(0,7.1,0,22,.52,1.75,C.ink);
    box(0,6.55,1.16,22,.1,.12,C.ice);box(0,7.38,.92,22,.08,.12,C.amber);
    for(const towerX of [-5.6,5.6]){
      for(const xoff of [-.42,.42])box(towerX+xoff,13.0,-.1,.35,13.0,1.0,C.cream);
      for(const y of [8.2,10.3,12.7,15.3,18.2])box(towerX,y,-.1,1.15,.34,1.15,C.brass);
      for(const s of sides){
        for(let k=0;k<13;k++){
          const x=towerX+s*(.72+k*.42),y=18.2-k*.82;
          rod([towerX,y,0],[x,7.25,0],.055,k%3?C.ice:C.cream);
        }
      }
      box(towerX,20.0,-.1,.2,.75,.2,C.coral);
    }
    for(let k=0;k<40;k++){
      const x=-10+k*.512;
      box(x,7.72,.98,.16,.42,.12,k%4?C.ice:C.amber);
      box(x,6.68,1.23,.12,.3,.1,C.cream);
    }
    for(const s of sides)rod([s*10,7.7,-.8],[s*10,4.0,-.8],.12,C.brass);
  }else if(i===95){ // Royal Palace of Madrid: long baroque quadrangle, emphatic central bay and balustrade.
    footing(20,4.8);
    box(0,8.0,-.25,19.2,9.4,6.3,C.limestone);
    for(let level=0;level<4;level++){
      const y=4.45+level*2.02;
      for(let k=0;k<19;k++){
        const x=-8.55+k*.95;
        frontWindow(x,y,3.05,.52,1.0,level===2?C.blue:C.ink);
        box(x,y+1.0,3.11,.62,.12,.12,C.cream);
      }
      box(0,y+1.8,3.18,19.25,.22,.3,C.cream);
    }
    for(const x of [-8.8,8.8]){
      box(x,8.0,-.25,1.1,9.5,6.6,C.ivory);
      box(x,13.05,3.16,1.34,.85,.32,C.ochre);
    }
    box(0,8.3,3.11,5.2,8.7,.5,C.ivory);
    for(const x of [-1.75,-.88,0,.88,1.75]){
      box(x,8.5,3.45,.24,8.1,.28,C.ochre);
    }
    box(0,13.0,3.46,5.4,1.7,.36,C.limestone);
    cone(0,14.1,3.5,2.8,2.0,C.ivory,4);
    for(let x=-9;x<=9;x+=1.5){box(x,13.2,3.3,.48,.65,.48,C.cream);ball(x,13.65,3.3,.27,.35,.28,C.cream)}
    box(0,13.9,-.3,18.5,.38,6.6,C.cream);
    for(const x of [-7.2,7.2]){
      box(x,14.5,-.3,2.2,2.0,5.4,C.limestone);
      cone(x,15.65,-.3,1.3,1.7,C.cream,4);
    }
  }else if(i===96){ // Rungrado May Day Stadium: 16 magnolia petals arch above an oval bowl.
    box(0,4.5,0,19.0,3.0,9.4,C.ink);box(0,5.5,0,17.2,.5,7.4,C.green);
    for(let row=0;row<5;row++){
      box(0,4.15+row*.53,0,18.2-row*.62, .37,8.5-row*.43,row%2?C.brick:C.slate);
      box(0,4.41+row*.53,4.32-row*.22,16.8-row*.5,.12,.1,C.cream);
    }
    for(let k=0;k<16;k++){
      const a=tau*k/16;
      const base=[8.1*Math.cos(a),7.0,4.0*Math.sin(a)];
      const shoulder=[9.65*Math.cos(a),12.8,4.7*Math.sin(a)];
      const tip=[8.2*Math.cos(a),20.5+.55*Math.cos(a*2),4.0*Math.sin(a)];
      rod(base,shoulder,.23,C.cream);rod(shoulder,tip,.23,C.cream);
      rod([base[0]*.9,7.5,base[2]*.9],tip,.11,k%4?C.cream:C.amber);
      rod([tip[0]*.91,tip[1]-.1,tip[2]*.91],[tip[0]*.91,8.3,tip[2]*.91],.1,C.brass);
    }
    ring(0,9.4,0,9.2,4.45,C.snow,48);
    ring(0,8.8,0,8.4,4.0,C.ice,48);
    box(0,3.2,0,6.8,1.0,3.8,C.ink);
  }else if(i===97){ // Dagadusheth Ganapati Temple: ornate saffron sanctuary beneath its tall golden shikhara.
    footing(16.8,4.7);
    box(0,6.3,-.3,12.8,5.3,6.0,C.rose);
    for(let x=-5.5;x<=5.6;x+=1.38){
      box(x,7.0,2.85,.55,3.3,.18,C.gold);
      for(let y=6.3;y<9.6;y+=.48)box(x,y,2.98,.85,.09,.13,C.brass);
    }
    arcade(0,4.4,3.02,6.8,4.6,5,C.ochre,.32);
    box(0,9.3,-.25,13.8,.68,6.5,C.gold);
    // High ribbed, stepped shikhara with temple amalaka and kalasha.
    for(let level=0;level<8;level++){
      const r=3.4-level*.34,y=10.0+level*1.18;
      cone(0,y+.55,-.35,r,1.18,C.ochre,8);
      cyl(0,y+.08,-.35,r*.94,.15,level%2?C.gold:C.brass,12);
      for(let k=0;k<12;k++){
        const a=tau*k/12,x=r*.8*Math.cos(a),z=-.35+r*.8*Math.sin(a);
        rod([x,y,z],[x*.78,y+1.05,z],.055,C.gold);
      }
    }
    cyl(0,19.85,-.35,.92,.48,C.brass,12);cone(0,20.78,-.35,.72,1.45,C.gold,12);
    ball(0,21.55,-.35,.2,.25,.2,C.coral);
    for(const x of [-5.5,5.5]){
      dome(x,10.6,-.4,1.1,C.green);
      for(let k=0;k<5;k++)box(x,7.4+k*.58,2.92,.9,.12,.12,k%2?C.cream:C.brass);
    }
    // Warm sculpted Ganapati in the sanctum doorway.
    ball(0,6.75,3.28,.77,1.0,.36,C.gold);ball(0,7.62,3.3,.56,.5,.34,C.ochre);
    ball(-.62,7.66,3.3,.3,.42,.26,C.gold);ball(.62,7.66,3.3,.3,.42,.26,C.gold);
    rod([.16,7.5,3.52],[.35,6.85,3.52],.12,C.cream);
  }else if(i===98){ // Huayan Monastery: vast Daxiong Hall and nested hip roofs above temple terraces.
    footing(20.1,4.8);
    for(let k=0;k<5;k++)box(0,4.25+k*.55,3.65-k*.52,19.1-k*.68,.35,1.25,C.limestone);
    chineseHall(0,-.2,16.0,6.2,6.5,6.1,C.red,C.green,9);
    box(0,12.7,-.2,17.4,.36,6.6,C.brass);
    asianRoof(0,13.0,-.2,19.0,7.5,1.95,C.green);
    for(const x of [-8.1,8.1]){
      box(x,8.7,-.1,1.1,4.0,.95,C.ochre);
      for(const y of [7.2,8.6,10.1])frontWindow(x,y,.46,.52,.77,C.cream);
    }
    box(0,6.8,3.18,4.4,5.5,.3,C.dark);
    for(const x of [-1.3,0,1.3])box(x,8.2,3.4,.85,2.6,.24,C.gold);
    box(0,7.7,3.54,.6,2.9,.18,C.cream);
    for(const x of [-5.8,5.8])chineseHall(x,-2.2,4.3,4.1,5.0,3.6,C.brick,C.slate,4);
  }else if(i===99){ // Bursa Ulu Cami: rectangular prayer hall capped by exactly twenty Ottoman domes.
    footing(19.6,5.0);
    box(0,7.1,-.25,17.4,6.2,7.7,C.ivory);
    for(let row=0;row<4;row++)for(let col=0;col<5;col++){
      const x=(col-2)*3.12,z=-2.75+row*1.72;
      const center=row===1&&col===2;
      dome(x,10.38,z,1.48,center?C.ice:C.slate);
      cyl(x,9.95,z,1.46,.18,C.brass,16);
    }
    for(let x=-7.1;x<=7.2;x+=1.78)frontWindow(x,7.25,3.68,.76,1.62,C.ink);
    arcade(0,4.2,3.69,10.3,3.7,7,C.cream,.38);
    for(const x of [-8.8,8.8])minaret(x,-1.4,17.6,1.0,C.cream,C.green);
    // Monumental northern portal, framed in carved pale stone.
    box(0,7.4,4.0,4.0,6.7,.48,C.limestone);
    box(0,7.15,4.27,2.35,5.3,.22,C.ink);
    ball(0,9.62,4.4,1.15,1.1,.22,C.cream);
    for(let k=0;k<3;k++)box(0,4.5+k*.38,4.7,5.4+k*.8,.25,.56,C.limestone);
  }else if(i===100){ // Dufu Pavilion: stacked open timber galleries and paired upturned eaves.
    footing(15.4,4.6);
    for(let k=0;k<4;k++)box(0,4.25+k*.45,0,13.2-k*.7,.34,7.2-k*.35,C.stone);
    const floors=[{y:5.7,w:11.0,h:3.15,d:5.6},{y:9.85,w:9.2,h:3.1,d:4.9},{y:14.0,w:7.2,h:3.0,d:4.2}];
    for(let level=0;level<floors.length;level++){
      const f=floors[level];
      box(0,f.y+f.h/2,-.35,f.w*.78,f.h,f.d*.72,C.red);
      for(let x=-f.w/2;x<=f.w/2+.1;x+=f.w/5){
        cyl(x,f.y+f.h/2,2.15-level*.42,.22,f.h,C.ochre,10);
        cyl(x,f.y+f.h/2,-2.85+level*.38,.22,f.h,C.ochre,10);
      }
      for(let j=0;j<5;j++)frontWindow((j-2)*f.w/5,f.y+f.h*.56,2.38-level*.39,.58,1.0,C.cream);
      asianRoof(0,f.y+f.h,-.35,f.w*1.12,f.d*1.15,1.18,C.green);
      if(level<2){box(0,f.y+f.h+.12,-.35,f.w*1.15,.25,f.d*1.15,C.brass)}
    }
    cone(0,18.1,-.35,.55,1.25,C.gold,8);ball(0,18.78,-.35,.14,.17,.14,C.coral);
    for(const x of [-7,7])box(x,5.5,0,.18,2.3,.18,C.brass);
  }else if(i===101){ // Santo Domingo: modern Romanesque mass, two square towers and an immense rose window.
    footing(19.5,4.9);
    box(0,7.4,-.5,16.8,8.2,8.0,C.limestone);
    // Three broad stepped gables rather than a baroque spire silhouette.
    for(let k=0;k<4;k++)box(0,11.9+k*.82,-.5,16.8-k*2.45,.45,7.7,C.ivory);
    for(const x of [-7.0,7.0]){
      box(x,9.6,-.5,3.0,12.6,4.0,C.ivory);
      for(let k=0;k<4;k++)box(x,14.3+k*.72,-.5,3.15-k*.38,.33,4.1,C.limestone);
      box(x,16.3,1.68,1.45,1.0,.22,C.glass);
      for(const s of sides)box(x+s*.7,18.4,0,.28,.68,.28,C.cream);
      box(x,18.75,-.5,2.25,.34,3.0,C.cream);
      rod([x,18.9,-.5],[x,21.0,-.5],.21,C.limestone);
      for(const s of sides)cone(x+s*.64,19.7,-.5,.46,1.15,C.ivory,4);
    }
    // Huge Art Deco rose window and radial tracery dominate the central entrance.
    ball(0,12.65,3.56,2.55,2.55,.24,C.ink);ball(0,12.65,3.74,2.28,2.28,.17,C.glass);
    ring(0,12.65,3.85,2.43,2.43,C.brass,32);
    for(let k=0;k<16;k++){
      const a=tau*k/16;
      rod([0,12.65,3.86],[2.22*Math.cos(a),12.65+2.22*Math.sin(a),3.86],.065,C.cream);
    }
    for(let j=-2;j<=2;j++){
      box(j*1.72,5.3,3.55,.76,4.8,.24,C.ink);
      ball(j*1.72,7.55,3.72,.38,.42,.2,C.glass);
    }
    arcade(0,3.9,3.72,9.8,4.5,5,C.cream,.36);
  }else if(i===102){ // Hawa Mahal: five stepped honeycomb tiers of latticed jharokha windows.
    footing(20,4.8);
    const floors=[
      {y:4.25,h:2.52,w:19.1,n:15},{y:6.68,h:2.48,w:17.5,n:14},
      {y:9.06,h:2.45,w:15.6,n:13},{y:11.43,h:2.4,w:13.3,n:11},
      {y:13.75,h:2.55,w:10.7,n:9}
    ];
    for(let level=0;level<floors.length;level++){
      const f=floors[level],z=1.1;
      box(0,f.y+f.h/2,z,f.w,f.h,2.0,level%2?C.pink:C.rose);
      box(0,f.y+.12,z+1.03,f.w+.12,.22,.24,C.cream);
      for(let j=0;j<f.n;j++){
        const x=(j-(f.n-1)/2)*(f.w/f.n),ww=Math.min(.78,f.w/f.n*.69),cy=f.y+f.h*.59;
        // Projecting bow windows have dark lattice apertures, pale rims and tiny canopies.
        box(x,cy,z+1.11,ww,1.12,.4,C.ochre);
        box(x,cy,z+1.34,ww*.68,.82,.12,C.ink);
        box(x,cy,z+1.43,ww*.52,.67,.07,level%2?C.blue:C.cream);
        for(let k=-2;k<=2;k++)box(x+k*ww*.105,cy,z+1.49,.045,.68,.05,C.ivory);
        for(let k=-2;k<=2;k++)box(x,cy+k*.13,z+1.49,ww*.55,.045,.05,C.ivory);
        box(x,cy+.68,z+1.17,ww*1.2,.2,.52,C.cream);
        ball(x,cy+1.00,z+1.12,ww*.24,.3,.24,C.ochre);
        for(const s of sides)box(x+s*ww*.56,cy-.12,z+1.2,.08,.95,.17,C.cream);
      }
      for(let x=-f.w/2;x<=f.w/2+.1;x+=f.w/5)box(x,f.y+.22,z+1.06,.15,.35,.18,C.brass);
      box(0,f.y+f.h,z,f.w+.35,.17,2.3,C.cream);
    }
    // Distinct Krishna-crown profile with little chhatris across the skyline.
    for(let x=-4.5;x<=4.51;x+=1.5){
      const top=16.35+1.0*(1-Math.abs(x)/5);
      box(x,top-.45,1.1,.85,1.0,1.0,C.rose);
      dome(x,top+.1,1.1,.51,C.cream);
      cone(x,top+.94,1.1,.37,.68,C.ochre,8);
    }
    for(const x of [-8.8,8.8]){
      box(x,7.2,1.1,1.2,5.8,2.35,C.pink);
      for(let y=5.4;y<10;y+=1.22)frontWindow(x,y,2.31,.48,.68,C.cream);
      dome(x,10.45,1.1,.72,C.cream);
    }
  }

  for(const {geo,lit,items} of batches.values()){
    const material=lit?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:.66,metalness:.08});
    const mesh=new T.InstancedMesh(geo,material,items.length);
    items.forEach(([matrix,color],j)=>{mesh.setMatrixAt(j,matrix);mesh.setColorAt(j,color)});
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    group.add(mesh);
  }
  return group;
}
