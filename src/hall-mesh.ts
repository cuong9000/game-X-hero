import * as T from 'three';

export type Point=[number,number,number];
export type Plane=(u:number,v:number,depth:number)=>Point;
export type Fire=[number,number,number,number];

const colors=new Map<number,T.Color>();
export const floor:Plane=(x,z,y)=>[x,y,z];
export const facade=(z:number,dir:number):Plane=>(x,y,d)=>[x,y,z+dir*d];
export const side=(x:number,dir:number):Plane=>(z,y,d)=>[x-dir*d,y,z];

/** Static closed silhouettes are collected in one indexed batch. Facade stones
 * have an open back against a recessed mortar surface. Distances are metres. */
export class Masonry {
  private p:number[]=[];
  private c:number[]=[];
  private idx:number[]=[];
  private seed=177;
  fires:Fire[]=[];
  rand(){
    this.seed=Math.imul(1664525,this.seed)+1013904223|0;
    return (this.seed>>>0)/4294967296;
  }
  face(col:number,k:number,pts:Point[]){
    let color=colors.get(col);
    if(!color)colors.set(col,color=new T.Color(col));
    const start=this.p.length/3;
    for(const pt of pts){
      this.p.push(...pt);
      this.c.push(color.r*k,color.g*k,color.b*k);
    }
    for(let i=2;i<pts.length;i++)this.idx.push(start,start+i-1,start+i);
  }
  panel(at:Plane,col:number,k:number,x:number,y:number,d:number,w:number,h:number){
    this.face(col,k,[at(x-w/2,y-h/2,d),at(x+w/2,y-h/2,d),at(x+w/2,y+h/2,d),at(x-w/2,y+h/2,d)]);
  }
  stitch(a:Point[],b:Point[],col:number,k:number,shade=true){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      this.face(col,k*(shade?(.87-.54*Math.cos((i+.25)*Math.PI*2/a.length)):1),
        [a[i]!,a[j]!,b[j]!,b[i]!]);
    }
  }
  // Bevels are deliberately asymmetric at the corners of individual stones.
  block(at:Plane,col:number,k:number,x:number,y:number,d:number,w:number,h:number,bevel=.028,depth=0){
    const b=Math.min(bevel,w*.22,h*.22);
    const path=(shrink:number,z:number)=>{
      const x0=x-w/2+shrink,x1=x+w/2-shrink,y0=y-h/2+shrink,y1=y+h/2-shrink;
      const f=b*.73;
      return [at(x0+f,y0,z),at(x1-f,y0,z),at(x1,y0+f,z),at(x1,y1-f,z),
        at(x1-f,y1,z),at(x0+f,y1,z),at(x0,y1-f,z),at(x0,y0+f,z)];
    };
    const a=path(0,d-b),front=path(b,d);
    this.face(col,k,front);
    this.stitch(a,front,col,k);
    if(depth>b)this.stitch(path(0,d-depth),a,col,k*.69);
  }
  ring(x:number,y:number,z:number,r:number,n:number):Point[]{
    return Array.from({length:n},(_,i)=>[x+Math.sin(i*Math.PI*2/n)*r,y,z+Math.cos(i*Math.PI*2/n)*r]);
  }
  lathe(x:number,y:number,z:number,profile:Array<[number,number]>,col:number,n=10){
    let prev:Point[]|undefined;
    for(const [h,r] of profile){
      const row=this.ring(x,y+h,z,r,n);
      if(prev)this.stitch(prev,row,col,1);
      prev=row;
    }
    if(prev)this.face(col,1.2,prev);
  }
  // Round arch, with stepped joints and recessed soffit.
  arch(at:Plane,u:number,v:number,z:number,rad:number,width:number,depth:number,col:number,n=15){
    for(let i=0;i<n;i++){
      const isKey=i===(n-1)/2;
      const a=(i+.022)*Math.PI/n,b=(i+.978)*Math.PI/n;
      const point=(t:number,r:number,d:number)=>at(u+Math.cos(t)*r,v+Math.sin(t)*r,d);
      const outer=rad+width*(isKey?1.27:1);
      const inner=rad-(isKey?.06:0);
      const slab=(d:number)=>[point(a,inner,d),point(a,outer,d),point(b,outer,d),point(b,inner,d)];
      const face=slab(z+(isKey?.065:0));
      const k=.78+this.rand()*.21;
      this.face(col,k,face);
      this.stitch(slab(z-depth),face,col,k*.50);
      this.face(col,k*1.54,[face[0]!,face[3]!,point(b,inner+.032,z+.003),point(a,inner+.032,z+.003)]);
    }
  }
  geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    g.setIndex(this.idx);
    return g;
  }
}

export function hallMaterial(t:{value:number}){
  return new T.ShaderMaterial({
    side:T.DoubleSide, vertexColors:true, uniforms:{time:t},
    vertexShader:`
    varying vec3 vTint,vP;
    void main(){
      vP=position;
      vTint=color;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    uniform float time;
    varying vec3 vTint,vP;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
      q+=dot(q,q.yzx+19.19);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 p=vP;
      if(p.y>11.78){
        vec3 ray=normalize(vP-cameraPosition);
        vec2 q=ray.xz*vec2(2.3,5.)/max(.03,ray.y);
        float clouds=noise(q)*.59+noise(q*2.2)*.28+noise(q*5.3)*.13;
        vec3 dusk=mix(vec3(1.,.41,.21),vec3(.12,.16,.26),smoothstep(.16,.65,ray.y));
        dusk+=smoothstep(.32,.82,clouds)*vec3(.24,.135,.09);
        gl_FragColor=vec4(dusk,1.);
        #include <colorspace_fragment>
        return;
      }
      vec2 uv=vec2(p.z+p.x*.63,p.y+p.x*.71-p.z*.17);
      float g=.64+.25*noise(uv*2.7)+.17*noise(uv*19.)+.16*noise(uv*66.);
      float x=abs(p.x), y=max(0.,p.y);
      float iz=clamp(floor((.5-p.z)/7.),0.,4.);
      float z=p.z+3.+7.*iz;
      float floorMask=1.-smoothstep(.06,.38,y);
      float wallMask=smoothstep(4.65,6.99,x);
      float ao=1.-.55*floorMask*wallMask-.29*(1.-floorMask)*exp(-1.8*y);
      ao*=1.-.36*exp(-.79*z*z)*smoothstep(6.25,6.96,x);
      ao*=1.-.34*exp(-5.*abs(y-5.45))*wallMask;
      vec3 lit=mix(vec3(.36,.55,.72),vec3(.8,.66,.57),floorMask*.8+.09);
      lit*=.74+.24*smoothstep(5.,8.,y);
      float pulse=.95+.05*sin(8.*time+iz)+.025*sin(time*17.-x*2.);
      vec3 l=vec3(x-5.12,(y-2.57)*.83,z);
      float d=dot(l,l);
      float torch=8.4/(.94+d+.06*d*d)*smoothstep(.2,2.25,x)
                 +.93*exp(-.31*dot(vec2(x-4.9,z),vec2(x-4.9,z)))*floorMask;
      torch*=1.-.95*smoothstep(4.,7.,y);
      float hot=exp(-d*.60);
      lit+=pulse*(vec3(1.,.139,.009)*torch+vec3(3.3,.12,0.)*hot);
      float windowLight=smoothstep(.26,.58,sin(p.x*.83+p.z*.54+.12*noise(uv*3.)));
      lit+=floorMask*windowLight*vec3(.46,.28,.17)*smoothstep(-18.,-2.,p.z);
      lit+=vec3(1.2,.35,.085)*exp(-.42*(pow(abs(x-5.85),2.)+pow(abs(y-6.65),2.)+z*z));
      lit+=vec3(1.9,.53,.18)*exp(-.23*(pow(abs(x-3.68),2.)+pow(abs(y-2.53),2.)+pow(abs(p.z+35.),2.)));
      vec3 col=vTint*g*ao*lit;
      if(max(max(vTint.r,vTint.g),vTint.b)>1.75)col=vTint;
      float dist=distance(cameraPosition,vP);
      col=mix(col,vec3(.161,.205,.225),min(.57,1.-exp(-.000215*dist*dist)));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  });
}

/** One camera-facing batch. A low-frequency waving envelope drives the flame,
 * the hottest core and drifting sparks independently of the softened spill. */
export function fireBatch(fires:Fire[],t:{value:number}){
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));
  g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('source',new T.InstancedBufferAttribute(new Float32Array(fires.flat()),4));
  g.instanceCount=fires.length;
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:t},
    vertexShader:`
    attribute vec4 source;
    varying vec2 v;
    varying float shift;
    void main(){
      v=position.xy*1.66;
      shift=source.z*2.3+source.x;
      vec4 p=modelViewMatrix*vec4(source.xyz,1.);
      p.xy+=v*source.w;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`
    uniform float time;
    varying vec2 v;
    varying float shift;
    void main(){
      float t=time+shift;
      float d=dot(v,v);
      float h=v.y+.33;
      float x=v.x+.063*h*sin(8.*h-t*8.)+.034*sin(h*17.-t*11.);
      float taper=.38-.29*max(h,0.)+.055*sin(t*9.+10.*h);
      float fire=(1.-smoothstep(taper-.065,taper+.012,abs(x)))*smoothstep(-.16,.15,h);
      fire*=1.-smoothstep(.46+.12*sin(t*7.),1.2+.11*sin(t*9.),h+abs(x)*.6);
      float core=exp(-18.*(v.y+.19)*(v.y+.19)-20.*x*x);
      vec3 c=vec3(1.,.245,.028)*fire+vec3(1.7,1.25,.25)*core;
      c+=vec3(1.,.13,.008)*(.57*exp(-3.4*d)+.14*exp(-1.52*d));
      for(int i=0;i<5;i++){
        float f=float(i),s=fract(.63*t+.345*f);
        vec2 dv=v-vec2(.53*sin(s*3.+f*12.+shift),s*1.52);
        c+=vec3(1.,.37,.015)*(1.-s)*exp(-2900.*dot(dv,dv));
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  });
  const mesh=new T.Mesh(g,m);
  mesh.frustumCulled=false;
  mesh.renderOrder=2;
  mesh.name='Brazier flames';
  return mesh;
}
