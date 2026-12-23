import * as T from 'three';
import {arenas,boss,ice} from './world.js';

type Point=[number,number,number];
const tau=2*Math.PI,{sin,cos}=Math;
const slate=0x526072,granite=0x8590a0,shade=0x273546,brass=0xbe8744,edge=0xe5c584,iron=0x323444;

// A weathered arch, a broken post and a distant keep are each one reusable mesh.
// Keep the origin at ground level so the same instances can follow any spoke.
function monument(kind:'arch'|'post'|'keep'){
  const vertices:number[]=[],colors:number[]=[],uv:number[]=[],detail:number[]=[];
  const rgb=new T.Color();
  function tri(tint:number,a:Point,b:Point,c:Point,ao=1){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
    const i=c[0]-a[0],j=c[1]-a[1],k=c[2]-a[2];
    const nx=Math.abs(y*k-z*j),ny=Math.abs(z*i-x*k),nz=Math.abs(x*j-y*i);
    const metal=tint===brass||tint===edge;
    const silk=tint===0;
    rgb.setHex(silk?0xffffff:tint).multiplyScalar(ao);
    for(const p of [a,b,c]){
      vertices.push(...p);
      colors.push(rgb.r,rgb.g,rgb.b);
      uv.push((nx>ny&&nx>nz?p[2]:p[0])*.145,(ny>nx&&ny>nz?p[2]:p[1])*.145);
      detail.push(metal?.81:silk?-.1:0);
    }
  }
  function quad(t:number,a:Point,b:Point,c:Point,d:Point,ao=1){
    tri(t,a,b,c,ao);tri(t,a,c,d,ao);
  }
  function turn(x:number,z:number,y:number,h:number,r:number,s:number,tint:number,n=8){
    const p=(i:number,upper:boolean):Point=>{
      const a=tau*(i+.5)/n,d=upper?s:r;
      return [x+d*cos(a),upper?y+h:y,z+d*sin(a)];
    };
    for(let i=0;i<n;i++){
      quad(tint,p(i,false),p(i,true),p(i+1,true),p(i+1,false),.8+.18*cos(i*4));
      if(s>.01)tri(tint,[x,y+h,z],p(i+1,true),p(i,true));
    }
  }
  function pennant(x:number,y:number,z:number,w:number,h:number){
    // Folded cloth, frayed edge, sewn border and elongated diamond heraldry.
    function fabric(u:number,v:number,d=0):Point{
      return [x+u*w+.14*v*v,y-h*v+.12*v*v*cos(u*12),z+.12*cos(6*u+v)+.06*v+d];
    }
    for(let i=0;i<14;i++){
      const u=i/7-1,v=u+1/7,a=1-.21*Math.abs(u),b=1-.21*Math.abs(v);
      quad(i===0||i===13?brass:0,fabric(u,0),fabric(u,a),fabric(v,b),fabric(v,0),.69+.3*sin(7*u));
    }
    for(const s of [-1,1])for(const k of [-1,1])
      tri(edge,fabric(0,.38,.028),fabric(.54*s,.38,.26),fabric(0,.38+k*.26,.029));
    turn(x,z,y-.15,.22,.18,.2,brass,6);
  }
  if(kind==='keep'){
    for(let i=-1;i<2;i++){
      const x=i*2.65,h=i===0?11:6.4,r=i===0?1.95:1.16;
      turn(x,0,0,h,r*1.16,r,slate);
      turn(x,0,0,.54,r*1.37,r*1.33,shade);
      turn(x,0,.54,.34,r*1.33,r*1.2,granite);
      for(const y of [1.12,h*.54]){
        turn(x,0,y,.21,r*1.21,r*1.22,iron);
        turn(x,0,y+.21,.08,r*1.23,r*1.23,brass);
      }
      for(const k of [-1,1]){
        turn(x+k*r*.7,r*.78,.4,h*.4,.57,.28,shade,5);
        turn(x+k*r*.7,r*.78,h*.4+.4,.64,.34,.02,brass,5);
      }
      turn(x,0,h-.5,.5,r,r*1.19,iron);
      turn(x,0,h,.18,r*1.21,r*1.21,brass);
      turn(x,0,h+.18,h*.75,r*1.1,.015,shade);
      for(let j=0;j<6;j++){
        const a=j*tau/6;
        turn(x+cos(a)*r,sin(a)*r,h-.2,2.55,.47,.035,granite,5);
      }
      pennant(x,h-.6,r+.15,.55,4);
    }
  }else{
    const sides=kind==='arch'?[-1,1]:[0];
    for(const s of sides){
      const x=s*5;
      turn(x,0,0,.28,1.16,1.14,shade);
      turn(x,0,.28,.38,1.03,.89,granite);
      turn(x,0,.66,.11,.91,.91,brass);
      turn(x,0,.77,1.18,.86,.76,shade);
      turn(x,0,1.95,.18,.81,.81,granite);
      turn(x,0,2.13,3.89,.695,.622,slate);
      for(let j=0;j<6;j++){
        const a=tau*j/6;
        turn(x+cos(a)*.68,sin(a)*.68,2.12,3.95,.13,.11,granite,5);
      }
      turn(x,0,6,.16,.85,.85,edge);
      turn(x,0,6.16,.48,.8,1.14,shade);
      turn(x,0,6.64,.21,1.16,1.16,granite);
      turn(x,0,6.85,kind==='post'?1.33:3.75,.76,.05,iron,6);
      for(const side of [-1,1])
        turn(x+side*.86,0,6.84,1.6,.24,.01,brass,5);
      pennant(x,5.88,.83,.57,3.46);
    }
    if(kind==='arch'){
      // Individual wedge stones and stepped bands of an ogival arch.
      for(const s of [-1,1]){
        const corner=(t:number,extra:number,z:number):Point=>[
          s*(5-5*t**1.74+extra*t),6.83+t*4.82+extra*(.82-.17*t),z
        ];
        for(let i=0;i<11;i++){
          const a=i/11,b=(i+.97)/11,depth=.53+.053*cos(5*i),tint=i%3?slate:granite;
          for(const z of [-depth,depth]){
            quad(tint,corner(a,-.22,z),corner(b,-.22,z),corner(b,.62,z),corner(a,.62,z));
            quad(i%2?edge:brass,corner(a,-.15,z*1.02),corner(a,-.045,z*1.02),corner(b,-.045,z*1.02),corner(b,-.15,z*1.02));
          }
          for(const h of [-.22,.62])
            quad(shade,corner(a,h,-depth),corner(b,h,-depth),corner(b,h,depth),corner(a,h,depth));
        }
      }
      turn(0,0,10.61,1.29,.013,.87,brass);
      turn(0,0,11.9,1.67,.87,.02,edge);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('reliefType',new T.Float32BufferAttribute(detail,1));
  geo.computeVertexNormals();
  return geo;
}

const hues:Record<string,number>={lane:0x9a1728,survival:0x206db1,final:0xbd3818,boss:0xa01918};
const emblems=[0x753eb4,0x208866,0x8c5328,0xb1284c,0x7849a7,0x3e49b8,0x2d895e,0x40b7ee,0xa05028];

// Several challenges share coordinates. Repaint one medallion when the
// encounter changes rather than overlaying static, coincident decals.
function seal(scene:T.Scene){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d')!;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mesh=new T.Mesh(new T.PlaneGeometry(9.8,9.8).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map,roughness:.55,metalness:.36,transparent:true,opacity:.76,depthWrite:false}));
  mesh.receiveShadow=true;mesh.visible=false;scene.add(mesh);
  // Claw, gem ring, lightning, mirror, illusions, spirit paw, ice, hammer.
  const signs=[
    '',
    'M-100 123L-32 -98L-21 20Z M-28 121L45 -125L53 -18Z M45 112L103 -83L100 13Z',
    'M-71 -79L-35 -119H35L71 -79L0 -9Z M-28 -73H28L0 -43Z',
    'M38 -139L-100 22L-22 15L-44 137L105 -39L19 -30Z',
    'M0 -130L88 -23L55 74L0 128L-55 74L-88 -23Z M0 -98L-55 -21L0 94Z',
    'M-135 0Q0 -174 135 0Q0 174 -135 0Z M-102 0Q0 126 102 0Q0 -126 -102 0Z M0 -51L38 0L0 51L-38 0Z',
    'M-93 77Q0 -132 93 77Q106 131 0 96Q-106 131 -93 77Z',
    'M0 -146L17 -84L7 -29L53 0L0 42L-19 -26L-16 -84Z',
    'M-105 -31L-105 -100L-79 -115L-63 -97H63L79 -115L105 -100V-31L78 -17L63 -34H17V113H-17V-34H-63L-78 -17Z'
  ];
  function paint(side:number){
    const color=new T.Color(emblems[side]??0x705040);
    ctx.setTransform(1,0,0,1,256,256);ctx.clearRect(-256,-256,512,512);
    ctx.fillStyle='#18232e';ctx.strokeStyle='#c39954';
    function circle(radius:number,line:number){
      ctx.beginPath();ctx.arc(0,0,radius,0,tau);ctx.lineWidth=line;
      ctx.fill();ctx.stroke();
    }
    circle(241,5);
    ctx.fillStyle='#'+color.multiplyScalar(.5).getHexString();
    circle(216,2);ctx.fillStyle='#18232e';circle(165,4);
    ctx.fillStyle='#e3bd79';
    for(let i=0;i<48;i++){
      ctx.rotate(tau/48);
      ctx.fillRect(-1,220,2,12);
      if(i%3===0)ctx.fill(new Path2D('M0 175L9 195L0 205L-9 195Z'));
    }
    if(side===2){
      ctx.beginPath();ctx.arc(0,32,75,-1,Math.PI+1);ctx.lineWidth=19;ctx.stroke();
    }
    if(side===6)for(const i of [-3,-1,1,3]){
      ctx.beginPath();ctx.ellipse(i*31,-98+6*i*i,19,35,.13*i,0,tau);ctx.fill();
    }
    const path=new Path2D(signs[side]!),n=side===7?6:1;
    for(let i=0;i<n;i++){ctx.rotate(tau/n);ctx.fill(path,'evenodd')}
    map.needsUpdate=true;
  }
  return {mesh,paint,dispose(){
    mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();map.dispose();
  }};
}

export function landmarks(scene:T.Scene,stone:T.Texture){
  const medallion=seal(scene);
  const flags=new T.Color(),theme=new T.Color();
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,metalness:.06,
    bumpMap:stone,bumpScale:.07,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.clothColor={value:flags};
    shader.vertexShader='attribute float reliefType; varying float relief;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nrelief=reliefType;');
    shader.fragmentShader='uniform vec3 clothColor; varying float relief;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float rock = texture2D(bumpMap,vBumpMapUv).r;
        diffuseColor.rgb *= relief < -.05 ? clothColor : vec3(max(.19,rock*1.94-.26));
      `)
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=max(metalnessFactor,relief);')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor-=max(0.,relief)*.58;');
  };
  const kits={
    post:new T.InstancedMesh(monument('post'),material,32),
    arch:new T.InstancedMesh(monument('arch'),material,20),
    keep:new T.InstancedMesh(monument('keep'),material,32)
  };
  const pieces=Object.values(kits);
  for(const m of pieces){m.frustumCulled=false;m.receiveShadow=true;scene.add(m)}
  type Anchor={kind:keyof typeof kits;x:number;z:number;r:number;matrix:T.Matrix4};
  const outside:Anchor[]=[],arena:Anchor[]=[],frozen:Anchor[]=[],fortress:Anchor[]=[];
  function place(list:Anchor[],kind:Anchor['kind'],x:number,z:number,a:number,s:number){
    const matrix=new T.Matrix4().makeRotationY(a).scale(new T.Vector3(s,s*(kind==='arch'?.74:.88),s)).setPosition(x,-.06,z);
    list.push({kind,x,z,r:(kind==='arch'?6:kind==='post'?1.2:4.1)*s,matrix});
  }
  for(let i=0;i<4;i++){
    const a=i*tau/4;
    place(outside,'arch',-sin(a)*20,5-cos(a)*20,a,1.02);
    for(const s of [-1,1]){
      place(outside,'post',s*8*cos(a)-42*sin(a),5-s*8*sin(a)-42*cos(a),a,.87);
      place(outside,'keep',s*21*cos(a)-71*sin(a),5-s*21*sin(a)-71*cos(a),a,1.04);
    }
    place(outside,'keep',36*sin(a+.785),5+36*cos(a+.785),a+3.93,1.12);
  }
  for(const p of ice){
    place(frozen,'arch',p.x,p.z-9,0,1.18);
    for(const s of [-1,1])place(frozen,'post',p.x+9*s,p.z+3,0,1.34);
  }
  function ring(list:Anchor[],x:number,z:number,r:number,n:number){
    for(let i=0;i<n;i++){
      const a=tau*i/n;
      place(list,i%4===0?'arch':i%2?'post':'keep',x-r*sin(a),z-r*cos(a),a,
        i%2?.86+.22*cos(i*7):i%4===0?1.08:.74);
    }
  }
  ring(fortress,boss.x,boss.z,26,16);
  let currentArena=-1;
  const adjustment=new T.Matrix4();
  function update(eye:T.Vector3,hero:{x:number,z:number},room:string,side:number,overview:boolean){
    for(const m of pieces)m.count=0;
    medallion.mesh.visible=room==='special'&&!!arenas[side]&&!overview;
    if(overview)return;
    const special=room==='special'&&arenas[side];
    if(special&&side!==currentArena){
      currentArena=side;
      arena.length=0;
      ring(arena,special.x,special.z,20,8);
      medallion.paint(side);
      medallion.mesh.position.set(special.x,-.014,special.z);
    }
    flags.setHex(hues[room]??emblems[side]??emblems[0]!);
    theme.setHex(room==='survival'?0xbdeaff:room==='boss'?0xd29179:room==='final'?0xfabfac:room==='special'?0xdddbff:0xffffff);
    material.color.copy(theme);
    const dx=eye.x-hero.x,dz=eye.z-hero.z,sq=Math.max(.01,dx*dx+dz*dz);
    function emit(list:Anchor[]){
      for(const f of list){
        const x=f.x-hero.x,z=f.z-hero.z;
        const t=T.MathUtils.clamp((x*dx+z*dz)/sq,0,1);
        // Clear both the shoulder sight line and nearby enemy health bars.
        const clearance=f.kind==='arch'?f.r+.65:f.r+1.6;
        if(t*eye.y<18&&(x-t*dx)**2+(z-t*dz)**2<clearance**2)continue;
        const distance=Math.hypot(x,z);
        if(distance>103)continue;
        const m=kits[f.kind];
        adjustment.copy(f.matrix);
        if(distance>88)adjustment.elements[13]=(88-distance)*1.65;
        m.setMatrixAt(m.count++,adjustment);
      }
    }
    if(special)emit(arena);
    else if(room==='boss')emit(fortress);
    else{emit(outside);emit(frozen);}
    for(const m of pieces)m.instanceMatrix.needsUpdate=true;
  }
  return {update,dispose(){
    for(const m of pieces){m.removeFromParent();m.geometry.dispose();m.dispose()}
    medallion.dispose();
    material.dispose();
  }};
}
