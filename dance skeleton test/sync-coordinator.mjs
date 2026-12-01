// YouTube is the sole clock; lifecycle tokens fence every asynchronous continuation.
export const MAX_VIDEO_SECONDS=1800;
export function createYouTubeSyncCoordinator({music,dancer,catalog,now=()=>performance.now()}={}){
 let generation=0,controller=null,tail=Promise.resolve(),phase='idle',want=false,error=null,config=null,end=0,disposed=false,busy=false,ready=false,raf,playRequest=0,seekPending=null,seekTask=null,bufferResume=false,lastPublish=0;
 const listeners=new Set(),samples=[],events=[];let bufferStart=null,bufferMs=0,bufferCount=0,prepareMs=0;
 const inspect=()=>({generation,phase,want,error,ready,endTime:end,config:config?{...config}:null,music:music.getSnapshot(),dancer:dancer.inspect(),samples:samples.slice(),events:events.slice(),busy,disposed,performance:{prepareMs,bufferCount,bufferMs:bufferMs+(bufferStart===null?0:now()-bufferStart)}});
 const valid=id=>id===generation&&!disposed&&phase!=='ended';
 function setPhase(p){if(phase==='buffering'&&p!=='buffering'&&bufferStart!==null){bufferMs+=now()-bufferStart;bufferStart=null}if(p==='buffering'&&phase!=='buffering'){bufferCount++;bufferStart=now()}phase=p}
 function emit(type){events.push({type,time:music.getSnapshot(false).currentTimeSeconds,wall:now()});if(events.length>256)events.shift();for(const f of listeners)try{f({type,state:inspect()})}catch{}}
 function finish(t){if(disposed||phase==='ended')return;generation++;controller?.abort();want=false;bufferResume=false;seekPending=null;setPhase('ended');dancer.end?.(Math.min(t,end));emit('ended')}
 function fail(e){if(disposed||phase==='ended'||e?.name==='AbortError')return;want=false;bufferResume=false;music.pause();dancer.cancel();setPhase('error');error=e?.message??String(e);emit('error')}
 function schedule(fn,id){const p=tail.catch(()=>{}).then(async()=>{while(busy&&valid(id))await new Promise(r=>setTimeout(r,5));if(valid(id))return fn()});tail=p.catch(()=>{});return p}
 async function prepare(options){
  const id=++generation;controller?.abort();controller=new AbortController();const signal=controller.signal;
  ready=false;want=false;bufferResume=false;seekPending=null;music.pause();dancer.cancel();setPhase('preparing');error=null;const began=now();emit('preparing');
  return schedule(async()=>{const s=music.getSnapshot(),cfg=catalog.styles.find(x=>x.style===options.style);
   if(!cfg)throw Error('請選擇舞風。');
   if(!Number.isFinite(options.bpm)||options.bpm<60||options.bpm>130)throw Error('BPM請輸入60到130之間的數字。');
   if(!Number.isFinite(s.durationSeconds)||s.durationSeconds<=0||s.durationSeconds>MAX_VIDEO_SECONDS)throw Error('請使用已取得長度、30分鐘以內的一般影片，目前不支援直播。');
   const start=Number(options.startOffset);
   if(!Number.isFinite(start)||start<0||start>=s.durationSeconds)throw Error('舞蹈起始時間需在影片長度內。');
   // Fixed sessions remain available to historical callers, never the main page default.
   if(options.performanceMode==='fixed'&&!Number.isFinite(options.performanceSeconds))throw Error('演出長度無效。');
   end=options.performanceMode==='fixed'?Math.min(s.durationSeconds,start+options.performanceSeconds):s.durationSeconds;
   if(end-start<1)throw Error('影片剩餘時間太短。');
   config={...options,performanceMode:options.performanceMode??'video',videoDuration:s.durationSeconds,danceDuration:end-start};
   const ok=await dancer.prepare(cfg,{...config,initialMusicTime:Math.min(music.getSnapshot().currentTimeSeconds,end)},end,signal);if(!valid(id)||!ok)return false;
   ready=true;await dancer.present(Math.min(music.getSnapshot().currentTimeSeconds,end));
   if(!valid(id))return false;setPhase('ready');prepareMs=now()-began;emit('ready');return true;
  },id).catch(e=>{if(valid(id)&&!signal.aborted)fail(e);if(e?.name==='AbortError'||id!==generation)return false;throw e});
 }
 async function play(){if(!ready)throw Error('請先載入影片並完成準備。');
  if(phase==='ended'||music.getSnapshot().currentTimeSeconds>=end-.05)await seek(0,false);
  if(disposed||phase==='ended'||!ready)return;want=true;error=null;playRequest=now();music.play();
  if(music.getSnapshot().blocked){want=false;setPhase('blocked')}else setPhase('waiting');emit('playRequested')
 }
 function pause(){want=false;bufferResume=false;music.pause();if(phase!=='ended')setPhase(ready?'paused':'idle');emit('paused')}
 function seek(t,resume=want||music.getSnapshot().phase==='playing'){
  if(!ready)return Promise.reject(Error('請先完成影片與舞蹈準備。'));
  if(!Number.isFinite(t))return Promise.reject(Error('定位時間無效。'));
  t=Math.max(0,Math.min(end,t));const id=++generation;controller?.abort();bufferResume=false;
  seekPending={time:t,resume,id};dancer.cancel();setPhase('seeking');
  if(!seekTask)seekTask=(async()=>{
   while(seekPending&&!disposed){const req=seekPending;seekPending=null;
    if(req.id!==generation)continue;want=req.resume;dancer.beginSeek?.();emit('seeking');
    const result=await music.seek(req.time,{resume:false});if(!valid(req.id)||seekPending)continue;
    if(result.actual>=end-.001){finish(result.actual);continue}
    await schedule(()=>dancer.present(Math.min(result.actual,end)),req.id);
    if(!valid(req.id)||seekPending)continue;
    if(want){music.play();playRequest=now();setPhase('waiting')}else setPhase('paused');emit('seeked')
   }
  })().catch(e=>{if(e?.name!=='AbortError')fail(e);if(e?.name!=='AbortError')throw e}).finally(()=>{seekTask=null});
  return seekTask
 }
 const off=music.subscribe(e=>{if(disposed)return;
  if(e.type==='error')fail(Error(e.state.error?.message??'YouTube播放發生問題。'));
  else if(e.type==='autoplayBlocked'&&phase!=='ended'){want=false;setPhase('blocked');emit('blocked')}
  else if(e.type==='state'&&e.state.phase==='ended')finish(e.state.durationSeconds||e.state.currentTimeSeconds)
 });
 // Poll native terminal state independently of network/decode promises and the render loop.
 const watchdog=setInterval(()=>{if(!disposed&&ready&&phase!=='ended'){const s=music.getSnapshot();if(s.phase==='ended')finish(s.durationSeconds||s.currentTimeSeconds)}},100);
 async function tick(){if(disposed)return;dancer.render();
  if(ready&&!busy&&!seekTask&&!['preparing','error','ended','disposed'].includes(phase)){
   busy=true;const id=generation;
   try{const s=music.getSnapshot(),t=Math.min(s.currentTimeSeconds,end),before=t<config.startOffset;
    if(s.phase==='ended'){finish(t)}
    else if(s.blocked){want=false;setPhase('blocked')}
    else if(s.phase==='playing'){
     if(t>=end){if(config.performanceMode==='fixed')music.pause();finish(end)}
     else{want=true;let interrupted=false;
      await dancer.present(before?0:t,{onBuffering(){if(!valid(id))return;interrupted=true;bufferResume=want;setPhase('buffering');music.pause();emit('buffering')}});
      if(!valid(id)||seekTask)return;
      if(interrupted){
       const began=now();while(![2,5,0].includes(music.getSnapshot().nativePlayerState??music.getSnapshot().playerState)){
        if(!valid(id)||seekTask)break;if(now()-began>3000)throw Error('播放器暫停回應逾時，請按暫停後重試。');await new Promise(r=>setTimeout(r,20))
       }
       if(!valid(id)||seekTask)return;const actual=Math.min(music.getSnapshot().currentTimeSeconds,end);
       if(music.getSnapshot().phase==='ended'||actual>=end){finish(actual);return}
       await dancer.present(actual<config.startOffset?0:actual);if(!valid(id)||seekTask)return;
       await dancer.recover?.(actual);if(!valid(id)||seekTask)return;
       if(want&&bufferResume){bufferResume=false;music.play();playRequest=now();setPhase('waiting');emit('bufferReady')}else{bufferResume=false;setPhase('paused')}
      }else setPhase(before?'intro':'playing')
     }
    }else if(s.phase==='buffering'){setPhase(want?'buffering':'paused')}
    else if(s.phase==='paused'||s.phase==='ready'){
     if(s.phase==='paused'&&phase!=='waiting')want=false;
     if(Math.abs(dancer.inspect().renderedMusic-(before?0:t))>.0001||dancer.needsPresent?.())await dancer.present(before?0:t);
     if(valid(id)&&!['stopped','ready','blocked'].includes(phase))setPhase('paused')
    }else if(s.phase==='waiting'){setPhase(want?'waiting':'paused');if(want&&playRequest&&now()-playRequest>7000){want=false;music.pause();setPhase('blocked');emit('blocked')}}
    if(valid(id)&&now()-lastPublish>250){lastPublish=now();const d=dancer.inspect();samples.push({wall:now(),playerTime:t,dancerTargetTime:before?0:t,renderedMusic:d.renderedMusic,frame:d.frame,state:s.phase,phase,queue:d.queue?.queued??0,cache:d.cache?.cachedChunks??0,buffer:d.buffer});if(samples.length>1200)samples.shift();emit('time')}
   }catch(e){if(valid(id)&&phase!=='preparing')fail(e)}finally{busy=false;raf=requestAnimationFrame(tick)}return
  }raf=requestAnimationFrame(tick)
 }raf=requestAnimationFrame(tick);
 return{prepare,play,pause,seek,unload(){generation++;controller?.abort();seekPending=null;want=false;ready=false;bufferResume=false;error=null;config=null;end=0;music.pause();dancer.cancel();setPhase('idle');emit('unloaded');},replay:async()=>{await seek(0,false);if(phase!=='ended')await play()},stop:async()=>{pause();await seek(0,false);if(phase!=='ended'){setPhase('stopped');emit('stopped')}},setActorMode:m=>dancer.setActorMode(m),resetCamera:()=>dancer.resetCamera(),inspect,subscribe:f=>{listeners.add(f);return()=>listeners.delete(f)},async dispose(){if(disposed)return;disposed=true;generation++;controller?.abort();dancer.cancel();clearInterval(watchdog);cancelAnimationFrame(raf);off();music.dispose();await tail.catch(()=>{});while(busy)await new Promise(r=>setTimeout(r,5));await dancer.dispose();setPhase('disposed');emit('disposed');listeners.clear()}}
}
