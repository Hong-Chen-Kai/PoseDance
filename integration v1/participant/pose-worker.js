// Dedicated classic worker, with all runtime locations resolved from this module's URL.
let model=null;const spans=[];
async function span(name,fn){const begin=performance.now(),v=await fn();spans.push({name,durationMs:performance.now()-begin,clockDomain:'worker-performance'});return v}
self.onmessage=async({data})=>{const{id,type}=data;try{if(type==='init'){
 const base=new URL('../runtime/',self.location.href),sdk=await span('JS-module-import',()=>import(new URL('vision_bundle.mjs',base).href));
 const vision=await span('WASM-fileset-resolver',()=>sdk.FilesetResolver.forVisionTasks(base.href.replace(/\/$/,'')));
 const bytes=await span('model-fetch-and-bytes',async()=>{const r=await fetch(new URL('pose_landmarker.task',base),{cache:'force-cache'});if(!r.ok)throw Error('Model HTTP '+r.status);return new Uint8Array(await r.arrayBuffer())});
 model=await span('createFromOptions-'+(data.delegate==='GPU'?'GPU':'CPU'),()=>sdk.PoseLandmarker.createFromOptions(vision,{baseOptions:{modelAssetBuffer:bytes,delegate:data.delegate==='GPU'?'GPU':'CPU'},runningMode:'VIDEO',numPoses:data.numPoses===2?2:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5,outputSegmentationMasks:false}));
 self.postMessage({id,result:{ready:true,spans,runtimeBase:base.href}});return}
 if(type==='detect'){const received=performance.now(),bitmap=data.bitmap;try{const begin=performance.now(),r=model.detectForVideo(bitmap,data.timestampMs);self.postMessage({id,result:{landmarks:r.landmarks,worldLandmarks:r.worldLandmarks,workerDetectMs:performance.now()-begin,workerResidentMs:performance.now()-received,workerQueueWithinTaskMs:begin-received,sdkTimestampMs:data.timestampMs}})}finally{bitmap.close()}return}
 }catch(e){self.postMessage({id,error:{name:e.name,message:String(e.message)}})}};