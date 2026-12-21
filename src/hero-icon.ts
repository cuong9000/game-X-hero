import type {Id} from './dual.js';
import {heroImages} from './war3x-icons.js';

// Framing in the supplied atlas. Each comparison sheet is measured at
// 480 × 270. Wide turnarounds and single frames use their own dimensions.
// Keep source files intact and use the same framing in draft and combat.
type Reference=[
  file:string, faceX:number, faceY:number, faceSize:number,
  figureX:number, figureWidth:number, width?:number, height?:number
];
const references:Record<Id,Reference>={
  Hvwd:['ranger.webp',95,73,104,0,200,200,249],
  Hpal:['uther.webp',116,48,96,0,200,200,237],
  O00B:['druid.webp',106,76,128,0,200,200,270],
  H007:['dryad.webp',79,62,105,0,167,167,300],
  N00W:['ghost.webp',122,96,126,0,200,200,225],
  H000:['huntress.webp',99,52,103,0,200,200,284],
  H002:['marine.jpg',82,60,118,0,200,200,265],
  H008:['rifleman.webp',40,32,40,7,67,81,87],
  H009:['sorceress.webp',91,77,116,0,200,200,247],
  Nklj:['warlock.webp',94,58,115,0,200,200,295],
  Harf:['paladin_01',161,46,86,80,146],
  Hamg:['archmage_01',108,103,50,30,160,212,270],
  Hjai:['archmage_02',150,65,65,81,128],
  Hmkg:['mountain_king_01',159,86,115,80,164],
  Hblm:['blood_mage_01',157,71,106,81,153],
  Obla:['blademaster_01',151,61,100,74,135],
  Oshd:['shadow_hunter_01',171,81,107,77,163],
  Otch:['tauren_chieftain_01',157,110,132,66,167],
  Emoo:['priestess_of_the_moon_01',329,61,97,147,332,479,270],
  Ewar:['warden_01',155,69,91,82,140],
  Edem:['demon_hunter_01',151,81,102,15,245],
  Ulic:['lich_01',161,54,99,68,185],
  Udre:['dreadlord_01',159,122,94,43,221],
  Ucrl:['crypt_lord_01',155,97,163,17,228],
  Nbst:['beastmaster_01',101,45,84,0,195,788,210],
  Npbm:['pandaren_brewmaster_01',62,66,112,0,187,788,236],
  Nplh:['pit_lord_01',89,52,80,0,151,788,163]
};

function referenceStyle(ref:Reference,full:boolean){
  const [file,x,y,size,left,span,w=480,h=270]=ref;
  const width=full?span:size;
  const u=width===w?0:100*(full?left:x-size/2)/(w-width);
  const v=full?0:100*(y-size/2)/(h-size);
  const src=file.includes('.')?file:file+'.jpg';
  return `background-image:url('/siege/heroes/${src}');background-size:${100*w/width}% auto;background-position:${u}% ${v}%;${full?`aspect-ratio:${span}/${h};--ratio:${span/h}`:''}`;
}

export function heroFigure(id:Id){
  return `<aside class="hero-figure" aria-hidden="true"><span style="${referenceStyle(references[id],true)}"></span></aside>`;
}

export function heroIcon(id:Id){
  const image=heroImages[id];
  if(image)return `<span class="hero-icon" aria-hidden="true" style="background-image:url('${image}');background-size:cover"></span>`;
  return `<span class="hero-icon" aria-hidden="true" style="${referenceStyle(references[id],false)}"></span>`;
}
