import type {Id} from './dual.js';
import type {Clip} from './pixel-atlas.js';

interface AttackFx {
  path:'slash'|'arrow'|'bolt'|'shot'|'chain';
  clip:Clip;
  size:number;
  release?:Clip;
}

// Impact footprint in metres. Origin, direction and colour come from the strike.
export const attacks:Record<Id,AttackFx>={
  Hpal:{path:'slash',clip:'hammer',size:2.7},
  Obla:{path:'slash',clip:'slash',size:2.6},
  Oshd:{path:'bolt',clip:'poison',size:2.3,release:'soul'},
  Otch:{path:'slash',clip:'quake',size:3.2},
  Emoo:{path:'arrow',clip:'zap',size:1.9,release:'spark'},
  Harf:{path:'slash',clip:'slash',size:2.9},
  Nbst:{path:'slash',clip:'cleave',size:3},
  Udre:{path:'slash',clip:'claw',size:2.3},
  Ulic:{path:'bolt',clip:'ice',size:2.6,release:'freeze'},
  Ucrl:{path:'slash',clip:'claw',size:2.8},
  Nplh:{path:'slash',clip:'cleave',size:3.7},
  N00W:{path:'bolt',clip:'skull',size:2.1,release:'soul'},
  Npbm:{path:'slash',clip:'blunt',size:2},
  Nklj:{path:'slash',clip:'shadow',size:2.3},
  Hamg:{path:'bolt',clip:'water',size:2.7,release:'charge'},
  H002:{path:'shot',clip:'bullet',size:2.6,release:'muzzle'},
  O00B:{path:'slash',clip:'leaf',size:1.9},
  Hblm:{path:'bolt',clip:'fire',size:2.4,release:'spark'},
  Hvwd:{path:'arrow',clip:'shadow',size:2.3,release:'charge'},
  Ewar:{path:'slash',clip:'double',size:2.4},
  Edem:{path:'slash',clip:'double',size:2.9},
  H000:{path:'bolt',clip:'spin',size:2.7,release:'star'},
  H007:{path:'arrow',clip:'spark',size:2.3,release:'leaf'},
  Hjai:{path:'bolt',clip:'wave',size:2.9,release:'water'},
  H009:{path:'chain',clip:'zap',size:2.1,release:'charge'},
  Hmkg:{path:'slash',clip:'hammer',size:3.2},
  H008:{path:'shot',clip:'explosion',size:2.5,release:'muzzle'}
};
export const transformed:Partial<Record<string,AttackFx>>={
  A02M:{path:'slash',clip:'claw',size:3.2},
  A02W:{path:'slash',clip:'claw',size:2.6},
  A03L:{path:'bolt',clip:'shadow',size:3,release:'charge'},
  AEme:{path:'bolt',clip:'poison',size:3,release:'shadow'},
  AHav:{path:'slash',clip:'lightning',size:3.4}
};

export function attackFx(id:Id,form?:string){
  return (form&&transformed[form])||attacks[id];
}

// Rawcodes also cover passive ranks, triggered hits and upgraded Rifleman slots.
// Geometry is selected independently (e.g. lightning can be a chain or a storm).
export const skillClip:Record<string,Clip>={
  A00M:'heal',A00H:'curse',A00A:'holy',A00Y:'blessing',AHad:'shield',A010:'holy',
  AOwk:'wind',AOcr:'crit',AOmi:'blink',AOww:'spin',A045:'rage',A01F:'summon',
  A01U:'smoke',Arsw:'poison',A00F:'arcane',A01X:'plasma',A01I:'soul',A03F:'curse',
  AOsh:'quake',AOws:'blunt',A00W:'quake',A00E:'lightning',AOae:'wind',A03Q:'rage',
  AOcl:'zap',ANwm:'water',ANfl:'zap',A01M:'lightning',AEar:'spark',A02U:'lightning',
  A01S:'heal',A02J:'shield',A011:'freeze',A012:'blessing',A01H:'shield',
  ANsg:'summon',ACs7:'soul',ANsw:'wind',Arsp:'quake',AEah:'root',A02W:'claw',
  AUcs:'skull',A01P:'shadow',A01R:'skull',AUin:'meteor',A034:'soul',A00X:'meteor',
  AUfn:'frost',A04C:'frost',ANfa:'ice',A035:'freeze',AUfu:'freeze',A006:'ice',
  AUim:'quake',AUts:'shield',AUcb:'poison',AUls:'poison',A020:'poison',A00Q:'quake',
  ANrf:'fire',AOw2:'quake',ANca:'cleave',ANdo:'curse',AUau:'skull',A019:'shadow',
  A03T:'skull',A04G:'fire',A03P:'soul',
  Acdh:'smoke',ANbf:'fire',ANdb:'crit',AOeq:'quake',A03J:'fire',ANto:'wind',
  ACs8:'soul',A00J:'shadow',A03L:'arcane',Acdb:'crit',A03G:'shadow',A03O:'meteor',
  AHbz:'frost',AHwe:'water',A003:'freeze',AEsf:'star',A00P:'curse',A02Y:'water',
  A00V:'explosion',A00U:'explosion',A008:'shield',A00T:'smoke',A03Y:'heal',A02T:'explosion',
  AEer:'root',A026:'heal',A04W:'leaf',A02M:'claw',A055:'bleed',A04Y:'leaf',
  A02S:'fire',A00I:'fire',ANcf:'fire',AHpx:'fire',ANic:'fire',A00S:'meteor',
  A02N:'blessing',AHfa:'fire',A000:'crit',A015:'explosion',A013:'explosion',
  AEfk:'double',AEsh:'poison',ANsi:'curse',AEsv:'soul',A00N:'charge',A023:'blink',
  AUav:'bleed',AEim:'fire',A00K:'shadow',AEev:'blink',AEme:'shadow',A02K:'shield',
  A02B:'zap',A02H:'zap',A02C:'blessing',A02G:'star',A004:'rage',A007:'arcane',
  A028:'blink',A02A:'spark',A029:'leaf',A027:'shield',
  A00G:'wave',A01B:'water',AHdr:'soul',A04R:'wave',A02O:'ice',A022:'freeze',
  A03K:'blink',ANmo:'lightning',A03I:'zap',A03H:'zap',A00B:'lightning',
  AHtb:'hammer',AHtc:'lightning',AHbh:'stun',AHav:'lightning',A005:'hammer',A017:'zap',
  A01J:'explosion',A036:'plasma',A03D:'shield',A038:'zap',A039:'muzzle',
  A03B:'explosion',A03C:'plasma',A03A:'zap'
};
