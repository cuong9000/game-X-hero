/** Hjai data and source links are preserved in artifacts/jaina-source.json.
 * Stats per level use the map table. XP, health, mana growth, attack and the
 * unresolved levelSkip defaults below are explicitly demo adaptations.
 */
export const maxLevel=30;
export interface JainaSkill {
  id:string;
  name:string;
  label:string;
  maxRank:number;
  requiredLevel:number;
  levelSkip:number;
  cost:number[];
  cooldown:number[];
  description:string;
}
export const skills:readonly JainaSkill[]=[
  {id:'A00G',name:'Crushing Wave',label:'Sóng nghiền',maxRank:4,requiredLevel:1,levelSkip:2,
    cost:[110,110,110,110],cooldown:[8,8,8,8],
    description:'Phóng một làn sóng xuyên qua các địch trên đường ngắm.'},
  {id:'A01B',name:'Summon Sea Elemental',label:'Triệu hồi thủy linh',maxRank:4,requiredLevel:1,levelSkip:2,
    cost:[125,150,200,250],cooldown:[20,20,20,20],
    description:'Triệu hồi thủy linh chiến đấu hỗ trợ. Bậc 4 gọi hai thủy linh.'},
  {id:'AHdr',name:'Drain Life & Mana',label:'Hút sinh lực và mana',maxRank:4,requiredLevel:8,levelSkip:2,
    cost:[10,10,10,10],cooldown:[10,10,10,10],
    description:'Hút máu và mana từ quái hoặc truyền cho đồng đội trong tối đa 6 giây.'},
  {id:'A04R',name:'Elemental Wave',label:'Đại hồng thủy',maxRank:2,requiredLevel:10,levelSkip:5,
    cost:[500,500],cooldown:[120,120],
    description:'Gọi các đợt nguyên tố càn qua vùng phía trước.'},
  {id:'A02O',name:'Frost Paralysis',label:'Hào quang băng giá',maxRank:4,requiredLevel:5,levelSkip:2,
    cost:[0,0,0,0],cooldown:[0,0,0,0],
    description:'Nội tại làm chậm tốc độ di chuyển và tấn công của địch gần Jaina.'}
];
/** JASS line 11873 adds this ability automatically at hero level 20.
 * DataA1 references A02D. It is not a literal damage amount.
 */
export const level20Skill={
  id:'A022',name:'Rain of Eis',label:'Mưa băng',requiredLevel:20,
  maxRank:1,cost:500,cooldown:120,areaSource:400,
  intervalSource:.15,countSource:20,helperId:'A02D',
  description:'Gọi nhiều vụ nổ băng trong một vùng. Sát thương và choáng phụ thuộc ability A02D.'
} as const;
const totalRanks=skills.reduce((sum,s)=>sum+s.maxRank,0);
export class Jaina {
  level=1;
  xp=0;
  points=1;
  ranks:number[]=[0,0,0,0,0];
  cooldowns:number[]=[0,0,0,0,0];
  get nextXp(){return this.level>=maxLevel?0:70+(this.level-1)*15;}
  get maxHp(){return 100+18*(this.level-1);}
  get maxMp(){return 285+32*(this.level-1);}
  get attack(){return 47+3*(this.level-1);}
  get str(){return 15+1.8*(this.level-1);}
  get agi(){return 17+(this.level-1);}
  get int(){return 24+3.2*(this.level-1);}
  gain(amount:number):number {
    if(!Number.isFinite(amount)||amount<=0||this.level>=maxLevel)return 0;
    this.xp+=amount;
    let gained=0;
    while(this.level<maxLevel&&this.xp>=this.nextXp){
      this.xp-=this.nextXp;
      this.level++;
      gained++;
      if(this.level<=totalRanks)this.points++;
    }
    if(this.level===maxLevel)this.xp=0;
    return gained;
  }
  requirement(index:number):number {
    const skill=skills[index];
    if(!skill||!Number.isInteger(index))return Infinity;
    const rank=this.ranks[index]??0;
    if(rank>=skill.maxRank)return Infinity;
    return skill.requiredLevel+skill.levelSkip*rank;
  }
  learn(index:number):boolean {
    if(this.points<=0||this.level<this.requirement(index))return false;
    if(!skills[index]||!Number.isInteger(index))return false;
    this.ranks[index]=(this.ranks[index]??0)+1;
    this.points--;
    return true;
  }
  tick(dt:number):void {
    if(!Number.isFinite(dt)||dt<=0)return;
    for(let i=0;i<this.cooldowns.length;i++)
      this.cooldowns[i]=this.cooldowns[i]!<=dt+1e-8?0:this.cooldowns[i]!-dt;
  }
}
