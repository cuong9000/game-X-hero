import assert from 'node:assert/strict';
import {createServer} from 'vite';

const server=await createServer({
  configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},appType:'custom'
});
try{
  const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
  const {setLanguage,amount}=await load('language');
  const {itemDescription,itemLabel,skillDescription}=await load('descriptions');
  const {gameText}=await load('game-text');
  const {items}=await load('gear');
  const {abilities,upgradedRifle}=await load('hero-skills');
  const {Campaign,challenges,directions}=await load('campaign');
  const {unitName}=await load('battle');
  const skills=[...Object.values(abilities).flat(),...upgradedRifle];
  const match=new Campaign();
  const initial=match.message;
  const english=text=>{
    assert(text?.length);
    assert.doesNotMatch(text,/[À-ÖØ-öø-ỹ]/);
  };
  assert.equal(amount(5000),'5.000');
  setLanguage('en');
  assert.equal(amount(5000),'5,000');
  assert.deepEqual(directions.map(gameText),['West','North','East','South']);
  for(const skill of skills){
    const desc=skillDescription(skill);
    english(desc);
    for(const granted of skill.grants??[])assert(desc.includes(granted));
  }
  for(const [code,item] of Object.entries(items)){
    english(itemLabel(code));
    english(itemDescription(code));
    assert.equal(gameText('Đã mua '+item.label+'.'),'Bought '+itemLabel(code)+'.');
    assert.equal(gameText('Vật phẩm rơi ra · '+item.label),'Item dropped · '+itemLabel(code));
  }
  for(const name of Object.values(unitName))english(gameText(name));
  for(const name of Object.values(challenges)){
    english(gameText(name+' · 02:00'));
    english(gameText('Thử thách · '+name));
    english(gameText('Kết thúc · '+name));
  }
  for(const stage of ['lane','open','survival','wait','final','boss','survival2','lost']){
    match.stage=stage;
    for(const phaseTime of [0,500]){
      match.phaseTime=phaseTime;
      english(gameText(match.goal));
    }
  }
  assert.equal(gameText('Thành đã thất thủ'),'The castle has fallen');
  assert.equal(gameText('Báo động · Đợt 4 từ phía Nam'),'Alert · Wave 4 from the south');
  assert.equal(gameText('100 mạng · +1000 vàng'),'100 kills · +1,000 gold');
  assert.equal(gameText('Đã đủ 10 phòng. Hãy tham gia phòng có sẵn hoặc chờ một phòng đóng.'),
    'All 10 rooms are in use. Join an existing room or wait for one to close.');
  assert.equal(gameText('Cần 30 mana'),'Requires 30 mana');
  assert.equal(gameText('Archmage · Antonidas tiếp quản 6 ô hành trang'),'Archmage · Antonidas takes over all 6 inventory slots');
  assert.equal(gameText(initial),'Hold the weapon button for 2s to auto-attack');
  assert.equal(match.message,initial);
  setLanguage('vi');
  assert.equal(gameText(initial),initial);
  for(const skill of skills)assert.equal(skillDescription(skill),skill.description);
  for(const [code,item] of Object.entries(items)){
    assert.equal(itemDescription(code),item.description);
    assert.equal(itemLabel(code),item.label);
  }
  console.log('PASS EN/VI',Object.keys(abilities).length,'heroes,',new Set(skills.map(s=>s.code)).size,'skills,',Object.keys(items).length,'items and event text');
}finally{await server.close()}
