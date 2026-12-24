import * as T from 'three';

// Keep repeated castings local to each piece so the board can batch by finish.
function workshop(){
  const root=new T.Group();
  const paint=(color:number,metalness=.08,glow=0)=>new T.MeshStandardMaterial({
    color,metalness,roughness:metalness>.4?.32:.68,emissive:glow,flatShading:true
  });
  type Paint=ReturnType<typeof paint>;
  const shapes=new Map<string,T.BufferGeometry>();
  function place(key:string,shape:()=>T.BufferGeometry,m:Paint,x:number,y:number,z:number,yaw:number){
    let g=shapes.get(key);
    if(!g){g=shape();shapes.set(key,g);}
    const mesh=new T.Mesh(g,m);
    mesh.position.set(x,y,z);mesh.rotation.y=yaw;mesh.castShadow=mesh.receiveShadow=true;
    root.add(mesh);
    return mesh;
  }
  function tier(m:Paint,x:number,z:number,y:number,h:number,r:number,tip=r,n=8){
    return place([h,r,tip,n].join(','),()=>new T.CylinderGeometry(tip,r,h,n),m,x,y+h/2,z,Math.PI/n);
  }
  function block(m:Paint,x:number,z:number,y:number,w:number,h:number,d:number,yaw=0){
    return place('box',()=>new T.BoxGeometry(),m,x,y+h/2,z,yaw).scale.set(w,h,d);
  }
  return {root,paint,tier,block};
}

export function citadel():T.Group{
  const {root,paint,tier,block}=workshop();
  const stone=paint(0xf0dbac),shadow=paint(0xa08469),slate=paint(0x22498e,.31);
  const gold=paint(0xffbd4d,.55),night=paint(0x112043),aqua=paint(0x6cefff,.18,0x24d5eb);
  const silk=paint(0x0196a4,.1,0x002d38);
  tier(shadow,0,0,0,.105,1.01,.94);
  tier(gold,0,0,.105,.034,.952);
  tier(stone,0,0,.139,.062,.92,.88);
  tier(night,0,0,.201,.014,.77);
  // Rampart walk and merlons. Leave the centre of the south wall for the gate.
  for(let k=0;k<4;k++){
    const angle=k*Math.PI/2,s=Math.sin(angle),c=Math.cos(angle);
    block(stone,.52*s,.52*c,.19,1,.257,.124,angle);
    block(gold,.52*s,.52*c,.447,1,.037,.16,angle);
    for(let j=-2;j<=2;j++){
      if(!k&&!j)continue;
      block(stone,.52*s+j*.166*c,.52*c-j*.166*s,.484,.09,.083,.118,angle);
    }
    const x=.49*(s+c),z=.49*(c-s);
    tier(shadow,x,z,.14,.156,.216,.175);
    tier(stone,x,z,.296,.363,.175);
    tier(gold,x,z,.659,.046,.198);
    tier(slate,x,z,.705,.278,.223,.034);
    tier(gold,x,z,.983,.111,.051,0);
    block(night,x,z+.163,.463,.059,.14,.022);
    if(z<0){
      tier(gold,x,z,1.01,.308,.015,.012,5);
      block(silk,x+.097,z,1.16,.19,.12,.027);
      block(gold,x+.195,z,1.16,.018,.12,.027);
    }
  }
  for(let i=0;i<3;i++)block(shadow,0,.858-i*.08,.065+i*.046,.348,.061,.115);
  block(shadow,0,.59,.18,.375,.378,.2);
  block(night,0,.695,.19,.217,.243,.02);
  block(night,0,.695,.359,.152,.152,.02);
  block(gold,0,.599,.56,.408,.048,.25);
  block(aqua,0,.695,.505,.074,.048,.022);
  tier(stone,0,0,.21,.492,.455,.401);
  tier(gold,0,0,.702,.056,.458);
  tier(slate,0,0,.758,.269,.495,.245);
  tier(stone,0,0,1.027,.175,.245);
  tier(gold,0,0,1.202,.051,.285);
  tier(night,0,0,1.253,.023,.24);
  for(const sign of [-1,1]){
    tier(gold,sign*.214,0,1.25,.221,.052,0,5);
    block(silk,sign*.246,.385,.33,.133,.362,.048);
    block(gold,sign*.246,.412,.363,.11,.029,.014);
  }
  tier(aqua,0,0,1.253,.161,.033,.149,6);
  tier(aqua,0,0,1.414,.236,.149,0,6);
  return root;
}

export function outpost(alive:boolean,destroyed:number):T.Group{
  const {root,paint,tier,block}=workshop();
  const stone=paint(0x40374e),iron=paint(0x17132a,.35),trim=paint(0xab6751,.47);
  const blood=paint(0xff3247,.14,0xee0625),ember=paint(0x8c0d26,.2,0x640119);
  tier(iron,0,0,0,.074,.963,.91);
  tier(alive?trim:stone,0,0,.074,.034,.911);
  tier(stone,0,0,.108,.055,.884,.807);
  if(!alive){
    tier(iron,0,0,.163,.022,.511);
    for(let i=0;i<9;i++){
      const a=i*2.4,r=.14+.047*i;
      block(i%2?stone:trim,r*Math.sin(a),r*Math.cos(a),.156,.16,.06+.046*(i%3),.22,a);
    }
    return root;
  }
  tier(iron,0,0,.16,.233,.492,.321,6);
  tier(trim,0,0,.393,.038,.389,.332,6);
  tier(ember,0,0,.431,.052,.317,.245,6);
  tier(blood,0,0,.483,.206,.071,.204,5);
  tier(blood,0,0,.689,.291,.204,0,5);
  for(let i=0;i<6;i++){
    const a=(i+.5)*Math.PI/3,x=.366*Math.sin(a),z=.366*Math.cos(a);
    tier(iron,x,z,.163,.414,.132,.065,4);
    tier(trim,x,z,.553,.044,.092,.066,4);
    tier(stone,x,z,.597,.166,.07,0,4);
  }
  for(let i=0;i<3;i++){
    const a=Math.PI+i*2*Math.PI/3,x=.676*Math.sin(a),z=.676*Math.cos(a);
    tier(iron,x,z,.163,.082,.159,.139,6);
    if(i<destroyed)continue;
    tier(stone,x,z,.245,.209,.123,.092,6);
    tier(trim,x,z,.454,.048,.15,.131,6);
    tier(blood,x,z,.502,.142,.093,0,5);
  }
  return root;
}
