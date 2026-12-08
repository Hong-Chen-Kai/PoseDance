import{T}from'../stage.mjs';
// Render-only opt-in hook, to be called AFTER ParticipantLayer.render().
// Keeps all33 source/filtered landmarks. Does not alter the shared class or topology.
// "body" already represents the enlarged nose instance as its head sphere.
export function createSimplifiedHeadPresentation(connections){
 const matrix=new T.Matrix4;
 return function apply(layer){
  if(layer.appearance!=='body'||!layer.group.visible)return{applied:false,reason:'body-only'};
  const now=layer.lastRender,good=i=>layer.initialized[i]&&(layer.valid[i]||(i<23&&now-layer.lastValid[i]<120)),ids=Array.from({length:33},(_,i)=>i).filter(good),edges=connections.filter(([a,b])=>good(a)&&good(b)&&layer.points[a].distanceToSquared(layer.points[b])>=1e-10);
  if(layer.joints.count!==ids.length||layer.bones.count!==edges.length)return{applied:false,reason:'requires fresh unfiltered render'};
  let joints=0,bones=0;
  ids.forEach((id,index)=>{if(id>0&&id<11)return;layer.joints.getMatrixAt(index,matrix);layer.joints.setMatrixAt(joints++,matrix)});
  edges.forEach(([a,b],index)=>{if(a<11||b<11)return;layer.bones.getMatrixAt(index,matrix);layer.bones.setMatrixAt(bones++,matrix)});
  const result={applied:true,policy:'body-single-head-v1',sourceLandmarks:33,headLandmark:0,hiddenFacialLandmarks:ids.filter(id=>id>0&&id<11),hiddenFacialBones:edges.filter(([a,b])=>a<11||b<11),originalDrawnJoints:ids.length,originalDrawnBones:edges.length,drawnJoints:joints,drawnBones:bones};
  layer.joints.count=joints;layer.bones.count=bones;layer.joints.instanceMatrix.needsUpdate=layer.bones.instanceMatrix.needsUpdate=true;return result;
 }
}
