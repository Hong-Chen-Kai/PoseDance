import*as T from'https://esm.sh/three@0.170.0';
const SP=[-1,0,0,0,1,2,3,4,5,6,7,8,9,9,9,12,13,14,16,17,18,19,20,21];
const NEXT=[3,4,5,6,7,8,9,10,11,12,null,null,15,16,17,null,18,19,20,21,22,23,null,null];
const V=a=>new T.Vector3().fromArray(a),Q=()=>new T.Quaternion(),M=()=>new T.Matrix4();
export class RetargetRig{
 constructor(desc,buffer,source){
  this.desc=desc;this.source=source;const n=desc.vertices;let at=0;
  const part=size=>{const a=new Float32Array(buffer,at*4,size);at+=size;return a};
  this.positions=part(n*3);const normals=part(n*3),colors=part(n*3);this.indices=part(n*4);this.weights=part(n*4);
  this.geometry=new T.BufferGeometry();this.geometry.setIndex(new T.BufferAttribute(new Uint32Array(buffer,at*4,desc.indexCount),1));
  for(const[name,a,k]of[['position',this.positions,3],['normal',normals,3],['color',colors,3],['skinWeight',this.weights,4]])this.geometry.setAttribute(name,new T.BufferAttribute(a,k));
  this.geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.indices,4));
  this.rest=desc.restMatrices.map(a=>M().fromArray(a));this.rpos=this.rest.map(a=>new T.Vector3().setFromMatrixPosition(a));
  this.rquat=this.rest.map(a=>Q().setFromRotationMatrix(M().extractRotation(a)).normalize());
  this.localRest=this.rest.map((a,i)=>desc.parents[i]<0?a.clone():this.rest[desc.parents[i]].clone().invert().multiply(a));
  this.bones=desc.parents.map(()=>new T.Bone());this.skeleton=new T.Skeleton(this.bones,this.rest.map(a=>a.clone().invert()));
  this.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:0,side:T.FrontSide});
  this.object=new T.SkinnedMesh(this.geometry,this.material);for(let i=0;i<this.bones.length;i++){const b=this.bones[i];b.name=desc.names[i];b.matrixAutoUpdate=false;if(desc.parents[i]<0)this.object.add(b);else this.bones[desc.parents[i]].add(b)}
  this.object.bind(this.skeleton,M());this.object.frustumCulled=false;this.object.visible=false;
  this.primary=new Map();desc.sourceMap.forEach((j,i)=>{if(j>=0&&(!this.primary.has(j)||desc.names[i]==='Torso'||desc.names[i]==='Hips'))this.primary.set(j,i)});
  this.root=this.primary.get(0);this.cal=new Map();const sj=source.restJoints.map(V);
  for(const[j,i]of this.primary){
   let next=NEXT[j];while(next!==null&&!this.primary.has(next))next=NEXT[next];
   let tv,sv;
   if(next!==null){tv=this.rpos[this.primary.get(next)].clone().sub(this.rpos[i]);sv=sj[next].clone().sub(sj[j])}
   else if(j===7||j===8){tv=new T.Vector3(0,0,1);sv=sj[j+3].clone().sub(sj[j])}
   else if(j===20||j===21){const k=desc.names.indexOf(j===20?'Middle1.L':'Middle1.R');tv=k>=0?this.rpos[k].clone().sub(this.rpos[i]):new T.Vector3(j===20?1:-1,0,0);sv=sj[j+2].clone().sub(sj[j])}
   if(tv&&tv.lengthSq()>1e-10&&sv.lengthSq()>1e-10)this.cal.set(j,Q().setFromUnitVectors(tv.normalize(),sv.normalize()));
  }
  for(const[j,i]of this.primary)if(!this.cal.has(j)){let parent=SP[j];while(parent>=0&&!this.cal.has(parent))parent=SP[parent];this.cal.set(j,parent>=0?this.cal.get(parent).clone():Q())}
  this.sg=Array.from({length:24},M);this.sq=Array.from({length:24},Q);this.fq=Array.from({length:24},Q);this.desired=desc.parents.map(M);this.tp=desc.parents.map(()=>new T.Vector3());this.tq=desc.parents.map(Q);this.complete=new Set;
  const srcScale=new T.Vector3().setFromMatrixScale(M().fromArray(source.anchorGlobal[0])).x;
  const sl=sj[1].distanceTo(sj[4])+sj[4].distanceTo(sj[7]);const tr=[1,4,7].map(j=>this.rpos[this.primary.get(j)]);this.rootScale=(tr[0].distanceTo(tr[1])+tr[1].distanceTo(tr[2]))/(sl*srcScale);
  this.anchorSource=new T.Vector3().setFromMatrixPosition(M().fromArray(source.anchorGlobal[0]));
  this.groundOffset=0;this.apply(source.anchorGlobal.map(a=>M().fromArray(a)));const bounds=this.bounds();this.groundOffset=-bounds.min[1];this.anchorGroundBefore=bounds.min[1];this.apply(source.anchorGlobal.map(a=>M().fromArray(a)));
 }
 apply(globals){
  for(let j=0;j<24;j++)this.sq[j].setFromRotationMatrix(M().extractRotation(globals[j])).normalize();
  for(const[j]of this.primary)this.fq[j].copy(this.sq[j]).multiply(this.cal.get(j)).normalize();
  const delta=new T.Vector3().setFromMatrixPosition(globals[0]).sub(this.anchorSource).multiplyScalar(this.rootScale);
  const rootPos=new T.Vector3(0,this.rpos[this.root].y+this.groundOffset,0).add(delta);
  const srcs=[...this.primary.keys()].sort((a,b)=>a-b);
  for(const j of srcs){
   const i=this.primary.get(j);this.tq[i].copy(this.fq[j]).multiply(this.rquat[i]);
   if(j===0)this.tp[i].copy(rootPos);
   else{let k=SP[j];while(k>=0&&!this.primary.has(k))k=SP[k];const pi=this.primary.get(k);this.tp[i].copy(this.rpos[i]).sub(this.rpos[pi]).applyQuaternion(this.fq[k]).add(this.tp[pi])}
   this.desired[i].compose(this.tp[i],this.tq[i],new T.Vector3(1,1,1));
  }
  this.complete=new Set(srcs.map(j=>this.primary.get(j)));
  const visit=i=>{
   if(this.complete.has(i))return this.desired[i];
   const src=this.desc.sourceMap[i],pa=this.desc.parents[i];
   if(src>=0){const pri=this.primary.get(src);this.tp[i].copy(this.rpos[i]).sub(this.rpos[pri]).applyQuaternion(this.fq[src]).add(this.tp[pri]);this.tq[i].copy(this.fq[src]).multiply(this.rquat[i]);this.desired[i].compose(this.tp[i],this.tq[i],new T.Vector3(1,1,1))}
   else if(pa>=0)this.desired[i].multiplyMatrices(visit(pa),this.localRest[i]);
   else{this.tp[i].copy(this.rpos[i]).sub(this.rpos[this.root]).applyQuaternion(this.fq[0]).add(rootPos);this.tq[i].copy(this.fq[0]).multiply(this.rquat[i]);this.desired[i].compose(this.tp[i],this.tq[i],new T.Vector3(1,1,1))}
   this.complete.add(i);return this.desired[i];
  };
  for(let i=0;i<this.bones.length;i++)visit(i);
  for(let i=0;i<this.bones.length;i++){const pa=this.desc.parents[i];this.bones[i].matrix.copy(pa<0?this.desired[i]:this.desired[pa].clone().invert().multiply(this.desired[i]));this.bones[i].matrixWorldNeedsUpdate=true}
  this.object.updateMatrixWorld(true);this.skeleton.update();
 }
 bounds(){
  this.object.updateMatrixWorld(true);this.skeleton.update();let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];const v=new T.Vector3();
  for(let i=0;i<this.desc.vertices;i++){this.object.applyBoneTransform(i,v.fromBufferAttribute(this.geometry.attributes.position,i));for(let k=0;k<3;k++){min[k]=Math.min(min[k],v.getComponent(k));max[k]=Math.max(max[k],v.getComponent(k))}}
  return{min,max};
 }
 metrics(globals){
  let rotationMax=0,lengthMax=0,dirMax=0;const actualPositions=this.bones.map(b=>new T.Vector3().setFromMatrixPosition(b.matrixWorld));
  for(const[j,i]of this.primary){const targetQ=Q().setFromRotationMatrix(this.bones[i].matrixWorld).multiply(this.rquat[i].clone().invert()).multiply(this.cal.get(j).clone().invert()).normalize();rotationMax=Math.max(rotationMax,targetQ.angleTo(this.sq[j]));
   let k=SP[j];while(k>=0&&!this.primary.has(k))k=SP[k];if(k<0)continue;const pi=this.primary.get(k),actual=actualPositions[i].clone().sub(actualPositions[pi]),rest=this.rpos[i].clone().sub(this.rpos[pi]);lengthMax=Math.max(lengthMax,Math.abs(actual.length()-rest.length()));
   const sourceD=new T.Vector3().setFromMatrixPosition(globals[j]).sub(new T.Vector3().setFromMatrixPosition(globals[k]));
   // Compare only directly corresponding limb segments; collapsed spine chains have different distributions.
   if(SP[j]===k&&[4,5,7,8,18,19,20,21].includes(j))dirMax=Math.max(dirMax,actual.clone().normalize().angleTo(sourceD.normalize()));
  }
  const hip=actualPositions[this.primary.get(0)],chest=actualPositions[this.primary.get(9)],axis=chest.clone().sub(hip);let proximity=Infinity;for(const hand of[20,21]){const hp=actualPositions[this.primary.get(hand)],u=Math.max(0,Math.min(1,hp.clone().sub(hip).dot(axis)/axis.lengthSq())),near=hip.clone().addScaledVector(axis,u);proximity=Math.min(proximity,hp.distanceTo(near)-(this.desc.id==='robot'?.27+.14:.18+.06))}
  return{handTorsoCapsuleProxyM:proximity,rotationMaxRadians:rotationMax,segmentLengthMaxErrorM:lengthMax,limbDirectionMaxRadians:dirMax,bounds:this.bounds(),rootScale:this.rootScale,groundOffset:this.groundOffset};
 }
 dispose(){this.skeleton.dispose();this.geometry.dispose();this.material.dispose()}
}
