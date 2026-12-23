import * as T from 'three';

// Periodic relief in world units keeps the W3E atlas readable from shoulder
// height without having to enlarge the texture of the entire map.
export function slate(width:number,height:number){
  const n=512,pixels=new Uint8Array(n*n*4);
  let seed=87913;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const field=Float32Array.from({length:256*256},()=>random()-.5);
  const sample=(x:number,y:number,size:number)=>field[(x&(size-1))+256*(y&(size-1))]!;
  function noise(x:number,y:number,size:number){
    x*=size;y*=size;
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
    return (sample(i,j,size)*(1-u)+sample(i+1,j,size)*u)*(1-v)+
      (sample(i,j+1,size)*(1-u)+sample(i+1,j+1,size)*u)*v;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n;
    const grain=noise(u,v,128)*.21+noise(u,v,64)*.25+noise(u,v,32)*.36+noise(u,v,16)*.45;
    const row=v*8+.066*grain,col=u*4+.5*Math.floor(row)+.031*grain;
    const dx=Math.abs(col-Math.round(col))*2,dy=Math.abs(row-Math.round(row));
    const gap=Math.min(dx,dy,(dx+dy-.055-grain*.06)*.7);
    const bevel=T.MathUtils.smoothstep(gap,.005,.052);
    const strata=noise(u+grain*.04,v,8)+noise(u,v,4);
    const vein=Math.max(0,1-24*Math.abs(.18+strata+grain*.27));
    const tone=sample(Math.floor(col)&3,Math.floor(row),8);
    // Offset odd courses by half a slab and share values across both seams.
    const weather=noise(u+.008*grain,v,4)+noise(u,v,16)*.41+grain*.45;
    const wear=Math.abs(noise(u+grain*.024,v,4)+grain*.07+.12);
    const fracture=Math.max(0,1-140*wear)*T.MathUtils.smoothstep(weather,-.06,.15);
    const stone=153+37*tone+32*strata+39*grain+random()*13+vein*32-68*fracture;
    const index=(y*n+x)*4;
    pixels[index]=T.MathUtils.clamp(Math.round(T.MathUtils.lerp(54,stone,bevel)),0,255);
    pixels[index+1]=T.MathUtils.clamp(145+182*weather,0,255);
    pixels[index+2]=T.MathUtils.clamp(96+246*grain+70*strata,0,255);
    pixels[index+3]=255;
  }
  const relief=new T.DataTexture(pixels,n,n,T.RGBAFormat);
  relief.wrapS=relief.wrapT=T.RepeatWrapping;
  relief.repeat.set(width/7.2,height/7.2);
  relief.generateMipmaps=true;
  relief.minFilter=T.LinearMipmapLinearFilter;relief.magFilter=T.LinearFilter;
  relief.anisotropy=4;relief.needsUpdate=true;
  return relief;
}

// Panoramic backdrop only. The ridges have no world positions or collision.
export function mountainSky(){
  const canvas=document.createElement('canvas'),w=canvas.width=4096,h=canvas.height=1024;
  const c=canvas.getContext('2d')!;
  let seed=57611;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const sky=c.createLinearGradient(0,0,0,785);
  for(const [pos,hex] of [[0,'#10274d'],[.52,'#35669c'],[.76,'#7faed1'],[.89,'#ffdeb3'],[1,'#b6cfdb']] as const)
    sky.addColorStop(pos,hex);
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  for(let i=0;i<1050;i++){
    const x=random()*w,y=random()*545;
    c.fillStyle='rgba(255,254,232,'+random()*.72+')';
    c.fillRect(x,y,1.25,1.25);
  }
  const sun=c.createRadialGradient(1800,602,0,1800,602,216);
  sun.addColorStop(0,'#fffeeb');sun.addColorStop(.095,'#fffddb');sun.addColorStop(.102,'#ffe5a7ce');
  sun.addColorStop(.37,'#ffc67f65');sun.addColorStop(1,'#ffcb7500');
  c.fillStyle=sun;c.fillRect(1520,360,540,480);
  for(let i=0;i<170;i++){
    const x=random()*w,y=430+random()*235;
    for(let k=0;k<7;k++){
      c.fillStyle='rgba(255,236,212,'+(random()*.09)+')';
      c.beginPath();c.ellipse(x+random()*90,y+random()*12,random()*74,random()*6,.03,0,Math.PI*2);c.fill();
    }
  }
  const ridge=(base:number,amplitude:number,light:string,dark:string,snow:string)=>{
    const peaks=new Float32Array(w+1).fill(base);
    for(let span=256;span>=2;span/=2){
      for(let i=0;i<w;i+=span){
        peaks[i+span/2]=(peaks[i]!+peaks[i+span]!)*.5+amplitude*(random()-.58);
      }
      amplitude*=.54;
    }
    c.save();c.fillStyle=dark;c.beginPath();c.moveTo(0,h);
    for(let i=0;i<=w;i++)c.lineTo(i,peaks[i]!);
    c.lineTo(w,h);c.fill();c.clip();
    for(let i=0;i<w;){
      const j=Math.min(w,i+Math.floor(4+random()*19));
      const y=peaks[i]!,depth=Math.max(0,base+32-y);
      const run=(random()-.36)*depth;
      c.beginPath();c.moveTo(i,y);
      for(let k=i;k<=j;k++)c.lineTo(k,peaks[k]!);
      c.lineTo(i+run,y+depth*(.4+random()*.76));
      c.lineTo(i+run*.15,y+depth*.33);
      c.globalAlpha=peaks[j]!>y?.45+random()*.55:random()*.28;
      c.fillStyle=light;c.fill();
      c.globalAlpha=.3+random()*.6;
      c.fillStyle=snow;c.beginPath();c.moveTo(i,y);
      for(let k=i;k<=j;k++)c.lineTo(k,peaks[k]!);
      for(let k=j;k>i;k-=3)c.lineTo(k+run*.16,peaks[k]!+depth*random()*.28);
      c.fill();i=j;
    }
    c.restore();
  };
  ridge(702,181,'#b9c5d5','#869ec0','#ffebd7');
  ridge(719,128,'#7897b6','#536e92','#c8d8e9');
  ridge(739,82,'#507494','#375674','#8faac0');
  const haze=c.createLinearGradient(0,627,0,765);
  haze.addColorStop(0,'#9fbdcc00');haze.addColorStop(.8,'#9fbdcc99');haze.addColorStop(1,'#9fbdcc');
  c.fillStyle=haze;c.fillRect(0,627,w,h-627);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping;
  const skyMesh=new T.Mesh(new T.CylinderGeometry(480,480,480*Math.PI/2,128,1,true),
    new T.MeshBasicMaterial({map:texture,side:T.BackSide,depthWrite:false,fog:false}));
  skyMesh.renderOrder=-10;
  return skyMesh;
}

// One faceted evergreen with staggered branch tips and a dusting of snow.
export function spruce(){
  const positions:number[]=[],colors:number[]=[];
  type Point=[number,number,number];
  function triangle(a:Point,b:Point,c:Point,tint:number){
    positions.push(...a,...b,...c);
    const rgb=new T.Color(tint).toArray();
    colors.push(...rgb,...rgb,...rgb);
  }
  const tiers=[0x173d45,0x1f555a,0x277070,0x448484];
  for(const [layer,color] of tiers.entries()){
    const y=layer*.75+.54,r=1.16-layer*.18;
    const ring=(i:number,k:number):Point=>{
      const angle=i*Math.PI/7+layer*.85;
      const radius=k*r*(i%2?.58:1+.08*Math.sin(angle*3));
      return [Math.cos(angle)*radius,y+(1-k)*1.84+(i%2?.34:0),Math.sin(angle)*radius];
    };
    for(let i=0;i<14;i++){
      const tip:Point=[.04,y+1.87,0];
      const a=ring(i,1),b=ring(i+1,1);
      triangle(tip,b,a,color);
      triangle([0,y+.1,0],a,b,0x132d39);
      const k=layer===3?.81:.52;
      const l=ring(i,k),m=ring(i+1,k);
      l[1]+=.08;m[1]+=.08;
      triangle([.04,y+1.95,0],m,l,layer===3?0xd1f3f9:0x92c4d2);
    }
  }
  for(let i=0;i<6;i++){
    const p=(j:number,y:number):Point=>[.16*Math.cos(j*Math.PI/3),y,.16*Math.sin(j*Math.PI/3)];
    triangle(p(i,0),p(i,1),p(i+1,1),0x644538);
    triangle(p(i,0),p(i+1,1),p(i+1,0),0x644538);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return geometry;
}
