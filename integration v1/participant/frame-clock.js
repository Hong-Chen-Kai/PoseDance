// rVFC DOMHighResTimeStamp is main-performance time; mediaTime is a different seconds timeline.
export function frameClock(meta,callbackNow){
 if(!Number.isFinite(callbackNow))throw new TypeError('Invalid callback clock');
 const sane=t=>Number.isFinite(t)&&t>=0&&t<=callbackNow&&callbackNow-t<60000;
 const kind=sane(meta?.captureTime)?'captureTime':sane(meta?.presentationTime)?'presentationTime':'callback-only';
 const t=kind==='callback-only'?callbackNow:meta[kind];
 return Object.freeze({sourceFrameAtMs:t,sourceTimestampKind:kind,callbackAtMs:callbackNow,sourceAgeAtCallbackMs:callbackNow-t,expectedDisplayTimeMs:sane(meta?.expectedDisplayTime)?meta.expectedDisplayTime:null,mediaTimeSeconds:Number.isFinite(meta?.mediaTime)?meta.mediaTime:null,presentedFrames:Number.isFinite(meta?.presentedFrames)?meta.presentedFrames:null});
}
