import {source} from './campaign-source.js';
import {manual,catalog,rifleman,spells,upgrades,helpers} from './hero-catalog.js';
import type {Id} from './dual.js';

export const roster=manual;
export const heroRows={...source.units,H008:rifleman};
export type Kind='slash'|'spin'|'wave'|'bolt'|'chain'|'volley'|'blast'|'storm'|'quake'|'nova'|
  'heal'|'shield'|'frenzy'|'summon'|'drain'|'stun'|'dash'|'armor'|'weakness'|'haste'|'leech'|'frost'|'power'|'evasion';
export interface Rank {
  Cost:number;Cool:number;Area?:number;Rng?:number;Dur?:number;HeroDur?:number;Cast?:number;
  DataA?:number;DataB?:number;DataC?:number;DataD?:number;DataE?:number;DataF?:number;
}
export interface Skill {
  code:string;name:string;kind:Kind;color:number;description:string;passive:boolean;
  levels:number;reqLevel:number;levelSkip:number;ranks:readonly Rank[];grants?:readonly string[];
}
export const palette:Record<Id,number>={
  Hpal:0xffbe4d,Obla:0x5bffc8,Oshd:0x43ebaf,Otch:0xff983e,Emoo:0xaf9cff,Harf:0xffce77,
  Nbst:0xffb948,Udre:0xd462ff,Ulic:0x67ddff,Ucrl:0x53f7c0,Nplh:0xff6129,N00W:0x65f8c6,
  Npbm:0xffb733,Nklj:0xb369ff,Hamg:0x64caff,H002:0xffbc4e,O00B:0x84d676,Hblm:0xff533a,
  Hvwd:0xc582ff,Ewar:0x54ffb5,Edem:0x95ff45,H000:0xff769a,H007:0x75ff75,Hjai:0x41ecff,
  H009:0xcf8cff,Hmkg:0x87c9ff,H008:0xff9472
};

// Bind rawcodes, not translated names or HUD positions. The same English
// label may denote different base abilities (Death Coil, Rain of Fire).
type Binding=readonly [kind:Kind,description:string,color?:number];
const rules=new Map<string,Binding>(),passives=new Set<string>();
function bind(codes:string,kind:Kind,description:string,color?:number){
  for(const code of codes.split(' ')){
    if(rules.has(code))throw new Error('Duplicate skill '+code);
    rules.set(code,color===undefined?[kind,description]:[kind,description,color]);
  }
}
function passive(codes:string,kind:Kind,description:string){
  bind(codes,kind,description);
  for(const code of codes.split(' '))passives.add(code);
}

bind('A00M','heal','Hồi máu cho bản thân và lan sang các đồng minh bị thương.',0x58ff92);
bind('A00H','quake','Gầm lên làm giảm sát thương và giáp của địch xung quanh.',0xb477ff);
bind('A00A AEfk A00U A00E','volley','Phóng loạt đạn trúng các kẻ địch trong tầm.');
bind('A010','frenzy','Xóa hồi chiêu, tăng sát thương và tốc độ đánh.');
bind('AOwk','frenzy','Ẩn mình và tăng tốc chạy đến khi tấn công. Đòn đánh mở đầu gây thêm sát thương.');
bind('AOww','spin','Xoáy kiếm liên tục quanh bản thân.',0x84efff);
bind('A01U','summon','Đặt bẫy nổ khi địch đến gần.',0xff8737);
bind('A01X','summon','Đặt bẫy laser bắn mục tiêu ở gần.',0xe06cff);
bind('A03F A023','stun','Biến mục tiêu thành cừu, tạm thời vô hiệu hóa đòn đánh.',0xe0a2ff);
bind('AOsh AUcs A00G','wave','Phóng sóng xuyên qua kẻ địch trên một đường thẳng.');
bind('AUim','wave','Dựng gai dọc đường thẳng, gây sát thương và choáng.');
bind('AOws AOw2','quake','Giậm đất, gây sát thương và choáng quanh bản thân.');
bind('AHtc','quake','Gây sát thương và làm chậm quân địch xung quanh.');
bind('A03Q A012','frenzy','Tăng sức tấn công và giáp trong thời gian ngắn.');
bind('AOcl A02B','chain','Sét nảy giữa các mục tiêu lân cận.',0x77ceff);
bind('ANfl A02H','volley','Phóng nhiều tia sét cùng lúc.',0x7de4ff);
bind('A01S','heal','Hồi máu cho bản thân và đồng minh ở gần. Kẻ địch trong vùng chịu sát thương bằng 10% lượng hồi.',0xffdc69);
bind('A01M ANmo AEsf A00Q A03O','storm','Gây sát thương nhiều đợt trong vùng quanh người thi triển.');
bind('A02U A006','storm','Bào mòn máu kẻ địch trong vùng theo thời gian.');
bind('A02J','shield','Bất tử tạm thời.',0xffdf71);
bind('Arsp A03P A013','storm','Gây nhiều đợt sát thương trong vùng mục tiêu.');
bind('A01P AUin','blast','Gây nổ, choáng và triệu hồi quỷ lửa.',0xff722e);
bind('A01R A003 A00I A00V AHtb','stun','Gây sát thương và choáng một mục tiêu.');
bind('A00X','storm','Gọi mưa quỷ lửa gây sát thương và choáng trong vùng.',0xff6824);
bind('A00S A02G A022','storm','Liên tục gọi các vụ nổ gây sát thương và choáng.');
bind('AUfn','nova','Nổ băng, làm chậm và gây sát thương quanh mục tiêu.',0x87eaff);
bind('A04C','wave','Thổi luồng băng làm chậm và gây sát thương.',0xa3f7ff);
bind('ANfa','bolt','Bắn mũi tên băng làm chậm mục tiêu.');
bind('AUfu A02Y','shield','Tăng giáp và làm chậm kẻ tấn công.');
bind('AUls A03G','storm','Đàn sinh vật tấn công quanh người thi triển và hút máu.');
bind('ANrf AHbz','storm','Gọi mưa sát thương từng đợt tại vị trí mục tiêu.');
bind('ANdo','bolt','Gây sát thương và cấm mục tiêu dùng phép.',0xff4523);
bind('AEsh','bolt','Phi dao độc gây sát thương tức thì, làm chậm và gây sát thương theo thời gian.',0x79ff51);
bind('A007','bolt','Gây sát thương theo thời gian, cấm dùng phép và giảm sát thương đòn đánh của mục tiêu.',0xbd87ff);
bind('A019 A00K A03T','bolt','Gây sát thương tập trung lên một mục tiêu.');
bind('Acdh','nova','Làm chậm và giảm độ chính xác của quân địch trong vùng.');
bind('ANbf ANcf','wave','Thổi lửa xuyên qua các mục tiêu.',0xff7626);
bind('AOeq','storm','Gây chấn động và làm chậm địch trong vùng.');
bind('A03L','frenzy','Biến hình thành Warlock Archimonde, đánh xa và tăng tốc.');
bind('AEme','frenzy','Hóa quỷ, đánh xa, tăng máu và tốc độ di chuyển.');
bind('AHav','frenzy','Tăng giáp, máu và sát thương. Miễn nhiễm phép khi biến hình.');
bind('A02M','frenzy','Hóa gấu, tăng giáp và hồi máu. Dùng lần nữa để trở lại hình dạng ban đầu.');
bind('A02W','frenzy','Biến thành sói trong 45 giây.',0xff924f);
bind('A02T A02S','storm','Dội nhiều đợt đạn nổ vào vùng mục tiêu.',0xff963b);
bind('AEer','stun','Trói chân và gây sát thương theo thời gian.',0x68fc74);
bind('A026','heal','Hồi máu dần trong 8 giây.',0x64ff8d);
bind('A02N','shield','Tăng sát thương, giáp và hồi máu.');
bind('AHfa A01J A03B','bolt','Bắn một phát cường hóa, tiêu hao mana.',0xff8c34);
bind('A038 A03A','bolt','Bắn tia laser gây thêm sát thương, tiêu hao mana.',0xff3655);
bind('A015 A036 A03C','blast','Đạn nổ gây sát thương lan quanh mục tiêu.');
bind('ANsi','nova','Ngăn quân địch trong vùng dùng phép trong thời gian ngắn.');
bind('AEim','spin','Bật hoặc tắt vòng lửa quanh người, tiêu hao mana mỗi giây.',0x9cff27);
bind('A017','spin','Bật hoặc tắt vòng sét quanh người, tiêu hao mana mỗi giây.',0x68cdff);
bind('AHdr A03H','drain','Hút máu và hồi mana khi mục tiêu vẫn ở trong tầm.');
bind('A04R','wave','Gọi liên tiếp nhiều đợt sóng nguyên tố.');
bind('A03K','shield','Tăng tốc độ đánh, tốc độ chạy và tránh sát thương.');
bind('A01F','summon','Ba chiến binh nguyên tố có Critical Strike và Cleaving Attack chiến đấu trong 45 giây.',0xf09952);
bind('AOmi','summon','Tạo bản sao chiến đấu cùng bạn.',0x7495ff);
bind('ANsg','summon','Gọi gấu chiến đấu. Từ bậc 3, gấu tự dùng Blink để áp sát địch.');
bind('ACs8','summon','Gọi linh thú có Feedback từ bậc 2 và tự dùng Mana Burn từ bậc 3.');
bind('AUcb','summon','Gọi bọ chiến đấu. Từ bậc 2, bọ có Burrow. Bậc 4 tự dùng Unstable Concoction, hy sinh để gây sát thương vùng.');
bind('A04Y','summon','Gọi cú tự dùng Inner Fire, Abolish Magic và Faerie Fire khi có mục tiêu phù hợp.');
bind('AHpx','summon','Gọi phượng hoàng tự dùng Phoenix Fire thiêu đốt địch ở gần.');
bind('AEsv','summon','Gọi đồng minh tự dùng Spirit of Vengeance để triệu hồi tối đa 6 linh hồn từ xác địch.');
bind('ANto','summon','Gọi lốc xoáy làm chậm, gây sát thương vùng và tự dùng Tornado Spin.');
for(const code of 'A00Y Arsw ANwm ACs7 ANsw A035 A00J AHwe A00T A01B'.split(' ')){
  bind(code,'summon',code==='A00T'?'Tạo bản sao chiến đấu cùng bạn.':'Triệu hồi đồng minh chiến đấu trong thời gian giới hạn.');
}
passive('AHad A008 A01H A03D AUts A04W A02C','armor','Tăng phòng thủ hoặc giảm sát thương nhận vào.');
passive('AOcr A000','power','Đòn đánh có cơ hội gây sát thương chí mạng.');
passive('A045 A004 AEar A029','power','Tăng sát thương đòn đánh.');
passive('A00F','power','Phá mana của mục tiêu có năng lượng và gây thêm sát thương.');
passive('A01I AEev A028','evasion','Tăng khả năng né đòn.');
passive('A00W A055','power','Đòn đánh có cơ hội gây sát thương lan.');
passive('AOae','haste','Tăng tốc độ chạy và tốc độ đánh.');
passive('A011 AHbh','power','Đòn đánh có cơ hội làm choáng và gây thêm sát thương.');
passive('AEah','armor','Phản sát thương cận chiến.');
passive('A034 AUau A03Y','heal','Hồi máu theo thời gian.');
passive('A020 ANic','power','Đòn đánh gây thêm sát thương theo thời gian.');
passive('ANca','slash','Đòn cận chiến lan sang các mục tiêu lân cận.');
passive('A04G A03J A03I','spin','Tự động gây sát thương lên kẻ địch ở gần.');
passive('ANdb Acdb','evasion','Có cơ hội né đòn và đánh chí mạng.');
passive('A00P','weakness','Giảm giáp kẻ địch ở gần.');
passive('A00N','power','Tăng sức mạnh, nhanh nhẹn và trí tuệ.');
passive('AUav A005','leech','Hút máu khi đánh thường.');
passive('A02K A027','armor','Kháng sát thương phép.');
passive('A02A','volley','Tự động bắn nhiều mũi tên vào kẻ địch ở gần.');
passive('A02O','frost','Làm chậm tốc độ di chuyển và tấn công của kẻ địch ở gần.');
passive('A00B','power','Tăng sát thương đòn đánh bằng sét.');
passive('A039','power','Nâng cấp Rocket Launcher, Plasma Rifle và Laser.');

function build(id:Id,code:keyof typeof spells,ultimate=false):Skill{
  const entry=spells[code],binding=rules.get(code);
  if(!binding)throw new Error('Unmapped ability '+code);
  const [kind,description,color]=binding;
  const ranks=entry.ranks.map(raw=>({Cost:0,Cool:0,...raw}));
  const extra=ultimate?catalog[id].level20.filter(k=>k!==code).map(k=>spells[k].name):[];
  return {code,kind,name:entry.name,color:color??palette[id],passive:passives.has(code),
    ...(extra.length?{grants:extra}:{}),
    description:description+(extra.length?' Cấp 20 còn có '+extra.join(', ')+'.':''),
    reqLevel:ultimate?20:entry.reqLevel,levelSkip:entry.levelSkip,levels:ranks.length,ranks};
}
function byId<T>(fn:(id:Id)=>T){
  return Object.fromEntries(roster.map(id=>[id,fn(id)])) as Record<Id,T>;
}
export const properNames=byId(id=>catalog[id].proper);
export const names=byId(id=>catalog[id].name==='Archmage'?'Archmage · '+properNames[id]:catalog[id].name);
export const abilities=byId(id=>{
  const row=catalog[id];
  // A03Q is the castable command. Reincarnation is granted separately.
  const ultimate=id==='Otch'?'A03Q':row.level20[0];
  return [...row.slots.map(code=>build(id,code)),build(id,ultimate,true)];
});
export const spellbook=byId(id=>abilities[id].map(skill=>skill.code));
export const upgradedRifle=[...upgrades.map(code=>build('H008',code)),abilities.H008[5]!];
export function helper(code:string,rank:number):Rank|undefined{
  const ids:Readonly<Record<string,Readonly<Record<number,keyof typeof spells>>>>=helpers;
  const id=ids[code]?.[rank];
  return id?{Cost:0,Cool:0,...spells[id].ranks[0]}:undefined;
}
