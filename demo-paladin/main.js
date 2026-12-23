import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {rosterModel} from '../src/roster-model.ts';
import {paladin} from './paladin.js';
import {citadel} from './citadel.js';

const find=id=>document.getElementById(id);
const canvas=document.querySelector('canvas');
function setup(){
  const small=matchMedia('(pointer:coarse)').matches||innerWidth<960;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.91;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.035,100);
  const studio=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(studio,.04).texture;
  studio.dispose();pmrem.dispose();
  scene.environmentIntensity=.39;
  scene.fog=new T.FogExp2(0x415d79,.084);
  const sky=new T.Mesh(new T.SphereGeometry(60,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{warm:{value:0}},
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;uniform float warm;
    void main(){
      vec3 d=normalize(ray);
      float h=smoothstep(-.08,.52,d.y);
      vec3 c=mix(mix(vec3(.11,.24,.42),vec3(.9,.36,.14),warm),vec3(.015,.05,.116),h);
      c+=pow(max(0.,dot(d,normalize(vec3(.09,.12,-1.)))),80.)*mix(vec3(.37,.78,1.35),vec3(1.6,.9,.32),warm);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }));
  scene.add(sky);
  function sun(color,p,x,y,z){
    const light=new T.DirectionalLight(color,p);
    light.position.set(x,y,z);scene.add(light);return light;
  }
  const key=sun(0xffdda5,2.25,-5,4,2);
  key.castShadow=true;
  key.shadow.mapSize.setScalar(small?1024:2048);
  Object.assign(key.shadow.camera,{left:-2.5,right:2.5,bottom:-2.5,top:2.5,near:.5,far:13});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias=-.00014;key.shadow.normalBias=.008;
  const edge=sun(0x93d6ff,5.7,2,1,-4);
  const ambient=new T.HemisphereLight(0xbadfff,0x795443,.48);
  scene.add(ambient);
  const lights=[-1,1].map(s=>{
    const l=new T.PointLight(0xff6b22,9,5);l.position.set(2.35*s,1.12,-2);scene.add(l);return l;
  });
  const fires=citadel(scene);
  // A close, cool fill catches the engraved surfaces without lighting the whole nave.
  const fill=new T.PointLight(0xa8d7ff,2.6,3.6);
  fill.position.set(1,2.2,1.1);scene.add(fill);
  const hero=paladin(),old=rosterModel('Hpal'),stage=new T.Group();
  const box=new T.Box3().setFromObject(old);
  const scale=2.08/(box.max.y-box.min.y);
  old.scale.setScalar(scale);old.position.y=-box.min.y*scale;
  old.castShadow=true;old.receiveShadow=true;
  stage.add(hero.root,old);
  // Keep feet on the pedestal when the hero turns.
  const contact=new T.Mesh(new T.PlaneGeometry(1.7,1.3),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){float r=length(v-.5);gl_FragColor=vec4(.012,.008,.02,.86*(1.-smoothstep(.03,.48,r)));}'
  }));
  contact.rotation.x=-Math.PI/2;contact.position.y=.008;stage.add(contact);scene.add(stage);
  const dustPositions=[];
  for(let i=0;i<360;i++)dustPositions.push(Math.random()*11-5.5,Math.random()*5-1,Math.random()*-7+1.3);
  const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(dustPositions,3)),
    new T.PointsMaterial({size:.012,color:0xffce78,opacity:.65,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  scene.add(dust);

  let zoom=0,yaw=-.21,tilt=0,currentZoom=0,warm=false,original=false;
  function resize(){
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,small?1.4:1.8));
    renderer.setSize(innerWidth,innerHeight,false);
  }
  resize();window.addEventListener('resize',resize);
  function pressed(id,value){find(id).setAttribute('aria-pressed',String(value))}
  function switchHero(showOld){
    original=showOld;old.visible=original;hero.root.visible=!original;
    pressed('old',original);pressed('new',!original);
    find('caption').textContent=original?'Mô hình đang dùng trong game':'Giáp thép · Vàng chạm khắc';
  }
  switchHero(false);
  find('old').onclick=()=>switchHero(true);
  find('new').onclick=()=>switchHero(false);
  function setZoom(value){
    zoom=T.MathUtils.clamp(value,0,1);
    pressed('closeup',zoom>.5);
    const title=zoom>.5?'Toàn thân':'Cận cảnh';
    find('closeup').querySelector('span').textContent=title;
    find('closeup').setAttribute('aria-label',title);
  }
  setZoom(0);
  find('closeup').onclick=()=>setZoom(zoom>.5?0:1);
  find('light').setAttribute('aria-label','Đổi ánh sáng');
  find('light').onclick=()=>{
    warm=!warm;pressed('light',warm);
    key.color.setHex(warm?0xffb56d:0xffdda5);
    key.position.x=warm?4:-5;
    edge.color.setHex(warm?0xffb367:0x93d6ff);
    scene.fog.color.setHex(warm?0xb47150:0x415d79);
    sky.material.uniforms.warm.value=+warm;
    ambient.intensity=warm?.66:.48;
  };
  function reset(){yaw=-.21;tilt=0;setZoom(0)}
  find('reset').onclick=reset;
  let pointer=null;
  canvas.onpointerdown=e=>{
    if(pointer)return;
    canvas.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  canvas.onpointermove=e=>{
    if(pointer?.id!==e.pointerId)return;
    yaw+=(e.clientX-pointer.x)*.012;
    tilt=T.MathUtils.clamp(tilt+(e.clientY-pointer.y)*.003,-.17,.29);
    pointer.x=e.clientX;pointer.y=e.clientY;
  };
  canvas.onlostpointercapture=canvas.onpointercancel=()=>{pointer=null};
  window.addEventListener('blur',()=>{pointer=null});
  canvas.onwheel=e=>{e.preventDefault();setZoom(zoom-e.deltaY*.0016)};
  window.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft')yaw-=.18;
    if(e.key==='ArrowRight')yaw+=.18;
    if(e.key==='Escape')reset();
    if(e.key==='+'||e.key==='=')setZoom(zoom+.2);
    if(e.key==='-')setZoom(zoom-.2);
  });
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let last=0;
  function draw(ms){
    const t=still?0:ms*.001,dt=(ms-last)*.001;last=ms;
    currentZoom=still?zoom:T.MathUtils.lerp(currentZoom,zoom,1-Math.exp(-dt*10));
    const portrait=camera.aspect<=1;
    const z=currentZoom;
    const framing=portrait?Math.max(6.04,(original?4.32:3.57)/camera.aspect):5.12;
    const distance=T.MathUtils.lerp(framing,portrait?(original?3.85:2.75):2.04,z);
    const target=T.MathUtils.lerp(1.069,original?1.55:1.64,z);
    camera.position.set(0,target+distance*((1-z)*.074+tilt),distance);
    camera.lookAt(0,target,0);
    camera.setViewOffset(innerWidth,innerHeight,portrait?0:-innerWidth*.055,0,innerWidth,innerHeight);
    stage.rotation.y=yaw;
    hero.pose(t);fires(t);
    lights.forEach((l,i)=>l.intensity=9+1.3*sinWave(t,i));
    dust.position.y=.2*Math.sin(.54*t);dust.position.x=.42*Math.cos(.31*t);
    renderer.render(scene,camera);
    const {calls,triangles}=renderer.info.render;
    const {geometries,textures}=renderer.info.memory;
    Object.assign(canvas.dataset,{calls,triangles,geometries,textures,yaw,zoom:currentZoom.toFixed(2),model:original?'Hpal':'demo'});
  }
  function sinWave(t,i){return Math.sin(t*5+i)*.6+Math.sin(t*13+i)*.4}
  draw(0);find('status').hidden=true;
  renderer.setAnimationLoop(draw);
}
try{setup()}catch(err){
  find('status').textContent='Không thể dựng cảnh. Hãy bật WebGL 2 trong trình duyệt.';
  throw err;
}
