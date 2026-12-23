import * as T from './assets/three.module.js';

const box = new T.BoxGeometry(1,1,1);
const metal = (color,emissive=0x182332) => new T.MeshStandardMaterial({color,roughness:.84,emissive});
const basic = color => new T.MeshBasicMaterial({color});
function block(group, x,y,z, sx,sy,sz, paint) {
  const node = new T.Mesh(box,paint);
  node.position.set(x,y,z); node.scale.set(sx,sy,sz); group.add(node); return node;
}
function cylinder(group,x,y,z,rTop,rBottom,h,paint,sides=12) {
  const node = new T.Mesh(new T.CylinderGeometry(rTop,rBottom,h,sides),paint);
  node.position.set(x,y+h/2,z); group.add(node); return node;
}
function windowCloud(group, points, color=0xffc879) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  group.add(new T.Points(geometry,new T.PointsMaterial({color,size:.16,sizeAttenuation:true})));
}

function cityBlocks(group, seed, palette) {
  let state=seed;
  const random=()=>{state=(state*1664525+1013904223)>>>0; return state/4294967296;};
  const panes=[];
  for (let layer=0;layer<3;layer++) {
    const z=-6-layer*4;
    for (let x=-44+layer%2*1.1;x<=44;x+=2.6) {
      if(Math.abs(x)<7 && layer===0) continue;
      const h=4+random()*7;
      const width=1.9+random()*.5;
      block(group,x,h/2,z,width,h,2.6,palette[layer%palette.length]);
      for(let row=1;row<h/.62;row++) for(let col=-2;col<=2;col++) if(random()<.44)
        panes.push(x+col*.29,row*.62,z+1.34);
    }
  }
  windowCloud(group,panes);
}

function newYork() {
  const group=new T.Group();
  const stone=metal(0xb6a57e,0x3b2b14), lit=basic(0xffd780), dark=metal(0x283c50,0x182a3c);
  cityBlocks(group,31,[dark,metal(0x354657),metal(0x202e3b)]);
  // Empire State Building: setbacks, crown and long illuminated mast.
  block(group,0,4.2,-8,5.1,8.4,4.2,stone);
  for(const [y,w,d] of [[9.1,4.25,3.65],[12.1,3.35,3],[14.6,2.4,2.35],[16.4,1.6,1.8],[17.8,.82,1.1]])
    block(group,0,y,-8,w,y<10?3.4:2.7,d,stone);
  const panes=[];
  for(const [base,top,width,z] of [[2,8.4,5.1,-5.85],[8.4,10.8,4.25,-6.13],[10.8,13.4,3.35,-6.46],[13.4,15.9,2.4,-6.79],[15.9,17.6,1.6,-7.06],[17.6,19,.82,-7.41]]){
    block(group,0,top,z,width,.09,.1,lit);
    for(let x=.14;x<width*.46;x+=.28) for(const sign of [-1,1]){
      block(group,sign*x,(base+top)/2,z,.16,top-base,.06,dark);
      for(let y=base+.16;y<top;y+=.27) if(Math.sin(x*58+y*9+sign)>.05) panes.push(sign*x,y,z+.05);
    }
  }
  windowCloud(group,panes,0xffe9ab);
  cylinder(group,0,18.35,-8,.18,.46,1.4,stone,10);
  cylinder(group,0,19.75,-8,.025,.12,3.1,lit,8);
  for(const [y,r,c] of [[18.4,.42,0xc73732],[18.95,.34,0xffedc7],[19.55,.23,0x52d9b7]])
    cylinder(group,0,y,-8,r*.96,r,.47,basic(c),12);
  const beacon=new T.Mesh(new T.SphereGeometry(.19,8,6),basic(0xffefbe)); beacon.position.set(0,21.4,-8); group.add(beacon);
  for(const child of group.children) child.position.z+=7;
  return group;
}

function london() {
  const group=new T.Group();
  const warm=metal(0xb5a889,0x322713), roof=metal(0x4d4238,0x21180f), glass=metal(0x31485a,0x172b3b);
  cityBlocks(group,73,[glass,metal(0x3a4650),metal(0x273540)]);
  // Palace of Westminster, long gothic frontage with repeated lit bays and towers.
  block(group,1.4,3.5,-9,15.2,7,3.5,warm);
  block(group,1.4,7.05,-9,15.7,.32,3.8,roof);
  const panes=[];
  for(let x=-5.6;x<8.5;x+=1.25) {
    block(group,x,3.8,-7.16,.12,3.9,.12,roof);
    for(const y of [2.5,4.2,5.6]) panes.push(x,y,-7.07);
  }
  // Elizabeth Tower / Big Ben with clock faces toward the camera.
  block(group,-7,5.8,-9,3.5,11.6,3.7,warm);
  for(const y of [11.8,13.2,14.5]) block(group,-7,y,-9,3.1,1.05,3.3,roof);
  const clock = new T.Mesh(new T.CylinderGeometry(1.12,1.12,.18,32),basic(0xf2dfaa));
  clock.rotation.x=Math.PI/2; clock.position.set(-7,12.95,-6.98); group.add(clock);
  const rim=new T.Mesh(new T.TorusGeometry(1.12,.09,6,32),basic(0x55472d)); rim.position.set(-7,12.95,-6.86); group.add(rim);
  block(group,-7,12.95,-6.72,.09,.72,.06,roof);
  block(group,-6.8,12.95,-6.7,.48,.08,.06,roof);
  cylinder(group,-7,15.05,-9,.1,1.5,2.5,roof,4);
  cylinder(group,-7,17.55,-9,.025,.09,2.4,basic(0xf4d78b),8);
  const gilt=basic(0xffcb73);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    block(group,-7+.91*Math.sin(a),12.95+.91*Math.cos(a),-6.8,.065,.2,.05,roof).rotation.z=-a;
  }
  for(const y of [7,10.9,11.45,14.48,15]) block(group,-7,y,-7,3.6,.11,.33,gilt);
  for(let i=-3;i<=3;i++) block(group,-7+i*.45,8.2,-7.1,.17,5.2,.2,roof);
  for(const x of [-8.44,-5.56]) cylinder(group,x,14.5,-7.5,.03,.19,1.9,gilt,4);
  for(let x=-5.6;x<8.5;x+=.74){
    block(group,x,5,-7.08,.26,2.45,.1,gilt);
    cylinder(group,x,7,-7.15,.03,.16,1,roof,4);
  }
  for(let x=-5.6;x<=8.45;x+=1.48){
    cylinder(group,x,7.85,-7.15,.03,.085,.84,gilt,6);
    block(group,x,6.72,-7.1,.125,.8,.18,roof);
  }
  for(const x of [-8.42,-5.58])block(group,x,12.94,-7.11,.08,2.9,.13,gilt);
  windowCloud(group,panes,0xffd389);
  for(const child of group.children){ child.position.z+=8; child.position.x+=4; }
  return group;
}

export function westernSkyline(city) {
  if(city==='new-york') return newYork();
  if(city==='london') return london();
  throw new RangeError(`Unknown western skyline: ${city}`);
}
