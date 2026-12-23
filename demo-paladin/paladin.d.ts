import type {Group,Object3D} from 'three';
export function paladin(options?:{compact?:boolean}):{
  root:Group;
  muzzle:Object3D;
  pose(t:number,state?:{moving?:boolean;attack?:number;hurt?:number;cast?:number;windup?:number}):void;
  dispose():void;
};
