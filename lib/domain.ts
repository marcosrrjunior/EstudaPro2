import type { State, Session, Subject, Topic, Preferences, PlanItem } from './types';
export function dayKey(value:string|number|Date=Date.now(),timezone='America/Fortaleza'):string {
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));
 return `${parts.find(p=>p.type==='year')!.value}-${parts.find(p=>p.type==='month')!.value}-${parts.find(p=>p.type==='day')!.value}`;
}
export function addDays(date:string,days:number):string {const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
export function weekStart(date:string):string {const d=new Date(date+'T12:00:00Z');return addDays(date,-((d.getUTCDay()+6)%7))}
export function netElapsed(session:Pick<Session,'status'|'elapsed_ms'|'active_since'>,now=Date.now()):number {return session.elapsed_ms+(session.status==='running'&&session.active_since!==null?Math.max(0,now-session.active_since):0)}
export function percent(n:number,d:number):number|null{return d>0?100*n/d:null}
export function formatHours(ms:number):string {const m=Math.floor(ms/60000);return `${Math.floor(m/60)}h ${String(m%60).padStart(2,'0')}min`}
export function clock(ms:number):string {const s=Math.max(0,Math.floor(ms/1000));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(v=>String(v).padStart(2,'0')).join(':')}
export function isOverlap(aStart:string,aEnd:string,bStart:string,bEnd:string):boolean {return Date.parse(aStart)<Date.parse(bEnd)&&Date.parse(bStart)<Date.parse(aEnd)}
export type Filter={examId?:string;subjectId?:string;activity?:string;from?:string;to?:string};
export function selectSessions(state:State,f:Filter={}):Session[]{return state.sessions.filter(s=>s.status==='completed'&&(!f.examId||s.exam_id===f.examId)&&(!f.subjectId||s.subject_id===f.subjectId)&&(!f.activity||s.activity===f.activity)&&(!f.from||dayKey(s.started_at,state.preferences.timezone)>=f.from)&&(!f.to||dayKey(s.started_at,state.preferences.timezone)<=f.to))}
export function topicProgress(topic:Topic,state:State):'new'|'started'|'studied'|'review'|'consolidated' {
 const evidence=state.sessions.filter(s=>s.topic_id===topic.id&&s.status==='completed'&&s.elapsed_ms>0);
 if(!evidence.length)return 'new';
 const active=state.reviewEvents.filter(e=>e.topic_id===topic.id&&e.method!=='passive'&&e.recalled===1&&e.rating>=3);
 const independentDays=new Set(active.map(e=>e.date));
 if(evidence.some(s=>s.content_completed===1)&&independentDays.size>=2)return 'consolidated';
 if(evidence.some(s=>s.content_completed===1))return state.reviews.some(r=>r.topic_id===topic.id&&r.status==='pending')?'review':'studied';
 return 'started';
}
export function coverage(state:State,examId?:string,subjectId?:string){
 const links=new Set(state.examTopics.filter(x=>!examId||x.exam_id===examId).map(x=>x.topic_id));
 const parents=new Set(state.topics.filter(t=>t.parent_id).map(t=>t.parent_id));
 const topics=state.topics.filter(t=>(!examId||links.has(t.id))&&(!subjectId||t.subject_id===subjectId)&&!parents.has(t.id));
 const sum=(pred:(s:string)=>boolean)=>topics.reduce((v,t)=>v+(pred(topicProgress(t,state))?t.weight:0),0);
 const total=topics.reduce((v,t)=>v+t.weight,0);
 return {total:topics.length,started:percent(sum(s=>s!=='new'),total),studied:percent(sum(s=>['studied','review','consolidated'].includes(s)),total),consolidated:percent(sum(s=>s==='consolidated'),total)};
}
export function dashboard(state:State,f:Filter={},now=Date.now()){
 const today=dayKey(now,state.preferences.timezone),week=weekStart(today),month=today.slice(0,7)+'-01';
 const rows=selectSessions(state,f),sum=(from:string,to=today)=>rows.filter(s=>{const d=dayKey(s.started_at,state.preferences.timezone);return d>=from&&d<=to}).reduce((v,s)=>v+s.elapsed_ms,0);
 const qs=state.questions.filter(q=>(!f.examId||q.exam_id===f.examId)&&(!f.subjectId||q.subject_id===f.subjectId)&&(!f.activity||f.activity==='questions')&&(!f.from||q.date>=f.from)&&(!f.to||q.date<=f.to));
 const total=qs.reduce((a,q)=>a+q.total,0),correct=qs.reduce((a,q)=>a+q.correct,0);
 const days=new Set(rows.map(s=>dayKey(s.started_at,state.preferences.timezone)));let streak=0,cur=days.has(today)?today:addDays(today,-1);while(days.has(cur)){streak++;cur=addDays(cur,-1)}
 const reviews=state.reviews.filter(r=>r.status==='pending'&&(!f.examId||r.exam_id===f.examId)&&(!f.subjectId||r.subject_id===f.subjectId)&&(!f.activity||f.activity==='review')&&(!f.from||r.due_date>=f.from)&&(!f.to||r.due_date<=f.to));
 return {today:sum(today),week:sum(week),month:sum(month),period:rows.reduce((v,s)=>v+s.elapsed_ms,0),total,correct,accuracy:percent(correct,total),streak,pending:reviews.filter(r=>r.due_date<=today).length,coverage:coverage(state,f.examId,f.subjectId),rows};
}
export function priority(subject:Subject,state:State,examId?:string,now=Date.now()){
 const today=dayKey(now,state.preferences.timezone);
 const q=state.questions.filter(q=>q.subject_id===subject.id&&(!examId||q.exam_id===examId)),total=q.reduce((a,q)=>a+q.total,0),correct=q.reduce((a,q)=>a+q.correct,0);
 const links=state.examSubjects.filter(x=>!examId||x.exam_id===examId),link=links.find(x=>x.subject_id===subject.id);
 const maxWeight=Math.max(1,...links.map(x=>x.weight));
 const overdue=state.reviews.filter(r=>r.subject_id===subject.id&&r.status==='pending'&&r.due_date<today&&(!examId||r.exam_id===examId));
 const oldest=overdue.reduce((m,r)=>Math.max(m,(Date.parse(today)-Date.parse(r.due_date))/86400000),0);
 const cov=coverage(state,examId,subject.id),exam=state.exams.find(e=>e.id===examId);
 const days=exam?.exam_date?(Date.parse(exam.exam_date)-Date.parse(today))/86400000:null;
 const parts:[number|null,number,number,number|null,number|null]=[total>=10?1-correct/total:null,(link?.weight??1)/maxWeight,Math.min(1,oldest/30),cov.studied===null?null:1-cov.studied/100,days===null?null:Math.max(0,Math.min(1,1-days/180))];
 const weights=state.preferences.priority_weights;let weighted=0,available=0;parts.forEach((v,i)=>{if(v!==null){weighted+=v*weights[i];available+=weights[i]}});
 return {subject,total,accuracy:percent(correct,total),parts,score:available?100*weighted/available:0,overdue:overdue.length,coverage:cov,hasPerformance:total>=10};
}
export function nextReview(rating:number,recalled:boolean,index:number,intervals:number[]){const next=!recalled||rating<3?0:Math.min(intervals.length-1,index+1);return {index:next,days:intervals[next]}}
export function mockScore(correct:number,wrong:number,blank:number,rule:{correct_points:number;wrong_points:number;blank_points:number}){return correct*rule.correct_points+wrong*rule.wrong_points+blank*rule.blank_points}
export function allocateBlocks(items:{id:string;score:number;min:number;max:number}[],available:number):{id:string;minutes:number}[]{
 if(!items.length||available<=0)return [];
 if(items.some(i=>i.min>i.max)||items.reduce((n,i)=>n+i.min,0)>available)throw new Error('A disponibilidade é menor que a soma dos mínimos por disciplina. Reduza os mínimos ou aumente a disponibilidade.');
 const allocations=items.map(i=>({id:i.id,minutes:i.min}));let left=Math.floor(available-items.reduce((n,i)=>n+i.min,0));
 while(left>0){let choice=-1,best=-Infinity;items.forEach((i,n)=>{if(allocations[n].minutes<i.max){const s=Math.max(1,i.score)/(allocations[n].minutes+1);if(s>best){best=s;choice=n}}});if(choice<0)break;allocations[choice].minutes++;left--}
 return allocations;
}
export function scheduleBlocks(blocks:{id:string;minutes:number}[],start:string,p:Preferences){
 const chunks:{subject_id:string;minutes:number;date:string;activity:string}[]=[];let date=start,remaining=Math.round(p.daily_hours*60);
 const getDay=(d:string)=>new Date(d+'T12:00:00Z').getUTCDay();
 const nextDate=()=>{for(let i=0;i<366;i++){if(p.study_days.includes(getDay(date)))return;date=addDays(date,1)}throw new Error('Selecione dias de estudo.')};
 nextDate();for(const b of blocks){let minutes=b.minutes;while(minutes>0){if(remaining<=0){date=addDays(date,1);remaining=Math.round(p.daily_hours*60);nextDate()}const n=Math.min(60,minutes,remaining);chunks.push({subject_id:b.id,minutes:n,date,activity:'theory'});minutes-=n;remaining-=n}}
 return chunks;
}
export function replanItems(items:PlanItem[],start:string,p:Preferences){
 const occupied=new Map<string,number>();items.filter(x=>x.status==='pending'&&x.date>=start).forEach(x=>occupied.set(x.date,(occupied.get(x.date)??0)+x.minutes));
 const late=items.filter(x=>x.status==='pending'&&x.date<start);let date=start;
 return late.map(i=>{for(let guard=0;guard<3660;guard++){const weekday=new Date(date+'T12:00:00Z').getUTCDay();if(p.study_days.includes(weekday)&&(occupied.get(date)??0)+i.minutes<=p.daily_hours*60){occupied.set(date,(occupied.get(date)??0)+i.minutes);return {...i,date}}date=addDays(date,1)}throw new Error('Os blocos atrasados excedem a disponibilidade diária. Ajuste a duração dos blocos antes de reagendar.')});
}
export function escapeCsv(value:unknown):string {let s=String(value??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
export function csv(rows:Record<string,unknown>[]):string{if(!rows.length)return '';const keys=Object.keys(rows[0]);return '\uFEFF'+[keys.map(escapeCsv).join(';'),...rows.map(r=>keys.map(k=>escapeCsv(r[k])).join(';'))].join('\r\n')}
export function parseCsv(text:string):string[][] {if(text.length>2_000_000)throw new Error('O limite é 2 MB.');const delimiter=text.split('\n')[0].includes(';')?';':',';const rows:string[][]=[];let row:string[]=[],field='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}else if(c===delimiter&&!quoted){row.push(field.trim());field=''}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field.trim());if(row.some(Boolean))rows.push(row);row=[];field=''}else field+=c}if(quoted)throw new Error('CSV com aspas não fechadas.');row.push(field.trim());if(row.some(Boolean))rows.push(row);if(rows.length>1001)throw new Error('Importe até 1.000 linhas por vez.');return rows}
