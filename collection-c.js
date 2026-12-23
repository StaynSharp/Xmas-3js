// Hand-built architectural studies for the audited catalog. Local units, +Z faces the sleigh.
import * as T from './assets/three.module.js';
export const zh = {
  52:'淄博市体育中心体育场',53:'阿卜杜拉·费萨尔王子体育场',54:'圣乔治堡',55:'豪拉大桥',
  56:'南普陀寺',57:'苏拉特城堡',58:'扬州博物馆',59:'张纯如纪念馆',60:'甲秀楼',61:'仰光大金塔',
  62:'湾区之光摩天轮',63:'塔吉贝格宫',64:'肯雅塔国际会议中心',65:'无锡博物院',66:'西关清真大寺',
  67:'西非国家中央银行大楼',68:'王国中心',69:'华林寺',70:'红山塔',71:'淡水红毛城',72:'圆玄学院',
  73:'马蒂乌尔·拉赫曼板球场',74:'圣三一大教堂',75:'枣庄市博物馆',76:'中山市兴中体育场',77:'汕头海湾大桥'
};
const snow=0xfff5d9,amber=0xffbd52,red=0xef5338,ice=0x9defff,rose=0xff7aab,
  brass=0xd3954b,pearl=0xe3d6ba,clay=0xb74b33,slate=0x273b59,teal=0x367e83,blue=0x28558b;
const sides=[-1,1],pi=Math.PI;
export function build(i){
  if(!Object.hasOwn(zh,i))throw new RangeError('Unknown collection index '+i);
  // Batch by shape and shader. All repeat detail uses per-instance colours.
  const group=new T.Group(),batches=new Map(),pose=new T.Object3D(),up=new T.Vector3(0,1,0);
  const geometries=new Map();
  function put(kind,make,color,x,y,z,w,h,d,angle=0){
    const lit=[snow,amber,red,ice,rose].includes(color),key=kind+lit;
    if(!geometries.has(kind))geometries.set(kind,make());
    if(!batches.has(key))batches.set(key,{lit,geometry:geometries.get(kind),items:[]});
    pose.position.set(x,y,z);pose.scale.set(w,h,d);
    if(typeof angle==='number')pose.rotation.set(0,0,angle);
    else pose.quaternion.setFromUnitVectors(up,angle);
    pose.updateMatrix();
    batches.get(key).items.push([pose.matrix.clone(),new T.Color(color)]);
  }
  const box=(x,y,z,w,h,d,c,a)=>put('box',()=>new T.BoxGeometry(),c,x,y,z,w,h,d,a);
  const ball=(x,y,z,r,h,c)=>put('ball',()=>new T.SphereGeometry(1,16,10),c,x,y,z,r,h,r);
  function drum(x,y,z,r,h,c,top=1,n=20,depth=1){
    put('r'+n+':'+top,()=>new T.CylinderGeometry(top,1,1,n,1,false,pi/n),c,x,y,z,r,h,r*depth);
  }
  function rod(a,b,r,c){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a)),len=v.length();if(!len)return;
    put('rod',()=>new T.CylinderGeometry(1,1,1,6),c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,v.normalize());
  }
  function facade(x,y,z,w,h,c,cols,rows){
    box(x,y+h/2,z-1.6,w,h,3.2,c);
    for(let k=0;k<cols;k++)for(let j=0;j<rows;j++){
      const dx=x+w*((k+.5)/cols-.5),dy=y+h*(j+.5)/rows;
      box(dx,dy,z+.02,w/cols*.56,h/rows*.63,.09,slate);
      box(dx,dy,z+.09,w/cols*.37,h/rows*.5,.08,(k*7+j)%5?amber:blue);
    }
    box(x,y+h,z-1.5,w+.4,.19,3.6,snow);
  }
  function arch(x,y,z,r,c){
    for(let k=0;k<10;k++){
      const point=a=>[x+r*Math.cos(a),y+r*Math.sin(a),z];
      rod(point(k*pi/10),point((k+1)*pi/10),.115,c);
    }
  }
  function roof(x,y,z,w,h,c){
    for(const s of sides){
      rod([x,y+h,z],[x+s*w*.39,y,z],.35,c);
      rod([x+s*w*.39,y,z],[x+s*w*.5,y+.52,z],.32,c);
      rod([x,y+h+.33,z],[x+s*w*.39,y+.3,z],.061,snow);
      rod([x+s*w*.39,y+.3,z],[x+s*w*.5,y+.84,z],.061,snow);
      ball(x+s*w*.39,y-.52,z,.24,.35,red);
    }
    box(x,y-.05,z-.5,w*.8,.35,1,brass);
  }
  function pavilion(x,y,z,w,layers,step,c){
    for(let k=0;k<layers;k++){
      const width=w*(1-.45*k/layers),b=y+k*step;
      facade(x,b,z,width*.64,step*.74,clay,5,1);
      roof(x,b+.77*step,z+.3,width,step*.44,c);
    }
    drum(x,y+layers*step+.99,z,.2,1.6,amber,0);
  }
  function cross(x,y,z){box(x,y,z,.17,1.5,.18,snow);box(x,y+.24,z,.93,.17,.18,snow)}
  function pole(x,y,z){drum(x,y,z,.07,5.8,pearl);box(x,y+2.2,z,1.6,.87,.25,snow)}
  // Elliptic shells with stadium-specific arch, portico, pavilions or tensile canopy.
  // Zibo arch reference https://fao.zibo.gov.cn/attach/0/yjzb04.pdf
  if([52,53,73,76].includes(i)){
    const crest=i===52?red:i===53?0x62cd95:i===73?teal:ice;
    drum(0,7,0,7.65,8,slate,1.13,40,.4);
    const edge=a=>[10*Math.sin(a),12+Math.cos(a*2)*(i===76?2:.65)+(i===53?.48*Math.abs(Math.sin(a*14)):0),4*Math.cos(a)];
    for(let j=0;j<44;j++){
      const a=pi*j/22,P=edge(a),Q=edge(a+pi/22);
      rod([P[0]*.9,4,P[2]*.9],P,.18,j%2?pearl:crest);
      if(i!==73||Math.abs(P[0])>5){
        rod(P,Q,.39,pearl);rod([P[0],P[1]+.36,P[2]],[Q[0],Q[1]+.36,Q[2]],.09,snow);
        rod(P,[P[0]*.6,P[1]+.5,P[2]*.6],.14,ice);
      }
      rod([P[0],9,P[2]],[Q[0],9,Q[2]],.1,amber);
      rod([P[0]*.92,5.5,P[2]*.92],[Q[0]*.92,5.5,Q[2]*.92],.09,ice);
      rod([P[0]*.9,5,P[2]*.9],[Q[0]*.965,9,Q[2]*.965],.065,pearl);
    }
    if(i===52){
      const rib=t=>[10*Math.cos(t),10+9*Math.sin(t),-1];
      for(let j=0;j<28;j++){const p=rib(j*pi/28);rod(p,rib((j+1)*pi/28),.235,red);if(p[1]>13)rod(p,[p[0],12,1],.047,pearl)}
    }else if(i===53){
      for(const x of [-8,-4,0,4,8]){rod([x,11,-2],[x*.87,18.25,-2],.1,snow);rod([x*.87,18.25,-2],[x+1.4,12,2],.06,ice)}
    }else{
      for(const x of [-9,-5,5,9])pole(x,16,-1);
      if(i===73){facade(0,7,4,7,7,pearl,6,3);box(0,14.4,2,8,.55,5,teal);
        for(const y of [8.6,10.6,12.6]){
          box(0,y,5.4,7.8,.36,1.9,snow);
          box(0,y+.48,6.3,7.4,.48,.16,teal);
        }}
      else for(const x of [-6,6])arch(x,12,1,3.65,ice);
    }
  }else if(i===55||i===77){
    const truss=i===55;
    box(0,1,1,22,4.5,1.3,blue);
    for(let j=0;j<48;j++)box(9*Math.sin(j*4.11),3-(j%9)*.31,1.75,.25+Math.abs(Math.sin(j)),.065,.05,j%4?ice:amber);
    box(0,9,0,20.3,.64,2,slate);box(0,9.3,1,20.3,.12,.14,amber);
    for(const s of sides){
      const px=s*5.7;
      box(px,4,0,1.3,10,2.2,pearl);
      if(truss){
        const top=x=>[x*s,12.3+6.1*(1-Math.abs(x-5.7)/5.7),.3];
        for(let j=0;j<14;j++){
          const a=j*.78,b=a+.78;
          rod(top(a),top(b),.17,snow);
          rod(top(j%2?a:b),[s*(j%2?b:a),9,.3],.125,pearl);
          rod(top(a),[s*a,9,.3],.052,ice);
        }
      }else{
        for(const x of [px-.53,px+.53])box(x,13.6,0,.39,12,1.2,pearl);
        for(const y of [12,15.5,19.1])box(px,y,0,1.34,.36,1.2,amber);
        const cable=x=>[x*s,x<=5.7?11+8.4*(x/5.7)**2:19.4-1.7*(x-5.7),.7];
        for(let j=0;j<23;j++){const x=j*.475;rod(cable(x),cable(x+.475),.108,ice);rod(cable(x),[x*s,9,.7],.042,pearl)}
      }
    }
  }else if(i===62){
    // Bay Glory has an open, hubless ring.
    for(const s of sides)rod([s*5,2.5,0],[s*2,8,0],.56,pearl);
    for(let k=0;k<5;k++)box(0,1.1+k*.56,0,13-k*1.35,.6,2.5,k===4?ice:slate);
    for(let k=0;k<56;k++){
      const pt=(j,r)=>[Math.sin(j*pi/28)*r,13+Math.cos(j*pi/28)*r,0],p=pt(k,8);
      rod(p,pt(k+1,8),.18,k%4?ice:snow);rod(pt(k,7.25),pt(k+1,7.25),.103,rose);
      rod(p,pt(k+1,7.25),.08,pearl);if(!(k%2))ball(p[0],p[1],.4,.32,.42,amber);
    }
  }else if(i===68){
    // Twin rising shoulders leave Kingdom Centre's inverted arch completely open.
    for(const s of sides){
      for(let j=0;j<32;j++){
        const t=j/31,x=3.65*Math.sqrt(t),w=4.22-x;
        box(s*(x+w/2),14.2+t*6,0,w,.24,2.8,blue);
        box(s*x,14.2+t*6,1.44,.18,.25,.15,ice);
      }
      box(s*4.2,11.5,1.46,.13,16.8,.1,ice);
    }
    box(0,8.6,0,8.4,11.3,2.8,blue);
    for(let j=0;j<34;j++)box(0,3.1+j*.326,1.42,8.28,.075,.06,j%6===0?ice:teal);
    for(let j=0;j<7;j++)box(j-3,8.6,1.45,.07,11.2,.05,slate);box(0,20.3,0,8.5,.55,3,ice);
  }else if(i===64){
    drum(0,10,0,2.7,14,clay,1,30);
    for(let j=0;j<25;j++)drum(0,4+j*.53,0,2.75,.105,j%4?slate:amber,1,30);
    drum(0,17.8,0,2.9,1.35,brass,1.46,32);
    drum(0,18.67,0,4.28,.55,amber,1,32);
    drum(0,19.3,0,4.34,.75,pearl,.76,32);
    drum(5.6,6,0,3.2,6,clay,.18,16);
    drum(-3,11,-.7,.72,16,brass);
  }else if(i===67){
    facade(0,3,1.7,7.5,15.3,clay,8,13);
    for(let j=-3;j<=3;j++){
      const h=Math.abs(j)===3?17:15.7;
      box(j*1.22,3+h/2,1.9,.32,h,.62,brass);
      drum(j*1.22,3.65+h,1.9,.44,1.32,clay,.15,4);
      for(let k=0;k<6;k++)box(j*1.22,7+2*k,2.28,.44,.11,.4,amber);
    }
  }else if(i===61){
    function stupa(x,y,r,u){
      for(let j=0;j<5;j++)drum(x,y+u*(j+.5),0,r*(1-j*.1),u,j%2?amber:brass,.9,12);
      ball(x,y+u*5,0,r*.51,u*2.6,brass);
      for(let j=0;j<8;j++)drum(x,y+u*(4+j*.51),0,r*(.54-.008*j*j*.42),.10,amber,1,20);
      drum(x,y+u*9,0,r*.43,u*5.75,brass,.04,16);
      for(let j=0;j<9;j++)drum(x,y+u*(8+j*.43),0,r*(.344-.036*j),.09,amber,1,16);
      drum(x,y+11.6*u,0,.42,.39,amber,.45,10);
      for(let j=0;j<6;j++)drum(x,y+u*(6+j*.72),0,r*(.49-.069*j),.15,brass);
      ball(x,y+12*u,0,.16,.27,snow);
    }
    stupa(0,3,5.8,1.48);for(const x of [-8,-5.5,5.5,8])stupa(x,3,2,Math.abs(x)===8?.64:.84);
  }else if(i===70){
    for(let j=0;j<9;j++){
      const r=3.2-j*.235,y=3+j*1.89;
      drum(0,y+.84,0,r,1.68,clay,.9,8);drum(0,y+1.75,0,r+.49,.36,brass,.74,8);
      drum(0,y+1.57,0,r+.48,.09,amber,1,8);box(0,y+.85,r*.91,.4,.68,.13,slate);
    }
    drum(0,20.8,0,.17,1.4,amber,.1);
  }else if([56,60,69,72].includes(i)){
    if(i===60){
      for(const x of [-6,0,6])arch(x,4,1,2.96,pearl);
      box(0,7,0,19,.64,3,pearl);
      for(const x of [-9,-3,3,9])box(x,2.45,0,.66,5.8,2,pearl);
      for(let k=0;k<24;k++)box(-8.85+k*.77,7.67,1.52,.14,.85,.14,clay);
      box(0,8.05,1.52,18,.14,.14,amber);pavilion(0,7.3,1,10,3,3.75,teal);
    }else if(i===72){
      for(let j=0;j<3;j++)drum(0,4+j*.87,0,8-j,.91,pearl,.94,24);
      for(let j=0;j<3;j++){
        const y=6.5+j*4,r=6-j*1.25;
        drum(0,y+1,0,r*.76,2.6,clay,1,16);
        drum(0,y+3,0,r,1.9,blue,.43,24);drum(0,y+2.03,0,r,.2,amber,1,24);
      }
      ball(0,19,0,.35,.6,amber);
    }else{
      const low=i===69;
      facade(0,3,1,17,6,pearl,11,2);
      pavilion(0,9,1.5,19,low?1:2,low?7.4:4.15,low?slate:brass);
      for(const x of [-7,-4,4,7])drum(x,10.7,1.89,.28,5.6,clay);
    }
  }else if([54,57,71].includes(i)){
    const dutch=i===71,india=i===57;
    facade(0,3,2,16,10,dutch?clay:india?brass:pearl,6,2);
    for(let j=-5;j<=5;j++)box(j*1.52,13.5,1.9,1,1,.64,dutch?clay:pearl);
    if(india){
      for(const x of [-7,7]){
        drum(x,9,1,2.4,12,brass,1,18);drum(x,15,1,2.63,.54,pearl);
        for(let j=0;j<12;j++)box(x+2.27*Math.cos(j*pi/6),15.65,1+2.27*Math.sin(j*pi/6),.64,.92,.68,brass);
        drum(x,16.8,1,1.4,2.45,brass,0,8);
      }
      arch(0,8,2.3,2.2,pearl);
    }else{
      const x=dutch?-5:0;
      if(dutch){
        for(let j=0;j<6;j++){
          const dx=(j-2.5)*16/6;
          arch(dx,11.3,2.24,.77,pearl);
          for(const s of sides)box(dx+s*.77,10.54,2.24,.16,1.54,.13,pearl);
        }
        box(x,14,0,4,5,4,clay);box(x,16.48,0,4.3,.35,4.3,pearl)}
      else{for(let k=-3;k<=3;k++)drum(k*1.5,10.25,2.6,.18,5.35,pearl);for(const s of sides)rod([0,15.7,2.6],[s*5.2,13,2.6],.28,snow)}
      drum(x,16.7,0,.066,6.2,snow);
      box(x+1,19,0,2,1.15,.11,dutch?red:brass);
    }
  }else if(i===74||i===63||i===66){
    const church=i===74,palace=i===63;
    facade(0,3,1.4,17,8.4,palace?pearl:brass,11,3);
    for(const x of [-6,6]){
      facade(x,6,2,3.5,7.8,pearl,3,2);
      if(palace)drum(x,14.9,0,2.45,2.3,slate,.4,4);
      else if(church){ball(x,14,0,1.65,1.4,teal);cross(x,16,0)}
      else roof(x,14,2.3,4.7,1.5,teal);
    }
    facade(0,5,2.8,6.2,8.3,pearl,4,2);
    if(church){
      drum(0,14,0,3.36,2.5,brass);ball(0,15,0,3.6,3.8,teal);
      drum(0,15.1,0,3.73,.27,amber);
      for(let j=0;j<7;j++){
        const q=j*pi/6,pt=a=>[3.64*Math.cos(q)*Math.sin(a),15+3.85*Math.cos(a),3.64*Math.sin(q)*Math.sin(a)];
        for(let m=0;m<9;m++)rod(pt(m*pi/18),pt((m+1)*pi/18),.049,pearl);
      }cross(0,19.5,0);
      arch(0,10,3.7,2.75,snow);
    }else if(palace){
      drum(0,15,0,3.8,3.7,slate,.68,4);box(0,17,0,3.5,.4,3.5,amber);drum(0,18,0,.07,2.6,snow);
    }else{
      // Present-day Xiguan roofline, following the 2023 remodelling.
      roof(0,13.6,3,9,2.2,teal);roof(0,15.7,2,6,1.9,teal);drum(0,18.3,2,.12,1.8,amber);
    }
  }else{
    // Low civic facades on raised podiums so their roof profiles clear the houses.
    const c=i===59?slate:i===75?brass:pearl;
    facade(0,3,2.55,18,6,slate,15,2);
    for(const side of sides)for(let j=0;j<5;j++)
      box(side*(3.15+1.24*j),6,2.8,.18,5.95,.32,brass);
    for(let j=0;j<5;j++)box(0,4.15-.26*j,3.2+.4*j,5.8+.3*j,.32,.53,pearl);
    facade(0,9,1.2,17,5.6,blue,13,2);
    for(const s of sides){
      if(i===65){
        box(s*6,13,1.5,7.9,7,4.6,c,s*.21);
        for(let j=0;j<8;j++)box(s*(3+j*.72),13,3.92,.14,5.4,1,ice,s*.21);
      }else if(i===59){
        box(s*5,14,.5,9.7,4.9,5,c,s*.3);
        for(let j=0;j<4;j++)box(s*5,14+j*.36,3.1,9.7,.13,.2,pearl,s*.3);
      }else if(i===58){
        box(s*6,12,1,6.8,7,4,c);box(s*6,16,1,7.7,1.24,4.2,slate);
        for(let k=0;k<6;k++)box(s*(3.9+k*.8),12,3.2,.16,6.8,.5,brass);
      }else{
        box(s*6,12.7,2,6,6,4,c);
        for(let j=0;j<7;j++)box(s*(3.65+j*.8),13,4.1,.33,5.3,.48,slate);
      }
    }
    if(i===75){box(0,16.8,1,19.2,2.3,5,brass);box(0,18,1,19.6,.24,5,amber)}
    if(i===58)roof(0,15,2,9,2.87,slate);
    if(i===59||i===65)box(0,16.15,0,4,4.45,1,blue);
  }
  // Carry each elevated facade down into the village, behind the foreground roofline.
  if(![55,60,77].includes(i)){
    const span=({61:19,62:14,64:15,67:8,68:8.6,70:7,72:16})[i]||18.6;
    box(0,1.2,0,span,4.55,4.8,slate);
    box(0,3.15,2.52,span,.15,.24,brass);
    for(let j=-7;j<=7;j++)box(j*span/16,2.2,2.47,.36,.8,.14,j%3?amber:ice);
  }
  for(const {geometry,lit,items} of batches.values()){
    const material=lit?new T.MeshBasicMaterial():new T.MeshStandardMaterial({emissive:0x231a23,roughness:.57});
    const batch=new T.InstancedMesh(geometry,material,items.length);
    items.forEach(([matrix,color],j)=>{batch.setMatrixAt(j,matrix);batch.setColorAt(j,color)});
    group.add(batch);
  }
  return group;
}
