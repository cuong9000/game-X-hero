import {tr} from './language.js';
import * as T from 'three';
import {studio} from './hero-surface.js';
import {relic,exhibitLight} from './gear-relic.js';

function release(root:T.Object3D){
  const resources=new Set<T.Material|T.BufferGeometry|T.Texture>();
  root.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return;
    resources.add(mesh.geometry);
    for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
      resources.add(m);
      if(m.map)resources.add(m.map);
    }
  });
  for(const r of resources)r.dispose();
  root.removeFromParent();
}

// One small, demand-rendered view per open inventory. Leave the game's camera alone.
export function showcase(panel:HTMLElement){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  const canvas=renderer.domElement,scene=new T.Scene();
  const env=studio(renderer,scene,.45);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.94;
  const camera=new T.PerspectiveCamera(32,1,.1,30);
  camera.position.set(0,1.6,6.1);camera.lookAt(0,-.21,0);
  const releaseLight=exhibitLight(renderer,scene);
  const gold=new T.MeshStandardMaterial({color:0xc7974d,metalness:.85,roughness:.29});
  const stone=new T.MeshStandardMaterial({color:0x203749,metalness:.55,roughness:.36});
  const glow=new T.MeshBasicMaterial({color:0x77faff});
  function place(shape:T.BufferGeometry,mat:T.Material,y:number){
    const obj=new T.Mesh(shape,mat);obj.position.y=y;scene.add(obj);return obj;
  }
  for(const [radius,y,height,mat] of [[1.23,-1.6,.15,stone],[1.2,-1.5,.055,gold],[1.12,-1.4,.16,stone],[1.1,-1.32,.028,glow],[1.18,-1.26,.09,gold],[1.15,-1.2,.045,stone]] as const)
    place(new T.CylinderGeometry(radius,radius+.018,height,16),mat,y);
  for(const radius of [.74,.8,1.045])
    place(new T.TorusGeometry(radius,.011,6,64),radius===.8?glow:gold,-1.17).rotation.x=Math.PI/2;
  const facet=new T.OctahedronGeometry(.054);
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,d=place(facet,i%4?gold:glow,-1.165);
    d.position.x=.928*Math.sin(a);d.position.z=.928*Math.cos(a);d.rotation.y=a;
    d.scale.set(.55,.38,i%4?1:1.8);
  }
  // Inset rings and a soft contact shadow keep the floating object grounded.
  const disk=new T.CircleGeometry(.76,48);
  const alpha=new Float32Array(disk.getAttribute('position').count*4).fill(1);
  for(let i=3;i<alpha.length;i+=4)alpha[i]=i===3?.91:0;
  disk.setAttribute('color',new T.BufferAttribute(alpha,4));
  place(disk,new T.MeshBasicMaterial({color:0x010817,transparent:true,vertexColors:true,depthWrite:false}),-1.16).rotation.x=-Math.PI/2;
  let item:T.Group|undefined,last='',angle=0;
  function draw(){
    if(!canvas.isConnected)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(2,devicePixelRatio);
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))
      renderer.setSize(w*ratio,h*ratio,false);
    camera.aspect=w/h;camera.zoom=Math.min(.91,camera.aspect*1.36);camera.updateProjectionMatrix();
    if(item)item.rotation.y=angle;
    renderer.render(scene,camera);
  }
  let start=0;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start=e.clientX-angle*70};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle=(e.clientX-start)/70;draw()}};
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    angle=e.key==='Home'?0:angle+(e.key==='ArrowLeft'?-.35:.35);draw();
  };
  canvas.tabIndex=0;
  const resize=new ResizeObserver(draw);resize.observe(canvas);
  const dialog=panel.closest('dialog');
  const observer=new MutationObserver(()=>{if(!panel.isConnected||!dialog?.open)dispose()});
  observer.observe(panel.parentElement!,{childList:true});
  if(dialog)observer.observe(dialog,{attributes:true,attributeFilter:['open']});
  function dispose(){
    observer.disconnect();resize.disconnect();releaseLight();env();release(scene);renderer.dispose();renderer.forceContextLoss();
  }
  return (target:HTMLElement,code:string,label:string,color:string)=>{
    if(code!==last){
      if(item)release(item);
      item=relic(code,color);scene.add(item);angle=-.32;last=code;
    }
    canvas.setAttribute('aria-label',label+tr(' · Kéo hoặc dùng phím trái, phải để xoay',' · Drag or use the left and right arrow keys to rotate'));
    target.replaceChildren(canvas);draw();
  };
}
