import * as T from 'three';

// Loop a fixed lattice around the camera, anchored to world coordinates so the
// flakes don't follow the player. Fade near the eye and before lattice wrap.
export function fieldAir(scene:T.Scene){
  const random=new T.Vector3();
  const n=matchMedia('(pointer: coarse)').matches?232:470;
  const positions=new Float32Array(3*n);
  for(let i=0;i<n;i++){
    random.set((i*.61803)%1,(i*.17191)%1,(i*.41331)%1).toArray(positions,i*3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(positions,3));
  const weather=new T.Vector4();
  const tint=new T.Color();
  const material=new T.ShaderMaterial({
    uniforms:{air:{value:weather},tint:{value:tint}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform vec4 air;
      varying float strength;
      void main(){
        float t=air.x;
        vec3 p=position*vec3(24.,9.,24.);
        p.x+=sin(t*.74+p.z)*.43+t*air.z;
        p.y+=t*air.y*(.61+position.x*.79);
        p.z+=sin(t*.56+p.y)*.34;
        vec2 rel=mod(p.xz-cameraPosition.xz+12.,24.)-12.;
        p.xz=rel+cameraPosition.xz;
        p.y=mod(p.y,9.);
        vec4 worldView=viewMatrix*vec4(p,1.);
        float dist=-worldView.z;
        strength=smoothstep(1.3,3.4,dist)*(1.-smoothstep(8.,11.8,length(rel)));
        strength*=smoothstep(0.,.9,p.y)*(1.-smoothstep(7.,9.,p.y));
        gl_Position=projectionMatrix*worldView;
        gl_PointSize=clamp((1.5+position.y)*air.w/max(dist,.5),1.,7.);
      }`,
    fragmentShader:`
      varying float strength;
      uniform vec3 tint;
      void main(){
        float l=length(gl_PointCoord-.5);
        gl_FragColor=vec4(tint,(1.-smoothstep(.04,.49,l))*strength);
      }`
  });
  const field=new T.Points(geo,material);
  field.frustumCulled=false;
  scene.add(field);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  return {
    update(t:number,overview:boolean,fire:boolean,ice:boolean,arena:number){
      field.visible=!overview&&!reduce.matches;
      weather.set(t,fire?1.27:ice?-1.61:arena?.58:-.27,fire?.61:ice?-.9:.24,fire?8:ice?9.4:6);
      tint.setHex(fire?0xff9236:ice?0xd3f5ff:arena?0xd7bcff:0xffd896);
      geo.setDrawRange(0,fire||ice?n:Math.floor(n*.35));
    },
    dispose(){
      field.removeFromParent();geo.dispose();material.dispose();
    }
  };
}
