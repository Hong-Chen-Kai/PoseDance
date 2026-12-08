import{createFilterBank}from'./filter-bank.js';
const confidence=(p,threshold=.5)=>p&&[p.x,p.y,p.z].every(Number.isFinite)&&(p.visibility??1)>=threshold&&(p.presence??1)>=threshold;
function center(l){for(const ids of[[11,12],[23,24],[11,12,23,24]]){const a=ids.map(i=>l?.[i]).filter(p=>confidence(p));if(a.length>=2)return{x:a.reduce((n,p)=>n+p.x,0)/a.length,y:a.reduce((n,p)=>n+p.y,0)/a.length}}return null}
export class PersonTracker{
 constructor({maxPeople=1}={}){this.session=globalThis.crypto.randomUUID();this.epoch=0;this.seq=0;this.maxPeople=maxPeople;this.tracks=new Map;this.stats={created:0,resets:0,reacquired:0,frames:0,peakSlots:0,rejectedNonmonotonic:0}}
 reset(maxPeople=this.maxPeople){if(![1,2].includes(maxPeople))throw Error('Tracking supports one or two slots');this.maxPeople=maxPeople;this.epoch++;this.tracks.clear();this.stats.resets++}
 update(images,worlds,t){if(!Number.isFinite(t))return[];this.stats.frames++;const found=images.map((l,i)=>({l,w:worlds?.[i]??[],center:center(l)})).filter(x=>x.center).slice(0,this.maxPeople),tracks=[...this.tracks.values()],assigned=new Map,used=new Set;
 // Capacity is a session slot, not a claimed permanent biometric identity. Reacquisition reuses a slot.
 if(this.maxPeople===1&&found.length&&tracks.length){assigned.set(0,tracks[0]);used.add(tracks[0].id)}
 else{const pairs=[];for(const tr of tracks)for(let i=0;i<found.length;i++){const dt=Math.min(.15,Math.max(0,(t-tr.t)/1000)),c=found[i].center,d=Math.hypot(c.x-tr.c.x-tr.v.x*dt,c.y-tr.c.y-tr.v.y*dt);pairs.push({tr,i,d})}pairs.sort((a,b)=>a.d-b.d);for(const p of pairs)if(!used.has(p.tr.id)&&!assigned.has(p.i)){assigned.set(p.i,p.tr);used.add(p.tr.id)}}
 const out=[];for(let i=0;i<found.length;i++){const d=found[i];let tr=assigned.get(i);if(!tr){if(this.tracks.size>=this.maxPeople)continue;const id='participant-'+this.session+'-'+this.epoch+'-'+(++this.seq);tr={id,slot:this.tracks.size,c:{...d.center},v:{x:0,y:0},t:null,centerTime:null,stageCenter:{...d.center},activity:createFilterBank(),visual:createFilterBank({minCutoff:6,beta:.4,minConfidence:.35}),world:createFilterBank({minCutoff:6,beta:.4,minConfidence:.35})};this.tracks.set(id,tr);this.stats.created++;this.stats.peakSlots=Math.max(this.stats.peakSlots,this.tracks.size)}
 if(tr.t!==null&&t<=tr.t){this.stats.rejectedNonmonotonic++;continue}const dt=tr.t===null?0:(t-tr.t)/1000,gap=dt>1;if(gap){tr.activity.reset();tr.visual.reset();tr.world.reset();tr.v={x:0,y:0};this.stats.reacquired++}if(dt>0&&!gap){const vx=Math.max(-1.5,Math.min(1.5,(d.center.x-tr.c.x)/dt)),vy=Math.max(-1.5,Math.min(1.5,(d.center.y-tr.c.y)/dt));tr.v.x=.6*tr.v.x+.4*vx;tr.v.y=.6*tr.v.y+.4*vy}
 const alpha=dt>0?1-Math.exp(-Math.min(dt,.15)/.12):1;for(const k of['x','y'])if(Math.abs(d.center[k]-tr.stageCenter[k])>.005)tr.stageCenter[k]+=alpha*(d.center[k]-tr.stageCenter[k]);tr.c={...d.center};tr.t=t;
 out.push({id:tr.id,slot:tr.slot,imageLandmarks:tr.activity.filter(d.l,t),visualLandmarks:tr.visual.filter(d.l,t),worldLandmarks:d.w.length===33?tr.world.filter(d.w,t):[],center:{...tr.stageCenter},timestampMs:t,reacquired:gap})}
 return out}
 inspect(){return{capacity:this.maxPeople,residentSlots:this.tracks.size,epoch:this.epoch,...this.stats,ids:[...this.tracks.keys()]}}
}
export{confidence};