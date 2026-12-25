import { t, lang } from './i18n.js';
import { easternSkyline } from './east.js';
import { westernSkyline } from './west.js';
import * as T from './assets/three.module.js';
import { inkPath } from './greeting.js';

function qrMatrix(text) {
  const bytes = new TextEncoder().encode(text);
  const N = 25, dataLen = 34, ecLen = 10; // QR Version 2-L (fits up to 32 bytes)
  const exp = new Uint8Array(512), log = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  const mul = (a, b) => a && b ? exp[log[a] + log[b]] : 0;
  let gen = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) { next[j] ^= gen[j]; next[j + 1] ^= mul(gen[j], exp[i]); }
    gen = next;
  }
  const bits = [];
  const push = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  push(4, 4); push(bytes.length, 8);
  for (const b of bytes) push(b, 8);
  push(0, 4);
  while (bits.length % 8) bits.push(0);
  const data = new Uint8Array(dataLen);
  for (let i = 0; i < bits.length; i += 8) data[i >> 3] = parseInt(bits.slice(i, i + 8).join(''), 2);
  for (let i = bits.length >> 3, p = 0; i < dataLen; i++, p ^= 1) data[i] = p ? 0x11 : 0xec;
  const ec = new Uint8Array(ecLen);
  for (const b of data) {
    const f = b ^ ec[0];
    ec.copyWithin(0, 1); ec[ecLen - 1] = 0;
    if (f) for (let j = 0; j < ecLen; j++) ec[j] ^= mul(gen[j + 1], f);
  }
  const code = [...data, ...ec];
  const grid = Array.from({ length: N }, () => new Uint8Array(N));
  const fn = Array.from({ length: N }, () => new Uint8Array(N));
  const set = (r, c, v) => { if (r >= 0 && r < N && c >= 0 && c < N) { grid[r][c] = v; fn[r][c] = 1; } };
  for (const [fr, fc] of [[0, 0], [0, N - 7], [N - 7, 0]]) {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const inside = r >= 0 && r < 7 && c >= 0 && c < 7;
      set(fr + r, fc + c, inside && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) ? 1 : 0);
    }
  }
  for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(18 + r, 18 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1 ? 1 : 0);
  for (let i = 8; i < N - 8; i++) { set(6, i, (i & 1) ^ 1); set(i, 6, (i & 1) ^ 1); }
  set(N - 8, 8, 1);
  for (let i = 0; i < 9; i++) { if (i !== 6) { fn[8][i] = 1; fn[i][8] = 1; } }
  for (let i = 0; i < 8; i++) { fn[8][N - 1 - i] = 1; fn[N - 1 - i][8] = 1; }
  let bitIdx = 0;
  for (let col = N - 1, up = true; col > 0; col -= 2, up = !up) {
    if (col === 6) col--;
    for (let i = 0; i < N; i++) {
      const r = up ? N - 1 - i : i;
      for (const c of [col, col - 1]) if (!fn[r][c]) {
        grid[r][c] = (code[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
        bitIdx++;
      }
    }
  }
  const maskPred = [
    (r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (_, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
    (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0, (r, c) => (r * c) % 2 + (r * c) % 3 === 0,
    (r, c) => ((r * c) % 2 + (r * c) % 3) % 2 === 0, (r, c) => ((r + c) % 2 + (r * c) % 3) % 2 === 0,
  ];
  let best = 0, bestScore = Infinity;
  for (let k = 0; k < 8; k++) {
    const m = grid.map((row, r) => row.map((v, c) => fn[r][c] ? v : v ^ (maskPred[k](r, c) ? 1 : 0)));
    let score = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      if (r < N - 1 && c < N - 1 && m[r][c] === m[r][c + 1] && m[r][c] === m[r + 1][c] && m[r][c] === m[r + 1][c + 1]) score += 3;
    }
    for (let i = 0; i < N; i++) {
      let lr = 1, lc = 1;
      for (let j = 1; j < N; j++) {
        lr = m[i][j] === m[i][j - 1] ? lr + 1 : 1; if (lr === 5) score += 3; else if (lr > 5) score++;
        lc = m[j][i] === m[j - 1][i] ? lc + 1 : 1; if (lc === 5) score += 3; else if (lc > 5) score++;
      }
    }
    if (score < bestScore) { bestScore = score; best = k; }
  }
  const out = grid.map((row, r) => row.map((v, c) => fn[r][c] ? v : v ^ (maskPred[best](r, c) ? 1 : 0)));
  const fmt = (1 << 3) | best;
  let d = fmt << 10;
  for (let i = 4; i >= 0; i--) if ((d >> (i + 10)) & 1) d ^= 0x537 << i;
  const fbits = ((fmt << 10) | d) ^ 0x5412;
  const tl = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
  const br = [[24,8],[23,8],[22,8],[21,8],[20,8],[19,8],[18,8],[8,17],[8,18],[8,19],[8,20],[8,21],[8,22],[8,23],[8,24]];
  for (let i = 0; i < 15; i++) {
    const bit = (fbits >> (14 - i)) & 1;
    out[tl[i][0]][tl[i][1]] = bit;
    out[br[i][0]][br[i][1]] = bit;
  }
  return out;
}

const { lerp, smoothstep } = T.MathUtils;
const v = (x,y,z) => new T.Vector3(x,y,z);
const material = (color, extras={}) => new T.MeshStandardMaterial({color,roughness:.94,...extras});
const ink = 0x142946;
const box = new T.BoxGeometry(1,1,1);
const oval = new T.SphereGeometry(1,10,7);
const cone = new T.ConeGeometry(1,1,6);
const segment = new T.CylinderGeometry(.66,1,1,6);
const height = (x,z) => Math.sin(z*.076)*1.6 + 2.8*Math.sin(x*.034)*Math.sin(z*.025) +
  8.5*(1-Math.exp(-x*x/575)) + 1.4*Math.sin(x*.13+z*.12);
function mesh(parent,shape,paint,x,y,z,sx=1,sy=1,sz=1) {
  const node = new T.Mesh(shape,paint);
  node.position.set(x,y,z);
  node.scale.set(sx,sy,sz);
  parent.add(node);
  return node;
}
function line(parent,points,paint,radius=.035) {
  const curve = new T.CatmullRomCurve3(points);
  return mesh(parent,new T.TubeGeometry(curve,Math.max(10,points.length*3),radius,5,false),paint,0,0,0);
}

function makeSky(scene,style) {
  const sky = new T.Mesh(new T.SphereGeometry(360,24,16),
    new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{horizon:{value:style?.horizon ?? [0,0,0]},moonX:{value:style?.moonX ?? -.17}},
      vertexShader:`
        varying vec3 p;
        void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
      `,
      fragmentShader:`
        varying vec3 p;
        uniform vec3 horizon; uniform float moonX;
        float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
        void main(){
          vec3 d=normalize(p);
          float h=max(d.y,0.);
          vec3 color=mix(vec3(.26,.37,.49),vec3(.024,.063,.146),smoothstep(0.,.48,h));
          vec2 uv=vec2(atan(d.x,-d.z),asin(d.y));
          float haze=exp(-pow(abs(h-.09)*5.2,2.));
          color+=horizon*haze*(.49+.10*sin(uv.x*18.+h*12.));
          float ribbon=uv.y-(.30+.09*sin(uv.x*5.)+.035*sin(uv.x*14.));
          float aurora=exp(-abs(ribbon)*27.)*smoothstep(-.26,.7,uv.x)*(.5+.5*sin(uv.x*39.));
          color+=vec3(.046,.21,.17)*aurora*.67;
          vec2 grid=uv*vec2(238.,172.);
          float seed=hash(floor(grid));
          float star=(1.-smoothstep(.018,.105,length(fract(grid)-.5)))*step(.950,seed);
          color+=vec3(.55,.7,.91)*star*smoothstep(.03,.2,h)*.85;
          vec3 moon=normalize(vec3(moonX,.24+min(.11,horizon.r*.16),-1.));
          float md=length(d-moon);
          float glow=exp(-md*15.);
          float disc=1.-smoothstep(.039,.041,md);
          float cut=1.-smoothstep(.039,.042,length(d-normalize(moon+vec3(.019,.014,0.))));
          color+=vec3(.26,.17,.09)*glow+vec3(.75,.57,.36)*disc*(1.-cut);
          color+=(hash(gl_FragCoord.xy)-.5)*.020;
          gl_FragColor=vec4(color,1.);
        }
      `}));
  sky.renderOrder=-10;
  scene.add(sky);
  return sky;
}

function makeTerrain(scene,waterCrossing=false) {
  const geometry=new T.PlaneGeometry(234,292,95,132);
  geometry.rotateX(-Math.PI/2);
  geometry.translate(0,0,-106);
  const positions=geometry.attributes.position;
  const colors=[];
  const snow = new T.Color(0x9dafc9);
  const shade = new T.Color(0x41587d);
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i), z=positions.getZ(i);
    const channel=waterCrossing ? 1-smoothstep(Math.abs(x+5),8,11) : 0;
    const reach=waterCrossing ? smoothstep(-z,126,132)*(1-smoothstep(-z,150,159)) : 0;
    const water=channel*reach;
    positions.setY(i,lerp(height(x,z),-1.15,water));
    const color=shade.clone().lerp(snow,.65+.23*Math.sin(x*.1+z*.15));
    if(water>0) color.lerp(new T.Color(0x193c59),water*.94);
    colors.push(color.r,color.g,color.b);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  scene.add(new T.Mesh(geometry,material(0xffffff,{vertexColors:true,flatShading:true})));
  if(waterCrossing){
    const surface=new T.PlaneGeometry(16,18,10,16);
    surface.rotateX(-Math.PI/2);
    const positions=surface.attributes.position;
    const colors=[];
    const deep=new T.Color(0x254764), reflection=new T.Color(0x7396b2);
    for(let index=0;index<positions.count;index++){
      const x=positions.getX(index), z=positions.getZ(index);
      const ripple=.5+.5*Math.sin(z*4.1+Math.sin(x*.8)*1.2);
      const color=deep.clone().lerp(reflection,ripple**3*.72);
      colors.push(color.r,color.g,color.b);
    }
    surface.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    mesh(scene,surface,material(0xffffff,{vertexColors:true,roughness:.24,metalness:.18}),-5,-.96,-141);
  }
}

function seedRandom(seed) {
  return () => { seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296; };
}

function mountainRidge(scene,z,width,peak,color) {
  const geometry=new T.PlaneGeometry(width,48,92,7);
  geometry.rotateX(-Math.PI/2);
  const positions=geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i), row=positions.getZ(i);
    const ridge=Math.pow(Math.abs(Math.sin(x*.043+.4)*.53+Math.sin(x*.014-2)*.47),.68);
    const detail=Math.sin(x*.19+row*.34)*1.1+Math.sin(x*.60)*.38;
    positions.setY(i,2+(peak*ridge+detail)*Math.exp(-row*row/252));
  }
  geometry.computeVertexNormals();
  const ridge=new T.Mesh(geometry,material(color,{flatShading:true}));
  ridge.position.z=z;
  scene.add(ridge);
}

function firShape() {
  const radial=14;
  const rings=[[0,.98],[.18,.70],[.40,.46],[.65,.24],[1,.02]];
  const vertices=[],indices=[];
  for(let j=0;j<rings.length;j++){
    const [y,r]=rings[j];
    for(let i=0;i<radial;i++){
      const a=i*2*Math.PI/radial;
      const taper=r*(i%2 ? .72 : 1.07)*(1+.09*Math.sin(i*8.7+j*1.8));
      vertices.push(Math.cos(a)*taper,y+(i%2 ? .027 : -.032),Math.sin(a)*taper);
      if(j>0){
        const next=(i+1)%radial, bottom=(j-1)*radial, top=j*radial;
        indices.push(bottom+i,top+i,top+next,bottom+i,top+next,bottom+next);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function forestTrees(random) {
  const trees=[];
  for(let i=0;i<520;i++){
    const x=(random()-.5)*150, z=-random()*219+8;
    if (Math.abs(x)<4.2 || (z<-79&&z>-126&&Math.abs(x)<24)) continue;
    trees.push([x,z,.8+random()*2.2,random()*6]);
  }
  trees.push([-5,-13,2.9,.4],[5,-27,2.7,1.5],[-5,-42,2.8,.3],[4.9,-8,2.1,1.2]);
  return trees;
}

function makeForest(scene,trees) {
  const branches=firShape();
  const boughs=new T.InstancedMesh(branches,material(0x15323a,{side:T.DoubleSide,flatShading:true}),trees.length*5);
  const caps=new T.InstancedMesh(branches,material(0x829ab6,{side:T.DoubleSide,flatShading:true}),trees.length*5);
  const trunks = new T.InstancedMesh(segment,material(0x42303a),trees.length);
  const dummy=new T.Object3D();
  trees.forEach(([x,z,size,angle],i)=>{
    const ground=height(x,z);
    dummy.rotation.set(0,angle,0);
    dummy.position.set(x,ground+.58*size,z);
    dummy.scale.set(.13*size,1.2*size,.13*size);
    dummy.updateMatrix();
    trunks.setMatrixAt(i,dummy.matrix);
    for(let j=0;j<5;j++){
      const width=(.98-j*.16)*size, y=ground+(.46+j*.45)*size;
      dummy.position.set(x+.10*Math.sin(i+j)*size,y,z);
      dummy.rotation.y=angle+j*.43;
      dummy.scale.set(width,1.17*size,width);
      dummy.updateMatrix();
      boughs.setMatrixAt(i*5+j,dummy.matrix);
      dummy.position.y+=.12*size;
      dummy.scale.set(width*.88,1.05*size,width*.88);
      dummy.updateMatrix();
      caps.setMatrixAt(i*5+j,dummy.matrix);
    }
  });
  scene.add(boughs,caps,trunks);
}

export function makeVillage(scene,random,windows = null) {
  const walls=[0x633b37,0x577077,0x81564e,0x354860].map(color=>material(color));
  const roof=material(0xc3c7da,{flatShading:true});
  const chimney=material(0x6b4844);
  const soot=new T.MeshBasicMaterial({color:0x171624});
  const glow=new T.MeshBasicMaterial({color:0xffb467,fog:false});
  const frame=material(0x45373b);
  const plank=material(0x5c4242);
  const lamp=new T.PointLight(0xffa951,44,24,1.64);
  lamp.position.set(2,6,-94);
  scene.add(lamp);
  // Triangular prism with its ridge along Z.
  const shape=new T.Shape();
  shape.moveTo(-.5,0); shape.lineTo(.5,0); shape.lineTo(0,.44); shape.closePath();
  const roofShape=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false});
  roofShape.translate(0,0,-.5);
  const snowShape=new T.Shape();
  snowShape.moveTo(-1.96,2.38);
  snowShape.quadraticCurveTo(-2.02,2.53,-1.78,2.65);
  snowShape.lineTo(-.38,3.90);
  snowShape.quadraticCurveTo(0,4.23,.38,3.90);
  snowShape.lineTo(1.78,2.65);
  snowShape.quadraticCurveTo(2.02,2.53,1.96,2.38);
  snowShape.quadraticCurveTo(1.85,2.30,1.68,2.40);
  snowShape.lineTo(0,3.85);
  snowShape.lineTo(-1.68,2.40);
  snowShape.quadraticCurveTo(-1.85,2.30,-1.96,2.38);
  const snowCover=new T.ExtrudeGeometry(snowShape,{depth:3.52,bevelEnabled:true,bevelThickness:.13,bevelSize:.10,bevelSegments:3,curveSegments:8});
  snowCover.translate(0,0,-1.76);
  const roofSnow=material(0xe5e9f2,{roughness:.94});
  const houses=[[-6,-91,1.35],[4,-98,1.5],[-8,-103,1.1],[10,-107,1.15]];
  for(let i=0;i<21;i++){
    const x=(random()-.5)*49, z=-106-random()*21;
    if(Math.abs(x)>4) houses.push([x,z,.65+random()*.65]);
  }
  houses.forEach(([x,z,s],i)=>{
    const home=new T.Group();
    home.position.set(x,height(x,z),z);
    home.rotation.y=.16*Math.sin(i*44);
    home.scale.setScalar(s);
    scene.add(home);
    mesh(home,box,walls[i%4],0,1.10,0,3.25,2.6,3.1);
    if(i<6) {
      for(let j=0;j<8;j++) mesh(home,box,plank,0,.19+j*.28,1.562,3.22,.025,.028);
      const windowLight=new T.PointLight(0xfab27b,11,8,1.7);
      windowLight.position.set(0,1.25,2.0);
      home.add(windowLight);
    }
    mesh(home,roofShape,roof,0,2.39,0,3.65,3.45,3.45);
    mesh(home,snowCover,roofSnow,0,0,0);
    mesh(home,box,chimney,.95,3.1,-.7,.39,1.12,.46);
    mesh(home,box,soot,.95,3.665,-.7,.38,.025,.40);
    for(const side of [-1,1]){
      mesh(home,box,roof,.95+side*.22,3.71,-.7,.09,.13,.56);
      mesh(home,box,roof,.95,3.71,-.7+side*.234,.35,.13,.092);
    }
    const pane = windows ? glow.clone() : glow;
    windows?.push(pane);
    for(const wx of [-.89,.86]){
      mesh(home,box,frame,wx,1.43,1.572,.67,.79,.085);
      mesh(home,box,pane,wx,1.43,1.62,.49,.59,.025);
      mesh(home,box,frame,wx,1.43,1.65,.055,.60,.04);
      mesh(home,box,frame,wx,1.43,1.65,.50,.055,.04);
    }
    mesh(home,box,pane,1.65,1.43,.52,.04,.55,.52);
  });
  return [5.25,height(4,-98)+5.67,-99.26];
}

export function makeSleigh(scene,firstPerson=false) {
  const root=new T.Group();
  scene.add(root);
  const gold=material(0xcd9354,{metalness:.35,roughness:.52});
  const red=material(0x831d2d);
  const fur=material(0xf1dfcc);
  const skin=material(0xdc9871);
  const leather=material(0x2b1b27);
  if(!firstPerson){
    mesh(root,oval,red,0,.04,0,.66,.30,1.12);
    mesh(root,oval,red,0,.35,.70,.63,.60,.30);
    mesh(root,box,gold,0,-.03,.1,1.2,.10,1.38);
    for(const side of [-1,1]){
      const x=.59*side;
      line(root,[v(x,-.03,1.08),v(x,-.23,.78),v(x,-.28,.17),v(x,-.27,-.8),v(x,-.17,-1.11),v(x,.14,-1.28)],gold,.054);
      mesh(root,box,gold,x,-.10,.57,.075,.31,.075);
      mesh(root,box,gold,x,-.10,-.51,.075,.31,.075);
    }
    mesh(root,oval,red,0,.65,-.09,.33,.44,.30);
    mesh(root,oval,skin,0,1.05,-.18,.22,.22,.21);
    mesh(root,oval,fur,0,.95,-.29,.22,.21,.16);
    mesh(root,oval,fur,0,1.20,-.15,.24,.075,.24);
    mesh(root,cone,red,0,1.36,-.11,.22,.35,.22).rotation.x=.32;
    mesh(root,oval,fur,0,1.53,-.055,.073,.073,.073);
    mesh(root,oval,material(0x4f2e2b),.19,.51,.58,.43,.44,.49);
  }
  const lantern=new T.MeshBasicMaterial({color:0xffb75c});
  mesh(root,box,lantern,-.58,.13,.46,.135,.22,.135);
  const deerPaint=material(0x87573b), antler=material(0xb98b60);
  const deer=[];
  for(let i=0;i<2;i++){
    const horse=new T.Group();
    horse.position.set(i===0?-.56:.57,-.02,-2.54-i*1.47);
    root.add(horse);
    mesh(horse,oval,deerPaint,0,.24,0,.24,.27,.65);
    mesh(horse,oval,deerPaint,0,.49,-.42,.16,.37,.21).rotation.x=.33;
    mesh(horse,oval,deerPaint,0,.76,-.63,.17,.14,.29);
    mesh(horse,oval,leather,0,.72,-.87,.145,.095,.10);
    mesh(horse,box,red,0,.36,-.32,.45,.072,.18);
    const legs=[];
    for(const side of [-1,1]){
      for(const front of [-1,1]){
        const leg=new T.Group();
        leg.position.set(side*.16,.12,front*.36);
        horse.add(leg);
        mesh(leg,segment,deerPaint,0,-.25,0,.067,.51,.067);
        mesh(leg,box,leather,0,-.50,.015,.115,.13,.17);
        legs.push(leg);
      }
      mesh(horse,cone,deerPaint,side*.165,.84,-.52,.093,.26,.067).rotation.z=-side*.46;
      line(horse,[v(side*.11,.81,-.59),v(side*.19,1.04,-.54),v(side*.25,1.18,-.38),v(side*.36,1.40,-.39)],antler,.025);
      line(horse,[v(side*.22,1.13,-.45),v(side*.29,1.26,-.63),v(side*.31,1.34,-.67)],antler,.019);
    }
    line(root,[v(i===0?-.29:.29,.68,-.24),v(horse.position.x,.31,horse.position.z+.4),v(horse.position.x,.41,horse.position.z-.15)],gold,.014);
    deer.push({horse,legs});
  }
  return {root,deer};
}

function makeParcel(scene,signature) {
  const group=new T.Group();
  scene.add(group);
  const paper=material(0xa74345);
  const ribbon=material(0xf1bc81);
  mesh(group,box,paper,0,0,0,.73,.52,.62);
  mesh(group,box,ribbon,0,0,0,.115,.535,.634);
  mesh(group,box,ribbon,0,0,0,.745,.537,.115);
  const canvas=document.createElement('canvas');
  canvas.width=192; canvas.height=96;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#edc99d'; ctx.fillRect(0,0,192,96);
  ctx.translate(12,15);ctx.lineWidth=5;ctx.strokeStyle='#713932';ctx.lineCap='round';ctx.lineJoin='round';
  ctx.stroke(new Path2D(inkPath(signature,165,64) || 'M83,0L91,25L117,32L91,40L83,64L75,40L49,32L75,25Z'));
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  mesh(group,new T.PlaneGeometry(.57,.285),new T.MeshBasicMaterial({map:texture}),0,.07,.315).rotation.z=-.14;
  return group;
}

function softParticle() {
  const canvas=document.createElement('canvas'); canvas.width=32;canvas.height=32;
  const context=canvas.getContext('2d');
  const gradient=context.createRadialGradient(16,16,0,16,16,16);
  gradient.addColorStop(0,'rgba(255,255,255,1)');
  gradient.addColorStop(.23,'rgba(255,255,255,.9)');
  gradient.addColorStop(.57,'rgba(255,255,255,.2)');
  gradient.addColorStop(1,'rgba(255,255,255,0)');
  context.fillStyle=gradient;context.fillRect(0,0,32,32);
  return new T.CanvasTexture(canvas);
}

function snowField(scene,random) {
  const snow=new Float32Array(780*3);
  for(let i=0;i<snow.length;i+=3){
    snow[i]=(random()-.5)*42;snow[i+1]=(random()-.5)*24;snow[i+2]=-random()*60;
  }
  const geometry=new T.BufferGeometry();
  const position=new T.Float32BufferAttribute(snow,3);
  geometry.setAttribute('position',position);
  const field=new T.Points(geometry,new T.PointsMaterial({color:0xdde8ff,size:.21,map:softParticle(),transparent:true,opacity:.78,depthWrite:false}));
  field.frustumCulled=false;
  scene.add(field);
  return field;
}

function makeLandmark(scene,landmark) {
  if(!Array.isArray(landmark?.parts)) return null;
  const parts=landmark.parts.slice(0,48).filter(part=>
    Number.isFinite(part?.height) && part.height>0 &&
    Array.isArray(part.ring) && part.ring.length>=3 && part.ring.length<=240 &&
    part.ring.every(pair=>Array.isArray(pair) && pair.length===2 && pair.every(Number.isFinite))
  );
  if(!parts.length) return null;
  const points=parts.flatMap(part=>part.ring);
  const xs=points.map(([x])=>x), zs=points.map(([,z])=>z);
  const left=Math.min(...xs), right=Math.max(...xs);
  const near=Math.min(...zs), far=Math.max(...zs);
  const tallest=Math.max(...parts.map(part=>part.height));
  const scale=24/Math.max(1,right-left,far-near,tallest);
  const centerX=(left+right)/2, centerZ=(near+far)/2;
  const width=(right-left)*scale, depth=(far-near)*scale, elevation=tallest*scale;
  const stage=new T.Group();
  stage.visible=false;
  scene.add(stage);
  const stone=material(0xa49691,{roughness:.8});
  const winterRoof=material(0xc4cbd2,{roughness:.83});
  for(const part of parts){
    const partPaint=Number.isInteger(part.color) && part.color>=0 && part.color<=0xffffff
      ? material(part.color) : null;
    const bottom=Number.isFinite(part.minHeight)?Math.max(0,Math.min(part.minHeight,part.height)):0;
    if(part.height-bottom<.03) continue;
    if(part.form==='facadeArch' && part.ring.length===4){
      const [[left,front],,[right,back]]=part.ring;
      const width=(right-left)*scale, depth=(back-front)*scale;
      if(width<=0 || depth<=0) continue;
      const rise=(part.height-bottom)*scale;
      const shoulder=rise*.60;
      const outline=new T.Shape();
      outline.moveTo(0,0);
      outline.lineTo(width,0);
      outline.lineTo(width,shoulder);
      outline.bezierCurveTo(width,rise,width*.70,rise,width*.50,rise);
      outline.bezierCurveTo(width*.30,rise,0,rise,0,shoulder);
      outline.closePath();
      const relief=new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false,curveSegments:6});
      mesh(stage,relief,partPaint || stone,(left-centerX)*scale,bottom*scale,(front-centerZ)*scale);
      continue;
    }
    if(part.form==='radialRibs' && part.ring.length===4){
      const [first,,opposite]=part.ring;
      const radius=Math.abs(first[0]-opposite[0])*scale*.5;
      const depth=Math.abs(first[1]-opposite[1])*scale*.5;
      const rise=(part.height-bottom)*scale;
      if(!radius || !depth) continue;
      const profile=[[1,0],[.69,.20],[.44,.49],[.51,.73],[.70,1]];
      const ribs=new T.Group();
      ribs.position.set(((first[0]+opposite[0])*.5-centerX)*scale,bottom*scale,
        ((first[1]+opposite[1])*.5-centerZ)*scale);
      const paint=partPaint || stone;
      const glazing=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*radius*.91,y*rise)),48);
      mesh(ribs,glazing,material(0x5289ab,{side:T.DoubleSide,roughness:.38}),0,0,0,1,1,depth/radius);
      const count=16;
      for(let i=0;i<count;i++){
        const angle=i/count*2*Math.PI;
        const path=new T.CatmullRomCurve3(profile.map(([r,y])=>new T.Vector3(
          Math.cos(angle)*radius*r,y*rise,Math.sin(angle)*depth*r)));
        mesh(ribs,new T.TubeGeometry(path,16,radius*.045,5,false),paint,0,0,0);
      }
      // Light the cathedral's circular gallery behind the concrete ribs.
      const gallery=new T.MeshBasicMaterial({color:0xffd280});
      for(const f of [.05,.12,.96]){
        const ring=new T.TorusGeometry(radius*(f>.9?.64:1-f*1.7),.072,5,48);
        mesh(ribs,ring,gallery,0,rise*f,0).rotation.x=Math.PI/2;
      }
      stage.add(ribs);
      continue;
    }
    if(part.form==='sail' && part.ring.length===4){
      const [first,,opposite]=part.ring;
      const width=Math.abs(first[0]-opposite[0])*scale;
      const depth=Math.abs(first[1]-opposite[1])*scale;
      const rise=(part.height-bottom)*scale;
      const sail=new T.Shape();
      sail.moveTo(-width*.5,0);
      sail.quadraticCurveTo(-width*.22,rise*.82,width*.43,rise);
      sail.quadraticCurveTo(width*.19,rise*.44,width*.5,0);
      sail.closePath();
      const geometry=new T.ExtrudeGeometry(sail,{depth:depth*.76,bevelEnabled:true,bevelSize:depth*.12,bevelThickness:depth*.12,bevelSegments:3});
      mesh(stage,geometry,partPaint || winterRoof,
        ((first[0]+opposite[0])*.5-centerX)*scale,bottom*scale,
        ((first[1]+opposite[1])*.5-centerZ)*scale-depth*.38);
      continue;
    }
    if(part.form==='pointedArch' && part.ring.length===4){
      const [first,,opposite]=part.ring;
      const radius=Math.abs(first[0]-opposite[0])*scale*.5;
      const rise=(part.height-bottom)*scale;
      if(!radius) continue;
      const arch=new T.Shape();
      arch.moveTo(-radius,0);
      arch.lineTo(radius,0);
      arch.lineTo(radius,rise*.58);
      arch.quadraticCurveTo(radius,rise*.8,0,rise);
      arch.quadraticCurveTo(-radius,rise*.8,-radius,rise*.58);
      arch.closePath();
      mesh(stage,new T.ShapeGeometry(arch),partPaint || stone,
        ((first[0]+opposite[0])*.5-centerX)*scale,bottom*scale,
        ((first[1]+opposite[1])*.5-centerZ)*scale);
      continue;
    }
    if((part.form==='onionDome' || part.form==='roundDome') && part.ring.length===4){
      const [first,,opposite]=part.ring;
      const radius=Math.abs(first[0]-opposite[0])*scale*.5;
      const depth=Math.abs(first[1]-opposite[1])*scale*.5;
      if(!radius || !depth) continue;
      const profile=part.form==='roundDome'
        ? Array.from({length:13},(_,i)=>[Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)])
        : [[0,0],[.75,0],[.96,.24],[1,.43],[.83,.64],[.46,.83],[.15,.95],[0,1]];
      const geometry=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*radius,y*(part.height-bottom)*scale)),32);
      if(landmark.wikidata==='Q129846'){
        const paint=new T.MeshBasicMaterial({color:part.color===9854542?0xffdc74:0xffefcc});
        const x=(first[0]*.5+opposite[0]*.5-centerX)*scale,z=(first[1]*.5+opposite[1]*.5-centerZ)*scale;
        for(let j=0;j<9;j++){
          const path=profile.slice(1,-1).map(([r,h])=>{
            const a=j*Math.PI*2/9+h*(x<0?1.65:-1.65);
            return v(x+r*radius*1.01*Math.cos(a),(bottom+h*(part.height-bottom))*scale,z+r*depth*1.01*Math.sin(a));
          });
          mesh(stage,new T.TubeGeometry(new T.CatmullRomCurve3(path),12,.045,4),paint,0,0,0);
        }
        for(const y of [bottom-1,bottom-5]) mesh(stage,box,paint,x,y*scale,z,1.67*radius,.115,depth*1.67);
        for(let j=-1;j<=1;j++)mesh(stage,box,paint,x+.42*j*radius,(bottom-3)*scale,z+.78*depth,.18,1,.08);
      }
      mesh(stage,geometry,partPaint || winterRoof,
        ((first[0]+opposite[0])*.5-centerX)*scale,bottom*scale,
        ((first[1]+opposite[1])*.5-centerZ)*scale,1,1,depth/radius);
      continue;
    }
    if(part.form==='upturnedRoof' && part.ring.length===4){
      const rise=part.height-bottom;
      const midX=part.ring.reduce((sum,point)=>sum+point[0],0)/4;
      const midZ=part.ring.reduce((sum,point)=>sum+point[1],0)/4;
      const edge=part.ring.flatMap(([x,z],index)=>{
        const next=part.ring[(index+1)%4];
        return [[x,z,rise*.23],[(x+next[0])*.5,(z+next[1])*.5,0]];
      });
      const bands=[[1,0,1],[.7,.21,.25],[.38,.64,0],[.13,1,0]];
      const rings=bands.map(([inset,y,tip])=>edge.map(([x,z,lift])=>[
        (lerp(midX,x,inset)-centerX)*scale,(bottom+y*rise+tip*lift)*scale,(lerp(midZ,z,inset)-centerZ)*scale
      ]));
      const vertices=[];
      for(let tier=1;tier<rings.length;tier++){
        const lower=rings[tier-1], upper=rings[tier];
        for(let index=0;index<8;index++){
          const next=(index+1)%8;
          vertices.push(...lower[index],...upper[index],...lower[next],...lower[next],...upper[index],...upper[next]);
        }
      }
      const peak=rings.at(-1);
      for(let index=1;index<7;index++) vertices.push(...peak[0],...peak[index+1],...peak[index]);
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geometry.computeVertexNormals();
      mesh(stage,geometry,material(0x996529,{side:T.DoubleSide}),0,0,0);
      continue;
    }
    if(part.form==='ellipsoid' && part.ring.length===4){
      const [first,,opposite]=part.ring;
      const width=Math.abs(first[0]-opposite[0]);
      const depth=Math.abs(first[1]-opposite[1]);
      if(width===0 || depth===0) continue;
      const paint=Number.isInteger(part.color) && part.color>=0 && part.color<=0xffffff
        ? material(part.color,{roughness:.52,emissive:part.color,emissiveIntensity:.22}) : stone;
      mesh(stage,new T.SphereGeometry(.5,24,16),paint,
        ((first[0]+opposite[0])*.5-centerX)*scale,(bottom+part.height)*scale*.5,
        ((first[1]+opposite[1])*.5-centerZ)*scale,width*scale,(part.height-bottom)*scale,depth*scale);
      continue;
    }
    if(part.form==='gable' && part.ring.length===4){
      const [a,b,c,d]=part.ring.map(([x,z])=>[(x-centerX)*scale,bottom*scale,(z-centerZ)*scale]);
      const ridge=(p,q)=>[(p[0]+q[0])*.5,part.height*scale,(p[2]+q[2])*.5];
      const front=ridge(a,b), back=ridge(d,c);
      const roof=new T.BufferGeometry();
      roof.setAttribute('position',new T.Float32BufferAttribute([
        ...a,...front,...d,...d,...front,...back,
        ...front,...b,...back,...back,...b,...c,
      ],3));
      roof.computeVertexNormals();
      mesh(stage,roof,material(part.color ?? 0x61676d,{side:T.DoubleSide}),0,0,0);
      const ends=new T.BufferGeometry();
      ends.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...front,...c,...d,...back],3));
      ends.computeVertexNormals();
      mesh(stage,ends,material(part.wallColor ?? 0xa49691,{side:T.DoubleSide}),0,0,0);
      continue;
    }
    if(part.form==='pyramid' && part.ring.length===4){
      const base=part.ring.map(([x,z])=>new T.Vector3((x-centerX)*scale,bottom*scale,(z-centerZ)*scale));
      const apex=base.reduce((sum,vertex)=>sum.add(vertex),new T.Vector3()).multiplyScalar(.25);
      apex.y=part.height*scale;
      if(new T.Triangle(base[0],base[1],base[2]).getNormal(new T.Vector3()).y>0) base.reverse();
      const vertices=base.flatMap((vertex,index)=>[...base[(index+1)%4],...vertex,...apex]);
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geometry.computeVertexNormals();
      const paint=Number.isInteger(part.color) && part.color>=0 && part.color<=0xffffff
        ? material(part.color,{roughness:.95}) : stone;
      mesh(stage,geometry,paint,0,0,0);
      continue;
    }
    const shape=new T.Shape();
    part.ring.forEach(([x,z],i)=>{
      const px=(x-centerX)*scale, py=(centerZ-z)*scale;
      if(i===0) shape.moveTo(px,py);
      else shape.lineTo(px,py);
    });
    shape.closePath();
    const geometry=new T.ExtrudeGeometry(shape,{
      depth:(part.height-bottom)*scale,bevelEnabled:false,steps:1
    });
    geometry.rotateX(-Math.PI/2);
    mesh(stage,geometry,partPaint || [winterRoof,stone],0,bottom*scale,0);
  }
  if(!stage.children.length){
    stage.removeFromParent();
    winterRoof.dispose();
    stone.dispose();
    return null;
  }
  if(Array.isArray(landmark.braces)){
    const braceGeometry=new T.CylinderGeometry(1,1,1,5);
    const braceColor=Number.isInteger(landmark.braceColor) && landmark.braceColor>=0 && landmark.braceColor<=0xffffff
      ? landmark.braceColor : 0xc7dbea;
    const bracePaint=new T.MeshBasicMaterial({color:braceColor});
    for(const brace of landmark.braces.slice(0,120)){
      if(!Array.isArray(brace) || brace.length!==7 || !brace.every(Number.isFinite) || brace[6]<=0) continue;
      const [x1,y1,z1,x2,y2,z2,radius]=brace;
      const start=v((x1-centerX)*scale,y1*scale,(z1-centerZ)*scale);
      const end=v((x2-centerX)*scale,y2*scale,(z2-centerZ)*scale);
      const direction=end.clone().sub(start);
      if(direction.lengthSq()===0) continue;
      const center=start.clone().lerp(end,.5);
      const beam=mesh(stage,braceGeometry,bracePaint,...center,radius*scale,direction.length(),radius*scale);
      beam.quaternion.setFromUnitVectors(v(0,1,0),direction.normalize());
    }
  }
  if(landmark.wikidata==='Q145151'){
    const fire=new T.MeshBasicMaterial({color:0xffc447});
    for(const y of [16,111,117])mesh(stage,box,fire,0,y*scale,0,y===16?5:3.35,.12,y===16?5:3.35);
    for(const x of [-.52,.4,0]) mesh(stage,new T.ConeGeometry(.41,1.85,9),fire,x,22.8,.13).rotation.z=x*.55;
  }
  const clock=landmark.clock;
  if(Number.isFinite(clock?.height) && Number.isFinite(clock?.diameter) && clock.diameter>0){
    const radius=clock.diameter*scale/2;
    const bezel=new T.CircleGeometry(radius*1.12,32);
    const dial=new T.CircleGeometry(radius,32);
    const brass=new T.MeshBasicMaterial({color:0x62411e});
    const glass=new T.MeshBasicMaterial({color:0xffe1a4});
    for(let side=0;side<4;side++){
      const angle=side*Math.PI/2;
      const face=new T.Group();
      face.rotation.y=angle;
      const faceOffset=Number.isFinite(clock.faceOffset)?clock.faceOffset*scale:undefined;
      face.position.set(Math.sin(angle)*(faceOffset??width*.5),clock.height*scale,Math.cos(angle)*(faceOffset??depth*.5));
      stage.add(face);
      mesh(face,bezel,brass,0,0,.02);
      mesh(face,dial,glass,0,0,.03);
      const minuteHand=mesh(face,box,brass,radius*.31,radius*.3,.04,radius*.08,radius*.86,.015);
      minuteHand.rotation.z=-Math.PI/4;
      const hourHand=mesh(face,box,brass,-radius*.23,radius*.12,.04,radius*.1,radius*.52,.015);
      hourHand.rotation.z=Math.PI/3;
    }
  }
  const light=new T.PointLight(0xffbd80,190,44,1.70);
  light.position.set(-Math.max(4,width*.38),Math.max(3,elevation*.3),Math.max(5,depth*.7));
  stage.add(light);
  return stage;
}

// A compressed postcard view of KLCC with Menara KL on the western side.
function kualaLumpur(scene) {
  const city = new T.Group();
  scene.add(city);
  const silver = material(0xabcada,{emissive:0x334658});
  const light = new T.MeshBasicMaterial({color:0xffedbd});
  const glass = material(0x244160,{emissive:0x112740});
  const rim = new T.MeshBasicMaterial({color:0xb7efff});
  const cylinder = (x,y,top,base,h,paint) =>
    mesh(city,new T.CylinderGeometry(top,base,h,16),paint,x,y+h/2,0);
  for (const x of [-2.65,2.65]) {
    let y=0;
    for (const [radius,h] of [[1.37,9],[1.2,3],[1.06,2.2],[.92,2],[.76,1.4],[.6,1],[.46,.9],[.3,.7]]) {
      cylinder(x,y,radius,radius,h,glass);
      const count=Math.ceil(h/.41);
      for(let i=0;i<count;i++) cylinder(x,y+i*h/count,radius+.055,radius+.055,.105,rim);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        mesh(city,box,silver,x+radius*Math.cos(a),y+h/2,radius*Math.sin(a),.092,h,.092);
      }
      y+=h;
    }
    cylinder(x,y,.06,.26,1.55,silver);
    cylinder(x,y+1.55,.025,.064,1.25,rim);
    mesh(city,oval,light,x,y+2.8,0,.1,.1,.1);
    mesh(city,box,silver,x*.72,7.28,0,.13,3.06,.15).rotation.z=Math.sign(x)*.52;
  }
  mesh(city,box,silver,0,8.6,0,3.1,.54,.62);
  mesh(city,box,light,0,8.6,.32,3.1,.17,.04);
  // KLCC double-deck skybridge and cold-white stepped crowns.
  for(const y of [8.28,8.9])mesh(city,box,rim,0,y,.37,3.23,.078,.12);
  for(let i=-6;i<=6;i++)mesh(city,box,glass,i*.23,8.6,.38,.035,.54,.04);
  for(const x of [-2.65,2.65]){
    for(const [y,r] of [[12,1.26],[16.2,.99],[18.6,.69],[20.2,.38]])cylinder(x,y,r,r,.094,light);
  }
  const mast=-7.15;
  cylinder(mast,0,.25,.56,12.6,silver);
  cylinder(mast,12.6,1.16,.38,1.15,silver);
  cylinder(mast,13.75,1.19,1.19,.52,light);
  cylinder(mast,14.27,.34,1.3,.86,glass);
  cylinder(mast,15.13,.035,.17,3.55,rim);
  return city;
}

function arrivalStyle(city) {
  const oldTown = ['paris','amsterdam','rome','vienna','barcelona','pisa','london','berlin','agra'].includes(city);
  const harbour = ['singapore','hong-kong','sydney','san-francisco','seattle'].includes(city);
  const amber = ['giza','dubai','bangkok','rio'].includes(city);
  const seed = Array.from(city).reduce((value,c)=>Math.imul(value,31)+c.charCodeAt(0),17) >>> 0;
  const random = seedRandom(seed);
  const horizon = city==='guangzhou' ? [.57,.32,.93] : oldTown ? [1,.50,.32] : harbour ? [.28,.72,.81] : amber ? [1,.59,.28] : [.85,.39,.64];
  return {seed,oldTown,harbour,horizon,moonX:(random()>.5?1:-1)*(.115+random()*.075),
    angle:(random()>.5?-1:1)*(3+random()*3),peak:oldTown?7:harbour?21:32};
}

// Bake lit facades into a pair of transparent strips. Camera motion separates the layers.
function cityLights(group, style) {
  const random=seedRandom(style.seed);
  for(const distant of [true,false]){
    const canvas=document.createElement('canvas');
    canvas.width=2048;canvas.height=512;
    const ctx=canvas.getContext('2d');
    const colours=style.oldTown?['#ffc069','#ffe2ad','#f7996c']:['#fbb878','#c1dcff','#70e1ed','#ffda91'];
    for(let x=0;x<2048;){
      const width=Math.floor(17+random()*58);
      const flank=smoothstep(Math.abs(x+width/2-1024),65,330);
      const h=(style.oldTown?96:118)+(distant?65:0)+random()*(style.oldTown?72:145)*flank;
      const y=Math.round(512-h);
      const tint=colours[Math.floor(random()*colours.length)];
      const wall=ctx.createLinearGradient(0,y,0,512);
      wall.addColorStop(0,distant?'#494669':'#252846');
      wall.addColorStop(1,'#0b192f');
      ctx.fillStyle=wall;
      ctx.fillRect(x,y,width,h);
      ctx.fillStyle='rgba(7,14,41,.45)';
      ctx.fillRect(x,y,width*.19,h);
      if(style.oldTown){
        ctx.fillStyle='#30324a';
        ctx.beginPath();ctx.moveTo(x-1,y);ctx.lineTo(x+6,y-17);
        ctx.lineTo(x+width-6,y-17);ctx.lineTo(x+width+1,y);ctx.fill();
        ctx.fillRect(x+7,y-23,5,12);
        ctx.fillStyle='#ada5b5';ctx.fillRect(x+5,y-18,width-10,2);
      }else{
        ctx.fillStyle='#30334c';ctx.fillRect(x+width*.2,y-8,width*.6,8);
        if(random()<.45){
          ctx.fillStyle=tint;ctx.fillRect(x,y,width,2);
          ctx.fillRect(x+width-3,y,1.6,h*.72);
        }
      }
      const spacing=style.oldTown?10:7;
      for(let row=y+6;row<510;row+=spacing+2){
        const density=random()*.64+.12;
        for(let col=x+4;col<x+width-3;col+=spacing){
          if(random()>density)continue;
          ctx.fillStyle=random()<.75?tint:'#ffdf9c';
          ctx.globalAlpha=.45+random()*.55;
          ctx.fillRect(col,row,style.oldTown?4:3,style.oldTown?6:3);
        }
      }
      ctx.globalAlpha=1;
      x+=width+Math.floor(random()*5);
    }
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const facade=new T.MeshBasicMaterial({map,alphaTest:.4});
    mesh(group,new T.PlaneGeometry(112,28),facade,0,14,distant?-16:-6);
  }
}

function festiveLights(group,city,style){
  const random=seedRandom(style.seed);
  const points=[],colours=[];
  function lamp(x,y,z,colour){
    points.push(x,y,z);
    colours.push(...new T.Color(colour).toArray());
  }
  if(city==='guangzhou'){
    // Both banks and the light trails lie on the same horizontal water plane.
    const water=new T.MeshBasicMaterial({color:0x14365a});
    const quay=material(0x293044);
    const amber=new T.MeshBasicMaterial({color:0xffbe74});
    mesh(group,box,water,0,2.55,7.5,72,.1,9);
    for(const z of [3,12]){
      mesh(group,box,quay,0,1.4,z,72,2.85,.38);
      mesh(group,box,amber,0,2.83,z,72,.045,.4);
    }
    const snowbank=material(0xa9c2e2);
    const fir=material(0x163244);
    for(let i=-7;i<=7;i++){
      const x=i*1.85;
      mesh(group,oval,snowbank,x,.54,13.6,2.8,2.15+random()*.49,2.4);
      if(Math.abs(i)>2 && random()<.67){
        const h=1.7+random()*2.6;
        for(let j=0;j<3;j++){
          const y=2.35+h*(.22+.21*j),w=h*(.27-.046*j);
          mesh(group,cone,fir,x,y,13.5,w,h*.54,w);
          mesh(group,cone,snowbank,x,y+.15,13.5,w*.9,h*.5,w*.9);
        }
      }
    }
    const streaks=new T.InstancedMesh(box,new T.MeshBasicMaterial(),25*12);
    const pose=new T.Object3D();
    for(let i=0;i<25;i++){
      const x=(i-12)*1.18;
      const tint=new T.Color(i%3===0?0x69ebff:0xffbf70);
      mesh(group,box,quay,x,3.22,3,.046,.84,.046);
      lamp(x,3.66,3,tint);
      for(let j=0;j<12;j++){
        const depth=random();
        pose.position.set(x+(random()-.5)*(.17+depth*.6),2.62,3.2+depth*8.4);
        pose.scale.set(.05+random()*.32,.01,.08+random()*.26);
        pose.updateMatrix();
        streaks.setMatrixAt(i*12+j,pose.matrix);
        streaks.setColorAt(i*12+j,tint.clone().multiplyScalar(.74-depth*.57));
      }
    }
    group.add(streaks);
    // Low riverside frontages give the skyscrapers a pedestrian scale.
    const litPanes=[];
    for(let i=-8;i<=8;i++){
      if(Math.abs(i)<2)continue;
      const x=i*1.84,h=1.6+random()*2.5;
      mesh(group,box,quay,x,2.8+h/2,1.8,1.78,h,1.5);
      mesh(group,box,amber,x,2.8+h,1.8,1.85,.06,1.6);
      for(let row=.4;row<h-.2;row+=.61){
        for(const dx of [-.6,-.2,.2,.6]){
          if(random()<.72)litPanes.push([x+dx,2.8+row]);
        }
      }
    }
    const windows=new T.InstancedMesh(box,amber,litPanes.length);
    pose.scale.set(.21,.24,.04);
    litPanes.forEach(([x,y],i)=>{
      pose.position.set(x,y,2.58);
      pose.updateMatrix();
      windows.setMatrixAt(i,pose.matrix);
    });
    group.add(windows);
  }
  if(city==='singapore'){
    const bay=new T.MeshBasicMaterial({color:0x103552});
    mesh(group,box,bay,0,2.85,2.6,72,5.7,.2);
    const reflections=[];
    const colours=[0x53ceea,0xecad67,0xb8c0fa];
    for(const x of [-9,-6,-4.4,-1,0,3,4.4,7,9]){
      const tint=colours[Math.floor(random()*colours.length)];
      for(let i=0;i<26;i++){
        const y=5.7-random()*5;
        reflections.push([x+(random()-.5)*(6-y)*.39,y,random()*.64+.1,tint]);
      }
    }
    const stripes=new T.InstancedMesh(box,new T.MeshBasicMaterial(),reflections.length);
    const transform=new T.Object3D();
    reflections.forEach(([x,y,width,tint],i)=>{
      transform.position.set(x,y,2.73);
      transform.scale.set(width,.052,.02);
      transform.updateMatrix();
      stripes.setMatrixAt(i,transform.matrix);
      stripes.setColorAt(i,new T.Color(tint).multiplyScalar(.12+y*.09));
    });
    group.add(stripes);
  }
  if(city==='paris'){
    for(let i=0;i<185;i++){
      const y=4+random()*14;
      const width=.25+3.9*Math.pow((18-y)/14,1.9);
      lamp((random()>.5?1:-1)*width*(.73+random()*.35),y,1.5,0xffc053);
    }
  }
  // Two receding strings above the streets on either side of the sleigh.
  for(const side of [-1,1])for(let i=0;i<70;i++){
    const u=i/70;
    lamp(side*(3+u*17),5+u*4+Math.cos(u*11)*.8,10+u*8,random()<.8?0xffb454:0xfff1c6);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  const lights=new T.ShaderMaterial({
    uniforms:{clock:{value:0}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`attribute vec3 color; varying vec3 tint; uniform float clock;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        float pulse=.74+.26*sin(clock*3.+position.x*86.+position.y*91.);
        tint=color*pulse;
        gl_PointSize=clamp(420./-pos.z,4.,23.);
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`varying vec3 tint;void main(){
      float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4(tint,exp(-d*8.)*.85+1.-smoothstep(.03,.12,d));
    }`
  });
  group.add(new T.Points(geometry,lights));
  return lights.uniforms.clock;
}

function makeRenderer(canvas) {
  const attempts = [
    ['webgl2', { alpha: false, antialias: true }],
    ['webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' }],
    ['webgl', { alpha: false, antialias: true }],
    ['webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }],
  ];
  for (const [kind, opts] of attempts) {
    const context = canvas.getContext(kind, opts);
    if (context) {
      try { return new T.WebGLRenderer({ canvas, context, antialias: opts.antialias }); } catch {}
    }
  }
  return null;
}

export function createFlight(host,signature,landmark) {
  const canvas=document.createElement('canvas');
  const renderer=makeRenderer(canvas);
  if(!renderer) return null;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.setClearColor(ink);
  const scene=new T.Scene();
  scene.fog=new T.FogExp2(0x314963,.012);
  const camera=new T.PerspectiveCamera(54,1,.12,430);
  const heritage=['Q129846','Q145151','Q201720'].includes(landmark?.wikidata);
  const city=heritage ? landmark.wikidata : landmark?.skyline;
  const style=city ? arrivalStyle(city) : null;
  if (landmark?.recipe) {
    const {density,coastal}=landmark.recipe;
    style.peak=coastal?13:26;
    style.horizon=coastal?[.26,.64,.85]:[.95,.47+.2*density,.44];
  }
  let lightClock;
  const sky=makeSky(scene,style);
  scene.add(new T.HemisphereLight(0xc9e0ff,0x4a485c,1.55));
  const moonlight=new T.DirectionalLight(0xb3cbf8,2.1);
  moonlight.position.set(-28,55,-15);
  scene.add(moonlight);
  const random=seedRandom(92813);
  makeTerrain(scene,landmark?.setting==='water-crossing');
  mountainRidge(scene,-224,255,style?.peak ?? 53,0x415775);
  mountainRidge(scene,-187,210,style ? style.peak*.53 : 27,0x304969);
  const trees=forestTrees(random);
  const litWindows=[];
  const [roofX,roofY,roofZ]=makeVillage(scene,random,litWindows);

  let landmarkShot, fittedModel, modelBounds;
  if (!city) landmarkShot = makeLandmark(scene,landmark);
  else if (heritage) {
    landmarkShot=new T.Group();
    const centrepiece=makeLandmark(landmarkShot,landmark);
    centrepiece.visible=true;
    centrepiece.position.y=city==='Q201720'?4:1;
    centrepiece.scale.setScalar(city==='Q201720'?.76:.91);
    scene.add(landmarkShot);
  }
  else if (landmark.build) {
    landmarkShot = new T.Group();
    const model=landmark.build(city);
    if(city.startsWith('collection-')){
      fittedModel=new T.Group();
      fittedModel.add(model);
      landmarkShot.add(fittedModel);
      modelBounds=new T.Box3().setFromObject(fittedModel);
    } else landmarkShot.add(model);

    scene.add(landmarkShot);
  }
  else if (city === 'kuala-lumpur') landmarkShot = kualaLumpur(scene);
  else {
    landmarkShot = ['london','new-york'].includes(city) ? westernSkyline(city) : easternSkyline(city);
    scene.add(landmarkShot);
  }
  const skylineShot=Boolean(landmarkShot && ['skyline','site-plan'].includes(landmark?.framing));
  const towerShot=Boolean(landmarkShot && landmark?.framing==='tower');
  const facadeShot=Boolean(landmarkShot && landmark?.framing==='facade');
  const wideShot=skylineShot || Boolean(landmarkShot && landmark?.framing==='wide');
  if(city){
    if (!landmark.recipe && (heritage || landmark.build || city==='kuala-lumpur' || city==='guangzhou') && city!=='giza') cityLights(landmarkShot,style);
    lightClock=festiveLights(landmarkShot,city,style);
    const key = new T.PointLight(style.oldTown?0xffb35c:0xa4dfff,style.oldTown?230:70,32,1.8);
    key.position.set(-9,14,6);
    landmarkShot.add(key);
    landmarkShot.position.set(roofX,roofY-4,roofZ-26);
    scene.fog.density=.007;
  } else if(landmarkShot){
    const offset = Number.isFinite(landmark.offsetX) ? T.MathUtils.clamp(landmark.offsetX,-10,10) : 0;
    const x=roofX+(facadeShot?-12:towerShot?1:-5)+offset, z=roofZ-(skylineShot?31:24)+(Number.isFinite(landmark.offsetZ)?T.MathUtils.clamp(landmark.offsetZ,-12,12):0);
    landmarkShot.position.set(x,height(x,z)+(skylineShot?3:0),z);
    const emphasis=Number.isFinite(landmark.sceneScale) ? T.MathUtils.clamp(landmark.sceneScale,.75,1.6) : 1;
    landmarkShot.scale.setScalar((skylineShot?1:.73)*emphasis);
  }
  if(landmarkShot && landmark.framing==='site-plan'){
    const bounds=new T.Box3().setFromObject(landmarkShot);
    makeForest(scene,trees.filter(([x,z,size]) =>
      x+size<bounds.min.x || x-size>bounds.max.x || z+size<bounds.min.z || z-size>bounds.max.z));
  } else makeForest(scene,city ? trees.filter(([x,z])=>Math.abs(x-roofX)>13 || z<roofZ-42) : trees);
  const {root:sleigh,deer}=makeSleigh(scene);
  const parcel=makeParcel(scene,signature);
  const snow=snowField(scene,random);
  const smokeMap=softParticle();
  const signalLight=new T.PointLight(0xffd174,0,28,1.5);
  signalLight.position.set(roofX,roofY+3,roofZ);
  scene.add(signalLight);
  const signal=new T.Mesh(new T.ConeGeometry(.65,15,16,1,true),
    new T.MeshBasicMaterial({color:0xffcf74,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
  signal.position.set(roofX,roofY+7.5,roofZ);
  scene.add(signal);
  const puffs=Array.from({length:16},(_,i)=>{
    const puff=new T.Sprite(new T.SpriteMaterial({map:smokeMap,color:0xabbbd4,transparent:true,depthWrite:false}));
    puff.renderOrder=2;
    scene.add(puff);
    return puff;
  });
  let lost=false;
  let lastFrame;
  function resize() {
    const {clientWidth:w,clientHeight:h}=host;
    if(!w||!h) return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    // Keep a margin around the facade at the closest point in the sleigh glide.
    if(fittedModel){
      const width=modelBounds.max.x-modelBounds.min.x;
      const visibleWidth=2*(41-modelBounds.max.z)*Math.tan(camera.fov*Math.PI/360)*camera.aspect;
      const fit=Math.min(1,.91*visibleWidth/width);
      fittedModel.scale.setScalar(fit);
      fittedModel.position.set(-fit*(modelBounds.max.x+modelBounds.min.x)/2,11*(1-fit),0);
    }
    camera.updateProjectionMatrix();
    if(lastFrame) draw(...lastFrame);
  }
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  resize();
  canvas.setAttribute('aria-hidden','true');
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    lost=true;canvas.hidden=true;
    host.dataset.unavailable='true';
  });
  host.append(canvas);

  function draw(time,state) {
    if(lost) return;
    lastFrame=[time,state];
    const seconds=time/1000;
    const elapsed=state.elapsed;
    const signalStrength=state.held ? .14 : state.signal!==null && state.signal!==undefined ? Math.max(0,.26-state.signal*.055) : 0;
    signal.material.opacity=signalStrength;
    signalLight.intensity=signalStrength*150;
    if(landmarkShot) landmarkShot.visible=Boolean(state.village);
    const pass=((elapsed+1.8)%7)/7;
    sleigh.visible=!state.roof;
    sleigh.position.set(lerp(-13,13,pass),roofY+2.7+Math.sin(pass*Math.PI)*.85,roofZ+1-pass*6);
    sleigh.rotation.set(.02,-1.22,-.12);
    deer.forEach(({horse,legs},i)=>{
      horse.position.y=.14*Math.sin(seconds*8+i*1.1);
      legs.forEach((leg,j)=>leg.rotation.x=Math.sin(seconds*9+j*1.86+i)*.57);
    });
    puffs.forEach((puff,i)=>{
      const age=(elapsed*.23+i/puffs.length)%1;
      const drift=towerShot && state.village ? -4 : facadeShot && state.village ? 4 : 2.25;
      puff.position.set(roofX+age*drift,roofY+age*5.5,roofZ+Math.sin(i*9+age*4)*age*.60);
      puff.scale.setScalar(.25+age*2.45);
      puff.material.opacity=Math.sin(Math.PI*age)*.42;
    });
    if(state.village){
      const angle=landmarkShot ? .17+elapsed*.39 : (state.signal!==undefined ? (elapsed%13)*.44-1.65 : elapsed*.44-1.65);
      const progress=elapsed/6;
      if(state.delivery) litWindows.forEach((pane,i)=>{
        const brightness=smoothstep(progress,.03+i*.025,.17+i*.025);
        pane.color.setHex(0xffb467).multiplyScalar(.035+brightness);
      });
      const x=roofX+(landmarkShot?lerp(-9,6,progress):Math.cos(angle)*10);
      const z=roofZ+(towerShot?lerp(6,3,progress):landmarkShot?lerp(1,-4,progress):Math.sin(angle)*12);
      const heightAbove=roofY+(wideShot?1.3:2.3)+Math.sin(angle*1.5)*.7;
      sleigh.scale.setScalar(1);
      sleigh.position.set(x,heightAbove,z);
      sleigh.rotation.set(.045,landmarkShot?-1.25:Math.atan2(Math.sin(angle)*10,-Math.cos(angle)*12),-.24);
      const camAngle=landmarkShot ? 1.05+elapsed*.075 : angle-.39;
      camera.position.set(roofX+Math.cos(camAngle)*19,roofY+(landmark?.framing==='site-plan'?24:wideShot?9:3.75),roofZ+Math.sin(camAngle)*21);
      if(city){
        lightClock.value=seconds;
        const glide=smoothstep(progress,0,1);
        camera.position.set(roofX+style.angle*(1-2*glide),roofY+lerp(8,2.5,glide),roofZ+lerp(24,15,glide));
        if(city==='guangzhou') camera.lookAt(roofX-.4,roofY+7.7,roofZ-26);
        else if(fittedModel) camera.lookAt(roofX,roofY+6,roofZ-26);
        else camera.lookAt(roofX-.9,roofY+6,roofZ-26);
        sleigh.position.set(roofX+lerp(-5,4,progress),roofY+1.75+Math.sin(progress*5)*.65,roofZ+3);
        sleigh.rotation.y=-1.55;
      } else if(facadeShot){
        camera.position.set(roofX+lerp(-5,2,Math.min(1,progress)),roofY+10,roofZ+24);
        camera.lookAt(roofX-7,roofY+1.4,roofZ-12);
      } else if(wideShot) camera.lookAt(roofX-1,roofY+1.4,roofZ-13);
      else if(landmarkShot) camera.lookAt(roofX+1,roofY+1.4,roofZ-7);
      else camera.lookAt(x-Math.sin(angle)*2.2,heightAbove-1.6,z+Math.cos(angle)*2.2);
      parcel.visible=false;
    } else if(state.roof){
      camera.position.set(roofX-.16,roofY+5.3,roofZ+3.65);
      camera.lookAt(roofX,roofY-.42,roofZ);
      const drop=state.dropped?Math.min(1,elapsed/1.25):0;
      parcel.visible=drop<.99;
      parcel.position.set(roofX+.74*(1-drop),roofY+2.9-2.93*drop*drop,roofZ+1.88*(1-drop));
      parcel.rotation.set(-.2+drop*.55,drop*2.7,.15);
      parcel.scale.setScalar(.75-drop*.35);
    } else {
      const approach=state.approach?smoothstep(elapsed,.42,4.4):0;
      const arc=Math.sin(approach*Math.PI);
      camera.position.set(lerp(1.2,4.5,approach)-arc*4.5,lerp(7.4,5.0,approach)+arc*5,lerp(-79,-91.5,approach));
      camera.lookAt(lerp(3.1,3.0,approach),lerp(6.65,height(4,-98)+2.1,approach),-97.0);
      camera.rotateZ(arc*.08);
      parcel.visible=false;
    }
    snow.position.set(camera.position.x,camera.position.y-(elapsed*.84%3),camera.position.z);
    snow.rotation.y=Math.atan2(camera.position.x-roofX,camera.position.z-roofZ);
    snow.material.opacity=state.village?.92:.56;
    sky.position.copy(camera.position);
    renderer.render(scene,camera);
  }
  return {draw,dispose(){
    observer.disconnect();
    const geometries=new Set(),materials=new Set();
    scene.traverse(object=>{
      if(object.isInstancedMesh) object.dispose();
      if(object.geometry) geometries.add(object.geometry);
      if(Array.isArray(object.material)) object.material.forEach(paint=>materials.add(paint));
      else if(object.material) materials.add(object.material);
    });
    geometries.forEach(geometry=>geometry.dispose());
    materials.forEach(paint=>{paint.map?.dispose();paint.dispose();});
    smokeMap.dispose();
    try { renderer.forceContextLoss(); } catch {}
    renderer.dispose();
    canvas.remove();
  }};
}

export function createRoom(host,signature,variant) {
  const canvas=document.createElement('canvas');
  const renderer=makeRenderer(canvas);
  if(!renderer) return null;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.setClearColor(0x101b26);
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(42,1,.1,50);
  scene.add(new T.HemisphereLight(0x7799c9,0xae735b,1.7));
  const hearth=new T.PointLight(0xffbb76,76,22,1.85);
  hearth.position.set(-2.5,1.8,-1.1);
  scene.add(hearth);
  const treeLight=new T.PointLight(0xffa55b,36,15,1.8);
  treeLight.position.set(2.25,2.6,-1);
  scene.add(treeLight);
  const moon=new T.DirectionalLight(0x81aaff,1.0);
  moon.position.set(-5,8,-4);
  scene.add(moon);

  const floor=material(0x604339);
  const floorTones=[0x5a403a,0x6b493c,0x734e3e,0x573d37].map(color=>material(color));
  for(let i=0;i<17;i++){
    mesh(scene,box,floorTones[i%4],(i-8)*.79,-.16,-.7,.778,.27,16);
  }
  const wall=material(0x294450);
  const timber=material(0x60483f);
  mesh(scene,box,wall,0,5.82,-5.25,14,3.5,.22);
  mesh(scene,box,wall,0,.77,-5.25,14,1.54,.22);
  mesh(scene,box,wall,-4.56,2.82,-5.25,4.9,2.66,.22);
  mesh(scene,box,wall,3.2,2.82,-5.25,7.6,2.66,.22);
  mesh(scene,box,floor,0,.14,-5.06,14,.22,.18);
  const panel=material(0x30424b), trim=material(0x465354);
  for(let i=0;i<13;i++){
    const x=(i-6)*.85;
    mesh(scene,box,panel,x,.60,-5.10,.78,.80,.09);
    mesh(scene,box,trim,x+ .39,.60,-5.03,.026,.80,.036);
  }
  mesh(scene,box,trim,0,1.02,-5.00,13.8,.055,.14);
  for(const x of [-2.15,-1.38,-.61]) mesh(scene,box,timber,x,2.8,-5.07,.09,2.67,.15);
  for(const y of [1.48,2.80,4.13]) mesh(scene,box,timber,-1.38,y,-5.07,1.65,.10,.16);
  mesh(scene,box,timber,-1.38,1.44,-4.99,1.79,.12,.29);
  mesh(scene,box,new T.MeshBasicMaterial({color:0x172945}),-1.38,2.83,-5.65,2.8,3.5,.1);
  const outdoorSnow=new T.MeshBasicMaterial({color:0x60789e});
  mesh(scene,box,outdoorSnow,-1.39,1.72,-5.53,2.5,.36,.05).rotation.z=.08;
  const outdoorFir=new T.MeshBasicMaterial({color:0x243653});
  for(let i=0;i<5;i++){
    const x=-2.20+i*.37,h=.34+(i*7%5)*.19;
    for(let tier=0;tier<3;tier++){
      mesh(scene,cone,outdoorFir,x,1.87+h*.23+tier*h*.18,-5.48,.26-tier*.044,h*.46,.036);
    }
  }

  const random=seedRandom(32421);
  const snowData=Array.from({length:180},()=>({
    x:random(), y:random(), speed:.21+random()*.39, size:.010+random()*.023
  }));
  const windowSnow=new T.InstancedMesh(oval,new T.MeshBasicMaterial({color:0xe4efff}),snowData.length);
  windowSnow.frustumCulled=false;
  scene.add(windowSnow);
  const flakeMatrix=new T.Matrix4();
  const frost=new T.MeshBasicMaterial({color:0xc4dbf2});
  for(let i=0;i<39;i++){
    const x=-2.14+i*.039, edge=Math.pow(Math.abs(i-19)/19,2);
    mesh(scene,oval,frost,x,1.53+edge*.23+random()*.052,-5.16,.067,.058+edge*.09,.035);
    if(i<9 || i>29) mesh(scene,oval,frost,x,4.08-random()*.09,-5.15,.065,.065,.031);
  }
  for(const side of [-1,1]){
    for(let i=0;i<12;i++) mesh(scene,oval,frost,-1.38+side*(.73+random()*.027),
      1.59+i*.053,-5.14,.053+random()*.036,.070,.031);
  }
  const curtain=material(0x624143);
  line(scene,[v(-2.52,4.24,-4.86),v(-.28,4.24,-4.86)],timber,.045);
  for(const side of [-1,1]){
    for(let n=0;n<7;n++){
      const x=-1.38+side*(.83+n*.047);
      const fold=mesh(scene,oval,curtain,x,2.86,-4.91+(n%2)*.05,.055,1.29,.078);
      fold.rotation.z=side*.053;
    }
  }
  const needles=firShape();
  const greens=[0x1a3b39,0x294d43,0x22483f].map(color=>material(color,{side:T.DoubleSide,flatShading:true}));
  const ruby=material(0x9f353a,{metalness:.26,roughness:.38});
  const brass=material(0xd19457,{metalness:.32,roughness:.42});
  const lit=new T.MeshBasicMaterial({color:0xffcf91});
  const ornaments=new T.Group();
  const treeX=1.30,treeZ=-3.80;
  mesh(scene,segment,timber,treeX,.51,treeZ,.21,1,.21);
  for(let tier=0;tier<7;tier++){
    const y=.48+tier*.50;
    const width=1.38-tier*.185;
    const bough=mesh(scene,needles,greens[tier%3],treeX,y,treeZ,width,1.05,width);
    bough.rotation.y=tier*.48;
    for(let j=0;j<9;j++){
      const angle=(j/9)*Math.PI*2+tier*.63;
      const radius=width*(.84+random()*.13);
      const x=treeX+radius*Math.cos(angle),z=treeZ+radius*Math.sin(angle);
      mesh(ornaments,oval,lit,x,y+.11+random()*.20,z,.037,.037,.037);
      if(j%3===0) mesh(scene,oval,j%2?ruby:brass,x,y+.04,z,.099,.108,.099);
    }
    const garlandPoints=[];
    for(let i=0;i<=30;i++){
      const a=i/30*2*Math.PI;
      const r=width*.87;
      garlandPoints.push(v(treeX+r*Math.cos(a),y+.16-.09*Math.cos(3*a),treeZ+r*Math.sin(a)));
    }
    line(scene,garlandPoints,brass,.014);
  }
  scene.add(ornaments);
  const top=new T.Shape();
  for(let i=0;i<8;i++){
    const angle=Math.PI/2+i*Math.PI/4;
    const r=i%2?.10:.32;
    const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
    if(i===0) top.moveTo(x,y); else top.lineTo(x,y);
  }
  top.closePath();
  const starPaint=new T.MeshBasicMaterial({color:0xffcd80});
  const star=mesh(scene,new T.ExtrudeGeometry(top,{depth:.075,bevelEnabled:false}),starPaint,treeX,4.32,treeZ);
  const starHalo=new T.Sprite(new T.SpriteMaterial({map:softParticle(),color:0xffbb52,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  starHalo.position.set(treeX,4.32,treeZ+.13);
  scene.add(starHalo);

  const stone=material(0x35414d),dark=material(0x211e27);
  const fx=-2.42;
  mesh(scene,box,stone,fx,.13,-2.84,2.16,.23,1.03);
  mesh(scene,box,stone,fx-.73,.97,-3.18,.50,1.7,.74);
  mesh(scene,box,stone,fx+.73,.97,-3.18,.50,1.7,.74);
  mesh(scene,box,stone,fx,1.82,-3.18,2.02,.36,.77);
  mesh(scene,box,timber,fx,2.08,-3.09,2.13,.17,.92);
  mesh(scene,box,dark,fx,.88,-3.45,1.02,1.40,.10);
  const stoneTones=[0x525050,0x433f43,0x62534e,0x4b4748,0x584745].map(color=>material(color));
  for(let row=0;row<8;row++){
    const y=.30+row*.222;
    for(let col=0;col<6;col++){
      const x=fx+(col-2.5)*.315+(row%2?.043:-.043);
      if(row<6 && col>0 && col<5) continue;
      mesh(scene,box,stoneTones[(row*13+col*7)%5],x,y,-2.802,.298,.194,.09);
    }
  }
  const sockColors=[0xa84d48,0x3a695f,0xa84d48].map(color=>material(color));
  for(let i=0;i<3;i++){
    const x=fx+(i-1)*.51;
    mesh(scene,oval,sockColors[i],x,1.83,-2.56,.14,.25,.043).rotation.z=.14;
    mesh(scene,oval,sockColors[i],x+.075,1.66,-2.56,.17,.102,.045).rotation.z=.15;
    mesh(scene,box,material(0xddc6a3),x-.022,1.99,-2.55,.233,.088,.091).rotation.z=.14;
  }
  const evergreen=material(0x233b32);
  const wreath=new T.TorusGeometry(.49,.105,9,30);
  mesh(scene,wreath,evergreen,fx-.22,3.22,-4.96);
  for(let i=0;i<32;i++){
    const a=i*2.39996,r=.42+random()*.13;
    const leaf=mesh(scene,oval,i%8===0?ruby:evergreen,fx-.22+Math.cos(a)*r,3.22+Math.sin(a)*r,-4.84,
      .073,.145,.06);
    leaf.rotation.z=a;
  }
  const candles=material(0xf1cfaa);
  for(const x of [fx-.77,fx-.59,fx+.75]){
    mesh(scene,segment,candles,x,2.22,-2.83,.085,.28,.085);
    mesh(scene,oval,lit,x,2.40,-2.83,.029,.057,.029);
  }
  for(let i=0;i<27;i++){
    const x=fx-1.0+i*.076;
    const y=2.13-.17*Math.sin(i/26*Math.PI);
    mesh(scene,oval,evergreen,x,y,-2.61,.13,.083,.08).rotation.z=(i%2-.5)*.65;
    if(i%4===0) mesh(scene,oval,lit,x,y+.018,-2.52,.021,.021,.021);
  }
  for(let i=0;i<4;i++){
    const x=.29+i*.54, y=.16+(i%2)*.04, z=-2.75-(i%2)*.43;
    const gift=new T.Group();
    gift.position.set(x,y,z); gift.rotation.y=i*.35;
    scene.add(gift);
    mesh(gift,box,i%2?ruby:evergreen,0,0,0,.43,.31,.41);
    mesh(gift,box,brass,0,0,0,.081,.321,.425);
    mesh(gift,box,brass,0,0,0,.441,.322,.082);
  }
  const flameMaterial=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:{value:0},flare:{value:0}},
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec2 st; uniform float time; uniform float flare;
      void main(){
        vec2 p=st;
        float heat=0.;
        for(int i=0;i<4;i++){
          float f=float(i), phase=time*(1.7+f*.31)+f*2.43;
          float height=(.43+f*.074)+.17*sin(phase)+.09*sin(phase*2.13)+flare*.17;
          float x=.42+(f-1.5)*.115+.075*sin(phase-p.y*9.)+.053*sin(p.y*20.+phase)*p.y;
          float w=max(.01,.24*(1.-p.y/max(.05,height)))*(1.+.27*sin(p.y*13.+phase));
          float shape=exp(-pow(abs(p.x-x)/w,2.))*(1.-smoothstep(height*.64,height,p.y));
          heat+=shape*(.41+.17*sin(phase*1.81));
        }
        float base=smoothstep(.04,.16,p.y);
        float alpha=smoothstep(.11,.61,heat)*base;
        vec3 color=mix(vec3(1.,.81,.40),vec3(1.,.17,.025),clamp(p.y*1.57+.03,0.,1.));
        gl_FragColor=vec4(color,alpha*.85);
      }`
  });
  mesh(scene,new T.PlaneGeometry(1,1),flameMaterial,fx,.84,-2.87,1.24,1.42,1);
  const emberPaint=new T.MeshBasicMaterial({color:0xdb5823});
  const coalPaint=material(0x261819);
  for(let i=0;i<18;i++){
    const x=fx+(random()-.5)*.93,z=-2.61-random()*.19;
    mesh(scene,oval,i%3===0?emberPaint:coalPaint,x,.245+random()*.04,z,.054+random()*.065,.028,.052);
  }
  const sparksData=Array.from({length:22},()=>[random(),random(),random()]);
  const sparksGeometry=new T.BufferGeometry();
  const sparkPositions=new Float32Array(sparksData.length*3);
  const sparkAttr=new T.BufferAttribute(sparkPositions,3);
  sparksGeometry.setAttribute('position',sparkAttr);
  const sparks=new T.Points(sparksGeometry,new T.PointsMaterial({
    color:0xffa454,size:.048,map:softParticle(),transparent:true,opacity:.87,blending:T.AdditiveBlending,depthWrite:false
  }));
  sparks.frustumCulled=false;
  scene.add(sparks);
  const logs=[];
  for(let i=0;i<6;i++){
    const log=mesh(scene,segment,timber,fx+(i%2)*.13-.07,.26+i*.075,-2.69-i*.037,.115,.69,.115);
    log.rotation.set(.18,0,1.23+i*.10);
    log.visible=i<2;
    logs.push(log);
  }
  const woodX=fx+1.46, woodZ=-2.40;
  const bark=material(0x613d2f), cut=material(0xc99660);
  const woodGeometry=new T.CylinderGeometry(.10,.12,.56,8);
  function makeLog(){
    const log=new T.Group();
    log.rotation.x=Math.PI/2;
    mesh(log,woodGeometry,bark,0,0,0);
    mesh(log,segment,cut,0,.288,0,.19,.015,.19);
    mesh(log,segment,timber,0,.298,0,.095,.012,.095);
    scene.add(log);
    return log;
  }
  mesh(scene,box,timber,woodX,.10,woodZ,.79,.16,.73);
  for(let i=0;i<7;i++){
    const log=makeLog();
    log.position.set(woodX+(i%3-1)*.21,.25+Math.floor(i/3)*.17,woodZ+random()*.14);
    log.rotation.z=.10*Math.sin(i);
  }
  const movingLog=makeLog();
  movingLog.visible=false;
  let addedAt=-Infinity;
  let newLog;

  const rug=material(0x744747);
  mesh(scene,box,rug,0,-.007,-.18,3.56,.046,3.04);
  const rugEdge=material(0xa77560);
  for(const side of [-1,1]){
    mesh(scene,box,rugEdge,side*1.63,.018,-.18,.034,.013,2.84);
    mesh(scene,box,rugEdge,0,.018,-.18+side*1.38,3.28,.013,.034);
  }
  const parcel=makeParcel(scene,signature);
  parcel.position.set(.28,.32,.44);
  const lid=new T.Group();
  lid.position.set(.28,.585,.44);
  scene.add(lid);
  mesh(lid,box,material(0xb34543),0,0,0,.755,.105,.646);
  const tie=material(0xedbf81);
  mesh(lid,box,tie,0,.057,0,.115,.015,.662);
  mesh(lid,box,tie,0,.057,0,.766,.015,.115);
  for(const side of [-1,1]){
    const bow=new T.Mesh(new T.TorusGeometry(.145,.030,7,18),tie);
    bow.position.set(side*.136,.108,0);
    bow.rotation.set(-.72,side*.45,side*.20);
    bow.scale.set(1.12,1,1);
    lid.add(bow);
  }
  let letter;
  if(variant==='opened'){
    letter=mesh(scene,box,material(0xf5dabc),.27,.47,.45,.46,.025,.31);
    letter.rotation.set(-.24,-.22,.26);
  }
  let lapCard;
  if(variant==='composer'){
    const wool=material(0x72605d),trousers=material(0x594c4a);
    for(const side of [-1,1]){
      mesh(scene,box,wool,side*1.12,.68,2.60,.36,.45,1.8);
      const leg=mesh(scene,oval,trousers,side*.34,.58,2.44,.58,.40,1.02);
      leg.rotation.y=side*.16;
    }
    // A tartan throw over the right arm, woven from crossing bands.
    const cloth=new T.Group();
    cloth.position.set(.94,.81,2.51);
    cloth.rotation.set(-.20,.09,-.24);
    scene.add(cloth);
    const weave=material(0x612f36);
    const darkWeave=material(0x303a37);
    const goldWeave=material(0x997047);
    mesh(cloth,box,weave,0,0,0,.48,.066,1.18);
    for(let i=0;i<8;i++){
      const z=(i-3.5)*.136;
      mesh(cloth,box,darkWeave,0,.035,z,.48,.009,.044);
      mesh(cloth,box,goldWeave,0,.041,z+.034,.48,.009,.008);
    }
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.102;
      mesh(cloth,box,darkWeave,x,.041,0,.033,.009,1.18);
      mesh(cloth,box,goldWeave,x+.025,.047,0,.008,.009,1.18);
    }
    parcel.position.set(.19,.76,2.10);
    lid.position.set(.19,1.025,2.10);
    lapCard=mesh(scene,box,material(0xf5dabc),-.43,.90,2.22,.44,.035,.52);
    lapCard.rotation.set(-.21,-.18,.15);
    const seal=mesh(scene,oval,ruby,-.43,.929,2.23,.046,.022,.045);
    seal.rotation.x=-.18;
  }

  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktopLayout=matchMedia('(min-width: 900px) and (min-height: 500px)');
  let last=null, started=null;
  const observer=new ResizeObserver(resize);
  function resize(){
    const {clientWidth:w,clientHeight:h}=host;
    if(!w||!h) return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    const hfov=variant==='composer'?37:34;
    const portraitFov=2*Math.atan(Math.tan(T.MathUtils.degToRad(hfov)/2)/camera.aspect)*180/Math.PI;
    camera.fov=desktopLayout.matches?Math.max(variant==='composer'?47:39,portraitFov):portraitFov;
    camera.updateProjectionMatrix();
    if(reduced && last!==null) draw(last);
  }
  observer.observe(host);
  resize();
  canvas.setAttribute('aria-hidden','true');
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();canvas.hidden=true;});
  host.append(canvas);
  function draw(time){
    started??=time;
    last=time;
    const elapsed=reduced?7:(time-started)/1000;
    const pan=reduced?0:.05*Math.sin(elapsed*.65);
    if(variant==='composer'){
      const roomTime=elapsed-3.35;
      const settle=reduced?1:smoothstep(roomTime,0,2.15);
      camera.position.set(lerp(-1.9,.16,settle)+pan,lerp(2.94,2.25,settle),lerp(5.70,desktopLayout.matches?5.20:4.85,settle));
      camera.lookAt(lerp(-1.72,-.48,settle),lerp(2.26,desktopLayout.matches?1.40:1.57,settle),-1.4);
    } else {
      const isArrival=variant==='wrapped' && host.parentElement.classList.contains('mailbox');
      const approach=isArrival?smoothstep(elapsed,0,1.65):1;
      camera.position.set(.36+pan+(1-approach)*.30,2.66+(1-approach)*.29,6.28+(1-approach)*.67);
      camera.lookAt(.23,variant==='opened'?1.83:1.48,-.60);
      if(isArrival){
        const settle=smoothstep(elapsed,.08,.63);
        const bounce=(1-settle)*.26*Math.abs(Math.cos(elapsed*11));
        parcel.position.y=.32+bounce;
        lid.position.y=.585+bounce;
      }
    }
    const flare=Math.max(0,1-(time-addedAt)/4200);
    hearth.intensity=70+9*Math.sin(7*elapsed)+7*Math.sin(4.9*elapsed)+5*Math.sin(13*elapsed)+flare*47;
    const twinkle=.53+.28*Math.sin(elapsed*3.5)+.16*Math.sin(elapsed*6.2);
    starHalo.material.opacity=twinkle*.48;
    starHalo.scale.setScalar(.61+twinkle*.47);
    star.scale.setScalar(.99+twinkle*.03);
    emberPaint.color.setRGB(.68+twinkle*.27,.19+twinkle*.12,.035);
    sparksData.forEach(([offset,drift,speed],i)=>{
      const age=(offset+elapsed*(.30+speed*.43))%1;
      sparkAttr.setXYZ(i,fx+(drift-.5)*(.36+age*.52)+Math.sin(age*7+i)*.06,
        .27+age*(.56+speed*.74+flare*.17),-2.70+speed*.057);
    });
    sparkAttr.needsUpdate=true;
    flameMaterial.uniforms.time.value=elapsed;
    flameMaterial.uniforms.flare.value=flare;
    const toss=smoothstep(time-addedAt,0,690);
    movingLog.visible=!reduced && Number.isFinite(addedAt) && toss<1;
    if(movingLog.visible){
      movingLog.position.set(lerp(woodX,fx,toss),.55+Math.sin(toss*Math.PI)*.69,-2.55-.13*toss);
      movingLog.rotation.z=toss*1.7;
    } else if(newLog) newLog.visible=true;
    snowData.forEach(({x,y,speed,size},i)=>{
      const drift=((x+elapsed*speed*.31)%1);
      flakeMatrix.makeScale(size,size*(1.75+speed*2),size);
      flakeMatrix.setPosition(-2.27+1.82*drift,1.44+2.73*(1-((y+elapsed*speed)%1)),-5.30-i%5*.044);
      windowSnow.setMatrixAt(i,flakeMatrix);
    });
    windowSnow.instanceMatrix.needsUpdate=true;
    if(letter){
      const u=smoothstep(elapsed,.06,.7);
      lid.position.set(lerp(.28,.88,u),lerp(.585,.10,u)+Math.sin(u*Math.PI)*.6,.44+.08*u);
      lid.rotation.set(.12*u,-.26*u,.55*Math.sin(u*Math.PI)+.09*u);
      letter.position.y=lerp(.45,1.28,smoothstep(elapsed,.29,.91));
      letter.rotation.x=lerp(0,-1.2,u);
    }
    renderer.render(scene,camera);
    if(lapCard){
      const project=(point)=>{
        point.project(camera);
        return {x:(point.x+1)/2,y:(1-point.y)/2};
      };
      host.dispatchEvent(new CustomEvent('room-objects',{detail:{
        log:project(v(woodX,.53,woodZ)),write:project(lapCard.position.clone())
      }}));
    }
    if(variant==='wrapped' && host.classList.contains('delivery-scene')){
      const position=parcel.position.clone().add(new T.Vector3(0,.20,0)).project(camera);
      host.dispatchEvent(new CustomEvent('parcel-position',{detail:{
        x:(position.x+1)/2*host.clientWidth/host.parentElement.clientWidth,
        y:(1-position.y)/2*host.clientHeight/host.parentElement.clientHeight
      }}));
    }
  }
  return {
    draw,
    addLog(count){
      if(newLog) newLog.visible=true;
      newLog=logs[2+(count-1)%4];
      addedAt=performance.now();
      if(reduced) draw(addedAt);
    },
    postcard(postage){
      draw(last);
      const card=document.createElement('canvas');
      card.width=720; card.height=960;
      const ctx=card.getContext('2d');
      ctx.fillStyle='#211a22'; ctx.fillRect(0,0,720,960);
      const scale=Math.max(720/canvas.width,700/canvas.height);
      ctx.save(); ctx.beginPath(); ctx.rect(0,0,720,700); ctx.clip();
      ctx.drawImage(canvas,(720-canvas.width*scale)/2,(700-canvas.height*scale)/2,canvas.width*scale,canvas.height*scale);
      ctx.restore();
      const shade=ctx.createLinearGradient(0,550,0,735);
      shade.addColorStop(0,'#211a2200'); shade.addColorStop(1,'#211a22');
      ctx.fillStyle=shade;ctx.fillRect(0,550,720,185);
      ctx.strokeStyle='#d4a76a';ctx.lineWidth=2;ctx.strokeRect(23,23,674,914);
      ctx.strokeStyle='#d4a76a55';ctx.lineWidth=1;ctx.strokeRect(31,31,658,898);
      ctx.save();
      ctx.translate(553,58);
      ctx.rotate(.11);
      ctx.fillStyle='#f4e4c4';ctx.fillRect(0,0,102,116);
      ctx.setLineDash([3,4]);ctx.strokeStyle='#805944';ctx.lineWidth=2;ctx.strokeRect(5,5,92,106);
      ctx.setLineDash([]);ctx.strokeRect(12,12,78,92);
      ctx.fillStyle='#774331';ctx.textAlign='center';ctx.font='30px Georgia';ctx.fillText('★',51,58);
      ctx.font='12px system-ui';ctx.fillText(t('CHRISTMAS POST'),51,85,74);
      ctx.restore();

      const zh=lang()==='zh';
      ctx.textAlign='left';
      ctx.fillStyle='#eebf87';
      ctx.font=zh?'600 16px "Noto Serif SC","PingFang SC",serif':'600 15px system-ui';
      ctx.fillText(t('CHRISTMAS, DELIVERED'),52,756,445);
      ctx.fillStyle='#fff0db';
      ctx.font=zh?'600 40px "Noto Serif SC","Songti SC","PingFang SC",serif':'42px Georgia,serif';
      ctx.fillText(t('Someone remembered you.'),52,814,445);
      ctx.fillStyle='#eebf87';
      ctx.font='18px system-ui';
      if (Number.isInteger(postage) && postage > 0) {
        const km=new Intl.NumberFormat().format(postage);
        ctx.fillText(t('Santa flew {km} km').replace('{km}',km),52,856,445);
      }
      ctx.fillStyle='#d4b89c';ctx.font='16px system-ui';
      ctx.fillText('xmas.staynsharp.com',52,898,445);

      const qr=qrMatrix('https://xmas.staynsharp.com/');
      const qSize=qr.length, mod=5, pad=10, box=qSize*mod+pad*2, qx=524, qy=740;
      ctx.fillStyle='#fff7ea';
      ctx.beginPath(); ctx.roundRect(qx,qy,box,box,8); ctx.fill();
      ctx.strokeStyle='#d4a76a88'; ctx.lineWidth=1; ctx.stroke();
      ctx.fillStyle='#211a22';
      for(let r=0;r<qSize;r++)for(let c=0;c<qSize;c++)if(qr[r][c])ctx.fillRect(qx+pad+c*mod,qy+pad+r*mod,mod,mod);
      ctx.textAlign='center';ctx.fillStyle='#d4b89c';ctx.font='11px system-ui';
      ctx.fillText(t('SCAN TO SEND'),qx+box/2,qy+box+17,box);

      return new Promise(resolve=>card.toBlob(resolve,'image/png'));
    },
    dispose(){
      observer.disconnect();
      const geometries=new Set();
      const materials=new Set();
      scene.traverse(object=>{
        if(object.geometry) geometries.add(object.geometry);
        if(object.material) materials.add(object.material);
      });
      geometries.forEach(geometry=>geometry.dispose());
      materials.forEach(paint=>{paint.map?.dispose();paint.dispose();});
      try { renderer.forceContextLoss(); } catch {}
      renderer.dispose();
      canvas.remove();
    }
  };
}
