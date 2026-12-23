// X Hero Siege 3.33. See artifacts/source03 and tests/gear.mjs for source checks.
// Sellitems: HumanUnitFunc.txt:96, NeutralUnitFunc.txt:30,58. Makeitems is a separate list.
export const castle = ['I004','I006','asbl','I001','clfm','spsh','modt','wild','oli2','ofir','odef'];
export const goblin = ['pghe','pgma','I002','ankh','tkno','tpow','I00C','stwp','whwd','pams','pnvu'];

export interface ItemDefinition {
  label: string;
  name: string;
  ability: string;
  gold: number;
  lumber: number | null;
  uses: number | null;
  cool: number | null;
  stock: [max:number, regen:number|null, start:number|null];
  mode: 'wear'|'use'|'pickup'|'death';
  description: string;
}

// ItemData.slk omits lumbercost on all of these rows. Missing values stay null.
// Cool1 belongs to the actual ability (e.g. AIhw), not the cooldownID (Ahwd).
function item(label:string,name:string,ability:string,gold:number,uses:number|null,cool:number|null,
              stock:ItemDefinition['stock'],mode:ItemDefinition['mode'],description:string):ItemDefinition {
  return {label,name,ability,gold,lumber:null,uses,cool,stock,mode,description};
}

// The descriptions report individual source values. Native stacking, attack procs and
// buff resolution are not derived here. No price for a drop grants a shop listing.
export const items:Readonly<Record<string,ItemDefinition>> = {
  I004:item('Vuốt chiến','Claws of Attack','AItx,AIsx,AIa3,A03M',75000,null,null,[1,10,60],'wear',
    '+550 sát thương, +25% tốc độ đánh, +75 nhanh nhẹn và +20 tốc độ di chuyển.'),
  I006:item('Hộ uyển','Bracer of Protection','AIlz,AId5,AIs3,Arll',75000,null,null,[1,10,60],'wear',
    '+12.500 máu, +100 giáp, +75 sức mạnh và +20 hồi máu.'),
  asbl:item('Đao sát thủ',"Assassin's Blade'",'AItf',75000,null,null,[1,10,60],'wear',
    '+1.250 sát thương đòn đánh.'),
  I001:item('Trượng trục xuất','Scepter of Mastery','ACbn,AId5',50000,null,30,[1,10,60],'use',
    '+100 giáp. Trục xuất làm mục tiêu không thể đánh và giảm 50% tốc độ di chuyển trong 15 giây. Tốn 50 mana, tầm 800.'),
  clfm:item('Áo choàng lửa','Cloak of Flames','AIcf',5000,null,null,[1,10,60],'wear',
    'Gây 300 sát thương mỗi giây lên địch mặt đất trong bán kính 160.'),
  spsh:item('Bùa né tránh','Talisman of Evasion','ANss,AIev',20000,null,40,[1,10,60],'wear',
    'Né 15% đòn đánh. Chặn một phép bất lợi mỗi 40 giây.'),
  modt:item('Mặt nạ tử thần','Mask of Death','AIva',15000,null,null,[1,10,60],'wear',
    'Hồi máu bằng 50% sát thương đòn đánh gây ra.'),
  wild:item('Bùa hoang dã','Amulet of the Wild','AIuw',5000,3,20,[1,120,60],'use',
    'Triệu hồi Furbolg (nfra) trong 180 giây. Tự dùng Blink và War Stomp.'),
  oli2:item('Ngọc sét','Orb of Lightning','AIll',5000,null,null,[1,10,60],'wear',
    '+100 sát thương. Xác suất kích hoạt Thanh tẩy 35%. Thời gian làm chậm chờ xác minh.'),
  ofir:item('Ngọc lửa','Orb of Fire','AIfb',5000,null,null,[1,10,60],'wear',
    '+100 sát thương. Đòn đánh lan trong bán kính 140.'),
  odef:item('Ngọc bóng tối','Orb of Darkness','AIdf',5000,null,null,[1,10,60],'wear',
    '+100 sát thương. Đòn kết liễu gọi một tay sai bóng tối (n00K) trong 80 giây.'),

  pghe:item('Bình máu lớn','Potion of Greater Healing','AIh2',200,15,null,[3,10,null],'use',
    'Hồi 3.000 máu cho tướng.'),
  pgma:item('Bình mana lớn','Potion of Greater Mana','AIm2',200,15,null,[3,10,null],'use',
    'Hồi 3.000 mana cho tướng.'),
  I002:item('Hồi phục toàn phần','Full Restoration','AIra',20000,3,10,[1,3,null],'use',
    'Hồi đầy máu và mana cho người dùng theo lệnh của bản đồ. AIra ghi 99.999 máu và mana trong bán kính 600.'),
  ankh:item('Bùa hồi sinh','Ankh of Reincarnation','AIrc',5000,3,null,[1,10,null],'death',
    'Hồi sinh ngay tại chỗ với đầy máu. Mỗi lần hồi sinh tự động tiêu hao một lượt.'),
  tkno:item('Sách quyền năng','Tome of Power','AIlm',25000,1,null,[1,120,10],'pickup',
    'Tăng một cấp tướng.'),
  tpow:item('Tri thức +10','Tome of Knowledge +10','AIxm,AIsp',5000,1,null,[1,null,null],'pickup',
    '+10 sức mạnh, nhanh nhẹn và trí tuệ. Lệnh DualHeroStats cộng riêng cho tướng dự bị.'),
  I00C:item('Tri thức +100','Tome of Knowledge +100','A03N,AIsp',50000,1,null,[1,null,null],'pickup',
    '+100 sức mạnh, nhanh nhẹn và trí tuệ. Lệnh DualHeroStats cộng riêng cho tướng dự bị.'),
  stwp:item('Cuộn về thành','Scroll of Town Portal','AItp',200,15,null,[1,10,null],'use',
    'Đưa tướng và quân gần đó về tòa thị chính đồng minh. Niệm 5 giây, bán kính 1.100.'),
  whwd:item('Cọc hồi máu','Healing Wards','AIhw',15000,3,null,[1,120,60],'use',
    'Đặt cọc hồi máu (ohwd) trong 30 giây. Tầm đặt 500, bán kính hào quang 500.'),
  pams:item('Thuốc kháng phép','Anti-magic Potion','AIxs',10000,3,30,[1,120,60],'use',
    'Miễn nhiễm phép trong 15 giây.'),
  pnvu:item('Thuốc bất tử','Potion of Invulnerability','AIvu',20000,3,45,[1,120,60],'use',
    'Miễn sát thương trong 15 giây.'),

  // JASS 579–691, 3778, 7367, 10293 and the scripted speed rune.
  I000:item('Nhẫn tối thượng','Ring of Superiority','AIae,AIcd,AIad,AIau',100000,null,null,[1,120,null],'wear',
    'Bốn hào quang Bền bỉ, Chỉ huy, Hộ vệ và Tà khí, bán kính 900.'),
  I003:item('Kiếm lôi đình','Lightning Sword','Alit,SCva,AItn,AIs2',100000,null,null,[1,180,null],'wear',
    'Đòn đánh sét, hút 50% máu và +10.000 sát thương. Tốc độ đánh tối đa chờ xác minh.'),
  I008:item('Khiên bất diệt','Shield of Invincibility','A014,AIl1,ACrn',100000,null,null,[1,120,null],'wear',
    '+50.000 máu. Giáp và phản sát thương chờ đối chiếu A014 giữa SLK và W3A. Hồi sinh chờ xác minh.'),
  I009:item('Chìa khóa tam nguyệt','Key of Three Moons','AIx5',100000,null,null,[1,120,null],'wear',
    '+2.500 sức mạnh, nhanh nhẹn và trí tuệ. Hiệu lực khi tháo chờ xác minh.'),
  nspi:item('Dây chuyền kháng phép','Necklace of Spell Immunity','AImx',50000,null,null,[1,120,null],'wear',
    'Miễn nhiễm phép. Tương tác với từng kỹ năng chờ xác minh.'),
  I00A:item('Ấn hộ giáp','Rune of Armor','AIda',200,1,null,[1,90,null],'pickup',
    '+100 giáp trong 45 giây, bán kính 99.999.'),
  rspd:item('Ấn tốc hành','Rune of Speed','APsa',200,1,60,[1,90,null],'pickup',
    'Tăng tốc độ di chuyển trong 60 giây, bán kính 99.999.'),
  flag:item('Cờ nhân loại','Human Flag','AIfm',20000,null,null,[1,120,null],'wear',
    'Rơi tại vị trí thành tử linh khi Magnataurus xuất hiện.')
};

export interface GearItem {
  readonly code:string;
  charges:number|null;
  cooldown:number|null;
}
export type GearChange = (action:'buy'|'pick'|'drop'|'use',code:string)=>void;
export type OnlineActions={name:string,host:boolean,scoreboard:{name:string,color:string,me:boolean,kills:number|null}[],allies?:{x:number,z:number,color:string}[],onGear?:()=>void,act:(key:string,value?:unknown)=>boolean};
export interface GearHost {
  online?:OnlineActions;
  gear:Gear;
  itemEffect(code:string):boolean;
  notice(message:string):void;
  gearChanged?:GearChange;
}

function create(code:string):GearItem {
  return {code,charges:items[code]!.uses,cooldown:null};
}

// The campaign owns a single six-slot transfer. Changing hero retains the original
// item instances, including partially used charges and running timers (JASS 3361–3382).
export class Gear {
  gold!:number;   // Campaign sets balances from the selected event / difficulty.
  lumber!:number;
  readonly slots:(GearItem|null)[] = [create('stwp'),create('ankh'),create('pghe'),null,null,null];
  readonly loot:GearItem[]=[];

  tick(dt:number){
    if(!Number.isFinite(dt)||dt<=0)return;
    // Discard only the floating point residue at the end of the cooldown.
    for(const group of [this.slots,this.loot]){
      for(const obj of group)if(obj?.cooldown) obj.cooldown=obj.cooldown<=dt+1e-9?0:obj.cooldown-dt;
    }
  }
  has(code:string){return this.slots.some(obj=>obj?.code===code);}

  dropLoot(code:string):boolean{
    if(!Object.hasOwn(items,code))return false;
    this.loot.push(create(code));
    return true;
  }
  add(code:string):boolean{
    if(!Object.hasOwn(items,code))return false;
    // Pickups need a campaign event. Keep them on the ground until explicitly claimed.
    if(items[code]!.mode==='pickup')return this.dropLoot(code);
    const empty=this.slots.indexOf(null);
    if(empty<0)return false;
    this.slots[empty]=create(code);
    return true;
  }
  drop(slot:number):boolean{
    const obj=this.slots[slot];
    if(!obj)return false;
    this.slots[slot]=null;
    this.loot.push(obj);
    return true;
  }
  pick(index:number,effect:GearHost['itemEffect']):boolean{
    const obj=this.loot[index];
    if(!obj)return false;
    if(items[obj.code]!.mode==='pickup'){
      if(!effect(obj.code))return false;
    }else{
      const empty=this.slots.indexOf(null);
      if(empty<0)return false;
      this.slots[empty]=obj;
    }
    this.loot.splice(index,1);
    return true;
  }
  buyProblem(code:string):string|undefined{
    if(!castle.includes(code)&&!goblin.includes(code))return 'Cửa hàng không bán món này.';
    const def=items[code]!;
    if(!Number.isFinite(this.gold))return 'Chờ số dư vàng.';
    if(this.gold<def.gold)return 'Chưa đủ vàng.';
    if(def.mode!=='pickup'&&!this.slots.includes(null))return 'Túi đã đầy.';
  }
  buy(code:string,effect:GearHost['itemEffect']):boolean{
    if(this.buyProblem(code))return false;
    const def=items[code]!;
    // Trig_Tomes removes the book on pickup (12433–12458). Apply its event once.
    if(!(def.mode==='pickup'?effect(code):this.add(code)))return false;
    // SHOP-001/002: this survey records buyGold only. No native stock, lumber or resale formula.
    this.gold-=def.gold;
    return true;
  }
  private spend(slot:number,obj:GearItem){
    obj.cooldown=items[obj.code]!.cool;
    if(obj.charges!==null&&--obj.charges===0)this.slots[slot]=null;
  }
  consumeAnkh():boolean{
    const slot=this.slots.findIndex(obj=>obj?.code==='ankh');
    const obj=this.slots[slot];
    if(!obj)return false;
    this.spend(slot,obj);
    return true;
  }
  use(slot:number,effect:GearHost['itemEffect']):boolean{
    const obj=this.slots[slot];
    if(!obj||obj.cooldown||items[obj.code]!.mode!=='use'||!effect(obj.code))return false;
    this.spend(slot,obj);
    return true;
  }
}
