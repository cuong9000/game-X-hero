// Snapshot channels follow the campaign's countdown convention.
export function sequence(t){
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  const moving=t>.65&&t<2.45;
  const yaw=Math.PI+.27+Math.PI*ease((t-.74)/1.13)+2.04*ease((t-2.03)/.71);
  const windup=t<3.36?ease((t-2.88)/.38)*(1-ease((t-3.26)/.1)):0;
  const attack=ease((t-3.26)/.1)*Math.max(0,1-(Math.max(t,3.36)-3.36)/.4);
  const cast=ease((t-4.42)/.26)*(1-ease((t-4.68)/.66));
  const hurt=ease((t-5.76)/.08)*(1-ease((t-5.84)/.35));
  return {x:0,z:0,hp:1,yaw,moving,attack,windup,cast,hurt};
}
