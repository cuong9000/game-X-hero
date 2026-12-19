type Control='key'|'button';
export const holdToAutoMs=2000;
export const holdToAutoSeconds=holdToAutoMs/1000;

// Measure a continuous press with input timestamps, independently of render FPS.
export class CampaignAttack {
  private readonly starts=new Map<Control,number>();
  private automatic=false;
  get auto(){return this.automatic;}
  get attacking(){return this.automatic||this.starts.size>0;}

  press(control:Control,now:number){
    this.update(now);
    if(this.automatic){
      // Consume the entire cancelling press, even if the player keeps holding it.
      this.automatic=false;
      this.starts.clear();
    }else if(!this.starts.has(control))this.starts.set(control,now);
  }
  release(control:Control,now:number,cancelled=false){
    if(!cancelled)this.update(now);
    this.starts.delete(control);
  }
  clearHolds(){this.starts.clear();}

  update(now:number){
    if(this.automatic)return 1;
    if(!this.starts.size)return 0;
    const start=Math.min(this.starts.get('key')??Infinity,this.starts.get('button')??Infinity);
    const elapsed=Math.max(0,now-start);
    if(elapsed>=holdToAutoMs){
      this.automatic=true;
      this.starts.clear();
      return 1;
    }
    return elapsed/holdToAutoMs;
  }
}
