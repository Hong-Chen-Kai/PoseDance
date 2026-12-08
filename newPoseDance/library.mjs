export const LIBRARY='https://imuse.ncnu.edu.tw/Midi-library/api';
export function youtubeId(raw){try{let u=new URL(raw);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return null;const h=u.hostname.replace(/^www\./,'');let id=h==='youtu.be'?u.pathname.slice(1).split('/')[0]:['youtube.com','m.youtube.com','youtube-nocookie.com'].includes(h)?u.searchParams.get('v')||u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1]:null;return/^[\w-]{11}$/.test(id??'')?id:null}catch{return/^[\w-]{11}$/.test(raw??'')?raw:null}}
export function itemVideo(item){return youtubeId(item.youtubeVideoId)||youtubeId(item.youtubeUrl)||youtubeId(item.description?.match(/https?:\/\/(?:www\.)?(?:youtu\.be|youtube\.com)\/[^\s<>]+/)?.[0])}
export function validBPM(v){const n=typeof v==='number'?v:typeof v==='string'&&v.trim()?Number(v):NaN;return Number.isFinite(n)&&n>=60&&n<=130?n:null}
export class Library{
 async request(path,signal){const r=await fetch(LIBRARY+path,{signal});if(!r.ok)throw Error('曲庫HTTP '+r.status);return r.json()}
 categories(signal){return this.request('/categories',signal)}
 search({q='',category='',page=1}={},signal){return this.request('/midis?'+new URLSearchParams({q,category,page,limit:12,sort:'uploaded_at',order:'desc'}),signal)}
}
export function suppliedBPM(v){return typeof v==='number'&&Number.isFinite(v)?v:typeof v==='string'&&v.trim()&&Number.isFinite(Number(v))?Number(v):null}
