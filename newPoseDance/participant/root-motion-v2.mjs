// Image hips locate the person; hip-relative WorldLandmarks only supply scale.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const good=p=>p&&[p.x,p.y,p.z].every(Number.isFinite)&&(p.visibility??1)>=.5&&(p.presence??1)>=.5;
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2});
export class RootMotionV2{
 constructor(layer){this.anchor=layer.group.position.clone();this.lastPlaced=layer.group.position.clone();this.offset=0;this.goal=0;this.originOffset=0;this.origin=null;this.metersPerHeight=null;this.lastAt=null;this.lastMirror=null;this.samples=0;this.invalid=0;this.trace=[]}
 rebase(layer){this.anchor.copy(layer.group.position);this.lastPlaced.copy(layer.group.position);this.offset=this.goal=this.originOffset=0;this.origin=null;this.lastAt=null;this.metersPerHeight=null}
 observe(person,now,{aspect=16/9,mirror=true}={}){
  const l=person.visualLandmarks??person.imageLandmarks,w=person.worldLandmarks;
  if(!good(l?.[23])||!good(l?.[24])){this.invalid++;return false}
  const hip=mid(l[23],l[24]),dt=this.lastAt===null?1/15:clamp((now-this.lastAt)/1000,.001,.15),gap=this.lastAt!==null&&now-this.lastAt>800;
  aspect=Number.isFinite(aspect)&&aspect>.3&&aspect<4?aspect:16/9;
  if([11,12,23,24].every(i=>good(l[i])&&good(w?.[i]))){
   const s=mid(l[11],l[12]),h=mid(w[23],w[24]),u=mid(w[11],w[12]),image=Math.hypot((s.x-hip.x)*aspect,s.y-hip.y),world=Math.hypot(u.x-h.x,u.y-h.y),k=world/image;
   if(image>.04&&world>.12&&world<.9&&k>.5&&k<8){if(this.metersPerHeight===null)this.metersPerHeight=k;else this.metersPerHeight+=clamp(k-this.metersPerHeight,-this.metersPerHeight*.3*dt,this.metersPerHeight*.3*dt)*(1-Math.exp(-dt/.5))}
  }
  if(this.origin===null||gap||this.lastMirror!==mirror){this.origin=hip.x;this.originOffset=this.goal}
  this.lastAt=now;this.lastMirror=mirror;
  if(this.metersPerHeight===null){this.invalid++;return false}
  const raw=(hip.x-this.origin)*aspect*this.metersPerHeight*(mirror?-1:1)+this.originOffset;
  // Stage containment, not suppression of small/ordinary lateral motion.
  this.goal=clamp(raw,-1.5,1.5);this.samples++;
  this.trace.push({timestampMs:person.timestampMs,hipX:hip.x,shoulderCenterX:person.center?.x,aspect,metersPerHeight:this.metersPerHeight,raw,goal:this.goal,offset:this.offset});if(this.trace.length>160)this.trace.shift();return true;
 }
 place(layer,now){
  // User edits move the anchor; motion is a separate world-stage offset, never scaled by avatar size.
  this.anchor.add(layer.group.position.clone().sub(this.lastPlaced));
  const dt=this.renderAt===undefined?1/60:clamp((now-this.renderAt)/1000,0,.1);this.renderAt=now;
  const tau=Math.abs(this.goal-this.offset)>.025?.035:.07;
  this.offset+=(this.goal-this.offset)*(1-Math.exp(-dt/tau));layer.group.position.copy(this.anchor);layer.group.position.x+=this.offset;this.lastPlaced.copy(layer.group.position);
 }
 inspect(){return{kind:'hip-image-metric-scale-v2',anchor:this.anchor.toArray(),offset:this.offset,goal:this.goal,metersPerHeight:this.metersPerHeight,samples:this.samples,invalid:this.invalid,trace:this.trace.slice()}}
}
