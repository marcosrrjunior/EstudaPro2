const day=86_400_000;
type Attempt={operation?:string;elapsed:number;result:'remembered'|'forgot';hint:boolean};
const key=(userId:string)=>'estudapro:retention:'+encodeURIComponent(userId);
export function retentionAttempts(userId:string):Attempt[]{
 try{
  const rows:unknown=JSON.parse(localStorage.getItem(key(userId))??'[]');
  return Array.isArray(rows)?rows.filter((a):a is Attempt=>a&&Number.isFinite(a.elapsed)&&a.elapsed>=day&&typeof a.hint==='boolean'&&(a.result==='remembered'||a.result==='forgot')):[];
 }catch{return [];}
}
export function recordRetention(userId:string,previous:string|null,now:number,result:Attempt['result'],hint:boolean,operation?:string){
 const elapsed=now-Date.parse(previous??'');
 if(!Number.isFinite(elapsed)||elapsed<day)return;
 try{localStorage.setItem(key(userId),JSON.stringify([...retentionAttempts(userId),{elapsed,result,hint,operation}].slice(-500)));}catch{}
}
export function retentionSummary(rows:Attempt[]){
 return [false,true].map(week=>{
  const group=rows.filter(a=>(a.elapsed>=7*day)===week);
  const unaided=group.filter(a=>!a.hint);
  const aided=group.filter(a=>a.hint);
  const score=(set:Attempt[])=>({total:set.length,recalled:set.filter(a=>a.result==='remembered').length});
  return {label:week?'7 dias ou mais':'24 h a menos de 7 dias',unaided:score(unaided),aided:score(aided)};
 });
}

export function removeRetention(userId:string,operation:string){
 try{localStorage.setItem(key(userId),JSON.stringify(retentionAttempts(userId).filter(a=>a.operation!==operation)))}catch{}
}
