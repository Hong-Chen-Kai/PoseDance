import{BeatTimeline}from'./clock.mjs';import{Pose}from'./rig.mjs';import{D,clamp,mod,smooth,lift,lerp,mix,add,sub,mul,axis,rot,norm}from'./math.mjs';
export const LOWER={still:'????',groove:'原地Bounce',sway:'左右重心',march:'交替踏步',touch:'Step Touch',lift:'交替抬膝'},UPPER={rest:'自然擺臂',swing:'交替擺臂',wave:'左右揮手',raise:'雙手抬放',clap:'胸前拍手'};
export const COMBOS=[['groove','swing'],['sway','wave'],['touch','swing'],['march','clap'],['lift','swing'],['sway','raise'],['groove','clap'],['touch','wave']];
function hash(seed,i){let x=(seed^Math.imul(i+1,0x9e3779b9))>>>0;x=Math.imul(x^(x>>>16),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return(x^(x>>>16))>>>0}
const env8=b=>smooth(Math.min(b/1.25,(8-b)/1.25)),sin=(b,period=2)=>Math.sin(2*Math.PI*b/period);
export function footwork(name,b,amp){b=mod(b,8);const feet=[[.12,.075,0],[-.12,.075,0]],moving=[false,false],u=mod(b,1),v=clamp((u-.18)/.64,0,1),travel=smooth(v),height=lift(v);let side=-1;
 if(name==='march'||name==='lift'){side=Math.floor(b)%2;feet[side][1]+=(name==='lift'?.16:.085)*amp*height;feet[side][2]+=.035*amp*height;moving[side]=v>0&&v<1}
 if(name==='touch'){const w=.21*amp,steps=[[0,.12,.12+w],[1,-.12,-.12+w],[1,-.12+w,-.12],[0,.12+w,.12],[1,-.12,-.12-w],[0,.12,.12-w],[0,.12-w,.12],[1,-.12-w,-.12]],n=Math.floor(b),current=steps[n];for(let k=0;k<n;k++)feet[steps[k][0]][0]=steps[k][2];side=current[0];feet[side][0]=lerp(current[1],current[2],travel);feet[side][1]+=.075*amp*height;moving[side]=v>0&&v<1}
 const mid=(feet[0][0]+feet[1][0])/2,transfer=height*.75;let hipX=mid,hipZ=0;
 if(side>=0)hipX=lerp(mid,feet[1-side][0],transfer);
 if(name==='sway')hipX=.075*amp*sin(b,4)*env8(b);
 if(name==='groove')hipX=.025*amp*sin(b,4)*env8(b);
 const bounce=(name==='still'?0:.038)*amp*(1-Math.cos(2*Math.PI*b))*.5*(name==='sway'?.45:1);return{feet,moving,hip:[hipX,.915-bounce,hipZ],phase:side<0?'double-support':moving[side]?'swing':'double-support',swingSide:side}}
function armTargets(name,b,amp){const neutral=[[.09,-.485,.09],[-.09,-.485,.09]],out=neutral.map(x=>x.slice()),en=env8(b);for(let side=0;side<2;side++){const s=side===0?1:-1;let target=neutral[side];if(name==='swing')target=[s*.11,-.42,.09+.16*sin(b+(side?1:0),2)];
 if(name==='wave'){const half=side===0?b:mod(b+4,8),e=smooth(Math.min(half/1.25,(4-half)/1.25));target=mix(neutral[side],[s*(.29+.055*sin(b,2)),.20+.04*sin(b+.2,2),.13],Math.max(0,e))}
 if(name==='raise'){const e=smooth(Math.min(b/2,(8-b)/2));target=mix(neutral[side],[s*.23,.37,.08],e)}
 if(name==='clap'){const close=(1-Math.cos(2*Math.PI*b/2))*.5;target=[s*lerp(.20,-.145,close),-.09,.34]}
 out[side]=mix(neutral[side],target,amp*en)}return out}
export class ProceduralDancer{
 constructor({bpm=110,seed=42,lower='touch',upper='swing',mode='manual',amplitude=1}={}){this.timeline=new BeatTimeline(bpm);this.initial={lower,upper,mode,seed,amplitude};this.events=[{beat:0,...this.initial}];this.lastSwitch=null}
 setBPM(bpm,t){return this.timeline.setBPM(bpm,t)}
 request(o,t){const b=this.timeline.at(t).beat,boundary=b<1e-9?0:Math.ceil((b+1e-8)/8)*8,cur=this.settingsAt(b),next={...cur,...o,amplitude:clamp(o.amplitude??cur.amplitude,.2,1)};if(!LOWER[next.lower]||!UPPER[next.upper]||!Number.isSafeInteger(next.seed))throw Error('Invalid motion/Seed');this.events=this.events.filter(e=>e.beat<boundary);this.events.push({...next,beat:boundary});this.lastSwitch={requestedBeat:b,effectiveBeat:boundary};return this.lastSwitch}
 settingsAt(b){let v=this.events[0];for(const e of this.events){if(e.beat>b+1e-10)break;v=e}return v}
 combo(b){const s=this.settingsAt(b),phrase=Math.floor((b+1e-10)/8),pick=s.mode==='auto'?COMBOS[COMBOS.map((_,i)=>({i,h:hash(s.seed,i)})).sort((a,b)=>a.h-b.h)[mod(phrase,COMBOS.length)].i]:[s.lower,s.upper];return{...s,lower:pick[0],upper:pick[1],phrase}}
 sample(t){const timing=this.timeline.at(t),b=timing.beat,local=mod(b,8),cfg=this.combo(b),a=cfg.amplitude,en=env8(local),f=footwork(cfg.lower,local,a);
 // Every module returns to the same double-support boundary; manual changes are queued there.
 const sway=.035*a*sin(local-.1,4)*en,hips=f.hip.slice();hips[2]=-.006*a*(1-Math.cos(2*Math.PI*local));
 // Reach feasibility from fixed thigh/shin lengths, no bone stretching.
 for(let i=0;i<2;i++){const hx=hips[0]+(i===0?.105:-.105),dx=hx-f.feet[i][0],dz=hips[2]-f.feet[i][2],maxY=f.feet[i][1]+.04+Math.sqrt(Math.max(.1,.848**2-dx*dx-dz*dz));hips[1]=Math.min(hips[1],maxY)}
 const pose=new Pose(hips);pose.local[0]=axis([0,1,0],.035*a*sin(local,4)*en);pose.local[1]=axis([0,0,1],sway*.55);pose.local[2]=axis([0,1,0],-.075*a*sin(local-.16,4)*en);pose.local[3]=axis([0,0,1],-sway*.45);pose.fk();
 for(const [i,j,k,s]of[[5,6,7,0],[10,11,12,1]]){pose.limb(i,j,k,f.feet[s],[0,0,1],{min:7,max:125});pose.orientWorld(k,[0,0,0,1])}
 const arms=armTargets(cfg.upper,local,a);for(const[shoulder,elbow,wrist,s]of[[16,17,18,0],[21,22,23,1]]){const target=add(pose.positions[shoulder],rot(arms[s],pose.global[2]));pose.limb(shoulder,elbow,wrist,target,[s===0?.85:-.85,-.65,-.28],{min:10,max:145})}
 const contacts=f.feet.map((target,i)=>({side:i?'R':'L',state:f.moving[i]?'SWING':'STANCE',target,heel:pose.positions[i?14:9],toe:pose.positions[i?13:8]}));
 const massGroups=[[0,3],[1,2],[2,4],[4,1.2],[6,.9],[11,.9],[7,.4],[12,.4],[17,.45],[22,.45],[18,.3],[23,.3]],weight=massGroups.reduce((n,x)=>n+x[1],0),massProxy=massGroups.reduce((v,[j,w])=>add(v,mul(pose.positions[j],w/weight)),[0,0,0]);return{...timing,t,localBeat:local,config:cfg,pose,contacts,massProxy,massLabel:'Illustrative mass-weighted joint proxy; not measured physical COM or balance proof',restStageFront:[0,0,1]}}
}
