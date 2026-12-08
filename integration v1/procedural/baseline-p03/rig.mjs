import{add,sub,mul,qi,qm,conj,rot,fromTo,twoBone}from'./math.mjs';
const joint=(name,parent,offset)=>({name,parent,offset,length:Math.hypot(...offset)});
export const RIG=[
 joint('pelvis',-1,[0,0,0]),joint('spine',0,[0,.18,0]),joint('chest',1,[0,.18,0]),joint('neck',2,[0,.12,0]),joint('head',3,[0,.13,0]),
 joint('hipL',0,[.105,-.04,0]),joint('kneeL',5,[0,-.43,0]),joint('ankleL',6,[0,-.43,0]),joint('toeL',7,[0,-.075,.15]),joint('heelL',7,[0,-.075,-.08]),
 joint('hipR',0,[-.105,-.04,0]),joint('kneeR',10,[0,-.43,0]),joint('ankleR',11,[0,-.43,0]),joint('toeR',12,[0,-.075,.15]),joint('heelR',12,[0,-.075,-.08]),
 joint('clavicleL',2,[.10,.055,0]),joint('shoulderL',15,[.10,0,0]),joint('elbowL',16,[0,-.28,0]),joint('wristL',17,[0,-.26,0]),joint('handL',18,[0,-.075,0]),
 joint('clavicleR',2,[-.10,.055,0]),joint('shoulderR',20,[-.10,0,0]),joint('elbowR',21,[0,-.28,0]),joint('wristR',22,[0,-.26,0]),joint('handR',23,[0,-.075,0])];
export class Pose{
 constructor(root=[0,.915,0]){this.local=RIG.map(qi);this.global=RIG.map(qi);this.positions=RIG.map(()=>[0,0,0]);this.root=root;this.solves=[];this.fk()}
 fk(){for(let i=0;i<RIG.length;i++){const b=RIG[i];this.global[i]=b.parent<0?this.local[i]:qm(this.global[b.parent],this.local[i]);this.positions[i]=b.parent<0?this.root:add(this.positions[b.parent],rot(b.offset,this.global[b.parent]))}return this}
 aim(j,child,worldDirection){const p=RIG[j].parent,q=fromTo(RIG[child].offset,worldDirection);this.local[j]=p<0?q:qm(conj(this.global[p]),q);this.fk()}
 limb(a,b,c,target,pole,limits){const r=twoBone(this.positions[a],target,RIG[b].length,RIG[c].length,pole,limits);this.aim(a,b,sub(r.joint,this.positions[a]));this.aim(b,c,sub(r.end,this.positions[b]));this.solves.push({...r,jointPosition:r.joint,joint:RIG[b].name});return r}
 orientWorld(j,q){const p=RIG[j].parent;this.local[j]=p<0?q:qm(conj(this.global[p]),q);this.fk()}
}
