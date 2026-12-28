import {tr} from './language.js';
import * as T from 'three';
import {island} from './mission-island.js';

// Static until the player drags, resizes or changes chapters.
export function preview(target:HTMLElement,build=island,elevation=4){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  const canvas=renderer.domElement;
  target.prepend(canvas);
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label',tr('Xoay mô hình bằng cách kéo hoặc dùng phím trái, phải','Drag or use the left and right arrow keys to rotate the model'));
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,150);
  const sun=new T.DirectionalLight(0xffe5bd,2.7),rim=new T.DirectionalLight(0x88d8ff,2.3);
  sun.position.set(-5,7,4);rim.position.set(4,3,-4);
  scene.add(sun,rim,new T.HemisphereLight(0xe1f7ff,0x8d789c,1.52));
  const pivot=new T.Group();scene.add(pivot);
  let drag=0;
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(2,devicePixelRatio);
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))renderer.setSize(w*ratio,h*ratio,false);
    const scale=Math.max(1,h/w);
    cam.left=-scale*w/h;cam.right=-cam.left;cam.top=scale;cam.bottom=-scale;
    cam.updateProjectionMatrix();
    renderer.render(scene,cam);
  }
  function clear(){
    const resources=new Set<T.BufferGeometry|T.Material>();
    pivot.traverse(o=>{
      if(o instanceof T.Mesh){
        resources.add(o.geometry);
        for(const m of Array.isArray(o.material)?o.material:[o.material])resources.add(m);
      }
    });
    for(const res of resources)res.dispose();
    pivot.clear();
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX-pivot.rotation.y*76};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){pivot.rotation.y=(e.clientX-drag)/76;draw()}};
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    pivot.rotation.y=e.key==='Home'?0:pivot.rotation.y+(e.key==='ArrowLeft'?-.4:.4);draw();
  };
  const resize=new ResizeObserver(draw);resize.observe(target);
  return {
    show(index:number){
      clear();
      const model=build(index);
      cam.position.set(3,elevation,8);cam.lookAt(0,0,0);cam.updateMatrixWorld();
      const bounds=new T.Box3().setFromObject(model,true);
      model.position.sub(bounds.getCenter(new T.Vector3()));
      pivot.rotation.y=0;pivot.scale.setScalar(1);pivot.add(model);pivot.updateMatrixWorld(true);
      const screen=new T.Box3(),v=new T.Vector3();
      model.traverse(o=>{
        if(!(o instanceof T.Mesh))return;
        const transform=new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);
        const pos=o.geometry.getAttribute('position');
        for(let i=0;i<pos.count;i++)screen.expandByPoint(v.fromBufferAttribute(pos,i).applyMatrix4(transform));
      });
      const size=screen.getSize(v),s=1.83/Math.max(size.x,size.y);
      pivot.scale.setScalar(s);
      cam.position.y+=screen.getCenter(v).y*s/.91;
      cam.updateMatrixWorld();draw();
    },
    dispose(){resize.disconnect();clear();renderer.dispose();renderer.forceContextLoss();canvas.remove()}
  };
}
