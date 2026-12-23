/** Idle grace counts; time after the deadline never does. */
export const READING_LIMIT = 12 * 60 * 60 * 1000;
export type ReadingStatus = 'running' | 'idle' | 'background' | 'manual' | 'blocked' | 'limit';
export interface ReadingClock {
  id:string; elapsed:number; started:number|null; ended:number|null;
  anchor:number|null; activity:number; status:ReadingStatus;
}
export function newReadingClock(id:string):ReadingClock {
  return {id,elapsed:0,started:null,ended:null,anchor:null,activity:0,status:'manual'};
}
export function tickReading(clock:ReadingClock,now:number,idleMs:number):ReadingClock {
  if(clock.status!=='running'||clock.anchor===null)return clock;
  const deadline=idleMs>0?clock.activity+idleMs:Infinity;
  const end=Math.max(clock.anchor,Math.min(now,deadline));
  const added=Math.min(READING_LIMIT-clock.elapsed,end-clock.anchor);
  const elapsed=clock.elapsed+added;
  const status=elapsed>=READING_LIMIT?'limit':now>=deadline?'idle':'running';
  return {...clock,elapsed,ended:added>0?clock.anchor+added:clock.ended,
    anchor:status==='running'?end:null,status};
}
export function pauseReading(clock:ReadingClock,now:number,idleMs:number,status:Exclude<ReadingStatus,'running'>):ReadingClock {
  const next=tickReading(clock,now,idleMs);
  return {...next,anchor:null,status:next.elapsed>=READING_LIMIT?'limit':status};
}
export function resumeReading(clock:ReadingClock,now:number):ReadingClock {
  if(clock.elapsed>=READING_LIMIT)return {...clock,status:'limit',anchor:null};
  const start=Math.max(now,clock.ended??now);
  return {...clock,started:clock.started??start,anchor:start,activity:start,status:'running'};
}
export function readingActivity(clock:ReadingClock,now:number,idleMs:number):ReadingClock {
  const next=tickReading(clock,now,idleMs);
  return ['running','idle','background'].includes(next.status)?resumeReading(next,now):next;
}
export function restoreReading(value:string|null):ReadingClock|null {
  if(!value)return null;
  try {
    const c=JSON.parse(value) as ReadingClock;
    if(typeof c.id!=='string'||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(c.id)||!Number.isSafeInteger(c.elapsed)||c.elapsed<0||c.elapsed>READING_LIMIT)return null;
    if([c.started,c.ended].some(n=>n!==null&&(!Number.isSafeInteger(n)||Number(n)<0||Number(n)>8640000000000000)))return null;
    if(c.elapsed>0&&(!Number.isFinite(c.started)||!Number.isFinite(c.ended)||c.started===null||c.ended===null||c.ended-c.started<c.elapsed))return null;
    return {...newReadingClock(c.id),elapsed:c.elapsed,started:c.started,ended:c.ended};
  } catch {return null;}
}
export function readingTime(ms:number):string {
  const s=Math.floor(ms/1000);
  return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');
}

export function readingKey(user:string,pdf:string){
  return `estudapro:pdf-reading:${user}:${pdf}`;
}

// A session has a safety limit; the document total spans multiple sessions.
export function readingSnapshot(previous:number,clock:ReadingClock){
  return {version:2,total:previous+clock.elapsed,manual:clock.status==='manual'};
}
export function readDocumentTime(value:string|null){
  const empty={total:0,manual:false};
  if(!value)return empty;
  try{
    const data=JSON.parse(value);
    if(data.version===2&&Number.isSafeInteger(data.total)&&data.total>=0)
      return {total:Number(data.total),manual:data.manual===true};
    const legacy=restoreReading(value);
    if(legacy)return {total:legacy.elapsed,manual:data.status==='manual'&&legacy.elapsed>0};
  }catch{ /* Invalid local record. */ }
  return empty;
}

/** Inspection pauses active time without recording a manual stop on disk. */
export function inspectClock(clock:ReadingClock,now:number,idleMs:number){
 const current=tickReading(clock,now,idleMs);
 return current.status==='running'?pauseReading(current,now,idleMs,'background'):current;
}
