import * as T from 'three';

// A repeating relief field, sampled at world scale so adjoining masonry keeps the same grain.
function limestone(random) {
  const n=512, field=new Float32Array(n*n);
  for(let freq=4;freq<=n;freq*=2){
    const grid=Float32Array.from({length:freq*freq},()=>random()-.5);
    const weight=Math.pow(freq/4,-.32);
    for(let y=0;y<n;y++){
      const v=y*freq/n, j=Math.floor(v), b=v-j, row=j*freq, next=((j+1)%freq)*freq;
      for(let x=0;x<n;x++){
        const u=x*freq/n,i=Math.floor(u),a=u-i,k=(i+1)%freq;
        field[n*y+x]+=weight*((1-b)*(grid[row+i]*(1-a)+grid[row+k]*a)+b*(grid[next+i]*(1-a)+grid[next+k]*a));
      }
    }
  }
  const rgb=new Uint8Array(n*n*4);
  for(let i=0;i<field.length;i++){
    const vein=Math.max(0,1-24*Math.abs(field[i]-.24));
    const grain=(random()-.5)*39;
    const v=T.MathUtils.clamp(168+field[i]*88+grain-34*vein-(random()<.013?64:0),32,248);
    rgb.set([v*.98,v,v*.99,255],4*i);
  }
  const texture=new T.DataTexture(rgb,n,n);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.anisotropy=4;
  texture.needsUpdate=true;
  return texture;
}

export function citadel(scene){
  let seed=798973;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
  const relief=limestone(random);
  const group=new T.Group();
  group.name='The ruined nave';
  scene.add(group);
  const kit=new Map();
  function finish(color,roughness,metalness,bumpScale){
    const material=new T.MeshStandardMaterial({
      color,roughness,metalness,vertexColors:true,map:relief,
      bumpMap:relief,bumpScale,side:T.DoubleSide
    });
    kit.set(material,{positions:[],colors:[],uv:[]});
    return material;
  }
  const ash=finish(0x747980,.82,.03,.012);
  const basalt=finish(0x39414b,.47,.18,.007);
  const shadow=finish(0x20232b,.75,.16,.006);
  const gilt=finish(0xd4a657,.32,.78,.002);
  const iron=finish(0x614739,.42,.75,.003);
  const silk=finish(0x84162a,.7,.07,.002);
  const far=finish(0x313e50,.95,.02,.007);
  const coal=finish(0xff7940,.9,0,.006);
  coal.emissive.setRGB(3,.4,.02);

  // Batch all static surfaces into a single draw per finish. Use the dominant
  // plane for UVs, avoiding the pinched caps of cylindrical projections.
  const a=new T.Vector3(),b=new T.Vector3();
  function tri(mat,p,q,r,tint=1) {
    const {positions,colors,uv}=kit.get(mat);
    a.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]);
    b.set(r[0]-p[0],r[1]-p[1],r[2]-p[2]);
    a.cross(b);
    const X=Math.abs(a.x),Y=Math.abs(a.y),Z=Math.abs(a.z);
    for(const v of [p,q,r]){
      positions.push(...v);
      colors.push(tint,tint,tint);
      uv.push((X>Y&&X>Z?v[2]:v[0])*.8,(Y>X&&Y>Z?v[2]:v[1])*.8);
    }
  }
  function quad(m,p,q,r,s,v){
    tri(m,p,q,r,v);tri(m,r,s,p,v);
  }
  function band(m,low,high,v=1){
    for(let i=0;i<low.length;i++){
      const j=(i+1)%low.length;
      quad(m,low[i],high[i],high[j],low[j],v);
    }
  }
  function cap(m,points,v=1) {
    for(let i=1;i<points.length-1;i++)tri(m,points[0],points[i],points[i+1],v);
  }
  function drum(m,x,z,y0,y1,r0,r1,n=12,v=1){
    const ring=(r,y)=>Array.from({length:n},(_,i)=>[x+r*cos(i*tau/n),y,z+r*sin(i*tau/n)]);
    const upper=ring(r1,y1);
    band(m,ring(r0,y0),upper,v);
    cap(m,upper.reverse(),v);
  }
  function block(m,x,y,z,w,h,d,v=1){
    const rect=Y=>[[x-w,Y,z-d],[x+w,Y,z-d],[x+w,Y,z+d],[x-w,Y,z+d]];
    const top=rect(y+h);
    band(m,rect(y-h),top,v);
    cap(m,top.reverse(),v);
  }
  // Broken corners, individual edge bevels and height variation in the flagstones.
  function pave(m,outline,y,bevel){
    const x=outline.reduce((s,p)=>s+p[0],0)/outline.length;
    const z=outline.reduce((s,p)=>s+p[1],0)/outline.length;
    const bottom=outline.map(([u,v])=>[u,y-.1,v]);
    const shoulder=outline.map(([u,v])=>[u,y-bevel*(.55+random()),v]);
    const top=outline.map(([u,v])=>[u+(x-u)*.04,y,v+(z-v)*.04]);
    const tint=.7+random()*.49;
    band(m,bottom,shoulder,tint*.46);
    band(m,shoulder,top,tint*1.24);
    cap(m,top.reverse(),tint);
  }
  block(shadow,0,-.26,-2,7,.06,5);
  for(let row=-10;row<=3;row++)for(let col=-6;col<=6;col++){
    const x=(col+(row%2)*.5)*.99,z=row*.61;
    if(x*x+z*z<1.12)continue;
    const w=.49,h=.3,c=.015+random()*.083;
    pave(basalt,[[x-w,z-h+c],[x-w+c,z-h],[x+w-c,z-h],[x+w,z-h+c],
      [x+w,z+h-c],[x+w-c,z+h],[x-w+c,z+h],[x-w,z+h-c]],-.145+random()*.016,.016);
  }
  drum(shadow,0,0,-.2,-.042,1.7,1.65,96);
  drum(gilt,0,0,-.084,-.072,1.69,1.685,96);
  const polar=(r,t,y=.002)=>[r*sin(t),y,r*cos(t)];
  for(const [count,inner,outer] of [[8,.018,.68],[16,.684,1.15],[28,1.154,1.65]]){
    for(let i=0;i<count;i++){
      const lo=tau*i/count+.002,hi=lo+tau/count-.004;
      const pts=[];
      for(let j=0;j<=6;j++)pts.push(polar(outer,lo+(hi-lo)*j/6));
      for(let j=6;j>=0;j--)pts.push(polar(inner,lo+(hi-lo)*j/6));
      // Annular sectors are concave, use a strip across the radius.
      const low=pts.map(([x,,z])=>[x,-.05,z]);
      const lip=pts.map(([x,,z])=>[x,-.009,z]);
      const face=pts.map(([x,,z])=>[x*.994,0,z*.994]);
      const tint=.75+random()*.35;
      band(basalt,low,lip,tint*.72);band(basalt,lip,face,tint*1.3);
      for(let j=0;j<6;j++)quad(basalt,face[j],face[j+1],face[12-j],face[13-j],tint);
    }
  }
  for(const [r,width] of [[.65,.007],[1.1,.012],[1.19,.006],[1.52,.011],[1.56,.004],[1.62,.018]]){
    for(let i=0;i<128;i++){
      const t=tau*i/128,u=t+tau/128;
      quad(gilt,polar(r,t),polar(r+width,t),polar(r+width,u),polar(r,u));
    }
  }
  for(let i=0;i<56;i++){
    const t=tau*(i+.5)/56,major=i%7===0;
    const p=polar(major?.73:1.235,t),q=polar(1.35,t-.029),r=polar(1.496,t),s=polar(1.35,t+.029);
    quad(gilt,p,q,r,s);
    if(major)quad(shadow,polar(.88,t,.004),polar(1.35,t-.017,.004),polar(1.45,t,.004),polar(1.35,t+.017,.004));
  }

  function pillar(x,z,h){
    const n=Math.ceil(h/.47);
    for(let i=0;i<n;i++)drum(ash,x,z,i*h/n,(i+1)*h/n-.012,.342,.34,10,.8+random()*.3);
    for(let j=0;j<8;j++){
      const X=x+.335*cos(tau*j/8),Z=z+.335*sin(tau*j/8);
      drum(ash,X,Z,.3,h-.1,.081,.074,7);
      drum(basalt,X,Z,.23,.44,.117,.087,7);
      drum(ash,X,Z,h-.33,h-.2,.087,.135,7);
    }
    for(const [y,low,high,thickness] of [[-.16,.68,.64,.22],[.06,.64,.54,.14],[.2,.5,.46,.094],
      [h-.25,.435,.51,.08],[h-.17,.51,.45,.08],[h-.09,.52,.55,.09]]){
      drum(ash,x,z,y,y+thickness,low,high);
    }
    drum(iron,x,z,h-.11,h-.081,.526,.526);
  }
  // Equilateral pointed lancets made from individual voussoirs and stepped ribs.
  function arch(x,z,h,radius,sideways,broken=false){
    for(const sign of [-1,1])for(const [inset,thick,depth,mat] of [
      [-.23,.092,.25,basalt],[-.138,.11,.32,ash],[-.028,.33,.245,ash],[.302,.06,.29,basalt]
    ]){
      const point=(angle,r,y)=>{
        const u=sign*(r*cos(angle)-radius),v=h+r*sin(angle);
        return sideways?[x+y,v,z+u]:[x+u,v,z+y];
      };
      const limit=broken?(sign<0?4:8):12;
      for(let i=0;i<limit;i++){
        const start=Math.PI*i/36+.001, end=Math.PI*(i+1)/36-.001;
        const inner=radius*2+inset,outer=inner+thick, shade=.72+random()*.46;
        const shape=d=>[point(start,inner,d),point(start,outer,d),point(end,outer,d),point(end,inner,d)];
        const near=shape(depth),away=shape(-depth);
        band(mat,near,away,shade*.8);cap(mat,near,shade);cap(mat,away,shade);
      }
    }
  }
  function standard(x,z,y,length){
    const w=.388;
    const point=(i,j)=>{
      const u=i/22,v=j/13,cut=.12*sin(31*u)+.07*cos(87*u)+.23*Math.abs(u-.5);
      return [x+w*(2*u-1)+.05*v*sin(7*v),y-v*length+cut*v**6,z+.055*cos(u*17+v*2)+.11*v*v];
    };
    for(let i=0;i<22;i++)for(let j=0;j<13;j++){
      if(j===12&&random()<.16)continue;
      const material=(i===1||i===20||j===1)?gilt:silk;
      quad(material,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),.95-.32*j/13);
    }
    block(iron,x,y+.024,z,.52,.035,.04);
    const mark=(u,v)=>[x+u,y-v,z+.078];
    for(let i=0;i<8;i++){
      const t=tau*i/8;
      tri(gilt,mark(.075*sin(t-.39),.89+.075*cos(t-.39)),mark(.075*sin(t+.39),.89+.075*cos(t+.39)),
        mark(.223*sin(t),.89+(i===0?.6:.33)*cos(t)));
    }
  }
  for(const sign of [-1,1]){
    for(const x of [1.91,5.73])pillar(sign*x,-6.2,1.88);
    arch(sign*3.82,-6.2,1.88,1.91,false,sign<0);
    standard(sign*2.53,-5.79,3.28,2.36+sign*.13);
    for(const z of [-6.8,-3.1,.6])pillar(sign*4.17,z,1.95);
    for(const z of [-4.95,-1.25])arch(sign*4.17,z,1.95,1.85,true);
    pillar(sign*1.91,-10.6,2.25);
    for(let i=0;i<88;i++){
      const x=sign*(1.74+random()*3.97),z=-5.4+random()*6.3,rad=.025+random()**3*.18;
      drum(ash,x,z,-.16,-.15+rad*random(),rad,rad*.52,5,.7);
    }
    for(let i=0;i<20;i++){
      const x=sign*(2.1+random()*17),z=-15-random()*19;
      const h=random()*4.5+1.1,r=.36+random()*.95;
      drum(far,x,z,-12,h,r,r*.85,8);
      drum(far,x,z,h-.25,h+.04,r*.89,r*1.07,8);
      drum(far,x,z,h,h+1.32+random()*2,r,.008,8);
      for(let j=0;j<5;j++){
        const X=x+r*.9*cos(tau*j/5),Z=z+r*.9*sin(tau*j/5);
        drum(far,X,Z,h-.2,h+1,.16,.01,5);
      }
    }
  }
  // The cliff edge conceals the foundations of the city below the nave.
  for(let i=-9;i<=9;i++){
    const x=i*.73,top=.12+random()*.09;
    block(basalt,x,top-.26,-6.34,.361,.26,.32);
    block(ash,x,top,-6.34,.365,.036,.35);
    if(i%2!==0&&random()>.3)block(ash,x,top+.13,-6.34,.196,.12,.26);
  }
  arch(0,-6.2,1.88,1.91,false);
  arch(0,-10.6,2.25,1.91,false,true);

  // Four layers of moving noise break up the silhouette of each hot core.
  const fire=new T.ShaderMaterial({
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    uniforms:{clock:{value:0},grain:{value:relief}},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform float clock;
      uniform sampler2D grain;
      void main(){
        float t=clock;
        vec2 p=(coord-.5)*vec2(3.5,2.5)+vec2(0.,.67);
        vec2 flow=vec2(p.x*.24,p.y*.11-t*.42);
        float n=texture2D(grain,flow).r-.65;
        float m=texture2D(grain,flow*.46+vec2(.2,t*.08)).r-.65;
        float f=texture2D(grain,flow*1.92+vec2(.1,t*.05)).r-.65;
        float d=texture2D(grain,flow*.97+vec2(.2,t*.17)).r-.65;
        float x=p.x+.17*p.y*sin(t*6.+p.y*3.)+(n+m)*.52*p.y;
        float heat=1.-length(vec2(x*1.45,p.y))+.82*m+.64*n+.38*f+.28*d;
        heat*=smoothstep(-.1,.16,p.y);
        float glow=exp(-dot(p-vec2(0.,.32),p-vec2(0.,.32))*2.5);
        vec3 color=vec3(1.,.22,.023)*(.46*glow+smoothstep(.04,.3,heat))
          +vec3(1.,.59,.13)*smoothstep(.23,.65,heat)+vec3(.8,.61,.37)*smoothstep(.6,1.,heat);
        color*=smoothstep(0.,.16,min(coord.y,1.-coord.y));
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  for(const sign of [-1,1]){
    const x=2.35*sign,z=-2;
    for(const [y,h,low,high,mat] of [
      [-.17,.16,.34,.33,basalt],[-.01,.08,.32,.24,ash],[.07,.05,.24,.21,iron],
      [.12,.45,.17,.122,basalt],[.48,.06,.158,.18,gilt],[.54,.11,.14,.181,iron],
      [.65,.185,.172,.325,iron],[.8,.032,.314,.34,gilt],[.832,.025,.335,.335,iron],[.857,.016,.31,.28,coal]
    ])drum(mat,x,z,y,y+h,low,high,14);
    for(let i=0;i<14;i++){
      const t=tau*i/14;
      drum(iron,x+.324*cos(t),z+.324*sin(t),.814,.955+.08*(i%2),.039,.002,5);
      drum(gilt,x+.146*cos(t),z+.146*sin(t),.118,.51,.021,.012,5);
      drum(shadow,x+.23*cos(t),z+.23*sin(t),.856,.89+random()*.04,.074,.058,6);
    }
    const plane=new T.Mesh(new T.PlaneGeometry(1.43,1.22),fire);
    plane.position.set(x,1.148,z);
    plane.rotation.y=-sign*.315;
    group.add(plane);
  }
  for(const [material,{positions,uv,colors}] of kit){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,material);
    mesh.receiveShadow=material!==far&&material!==coal;
    group.add(mesh);
  }
  return timeSeconds=>{fire.uniforms.clock.value=timeSeconds};
}
