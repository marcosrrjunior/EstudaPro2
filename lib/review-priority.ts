import {dueAt,recall,type Memory,type Retention} from './fsrs';

export type Priority={
 tier:'due'|'new'|'later';
 score:number;
 due:number|null;
 reason:string;
};
const day=86_400_000;
const unit=(n:number)=>Math.min(1,Math.max(0,n));

// The score ranks eligible items only. It is not a probability or a new due date.
export function priorityFor(m:Memory|undefined,target:Retention,now:number):Priority{
 if(!m)return {tier:'new',score:0,due:null,reason:'Primeiro contato'};
 const due=dueAt(m,target);
 if(due>now)return {tier:'later',score:0,due,reason:'Revisão antecipada'};
 const delay=now-due;
 const risk=unit(1-recall(m,now)/(target/100));
 // A one-minute relearning step should not become "days overdue" after a few minutes.
 const lateness=unit(delay/Math.max(day,due-m.at));
 const difficulty=unit((m.d-1)/9);
 const repeated=unit(m.lapses/(m.count+2));
 const recent=m.grade==='again'?1:m.grade==='hard' ? 0.5 : 0;
 const score=.4*risk+.22*lateness+.18*repeated+.12*recent+.08*difficulty;
 const days=Math.floor(delay/day);
 const reasons=[
  {weight:.4*risk,label:'Recordação abaixo da meta'},
  {weight:.22*lateness,label:days>0?days+(days===1?' dia de atraso':' dias de atraso'):'Revisão pendente'},
  {weight:m.lapses>=2 ? 0.18*repeated : 0,label:m.lapses+' esquecimentos'},
  {weight:.12*recent,label:m.grade==='again'?'Última resposta: não lembrei':'Última resposta: difícil'},
  {weight:m.d>=7 ? 0.08*difficulty : 0,label:'Dificuldade alta'}
 ];
 const top=reasons.reduce((best,r)=>r.weight>best.weight?r:best);
 return {tier:'due',due,score,reason:top.weight>.015?top.label:'Hora de revisar'};
}

// Stable ties preserve the selected source order. Compute FSRS once per item, not per comparison.
export function prioritize<T>(items:readonly T[],memory:(item:T)=>Memory|undefined,target:Retention,now:number,includeNew=true){
 const due:{item:T;priority:Priority}[]=[],fresh:T[]=[];
 for(const item of items){
  const priority=priorityFor(memory(item),target,now);
  if(priority.tier==='due')due.push({item,priority});
  else if(includeNew&&priority.tier==='new')fresh.push(item);
 }
 due.sort((a,b)=>b.priority.score-a.priority.score||a.priority.due!-b.priority.due!);
 return due.map(row=>row.item).concat(fresh);
}
