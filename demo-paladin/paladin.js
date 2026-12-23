import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {regalia} from './regalia.js';

const {sin,cos,PI}=Math, tau=PI*2;
function surfaceMaps(){
  if(typeof document==='undefined')return {map:null,chain:null};
  // Layer stippling, forging marks, long hairline scratches and a few burnished edges.
  const canvas=document.createElement('canvas'),n=canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');
  let seed=453;
  const random=()=> (seed=Math.imul(seed,16807)>>>0)/4294967296;
  const img=c.createImageData(n,n);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const v=205+random()*48+6*sin(y*.87)+6*sin(x*.103+sin(y*.02))+4*cos(y*.053+x*.02);
    img.data.set([v,v,v,255],(y*n+x)*4);
  }
  c.putImageData(img,0,0);
  for(let i=0;i<440;i++){
    const x=random()*n,y=random()*n,r=3+random()*46;
    const wash=c.createRadialGradient(x,y,0,x,y,r);
    wash.addColorStop(0,'#23140840');wash.addColorStop(1,'#23140800');
    c.fillStyle=wash;c.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let i=0;i<2600;i++){
    const x=random()*n,y=random()*n,a=random()*PI,l=random()**5*75+2;
    c.strokeStyle=i%3?'#170f0755':'#ffffffac'; c.lineWidth=random()*.95;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+l*cos(a),y+l*sin(a));c.stroke();
  }
  const map=new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  const mailCanvas=document.createElement('canvas');mailCanvas.width=mailCanvas.height=128;
  const m=mailCanvas.getContext('2d');
  m.fillStyle='#131313';m.fillRect(0,0,128,128);
  for(let j=-1;j<=16;j++)for(let i=-1;i<=8;i++){
    m.beginPath();m.ellipse(i*16+(j%2)*8,j*8,7,5,j%2?.4:-.4,0,tau);
    m.lineWidth=3;m.strokeStyle='#818181';m.stroke();
    m.lineWidth=1.5;m.strokeStyle='#ddd';m.stroke();
  }
  const chain=new T.CanvasTexture(mailCanvas);chain.wrapS=chain.wrapT=T.RepeatWrapping;chain.repeat.set(7,3);
  return {map,chain};
}
function finishes(){
  const {map,chain}=surfaceMaps();
  const mat=(color,metalness,roughness,bumpScale=.0016)=>new T.MeshStandardMaterial({
    color,metalness,roughness,map,bumpMap:map,bumpScale,roughnessMap:map,side:T.DoubleSide});
  const mail=new T.MeshStandardMaterial({color:0x535456,metalness:.7,roughness:.58,map:chain,bumpMap:chain,bumpScale:.004});
  return {steel:mat(0x97a5b4,.85,.36),gold:mat(0xe6ae56,.84,.34),blue:mat(0x153762,.66,.37),
    iron:mat(0x26334a,.76,.45),leather:mat(0x492719,.12,.77,.003),mail,
    velvet:mat(0x751024,.05,.88,.002),black:mat(0x08080b,.05,.9),cloth:mat(0x142b55,.08,.83,.002)};
}

export function paladin({compact=false}={}){
  const {steel,gold,blue,iron,leather,mail,velvet,black,cloth}=finishes();
  const root=new T.Group(),sculpt=new T.Group();
  const bones=[],bind=new Map();
  function joint(parent,name,x,y,z){
    const bone=new T.Bone(),position=new T.Vector3(x,y,z);
    bone.name=name;
    bone.position.copy(position);
    if(parent!==root)bone.position.sub(bind.get(parent));
    parent.add(bone);bones.push(bone);bind.set(bone,position);
    return bone;
  }
  const hips=joint(root,'hips',0,1,0);
  const torso=joint(hips,'torso',0,1,0);
  const head=joint(torso,'head',0,1.67,0);
  const mantle=joint(torso,'mantle',0,1.56,-.2);
  const hem=joint(mantle,'hem',0,.9,-.42);
  const legs=[],arms=[];
  // Surfaces are built around the local vertical axis. Partial arcs form overlapping plates.
  let part=sculpt,owner=hips;
  const V=(...xyz)=>new T.Vector3(...xyz);
  function put(g,m,x=0,y=0,z=0){
    const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);
    mesh.userData.joint=bones.indexOf(owner);part.add(mesh);return mesh;
  }
  function patch(m,cols,rows,fn){
    const p=[],uv=[],indices=[];
    for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows,a=j*(cols+1)+i;
      p.push(...fn(u,v));uv.push(u,v);
      if(i<cols&&j<rows)indices.push(a,a+1,a+cols+1,a+1,a+cols+2,a+cols+1);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
    return put(g,m);
  }
  function plate(m,profile,arc=PI,offset=0,cols=compact?22:36){
    return patch(m,cols,profile.length-1,(u,v)=>{
      const [y,w,d=w,z=0,dip=0]=profile[Math.round(v*(profile.length-1))];
      const a=(2*u-1)*arc+offset;
      return [w*sin(a),y-dip*Math.max(0,cos(a))**4,z+d*cos(a)];
    });
  }
  function oval(m,x,y,z,w,h,d){
    return put(new T.SphereGeometry(1,compact?9:14,compact?6:9).scale(w,h,d),m,x,y,z);
  }
  function cord(m,r,points,segments=16){
    const steps=compact?Math.max(4,Math.ceil(segments*.62)):segments;
    return put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),steps,r,compact?4:6,false),m);
  }
  function arc(m,y,w,d,r,z=0,dip=0,angle=PI,start=0){
    cord(m,r,Array.from({length:25},(_,i)=>{
      const a=start+angle*(i/12-1);return [w*sin(a),y-dip*Math.max(0,cos(a))**4,z+d*cos(a)];
    }),32);
  }
  function gem(x,y,z,r){
    oval(gold,x,y,z,r*1.34,r*1.34,r*.53);
    const jewel=new T.MeshStandardMaterial({color:0x1a90bd,metalness:.35,roughness:.15,emissive:0x064e7c});
    put(new T.IcosahedronGeometry(r,0).scale(.94,1,.67),jewel,x,y,z+.004);
  }
  function begin(x,y,z,rx=0,ry=0,rz=0){
    const group=new T.Group();part.add(group);group.position.set(x,y,z);
    group.rotation.set(rx,ry,rz);part=group;
  }
  function end(){part=part.parent}
  // Articulated sabatons, fluted greaves, poleyns and a mail foundation.
  for(const s of [-1,1]){
    const thigh=joint(hips,'thigh'+s,.172*s,1,s*.065);
    const shin=joint(thigh,'shin'+s,.172*s,.55,s*.065);
    const foot=joint(shin,'boot'+s,.172*s,.14,s*.065);
    legs.push({s,thigh,shin,foot});
    begin(.172*s,0,s*.065,0,s*.19,-s*.028);
    owner=foot;
    oval(black,0,.049,.065,.106,.048,.191);
    plate(iron,[[.016,.099,.175,.063],[.042,.106,.19,.07],[.09,.096,.181,.071],[.17,.074,.083,0]]);
    for(let i=0;i<5;i++){
      const z=.20-i*.044,y=.083+i*.015,w=.087+i*.002;
      plate(steel,[[y-.047,w,.081,z-.021],[y,w,.075,z-.016],[y+.028,w*.85,.064,z-.021]],1.74);
      arc(i===0?gold:iron,y,w,.075,.004,z-.016,0,1.74);
    }
    owner=shin;
    plate(mail,[[.11,.061],[.49,.074],[.57,.098]]);
    plate(steel,[[.121,.096,.096],[.145,.098,.104],[.25,.078,.088],[.36,.101,.109,-.008],[.457,.111,.117],[.49,.11,.119]]);
    for(const [y,w] of [[.15,.098],[.455,.112]])arc(gold,y,w,w+.006,.008);
    for(const f of [-1,0,1])cord(f?iron:gold,f?.003:.006,[[f*.041,.154,.104],[f*.027,.25,.09],[f*.044,.36,.1],[f*.057,.459,.117]]);
    plate(iron,[[.48,.115,.121],[.535,.125,.137],[.604,.109,.113]]);
    oval(steel,0,.55,.085,.114,.108,.083);
    arc(gold,.569,.121,.151,.009,.014,.052,1.57);
    oval(gold,.12*s,.548,.008,.014,.041,.042);
    owner=thigh;
    plate(mail,[[.53,.094],[.61,.098],[.92,.119],[1.059,.126]]);
    plate(steel,[[.605,.11,.112],[.63,.112,.122],[.823,.139,.142],[.935,.134,.145]]);
    arc(gold,.625,.112,.123,.006);
    end();
  }
  owner=hips;
  plate(mail,[[.783,.283,.18],[1.075,.235,.17]]);
  owner=torso;
  plate(mail,[[1,.235,.17],[1.18,.235,.17],[1.47,.294,.173],[1.6,.221,.14]]);
  // Embroidered split surcoat.
  for(const {s,thigh} of legs){
    owner=thigh;
    const tab=(u,v)=>[s*(.014+.126*u+.03*(1-v)),.51+.51*v+.052*u,.235-.034*v-.015*u+.012*sin(8*u+v)];
    patch(cloth,16,12,tab);
    for(const u of [.04,.94])cord(gold,.004,[0,.3,.6,1].map(v=>tab(u,v)));
    cord(gold,.007,[0,.2,.4,.6,.8,1].map(u=>tab(u,.04)));
    begin(s*.205,.96,.124,-.18,s*.35,s*.18);
    for(let i=0;i<4;i++){
      const y=-.228+.06*i;
      plate(i===3?blue:steel,[[y,.136,.087,0,.041],[y+.029,.136,.089,0,.039],[y+.09,.122,.077]],1.41);
      arc(i?iron:gold,y,.136,.087,.006,0,.041,1.41);
    }
    end();
  }
  owner=torso;
  plate(leather,[[.95,.27,.204],[1.046,.265,.197]]);
  for(const y of [.957,1.04])arc(gold,y,.27,.205,.005);
  for(let k=-5;k<=5;k++)oval(gold,.27*sin(.29*k),.997,.203*cos(.29*k),.011,.011,.011);
  oval(gold,0,.997,.202,.071,.059,.015);
  oval(iron,0,.997,.215,.055,.045,.012);gem(0,.997,.23,.027);
  for(let i=0;i<3;i++){
    const y=1.073+i*.066,w=.244+i*.013,d=.171+i*.015;
    plate(iron,[[y,w,d,0,.034],[y+.02,w,d,0,.034],[y+.11,w-.003,d+.008]]);
    arc(i?steel:gold,y,w,d,.006,0,.034);
  }
  plate(steel,[[1.206,.258,.189,0,.083],[1.267,.267,.202,0,.067],[1.392,.314,.227,.004,.033],[1.467,.315,.214,0,.016],[1.55,.282,.176],[1.604,.176,.134],[1.62,.13,.126]]);
  arc(gold,1.21,.259,.19,.012,0,.081);
  arc(iron,1.247,.265,.199,.004,0,.069);
  // Chased rays follow the convex breastplate.
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const y=1.319+i*.034;
      cord(i===4?gold:iron,.005,[[0,1.182+i*.049,.215+i*.005],[s*.095,y-.065,.213],[s*.17,y,.197],[s*.24,y+.046,.15]]);
    }
    cord(gold,.013,[[0,1.363,.242],[s*.104,1.393,.227],[s*.203,1.459,.17],[s*.225,1.573,.12]]);
    for(let i=0;i<6;i++){
      const a=.18+i*.24;
      cord(gold,.006,[[.039*s,1.408,.239],[s*.07*sin(a),1.414+.075*cos(a),.23],[s*.135*sin(a),1.424+.099*cos(a),.21]]);
    }
  }
  gem(0,1.417,.241,.046);
  plate(mail,[[1.56,.129],[1.79,.121]]);
  for(let i=0;i<3;i++){
    const y=1.592+i*.036,w=.245-.033*i;
    plate(iron,[[y,w,w*.85,0,.087],[y+.026,w-.013,w*.85-.006,0,.06],[y+.05,w-.025,w*.85-.017]]);
    arc(gold,y,w,w*.85,.008,0,.087);
  }
  for(const s of [-1,1]){
    // Layered fan-shaped pauldrons.
    const elbow=V(.402*s,1.22,-.019),hand=V(s*.448,1.077,s<0?.317:.274);
    const upper=joint(torso,'arm'+s,.335*s,1.54,0);
    const lower=joint(upper,'elbow'+s,...elbow);
    const grip=joint(lower,'hand'+s,...hand);
    arms.push({s,upper,lower,grip});
    owner=upper;
    begin(.335*s,1.54,0,0,0,s*.17);
    oval(mail,0,-.153,0,.117,.257,.115);
    for(let i=0;i<3;i++){
      const r=.145+i*.016,y=-.229+i*.062;
      plate(i===1?iron:steel,[[y,r,r],[y+.025,r,r],[y+.087,r-.022,r-.02]]);
      arc(i?iron:gold,y,r,r,.007);
    }
    plate(blue,[[-.049,.199,.196],[-.024,.203,.201],[.056,.19,.19],[.115,.152,.161],[.148,.088,.09],[.16,0,0]]);
    arc(gold,-.045,.201,.199,.013);
    arc(gold,-.007,.203,.2,.004);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      oval(gold,.204*sin(a),-.026,.202*cos(a),.009,.009,.009);
      cord(gold,.005,[[.206*sin(a),0,.205*cos(a)],[.189*sin(a),.073,.19*cos(a)],[.138*sin(a),.131,.143*cos(a)],[0,.17,0]],12);
    }
    oval(gold,0,.158,0,.071,.018,.071);
    end();
    owner=lower;
    oval(iron,...elbow,.115,.122,.121);
    oval(gold,elbow.x+s*.107,1.22,-.019,.017,.062,.063);
    const delta=elbow.clone().sub(hand);
    begin(...hand);
    part.quaternion.setFromUnitVectors(V(0,1,0),delta.clone().normalize());
    plate(steel,[[.065,.077],[.107,.087],[.24,.109],[delta.length()-.03,.116]]);
    for(const [h,w] of [[.076,.085],[.11,.088],[delta.length()-.048,.116]])arc(gold,h,w,w,.008);
    end();
    owner=grip;
    oval(leather,...hand,.09,.099,.077);
    for(let j=0;j<4;j++){
      const y=hand.y-.06+j*.039;
      oval(steel,hand.x,y,hand.z+.046,.077,.024,.051);
      oval(iron,hand.x+s*.038,y,hand.z+.08,.021,.021,.018);
    }
    oval(steel,hand.x-s*.057,hand.y+.019,hand.z+.068,.033,.065,.037).rotation.z=s*.36;
  }

  // Great helm, deep shadow within the ocular slit, projecting visor and gilded comb.
  owner=head;
  begin(0,1.67,0);
  plate(iron,[[.004,.106,.099],[.049,.139,.132],[.166,.151,.16],[.243,.145,.15],[.294,.108,.109],[.322,.052,.058],[.328,0,0]]);
  plate(black,[[.104,.153,.176],[.206,.155,.177]],1.57);
  plate(steel,[[.018,.113,.147,.017,.042],[.081,.143,.172,.018,.046],[.139,.158,.19,.012,.041],[.174,.157,.18,.009,.031]],1.64);
  arc(gold,.019,.115,.148,.008,.017,.042,1.63);
  arc(gold,.172,.157,.18,.006,.009,.031,1.64);
  for(const s of [-1,1]){
    oval(gold,s*.151,.174,0,.019,.034,.034);
    oval(blue,s*.168,.174,0,.006,.022,.022);
    for(let k=1;k<=6;k++){
      const a=s*(.074+k*.134);
      cord(black,.006,[[.146*sin(a),.057+.044*Math.abs(a),.019+.175*cos(a)],[.157*sin(a),.115+.023*Math.abs(a),.016+.19*cos(a)]],4);
    }
    cord(gold,.006,[[s*.012,.171,.195],[s*.05,.216,.177],[s*.089,.25,.137],[s*.122,.257,.083]]);
  }
  plate(steel,[[.205,.163,.185,.003,.035],[.229,.158,.17],[.26,.148,.155],[.303,.113,.116],[.332,.061,.062],[.342,0,0]]);
  arc(gold,.207,.162,.185,.009,.004,.035);
  arc(blue,.238,.16,.166,.006,0,.024);
  cord(gold,.011,[[0,-.021,.164],[0,.085,.206],[0,.156,.195],[0,.233,.171],[0,.319,.094],[0,.348,-.021],[0,.289,-.121],[0,.143,-.161]],28);
  gem(0,.219,.184,.022);
  // Horsehair plume, swept backwards in narrow overlapping ribbons.
  const strands=compact?16:40;
  for(let i=0;i<strands;i++){
    const k=i/(strands-1)-.5;
    patch(i%4?velvet:leather,compact?2:3,compact?12:18,(u,t)=>{
      const v=k+.115*(u-.5);
      return [v*(.064+.21*t)+.042*t*t,.316+.157*sin(t*PI*1.1)-.16*t*t+.038*cos(6*k)*t-.04*v*v,
        -.015-.346*t+.016*sin(i*2)*t];
    });
  }
  end();owner=mantle;
  const cloak=(u,v)=>{
    const a=(u-.5)*2;
    return [a*(.32+.244*v)+.071*v*v,1.588-1.466*v+.051*cos(u*25)*v+.045*a*a,
      -.203-.244*v-.115*sin(v*PI)+.126*a*a+(.01+v*.054)*sin(45*u+v)];
  };
  patch(velvet,compact?60:90,compact?25:46,cloak);
  for(const u of [.017,.983])cord(gold,.006,[0,.2,.4,.6,.8,1].map(v=>cloak(u,v)));
  // Heraldry follows the cloth folds instead of floating on a flat plane.
  function stitch(x,y){
    const p=cloak(.5+x,.33+y*.56);
    p[2]-=.003;
    return p;
  }
  patch(gold,96,2,(u,v)=>stitch((.098+v*.014)*sin(u*tau),(.098+v*.014)*cos(u*tau)));
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    patch(gold,6,20,(u,v)=>{
      const r=.121+v*(i%3===0?.164:.084),w=(u-.5)*.05*(1-v);
      return stitch(r*sin(a)+w*cos(a),r*cos(a)-w*sin(a));
    });
  }
  patch(gold,12,16,(u,v)=>stitch((u-.5)*.122*(1-Math.abs(2*v-1)),.161*(v-.5)));
  const {shield,hammer}=regalia(steel,gold,blue,leather);
  arms[0].grip.add(hammer);hammer.rotation.set(.13,-.14,.235);
  arms[1].grip.add(shield);shield.rotation.set(-.12,.37,-.09);
  const muzzle=new T.Object3D();
  muzzle.name='muzzle';muzzle.position.set(0,.48,0);hammer.add(muzzle);

  // One skeleton and one draw per armor finish. Hard plates use a single bone;
  // the cape and its embroidery share a blend down the length of the fabric.
  const buckets=new Map();
  const mantleIndex=bones.indexOf(mantle),hemIndex=bones.indexOf(hem);
  sculpt.updateMatrixWorld(true);
  sculpt.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry;
    g.applyMatrix4(o.matrixWorld);
    const pos=g.getAttribute('position'),bone=o.userData.joint;
    const indices=new Uint16Array(pos.count*4),weights=new Float32Array(pos.count*4);
    for(let i=0;i<pos.count;i++){
      const mix=bone===mantleIndex?1-T.MathUtils.smoothstep(pos.getY(i),.38,1.26):0;
      indices[4*i]=bone;indices[4*i+1]=hemIndex;
      weights[4*i]=1-mix;weights[4*i+1]=mix;
    }
    g.setAttribute('skinIndex',new T.BufferAttribute(indices,4));
    g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
    if(!buckets.has(o.material))buckets.set(o.material,[]);
    buckets.get(o.material).push(g);
  });
  root.updateMatrixWorld(true);
  const rig=new T.Skeleton(bones);
  for(const [material,gs] of buckets){
    const mesh=new T.SkinnedMesh(mergeGeometries(gs),material);
    mesh.bind(rig,new T.Matrix4());
    mesh.boundingSphere=new T.Sphere(V(0,1.15,0),1.75);
    mesh.castShadow=mesh.receiveShadow=true;
    root.add(mesh);
  }
  sculpt.clear();buckets.clear();
  root.name='Dawn sentinel';
  let previous,phase=0,run=0;
  function pose(t,{moving=false,attack=0,hurt=0,cast=0,windup=0}={}){
    const dt=previous===undefined?0:Math.min(.1,Math.max(0,t-previous));
    previous=t;
    run=T.MathUtils.damp(run,moving?1:0,18,dt);
    phase+=dt*11.6*run;
    const step=sin(phase),gait=step*run;
    // The strike starts at contact (attack=1). Follow through, then recover.
    const swing=T.MathUtils.smoothstep(attack,0,.93);
    const follow=sin(PI*attack)*attack;
    const lift=windup*(1-swing),spell=cast*(1-swing);
    const absorb=hurt*(1-swing);
    const sink=run*(.012+.056*step*step)+.044*absorb+.033*swing;
    hips.position.y=1-sink;
    for(const {s,thigh,shin,foot} of legs){
      // Two-link solve to keep the stance foot on the floor while the other swings.
      const rise=Math.max(0,s*cos(phase))*run;
      const forward=.309*s*gait,drop=.86-sink-.183*rise;
      const bend=Math.acos(T.MathUtils.clamp((drop*drop+forward*forward-.45**2-.41**2)/(.9*.41),-1,1));
      thigh.rotation.x=-Math.atan2(forward,drop)-Math.atan2(.41*sin(bend),.45+.41*cos(bend));
      shin.rotation.x=bend;
      foot.rotation.x=.31*rise*(1-s*step)-thigh.rotation.x-bend;
    }
    torso.position.y=.006*sin(t*1.93);
    torso.rotation.set(.105*run+.22*swing+.19*follow-.15*absorb-.095*lift-.11*spell,
      -.14*gait+.25*swing+.22*follow-.39*lift-.18*absorb,.055*cos(phase)*run+.07*absorb,'YXZ');
    head.rotation.y=.09*sin(.76*t)-.06-.8*torso.rotation.y;
    head.rotation.x=.023*sin(1.93*t+.4)-.76*torso.rotation.x-.18*spell;
    mantle.rotation.x=.20*run+.19*absorb+.05*run*sin(phase);
    mantle.rotation.y=-.38*torso.rotation.y;
    hem.rotation.set(.16*run+.13*run*cos(phase)+.23*swing,.1*gait,.052*run*cos(phase));

    for(const {s,upper,lower,grip} of arms){
      const weapon=s<0;
      const pump=s*gait*(weapon?.25:.15)*(1-swing)*(1-lift)*(1-spell);
      if(weapon){
        upper.rotation.set(pump-1.44*swing+.23*follow-1.59*lift-2.08*spell,
          .14*swing-.15*lift,-.16*lift-.23*spell-.1*swing,'YXZ');
        lower.rotation.x=.91*swing-.46*lift+.2*spell;
        // Compensate for elbow flexion so the haft follows a downward arc.
        grip.rotation.set(1.36*swing+.52*follow-.68*lift-.24*spell-upper.rotation.x-lower.rotation.x,
          .06*swing,-.21*swing-.23*lift);
      }else{
        upper.rotation.set(pump-.64*absorb+.12*swing-.16*spell,-.32*absorb,.19*swing);
        lower.rotation.x=-.15*absorb-.16*lift;
        grip.rotation.set(-upper.rotation.x-lower.rotation.x+.15*absorb,-.23*absorb+.14*swing,.12*lift);
      }
    }
  }
  function dispose(){
    const resources=new Set([rig]);
    root.traverse(obj=>{
      if(!obj.isMesh)return;
      resources.add(obj.geometry);resources.add(obj.material);
      for(const value of Object.values(obj.material))if(value?.isTexture)resources.add(value);
    });
    for(const item of resources)item.dispose();
    root.removeFromParent();
  }
  return {root,muzzle,pose,dispose};
}
