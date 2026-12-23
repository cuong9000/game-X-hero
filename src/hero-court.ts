import * as T from 'three';
import {studio} from './hero-surface.js';
import {rosterModel} from './roster-model.js';
import type {Id} from './dual.js';
import {palette,roster} from './hero-skills.js';

const tau=Math.PI*2;
function painted(size:number,draw:(ctx:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  draw(canvas.getContext('2d')!);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

// Chipped octagonal blue stone with brass keys at the joints.
function paving(){
  const map=painted(1024,c=>{
    let seed=37;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    c.fillStyle='#07141d';c.fillRect(0,0,1024,1024);
    const tile=new Path2D('M22 2H106L126 22V106L106 126H22L2 106V22Z');
    for(let y=0;y<1024;y+=128)for(let x=0;x<1024;x+=128){
      c.save();c.translate(x,y);
      const g=c.createLinearGradient(4,0,120,128);
      g.addColorStop(0,`hsl(${186+random()*16} 50% ${18+random()*6}%)`);
      g.addColorStop(1,'#102633');
      c.fillStyle=g;c.fill(tile);
      c.lineWidth=2;c.strokeStyle='#5b99a464';c.stroke(tile);
      c.translate(0,3);c.strokeStyle='#061722aa';c.stroke(tile);
      c.clip(tile);
      for(let i=0;i<75;i++){
        c.fillStyle=i%2?'#93cfe209':'#03081010';
        c.beginPath();c.arc(random()*128,random()*128,random()*18,0,tau);c.fill();
      }
      c.restore();
    }
    for(let y=0;y<=1024;y+=128)for(let x=0;x<=1024;x+=128){
      c.save();c.translate(x,y);c.rotate(Math.PI/4);
      c.fillStyle='#2b4850';c.fillRect(-12,-12,24,24);
      c.strokeStyle='#907b48';c.strokeRect(-9,-9,18,18);
      c.fillStyle='#bd9959';c.fillRect(-3,-3,6,6);
      c.restore();
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(8,8);
  map.center.set(.5,.5);map.rotation=.37;
  return map;
}

function sigil(){
  return painted(512,c=>{
    c.translate(256,256);
    const halo=c.createRadialGradient(0,0,0,0,0,256);
    for(const [t,a] of [[0,.12],[.52,.44],[.64,.9],[.72,.26],[1,0]] as const)
      halo.addColorStop(t,`rgba(255,255,255,${a})`);
    c.fillStyle=halo;c.fillRect(-256,-256,512,512);
    c.strokeStyle='white';
    for(const r of [115,137,164,172]){
      c.lineWidth=r===164?5:2;c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
    }
    for(let i=0;i<24;i++){
      c.rotate(tau/24);c.lineWidth=3;
      c.stroke(new Path2D(i%3?'M-8 154L0 142L8 154':'M-14 159L0 200L14 159L0 133Z'));
    }
  });
}

function radiance(){
  return painted(128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#fff');g.addColorStop(.23,'#ffffff99');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
}

function fountain(scene:T.Scene,glow:T.Texture){
  const gold=new T.MeshStandardMaterial({color:0xffc65b,roughness:.38,metalness:.35});
  const stone=new T.MeshStandardMaterial({color:0x344968,metalness:.25});
  const water=new T.MeshStandardMaterial({color:0x135db7,emissive:0x004067,roughness:.28,metalness:.5});
  const foam=new T.MeshBasicMaterial({color:0x8af6ff});
  const shine=new T.MeshBasicMaterial({color:0xfff1a2});
  function piece(geometry:T.BufferGeometry,material:T.Material,y:number){
    const mesh=new T.Mesh(geometry,material);
    mesh.position.y=y;scene.add(mesh);return mesh;
  }
  function tier(r:number,foot:number,y:number,h:number,mat:T.Material){
    return piece(new T.CylinderGeometry(r,foot,h,12),mat,y+h/2);
  }
  tier(2.04,2.19,0,.15,stone);tier(1.96,2.02,.15,.08,gold);
  tier(1.8,1.91,.23,.23,stone);tier(1.89,1.83,.46,.11,gold);
  tier(1.72,1.72,.57,.04,water);
  tier(.63,.92,.61,.32,stone);tier(.75,.65,.93,.12,gold);
  tier(.45,.58,1.05,.71,stone);tier(.84,.43,1.76,.3,gold);
  tier(.56,.56,1.41,.1,gold);
  tier(.8,.8,2.06,.05,water);
  const gem=piece(new T.OctahedronGeometry(.52),new T.MeshStandardMaterial({color:0xffbc2e,emissive:0xb95c06,metalness:.32}),2.99);
  gem.scale.y=1.62;
  const orbit=piece(new T.TorusGeometry(.86,.044,6,48),gold,2.95);
  const inner=piece(new T.TorusGeometry(.71,.023,5,40),shine,2.95);
  const mist=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffca4b,opacity:.55,blending:T.AdditiveBlending,depthWrite:false}));
  mist.position.y=2.8;mist.scale.setScalar(3.5);scene.add(mist);
  const arc=new T.TubeGeometry(new T.QuadraticBezierCurve3(
    new T.Vector3(0,2.05,.48),new T.Vector3(0,2.8,1.32),new T.Vector3(0,.6,1.47)
  ),16,.034,5,false);
  for(let i=0;i<8;i++){
    const a=i*tau/8;
    piece(arc,foam,0).rotation.y=a;
    const spike=piece(new T.OctahedronGeometry(.18),gold,.73);
    spike.position.set(Math.sin(a)*1.78,.73,Math.cos(a)*1.78);spike.scale.y=2.15;
  }
  const ripples=[1.04,1.55].map(r=>{
    const ripple=piece(new T.TorusGeometry(r,.023,4,64),foam,.63);
    ripple.rotation.x=Math.PI/2;
    return ripple;
  });
  const light=new T.PointLight(0x23dfff,4,8);
  light.position.y=3.3;scene.add(light);
  return (t:number)=>{
    ripples.forEach((r,i)=>r.scale.setScalar(1+.067*Math.sin(t*3+i*2)));
    gem.rotation.y=t;gem.position.y=3+.1*Math.sin(2*t);
    orbit.rotation.set(.38,t*.62,.7);
    inner.rotation.set(-.45,-t*.62,.1);
  };
}

export function heroCourt(renderer:T.WebGLRenderer,targets:HTMLButtonElement[]){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,150);
  const releaseStudio=studio(renderer,scene,.56);
  const elevation=.79,foreshortening=Math.sin(elevation);
  camera.position.set(0,60*foreshortening,60*Math.cos(elevation));camera.lookAt(0,0,0);
  scene.add(new T.HemisphereLight(0xe3f5ff,0x9d8094,1.65));
  const key=new T.DirectionalLight(0xffe1b5,2.35),rim=new T.DirectionalLight(0x73cfff,3.2);
  key.position.set(-5,9,4);rim.position.set(0,4,-6);scene.add(key,rim);
  const tile=paving(),runes=sigil(),glow=radiance();
  const plane=new T.PlaneGeometry(1,1);
  const floor=new T.Mesh(plane,new T.MeshBasicMaterial({map:tile}));
  floor.rotation.x=-Math.PI/2;floor.scale.setScalar(96);scene.add(floor);
  const animateWater=fountain(scene,glow);
  const shadow=new T.MeshBasicMaterial({color:0x010711,map:glow,transparent:true,depthWrite:false});
  const actors=roster.map((id,i)=>{
    const base=new T.Group(),model=rosterModel(id,true);
    const shade=new T.Mesh(plane,shadow);
    shade.rotation.x=-Math.PI/2;shade.scale.setScalar(4.4);shade.position.y=.01;
    const ring=new T.Mesh(plane,new T.MeshBasicMaterial({
      map:runes,transparent:true,blending:T.AdditiveBlending,depthWrite:false
    }));
    ring.rotation.x=-Math.PI/2;ring.scale.setScalar(3.88);ring.position.y=.025;
    ring.renderOrder=1;
    const tint=palette[id];
    base.add(shade,ring,model);scene.add(base);
    return {id,base,ring,model,tint,target:targets[i]!};
  });
  // Two concentric rings in projected space. Keep the models undistorted on
  // portrait screens and size hit areas from the nearest neighbour.
  function resize(){
    const w=innerWidth,h=innerHeight;
    const area=targets[0]!.parentElement!.getBoundingClientRect();
    const width=Math.min(area.width,area.height*2.18),height=Math.min(area.height,width*1.55);
    const positions=actors.map((_,i)=>{
      const outer=i<16;
      const theta=tau*(outer?(i+.5)/16:(i-16+.25)/(roster.length-16));
      const edge=width<height?.421:.439;
      return {x:Math.cos(theta)*width*(outer?edge:.248),y:Math.sin(theta)*height*(outer?.4:.214)};
    });
    let spacing=Infinity;
    positions.forEach((p,i)=>positions.slice(i+1).forEach(q=>spacing=Math.min(spacing,Math.hypot(p.x-q.x,p.y-q.y))));
    const scale=Math.min(spacing/2.43,width*.054,height*.078);
    const cy=area.top+area.height/2+.66*scale;
    camera.left=-w/(2*scale);camera.right=-camera.left;
    camera.top=cy/scale;camera.bottom=(cy-h)/scale;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.65,devicePixelRatio,Math.sqrt(2350000/(w*h))));
    renderer.setSize(w,h,false);
    actors.forEach(({base,target},i)=>{
      const {x,y}=positions[i]!;
      base.position.set(x/scale,0,y/(foreshortening*scale));
      Object.assign(target.style,{left:area.width/2+x+'px',top:area.height/2+y+'px',
        width:Math.max(43,scale*2.34)+'px',height:Math.max(43,scale*2.38)+'px'});
    });
  }
  function draw(time:number,focus:Id,pair:Id[]){
    animateWater(time);
    actors.forEach(({base,model,ring,id,tint},i)=>{
      const chosen=pair.includes(id),lit=focus===id;
      ring.material.color.setHex(chosen?0xffbb28:lit?0x57ffea:tint);
      ring.material.opacity=chosen||lit?1:.74+.12*Math.sin(time*2+i);
      ring.rotation.z=time*.19+i;
      model.rotation.y=-Math.sign(base.position.x)*.33+.11*Math.sin(time*1.6+i);
      model.scale.setScalar((lit?1.14:1)+.012*Math.sin(time*3+i));
      model.material.emissive.setHex(lit?0x244340:chosen?0x46290b:0x000000);
    });
    renderer.render(scene,camera);
    renderer.domElement.dataset.draws=String(renderer.info.render.calls);
    renderer.domElement.dataset.triangles=String(renderer.info.render.triangles);
  }
  function dispose(){
    releaseStudio();
    const resources=new Set<T.Material | T.BufferGeometry>([plane,shadow]);
    scene.traverse(o=>{
      if(o instanceof T.Mesh)resources.add(o.geometry);
      if(o instanceof T.Mesh||o instanceof T.Sprite)resources.add(o.material);
    });
    for(const r of resources)r.dispose();
    tile.dispose();runes.dispose();glow.dispose();scene.clear();
  }
  return {resize,draw,dispose};
}
