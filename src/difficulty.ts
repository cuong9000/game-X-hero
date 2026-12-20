// Difficulty audit v1.0. Easy shares the internal value 1 with Normal.
export const difficulties={
  easy:{name:'Easy',color:'#78efbe',level:0},
  normal:{name:'Normal',color:'#ffda89',level:0},
  extreme:{name:'Extreme 1',color:'#ffb46a',level:1},
  crazy:{name:'Crazy 2',color:'#ff906e',level:2},
  frenzy:{name:'Frenzy 3',color:'#ff7e99',level:3},
  impossible:{name:'Impossible 4',color:'#cf9aff',level:4}
} as const;
export type Preset=keyof typeof difficulties;
export type Difficulty=Preset|number;

export function difficultyRules(mode:Difficulty){
  const custom=typeof mode==='number';
  if(custom&&(!Number.isInteger(mode)||mode<5||mode>999))throw new RangeError('Extreme 5–999');
  const level=custom?mode:difficulties[mode].level;
  const easy=mode==='easy',value=level+1;
  // -extreme N changes the value and unit count, keeping Impossible's timers.
  const schedule=Math.min(4,level);
  return {
    name:custom?'Extreme '+level:difficulties[mode].name,
    easy,value,extreme:level>0,units:Math.min(value,12),
    bonus:easy?50:level===0?30:level<=2?20:10,
    gold:easy?100000:5000,randomGold:easy?125000:5000,
    laneSeconds:Math.min(15,16-schedule),heroSeconds:schedule?80-5*schedule:0,
    lightning:schedule,ankhs:easy?1:3,
    // In AttackStart the 20 s preparation is inside the non-Extreme branch.
    preparation:level?0:20,
  };
}
