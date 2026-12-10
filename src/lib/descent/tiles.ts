/** Small priority queue shared by visible requests and look-ahead; responses remain cached across reverse scroll. */
export class TileQueue {
  private cache=new Map<string,ArrayBuffer>();
  private pending=new Map<string,{priority:number;resolve:(b:ArrayBuffer)=>void;reject:(e:unknown)=>void;promise:Promise<ArrayBuffer>}>();
  private active=new Set<string>();
  private stopped=false;
  constructor(private limit=4){}
  request(url:string,priority=0):Promise<ArrayBuffer>{
    const cached=this.cache.get(url);if(cached)return Promise.resolve(cached.slice(0));
    const old=this.pending.get(url);if(old){old.priority=Math.min(priority,old.priority);return old.promise.then(b=>b.slice(0));}
    let resolve!:(b:ArrayBuffer)=>void,reject!:(e:unknown)=>void;
    const promise=new Promise<ArrayBuffer>((a,b)=>{resolve=a;reject=b;});
    this.pending.set(url,{priority,resolve,reject,promise});this.pump();return promise.then(b=>b.slice(0));
  }
  private pump(){
    if(this.stopped)return;
    while(this.active.size<this.limit){
      const next=[...this.pending.entries()].filter(([u])=>!this.active.has(u)).sort((a,b)=>a[1].priority-b[1].priority)[0];if(!next)return;
      const [url,job]=next;this.active.add(url);
      fetch(url).then(r=>{if(!r.ok)throw Error(`${r.status}: ${url}`);return r.arrayBuffer();}).then(b=>{this.cache.set(url,b);job.resolve(b);},job.reject).finally(()=>{this.active.delete(url);this.pending.delete(url);this.pump();});
    }
  }
  stop(){this.stopped=true;for(const [url,job] of this.pending)if(!this.active.has(url)){job.reject(new Error('Map removed'));this.pending.delete(url);}}
}
