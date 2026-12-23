import * as T from 'three';
import data from './world-data.json';
import {castle,roads,boss,project,ice,arenas,gates} from './world.js';
import {mountainSky,slate,spruce} from './field-surface.js';
import {landmarks} from './field-landmarks.js';
import {fieldAir} from './field-atmosphere.js';

// Paint the supplied W3E tile indices on a single surface. Height is kept
// level for the campaign's XZ simulation and original attack ranges.
export function createField(scene:T.Scene){
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=4096;
  const c=canvas.getContext('2d')!,step=128/50;
  const start=project([data.x,data.y+(data.height-1)*128]);
  const width=(data.width-1)*step,height=(data.height-1)*step;
  c.scale(canvas.width/width,canvas.height/height);
  c.translate(-start.x,-start.z);
  const colors=['#3d5952','#354f51','#79715a','#253748','#3b4858','#4e6c83','#6d94a5','#425367','#8b9da8'];
  let seed=781;
  function random(){seed=seed*16807%2147483647;return seed/2147483647;}
  for(let j=0;j<data.height-1;j++)for(let i=0;i<data.width-1;i++){
    const x=start.x+i*step,z=start.z+(data.height-2-j)*step;
    c.fillStyle=colors[parseInt(data.tiles[j*data.width+i]!,16)]??colors[0]!;
    c.fillRect(x,z,step+.2,step+.2);
    c.fillStyle='rgba(10,26,40,'+(.04+random()*.13)+')';
    c.fillRect(x+.05,z+.05,step-.1,step-.1);
  }
  type P={x:number,z:number};
  function road(a:P,b:P,w:number){
    c.beginPath();c.moveTo(a.x,a.z);c.lineTo(b.x,b.z);
    for(const [color,size] of [['#152130',w+.9],['#bd9256',w+.75],['#273140',w+.49],['#9c7c49',w+.18],['#4e5964',w]] as const){
      c.strokeStyle=color;c.lineWidth=size;c.stroke();
    }
    c.setLineDash([.4,1.7]);c.lineWidth=.11;c.strokeStyle='#b2ac8966';c.stroke();c.setLineDash([]);
  }
  function plaza(p:P,r:number){
    c.fillStyle='#234359';c.strokeStyle='#edc584';
    for(const size of [r,r-.5,r*.58]){
      c.beginPath();c.arc(p.x,p.z,size,0,2*Math.PI);c.lineWidth=.15;c.fill();c.stroke();
    }
    for(let i=0;i<64;i++){
      c.save();c.translate(p.x,p.z);c.rotate(i*Math.PI/32);
      c.fillStyle=i%4?'#85afbf':'#e8bb6e';
      c.fillRect(-.07,r*.955,.14,.23);c.restore();
    }
    for(let i=0;i<16;i++){
      c.save();c.translate(p.x,p.z);c.rotate(i*Math.PI/8);c.fillStyle=i%2?'#719ca4':'#d7b778';
      c.beginPath();c.moveTo(-.42,r*.62);c.lineTo(0,r*(i%2?.76:.9));c.lineTo(.42,r*.62);c.fill();c.restore();
    }
  }
  for(const p of ice){road(castle,p,5);road(p,boss,5);plaza(p,5);}
  for(const r of roads){road(castle,r.base,7);plaza(r.base,6);}
  // Staggered stone joints along the eight road surfaces.
  for(const r of roads){
    c.save();c.translate(castle.x,castle.z);
    c.rotate(Math.atan2(r.base.z-castle.z,r.base.x-castle.x));
    for(let i=6;i<59;i++)for(let j=0;j<5;j++){
      const x=i*1.5+(j%2)*.75,z=-3.45+j*1.38;
      c.fillStyle='rgba(13,32,45,'+(.05+.12*random())+')';c.fillRect(x,z,1.47,1.33);
      c.strokeStyle='#a0bcc341';c.lineWidth=.055;c.strokeRect(x,z,1.47,1.33);
    }
    c.restore();
  }
  for(const p of arenas.slice(3,8))plaza(p,11);
  plaza(castle,10);plaza(boss,19);
  function shadow(p:P,r:number){
    const gradient=c.createRadialGradient(p.x,p.z,0,p.x,p.z,r);
    gradient.addColorStop(0,'#040d1fe6');gradient.addColorStop(1,'#07162800');
    c.fillStyle=gradient;c.fillRect(p.x-r,p.z-r,r*2,r*2);
  }
  shadow(castle,4);
  const pylons=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,8),new T.MeshStandardMaterial({metalness:.42,roughness:.49}),96*14);
  const flame=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xbffbff}),96);
  const glow=new T.InstancedMesh(new T.PlaneGeometry(2.4,2.4),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{plume:{value:new T.Color()}},
    vertexShader:`
      varying vec2 vUv;
      varying float visibility;
      void main(){
        vUv=uv;
        vec4 center=modelViewMatrix*instanceMatrix[3];
        visibility=smoothstep(1.0,3.5,-center.z)*(1.0-smoothstep(44.,100.,-center.z));
        center.xy+=position.xy;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      uniform vec3 plume;
      varying vec2 vUv;
      varying float visibility;
      void main(){
        float halo=max(0.,1.-length(vUv-.5)*2.);
        gl_FragColor=vec4(plume,halo*halo*halo*visibility*.76);
      }`
  }),96);
  let lamps=0;
  const anchors:P[]=[];
  const stone=new T.Matrix4();
  let pieces=0;
  function lantern(x:number,z:number){
    anchors.push({x,z});
    shadow({x,z},1.4);
    flame.setMatrixAt(lamps,stone.makeScale(.255,.52,.255).setPosition(x,2.02,z));
    glow.setMatrixAt(lamps++,stone.makeTranslation(x,2.02,z));
    for(const [y,r,h,tint] of [[.09,.54,.18,0x273347],[.245,.48,.13,0x7b91ad],[.34,.45,.07,0xffbd54],
      [.47,.38,.2,0x273347],[.924,.31,.76,0x566d90],[1.29,.34,.06,0xeab446],[1.38,.39,.12,0x22344b],
      [1.49,.45,.12,0x6d86a6],[1.57,.48,.06,0xffc65c],[1.65,.31,.11,0x274465]] as const){
      pylons.setMatrixAt(pieces,stone.makeScale(r,h,r).setPosition(x,y,z));
      pylons.setColorAt(pieces++,new T.Color(tint));
    }
    for(let i=0;i<4;i++){
      const a=Math.PI*i/2;
      pylons.setMatrixAt(pieces,stone.makeScale(.055,.49,.055)
        .setPosition(x+.35*Math.cos(a),1.81,z+.35*Math.sin(a)));
      pylons.setColorAt(pieces++,new T.Color(0xe8ae57));
    }
  }
  for(let i=0;i<4;i++)for(const s of [-1,1]){
    const angle=i*Math.PI/2+Math.PI/4+s*.18;
    lantern(Math.cos(angle)*9.6,5+Math.sin(angle)*9.6);
  }
  for(const r of roads){
    const angle=Math.atan2(r.base.z-5,r.base.x);
    for(const d of [30,56])for(const side of [-4,4])
      lantern(d*Math.cos(angle)-side*Math.sin(angle),5+d*Math.sin(angle)+side*Math.cos(angle));
  }
  const roadLights=lamps;
  for(const p of [...arenas.slice(3,8),boss])for(let i=0;i<8;i++){
    const angle=(i+.5)*Math.PI/4,r=p===boss?18:10;
    lantern(p.x+Math.sin(angle)*r,p.z+Math.cos(angle)*r);
  }
  // Draw only reachable lamp clusters. At 14 parts per lantern, a single
  // uncropped batch submitted 35k triangles twice even inside a small arena.
  const lampGroups=[pylons,flame,glow].map(mesh=>{
    const size=mesh===pylons?14:1;
    const matrices=mesh.instanceMatrix.array.slice();
    mesh.frustumCulled=false;
    return {mesh,size,matrices};
  });
  let cache='';
  function cropLights(eye:T.Vector3,hero:P,overview:boolean,side:number,room:string){
    const x=Math.round(eye.x/8)*8,z=Math.round(eye.z/8)*8;
    const d=Math.ceil(Math.hypot(eye.x-hero.x,eye.z-hero.z)/8)*8;
    const key=[x,z,d,side,room,overview].join();
    if(cache===key)return;
    cache=key;
    const center=side?arenas[side]:room==='boss'?boss:undefined;
    let count=0;
    for(const [i,p] of anchors.entries()){
      if(center?Math.hypot(center.x-p.x,center.z-p.z)>21:
        i>=roadLights||!overview&&Math.hypot(p.x-x,p.z-z)>96+d)continue;
      for(const {mesh,matrices,size} of lampGroups){
        const step=size*16;
        mesh.instanceMatrix.array.set(matrices.subarray(i*step,(i+1)*step),count*step);
      }
      count++;
    }
    for(const {mesh,size} of lampGroups){
      mesh.count=count*size;
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  scene.add(pylons,flame,glow);
  for(let i=0;i<130000;i++){
    c.fillStyle=i%2?'#ffffff10':'#06152222';
    c.fillRect(start.x+random()*width,start.z+random()*height,.15+random()*.4,.17);
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const bump=slate(width,height);
  const buildings=landmarks(scene,bump);
  const air=fieldAir(scene);
  const surface=new T.MeshStandardMaterial({map:texture,bumpMap:bump,bumpScale:.078,roughness:.79});
  surface.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float relief = texture2D(bumpMap, vBumpMapUv).r;
      float paving = 1.0 - smoothstep(.12,.28,diffuseColor.r);
      vec2 weather = texture2D(bumpMap, vBumpMapUv).gb;
      float erosion = smoothstep(.43,.87,weather.g);
      diffuseColor.rgb *= max(.17, 1.0 + (relief - .62) * mix(1.1,2.48,paving));
      diffuseColor.rgb *= mix(vec3(.59,.64,.69),vec3(1.24,1.17,1.),weather.r);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.066,.042,.024),erosion*.35);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(.78-.34*weather.r+.18*erosion,.29,.98);
    `);
  };
  const ground=new T.Mesh(new T.PlaneGeometry(width,height).rotateX(-Math.PI/2),surface);
  ground.receiveShadow=true;
  ground.position.set(start.x+width/2,-.02,start.z+height/2);
  const sky=mountainSky();
  const haze=new T.Fog(0x9fbdcc,16,118);
  scene.background=new T.Color(0x101d31);scene.fog=haze;
  const sun=new T.DirectionalLight(0xffebc7,2.55);
  const rim=new T.DirectionalLight(0xa5deff,1.24);
  rim.position.set(12,9,-26);
  const resolution=matchMedia('(pointer:coarse)').matches?1024:2048;
  sun.castShadow=true;sun.shadow.mapSize.set(resolution,resolution);
  sun.shadow.bias=-.00023;sun.shadow.normalBias=.032;
  Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:1,far:125});
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sky,ground,sun,sun.target,rim,new T.HemisphereLight(0xe2f8ff,0x967e96,1.37));
  // Static groves share one mesh and material. Cull whole groups behind
  // the follow camera rather than submitting the entire forest every frame.
  const treeGeometry=spruce(),foliage=new T.MeshLambertMaterial({vertexColors:true});
  const cells=new Map<number,{matrix:T.Matrix4,color:T.Color}[]>();
  for(let i=0;i<1750;i++){
    const x=random()*234-117,z=random()*334-215;
    if(Math.abs(x)<55&&z<-46||Math.abs(x)<15||Math.abs(z-5)<17||
      roads.some(r=>Math.abs(x*(r.base.z-5)-(z-5)*r.base.x)<630)||
      ice.some(p=>Math.abs(x*(p.z-5)-(z-5)*p.x)<500)||
      [...arenas,...gates].some(p=>Math.hypot(p.x-x,p.z-z)<16))continue;
    const s=.42+random()*.73;
    shadow({x,z},s*1.8);
    const key=Math.floor(x/48)+16*Math.floor(z/48);
    const cell=cells.get(key)??[];
    cell.push({matrix:new T.Matrix4().makeRotationY(i*2.4).scale(new T.Vector3(s,s,s)).setPosition(x,0,z),
      color:new T.Color().setScalar(.84+Math.sin(i*3.52)*.15)});
    cells.set(key,cell);
  }
  const forest=Array.from(cells.values(),cell=>{
    const trees=new T.InstancedMesh(treeGeometry,foliage,cell.length);
    cell.forEach(({matrix,color},i)=>{trees.setMatrixAt(i,matrix);trees.setColorAt(i,color);});
    trees.computeBoundingSphere();scene.add(trees);
    return trees;
  });
  // Hide obstructions only in the strip from the shoulder to the hero.
  const avatar=new T.Vector2();
  for(const material of [pylons.material,flame.material,foliage]){
    material.onBeforeCompile=shader=>{
      shader.uniforms.playerXZ={value:avatar};
      shader.vertexShader='uniform vec2 playerXZ;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec2 ray = cameraPosition.xz - playerXZ;
        vec2 rel = instanceMatrix[3].xz - playerXZ;
        float fraction = clamp(dot(rel,ray)/max(dot(ray,ray),.01),0.,1.);
        if (length(ray)>.5 && distance(rel,ray*fraction)<1.22 && mix(1.,cameraPosition.y,fraction)<5.)
          gl_Position = vec4(2.,2.,2.,1.);
      `);
    };
  }
  pylons.castShadow=true;
  return {setDynamicShadows(enabled:boolean){
    // Keep the same number of shadow lights, so a busy frame never has to
    // compile a second set of shaders. Hide the frozen map until updates resume.
    sun.shadow.intensity=enabled?1:0;
  },update(camera:T.Camera,hero:P,overview:boolean,room='lane',side=0,time=0){
    const eye=camera.position;
    buildings.update(eye,hero,room,side,overview);
    const frozen=room==='survival'||side===7,fire=room==='final'||room==='boss';
    cropLights(eye,hero,overview,side,room);
    air.update(time,overview,fire,frozen,side);
    const glowColor=fire?0xff7840:frozen?0x85eaff:side?0xdfaaff:0xadf8ff;
    flame.material.color.setHex(glowColor).multiplyScalar(1.45+.19*Math.sin(time*4));
    glow.material.uniforms.plume!.value.setHex(glowColor);
    sky.material.color.setHex(fire?0xff8a63:frozen?0x8ccbfe:side?0xc9a8f6:0xe6efff);
    surface.color.setHex(fire?0xb28075:frozen?0x9ceaff:side?0xdabdf9:0xffffff);
    avatar.set(hero.x,hero.z);
    sky.visible=!overview;
    sky.position.set(eye.x,eye.y+186,eye.z);
    const d=Math.hypot(eye.x-hero.x,eye.z-hero.z);
    haze.near=16+d;haze.far=118+d;
    for(const trees of forest)trees.visible=overview||trees.boundingSphere!.distanceToPoint(eye)<haze.far;
    sun.shadow.autoUpdate=!overview&&sun.shadow.intensity>0;
    const grid=46/resolution;
    const x=Math.round(hero.x/grid)*grid,z=Math.round(hero.z/grid)*grid;
    sun.target.position.set(x,0,z);sun.position.set(x-38,45,z+21);
  },dispose(){
    air.dispose();buildings.dispose();sun.shadow.dispose();bump.dispose();
    sky.geometry.dispose();sky.material.map!.dispose();sky.material.dispose();
    flame.dispose();flame.geometry.dispose();flame.material.dispose();
    glow.dispose();glow.geometry.dispose();glow.material.dispose();
    texture.dispose();ground.geometry.dispose();ground.material.dispose();
    for(const trees of forest)trees.dispose();
    treeGeometry.dispose();foliage.dispose();
    pylons.dispose();pylons.geometry.dispose();pylons.material.dispose();
  }};
}
