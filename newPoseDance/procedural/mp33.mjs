import{add,sub,rot,mul}from'./math.mjs';import{RIG}from'./rig.mjs';
export const MP33_SCHEMA='posedance-procedural-mp33-v1',INDEX_REFERENCE='https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker';
const direct=(index,name,rig)=>({index,name,kind:'direct',rig,rigName:RIG[rig].name}),derived=(index,name,rig,offset,limitation)=>({index,name,kind:'derived-local-offset',rig,rigName:RIG[rig].name,offset,limitation});
const face='Fixed anatomical proxy attached to head quaternion, not facial tracking or expressions',hand='Fixed representative point attached to wrist quaternion, not articulated fingers or hand tracking';
export const MAPPING=[
derived(0,'nose',4,[0,.008,.095],face),
derived(1,'left_eye_inner',4,[.021,.042,.074],face),derived(2,'left_eye',4,[.034,.043,.068],face),derived(3,'left_eye_outer',4,[.047,.042,.059],face),
derived(4,'right_eye_inner',4,[-.021,.042,.074],face),derived(5,'right_eye',4,[-.034,.043,.068],face),derived(6,'right_eye_outer',4,[-.047,.042,.059],face),
derived(7,'left_ear',4,[.080,.012,0],face),derived(8,'right_ear',4,[-.080,.012,0],face),
derived(9,'mouth_left',4,[.022,-.032,.080],face),derived(10,'mouth_right',4,[-.022,-.032,.080],face),
direct(11,'left_shoulder',16),direct(12,'right_shoulder',21),direct(13,'left_elbow',17),direct(14,'right_elbow',22),direct(15,'left_wrist',18),direct(16,'right_wrist',23),
derived(17,'left_pinky',18,[.033,-.070,.006],hand),derived(18,'right_pinky',23,[-.033,-.070,.006],hand),
derived(19,'left_index',18,[-.022,-.090,.006],hand),derived(20,'right_index',23,[.022,-.090,.006],hand),
derived(21,'left_thumb',18,[-.043,-.035,.024],hand),derived(22,'right_thumb',23,[.043,-.035,.024],hand),
direct(23,'left_hip',5),direct(24,'right_hip',10),direct(25,'left_knee',6),direct(26,'right_knee',11),direct(27,'left_ankle',7),direct(28,'right_ankle',12),
direct(29,'left_heel',9),direct(30,'right_heel',14),direct(31,'left_foot_index',8),direct(32,'right_foot_index',13)];
export const COORDINATES=Object.freeze({stage:{units:'meters',origin:'fixed procedural stage origin at ground',x:'positive anatomical left in neutral front pose',y:'up',z:'stage front'},hipRelative:{units:'meters',origin:'midpoint of left_hip/right_hip',x:'same as stage X',y:'down',z:'opposite stage front'},conversion:'hipRelative=(stageX-hipX, -(stageY-hipY), -(stageZ-hipZ)); inverse adds hipStagePosition. This is an explicitly chosen procedural camera-like convention, not a measured camera extrinsic.',inference:false});
const point=p=>({x:p[0],y:p[1],z:p[2]});
export function map33(sample){const pose=sample.pose;if(pose.positions.length!==25)throw Error('Expected original25joint pose');const stage=MAPPING.map(m=>m.kind==='direct'?pose.positions[m.rig].slice():add(pose.positions[m.rig],rot(m.offset,pose.global[m.rig]))),hip=mul(add(stage[23],stage[24]),.5),worldLandmarks=stage.map(p=>{const r=sub(p,hip);return{x:r[0],y:-r[1],z:-r[2]}});return{schema:MP33_SCHEMA,source:'procedural',modelInference:false,confidence:'not-applicable; no visibility or presence probabilities generated',timestampMs:sample.t*1000,sourceTimeSeconds:sample.t,bpm:sample.bpm,beat:sample.beat,hipStagePosition:point(hip),stageLandmarks:stage.map(point),worldLandmarks,contacts:sample.contacts.map(c=>({side:c.side,state:c.state})),config:{...sample.config}}}
export function stageFromWorld(world,hip){return{x:world.x+hip.x,y:-world.y+hip.y,z:-world.z+hip.z}}
