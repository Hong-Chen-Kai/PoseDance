import{clamp,mod,lift,axis,rot,add}from'./math.mjs';
export const SEAT=Object.freeze({height:.45,pelvisHeight:.54,pelvisSupportOffset:.09,centerZ:-.12,width:.56,depth:.48,footZ:Math.sqrt(.43**2-.005**2)-.12});
export const SEATED_LOWER={seatGroove:'坐姿雙腳律動',seatToe:'交替腳尖點地',seatMarch:'坐姿交替抬腳',seatExtend:'交替膝部伸展'};
export function seatedFootwork(name,b,a){const u=mod(b,1),v=clamp((u-.18)/.64,0,1),h=lift(v),side=Math.floor(mod(b,8))%2,feet=[[.12,.075,SEAT.footZ],[-.12,.075,SEAT.footZ]],orientations=[[0,0,0,1],[0,0,0,1]],moving=[false,false],states=['STANCE','STANCE'];if(name==='seatMarch'){feet[side][1]+=.06*a*h;feet[side][2]-=.015*a*h;moving[side]=v>0&&v<1;states[side]=moving[side]?'SWING':'STANCE'}
 if(name==='seatExtend'){const theta=.52*a*h;feet[side][1]+=.43*(1-Math.cos(theta));feet[side][2]+=.43*Math.sin(theta);moving[side]=v>0&&v<1;states[side]=moving[side]?'SWING':'STANCE'}
 if(name==='seatToe'){const theta=.22*a*h,q=axis([1,0,0],theta),toeAnchor=[feet[side][0],0,SEAT.footZ+.15],offset=rot([0,-.075,.15],q);feet[side]=toeAnchor.map((x,i)=>x-offset[i]);orientations[side]=q;states[side]=v>0&&v<1?'TOE_SUPPORT':'STANCE'}
 return{feet,orientations,moving,states,hip:[0,SEAT.pelvisHeight,SEAT.centerZ],phase:states.includes('SWING')?'swing':states.includes('TOE_SUPPORT')?'toe-support':'double-support',swingSide:name==='seatGroove'?-1:side,seat:{...SEAT},lift:h,beatFraction:u}}
