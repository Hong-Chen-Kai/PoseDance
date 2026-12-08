export function createMeshRecoveryPolicy({now=()=>performance.now()}={}){
 let shown='skeleton',since=now(),readySince=null,manual=false;let misses=[];const events=[];
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 return{reset(value='skeleton'){shown=value;since=now();readySince=null;manual=false;misses=[]},manual(value){if(value==='mesh'){manual=true;misses=[];}else{shown='skeleton';since=now();readySince=null;manual=false}},
 choose({requested,ready,coverage=0,remaining=Infinity,rate=0,chunkBytes=0}){
 misses=misses.filter(t=>now()-t<10000);if(requested==='mesh'&&!ready&&shown==='mesh')misses.push(now());const dwell=800*2**Math.min(2,Math.max(0,misses.length-1));const threshold=Math.min(remaining,clamp(.3+(rate>0?.1*chunkBytes/rate:.2),.35,.8));let next=shown;
 if(requested==='skeleton'){next='skeleton';manual=false}
 else if(!ready){next='skeleton';readySince=null}
 else if(manual){next='mesh';manual=false}
 else if(shown==='skeleton'){if(coverage+1e-6>=threshold){readySince??=now();if(now()-since>=dwell&&now()-readySince>=200)next='mesh'}else readySince=null}
 if(next!==shown){events.push({from:shown,to:next,wall:now(),coverage,threshold});if(events.length>128)events.shift();shown=next;since=now();readySince=null}
 return{mode:shown,threshold,fallbackDwellMs:dwell,readyDwellMs:200}
 },inspect:()=>({shown,since,manual,recentUnderruns:misses.length,events:events.slice()})}
}