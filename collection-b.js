// City-specific studies. The audited IDs and reference links live with the destination registry.
// Dimensions are in scene units. Datum 3 lifts the lower facade above the foreground roofs.
import * as T from './assets/three.module.js';
export const zh={
 26:'旅顺博物馆',27:'卡济迈因清真寺',28:'青铜峡一百零八塔',29:'胶州湾大桥',30:'古勒斯坦宫',
 31:'烟台世茂海湾1号',32:'查米纳尔门',33:'寒山寺',34:'玉佛禅寺',35:'河南博物院',
 36:'西迪赛义德清真寺',37:'费利克斯·乌弗埃-博瓦尼体育场',38:'南宁清真寺',39:'圆通寺',
 40:'河北博物院',41:'伪满皇宫博物院',42:'东方明珠广播电视塔',43:'尤里卡大厦',
 44:'本杰明·姆卡帕体育场',45:'艾尔米塔什博物馆',46:'晋祠',47:'亚历山大图书馆',
 48:'卡诺埃米尔宫',49:'拉莫内达宫',50:'好望堡',51:'阿尔巴布·尼亚兹体育场'
};
const sand=0xe7ac72, pearl=0xffebcc, gold=0xffc068, coral=0xf24c37, jade=0x218675,
      slate=0x29385d, ink=0x142040, blue=0x305d92, ice=0x99dcff, brick=0xb0452e;
const sides=[-1,1], tau=2*Math.PI;
export function build(i){
 if(!Object.hasOwn(zh,i)) throw Error('No such destination: '+i);
 const root=new T.Group(), batches=new Map(), pose=new T.Object3D();
 // One instanced draw per silhouette primitive and lighting mode, including windows.
 function piece(type,x,y,z,w,h,d,c,angle=0){
   const light=c===gold||c===ice||c===coral;
   const key=type+':'+light;
   if(!batches.has(key)){
     const geo=type==='box'?new T.BoxGeometry():type==='ball'?new T.SphereGeometry(1,16,10):
       type==='roof'?new T.CylinderGeometry(.16,1,1,4,1,false,Math.PI/4):
       new T.CylinderGeometry(Number(type),1,1,16);
     batches.set(key,{geo,light,poses:[]});
   }
   pose.position.set(x,y,z);pose.rotation.set(0,0,angle);pose.scale.set(w,h,d);pose.updateMatrix();
   batches.get(key).poses.push([pose.matrix.clone(),c]);
 }
 const box=(...args)=>piece('box',...args);
 const ball=(x,y,z,r,c,h=r,d=r)=>piece('ball',x,y,z,r,h,d,c);
 const tube=(x,y,z,r,h,c,ratio=1,d=r,angle=0)=>piece(ratio,x,y+h/2,z,r,h,d,c,angle);
 const bar=(x,y,X,Y,z,r,c)=>box((x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),r,r,c,Math.atan2(Y-y,X-x));
 function windows(x,y,z,w,n,h=1.35,c=gold){
   for(let k=0;k<n;k++){
     let a=x+((k+.5)/n-.5)*w;
     box(a,y,z,w/n*.55,h,.15,ink);
     if((k+Math.floor(y))%5!==2)box(a,y,z+.09,w/n*.39,h*.79,.08,c);
   }
 }
 function arch(x,y,z,w,h,c=ink){
   box(x,y+h*.35,z,w,h*.7,.2,c);ball(x,y+h*.7,z,w/2,c,h*.3,.11);
 }
 function pediment(x,y,z,w,h,c){
   box(x,y,z,w,.3,.7,c);
   for(const s of sides)bar(x+s*w/2,y,x,y+h,z,.35,c);
   for(let j=0;j<8;j++)box(x,y+h*(j+.5)/8,z-.15,w*(1-(j+.5)/8),h/8,.28,sand);
 }
 function dome(x,y,z,r,c){
   tube(x,y,z,r*.84,r*.45,slate);
   ball(x,y+r*.58,z,r,c,r*1.04);
   for(let j=-3;j<=3;j++){
     let a=j*.39;
     bar(x+r*Math.sin(a),y+r*.53,x,y+r*1.59,z+r*Math.cos(a),.065,pearl);
   }
   tube(x,y+r*1.31,z,r*.64,r*.55,c,0);
   tube(x,y+r*1.8,z,.065,1.05,gold);ball(x,y+r*1.9,z,.17,gold);
 }
 function minaret(x,h,c,cap){
   tube(x,3,0,.74,h-3,c,.75);
   for(const y of [h*.55,h*.79,h-.25]){
     tube(x,y,0,.62,.39,c,1.47);tube(x,y+.39,0,.91,.1,gold);
   }
   dome(x,h+.35,0,.63,cap);
 }
 function facade(width,h,c,n,rows=2){
   box(0,3+h/2,0,width,h,4,c);
   for(let j=0;j<rows;j++){
     const y=3+h*(j+.55)/rows;
     windows(0,y,2.02,width-.4,n,h/rows*.62);
     box(0,y+h/rows*.39,2.11,width+.24,.16,.4,pearl);
   }
   box(0,3+h,0,width+.7,.44,4.6,pearl);
   box(0,2.66+h,2.28,width+.4,.12,.12,gold);
 }
 function portico(w,y,n,c=pearl){
   box(0,(y+3)/2,2.43,w,y-3,.32,ink);
   for(let j=0;j<n;j++){
     let x=w*(j/(n-1)-.5);
     tube(x,3,3,.32,y-3,c,.79);tube(x,y-.65,3,.25,.65,c,1.8);
   }
   box(0,y,3,w+.95,.65,2,c);
   box(0,y+.41,3.97,w+1,.13,.12,gold);
 }
 function eave(x,y,z,w,h,c){
   piece('roof',x,y+h/2,z,w*.705,h,w*.39,c);
   for(const s of sides){
     bar(x,y,x+s*w*.37,y+.12,z+w*.265,.14,gold);
     bar(x+s*w*.37,y+.12,x+s*w*.52,y+.66,z+w*.265,.16,gold);
     bar(x+s*w*.52,y+.66,x+s*w*.06,y+h,z,.2,c);
     ball(x+s*w*.44,y-.2,z+w*.23,.21,coral,.31);
   }
   box(x,y+h,z,w*.24,.22,.32,gold);
 }
 function hall(x,y,z,w,h,roof,wall=brick){
   box(x,y+h/2,z,w,h,w*.42,wall);
   windows(x,y+h/2,z+w*.213,w-.65,Math.max(3,Math.floor(w/1.4)),h*.66);
   for(let j=-2;j<=2;j++)box(x+w*j*.229,y+h/2,z+w*.24,.21,h,.21,coral);
   eave(x,y+h,z,w*1.26,h*.82,roof);
 }
 function stadium(mode){
   const cricket=mode===51,sideRoof=mode===44,accent=cricket?jade:sideRoof?blue:brick;
   tube(0,3,0,8.4,4.3,slate,1.19,4);
   tube(0,7,0,10,.4,gold,1,4.8);
   tube(0,7.4,0,10,1.4,accent,1.02,4.8);
   for(let j=0;j<56;j++){
     const a=tau*j/56,x=Math.sin(a),z=Math.cos(a),height=cricket?1.4:sideRoof?3.9*x*x+1.7:2.65+.95*x*x;
     bar(x*8.6,3,x*10.15,8.75,z*4.84,.18,pearl);
     if(!sideRoof||Math.abs(x)>.55){
       const y=8.75+height;
       bar(x*10.15,8.75,x*10.68,y,z*4.84,.17,j%3===0?gold:pearl);
       box(x*10.12,y,z*4.84,1.38,.32,1.5,pearl);
       box(x*10.12,y-.3,z*4.84,.93,.18,1.3,ice);
     }
   }
   // Differentiate the membrane, folded canopy and cricket pavilion at phone scale.
   if(mode===37){
     tube(0,3.1,0,8.75,2.6,0xf17029,1.12,4.55);
     for(let j=-10;j<=10;j++){
       const x=j*.97,z=4.9*Math.sqrt(1-x*x/100),y=11.5+.01*x*x;
       box(x,y,z,1.07,.8,2.3,pearl);
       bar(x,5.7,x,y-.35,z+.24,.1,gold);
     }
   }else if(sideRoof){
     for(let j=-8;j<8;j++){
       const y=k=>10.2+.058*k*k+(k%2?1.45:0);
       bar(j*1.24,y(j),(j+1)*1.24,y(j+1),4.95,.53,pearl);
       bar(j*1.24,8.7,j*1.24,y(j),4.95,.12,ice);
     }
   }
   if(cricket){
     tube(0,5.2,0,9.8,.49,pearl,1,5);
     for(let j=-9;j<=9;j++){
       const z=5*Math.sqrt(1-j*j/100);
       box(j,10.3+.024*j*j,z,1.1,.55,2,pearl);
       box(j,6.25,z,.76,.66,.24,jade);
     }
     box(0,11,-2,8,5.3,2,pearl);
     for(let y=9;y<14;y+=1.48)windows(0,y,-.91,7.5,8,.9,ice);
     box(0,14.1,-2,9,.36,2.5,jade);
   }
   for(const s of sides)for(const h of [15.4,18.6]){
     const x=s*(h===15.4?9.4:6.8);
     tube(x,5,-3,.14,h-5,pearl,.67);
     box(x,h,-3,2.3,1.5,.42,slate);
     for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++)ball(x+j*.41,h+k*.4,-2.72,.17,k?ice:gold);
   }
 }
 switch(i){
 case 26: // Lüshun Museum, classical portico and rounded end bays.
   facade(17,8,sand,13);portico(8.4,12.7,6);pediment(0,13.12,3.42,10,3,pearl);
   for(const s of sides){
     tube(8*s,3,0,2.7,8.3,sand);tube(8*s,11.3,0,2.88,1.65,jade,.1);
     windows(s*8,8.5,2.7,3.4,3,2.8);
   }
   ball(0,13.4,-1,2.8,jade,4.6);break;
 case 27: // Paired gilded domes and four corner minarets.
   facade(16,5,blue,13,1);
   for(const s of sides){
     dome(3*s,10.3,0,2.85,gold);tube(s*3,7.6,0,2.56,3,blue);
     minaret(8.95*s,17,pearl,gold);minaret(6.52*s,15.3,sand,gold);
   }
   box(0,7,2.7,4,7,.45,jade);arch(0,3,3,2.9,6);break;
 case 28: // The twelve hillside terraces have 108 stupas, including the larger apex.
   [19,17,15,13,11,9,7,5,5,3,3,1].forEach((n,j)=>{
     let y=3+j*1.32,z=4-j*.72;
     box(0,y-.37,z,n*1.11+.3,.86,1.46,ink);
     box(0,y,z,n*1.11+.4,.1,1.54,gold);
     for(let k=0;k<n;k++){
       let x=(k-(n-1)/2)*1.11,r=n===1?.93:.43;
       tube(x,y,z,r,.35,pearl,.78);ball(x,y+r,z,r*.86,pearl,r*1.04);
       tube(x,y+1.65*r,z,r*.45,r*1.42,pearl,.07);ball(x,y+3*r,z,.093,gold);
     }
   }); break;
 case 29: // Cable-stayed navigation span, deck and causeway piers.
   for(const x of [-9,-6,-3,0,3,6,9])box(x,5.2,0,.65,4.4,1,blue);
   for(const x of [-5,5]){
     for(const s of sides){
       bar(x+s*1.3,3,x,18.8,0,.42,pearl);
       for(let j=1;j<=7;j++)bar(x,14.5+j*.55,x+s*j*.73,7.7,.38,.065,j%2?gold:ice);
     }
     ball(x,18.9,0,.15,coral);
   }
   box(0,7.5,0,22,.48,2,slate);box(0,7.8,1,22,.16,.12,gold);
   for(let x=-10;x<=10;x++)box(x,8.18,.92,.09,.6,.09,ice);
   break;
 case 30: // Shams-ol-Emareh, twin Qajar pavilions with a clock between.
   facade(17,7,sand,11);
   for(const x of [-5,5]){
     box(x,12.25,0,4.7,8,4,sand);windows(x,12,2.22,4,3,2.3);
     for(const y of [10.5,13.6,16.3])box(x,y,0,5.2,.45,4.6,jade);
     for(let j=-1;j<=1;j++)tube(x+j*1.75,13.8,2.24,.14,2.5,pearl);
     piece('roof',x,17.44,0,3.9,2,3.3,brick);
   }
   box(0,12,0,3.4,4.5,3,blue);ball(0,13,1.59,1.07,pearl,1.07,.14);
   bar(0,13,0,13.85,1.83,.11,ink);bar(0,13,.54,12.68,1.83,.11,ink);break;
 case 31:
 case 43: { // Shimao's narrow crown and Eureka's gold cap, red stripe and projecting Edge.
   const mel=i===43;
   box(0,11.55,0,5.3,17.1,4,blue);
   for(let n=0;n<32;n++){
     let y=3.45+n*.53;
     box(0,y,2.06,5.33,.067,.12,mel&&n>25?gold:ice);
     if(n%2===0)windows(0,y+.25,2.11,5,6,.26,n%3===0?gold:ice);
   }
   if(mel){
     box(0,19.04,0,5.48,3.2,4.23,sand);
     for(let n=-4;n<=4;n++)box(n*.57,19.04,2.19,.17,3.2,.12,gold);
     box(-2,17.3,2.36,.48,7.2,.2,coral);box(2.8,17.2,1.8,1.25,1.02,1.5,ice);
   }else{
     for(const s of sides)box(2.4*s,12.45,2.29,.15,18.9,.18,pearl);
     box(0,20.65,0,3.9,1.3,3.8,ice);
     for(const side of sides)for(let k=0;k<3;k++){
       const x=side*(4.1+k*1.6);
       box(x,7-k*.5,0,1.5,8-k,3,slate);
       for(let j=0;j<5-k;j++)windows(x,4.5+j*1.25,1.56,1.31,3,.52);
     }
   }break;
 }
 case 32:
   for(const s of sides){
     minaret(s*6,18.4,sand,pearl);minaret(s*4.15,16.8,sand,pearl);
     box(s*5,7.5,.5,2,9,3,sand);
   }
   box(0,11.1,0,12,5.1,4,sand);arch(0,3,2.17,7.9,8);
   for(let k=-5;k<=5;k++)arch(k,11.4,2.14,.67,1.54,gold);
   box(0,13.4,0,12.2,.32,4.7,pearl);ball(0,10.2,2.45,.53,pearl);break;
 case 33:
   hall(-4.4,3,0,8,3.6,slate);
   for(let k=0;k<5;k++)hall(2.8,3+3.04*k,0,6.8-k*.79,2.08,slate);
   tube(2.8,18.3,0,.21,2.86,gold,.07);break;
 case 34:
   hall(0,3,0,16.5,5,slate,0xf4a33f);hall(0,9.5,0,12,3.96,slate,0xf4a33f);
   for(const s of sides)bar(s*1.9,16.78,s*3.7,17.58,0,.19,gold);
   tube(0,16.8,0,.14,1.54,gold,.14);break;
 case 35:
   facade(20,5,sand,14,1);
   for(let k=0;k<10;k++){
     let w=15-k*.94;
     box(0,8.45+k*.92,0,w,.93,6,pearl);
     box(0,8+k*.92,3.06,w,.1,.12,k%2?gold:slate);
   }
   box(0,11,3.22,3.23,9,.3,blue);piece('roof',0,17.9,0,4.8,2,4.6,slate);break;
 case 36:
   facade(20,8.6,sand,9);box(0,12,0,21,.37,4.5,pearl);
   for(let j=-2;j<=2;j++){
     const x=j*3.95;arch(x,5.3,2.27,3.47,5.88,ink);
     // Carved tree tracery inside each of the five arched screens.
     for(const s of sides){
       bar(x,5.5,x+s*.47,9,2.57,.11,gold);
       for(let k=0;k<4;k++){
         bar(x+s*.34,6.31+k*.88,x+s*1.39,7.12+k*.88,2.57,.09,gold);
         ball(x+s*1.38,7.11+k*.88,2.57,.18,gold);
       }
     }
   }
   for(const s of sides)minaret(s*9.68,15.75,sand,sand);break;
 case 37:case 44:case 51:stadium(i);break;
 case 38:
   facade(13,10,pearl,7,4);dome(0,13,0,3.39,jade);
   for(const s of sides)minaret(5.7*s,16,pearl,jade);break;
 case 39:
   for(const s of sides)hall(7.55*s,3,-1,5.2,3.2,jade);
   hall(0,3,1.4,8.2,5,jade);hall(0,10,1.4,6.9,4.4,jade);
   tube(0,17.66,1.4,.21,1.3,gold,0);break;
 case 40:
   facade(21,8.7,sand,16);portico(17.8,13.35,16);
   box(0,14.21,0,20.1,1.06,6.2,sand);box(0,14.9,0,20.64,.28,6.7,pearl);
   for(let n=-2;n<=2;n++)box(n*1.45,14.26,3.13,.58,.62,.12,gold);
   tube(0,14.95,0,.06,3.8,pearl);box(.71,18.24,0,1.44,.75,.1,coral);break;
 case 41:
   facade(19,7.6,sand,13);
   for(const x of [-7,7])piece('roof',x,12.1,0,4.9,3,3.7,slate);
   portico(6,13,4);box(0,11.83,0,6.5,4.65,6,sand);eave(0,14.2,0,8.3,4,jade);
   windows(0,12.08,3.14,5.8,4,1.66);break;
 case 42:
   for(const s of sides)bar(s*3.8,3,s*.75,8,0,.6,pearl);
   for(const x of [-.85,0,.85])tube(x,3,0,.22,15,pearl);
   for(const [y,r] of [[7,2.8],[15.53,1.87],[18.35,.71]]){
     ball(0,y,0,r,0xb93570);
     for(const dy of [-.24,.24])tube(0,y+dy,0,r+.04,.15,ice);
     for(let n=-6;n<=6;n++)ball(Math.sin(n*.23)*r,y,Math.cos(n*.23)*r,.09,gold);
   }
   tube(0,18.5,0,.19,3.42,coral,.08);for(let y=10;y<14;y+=.86)ball(0,y,0,.55,pearl);break;
 case 45:
   facade(20,9,0x52b9ab,14,3);
   for(let k=-7;k<=7;k++){
     tube(k*1.35,5.9,2.38,.18,6.16,pearl);ball(k*1.35,12.95,2.13,.22,slate,.62);
   }
   for(let k=-1;k<=1;k++)arch(k*2,3,2.7,1.64,5);
   pediment(0,13.25,2.61,7.8,2.37,pearl);dome(3.7,12.9,-2,2.48,gold);break;
 case 47:
   // Inclined solar disc, gridded skylights and the adjacent planetarium.
   tube(0,3,0,9,6,slate,1,4);
   tube(0,6.32,0,9.82,8.62,sand,1,4.4,-.38);
   tube(0,14.72,0,10.03,.53,ice,1,4.5,-.38);
   for(let k=-7;k<=7;k++)for(let j=0;j<5;j++){
     box(k*1.09,8.04+j*1.2-.43*k,4.43*Math.sqrt(1-(k*.109)**2),.61,.13,.18,(j+k)%3?slate:gold,Math.sin(k*j)*.7);
   }
   ball(7.35,6.9,3,3.36,blue);for(const y of [-1.95,0,1.95])tube(7.35,6.88+y,3,Math.sqrt(11.4-y*y),.14,ice);break;
 case 46:
   hall(0,3,0,16.8,4.8,slate);hall(0,9.4,0,12.5,4.7,slate);
   for(const x of [-7,-4,4,7])tube(x,3,4.29,.31,5,brick);
   for(const x of [-3,-1,1,3])tube(x,3,4.29,.31,5,coral);break;
 case 48:
   facade(19,6,brick,13);
   box(0,8.5,1,8.2,11,4,sand);arch(0,3,3.19,4.8,7.35);
   for(let k=-4;k<=4;k++){
     const h=14.15+Math.abs(k)*.46;
     box(k,(h+10)/2,1,.99,h-10,4,brick);tube(k,h,1,.43,2.34,pearl,0);
     box(k,11.45,3.26,.34,.48,.1,gold,Math.PI/4);
   }
   for(const x of [-8,8])tube(x,3,0,2,10.3,sand,.62);
   break;
 case 49:
   facade(21,9,pearl,15,3);box(0,9.4,1,7.9,7.52,4,sand);
   for(let j=-2;j<=2;j++)tube(j*1.63,6,3.1,.22,7.28,pearl);
   arch(0,3,3.19,2,3.8);box(0,13.43,0,8.5,.74,7,pearl);
   tube(0,13.83,0,.06,5.3,pearl);box(.98,18.67,0,2,.49,.12,pearl);box(.98,18.18,0,2,.49,.12,coral);box(.31,18.67,.1,.68,.49,.12,blue);break;
 case 50:
   facade(20,5.6,sand,11,1);
   for(const s of sides)box(s*8,6.5,1,4.77,6.98,5,slate);
   box(0,9,0,6,12,5,brick);arch(0,3,2.68,3.45,6.22);pediment(0,11,2.88,6.75,2.09,pearl);
   for(const s of sides)tube(s*1.35,14,0,.22,2.95,pearl);
   ball(0,15.72,0,.61,gold,.92);dome(0,16.52,0,1.72,slate);break;
 }
 // The camera fits around y=11, so broad monuments lift as the viewport narrows.
 // Carry their footings behind the village and distinguish piers from dry terraces.
 if(i===29){
   for(const x of [-9,-6,-5,-3,0,3,5,6,9]){
     box(x,.55,0,.8,5.25,1.48,blue);
     box(x,2.63,0,1.12,.27,1.82,ice);
   }
   box(0,1.53,0,22,.31,7,blue);
   for(let j=-9;j<=9;j++)box(j,1.72,1.84,.42,.07,1.86+(j%3)*.36,j%2?gold:ice);
 }else if([37,44,51].includes(i)){
   tube(0,-2,0,8.57,5.14,slate,1,4.17);
   for(let n=-7;n<=7;n++)box(n,2.46,4.24*Math.sqrt(1-n*n/75),.51,.69,.13,n%3===0?gold:blue);
 }else{
   const w=({31:16.4,32:13.6,33:17.1,38:14,42:9,43:7,45:20.5,49:21.6})[i]||21;
   const d=[28,34,39,46].includes(i)?9.8:6.75;
   box(0,.14,0,w,5.48,d,slate);
   box(0,2.86,0,w+.3,.3,d+.15,pearl);
   box(0,2.56,d/2,w,.14,.1,gold);
   for(let k=0;k<5;k++)box(0,2.79-k*.32,d/2+.21+k*.39,Math.min(5+k*.25,w),.33,.43,pearl);
   for(const side of sides)for(let n=1;n<=3;n++){
     const x=side*w*(.23+n*.069);
     tube(x,2.98,d/2-.24,.063,.79,slate);
     ball(x,3.84,d/2-.24,.143,gold);
   }
 }
 for(const {geo,light,poses} of batches.values()){
   const mat=light?new T.MeshBasicMaterial({fog:false}):new T.MeshStandardMaterial({emissive:0x241924,roughness:.65});
   const mesh=new T.InstancedMesh(geo,mat,poses.length);
   poses.forEach(([matrix,color],k)=>{mesh.setMatrixAt(k,matrix);mesh.setColorAt(k,new T.Color(color))});
   root.add(mesh);
 }
 return root;
}
