import * as T from './assets/three.module.js';

const marble = new T.MeshStandardMaterial({ color: 0xfff3df, emissive: 0x79746a });
const shadow = new T.MeshBasicMaterial({ color: 0x263041 });
const trim = new T.MeshBasicMaterial({ color: 0xffdf98 });
const cube = new T.BoxGeometry();
function put(g, geometry, material, x, y, z) {
  const part = new T.Mesh(geometry, material);
  part.position.set(x, y, z);
  g.add(part);
  return part;
}
function slab(g, x, y, z, w, h, d, material = marble) {
  const part = put(g, cube, material, x, y, z);
  part.scale.set(w, h, d);
  return part;
}
function column(g, x, y, z, r, h, material = marble, ratio = 1) {
  return put(g, new T.CylinderGeometry(r * ratio, r, h, 32), material, x, y + h / 2, z);
}
function pisa(g) {
  const tower = new T.Group();
  g.add(tower);
  tower.rotation.z = -0.096;
  tower.position.x = -1;
  column(tower, 0, 0, 0, 2.42, 18.4, shadow);
  for (let i = 0; i < 8; i++) {
    const y = 2 + i * 2.06,
      r = i === 7 ? 1.86 : 2.96;
    if (i === 7) column(tower, 0, y, 0, 1.62, 2.25, shadow);
    column(tower, 0, y, 0, r + 0.12, 0.28);
    column(tower, 0, y-.09, 0, r+.08,.09,shadow);
    column(tower, 0, y + 0.28, 0, r, 0.085, trim);
    for (let j = 0; j < 20; j++) {
      const a = (j * Math.PI) / 10;
      const x = Math.sin(a) * r,
        z = Math.cos(a) * r;
      column(tower, x, y + 0.33, z, 0.085, 1.33);
      const arch = put(
        tower,
        new T.TorusGeometry(r * 0.156, 0.095, 4, 10, Math.PI),
        marble,
        Math.sin(a + Math.PI / 20) * r,
        y + 1.6,
        Math.cos(a + Math.PI / 20) * r,
      );
      arch.rotation.y = a + Math.PI / 20;
    }
  }
  column(tower, 0, 18.45, 0, 2.05, 0.35);
  column(tower, 0, 18.8, 0, 0.045, 2.1, trim);
  slab(tower, 0.54, 20.52, 0, 1, 0.68, 0.08, new T.MeshBasicMaterial({ color: 0xb63539 }));
  column(g, 0, 0, 0, 3.3, 3);
}
function rio(g) {
  const green = new T.MeshStandardMaterial({ color: 0x27514b, emissive: 0x112935 });
  put(g, new T.SphereGeometry(1, 24, 16), green, 0, -1, 0).scale.set(7, 10, 5);
  slab(g, 0, 9, 0, 4, 2, 3, shadow);
  // Pleated mantle with a V collar and sleeves that fall below each elbow.
  const fold=new T.MeshStandardMaterial({color:0x93adb2,emissive:0x324450,side:T.DoubleSide});
  const robe=new T.MeshStandardMaterial({color:0xffedd1,emissive:0x53565e,side:T.DoubleSide});
  function facet(points,paint){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    geo.computeVertexNormals();
    put(g,geo,paint,0,0,0);
  }
  column(g,0,10,0,2.05,8.4,robe,.65);
  for(let j=-5;j<5;j++){
    const foot=k=>[k*.44,10,1.8-.039*k*k+(k%2===0?.28:0)];
    const neck=k=>[k*.29,18.7,1.16-.018*k*k];
    facet([foot(j),foot(j+1),neck(j),neck(j),foot(j+1),neck(j+1)],j%2?robe:fold);
  }
  for(const s of [-1,1]){
    const a=[0,18.74,1.2], b=[s*6.84,18.4,.35], c=[s*6.84,17.94,.32],
      d=[s*3.28,16.85,.7], e=[s*1.4,15.1,1.14];
    facet([a,b,c,a,c,d,a,d,e],robe);
    facet([e,d,c],fold);
    facet([[0,16.84,1.65],[s*1.45,18.6,1.34],[0,18.35,1.52]],fold);
    slab(g,s*7.4,18.16,.3,1.18,.32,.48);
    slab(g,s*1.09,18.82,.1,.84,.43,.87,robe).rotation.z=-s*.37;
  }
  column(g,0,18.42,0,.49,.85,robe);
  put(g,new T.SphereGeometry(.76,12,10),fold,0,19.82,0).scale.set(1,1.32,.9);
  put(g,new T.SphereGeometry(.61,12,10),marble,0,19.71,.34).scale.set(.9,1.24,.82);
  slab(g,0,19.24,.71,.63,.55,.22,fold);
}
function agra(g) {
  slab(g, 0, 4, 0, 17, 8, 5);
  slab(g, 0, 10, 0, 11, 6, 4);
  slab(g, 0, 11, 2.1, 4.6, 7, 0.3);
  for (const x of [-4.4, -2.95, 0, 2.95, 4.4]) {
    const w = x === 0 ? 3.42 : 0.91,
      h = x === 0 ? 4.3 : 3.1;
    slab(g, x, 8 + h / 2, 2.32, w, h, 0.12, shadow);
    put(g, new T.SphereGeometry(w * 0.5, 18, 12), shadow, x, 8 + h, 2.32).scale.z = 0.08;
  }
  for (const x of [-7.5, 7.5, -5.99, 5.99]) {
    const z = Math.abs(x) > 7 ? 2 : -3;
    column(g, x, 7, z, 0.46, 8, marble, 0.62);
    for (const y of [9, 12, 15]) column(g, x, y, z, 0.55, 0.16, trim);
    column(g, x, 15.16, z, 0.43, 1, shadow);
    column(g, x, 16.16, z, 0.58, 0.81, marble, 0.04);
  }
  for(const x of [-2.15,2.15]){
    slab(g,x,11.3,2.39,.09,6.5,.1,trim);
    column(g,x,14.45,2.39,.13,1.25,trim,.08);
  }
  for (const x of [-4, 0, 4]) {
    const r = x === 0 ? 3.12 : 1.04;
    column(g, x, 13, 0, r * 0.82, 1.8);
    const curve = [
      [0.8, 0],
      [1, 0.37],
      [0.97, 0.76],
      [0.79, 1.08],
      [0.42, 1.36],
      [0, 1.83],
    ];
    put(
      g,
      new T.LatheGeometry(
        curve.map(([a, b]) => new T.Vector2(a * r, b * r)),
        32,
      ),
      marble,
      x,
      14.75,
      0,
    );
    column(g, x, 14.75 + 1.64 * r, 0, 0.09, 1.6, trim);
  }
}
function giza(g) {
  const sand = new T.MeshStandardMaterial({ color: 0xffc985, emissive: 0x85502a, flatShading: true });
  slab(g, 0, 3, 0, 48, 6, 10, sand);
  for (const [x, h, z] of [
    [-6, 9, 1],
    [1.65, 13, -4],
    [8, 6, 2],
  ]) {
    const pyramid = put(g, new T.ConeGeometry(h * 1.09, h, 4), sand, x, 6 + h / 2, z);
    pyramid.rotation.y = 0.29;
    // A few fine masonry courses following each face, under warm raking light.
    for(let j=1;j<13;j++){
      const tier=put(g,new T.CylinderGeometry(h*1.09*(1-j/13),h*1.09*(1-j/13)+.04,.042,4),trim,x,6+h*j/13,z);
      tier.rotation.y=.29;
    }
  }
}
export function monuments(city) {
  const group = new T.Group();
  ({ pisa, agra, rio, giza })[city](group);
  return group;
}
