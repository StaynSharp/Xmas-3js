import * as T from '../assets/three.module.js';
import { crystal } from '../light/crystal.js';

const canvas = document.querySelector('[data-light-story-canvas]');
const slider = document.querySelector('[data-light-story-range]');
const fallback = document.querySelector('[data-light-story-fallback]');

if (canvas && slider) {
  try {
    const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'high-performance'});
    const camera = new T.OrthographicCamera(-1.08,1.08,1.08,-1.08,.1,10);
    camera.position.z = 3;
    const scene = new T.Scene();
    const heart = Array.from({length:121},(_,i)=>{
      const t=i*Math.PI/60;
      return [16*Math.sin(t)**3,13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2*Math.sin(t)].map(value=>value/20);
    });
    const flake = crystal(T,heart);
    scene.add(flake);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1,rect.width);
      const height = Math.max(1,rect.height);
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1,2));
      renderer.setSize(width,height,false);
      camera.left = -1.08;
      camera.right = 1.08;
      camera.top = 1.08;
      camera.bottom = -1.08;
      camera.updateProjectionMatrix();
      draw();
    };
    const draw = () => {
      const count = Number(slider.value);
      flake.rotation.z = Math.PI/2;
      flake.children.forEach(part=>{
        if(part.geometry?.type === 'IcosahedronGeometry') { part.visible=count>1; return; }
        const vertices = part.geometry?.attributes?.position?.count || 0;
        if (part.geometry?.setDrawRange) part.geometry.setDrawRange(0,Math.round(vertices/6)*count);
        if(part.isPoints) part.material.size=5;
        if(part.isLineSegments && part.material.color?.getHex()===0xffd477) return;
        part.visible=count>1 || part.isPoints;
      });
      renderer.render(scene,camera);
    };
    const animate = now => {
      if(reduced.matches) return;
      flake.rotation.y = Math.sin(now*.00035)*.12;
      renderer.render(scene,camera);
      raf=requestAnimationFrame(animate);
    };
    slider.addEventListener('input',draw);
    window.addEventListener('resize',resize,{passive:true});
    resize();
    draw();
    if(!reduced.matches) raf=requestAnimationFrame(animate);
    if(fallback) fallback.hidden=true;
    window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf); renderer.dispose();},{once:true});
  } catch {
    canvas.hidden=true;
    if(fallback) fallback.hidden=false;
  }
}
