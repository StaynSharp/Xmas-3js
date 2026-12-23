import * as T from './assets/three.module.js';

// An impression of the local settlement profile, not a survey of individual buildings.
// All draws are seeded by the GeoNames ID, including on replay.
export function regional({seed,density,profile,coastal}) {
  const rand=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  const group=new T.Group(), blocks=[], roofs=[];
  const box=(...args)=>blocks.push(args);
  const navy=[0x243351,0x303349,0x203854,0x502f40,0x273047];
  const light=[0xffdb91,0xffbb69,0xffecc2,0xa5dcee];
  const pick=arr=>arr[Math.floor(rand()*arr.length)];
  const snow=0xb9d3ee;
  for(let row=0;row<3;row++){
    let x=-42;
    while(x<42){
      const width=1.1+rand()*2.4;
      x+=width/2;
      const band=profile[Math.min(8,Math.max(0,Math.floor(x/3.5+4.5)))];
      const z=-9+row*5+rand();
      const h=4.5+(2-row)*1.6+(1.5+density*12+band*5)*(.25+rand()*.75)*(1-row*.27);
      const facade=pick(navy), pane=pick(light);
      box(x,h/2,z,width,h,2,facade);
      if(h<10 || (density<.5 && rand()<.8)){
        roofs.push([x,h+.55,z,width*.8,1.35,1.62,snow]);
        box(x+width*.3,h+.8,z-.25,.23,1.2,.3,facade);
      }else{
        box(x,h,z,width+.1,.11,2.1,snow);
        if(rand()<.7){
          box(x,h+.44,z,width*.75,.8,1.6,facade);
          box(x,h+.88,z,width*.75,.08,1.6,pane);
          if(rand()<.35) box(x,h+1.6,z,.045,1.6,.045,pane);
        }
      }
      const n=Math.floor(width/.42);
      for(let j=0;j<n;j++)for(let y=3.4;y<h-.25;y+=.72){
        if(rand()<.51) box(x+width*((j+.5)/n-.5),y,z+1.03,.17,.27,.04,pane);
      }
      x+=width/2+.14+rand()*.64;
    }
  }
  if(coastal){
    box(0,2.1,7,85,.2,9,0x13345c);
    box(0,2.29,2.6,85,.06,.07,0xffda95);
    for(let x=-24;x<24;x+=2.3){
      const glow=pick(light);
      for(let k=0;k<16;k++)box(x+rand()-.5,2.23,3+rand()*7,.1+rand()*.53,.03,.055,glow);
    }
  }
  for(const [parts,geometry] of [[blocks,new T.BoxGeometry()],[roofs,new T.ConeGeometry(1,1,4,1,false,Math.PI/4)]]){
    const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),parts.length);
    const mat=new T.Matrix4();
    parts.forEach(([x,y,z,w,h,d,c],i)=>{
      mesh.setMatrixAt(i,mat.makeScale(w,h,d).setPosition(x,y,z));
      mesh.setColorAt(i,new T.Color(c));
    });
    group.add(mesh);
  }
  return group;
}
