import {dueAt} from './fsrs';
import type {Flashcard} from './types';

const day=86_400_000;
export const grades=[
 {id:'again',label:'Não lembrei',time:'1 min',ms:60000},
 {id:'hard',label:'Difícil',time:'10 min',ms:600000},
 {id:'good',label:'Bom',time:'1 dia',ms:day},
 {id:'easy',label:'Fácil',time:'4 dias',ms:4*day}
] as const;
export function nextFlashcardReview(card:Pick<Flashcard,'memory'|'retention'|'grade'|'last_reviewed_at'|'last_result'|'review_count'>):number|null{
 if(card.memory)return dueAt(card.memory,card.retention);
 const last=Date.parse(card.last_reviewed_at??'');
 if(!card.review_count||!Number.isFinite(last)||!card.last_result)return null;
 const grade=grades.find(g=>g.id===card.grade);if(grade)return last+grade.ms;
 return last+(card.last_result==='forgot'?1:card.review_count===1?3:7)*day;
}
export function isFlashcardDue(card:Parameters<typeof nextFlashcardReview>[0],now:number){
 const next=nextFlashcardReview(card);
 return next!==null&&next<=now;
}
