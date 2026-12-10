import{T}from'../stage.mjs';import{LivePoseSolver as V1,PARENTS}from'./solver.mjs';
const V=()=>new T.Vector3,Q=()=>new T.Quaternion,UP=new T.Vector3(0,1,0),FRONT=new T.Vector3(0,0,1),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),DEG=Math.PI/180;
const principal=a=>Math.atan2(Math.sin(a),Math.cos(a));
export class LivePoseSolverV2 extends V1{
 constructor(rest,parents=PARENTS){super(rest,parents);this.version='v2';this.handState=[0,1].map(()=>({roll:0,lastAt:null,validAt:-Infinity,accepted:0,rejected:0,reason:'尚無手掌觀測',swing:0}));this.relativeSwing=[Q(),Q()];this.hw=Array.from({length:12},V);this.hq=Array.from({length:6},Q);this.restPalmSide=[20,21].map(j=>{const d=this.nativeDirection[j],v=UP.clone().addScaledVector(d,-UP.dot(d));if(v.lengthSq()<1e-6)v.copy(FRONT).addScaledVector(d,-FRONT.dot(d));return v.normalize()})}
 solve(source,valid,now,options={}){
  const begin=performance.now();if(!super.solve(source,valid,now,options))return false;
  for(let side=0;side<2;side++)this.hand(side,now);
  this.cost[this.cost.length-1]=performance.now()-begin;return true;
 }
 hand(side,now){
  const s=this.handState[side],w=this.hw,q=this.hq,p=this.points,wr=15+side,idx=19+side,pink=17+side,thumb=21+side,fore=18+side,j=20+side,hand=22+side;
  const dt=s.lastAt===null?1/15:clamp((now-s.lastAt)/1000,.001,.15);s.lastAt=now;
  if(this.seen[fore]!==now){s.reason='前臂缺少有效觀測';s.rejected++;return}
  // Forearm transform is the accepted V1 solution. The palm adds the missing axial degree of freedom.
  q[0].copy(this.target[fore]).multiply(q[1].copy(this.rq[fore]).invert());
  q[1].copy(q[0]).multiply(this.rq[j]);
  const predicted=w[0].copy(this.nativeDirection[j]).applyQuaternion(q[0]).normalize();
  let accepted=[wr,idx,pink].every(i=>this.valid[i]),desiredRoll=0,quality=0;
  if(accepted){
   const forward=w[1].addVectors(p[idx],p[pink]).multiplyScalar(.5).sub(p[wr]),width=w[2].subVectors(p[idx],p[pink]);
   const length=forward.length(),span=width.length();
   if(length<.02||span<.008){accepted=false;s.reason='手掌長度或寬度退化'}
   else{forward.normalize();width.addScaledVector(forward,-width.dot(forward));quality=width.length()/span;
    if(quality<.25){accepted=false;s.reason='手掌基底近共線'}
    else{width.normalize();if(this.valid[thumb]){const t=w[3].subVectors(p[thumb],p[wr]).addScaledVector(forward,-w[3].dot(forward));if(t.length()>.012&&t.normalize().dot(width)<-.35){accepted=false;s.reason='拇指與掌寬方向不一致'}}
     if(accepted){
      const angle=predicted.angleTo(forward),swing=q[2].setFromUnitVectors(predicted,forward);s.swing=Math.min(angle,65*DEG);if(angle>65*DEG)swing.identity().slerp(q[3].setFromUnitVectors(predicted,forward),65*DEG/angle);
      this.relativeSwing[side].copy(q[3].copy(q[0]).invert()).multiply(swing).multiply(q[0]);q[1].premultiply(swing);const direction=w[4].copy(predicted).applyQuaternion(swing).normalize();
      const baseSide=w[5].copy(this.restPalmSide[side]).applyQuaternion(q[0]).applyQuaternion(swing).addScaledVector(direction,-w[5].dot(direction)).normalize();
      const targetSide=w[6].copy(width).addScaledVector(direction,-width.dot(direction));
      if(targetSide.lengthSq()<1e-6){accepted=false;s.reason='手掌投影退化'}
      else{targetSide.normalize();desiredRoll=Math.atan2(w[7].crossVectors(baseSide,targetSide).dot(direction),clamp(baseSide.dot(targetSide),-1,1));s.validAt=now;s.reason='掌寬/掌向有效';s.accepted++;}
     }
    }
   }
  }else{s.reason='手掌關鍵點低可信度或遮擋'}
  if(!accepted){s.rejected++;if(now-s.validAt>=250)this.relativeSwing[side].slerp(q[2].identity(),1-Math.exp(-dt/.3));q[1].copy(q[0]).multiply(this.relativeSwing[side]).multiply(this.rq[j]);s.swing=this.relativeSwing[side].angleTo(q[2].identity());desiredRoll=now-s.validAt<250?s.roll:s.roll*Math.exp(-dt/.3)}
  const delta=principal(desiredRoll-s.roll),speed=Math.abs(delta)/dt,tau=speed>1?.018:.06;
  const step=clamp(delta*(1-Math.exp(-dt/tau)),-240*DEG*dt,240*DEG*dt);
  s.roll=clamp(s.roll+step,-100*DEG,100*DEG);
  // Axial roll leaves the elbow->wrist segment length and endpoint unchanged.
  const foreAxis=w[8].copy(this.nativeDirection[fore]).applyQuaternion(q[0]).normalize();
  this.set(fore,q[4].setFromAxisAngle(foreAxis,s.roll*.65).multiply(this.target[fore]),now);
  // q[1] is the absolute swing orientation; obtain its world bone direction via rest delta.
  const handAxis=w[9].copy(this.nativeDirection[j]).applyQuaternion(q[3].copy(q[1]).multiply(q[5].copy(this.rq[j]).invert())).normalize();
  this.set(j,q[4].setFromAxisAngle(handAxis,s.roll).multiply(q[1]),now);
  this.set(hand,q[5].copy(this.target[j]).multiply(q[3].copy(this.rq[j]).invert()).multiply(this.rq[hand]),now);
 }
 inspect(){return{...super.inspect(),version:'v2',hand:this.handState.map(s=>({...s,rollDeg:s.roll/DEG,swingDeg:s.swing/DEG})),method:'V1 body/leg FK retained; palm-direction swing with bounded axial roll; no Hand Landmarker or new body IK'}}
}
