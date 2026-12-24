import * as T from 'three';

type XY=[number,number];
type XYZ=[number,number,number];

/** Full-size equipment exhibits, with the decorated side facing positive Z. */
export function armory(code:string):T.Group {
  const root=new T.Group(),pi=Math.PI;
  const finish=(color:number,metalness=.79,roughness=.27,emissive=0)=>
    new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:1.3});
  const gold=finish(0xe9a745),edge=finish(0xffda8b),steel=finish(0xb5d1e1,.91,.2);
  const dark=finish(0x24304a),blue=finish(0x164387,.51,.2),hide=finish(0x512319,.07,.7);
  const ivory=finish(0xe1d6ac,.08,.47),wood=finish(0x692f13,.06,.64);
  const red=finish(0x9b0511,.32,.18,0x6c0202),ice=finish(0x32cfff,.19,.14,0x076dff);
  const violet=finish(0x8227db,.33,.14,0x4706cf),leaf=finish(0x24e87e,.14,.2,0x039638);
  function put(mat:T.Material,g:T.BufferGeometry,x=0,y=0,z=0,rz=0,rx=0){
    g.rotateX(rx).rotateZ(rz).translate(x,y,z);
    const m=new T.Mesh(g,mat);
    root.add(m);
    return m;
  }
  function plate(mat:T.Material,pts:XY[],z:number,depth=.04,b=.012){
    const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
    shape.closePath();
    return put(mat,new T.ExtrudeGeometry(shape,{depth,bevelThickness:b,bevelSize:b,bevelSegments:2}),0,0,z-depth/2);
  }
  function rod(mat:T.Material,y:number,r:number,h:number,r2=r,z=0){
    return put(mat,new T.CylinderGeometry(r,r2,h,32),0,y,z);
  }
  function rivet(x:number,y:number,z:number,r=.024,m=gold){
    put(m,new T.SphereGeometry(r,10,8),x,y,z);
  }
  function jewel(mat:T.Material,x:number,y:number,z:number,r:number,h=r*1.4){
    for(const [material,k,d] of [[gold,1,0],[dark,.85,.025],[mat,.73,.052]] as const)
      put(material,new T.OctahedronGeometry(1).scale(r*k,h*k,r*.54*k),x,y,z+d);
  }
  function wire(mat:T.Material,r:number,...points:XYZ[]){
    put(mat,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),24,r,7,false));
  }
  function band(y:number,r:number,thickness=.021,m=gold){
    put(m,new T.TorusGeometry(r,thickness,8,36),0,y,0,0,pi/2);
  }
  function grip(y:number,len:number,r:number,horizontal=false){
    const start=root.children.length;
    rod(hide,0,r,len);
    for(let j=-4;j<=4;j++){
      put(j===0?gold:dark,new T.CylinderGeometry(r+.009,r+.009,.016,24),0,j*len*.105,0,.13);
    }
    for(const s of [-1,1])band(s*len*.5,r,.022,edge);
    for(const o of root.children.slice(start)){
      if(o instanceof T.Mesh)o.geometry.rotateZ(horizontal?pi/2:0).translate(0,y,0);
    }
  }
  const sides=[-1,1];
  if(code==='asbl'||code==='I003'){
    const thunder=code==='I003',gem=thunder?ice:red;
    const shape:XY[]=thunder?[[0,1.19],[.173,.84],[.126,.74],[.165,.72],[.12,.31],[.2,.16],[.111,-.09],[.175,-.225],[0,-.335]]:
      [[.17,1.086],[.188,.74],[.15,.55],[.125,.25],[.128,.01],[.18,-.145],[.103,-.256],[0,-.3]];
    const outline:XY[]=thunder?[...shape,...shape.slice(1,-1).reverse().map(([x,y]):XY=>[-x,y])]:
      [...shape,[-.134,-.252],[-.211,-.076],[-.213,.206],[-.166,.55],[-.061,.82]];
    plate(steel,outline,0,.067,.018);
    for(const s of sides){
      plate(thunder?blue:dark,outline.map(([x,y])=>[x*.65,y*.88]),s*.049,.018,.005);
      if(thunder)
        plate(ice,[[.046,.942],[-.088,.472],[-.015,.493],[-.076,.109],[.099,.603],[.024,.573]],s*.063,.008,.003);
      else wire(edge,.009,[.094,.886,s*.064],[-.036,.49,s*.064],[-.074,.143,s*.064],[0,-.17,s*.064]);
      plate(gold,[[0,-.162],[s*.267,-.215],[s*.445,thunder?.004:-.357],[s*.406,-.239],
        [s*.302,-.325],[s*.104,-.302],[0,-.384]],0,.128,.022);
      jewel(gem,s*.291,-.254,.08,.055,.047);
      jewel(gem,0,-.24,s*.129,.146,.195);
    }
    grip(-.592,.6,.072);
    jewel(gem,0,-.947,0,.133,.161);
    root.rotation.z=thunder?-.61:-.72;
  }else if(code==='I004'){
    grip(-.65,1.08,.116,true);
    plate(dark,[[-.62,-.68],[-.588,-.235],[-.33,-.143],[0,-.11],[.44,-.196],[.604,-.255],[.627,-.61],[0,-.815]],0,.224,.034);
    for(const s of [-1,0,1]){
      const x=s*.413,h=s? .836:1.067;
      plate(steel,[[x-.136,-.31],[x-.103,.28],[x-.029,.565],[x+.235,h],
        [x+.106,.473],[x+.087,.11],[x+.121,-.306]],0,.079,.018);
      plate(dark,[[x-.061,-.24],[x-.052,.277],[x+.146,h-.196],[x+.016,.229],[x+.036,-.24]],.061,.018,.004);
      wire(red,.014,[x,-.256,.078],[x-.02,.253,.078],[x+.067,.603,.078]);
      put(gold,new T.BoxGeometry(.304,.115,.31),x,-.248,0);
      jewel(red,x,-.427,.128,.127,.159);
      rivet(x,-.64,.137,.036,edge);
    }
    root.rotation.z=-.43;
  }else if(code==='I006'){
    // Hollow tapered leather cuff with articulated overlapping plates.
    const profile=[[.35,-.76],[.405,-.76],[.446,-.48],[.537,.51],[.59,.78],[.521,.78],[.35,-.76]];
    put(hide,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),40));
    for(let i=0;i<4;i++){
      const r=.456+.042*i,y=-.552+i*.366;
      put(i%2?blue:dark,new T.CylinderGeometry(r+.042,r,.334,40,1,true),0,y,0);
      band(y-.166,r,.024);band(y+.168,r+.042,.015,steel);
      for(const s of sides)rivet(s*(r+.017)*.74,y,(r+.017)*.684,.044);
    }
    band(.756,.56,.054,edge);band(-.75,.386,.046,edge);
    plate(gold,[[0,.729],[.291,.286],[.156,-.393],[0,-.666],[-.156,-.393],[-.291,.286]],.527,.096,.018);
    jewel(ice,0,.109,.611,.23,.407);
    root.rotation.set(.37,-.26,-.53);
  }else if(code==='I001'||code==='whwd'){
    const ward=code==='whwd',crystal=ward?leaf:violet;
    rod(ward?wood:dark,-.272,ward?.107:.061,1.526,.05);
    grip(-.539,.482,.076);
    rod(gold,-.996,.09,.215,.004);
    for(const y of [-.872,-.202,.14,.197,.297])band(y,ward?.112:.078,.022);
    rod(gold,.287,.204,.139,.085);
    for(const s of sides){
      const p:XY[]=ward?[[0,.39],[s*.536,.689],[s*.435,.311],[s*.218,.194],[0,.284]]:
        [[0,.29],[s*.39,.488],[s*.329,.751],[s*.484,.992],[s*.497,.555],[s*.351,.272],[0,.192]];
      plate(ward?wood:gold,p,0,.113,.018);
      plate(ward?gold:dark,p.map(([x,y])=>[x*.85,y*.73+.121]),.079,.027,.01);
      jewel(crystal,s*(ward?.311:.382),ward?.431:.543,.102,.078,.091);
      if(ward){
        wire(edge,.018,[s*.394,.51,0],[s*.54,.218,.031],[s*.525,.02,.061]);
        jewel(leaf,s*.525,0,.061,.066,.163);
      }else{
        wire(edge,.015,[s*.072,-.22,.028],[s*.125,.082,.017],[s*.361,.364,0]);
      }
    }
    jewel(crystal,0,.66,.116,.252,.429);
    jewel(crystal,0,.27,.214,.111);
    root.rotation.z=ward?-.17:-.544;
  }else if(code==='I008'){
    const rim:XY[]=[[0,1],[.38,.749],[.851,.637],[.776,-.203],[.525,-.684],[0,-1.085],[-.525,-.684],[-.776,-.203],[-.851,.637],[-.38,.749]];
    for(const [m,k,z] of [[gold,1,0],[dark,.924,.066],[steel,.856,.104],[blue,.815,.15]] as const)
      plate(m,rim.map(([x,y])=>[x*k,y*k]),z,.079,.022);
    for(const [x,y] of rim)rivet(x*.951,y*.951,.059,.038,edge);
    for(const s of sides){
      for(let i=0;i<3;i++){
        const x=s*(.641-i*.088),y=.469-i*.227;
        plate(i===1?edge:gold,[[0,y-.299],[x,y],[x*.77,y-.24],[0,y-.516]],.226,.033);
      }
      wire(hide,.063,[s*.219,-.32,-.047],[s*.219,-.184,-.351],[s*.219,.196,-.351],[s*.219,.309,-.047]);
    }
    jewel(ice,0,.066,.263,.303,.609);
    put(edge,new T.TorusGeometry(.346,.024,8,48),0,.066,.248);
    root.rotation.z=-.105;
  }else if(code==='modt'){
    // Hollow skull visor with recessed blood-red eye slits and flared cheek guards.
    put(dark,new T.SphereGeometry(1,32,20).scale(.622,.755,.424),0,.075,-.126);
    for(const s of sides){
      plate(ivory,[[0,.291],[s*.144,.727],[s*.51,.492],[s*.779,.861],[s*.661,.169],
        [s*.591,-.317],[s*.435,-.422],[s*.299,-.967],[s*.201,-.381],[0,-.281]],.241,.151,.029);
      plate(dark,[[s*.054,.157],[s*.552,.336],[s*.501,-.028],[s*.191,-.169]],.341,.056);
      plate(red,[[s*.105,.099],[s*.479,.204],[s*.363,.028],[s*.178,-.014]],.395,.021);
      plate(gold,[[0,.111],[s*.071,.338],[s*.355,.425],[s*.735,.762],[s*.551,.298],[s*.166,.127]],.416,.069);
      plate(dark,[[s*.549,-.043],[s*.643,.062],[s*.49,-.335],[s*.301,-.502],[s*.216,-.222]],.346,.061);
      wire(edge,.023,[s*.613,0,.384],[s*.479,-.245,.395],[s*.299,-.401,.377]);
      for(let j=0;j<2;j++)put(ivory,new T.ConeGeometry(.084,.304-j*.054,8),s*(.063+j*.105),-.47,.271,pi);
    }
    jewel(red,0,.559,.437,.154,.269);
    jewel(dark,0,-.116,.409,.125,.242);
  }else throw new Error('Unknown armory item '+code);
  return root;
}
