import type {Skill} from './hero-skills.js';
import {items} from './gear.js';
import {language,tr} from './language.js';

// Match the combat bindings, including variants that share a display name.
// Keep the simulation and the skill data sent over the network language-neutral.
const skills=new Map<string,string>();
function describe(codes:string,description:string){
  for(const code of codes.split(' '))skills.set(code,description);
}
describe('A00M','Heal yourself and nearby wounded allies.');
describe('A00H','Roar to reduce the damage and armor of nearby enemies.');
describe('A00A AEfk A00U A00E','Fire a volley at enemies in range.');
describe('A010','Reset cooldowns and increase damage and attack speed.');
describe('AOwk','Become invisible and move faster until you attack. Your first strike deals extra damage.');
describe('AOww','Spin your blade continuously around you.');
describe('A01U','Set a trap that explodes when enemies approach.');
describe('A01X','Set a laser trap that fires at nearby targets.');
describe('A03F A023','Turn the target into a sheep, temporarily preventing it from attacking.');
describe('AOsh AUcs A00G','Launch a wave that passes through enemies in a straight line.');
describe('AUim','Raise a line of spikes that damage and stun enemies.');
describe('AOws AOw2','Stomp the ground to damage and stun nearby enemies.');
describe('AHtc','Damage and slow nearby enemies.');
describe('A03Q A012','Briefly increase attack damage and armor.');
describe('AOcl A02B','Lightning jumps between nearby targets.');
describe('ANfl A02H','Fire several bolts of lightning at once.');
describe('A01S','Heal yourself and nearby allies. Enemies in the area take damage equal to 10% of the healing.');
describe('A01M ANmo AEsf A00Q A03O','Deal repeated waves of damage around the caster.');
describe('A02U A006','Drain the health of enemies in the area over time.');
describe('A02J','Become temporarily invulnerable.');
describe('Arsp A03P A013','Deal repeated waves of damage in the target area.');
describe('A01P AUin','Trigger an explosion that stuns enemies and summons an Infernal.');
describe('A01R A003 A00I A00V AHtb','Damage and stun a single target.');
describe('A00X','Rain down Infernals to damage and stun enemies in the area.');
describe('A00S A02G A022','Trigger repeated explosions that damage and stun enemies.');
describe('AUfn','Blast the target with ice, slowing and damaging nearby enemies.');
describe('A04C','Unleash a wave of frost that slows and damages enemies.');
describe('ANfa','Fire a frost arrow that slows the target.');
describe('AUfu A02Y','Increase armor and slow attackers.');
describe('AUls A03G','A swarm attacks nearby enemies and drains their health.');
describe('ANrf AHbz','Rain down waves of damage at the target location.');
describe('ANdo','Damage and silence the target.');
describe('AEsh','Throw a poisoned dagger that deals instant damage, slows the target and deals damage over time.');
describe('A007','Silence the target, reduce its attack damage and deal damage over time.');
describe('A019 A00K A03T','Focus damage on a single target.');
describe('Acdh','Slow enemies in the area and reduce their accuracy.');
describe('ANbf ANcf','Breathe fire through enemies in your path.');
describe('AOeq','Shake the ground and slow enemies in the area.');
describe('A03L','Transform into Warlock Archimonde, gaining ranged attacks and increased speed.');
describe('AEme','Take demon form, gaining ranged attacks, health and movement speed.');
describe('AHav','Gain armor, health, damage and spell immunity while transformed.');
describe('A02M','Take bear form to gain armor and regenerate health. Cast again to return to your original form.');
describe('A02W','Transform into a wolf for 45 seconds.');
describe('A02T A02S','Bombard the target area with waves of explosive rounds.');
describe('AEer','Root the target and deal damage over time.');
describe('A026','Regenerate health over 8 seconds.');
describe('A02N','Increase damage, armor and health regeneration.');
describe('AHfa A01J A03B','Spend mana to fire an empowered shot.');
describe('A038 A03A','Spend mana to fire a laser that deals extra damage.');
describe('A015 A036 A03C','Explosive rounds deal splash damage around the target.');
describe('ANsi','Briefly silence enemies in the area.');
describe('AEim','Toggle a ring of fire around you. Drains mana every second.');
describe('A017','Toggle a ring of lightning around you. Drains mana every second.');
describe('AHdr A03H','Drain health and restore mana while the target stays in range.');
describe('A04R','Summon a series of elemental waves.');
describe('A03K','Increase attack speed and movement speed, and evade damage.');
describe('A01F','Three elemental warriors with Critical Strike and Cleaving Attack fight for 45 seconds.');
describe('AOmi A00T','Create a mirror image to fight alongside you.');
describe('ANsg','Summon a bear. From rank 3, it uses Blink to close in on enemies.');
describe('ACs8','Summon a spirit beast. It gains Feedback at rank 2 and automatically casts Mana Burn from rank 3.');
describe('AUcb','Summon beetles. They gain Burrow at rank 2. At rank 4 they sacrifice themselves with Unstable Concoction to deal area damage.');
describe('A04Y','Summon an owl that automatically casts Inner Fire, Abolish Magic and Faerie Fire on suitable targets.');
describe('AHpx','Summon a phoenix that burns nearby enemies with Phoenix Fire.');
describe('AEsv','Summon an ally that uses Spirit of Vengeance to raise up to 6 spirits from enemy corpses.');
describe('ANto','Summon a tornado that slows enemies, deals area damage and automatically casts Tornado Spin.');
describe('A00Y Arsw ANwm ACs7 ANsw A035 A00J AHwe A01B','Summon temporary allies to fight alongside you.');
describe('AHad A008 A01H A03D AUts A04W A02C','Increase defense or reduce incoming damage.');
describe('AOcr A000','Attacks have a chance to critically strike.');
describe('A045 A004 AEar A029','Increase attack damage.');
describe('A00F','Burn mana and deal extra damage to targets with mana.');
describe('A01I AEev A028','Increase the chance to dodge attacks.');
describe('A00W A055','Attacks have a chance to deal splash damage.');
describe('AOae','Increase movement and attack speed.');
describe('A011 AHbh','Attacks have a chance to stun and deal extra damage.');
describe('AEah','Reflect melee damage.');
describe('A034 AUau A03Y','Regenerate health over time.');
describe('A020 ANic','Attacks deal extra damage over time.');
describe('ANca','Melee strikes cleave nearby targets.');
describe('A04G A03J A03I','Automatically damage nearby enemies.');
describe('ANdb Acdb','Gain a chance to dodge attacks and land critical strikes.');
describe('A00P','Reduce the armor of nearby enemies.');
describe('A00N','Increase strength, agility and intelligence.');
describe('AUav A005','Steal health with basic attacks.');
describe('A02K A027','Resist spell damage.');
describe('A02A','Automatically fire multiple arrows at nearby enemies.');
describe('A02O','Reduce the movement and attack speed of nearby enemies.');
describe('A00B','Add lightning damage to attacks.');
describe('A039','Upgrade Rocket Launcher, Plasma Rifle and Laser.');

export function skillDescription(skill:Skill){
  if(language==='vi')return skill.description;
  const description=skills.get(skill.code);
  if(!description)return skill.description;
  return description+(skill.grants?.length?' Level 20 also grants '+skill.grants.join(', ')+'.':'');
}

const equipment:Record<string,string>={
  I004:'+550 damage, +25% attack speed, +75 agility and +20 movement speed.',
  I006:'+12,500 health, +100 armor, +75 strength and +20 health regeneration.',
  asbl:'+1,250 attack damage.',
  I001:'+100 armor. Banish prevents the target from attacking and reduces movement speed by 50% for 15 seconds. Costs 50 mana. Range 800.',
  clfm:'Deal 300 damage per second to ground enemies within a radius of 160.',
  spsh:'Dodge 15% of attacks. Block one harmful spell every 40 seconds.',
  modt:'Restore health equal to 50% of attack damage dealt.',
  wild:'Summon a Furbolg (nfra) for 180 seconds. It automatically casts Blink and War Stomp.',
  oli2:'+100 damage. Attacks have a 35% chance to trigger Purge. Slow duration is unverified.',
  ofir:'+100 damage. Attacks deal splash damage within a radius of 140.',
  odef:'+100 damage. Killing blows summon a dark minion (n00K) for 80 seconds.',
  pghe:'Restore 3,000 health to the hero.',
  pgma:'Restore 3,000 mana to the hero.',
  I002:'The map script fully restores the user’s health and mana. AIra lists 99,999 health and mana within a radius of 600.',
  ankh:'Revive immediately in place at full health. Each revival automatically consumes one charge.',
  tkno:'Gain one hero level.',
  tpow:'+10 strength, agility and intelligence. DualHeroStats applies the bonus separately to the reserve hero.',
  I00C:'+100 strength, agility and intelligence. DualHeroStats applies the bonus separately to the reserve hero.',
  stwp:'Teleport the hero and nearby units to the allied town hall. Cast time 5 seconds. Radius 1,100.',
  whwd:'Place a healing ward (ohwd) for 30 seconds. Cast range 500. Aura radius 500.',
  pams:'Gain spell immunity for 15 seconds.',
  pnvu:'Become invulnerable for 15 seconds.',
  I000:'Grants Endurance, Command, Devotion and Unholy auras within a radius of 900.',
  I003:'Lightning attacks, 50% life steal and +10,000 damage. Maximum attack speed is unverified.',
  I008:'+50,000 health. Armor and damage reflection need verification against A014 in SLK and W3A. Revival is unverified.',
  I009:'+2,500 strength, agility and intelligence. The effect of removing this item is unverified.',
  nspi:'Grants spell immunity. Interactions with individual skills are unverified.',
  I00A:'+100 armor for 45 seconds within a radius of 99,999.',
  rspd:'Increase movement speed for 60 seconds within a radius of 99,999.',
  flag:'Drops at the Necropolis when a Magnataurus appears.'
};

export function itemLabel(code:string){
  const item=items[code]!;
  return tr(item.label,item.name.replace(/'$/,''));
}
export function itemDescription(code:string){
  return language==='en'&&equipment[code]||items[code]!.description;
}
