export const difficulties={
  easy:{name:'Dễ',hp:80,color:'#78efbe'},
  normal:{name:'Thường',hp:100,color:'#ffda89'},
  hard:{name:'Khó',hp:125,color:'#ff9474'}
} as const;
export type Difficulty=keyof typeof difficulties;
