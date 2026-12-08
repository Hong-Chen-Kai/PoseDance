import{smooth,clamp}from'./math.mjs';
export class BeatTimeline{
 constructor(bpm=110){this.events=[];this.reset(bpm)}
 validate(b){if(!Number.isFinite(b)||b<60||b>130)throw Error('BPM須為60～130的有效數值');return b}
 reset(bpm=110){this.events=[{t:0,beat:0,from:this.validate(bpm),to:bpm,duration:0}];return this}
 segment(t){let e=this.events[0];for(const x of this.events){if(x.t>t)break;e=x}return e}
 at(t){t=Math.max(0,t);const e=this.segment(t),d=t-e.t,u=e.duration?clamp(d/e.duration,0,1):1,integral=x=>2.5*x**4-3*x**5+x**6,inside=Math.min(d,e.duration),extra=Math.max(0,d-e.duration),beat=e.beat+(e.from*inside+(e.to-e.from)*e.duration*integral(u)+e.to*extra)/60;return{beat,bpm:e.from+(e.to-e.from)*smooth(u),targetBPM:e.to}}
 setBPM(bpm,t,ramp=.8){this.validate(bpm);const old=this.at(t);this.events=this.events.filter(e=>e.t<t);this.events.push({t,beat:old.beat,from:old.bpm,to:bpm,duration:Math.max(.1,ramp)});return this.at(t)}
}
export class PlayClock{constructor(now=()=>performance.now()/1000){this.now=now;this.t=0;this.speed=1;this.playing=false;this.stamp=this.now()}read(){const n=this.now();if(this.playing)this.t+=Math.max(0,n-this.stamp)*this.speed;this.stamp=n;return this.t}play(){this.read();this.playing=true}pause(){this.read();this.playing=false}seek(t){this.t=Math.max(0,t);this.stamp=this.now()}rate(v){this.read();if(!(v>0))throw Error('rate');this.speed=v}}
