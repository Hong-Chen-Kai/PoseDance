// Small One Euro filter; SDK timestamps are ms, all filter math uses seconds.
const alpha=(dt,cutoff)=>1/(1+1/(2*Math.PI*cutoff*dt));
export function createFilterBank({minCutoff=1.2,beta=.04,minConfidence=.5}={}){
 let lastSeconds=null;const states=new Map();
 return Object.freeze({
  reset(){states.clear();lastSeconds=null;},
  filter(landmarks,timestampMs){
   if(!Number.isFinite(timestampMs))throw new TypeError('Invalid filter time');
   const seconds=timestampMs/1000;if(lastSeconds!==null&&seconds<=lastSeconds)throw new RangeError('Filter time must increase');
   const dt=lastSeconds===null?1/30:seconds-lastSeconds;lastSeconds=seconds;const present=new Set();
   const result=landmarks.map((p,i)=>{
    if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||(p.visibility??1)<minConfidence||(p.presence??1)<minConfidence)return null;
    present.add(i);let q=states.get(i);const raw={x:p.x,y:p.y,z:Number.isFinite(p.z)?p.z:0};if(!q){q={raw:{...raw},smooth:{...raw},derivative:{x:0,y:0,z:0}};states.set(i,q);}
    else for(const k of ['x','y','z']){const dx=(raw[k]-q.raw[k])/dt;q.derivative[k]+=alpha(dt,1)*(dx-q.derivative[k]);q.smooth[k]+=alpha(dt,minCutoff+beta*Math.abs(q.derivative[k]))*(raw[k]-q.smooth[k]);q.raw[k]=raw[k];}
    return Object.freeze({...p,...q.smooth});
   });for(const k of states.keys())if(!present.has(k))states.delete(k);
   return Object.freeze(result);
  },getState:()=>Object.freeze({lastSeconds,joints:states.size})
 });
}
