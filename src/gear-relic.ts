import * as T from 'three';
import {armory} from './gear-armory.js';
import {jewels} from './gear-jewels.js';
import {orb} from './gear-orbs.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Inventory exhibit in local space. The viewer owns its meshes and materials. */
function supplies(code:string,color:string) {
  const root=new T.Group();
  const pi=Math.PI;
  const metal=(color:T.ColorRepresentation,metalness=.74,roughness=.28,glow=0)=>
    new T.MeshStandardMaterial({color,metalness,roughness,emissive:color,emissiveIntensity:glow});
  const gold=metal(0xffbb52,.72,.29,.085),edge=metal(0xffebaa,.66,.22,.12);
  const bronze=metal(0x834923),ink=metal(0x08213b,.36,.43);
  const enamel=metal(color,.34,.21,.19),light=metal(0x6cfaff,.18,.15,1.05);
  const crystal=metal(0x12bbee,.3,.16,.45);
  function add(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0,rz=0,rx=0){
    g.rotateX(rx).rotateZ(rz).translate(x,y,z);
    root.add(new T.Mesh(g,m));
  }
  function tube(m:T.Material,r:number,h:number,x:number,y:number,z:number,rz=0,rx=0){
    add(new T.CylinderGeometry(r,r,h,32),m,x,y,z,rz,rx);
  }
  function ring(m:T.Material,r:number,thick:number,x:number,y:number,z:number,rx=0){
    add(new T.TorusGeometry(r,thick,8,48),m,x,y,z,0,rx);
  }
  function gem(m:T.Material,x:number,y:number,z:number,w:number,h=w){
    add(new T.OctahedronGeometry(1).scale(w,h,w*.75),m,x,y,z);
  }
  const paper=metal(0xe3bc7d,.03,.81);
  const inset=metal(color,.19,.135,.18);
  function star(points:number,r:number,y:number,z:number){
    const shape=new T.Shape();
    for(let i=0;i<points*2;i++){
      const a=i*pi/points,d=i%2?r*.51:r;
      shape.lineTo(Math.sin(a)*d,Math.cos(a)*d);
    }
    shape.closePath();
    add(new T.ExtrudeGeometry(shape,{depth:.025,bevelSize:.009,bevelThickness:.01}),edge,0,y,z);
    gem(inset,0,y,z+.035,r*.46);
  }
  if(code==='stwp'){
    // Bound vellum, twin spindles with enamel collars and crystal finials.
    const page=new T.Shape();
    page.moveTo(-.71,-.54);page.lineTo(-.71,.54);
    page.bezierCurveTo(-.71,.69,-.84,.78,-.84,.58);
    page.lineTo(-.82,.58);page.bezierCurveTo(-.82,.69,-.69,.67,-.69,.54);
    page.lineTo(-.69,-.54);page.bezierCurveTo(-.69,-.67,-.82,-.69,-.82,-.58);
    page.lineTo(-.84,-.58);page.bezierCurveTo(-.84,-.78,-.71,-.69,-.71,-.54);
    const sheet=new T.ExtrudeGeometry(page,{depth:1.18,bevelEnabled:false});
    sheet.translate(.78,0,-.59).rotateY(-pi/2);
    add(sheet,paper);
    for(let i=0;i<7;i++)for(const s of [-1,1]){
      const y=(i-3)*.125;
      add(new T.BoxGeometry(.095,.014,.012),bronze,s*.434,y,.084);
      for(const t of [-1,1])gem(gold,t*.444,y+.046,.087,.013);
    }
    for(const s of [-1,1]){
      const y=s*.695;
      tube(bronze,.134,1.68,0,y,0,pi/2);
      tube(gold,.155,1.22,0,y,0,pi/2);
      tube(edge,.16,.12,0,y,0,pi/2);
      for(const t of [-1,1]){
        tube(edge,.181,.052,t*.612,y,0,pi/2);
        tube(ink,.163,.105,t*.681,y,0,pi/2);
        tube(gold,.188,.067,t*.767,y,0,pi/2);
        gem(crystal,t*.855,y,0,.113);
        gem(edge,t*.432,s*.421,.088,.054,.071);
      }
      add(new T.BoxGeometry(.034,1.14,.033),edge,s*.547,0,.075);
      add(new T.BoxGeometry(.011,1.14,.014),gold,s*.49,0,.081);
      add(new T.BoxGeometry(.69,.014,.01),edge,0,s*.469,.082);
    }
    tube(enamel,.356,.043,0,0,.083,0,pi/2);
    ring(gold,.36,.022,0,0,.103);
    ring(crystal,.296,.01,0,0,.112);
    for(const s of [-1,1])add(new T.BoxGeometry(.285,.068,.044),edge,s*.093,.111,.134,-s*.744);
    add(new T.BoxGeometry(.058,.116,.038),edge,.115,.111,.134);
    add(new T.BoxGeometry(.264,.189,.05),edge,0,-.047,.136);
    add(new T.BoxGeometry(.083,.124,.038),ink,0,-.084,.164);
    for(let j=0;j<4;j++)add(new T.BoxGeometry(.61-j*.063,.022,.015),bronze,0,.14-j*.082,-.087);
    for(let i=0;i<12;i++){
      const a=i*pi/6;
      gem(i%3?edge:light,.409*Math.sin(a),.409*Math.cos(a),.099,i%3?.014:.035);
    }
    for(const s of [-1,1])ring(edge,.215,.022,0,0,-.013+s*.016);
    root.rotation.z=-.21;
  }else if(code==='ankh'){
    const loop=new T.TorusGeometry(.313,.085,12,48).scale(.83,1.13,1);
    add(loop,gold,0,.497,0);
    for(const s of [-1,1]){
      add(new T.TorusGeometry(.31,.017,8,48).scale(.83,1.13,1),edge,0,.497,s*.084);
      tube(edge,.183,.063,s*.606,.067,0,pi/2);
      tube(ink,.144,.079,s*.533,.067,0,pi/2);
      gem(crystal,s*.66,.067,0,.119);
    }
    add(new T.CylinderGeometry(.107,.167,.978,8),gold,0,-.381,0);
    tube(gold,.116,1.18,0,.067,0,pi/2);
    tube(edge,.185,.073,0,-.8,0);
    gem(crystal,0,-.87,0,.117,.16);
    for(const s of [-1,1]){
      gem(ink,0,.067,s*.094,.278,.288);
      gem(edge,0,.067,s*.16,.213,.223);
      gem(crystal,0,.067,s*.227,.164,.174);
      gem(light,0,.067,s*.31,.081,.103);
      gem(ink,0,-.488,s*.135,.059,.212);
    }
  }else if(['pghe','pgma','pams','pnvu','I002'].includes(code)){
    const profile=[[0,-.776],[.34,-.776],[.51,-.633],[.619,-.394],[.633,-.16],[.565,.065],
      [.441,.22],[.235,.354],[.179,.451],[.179,.718],[0,.718]];
    const glass=new T.MeshPhysicalMaterial({color,roughness:.14,metalness:.13,clearcoat:1,clearcoatRoughness:.06,emissive:color,emissiveIntensity:.35});
    const w=code==='pgma'?.78:code==='pnvu'?1.08:1;
    const sides=code==='pams'?8:code==='I002'?12:48;
    add(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),sides),glass);
    root.scale.x=w;
    for(let i=0;i<12;i++){
      const a=i*pi/6;
      gem(edge,Math.sin(a)*.488,-.628,Math.cos(a)*.488,.051,.12);
      if(code==='I002'||code==='pnvu')gem(crystal,Math.sin(a)*.203,.855,Math.cos(a)*.203,.055,.12);
    }
    for(const [y,r,h,m] of [[-.764,.414,.117,gold],[-.701,.451,.04,edge],[.431,.251,.11,gold],
      [.487,.252,.036,edge],[.569,.222,.119,ink],[.697,.268,.139,gold],[.754,.277,.04,edge]] as const){
      tube(m,r,h,0,y,0);
    }
    add(new T.CylinderGeometry(.18,.156,.193,16),bronze,0,.842,0);
    ring(edge,.588,.017,0,.004,0,pi/2);
    ring(gold,.581,.034,0,-.487,0,pi/2);
    for(const s of [-1,1]){
      add(new T.TorusGeometry(.616,.034,8,44).scale(.99,.96,1),gold,0,-.211,0,s*.31,pi*.32);
      gem(edge,s*.225,.627,0,.082);
    }
    tube(ink,.296,.058,0,-.23,.616,0,pi/2);
    ring(gold,.311,.036,0,-.23,.634);
    if(code==='pghe'){
      for(const a of [0,pi/2])add(new T.BoxGeometry(.099,.424,.05),edge,0,-.23,.672,a);
    }else if(code==='pgma'){
      gem(light,0,-.23,.677,.146,.232);
    }else star(code==='pams'?5:code==='I002'?4:8,.228,-.23,.66);
  }else if(['tpow','I00C','tkno'].includes(code)){
    for(let i=0;i<20;i++)add(new T.BoxGeometry(1.288+.014*Math.sin(i*34),1.63,.016),i%4?paper:bronze,0,0,(i-9.5)*.0167);
    for(const s of [-1,1]){
      add(new T.BoxGeometry(1.41,1.74,.075),enamel,0,0,s*.205);
      for(const t of [-1,1]){
        add(new T.BoxGeometry(1.31,.037,.024),gold,0,t*.78,s*.25);
        add(new T.BoxGeometry(.037,1.59,.024),gold,t*.61,0,s*.25);
        gem(gold,t*.59,.76,s*.25,.104);
        gem(gold,t*.59,-.76,s*.25,.104);
      }
    }
    tube(ink,.227,1.74,-.658,0,0);
    for(const y of [-.82,-.67,.67,.82])tube(gold,.24,.061,-.658,y,0);
    ring(gold,.399,.038,0,0,.254);
    star(code==='tkno'?5:code==='tpow'?4:8,.337,0,.274);
    for(const s of [-1,1]){
      for(let j=0;j<5;j++)gem(edge,(j-2)*.147,s*.606,.26,.029,j===2?.091:.046);
      for(const t of [-1,1]){
        add(new T.BoxGeometry(.3,.038,.046),gold,s*.471,t*.603,.26,s*t*.79);
        gem(inset,s*.58,t*.752,.315,.056);
      }
    }
    add(new T.BoxGeometry(.16,.357,.059),ink,.352,-.91,.025);
    gem(edge,.352,-1.088,.025,.08,.076);
    add(new T.BoxGeometry(.14,.288,.48),bronze,.657,0,0);
    gem(edge,.605,0,.26,.093,.132);
    root.rotation.z=-.17;
  }else throw Error('Missing item '+code);
  return root;
}

// Batch rigid accessories by material. Preserve the authored placement of all pieces.
export function relic(code:string,color:string){
  const model=['I004','I006','I001','modt','I008','whwd','I003','asbl'].includes(code)?armory(code):
    ['I000','I009','nspi','wild','spsh','I00A','rspd','clfm','flag'].includes(code)?jewels(code):
    ['ofir','odef','oli2'].includes(code)?orb(code):supplies(code,color);
  const root=new T.Group();
  model.updateMatrixWorld(true);
  const batches=new Map<T.Material,T.BufferGeometry[]>(),originals=new Set<T.BufferGeometry>();
  model.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const src=o.geometry as T.BufferGeometry;
    originals.add(src);
    const geo=src.index?src.toNonIndexed():src.clone();
    geo.applyMatrix4(o.matrixWorld);
    if(Array.isArray(o.material)||o.material.transparent||o.material.onBeforeCompile!==T.Material.prototype.onBeforeCompile){
      root.add(new T.Mesh(geo,o.material));return;
    }
    const parts=batches.get(o.material)??[];
    parts.push(geo);batches.set(o.material,parts);
  });
  for(const geo of originals)geo.dispose();
  for(const [material,parts] of batches){
    if(material instanceof T.MeshStandardMaterial){
      material.onBeforeCompile=p=>{
        p.vertexShader='varying vec3 surfaceP;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsurfaceP=position;');
        p.fragmentShader='varying vec3 surfaceP;\n'+p.fragmentShader.replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          vec3 cell=fract(floor(surfaceP*210.)*vec3(.1031,.11369,.13787));
          cell+=dot(cell,cell.yzx+33.33);
          float grain=(fract((cell.x+cell.y)*cell.z)-.5)*(1.-smoothstep(.005,.035,length(fwidth(surfaceP))));
          // Layer broader tarnish, brushed metal and fine cloth into the base finish.
          float bands=sin(surfaceP.y*28.+sin(surfaceP.x*12.))*cos(surfaceP.x*16.+surfaceP.z*18.);
          float fine=1.-smoothstep(.006,.023,length(fwidth(surfaceP)));
          float toolMarks=sin(surfaceP.y*355.+surfaceP.x*7.+bands*2.)*fine;
          float textile=toolMarks*sin(surfaceP.x*368.);
          float variation=grain*.22+bands*.08+mix(textile*.13,toolMarks*.045,metalness);
          diffuseColor.rgb*=.84+variation;
          roughnessFactor=clamp(roughnessFactor+variation*.62,.09,1.);
        `);
      };
    }
    const groups=new Map<string,T.BufferGeometry[]>();
    for(const part of parts){
      const key=Object.keys(part.attributes).sort().join();
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key)!.push(part);
    }
    for(const list of groups.values())root.add(new T.Mesh(mergeGeometries(list),material));
    for(const g of parts)g.dispose();
  }
  const bounds=new T.Box3().setFromObject(root,true);
  for(const mesh of root.children)mesh.castShadow=mesh.receiveShadow=true;
  const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  for(const child of root.children)child.position.sub(center);
  root.scale.setScalar(2.04/Math.max(size.x,size.y,size.z));
  return root;
}

// Tight shadow bounds for the rotating exhibit. Only redrawn on interaction.
export function exhibitLight(renderer:T.WebGLRenderer,scene:T.Scene){
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const key=new T.DirectionalLight(0xffead0,3.65);
  key.position.set(-3,5,3.7);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-1.65,right:1.65,top:1.65,bottom:-1.65,near:3,far:11});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.004;
  key.shadow.bias=-.0003;
  key.shadow.intensity=.83;
  scene.add(key,new T.HemisphereLight(0xcceeff,0x503754,.39));
  const rim=new T.DirectionalLight(0x88dcff,4.6);
  rim.position.set(3,2,-3);
  scene.add(rim);
  return ()=>key.shadow.dispose();
}
