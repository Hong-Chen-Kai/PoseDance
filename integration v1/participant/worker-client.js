const abortError=()=>new DOMException('Worker session cancelled','AbortError');
export function createWorkerLandmarker({signal,onTrace=()=>{},numPoses=1,delegate='CPU'}={}){
 if(signal?.aborted)return Promise.reject(abortError());
 const worker=new Worker(new URL('./pose-worker.js',import.meta.url));onTrace({name:'worker-created',atMs:performance.now(),clockDomain:'main-performance'});let closed=false,seq=0,bitmapPending=0;const pending=new Map(),stats={workerActive:true,submitted:0,completed:0,bitmapPending:0,workerDetectMs:[],initialization:[],releaseMode:'dedicated-worker-termination; no immediate GC/GPU completion claim'};
 const stop=()=>{if(closed)return;closed=true;signal?.removeEventListener('abort',stop);worker.terminate();stats.workerActive=false;onTrace({name:'worker-terminated',atMs:performance.now(),clockDomain:'main-performance'});for(const p of pending.values())p.reject(abortError());pending.clear();};
 signal?.addEventListener('abort',stop,{once:true});
 const rpc=(type,payload={},transfer=[])=>{if(closed)return Promise.reject(abortError());const id=++seq;return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});try{worker.postMessage({id,type,...payload},transfer);}catch(e){pending.delete(id);reject(e);}});};
 worker.onmessage=({data})=>{const p=pending.get(data.id);if(!p)return;pending.delete(data.id);data.error?p.reject(Object.assign(new Error(data.error.message),{name:data.error.name})):p.resolve(data.result);};
 worker.onerror=e=>{for(const p of pending.values())p.reject(new Error(e.message||'Worker initialization failed'));stop();};
 const start=performance.now();const task=rpc('init',{numPoses,delegate}).then(result=>{
  if(closed)throw abortError();stats.initialization=result.spans;onTrace({name:'worker-initialization-roundtrip',beginMs:start,endMs:performance.now(),clockDomain:'main-performance',workerSpans:result.spans});
  return Object.freeze({
   async detectForVideo(video,timestampMs){
    if(closed)throw abortError();if(bitmapPending||pending.size)throw new Error('Worker already busy; no queue');const snapshotBeginMs=performance.now();bitmapPending++;stats.bitmapPending=bitmapPending;let bitmap;
    try{bitmap=await createImageBitmap(video);if(closed){bitmap.close();throw abortError();}const bitmapReadyMs=performance.now();stats.submitted++;const postedAtMs=performance.now();const result=await rpc('detect',{bitmap,timestampMs},[bitmap]);const receivedAtMs=performance.now();result.transport={snapshotBeginMs,bitmapReadyMs,postedAtMs,receivedAtMs,bitmapMs:bitmapReadyMs-snapshotBeginMs,roundtripMs:receivedAtMs-postedAtMs,workerResidentMs:result.workerResidentMs,transportAndQueueResidualMs:Math.max(0,receivedAtMs-postedAtMs-result.workerResidentMs)};stats.completed++;stats.workerDetectMs.push(result.workerDetectMs);if(stats.workerDetectMs.length>5000)stats.workerDetectMs.shift();return result;}
    finally{bitmap?.close();bitmapPending--;stats.bitmapPending=bitmapPending;}
   },
   close:stop,getDiagnostics:()=>({...stats,workerDetectMs:[...stats.workerDetectMs],pendingMessages:pending.size})
  });
 },e=>{stop();throw e;});task.catch(()=>{});return task;
}
