// Analytic miniatures. Coordinates are relative to the snow village, not survey measurements.
// The catalogue stores city IDs and the source URL for each model.
import * as T from './assets/three.module.js';

export const zh={
  0:'洪崖洞',1:'武侯祠',2:'金沙萨烈士体育场',3:'尼日利亚国家剧院',4:'统一宫',
  5:'巴德夏希清真寺',6:'印度门',7:'圣保罗主教座堂',8:'墨西哥城主教座堂',9:'莫哈塔宫',
  10:'德里红堡',11:'拉尔巴格堡',12:'圣索菲亚教堂',13:'东莞篮球中心',14:'埃及博物馆',
  15:'安徽老明光体育场',16:'希尔布罗塔',17:'潍坊世界风筝博物馆',18:'中山陵',19:'沈阳故宫',
  20:'佛山祖庙',21:'奇纳斯瓦米体育场',22:'山东博物馆',23:'河内文庙',24:'秘鲁政府宫',25:'埃尔坎平体育场'
};

const gold=0xffcc71, amber=0xff9236, ice=0x97ebff, ivory=0xffe6b2, red=0xe44427,
 dark=0x192139, teal=0x267172, ochre=0xc26a40, brick=0xb44229, cream=0xf1cc90, grey=0x828da2;
const tau=Math.PI*2, {cos,sin}=Math;
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,8);

// Bake colours and transforms into two draw calls, regardless of the number of windows.
export function build(i){
 const group=new T.Group(),batches=[[],[]],tints=[[],[]];
 const axis=new T.Vector3(0,1,0),scratch=new T.Vector3(),pose=new T.Object3D();
 function add(geo,x,y,z,w,h,d,c,rotation=0){
   const b=[gold,amber,ice,ivory,red].includes(c)?1:0, rgb=new T.Color(c);
   pose.position.set(x,y,z);pose.scale.set(w,h,d);
   if(typeof rotation==='number')pose.rotation.set(0,0,rotation);
   else pose.quaternion.setFromUnitVectors(axis,rotation);
   pose.updateMatrix();
   const p=geo.attributes.position;
   for(let n=0;n<(geo.index?.count??p.count);n++){
     scratch.fromBufferAttribute(p,geo.index?geo.index.getX(n):n).applyMatrix4(pose.matrix);
     batches[b].push(scratch.x,scratch.y,scratch.z);tints[b].push(rgb.r,rgb.g,rgb.b);
   }
 }
 const box=(x,y,z,w,h,d,c,rz)=>add(cube,x,y+h/2,z,w,h,d,c,rz);
 const orb=(x,y,z,r,h,c)=>add(ball,x,y,z,r,h,r,c);
 function round(x,y,z,r,rt,h,c,n=16,depth=1){
   add(new T.CylinderGeometry(rt,r,1,n),x,y+h/2,z,1,h,depth,c);
 }
 function line(a,b,w,c){
   const v=new T.Vector3(...b).sub(new T.Vector3(...a));
   add(cube,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,v.length(),w,c,v.normalize());
 }
 function arch(x,y,z,w,h,c=dark){
   const r=w/2;
   box(x,y,z,w,h-r,.15,c);
   add(ball,x,y+h-r,z,r,r,.09,c);
 }
 function panel(x,y,z,w,h,n,r,lit=gold){
   for(let j=0;j<n;j++)for(let k=0;k<r;k++){
     const xx=x+w*((j+.5)/n-.5),yy=y+(k+.2)*h/r;
     box(xx,yy,z,w/n*.52,h/r*.61,.1,(j+3*k)%7===2?dark:lit);
   }
 }
 function dome(x,y,z,r,c){
   round(x,y,z,r*.74,r*.74,.45*r,cream);
   round(x,y+.35*r,z,r*.83,r*.86,.13*r,gold);
   orb(x,y+.95*r,z,r,.8*r,c);
   round(x,y+1.35*r,z,r*.88,.045*r,.74*r,c);
   round(x,y+2*r,z,.075*r,.02,.49*r,gold);
   orb(x,y+2.29*r,z,.13*r,.13*r,gold);
 }
 function tower(x,y,z,r,h,c,cap){
   round(x,y,z,r,.76*r,h,c,8);
   for(const t of [.18,.55,.92])round(x,y+h*t,z,1.05*r,1.05*r,.15,gold,8);
   round(x,y+h,z,.94*r,.94*r,.66*r,cream,8);
   dome(x,y+h+.66*r,z,.85*r,cap);
 }
 function eaves(x,y,z,w,h,c,depth=4){
   // Swept ridgeline and rising corners; front and back slopes meet at a narrow ridge.
   const pos=[];
   for(const side of [-1,1])for(let k=0;k<16;k++){
     const pt=(a,f)=>[x+a*w*(1-.36*f)/2,y+h*(.27*f+.73*f*f+.32*a**6),z+side*depth/2*(1-f)];
     const a=k/8-1,b=a+.125;
     for(let row=0;row<4;row++){
       const t=row/4,u=t+.25;
       pos.push(...pt(a,t),...pt(b,t),...pt(a,u),...pt(b,t),...pt(b,u),...pt(a,u));
     }
     line(pt(a,0),pt(b,0),.1,gold);line(pt(a,1),pt(b,1),.12,amber);
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   add(geo,0,0,0,1,1,1,c);
 }
 function pavilion(x,y,z,w,h,c=teal){
   box(x,y,z,w*.79,h,3,brick);
   panel(x,y,z+1.53,w*.76,h,Math.ceil(w/.95),1);
   for(const s of [-1,1])box(x+s*w*.38,y,z+1.66,.18,h,.2,red);
   eaves(x,y+h,z,w,w*.165,c);
 }
 function flag(x,y,z,c){
   box(x,y,z,.06,2.45,.06,ivory);
   box(x+.8,y+1.5,z,1.6,.88,.08,c);
 }
 function stadium(){
   const config={
     2:[0x506584,ice,4,.13],13:[0x90502d,amber,0,.98],15:[0x717a98,ivory,2,.43],
     21:[0xb34236,red,4,.76],25:[0x4f688d,ice,4,.55]
   };
   const [wall,edge,masts,coverage]=config[i];
   const h=i===13?9:6;
   round(0,0,0,8,10,h,wall,48,.52);
   for(const y of [1.2,3,h])round(0,y,0,8.18+2*y/h,8.18+2*y/h,.18,edge,48,.52);
   for(let j=0;j<48;j++){
     function rim(k){
       const a=k*tau/48;
       const wave=i===13?2.25*cos(2*a):i===25?1.4*sin(a):.92*cos(2*a);
       return [10.65*cos(a),h+2+wave,5.45*sin(a)];
     }
     const a=j*tau/48,low=[8.2*cos(a),0,4.38*sin(a)];
     line(low,rim(j),.17,i===13?cream:grey);
     if(i===13)line(low,rim(j+3),.13,gold);
     line(rim(j),rim(j+1),.16,edge);
     const covered=i===2?Math.abs(sin(a))>.58:i!==15&&(Math.abs(sin(a))<coverage||i===13);
     if(covered){
       const top=rim(j),end=rim(j+1);
       const inner=([x,y,z])=>[x*.64,y+.75,z*.64];
       line(top,inner(top),1.08,i===21?cream:grey);
       line(inner(top),inner(end),.16,ivory);
     }
   }
   for(let j=0;j<masts;j++){
     const x=(j%2?1:-1)*(j<2?8.3:4.1),y=(i===15?12:14)+(j<2?0:1.2);
     line([x,1,-2],[x,y,-2],.19,grey);
     box(x,y,-2,2.5,1.3,.33,dark);panel(x,y,-1.8,2.4,1.28,6,3,ivory);
   }
   if(i===13)box(0,3,4.95,3.3,2.6,.45,dark);
   if(i===25){
     // El Campín's external stair towers and covered western stand.
     for(const x of [-6.7,6.7]){
       box(x,0,3.8,2.2,7,2.1,cream);
       for(let j=0;j<4;j++)box(x,1.3+j*1.44,4.91,1.6,.68,.12,dark);
     }
     for(let j=-7;j<=7;j++)box(j,8.2-.028*j*j,4,.99,.34,2.2,ivory);
     // The renovated main stand reads as one broad roof above the colored bowl.
     for(let j=-6;j<=6;j++){
       const x=j*1.08,y=9.35-.018*x*x;
       box(x,y,4.6,1.12,.42,3.1,ivory);
       if(j%2===0)line([x,7.1,5.3],[x,y,5.3],.16,grey);
     }
     const seats=[0xffcc71,0xe44427,0x305d92];
     for(let row=0;row<3;row++)for(let j=-10;j<=10;j++)
       box(j*.62,5.35+row*.73,4.56,.48,.39,.18,seats[(j+row+30)%seats.length]);
   }
   if(i===2){
     // Martyrs Stadium's exterior concrete colonnade and partial side roofs.
     const supports=[];
     for(let j=0;j<32;j++){
       const a=j*tau/32,x=11.05*cos(a),z=5.95*sin(a);
       supports.push([x,z]);
       line([x,2.2,z],[x,9.7,z],.27,grey);
     }
     for(let j=0;j<supports.length;j++){
       const a=supports[j],b=supports[(j+1)%supports.length];
       line([a[0],9.7,a[1]],[b[0],9.7,b[1]],.2,grey);
     }
     for(const side of [-1,1])for(let j=-5;j<5;j++){
       const x=j*1.88,y=11.15+(j%2===0?.28:0),z=side*6.15;
       line([x,y,z],[x+1.88,y+(j%2===0?-.28:.28),z],.34,ivory);
       line([x,9.45,side*5.2],[x,y,z],.21,grey);
     }
   }
   if(i===15){
     // The older provincial ground keeps an open single-tier bowl; its offset
     // northeast entrance tower is the strongest exterior landmark.
     const x=5.75,z=5.2;
     box(x,6.05,z,3.25,5.5,1.55,cream);
     box(x,11.55,z,3.72,.42,1.82,ivory);
     for(let k=0;k<3;k++){
       const y=6.8+k*1.25;
       box(x,y,z+.81,2.5,.14,.16,grey);
       for(let j=-2;j<=2;j++)box(x+j*.44,y+.22,z+.88,.25,.55,.12,j%2?dark:ice);
     }
     box(x,10.6,z+.92,2.58,.9,.16,dark);
     for(const s of [-1,1]){
       box(x+s*2.35,5.1,z-.5,2.25,1.6,2.2,grey);
       line([x+s*2.7,4.9,z+.65],[x+s*1.55,6.1,z+.65],.22,cream);
     }
   }
 }
 if([2,13,15,21,25].includes(i)) stadium();
 else if(i===0){
   // Hongyadong rises in staggered terraces rather than a stack of identical floors.
   box(0,0,-2,19,8,6,0x513328);
   for(const [x,y,z,w,n] of [[-5,5,-2,8,4],[2,7,-1,7,5],[7,5,0,5,3],[-6,1,2,7,4],[0,0,3,6,4],[6,0,3,6,3]]){
     for(let k=0;k<n;k++){
       const f=y+1.92*k;
       box(x,f,z,w-.45,1.9,2,0x6e3020);
       panel(x,f,z+1.1,w-.64,1.9,Math.floor(w*1.5),1,k%3?gold:amber);
       box(x,f,z+1.25,w,.14,.6,gold);
       if(k%2===0)for(const s of [-1,1])orb(x+s*(w*.5-.33),f+1.2,z+1.48,.18,.27,red);
     }
     eaves(x,y+n*1.92,z,w+.6,1.22,dark,3.6);
   }
 }else if([1,17,18,19,20,23].includes(i)){
   if(i===18){
     for(let j=0;j<15;j++)box(0,j*.52,5-j*.42,13-j*.34,.55,1.35,j%3?grey:cream);
     box(0,7.55,-2,10,4.8,4,cream);
     for(const x of [-3,0,3])arch(x,7.6,.04,1.55,3.8);
     eaves(0,12.3,-2,13,3.3,0x16488e,6);
     for(const x of [-7,7])for(let k=0;k<4;k++)round(x,1+k*2,4-k*2,1.34,0,5.1,teal,8);
   }else if(i===23){
     // Khuê Văn Các, circular sun opening and four exposed masonry piers.
     for(const x of [-3,3])for(const z of [-2,2])box(x,0,z,1,7,1,cream);
     box(0,6,0,8,1,6,cream);box(0,7,0,7,5.7,5,brick);
     for(const [r,c,z] of [[2,gold,2.54],[1.71,dark,2.68]])add(ball,0,9.95,z,r,r,.12,c);
     for(let k=0;k<16;k++)line([1.98*cos(k*tau/16),9.95+1.98*sin(k*tau/16),2.76],[2.77*cos(k*tau/16),9.95+2.77*sin(k*tau/16),2.76],.1,amber);
     eaves(0,12.7,0,10,1.7,brick,7);eaves(0,14,0,8,1.75,brick,5);
   }else{
     const roof=i===19?ochre:i===17?0x128c99:i===1?0x374053:teal;
     if(i===19){
       round(0,0,0,8,7,3.3,cream,8);
       round(0,3.3,0,5,5,5.7,brick,8);
       for(let j=0;j<8;j++)round(5*cos(tau*j/8),3.3,5*sin(tau*j/8),.26,.26,5.7,gold);
       for(const [y,r] of [[9,7.1],[11.8,5.9]]){
         round(0,y,0,r,r*.45,2.9,roof,8);round(0,y,0,r,r,.16,gold,8);
       }
       orb(0,15,0,.35,.64,gold);
       for(const side of [-1,1]){
         pavilion(side*8.7,0,-2,5.4,3.6,roof);
         for(let j=0;j<5;j++)line([side*1.9,3.3+j,4.85],[side*2.3,4+j,4.85],.17,gold);
       }
       for(let j=0;j<6;j++)box(0,3-j*.46,6.4+j*.42,5+j*.26,.46,1,cream);
       panel(0,4,4.92,3.5,4.15,5,2,amber);
     }else{
       for(const s of [-1,1])pavilion(s*7,1,0,7,i===17?5:4,roof);
       pavilion(0,0,1,12,7,roof);pavilion(0,8,0,9,3,roof);
       if(i===17){
         for(let k=0;k<7;k++)eaves((k-3)*2.98,7-Math.abs(k-3)*.44,-1,3.5,2,roof);
         for(let k=0;k<9;k++)orb(4+sin(k*.52)*2,10+k*.62,1,.4,.33,k%2?red:gold);
       }else if(i===20){
         for(let k=-5;k<=5;k++)orb(k,12.9+Math.abs(k)*.28,1,.32,.68,[red,teal,gold][(k+6)%3]);
         for(const s of [-1,1])line([s*4,12.7,0],[s*5,15.2,0],.22,gold);
       }else{
         box(0,6,2.7,4.8,1.4,.25,dark);panel(0,6.22,2.87,4,1,3,1);
         for(const x of [-7.3,7.3])for(let j=0;j<5;j++)round(x,3+j*1.65,-1,2.7-j*.23,0,5.4,0x11423f,9);
       }
     }
   }
 }else if(i===16){
   round(0,0,0,1.06,.74,15,grey,24);
   for(let j=0;j<6;j++){
     round(0,12+j*.58,0,2.25,2.25,.56,j%2?dark:grey,24);
     round(0,12+j*.58,0,2.32,2.32,.11,j===4?ice:gold,24);
   }
   round(0,15.5,0,1,.36,2.1,grey);
   for(let j=0;j<7;j++)round(0,17.6+j*.53,0,.24-j*.027,.22-j*.027,.53,j%2?red:ivory);
 }else if(i===3){
   // Lagos: broad, cantilevered peaked cap and a recessed glass drum.
   round(0,0,0,9,9,2,cream,36,.76);round(0,2,0,7,8,6,dark,36,.76);
   for(let j=0;j<36;j++){
     const a=j*tau/36;
     line([7*cos(a),2,5.42*sin(a)],[8*cos(a),8,6.18*sin(a)],.22,gold);
   }
   const fascia=[];
   for(let j=0;j<48;j++){
     const a=j*tau/48,b=(j+1)*tau/48;
     const top=t=>[10*cos(t),11+3.2*cos(t),6*sin(t)];
     line(top(a),top(b),.3,ivory);
     const left=[8*cos(a),7,4.55*sin(a)],right=[8*cos(b),7,4.55*sin(b)];
     fascia.push(...left,...right,...top(a),...right,...top(b),...top(a));
     if(j%2===0)line(left,top(a),.078,gold);
   }
   const skin=new T.BufferGeometry();
   skin.setAttribute('position',new T.Float32BufferAttribute(fascia,3));
   add(skin,0,0,0,1,1,1,cream);
   add(ball,0,10.95,0,10.47,1.23,6,cream,.31);
   add(ball,0,7.3,4,9,.48,5.4,amber,.08);
 }else if([4,14,22,24].includes(i)){
   const c=i===14?0xd8886d:i===24?0xc19e7c:cream;
   box(0,0,0,20,9,6,c);panel(0,1,3.05,19,7,i===4?28:15,i===4?3:2,i===4?dark:gold);
   for(const y of [1,4.6,8.45])box(0,y,0,20.5,.28,6.7,ivory);
   if(i===4){
     for(let j=-21;j<=21;j++)box(j*.45,1,3.46,.095,7.4,.23,cream);
     box(0,9,-.9,10,2.5,4.4,c);panel(0,9,1.35,9,2,12,1,dark);
     box(0,11.4,-.9,11,.22,5,ivory);flag(0,11.6,0,red);
   }else if(i===22){
     box(0,0,2,11,11,5,0x926d46);box(0,2,4.6,9,8,.25,teal);
     for(let j=-4;j<=4;j++)box(j,2,4.9,.14,8,.24,gold);
     add(ball,0,11,1,5.4,2.2,3.85,0x538889);
     for(let j=-4;j<=4;j++)box(j,11,2,.09,1.9-j*j*.07,.22,ice);
   }else{
     box(0,0,1,7.4,11,6.5,c);
     arch(0,.5,4.32,4.4,9.7);arch(0,.5,4.43,3.8,9,amber);
     for(const x of [-3,3])round(x,1,4.4,.42,.38,9.2,cream);
     if(i===14){
       for(const x of [-7,7])for(let j=-1;j<=1;j++)arch(x+j*1.42,5,3.14,1,3);
       arch(0,.5,4.56,3.36,8.64,teal);
       for(let j=-3;j<=3;j++)box(.42*j,1.2,4.69,.055,6.7-.09*j*j,.1,cream);
       for(const y of [3,5.3,7.5])box(0,y,4.71,3.2,.11,.1,cream);
       for(const x of [-6.8,6.8])for(let j=-2;j<=2;j++)box(x+j*1.28,.7,3.27,.18,7.6,.28,cream);
       add(ball,0,11,1,4,1.63,3.5,c);
       box(0,10,1,8,.3,7.6,ivory);
     }else{
       for(const x of [-8,8]){
         box(x,0,1,4,10,5,c);panel(x,2,3.55,3.7,7,3,2);
         round(x,10,1,2.85,1.8,2.05,dark,4);
       }
       for(let j=-2;j<=2;j++)box(j,11,3,.4,2.15-Math.abs(j)*.6,.4,cream);
       flag(0,13,2,red);
     }
   }
 }else if(i===5){
   // Badshahi Mosque: triple white domes, red sandstone iwan, very slim corner minarets.
   box(0,0,0,16,7,4,brick);
   for(const side of [-1,1]){
     tower(side*8.75,0,0,.86,15.8,brick,ivory);
     dome(side*5.25,7,0,2.15,ivory);
     for(let j=0;j<3;j++)arch(side*(3.5+j*1.67),1,2.12,1.22,4.9,j===1?gold:dark);
     box(side*3,0,2.53,.23,10.7,.22,cream);
   }
   dome(0,9,-1,3.16,ivory);
   box(0,0,1.33,6,10.8,2.25,brick);
   for(const y of [9.9,10.7])box(0,y,1.36,6.55,.13,2.62,ivory);
   arch(0,0,2.49,5,9.1,cream);arch(0,0,2.59,4.6,8.7,dark);
   arch(0,.1,2.71,2.85,5.87,amber);arch(0,.1,2.82,2.46,5.58,dark);
 }else if(i===6){
   // Basalt arch and flanking open pavilions of the Gateway of India.
   box(0,0,0,17.5,7.45,5,ochre);
   box(0,0,1.25,8.75,12.45,4.8,0xd9a356);
   arch(0,.1,3.7,6.18,10.6,cream);
   arch(0,.1,3.82,5.65,10.16,dark);
   for(const h of [10.96,11.33,12.12,12.55])box(0,h,1.25,9,.13,5.2,gold);
   panel(0,11.35,3.75,7.33,.78,19,1,amber);
   for(const s of [-1,1]){
     arch(s*6.51,0,2.59,2.35,5.4,dark);
     for(const x of [5.34,7.68])round(s*x,7.4,1.8,.21,.18,2.48,cream);
     round(s*6.51,9.7,1.8,1.76,1.76,.27,cream,8);
     dome(s*6.51,9.97,1.8,1.34,ochre);
     for(const x of [3.76,4.25])round(s*x,0,3.7,.16,.16,12.75,cream);
     dome(s*4.05,12.6,3.7,.69,cream);
   }
 }else if(i===9){
   // Mohatta Palace: warm pink stone, balcony arcade, squat octagonal domed turrets.
   const pink=0xe59984;
   box(0,0,0,18,8,5,pink);
   box(0,0,1,6.5,10,5,pink);
   for(let j=-5;j<=5;j++){
     const x=j*1.37,z=Math.abs(j)>2?2.59:3.59;
     arch(x,.4,z,.91,3.66,dark);arch(x,4.93,z,.94,2.62,gold);
   }
   for(const y of [4.38,8.22])box(0,y,.43,18.4,.31,6.6,cream);
   for(const s of [-1,1]){
     tower(s*8.4,0,2.6,1.6,8.68,pink,0x554345);
     dome(s*4.65,8.34,0,1.08,0x504445);
   }
   dome(0,10,0,2.62,0x563b3b);panel(0,8.55,3.6,5.8,1.2,8,1,dark);
 }else if(i===10){
   // Red Fort Lahore Gate: white chhatris, flag and projecting octagonal bastions.
   box(0,0,0,20,6.4,4,brick);
   for(let j=-12;j<=12;j++)box(j*.8,6.38,1.8,.62,.97,.65,ochre);
   box(0,0,1,10.2,10.2,5,brick);
   for(const side of [-1,1]){
     tower(side*4.81,0,3.3,1.54,10.8,brick,cream);
     round(side*8.92,0,1.35,1.91,1.79,6.9,ochre,8);
     round(side*8.92,6.79,1.35,2,2,.22,cream,8);
     arch(side*2.77,4.7,3.57,1.15,3.35,amber);
   }
   for(let j=-3;j<=3;j++)dome(j*1.04,10.16,2,.56,ivory);
   box(0,9.33,1,10.1,.24,5.7,gold);
   arch(0,0,3.6,4.05,7.3,ochre);arch(0,0,3.72,3.32,6.84,dark);
   flag(0,11.83,1,amber);box(.8,13.07,1,1.6,.3,.08,teal);box(.8,13.39,1,1.6,.27,.08,ivory);
 }else if(i===11){
   // Lalbagh Fort: Pari Bibi's white, single-domed tomb and broad rose pavilions.
   const pink=0xdf8867;
   box(0,0,0,18,5.84,5,pink);
   box(0,0,1,7,7,6,0xffedd6);
   for(const s of [-1,1]){
     for(let j=0;j<2;j++)arch(s*(4.79+j*2.5),.61,2.59,1.73,4.02,dark);
     for(const x of [3.42,8.88])tower(s*x,0,x>4?2.5:4,.54,x>4?6.4:7.57,cream,teal);
     box(s*6.28,5.83,0,5.71,.23,5.78,ivory);
   }
   dome(0,7.06,0,2.09,0x394c53);
   arch(0,0,4.08,3.91,5.83,brick);arch(0,0,4.19,3.51,5.62,dark);
   box(0,6.77,1,7.33,.28,6.69,gold);
 }else if(i===8){
   // Mexico City has broad blocky bell towers, three retablos and a central clock.
   box(0,0,0,18,7.6,5,grey);
   for(const s of [-1,1]){
     box(s*7.3,0,1,4.52,11,5,0xae8876);
     for(const y of [6.52,9.34]){
       for(const dx of [-.9,.9])arch(s*7.3+dx,y,3.58,1.21,2,gold);
       box(s*7.3,y-.38,1,4.91,.32,5.38,cream);
     }
     box(s*7.3,11.48,1,4.97,.52,5.42,cream);
     round(s*7.3,12,1,2.67,.42,1.64,grey,4);
     round(s*7.3,13.65,1,.11,.06,1.34,gold);
     arch(s*3.44,.4,2.58,1.88,5.5,dark);
   }
   box(0,0,1.27,4.85,9.6,4.26,cream);
   for(const x of [-2,-1.59,1.59,2])round(x,0,3.67,.16,.16,9.58,ochre);
   for(const y of [5.31,8.58,9.42])box(0,y,1,5,.24,5.28,ivory);
   arch(0,.24,3.47,2.59,4.78,dark);
   add(ball,0,7,3.55,.91,.91,.1,amber);
   round(0,9.6,1,2.54,.46,1.43,grey,4);
   box(0,10.89,1,.15,1.55,.15,gold);box(0,11.7,1,1.1,.15,.15,gold);
 }else{
   const gothic=i===7,c=gothic?cream:brick;
   box(0,0,0,17,6.8,4,c);
   dome(0,gothic?9:7,-1,gothic?3.2:4.25,teal);
   for(const s of [-1,1]){
     const x=s*(gothic?7:6.5);
     box(x,2,1,3.6,9,4,c);
     arch(x,7,3.1,1.69,3.65);arch(x,7,3.19,1.21,3.1,gold);
     box(x,10.9,1,4,.32,4.42,ivory);
     if(gothic){
       round(x,11,1,2.55,.02,7.6,dark,8);
       for(const dx of [-1.55,1.55])round(x+dx,11,2,.49,.03,3.4,grey,5);
     }else{
       dome(x,11,1,1.37,teal);dome(s*3.8,8,1,1.31,teal);
       for(const y of [5,6.63,9.71])box(x,y,1,3.84,.21,4.3,ochre);
     }
     arch(x,1,3.08,1.92,4.6,dark);
   }
   box(0,3,1.3,9,6.5,4,c);
   round(0,9.4,1.3,6.35,0,gothic?5.3:3,c,4,.53);
   arch(0,1,3.4,3.35,5.1);
   for(const [r,z,col] of [[1.82,3.4,dark],[1.4,3.6,amber]])add(ball,0,8.42,z,r,r,.13,col);
   for(let j=0;j<8;j++)line([0,8.42,3.8],[1.45*cos(j*tau/8),8.42+1.45*sin(j*tau/8),3.8],.11,cream);
   box(0,gothic?14.45:11.7,2,.15,2,.15,gold);box(0,gothic?15.7:12.9,2,1.1,.14,.15,gold);
 }
 // Ground the raised silhouette on a terraced approach. Size from the original
 // facade first so the additional storeys do not shrink the landmark.
 const bounds=new T.Box3(),point=new T.Vector3();
 for(const positions of batches)for(let j=0;j<positions.length;j+=3)
   bounds.expandByPoint(point.fromArray(positions,j));
 const size=bounds.getSize(new T.Vector3());
 const scale=Math.min(22.8/size.x,17.8/size.y);
 const lift=Math.max(3,18.2-size.y*scale)-bounds.min.y*scale;
 const y=bounds.min.y,depth=Math.min(6,size.z),w=size.x*.94;
 const base=(-2-lift)/scale;
 box(0,base,0,w,y-base+.03,depth,dark);
 box(0,y-.22,0,w+.2,.23,depth+.2,cream);
 for(let j=0;j<5;j++)box(0,y-.42-j*.31,depth/2+.22+j*.34,w*.24+j*.25,.32,.39,grey);
 for(const side of [-1,1])for(let j=0;j<4;j++){
   const x=side*w*(.21+j*.072);
   box(x,y-1.85,depth/2+.02,w*.033,1.1,.08,j%3?amber:ice);
 }
 for(const b of [0,1]){
   if(!batches[b].length)continue;
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(batches[b],3));
   geo.setAttribute('color',new T.Float32BufferAttribute(tints[b],3));
   geo.computeVertexNormals();
   const options={vertexColors:true,side:T.DoubleSide};
   group.add(new T.Mesh(geo,b?new T.MeshBasicMaterial(options):
     new T.MeshStandardMaterial({...options,roughness:.8,emissive:0x211927})));
 }

 group.scale.setScalar(scale);
 group.position.y=lift;
 return group;
}
