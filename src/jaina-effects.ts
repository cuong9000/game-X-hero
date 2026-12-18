import * as T from 'three';
import type {Defense} from './defense.js';

const tau=Math.PI*2;
const unit=(t:number)=>Math.min(1,Math.max(0,t));
const foam=0xd9ffff,sea=0x00b7e6,deep=0x1252a9,ice=0x77e9ff,gold=0xffc55f;

/** Shared preallocated strips for the moving crest, currents and life link.
 * Each pair is one cross section. The first pair starts a new strip. */
function currents(){
  const max=4096;
  const points=new T.BufferAttribute(new Float32Array(max*6),3).setUsage(T.DynamicDrawUsage);
  const colors=new T.BufferAttribute(new Float32Array(max*8),4).setUsage(T.DynamicDrawUsage);
  const index=new T.BufferAttribute(new Uint16Array(max*6),1).setUsage(T.DynamicDrawUsage);
  const geo=new T.BufferGeometry().setAttribute('position',points).setAttribute('color',colors).setIndex(index);
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false});
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false;
  const tint=new T.Color();
  let cursor=0,length=0;
  function pair(first:boolean,x:number,y:number,z:number,u:number,v:number,w:number,
                a:number,b:number,opacity:number,edge=opacity){
    if(cursor>=max*2)return;
    const i=cursor;
    points.setXYZ(i,x,y,z);points.setXYZ(i+1,u,v,w);
    tint.setHex(a);colors.setXYZW(i,tint.r,tint.g,tint.b,opacity);
    tint.setHex(b);colors.setXYZW(i+1,tint.r,tint.g,tint.b,edge);
    if(!first){
      const f=index.array;
      f[length++]=i-2;f[length++]=i-1;f[length++]=i;
      f[length++]=i;f[length++]=i-1;f[length++]=i+1;
    }
    cursor+=2;
  }
  function commit(){
    mesh.visible=length>0;
    if(length){
      geo.setDrawRange(0,length);
      points.needsUpdate=colors.needsUpdate=index.needsUpdate=true;
    }
    cursor=length=0;
  }
  return {mesh,pair,commit};
}

function shieldShell(){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{phase:{value:0},power:{value:0}},
    vertexShader:`
      varying vec3 normalV,eyeV;
      varying vec2 st;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        normalV=normalMatrix*normal;
        eyeV=-p.xyz;
        st=uv;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 normalV,eyeV;
      varying vec2 st;
      uniform float phase,power;
      void main(){
        float view=abs(dot(normalize(normalV+vec3(.00001)),normalize(eyeV+vec3(.00001))));
        float rim=1.-smoothstep(.06,.59,view);
        vec2 p=vec2(st.x*14.,st.y*7.);
        vec2 edges=abs(fract(vec2(p.x+p.y,p.x-p.y))-.5);
        float seam=1.-smoothstep(.007,.03,min(edges.x,edges.y));
        float glint=1.-smoothstep(.0,.085,abs(st.y-fract(phase*.46)));
        float alpha=.024+.48*rim*rim+(.035+.19*rim+.18*glint)*seam+.056*glint;
        alpha*=power*smoothstep(.03,.16,st.y)*(1.-smoothstep(.85,1.,st.y));
        gl_FragColor=vec4(mix(vec3(.01,.20,.94),vec3(.31,.98,1.),rim+.12*glint),alpha);
        #include <colorspace_fragment>
      }`
  });
  return new T.Mesh(new T.SphereGeometry(1,36,20),material);
}

export function createJainaEffects(scene:T.Scene){
  const root=new T.Group();
  root.name='Jaina · Tide magic';
  scene.add(root);
  const ribbons=currents(),shield=shieldShell();
  root.add(ribbons.mesh,shield);
  const pose=new T.Object3D(),tint=new T.Color(),tip=new T.Vector3();
  const texels=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const i=(y*64+x)*4,d=((x-31.5)**2+(y-31.5)**2)/1024;
    texels[i]=texels[i+1]=texels[i+2]=255;
    texels[i+3]=Math.round(255*unit(1-d)**3/(1+18*d));
  }
  const soft=new T.DataTexture(texels,64,64);
  soft.magFilter=T.LinearFilter;soft.minFilter=T.LinearFilter;soft.needsUpdate=true;
  function batch(geo:T.BufferGeometry,mat:T.Material,max:number){
    const mesh=new T.InstancedMesh(geo,mat,max);
    mesh.frustumCulled=false;mesh.count=0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0,tint);
    mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
    return mesh;
  }
  const body=batch(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.28,metalness:.16,flatShading:true}),256);
  const crystals=batch(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),1400);
  const glow=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:soft,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }),420);
  glow.renderOrder=3;
  const batches=[body,crystals,glow];
  const cameraQ=new T.Quaternion();
  let clock=0,barrier=0;
  function draw(mesh:T.InstancedMesh,c:number,x:number,y:number,z:number,
                w:number,h:number,d:number,rx=0,ry=0,rz=0,intensity=1){
    if(mesh.count>=mesh.instanceMatrix.count||Math.min(w,h,d)<.0001)return;
    pose.position.set(x,y,z);
    pose.scale.set(w,h,d);
    if(mesh===glow)pose.quaternion.copy(cameraQ);
    else pose.rotation.set(rx,ry,rz,'YXZ');
    pose.updateMatrix();
    mesh.setMatrixAt(mesh.count,pose.matrix);
    mesh.setColorAt(mesh.count++,tint.setHex(c).multiplyScalar(intensity));
  }
  function light(c:number,x:number,y:number,z:number,size:number,value:number){
    draw(glow,c,x,y,z,size,size,1,0,0,0,value);
  }

  // Local axes follow the actor convention. Forward points towards -Z at rest.
  let px=0,pz=0,yaw=0,s=0,c=0,scale=1;
  function part(mesh:T.InstancedMesh,color:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,rz=0){
    draw(mesh,color,px+(c*x+s*z)*scale,y*scale,pz+(c*z-s*x)*scale,w*scale,h*scale,d*scale,rx,yaw,rz);
  }
  function spirit(x:number,z:number,angle:number,size:number,attack:number,t:number,rushing:boolean){
    if(size<=.01)return;
    px=x;pz=z;yaw=angle;s=Math.sin(yaw);c=Math.cos(yaw);scale=size;
    const sway=Math.sin(t*3)*.04, lift=.93+sway+.05*attack;
    const main=rushing?0x3056bf:0x0578b8;
    // A narrow vortex opens into a chest and two rock-like pauldrons.
    for(let i=0;i<5;i++){
      const r=i/5, a=t*5-r*5, w=.105+r*.14;
      part(body,i%2?main:sea,Math.cos(a)*.075,.11+r*lift,Math.sin(a)*.08,w,.18,w*.86);
    }
    part(body,main,0,lift,0,.365,.3,.238,-.2);
    part(body,sea,0,lift+.22,-.09,.19,.222,.185,-.24);
    part(body,0x072c60,0,lift+.2,-.223,.176,.104,.078);
    part(crystals,foam,0,lift,-.242,.068,.14,.049);
    for(let side=-1;side<=1;side+=2){
      const liftArm=attack*(side===1?.42:.17);
      part(crystals,foam,side*.077,lift+.215,-.296,.065,.023,.018,0,.27*side);
      part(crystals,ice,side*.119,lift+.36,-.05,.055,.18,.065,.48,-.39*side);
      part(body,sea,side*.351,lift+.036,0,.175,.161,.181,.13,.27*side);
      part(body,main,side*.453,lift-.091+liftArm*.4,-.037-liftArm*.38,.121,.178,.147,-.49,-side*.22);
      part(body,0x0ab7cf,side*.48,lift-.21+liftArm*.55,-.227-liftArm,.148,.162,.184,-.41);
      part(crystals,ice,side*.47,lift-.17+liftArm*.55,-.353-liftArm,.117,.094,.14);
      for(let i=0;i<3;i++){
        part(crystals,ice,side*(.27+i*.072),lift+.18-i*.035,.02,.046,.15-i*.02,.046,.44,-.4*side);
      }
    }
    // Twisting translucent streams, with a white lip that thins into foam.
    for(let side=0;side<2;side++)for(let i=0;i<=20;i++){
      const f=i/20,a=f*6.9-t*4.4+side*Math.PI;
      const r=(.23-.1*Math.sin(f*4)+.11*f)*size;
      const u=x+r*Math.cos(a),v=z+r*Math.sin(a),y=(.025+f*lift)*size;
      ribbons.pair(i===0,u,y,v,u,y+.13*size*Math.sin(f*Math.PI),v,deep,foam,.25,.89);
      if(i%4===0)draw(crystals,ice,u,y+.07*size,v,.024*size,.05*size,.025*size,0,a,.5);
    }
    light(sea,x,1.11*size,z,.95*size,.29+attack*.34);
  }

  function crest(x:number,z:number,dx:number,dz:number,width:number,power:number){
    for(let i=0;i<=32;i++){
      const f=i/16-1,side=width*f,bend=.4-.93*f*f;
      const ripple=Math.sin(f*12+clock*10)+.45*Math.sin(f*32-clock*8);
      const h=(1.04+.16*ripple-.59*f*f)*power;
      const u=x-dz*side+dx*bend,v=z+dx*side+dz*bend;
      const back=.62+.15*ripple;
      ribbons.pair(i===0,u-dx*back,.055,v-dz*back,u,h,v,deep,sea,.16,.82);
    }
    for(let i=0;i<=32;i++){
      const f=i/16-1,side=width*f,bend=.4-.93*f*f;
      const ripple=Math.sin(f*12+clock*10)+.45*Math.sin(f*32-clock*8);
      const h=(1.04+.16*ripple-.59*f*f)*power;
      const u=x-dz*side+dx*bend,v=z+dx*side+dz*bend;
      const curl=.26+.09*ripple;
      ribbons.pair(i===0,u,h,v,u+dx*curl,h+.098*power,v+dz*curl,ice,foam,.94,.78);
      const p=(clock*2.7+i*.617)%1,k=(.05+.88*p)*power;
      draw(crystals,foam,u+dx*k,h+p*(1-p)*1.63,v+dz*k,.035,.083,.033,.38,i,p*3);
      if(i%3===0)light(sea,u,h,v,1.3*power,.38);
    }
  }

  function siphon(x:number,z:number,give:boolean){
    const dx=x-tip.x,dz=z-tip.z,length=Math.max(.001,Math.hypot(dx,dz));
    const ax=-dz/length,az=dx/length;
    for(let j=0;j<2;j++){
      const tint=j?0x55ff9e:0x64b6ff;
      for(let i=0;i<=38;i++){
        const f=i/38, phase=f*17+(give?-1:1)*clock*9+Math.PI*j;
        const env=Math.sin(f*Math.PI),bend=.2*Math.cos(phase)*env;
        const u=tip.x+dx*f+ax*bend,v=tip.z+dz*f+az*bend;
        const y=tip.y+(1-tip.y)*f+env*(.3+.2*Math.sin(phase));
        const surge=unit(Math.cos(phase*2)),r=.024+.036*surge;
        ribbons.pair(i===0,u,y-r,v,u,y+r,v,tint,foam,.8,.85);
        if(i%2===0)light(tint,u,y,v,.48+.16*surge,.23+.28*surge);
      }
    }
    light(give?ice:0x73ff92,tip.x,tip.y,tip.z,1.1,.97);
    light(give?0x73ff92:ice,x,1,z,1.4,.95);
  }

  function nova(x:number,z:number,life:number){
    const p=unit(1-life/.6),open=unit(p*5.4),fade=1-p*p;
    light(ice,x,.25,z,3.3*fade,1.25*fade);
    // Trailing slivers land just behind the first burst. The floor stays visible.
    for(let j=0;j<3;j++){
      const fall=unit((p-j*.035)*4.8);
      if(fall>=1)continue;
      const h=.09+4.6*(1-fall),u=x+.44*(j-1)+.13*h,v=z+.21*j;
      draw(crystals,ice,u,h,v,.085*(1-fall),1.3*(1-fall),.085*(1-fall),0,0,-.13);
      light(foam,u,h,v,.39,.75);
    }
    for(let i=0;i<14;i++){
      const a=tau*i/14+Math.cos(i*4.8)*.058,r=2.65*Math.sqrt(p)*(.71+.26*Math.sin(i*9));
      const h=(.45+.74*(.5+.5*Math.cos(i*5.1)))*open*fade;
      const u=x+r*Math.sin(a),v=z+r*Math.cos(a);
      draw(body,sea,u,.42*h,v,.115*fade,h*.56,.122*fade,.41,a);
      draw(crystals,foam,u,.53*h,v,.08*fade,h*.62,.078*fade,.46,a);
      draw(crystals,ice,u,.18+4*p*(1-p),v,.04*fade,.11*fade,.053*fade,i*p,a,1.3*p);
    }
  }
  function rise(x:number,z:number,glowTime:number){
    const p=unit(1-glowTime/1.2),bend=Math.sin(Math.PI*p);
    for(let i=0;i<21;i++){
      const f=(p+i*.061)%1,a=i*2.4+.29*p,r=.66+.24*f;
      const h=.34*bend*(1-f),u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;
      draw(crystals,i%2?gold:0xfff7cf,u,.08+f*2.3,v,.028*bend,h,.023*bend);
      light(gold,u,.26+f*2.3,v,.66,h*2);
    }
  }
  function update(game:Defense,camera:T.Camera,muzzle:T.Object3D,time:number,dt:number){
    const {magic,hero}=game;
    clock=time;
    cameraQ.copy(camera.quaternion);
    for(const b of batches)b.count=0;
    for(let i=0;i<magic.summons.length;i++){
      const a=magic.summons[i]!;
      const build=unit(Math.min(60-a.life,a.life)*2.7);
      spirit(a.x,a.z,a.yaw,build*(.88+.049*a.rank),a.attack,time+1.16*i,false);
    }
    for(const b of magic.bolts){
      const f=unit(1-b.life/.2);
      for(let i=0;i<6;i++){
        const p=unit(f-i*.038),r=(1-i*.14);
        const x=b.x+(b.toX-b.x)*p,z=b.z+(b.toZ-b.z)*p,y=1+.64*p*(1-p);
        light(sea,x,y,z,.56*r,.66);
        if(i===0)draw(crystals,foam,x,y,z,.058,.076,.058);
      }
    }
    for(const w of magic.waves){
      const power=unit(w.remaining/1.45);
      if(w.ultimate)spirit(w.x,w.z,Math.atan2(-w.dx,-w.dz),.76*power,.78,time+w.z*.22,true);
      else crest(w.x,w.z,w.dx,w.dz,w.width,power);
    }
    if(magic.link){
      muzzle.getWorldPosition(tip);
      siphon(magic.link.target.x,magic.link.target.z,magic.link.give);
    }
    if(magic.aura>0)for(const e of game.enemies){
      if((e.x-hero.x)**2+(e.z-hero.z)**2>magic.aura**2||e.frozen>0)continue;
      for(let i=0;i<5;i++){
        const a=e.id+i*tau/5,p=(time*.85+.23*i+e.id*.14)%1;
        draw(crystals,ice,e.x+.42*Math.cos(a),.07+.34*p,e.z+.42*Math.sin(a),.034,.086*Math.sin(Math.PI*p),.034,-.17,a);
      }
      light(ice,e.x,.14,e.z,1.34,.31);
    }
    for(const n of magic.novas)nova(n.x,n.z,n.life);
    if(magic.levelGlow>0)rise(hero.x,hero.z,magic.levelGlow);
    barrier=unit(barrier+dt*(magic.shield?5:-7));
    shield.position.set(hero.x,1,hero.z);
    shield.visible=barrier>0&&camera.position.distanceToSquared(shield.position)>1.13;
    shield.scale.set(.78,1.09,.79).multiplyScalar(.87+.13*barrier+.013*Math.sin(time*4));
    shield.material.uniforms.phase!.value=time;
    shield.material.uniforms.power!.value=barrier;
    ribbons.commit();
    for(const b of batches){
      b.visible=b.count>0;
      if(b.visible){b.instanceMatrix.needsUpdate=true;b.instanceColor!.needsUpdate=true;}
    }
  }
  function dispose(){
    root.removeFromParent();
    for(const mesh of batches){
      mesh.dispose();mesh.geometry.dispose();
      (mesh.material as T.Material).dispose();
    }
    for(const mesh of [ribbons.mesh,shield]){mesh.geometry.dispose();mesh.material.dispose();}
    soft.dispose();root.clear();
  }
  return {update,dispose};
}
