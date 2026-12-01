import {decodeChunk} from './e455870ebb113ec863443bc5a044b02a.mjs?v=1201-bcaef61d9e94';
let sequence=null;
self.onmessage=async({data})=>{if(data.type==='init'){sequence={manifest:data.manifest};self.postMessage({type:'ready'});return;}if(data.type!=='decode')return;const {id,index,buffer}=data,t=performance.now();try{await decodeChunk(sequence,index,buffer);self.postMessage({type:'decoded',id,index,buffer,validationWallMs:performance.now()-t},[buffer]);}catch(e){self.postMessage({type:'error',id,index,error:e.message,validationWallMs:performance.now()-t});}};
