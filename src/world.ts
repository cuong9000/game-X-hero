import data from './world-data.json';
import {source} from './campaign-source.js';
import {unitsPerMetre} from './range.js';

export const project=([x,y]:readonly number[])=>({x:(x!-source.castle[0])/unitsPerMetre,z:5+(source.castle[1]-y!)/unitsPerMetre});
export function center(rect:number[]){
  return project([(rect[0]!+rect[2]!)/2,(rect[1]!+rect[3]!)/2]);
}
export const distance=(a:{x:number,z:number},b:{x:number,z:number})=>Math.hypot(a.x-b.x,a.z-b.z);
const {points,regions}=data;
export const roads=source.centers.map(raw=>{
  const spawn=project(raw);
  const nearest=(rows:number[][])=>rows.map(project).sort((a,b)=>distance(spawn,a)-distance(spawn,b));
  return {spawn,base:nearest(points.unpl)[0]!,towers:nearest(points.uzg1).slice(0,3)};
});
export const castle=project(points.hcas[0]!);
export const boss=project(points.Nmag[0]!);
export const ice=points.ndt2.map(project);
export const waves=source.entrances.map(project);
export const rune=center(regions.Rune);
export const survival=[regions.Survival1Come1,regions.Survival1Come2].map(center);
export const gates=[regions.Teleport1,regions.Teleport2].map(center);
export const arenas=[regions.SpecialArena,regions.SpecialArena,regions.SpecialArena,regions.SpecialArena,
  regions.Special04,regions.Special05,regions.Special06,regions.Special07,regions.SpecialArena].map(center);
export const bounds={left:-110,right:110,top:-202,bottom:110};
export const bossEdge=project([0,regions.Boss1[1]!]).z;
export function mapBounds(side:number|undefined){
  if(!side)return bounds;
  const c=arenas[side]!;
  return {left:c.x-13,right:c.x+13,top:c.z-13,bottom:c.z+13};
}
