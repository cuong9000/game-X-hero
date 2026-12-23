import * as T from 'three';
import {isMelee,unitsPerMetre} from './range.js';
import {heroRows,helper,palette,type Kind} from './hero-skills.js';
import type {Battle} from './battle.js';
import {attackFx,skillClip} from './hero-vfx.js';
import {pixelBursts} from './pixel-bursts.js';
import {spellZones} from './spell-zones.js';
import {summonSpells} from './summon-source.js';
import type {Clip} from './pixel-atlas.js';

const tau=Math.PI*2,white=0xfff9ed;
const unit=(t:number)=>Math.max(0,Math.min(1,t));
type Stroke=Kind|'hit'|'arrow'|'shot';
function cue(){
  return {at:-10,life:0,kind:'hit' as Stroke,ink:0,radius:0,
    clip:undefined as Clip|undefined,release:undefined as Clip|undefined,
    code:'',size:0,delay:0,proc:undefined as Clip|undefined,leech:false,alpha:1,
    start:new T.Vector3(),end:new T.Vector3()};
}
type Cue=ReturnType<typeof cue>;
function reset(e:Cue,time:number){
  e.at=time;e.code='';e.size=0;e.radius=0;e.delay=0;
  e.clip=e.release=e.proc=undefined;e.leech=false;e.alpha=1;
  return e;
}
const electricVolley=new Set(['A00E','ANfl','A02H']);
const launchBlast=new Set(['A015','A036','A03C']);
const rocket=new Set(['A01J','A03B','A00U','A00V','A015']);
const floorClips=new Set<Clip>(['fire','meteor','holy','lightning','star','blessing','heal','freeze','summon','quake','frost','wave','root','smoke','explosion','hammer','cleave','water','poison','ice']);

// Autonomous spells use the summon and target positions captured on the same
// simulation step. Attack modifiers only add a small accent to the existing hit.
type SummonArt=readonly [clip:Clip,size:number,path?:'bolt'|'quake'|'blast'|'summon'|'shot',tint?:number,area?:number];
const summonArt:Partial<Record<Battle['summonCasts'][number]['code'],SummonArt>>={
  A00D:['blink',2],Awrs:['quake',3,'quake',0xffae5a,summonSpells.Awrs.Area],
  ACif:['blessing',2.2,'bolt',0xffd978],ACd2:['spark',1.7,'bolt',0x83fff0],
  ACff:['curse',1.8,'bolt',0xf1a3ff],Avng:['soul',2.3,'summon',0x71ffc0],
  Ambd:['arcane',2,'shot',0xb681ff],ANpi:['rage',2.6],Atsp:['wind',2.2],A031:['spin',2.6],
  Apxf:['fire',2.2,'bolt',0xff8131],A01W:['explosion',3,'blast',0xff702b,summonSpells.A01W.DataA],
  Abu2:['smoke',1.6],Abu3:['smoke',1.6],A01Q:['smoke',1.6],
  Auco:['explosion',3.4,'blast',0xf6d542,summonSpells.Auco.DataA],
  A032:['zap',1.5],Alit:['zap',1.45],AIll:['zap',1.5],
  ACct:['crit',1.8],ACbh:['stun',1.5],ACce:['cleave',1.8],Afbb:['arcane',1.4],Afr2:['ice',1.7]
};

/** Separate pools keep bursts of minor hits from evicting a spell or boss warning.
 * Capture colors and world-space endpoints once, including across a Tab swap. */
export function campaignFx(scene:T.Object3D){
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const pixels=pixelBursts(scene),zones=spellZones(scene);
  const casts=Array.from({length:12},cue),hits=Array.from({length:48},cue),accents=Array.from({length:32},cue);
  const summons=Array.from({length:16},cue);
  let summonCursor=0;
  const learned=new Map<Battle['hero']['skills'][number],number>();
  const active=cue();
  let castCursor=0,hitCursor=0,accentCursor=0,room=-1,reduced=false;
  const material=new T.MeshBasicMaterial({blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  function pool(geometry:T.BufferGeometry,count:number){
    const mesh=new T.InstancedMesh(geometry,material,count);
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0,new T.Color());
    mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
    mesh.count=0;mesh.visible=false;
    scene.add(mesh);
    return mesh;
  }
  const shards=pool(new T.OctahedronGeometry(1),512);
  const lines=pool(new T.CylinderGeometry(1,1,1,5,1,true).rotateX(Math.PI/2),320);
  // Faceted water body with a separate luminous foam line and spray.
  const water=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.68});
  const fins=pool(new T.OctahedronGeometry(1),160);
  fins.material=water;
  const batches=[shards,lines,fins];
  const shape=new T.Object3D(),color=new T.Color();
  const tip=new T.Vector3(),next=new T.Vector3(),pos=new T.Vector3(),socket=new T.Vector3();

  function emit(mesh:T.InstancedMesh,tint:number,energy:number){
    if(mesh.count===mesh.instanceMatrix.count||energy<=0)return;
    shape.updateMatrix();
    mesh.setMatrixAt(mesh.count,shape.matrix);
    mesh.setColorAt(mesh.count++,color.setHex(tint).multiplyScalar(energy));
  }
  function spark(x:number,y:number,z:number,w:number,h:number,length:number,tint:number,power:number,face?:T.Vector3){
    shape.position.set(x,y,z);
    if(face)shape.lookAt(face);else shape.rotation.set(0,0,x*.33);
    shape.scale.set(w,h,length);
    emit(shards,tint,power);
  }
  function line(a:T.Vector3,b:T.Vector3,width:number,tint:number,power:number){
    const length=a.distanceTo(b);
    if(length<.001)return;
    shape.position.lerpVectors(a,b,.5);
    shape.lookAt(b);shape.scale.set(width,width,length+width*.6);
    emit(lines,tint,power);
  }

  function accent(clip:Clip,x:number,z:number,size:number,time:number,alpha=1){
    const e=reset(accents[accentCursor++%accents.length]!,time);
    e.clip=clip;e.size=size;e.life=.65;e.end.set(x,1.12,z);e.alpha=alpha;
  }
  function capture(b:Battle,time:number){
    for(const c of b.summonCasts){
      const art=summonArt[c.code];
      if(!art)continue;
      const [clip,size,path='hit',tint=white,area=0]=art;
      const e=reset(summons[summonCursor++%summons.length]!,time);
      e.code=c.code;e.kind=path;e.clip=clip;e.size=size;e.ink=tint;
      e.radius=area/unitsPerMetre;e.life=size>=2?.61:.4;
      e.start.set(c.from.x,1.12,c.from.z);
      e.end.set(c.to.x,clip==='stun'?2.15:1.12,c.to.z);
      if(path==='bolt')e.delay=.16;
      if(clip==='blink'){e.release='blink';e.delay=.06;}
    }
    if(b.defense?.caster===b.hero.id)accent(b.defense.blocked?'shield':'blink',b.player.x,b.player.z,2.25,time);
    b.defense=undefined;
    for(let i=0;i<b.hero.skills.length;i++){
      const s=b.hero.skills[i]!;
      if(!s.passive)continue;
      const rank=b.hero.rank(i),old=learned.get(s);
      if(old!==undefined&&rank>old)accent(skillClip[s.code]!,b.player.x,b.player.z,1.95,time,.48);
      if(old!==rank)learned.set(s,rank);
    }
    for(const c of b.casts){
      // Moving and channelled spells must stop at the same time as their pulse.
      if(c.skill.kind==='spin'||c.skill.kind==='drain'||c.skill.code==='A04R')continue;
      const e=reset(casts[castCursor++%casts.length]!,time);
      e.kind=c.skill.kind;e.ink=c.skill.color;e.code=c.skill.code;
      e.clip=skillClip[e.code];
      e.size=e.kind==='storm'||e.kind==='nova'||e.kind==='quake'?4.5:e.kind==='shield'?2.5:3.2;
      e.radius=c.area/unitsPerMetre;
      e.life=e.kind==='slash'||e.kind==='dash'?.43:.8;
      e.start.set(c.from.x,1.12,c.from.z);
      e.end.set(c.to.x,1.12,c.to.z);
      if(e.code==='A038'||e.code==='A03A')e.kind='shot';
      if(e.code==='AHfa'||e.code==='ANfa')e.kind='arrow';
      if(e.kind==='bolt'||e.kind==='arrow'||e.kind==='stun'||e.kind==='shot'||launchBlast.has(e.code)){
        if(c.caster===b.hero.id)e.start.copy(socket);
        e.release=c.caster==='H008'||c.caster==='H002'?'muzzle':'spark';
        if(e.kind!=='shot')e.delay=.16;
      }
      if(e.kind==='chain'||e.kind==='volley'){e.size=1.65;e.alpha=.57;}
      if(e.kind==='shield'||e.kind==='frenzy'||e.kind==='heal')e.alpha=.72;
      if(c.recipients)for(const ally of c.recipients){
        if(ally.x===e.end.x&&ally.z===e.end.z)continue;
        const clip=e.code!=='A01F'?e.clip!:ally.x<e.start.x?'zap':ally.x>e.start.x?'fire':'quake';
        accent(clip,ally.x,ally.z,2.25,time,.84);
      }
    }
    let previous:Battle['effects'][number]|undefined;
    for(const hit of b.effects){
      const e=reset(hits[hitCursor++%hits.length]!,time),{caster,skill,basic}=hit;
      e.life=.52;
      e.ink=skill?.color??(caster?palette[caster]:hit.spell?0xff7e28:0x88e8ff);
      e.end.set(hit.x,1.16,hit.z);
      e.kind='hit';
      e.start.copy(e.end);
      if(basic&&caster){
        const attack=attackFx(caster,basic.form);
        e.kind=attack.path;e.clip=attack.clip;e.release=attack.release;e.size=attack.size;
        e.proc=skillClip[basic.proc];e.leech=basic.leech;
        if(caster===b.hero.id)e.start.copy(socket);
        else e.start.set(basic.from.x,1.16,basic.from.z);
        e.delay=e.kind==='arrow'||e.kind==='bolt'?.16:0;
      }else if(skill?.kind==='volley'||skill?.kind==='chain'){
        e.code=skill.code;e.clip=skillClip[e.code];e.size=2;
        e.kind=skill.kind==='chain'||electricVolley.has(e.code)?'chain':'arrow';
        if(e.kind==='arrow')e.delay=.16;
        if(skill.kind==='chain'&&previous?.skill===skill)e.start.set(previous.x,1.16,previous.z);
        else if(caster===b.hero.id)e.start.copy(socket);
        else{
          const origin=b.casts.find(c=>c.caster===caster&&c.skill===skill)?.from??b.player;
          e.start.set(origin.x,1.16,origin.z);
        }
      }else if(skill){
        // A cast already owns its main impact. Only add smaller accents for
        // secondary victims and later pulses (including damage over time).
        const cast=b.casts.find(c=>c.caster===caster&&c.skill===skill);
        if(!cast||cast.to.x!==hit.x||cast.to.z!==hit.z){
          e.clip=skill.code==='A01S'?'holy':skillClip[skill.code];e.size=skill.kind==='storm'?2.25:1.75;
          if(cast&&launchBlast.has(skill.code))e.delay=.16;
        }
        if(cast&&(skill.kind==='bolt'||skill.kind==='stun'))e.delay=.16;
      }else if(caster&&hit.spell&&!hit.attacker){
        e.clip=caster==='Nbst'?'root':'spark';e.size=1.7;
      }else if(!hit.spell&&!skill&&hit.attacker!==b.castle){
        const type=hit.attacker?.row.weapTp1??(caster===b.hero.id?b.weapon.type:caster&&heroRows[caster].weapTp1);
        if(hit.attacker)e.start.set(hit.attacker.x,1.16,hit.attacker.z);
        else if(caster===b.hero.id)e.start.copy(socket);
        else e.start.set(b.player.x,1.16,b.player.z);
        const skills=hit.attacker?.pet?.profile.skills;
        // Lightning Attack replaces the normal projectile with one beam.
        if(skills?.includes('A032')||skills?.includes('Alit')){
          e.kind='shot';e.ink=0x83d6ff;
        }else if(type&&isMelee({type}))e.kind='slash';
        else if(type==='instant')e.kind='shot';
        else e.kind=caster==='Hvwd'||caster==='H007'||caster==='Emoo'?'arrow':'bolt';
      }
      previous=hit;
    }
  }

  // A stepped, forked discharge for each link. Drain uses a smooth inward helix.
  function tether(e:Cue,t:number,power:number){
    const drain=e.kind==='drain',step=reduced?0:Math.floor(t*12);
    tip.copy(e.start);
    for(let j=1;j<=12;j++){
      const u=j/12,angle=drain?u*tau*2-t*tau:step*4+j*8.31;
      const offset=(drain?.13:.32)*Math.sin(Math.PI*u);
      next.lerpVectors(e.start,e.end,u);
      next.x+=offset*Math.cos(angle);next.y+=offset*Math.sin(angle);
      line(tip,next,.049,e.ink,power);
      line(tip,next,.014,white,power*.8);
      if(drain&&j%4===0){
        pos.lerpVectors(e.end,e.start,(t*2+j/12)%1);
        spark(pos.x,pos.y,pos.z,.09,.09,.24,white,power,e.start);
      }else if(!drain&&j%4===2){
        pos.copy(next);pos.x+=.44*Math.cos(angle);pos.y+=.45*Math.sin(angle);
        line(tip,pos,.018,e.ink,power);
      }
      tip.copy(next);
    }
  }

  function blade(e:Cue,t:number,power:number,basic:boolean){
    const spin=e.kind==='spin',o=basic?e.end:e.start;
    const overhead=e.clip==='hammer'||e.clip==='cleave'||e.clip==='quake';
    const span=basic?Math.max(.6,e.size*.32):e.radius||2.1;
    const yaw=Math.atan2(e.end.x-e.start.x,e.end.z-e.start.z);
    const phase=spin?t*tau*2:yaw-1.2+2.4*unit(t*2);
    for(let i=0;i<=15;i++){
      const a=spin?phase-i*.22:Math.max(yaw-1.2,phase-i*.15);
      if(overhead){
        const sweep=a-yaw;
        next.set(o.x-Math.sin(yaw)*span*Math.cos(sweep),1.25-span*Math.sin(sweep),o.z-Math.cos(yaw)*span*Math.cos(sweep));
      }else{
        const y=spin?.98+Math.sin(a*2)*.33:1.58-i*.063;
        next.set(o.x+Math.sin(a)*span,y,o.z+Math.cos(a)*span);
      }
      if(i){
        const width=.09*Math.sin(Math.PI*i/16)*(basic?.67:1);
        line(tip,next,width,e.ink,power);
        line(tip,next,width*.28,white,power*.6);
      }
      tip.copy(next);
    }
  }

  function crest(x:number,z:number,ux:number,uz:number,width:number,t:number,power:number){
    for(let i=-11;i<=11;i++){
      const side=i/11,s=side*width,profile=1-side*side;
      const curl=.9*profile+.16*Math.sin(i*.9+t*13);
      const px=x+s*uz+curl*ux,pz=z-s*ux+curl*uz;
      const h=.14+profile*(1.08+.27*Math.sin(i*.86-t*10)+.17*Math.cos(i*2+t*15));
      shape.position.set(px,h*.47,pz);
      shape.rotation.set(.43,Math.atan2(ux,uz),.19*Math.sin(i+t*4),'YXZ');
      shape.scale.set(width*.21,h*.76,.47);
      emit(fins,i%3?0x1682bc:0x20aec8,.94*power);
      next.set(px+ux*.24,h,pz+uz*.24);
      if(i!==-11)line(tip,next,.047,i%3?0x61d9ff:white,power*.87);
      tip.copy(next);
      const foam=.065+.05*Math.cos(i*7+t*24);
      spark(next.x,h+.09,next.z,.13,foam,.21,0xaffaff,power);
      const rise=reduced?.3:(t*2.6+(i+11)*.37)%1;
      spark(px+ux*rise,h+profile*rise*(1-rise)*2.45,pz+uz*rise,.039,.082,.046,white,power*(1-rise));
    }
  }
  function surge(e:Cue,t:number,power:number){
    const dx=e.end.x-e.start.x,dz=e.end.z-e.start.z,d=Math.hypot(dx,dz)||1;
    const dash=e.kind==='dash',width=dash?.52:e.radius||2.1;
    pos.lerpVectors(e.start,e.end,unit(t*1.4));
    if(e.clip){
      const widthPx=Math.min(4.8,Math.max(2.5,width*1.4));
      pixels.draw(e.clip,pos.x,widthPx*.45,pos.z,widthPx,reduced?.33:Math.min(.81,t*.82+.12),power*.78);
    }
    if(e.code==='A00G'||e.code==='A04R'){
      crest(pos.x,pos.z,dx/d,dz/d,width,t,power);return;
    }
    const breath=e.code==='ANbf'||e.code==='ANcf'||e.code==='A04C';
    for(let i=-8;i<=8;i++){
      const side=i/8,s=side*width*(breath?.22+.78*unit(t*1.5):1),crest=1-side*side;
      const x=pos.x+s*dz/d,z=pos.z-s*dx/d;
      if(dash){
        if(i%4)continue;
        tip.set(x,1+side*.47,z);
        next.set(e.start.x+s*dz/d,tip.y,e.start.z-s*dx/d);
        line(tip,next,.05,e.ink,power);
      }else if(e.code==='AUim'||e.code==='AOsh'){
        const h=(.4+crest*1.1)*(i%2?.5:1);
        tip.set(x+.32*dx/d,h*2,z+.32*dz/d);
        spark(x,h*.65,z,.21,.2,h,i%3?e.ink:0xffe0a6,power,tip);
      }else if(e.code==='AUcs'){
        tip.set(x+dx/d,1.4,z+dz/d);
        spark(x,.92+.52*Math.sin(i*7+t*12),z,.3,.063,.45,e.ink,power,tip);
      }else{
        const cold=e.code==='A04C',lift=.45+.7*crest+.38*Math.sin(i*2-t*10);
        const length=(.42+crest*1.3)*Math.min(1,t*6);
        tip.set(x-dx/d*length,.83,z-dz/d*length);
        next.set(x+dx/d*crest,lift,z+dz/d*crest);
        line(tip,next,cold?.055:.095,e.ink,power*.74);
        spark(next.x,lift,next.z,.11,cold?.13:.28,.34,i%3?e.ink:cold?white:0xffbf40,power,tip);
        if(i%4===0&&!reduced)pixels.draw(cold?'ice':'fire',x,lift,z,2.4,.1+.5*((t*1.6+(i+8)*.17)%1),.72);
      }
    }
  }

  function burst(e:Cue,t:number,power:number){
    const o=e.end,r=Math.min(8,e.radius||1.4),ice=e.code==='AUfn';
    for(let i=0;i<16;i++){
      const angle=tau*i/16,d=r*Math.sqrt(t)*(.78+.18*Math.cos(3*i));
      const dx=Math.cos(angle),dz=Math.sin(angle);
      const x=o.x+dx*d,z=o.z+dz*d;
      if(e.kind==='quake'){
        tip.set(o.x+.3*dx,.08,o.z+.3*dz);
        next.set(x,.1,z);line(tip,next,.036,e.ink,power);
      }
      if(e.kind==='nova'&&!ice){
        const a=angle+Math.PI/8;
        tip.set(x,1.44-t,z);
        next.set(o.x+Math.cos(a)*d,1.44-t,o.z+Math.sin(a)*d);
        line(tip,next,.037,e.ink,power);
        spark(x,tip.y,z,.11,.25,.15,e.ink,power);
      }else if(e.kind==='blast'){
        spark(x,1+3*t*(1-t),z,.13,.16,.43,i%3?e.ink:white,power,o);
      }else{
        const h=(ice?1.45:.84)*Math.sin(t*Math.PI)*(.68+.32*Math.sin(i*5));
        spark(x,h,z,ice?.17:.31,h,.24,e.ink,power);
      }
    }
  }

  function blessing(e:Cue,t:number,power:number){
    const o=e.end,shield=e.kind==='shield',summon=e.kind==='summon';
    for(let i=0;i<12;i++){
      const a=tau*i/12+(shield?0:t*1.4),dx=Math.sin(a),dz=Math.cos(a);
      if(shield||summon){
        const r=summon?.69:1.2;
        tip.set(o.x+dx*r,.1,o.z+dz*r);
        next.set(o.x+dx*r,1.46,o.z+dz*r);
        line(tip,next,.042,e.ink,power);
        tip.set(o.x+dx*.16,2.48,o.z+dz*.16);
        line(tip,next,.03,e.ink,power*.85);
      }else{
        const y=.2+((t+i*.37)%1)*2.3;
        if(e.kind==='heal'){
          spark(o.x+dx,y,o.z+dz,.105,.034,.034,e.ink,power);
          spark(o.x+dx,y,o.z+dz,.035,.13,.035,e.ink,power);
        }else spark(o.x+dx*.85,y,o.z+dz*.85,.09,.55,.09,e.ink,power);
      }
    }
  }

  // Attached effects use the live pose each frame, unlike a cast's world-space
  // impact. One outer ward, one set of facets and one stream share the pools
  // even when the hero has several potions and a spell active at once.
  function buffs(b:Battle,time:number){
    const h=b.hero,g=b.game,{x,z}=b.player;
    const ward=Math.max(h.guard,g.invulnerable/10);
    const armor=Math.max(h.shield,g.armor/10);
    const magic=g.antiMagic/10;
    const power=Math.max(h.frenzy,h.boost,h.innerFire,h.form?.left??0);
    const heal=h.regenTime;
    if(!h.alive||!(ward||armor||magic||power||heal||h.wind))return;
    const t=reduced?0:time;
    const gain=reduced?.46:1;
    const breath=.5+.5*Math.sin(t*3.4);
    if(ward){
      // Keep the face clear by biasing the shield behind the torso. A purple
      // phase shift uses two drifting charges in place of the golden shell.
      const phase=h.id==='H009'&&h.guard&&!g.invulnerable;
      const f=gain*unit(ward*3);
      if(!phase)pixels.draw('shield',x,1.24,z,2.92+.07*breath,t*.57%1,f*(.51+.16*breath),1,-.1);
      for(let i=0;i<6;i++){
        const a=t*.52+i*tau/6,r=1.22;
        const px=x+r*Math.cos(a),pz=z+r*Math.sin(a);
        const y=1.22+.65*Math.sin(a*2+t);
        if(phase&&i%3===0)pixels.draw('charge',px,y,pz,.8,t*.65%1,.8*f);
        spark(px,y,pz,.045,.145,.045,phase?0xb85fff:0xffbd41,1.3*f);
        spark(px,y,pz,.095,.018,.095,white,.9*f);
      }
    }
    if(armor||magic){
      // Tilted floating diamond seals. Cold armor has a suspended ice core.
      const cold=h.shield&&(h.id==='Hamg'||h.id==='Ulic');
      for(let i=0;i<4;i++){
        const violet=magic&&(!armor||i%2);
        const ink=violet?0xae65ff:cold?0x63e2ff:0xffb13b;
        const f=gain*unit((violet?magic:armor)*3)*(ward?.7:1);
        const a=i*tau/4-t*.78,dx=Math.cos(a),dz=Math.sin(a);
        const px=x+dx*1.06,pz=z+dz*1.06,y=.96+.28*Math.sin(a*2-t*.83);
        for(let j=0;j<=4;j++){
          const side=j===1?.14:j===3?-.14:0;
          next.set(px-dz*side,y+(j===2?-.31:side?0:.31),pz+dx*side);
          if(j)line(tip,next,.013,ink,.96*f);
          tip.copy(next);
        }
        if(violet||cold)pixels.draw(violet?'charge':'freeze',px,y,pz,.52,(t*.72+i*.26)%1,.83*f,1,.03);
        else spark(px,y,pz,.057,.14,.057,ink,1.52*f);
      }
    }
    if(h.wind){
      // Two tapering streams climb from ankle to shoulder. Start each one
      // below the next so the ghosted Wind Walk model stays readable.
      for(let i=0;i<2;i++){
        const f=unit(h.wind*3)*gain;
        for(let j=0;j<=14;j++){
          const u=j/14,a=t*2.95+i*Math.PI-2.3*u,r=.9+.23*u;
          next.set(x+Math.cos(a)*r,1.48-.97*u+.33*Math.sin(a+t),z+Math.sin(a)*r);
          if(!j)pixels.draw('soul',next.x,next.y+.08,next.z,.8,(t*.94+.5*i)%1,.89*f,1,.04);
          else{
            line(tip,next,.035*(1-u)+.004,0x23e2c2,f*(1-u));
            line(tip,next,.011*(1-u)+.002,0xbaffff,f*(1-u));
          }
          tip.copy(next);
        }
      }
    }
    if(power){
      const rage=h.frenzy||h.form?.code==='AEme';
      const ink=rage?0xff5318:h.form?palette[h.id]:0xffbe39;
      const f=unit(power*3)*gain;
      pixels.draw(rage?'rage':h.form?'spark':'blessing',x,1.36,z,2.84,.28+.26*breath,.56*f,1,-.22);
      for(let i=0;i<7;i++){
        const a=i*2.4+t*2,u=(t*1.27+i*.43)%1;
        spark(socket.x+Math.sin(a)*.16,socket.y+u*.62,socket.z+Math.cos(a)*.16,
          .027,.13*(1-u),.027,ink,(1-u)*f*1.82);
      }
    }
    // Different heights and periods avoid a synchronized curtain of sparks.
    const tint=heal?0x5dff8d:h.wind?0x5bfff2:magic?0xc689ff:ward||armor?0xffd35d:palette[h.id];
    const fade=unit(Math.max(heal,h.wind,magic,ward,armor,power)*3)*gain;
    for(let i=0;i<(reduced?8:24);i++){
      const u=(t*(.47+.15*Math.sin(i*7))+i*.618)%1;
      const a=i*2.4+t*.53+u*.64,r=.81+.38*Math.sin(i*3.7);
      const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,y=.16+u*2.28;
      const f=fade*Math.sin(Math.PI*u);
      if(heal&&i%4===0){
        spark(px,y,pz,.076,.018,.076,tint,f);
        spark(px,y,pz,.018,.099,.018,tint,f);
      }else spark(px,y,pz,.018,.047+.055*u,.018,i%5?tint:white,f*1.26);
    }
  }

  function impact(e:Cue,t:number,fade:number){
    const clip=e.clip;
    if(!clip||t<0||t>=1)return;
    const o=e.end,size=e.size;
    const y=floorClips.has(clip)?Math.max(.9,size*.44):o.y;
    const mirror=e.end.x<e.start.x?-1:1;
    pixels.draw(clip,o.x,y,o.z,size,reduced?.36:t,fade*e.alpha*(reduced?.48:.97),mirror);
    if(e.proc)pixels.draw(e.proc,o.x,e.proc==='stun'?2.22:1.52,o.z,2.3,reduced?.31:t,fade,mirror);
    if(e.leech)pixels.draw('heal',e.start.x,1,e.start.z,1.85,reduced?.45:t,fade*.73);
  }

  function projectile(e:Cue,age:number,power:number){
    const f=unit(age/.16);
    if(f>=1||reduced)return;
    const missile=rocket.has(e.code);
    const arc=missile?.95:e.kind==='arrow'?.32:0;
    const trail=missile?.32:e.kind==='arrow'?.14:.23;
    const back=Math.max(0,f-trail);
    pos.lerpVectors(e.start,e.end,f);pos.y+=arc*4*f*(1-f);
    tip.lerpVectors(e.start,e.end,back);tip.y+=arc*4*back*(1-back);
    const w=missile?.1:e.kind==='arrow'?.04:.062;
    line(tip,pos,w,e.ink,power);
    line(tip,pos,w*.31,white,power);
    spark(pos.x,pos.y,pos.z,w*1.9,w*1.9,.35,missile?0xffbf48:e.ink,power*1.65,e.end);
    if(missile)pixels.draw('smoke',tip.x,tip.y,tip.z,1.65,.1+f*.4,.8);
    else if(e.kind!=='arrow')pixels.draw('spark',pos.x,pos.y,pos.z,1.34,f*.24,.9);
  }

  function paint(e:Cue,time:number,basic:boolean,intensity=1){
    const age=time-e.at;
    if(age>=e.life||age<0)return;
    const t=age/e.life,fade=unit((1-t)*2.4)*intensity;
    const power=fade*(reduced?.55:age<.07?.58:age<.15?1.65:1);
    const motionT=reduced?.38:t;
    if(e.release&&age<.28&&!reduced){
      const a=e.start;
      pixels.draw(e.release,a.x,a.y,a.z,1.35,age/.28,.88*intensity,e.end.x<a.x?-1:1,.1,
        e.release==='muzzle'?e.end:undefined);
    }
    const delay=reduced?0:e.delay;
    const landed=(age-delay)/(e.life-delay);
    if(e.kind!=='wave')impact(e,landed,fade);
    switch(e.kind){
      case 'slash':blade(e,motionT,power,basic);break;
      case 'dash':case 'wave':surge(e,motionT,power);break;
      case 'chain':if(basic&&t<.57)tether(e,motionT,power);break;
      case 'volley':
        // Fan of Light is radial, including casts into empty space.
        if(e.start.equals(e.end))for(let i=0;i<16;i++){
          const a=i*tau/16,d=unit(motionT*1.6)*e.radius;
          spark(e.start.x+d*Math.cos(a),1,e.start.z+d*Math.sin(a),.055,.15,.57,e.ink,power,e.start);
        }
        break;
      case 'quake':case 'nova':case 'blast':
        if(launchBlast.has(e.code))projectile(e,age,power);
        if(landed>=0)burst(e,reduced?.38:landed,power);
        break;
      case 'shield':case 'heal':case 'summon':case 'frenzy':blessing(e,motionT,power);break;
      case 'shot':if(age<.135){
        const laser=e.code==='A038'||e.code==='A03A';
        line(e.start,e.end,laser?.089:.034,e.ink,power);
        line(e.start,e.end,laser?.027:.011,white,power*1.4);
      }break;
      case 'bolt':case 'arrow':case 'stun':{
        projectile(e,age,power);
        if(e.kind==='stun'&&landed>=0)for(let i=0;i<4;i++){
          const a=motionT*tau+i*1.57;
          spark(e.end.x+.44*Math.cos(a),2.2,e.end.z+.44*Math.sin(a),.12,.24,.12,e.ink,power);
        }
        break;
      }
    }
    if(!basic||landed<.1)return;
    const f=unit((landed-.1)/.9),w=.068*(1-f),o=e.end;
    for(let i=0;i<(reduced?3:8);i++){
      const k=i*2.4+e.at*3,r=(.2+i*.11)*(reduced?.25:Math.sqrt(f));
      spark(o.x+Math.cos(k)*r,o.y+1.8*f-2*f*f+r*Math.sin(k),o.z+Math.sin(i)*r,w,w,w*3.8,i%3?e.ink:white,fade,o);
    }
  }

  function update(b:Battle,muzzle:T.Object3D,time:number){
    if(room!==b.game.positionVersion){
      room=b.game.positionVersion;
      for(const e of casts)e.life=0;
      for(const e of hits)e.life=0;
      for(const e of accents)e.life=0;
      for(const e of summons)e.life=0;
    }
    reduced=!!motion?.matches;
    lines.count=shards.count=fins.count=0;
    pixels.reset();
    muzzle.getWorldPosition(socket);
    capture(b,time);
    zones.update(b,time,reduced);
    // Reserve capacity for all live area warnings before rendering transient hits.
    for(const p of b.areas){
      if(p.victim)continue;
      const r=p.area/unitsPerMetre,ink=p.hostile?0xff3314:p.skill?.color??0x79dcff;
      if((p.drain||p.follow)&&(!b.hero.alive||p.caster!==b.hero.id))continue;
      active.ink=ink;active.radius=r;active.code=p.skill?.code??'';active.clip=skillClip[active.code];
      active.start.set(p.point.x,1.1,p.point.z);
      if(p.drain){
        if(p.drain.hp>0){
          active.kind='drain';active.start.copy(socket);
          active.end.set(p.drain.x,1.1,p.drain.z);
          tether(active,reduced?0:time,reduced?.4:.88);
          if(active.clip)pixels.draw(active.clip,p.drain.x,1.2,p.drain.z,2.3,reduced?.35:time%1,.8);
        }
        continue;
      }
      if(p.direction){
        active.kind='wave';
        active.end.set(p.point.x+16*p.direction.x,1.1,p.point.z+16*p.direction.z);
        // Three crests in flight, with a new one launched at each tick.
        const phase=reduced?.5:unit(1-p.next/p.every);
        for(let j=0;j<(reduced?1:3);j++){
          surge(active,(phase+j)/4.2,reduced?.5:.86-j*.15);
        }
        continue;
      }
      const spin=p.skill?.kind==='spin';
      if(spin){
        active.kind='spin';active.end.copy(active.start);
        blade(active,reduced?.35:time,reduced?.4:.89,false);
        if(active.clip)pixels.draw(active.clip,p.point.x,1.2,p.point.z,Math.min(6,r*1.8),reduced?.3:time*2%1,.9);
      }
      for(let i=0;i<20;i++){
        const a=tau*i/20+(spin&&!reduced?time*4:0);
        const dx=Math.cos(a),dz=Math.sin(a);
        spark(p.point.x+r*dx,.09,p.point.z+r*dz,.075,.15,.075,ink,.81);
        if(reduced)continue;
        if(spin){
          tip.set(p.point.x+r*dx-dz,1,p.point.z+r*dz+dx);
          spark(p.point.x+r*dx,1+.4*Math.sin(a*3),p.point.z+r*dz,.07,.07,.47,ink,.9,tip);
        }else if(p.hostile||p.skill?.kind!=='storm'){
          const f=(time*1.6+i*.47)%1,d=r*(.12+.8*(i*.61%1));
          spark(p.point.x+dx*d,5*(1-f),p.point.z+dz*d,.055,.42,.055,ink,1);
        }
      }
    }
    if(b.hero.alive)for(const [slot,skill] of b.hero.skills.entries()){
      const rank=b.hero.rank(slot);
      if(!rank||skill.kind!=='spin'||(!skill.passive&&b.hero.immolation!==skill.code))continue;
      const row=helper(skill.code,rank)??skill.ranks[rank-1]!;
      const radius=(row.Area??200)/unitsPerMetre;
      const clip=skillClip[skill.code]!;
      for(let j=0;j<4;j++){
        const a=j*tau/4+(reduced?0:time*.86);
        pixels.draw(clip,b.player.x+radius*Math.cos(a),.83,b.player.z+radius*Math.sin(a),
          1.8,reduced?.36:(time+j*.25)%1,reduced?.32:.68);
      }
      for(let i=0;i<16;i++){
        const angle=tau*i/16+(reduced?0:time*1.8);
        const f=reduced?.4:(i*.63+time*1.5)%1;
        spark(b.player.x+radius*Math.cos(angle),.1+f*.5,b.player.z+radius*Math.sin(angle),
          .073,.16+.25*(1-f),.073,skill.color,1.3-f);
      }
    }
    buffs(b,time);
    if(b.flash>0&&b.flashOwner===b.hero.id){
      const f=unit(b.flash/.55);
      for(let i=0;i<(reduced?3:12);i++){
        const a=i*2.4+time*6,r=(1-f)*.73;
        spark(socket.x+r*Math.cos(a),socket.y+r*Math.sin(a),socket.z+.22*Math.sin(i),.055*f,.15*f,.055*f,b.tint,1.6*f);
      }
      spark(socket.x,socket.y,socket.z,.16*f,.24*f,.16*f,white,.84);
    }
    for(const e of casts)paint(e,time,false);
    for(const e of hits)paint(e,time,true);
    for(const e of accents){
      if(!e.life)continue;
      const t=(time-e.at)/e.life;
      impact(e,t,unit((1-t)*2.2));
    }
    // The hero and live area warnings always have first use of shared buffers.
    for(const e of summons)paint(e,time,false,e.size>=2?.7:.47);
    pixels.flush();
    for(const batch of batches){
      batch.visible=batch.count>0;
      if(batch.visible){
        batch.instanceMatrix.needsUpdate=true;
        batch.instanceColor!.needsUpdate=true;
      }
    }
  }
  function dispose(){
    pixels.dispose();zones.dispose();
    for(const mesh of batches){mesh.removeFromParent();mesh.dispose();mesh.geometry.dispose();}
    material.dispose();water.dispose();
  }
  return {update,dispose};
}
