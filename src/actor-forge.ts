import * as T from 'three';

export type Point = [number,number,number];
type Band = [height:number,halfWidth:number,halfDepth:number,forward?:number,shift?:number];
type Joint = {name:string; parent:number; at:Point};

/** Bake rigid armour and tapered sections into one mesh, in the bind pose.
 * All points supplied by the sculpt are offsets relative to the current pivot. */
export class Forge {
  constructor(private readonly finishFor?:(color:number)=>Point,private readonly compact=false){}
  private readonly surfaces:number[]=[];
  private finishValue:Point=[0,0,0];
  private dye(color:number){
    this.tint.setHex(color);
    if(this.finishFor)this.finishValue=this.finishFor(color);
  }
  readonly pivots:Joint[]=[];
  private active=0;
  private readonly xyz:number[]=[];
  private readonly rgb:number[]=[];
  private readonly ids:number[]=[];
  private readonly weights:number[]=[];
  private readonly tint=new T.Color();
  joint(name:string,parent:number,at:Point){
    this.active=this.pivots.length;
    const a=this.pivots[parent]?.at??[0,0,0];
    this.pivots.push({name,parent,at:[a[0]+at[0],a[1]+at[1],a[2]+at[2]]});
    return this.active;
  }
  part(id:number){this.active=id;}
  private tri(a:Point,b:Point,c:Point,shade=1){
    // A tapered loft may end at a single point. Skip the collapsed half of
    // each quad and the cap there before allocating vertex and skin data.
    if(a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2]||
       b[0]===c[0]&&b[1]===c[1]&&b[2]===c[2]||
       a[0]===c[0]&&a[1]===c[1]&&a[2]===c[2])return;
    const pos=this.pivots[this.active]!.at;
    const col=this.tint;
    for(const v of [a,b,c]){
      this.xyz.push(v[0]+pos[0],v[1]+pos[1],v[2]+pos[2]);
      this.rgb.push(col.r*shade,col.g*shade,col.b*shade);
      if(this.finishFor)this.surfaces.push(...this.finishValue);
      this.ids.push(this.active,0,0,0);
      this.weights.push(1,0,0,0);
    }
  }
  /** Bands ordered from bottom to top. */
  loft(color:number,bands:Band[],sides=10){
    this.dye(color);
    const rows=bands.map(([y,w,d,z=0,x=0])=>Array.from({length:sides},(_,i):Point=>{
      const t=i*Math.PI*2/sides;
      return [x+w*Math.sin(t),y,z+d*Math.cos(t)];
    }));
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      for(let k=1;k<rows.length;k++){
        const bottom=rows[k-1]!,top=rows[k]!;
        const shade=(i%2?.966:1)*(k===1&&bands.length>3?.84:1);
        this.tri(bottom[i]!,bottom[j]!,top[i]!,shade);
        this.tri(top[i]!,bottom[j]!,top[j]!,shade);
      }
      if(i>0&&j!==0){
        const low=rows[0]!,high=rows[rows.length-1]!;
        this.tri(low[0]!,low[j]!,low[i]!,.72);
        this.tri(high[0]!,high[i]!,high[j]!);
      }
    }
  }
  rod(color:number,a:Point,b:Point,base:number,tip=base,n=7){
    if(this.compact)n=Math.min(n,Math.max(base,tip)<.065?4:6);
    const up=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
    const u=new T.Vector3(Math.abs(up.y)>.9?1:0,Math.abs(up.y)>.9?0:1,0).cross(up).normalize();
    const v=new T.Vector3().crossVectors(up,u);
    const section=(center:Point,r:number,i:number):Point=>{
      const t=i*Math.PI*2/n;
      return new T.Vector3().fromArray(center).addScaledVector(u,r*Math.cos(t)).addScaledVector(v,r*Math.sin(t)).toArray();
    };
    this.dye(color);
    for(let i=0;i<n;i++){
      const p=section(a,base,i),q=section(a,base,i+1),r=section(b,tip,i),s=section(b,tip,i+1);
      this.tri(p,q,r);
      if(tip>0){this.tri(r,q,s);this.tri(b,r,s);}
      this.tri(a,q,p,.76);
    }
  }
  gem(color:number,at:Point,w:number,h:number,d:number,n=6){
    const [x,y,z]=at;
    this.loft(color,[[y-h,0,0,z,x],[y,w,d,z,x],[y+h,0,0,z,x]],n);
  }
  oval(color:number,at:Point,w:number,h:number,d:number,n=8){
    if(this.compact)n=Math.min(n,Math.max(w,h,d)<.14?5:8);
    const [x,y,z]=at;
    this.loft(color,[[y-h,w*.35,d*.35,z,x],[y-h*.55,w*.83,d*.84,z,x],[y,w,d,z,x],
      [y+h*.61,w*.78,d*.8,z,x],[y+h,w*.33,d*.35,z,x]],n);
  }
  finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    if(this.finishFor)geo.setAttribute('finish',new T.Float32BufferAttribute(this.surfaces,3));
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.ids,4));
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }
}
