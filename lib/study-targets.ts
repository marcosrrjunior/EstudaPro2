import {z} from 'zod';
import {date} from './validation';
import {dayKey,type Filter} from './domain';
import type {State,StudyTarget} from './types';

export const targetUnits={pages:'páginas',questions:'questões',topics:'assuntos',reviews:'revisões',lessons:'aulas',tasks:'tarefas'} as const;
export type TargetUnit=keyof typeof targetUnits;
export const targetSchema=z.object({
 title:z.string().trim().min(1).max(180),exam_id:z.string().uuid(),subject_id:z.string().uuid(),topic_id:z.string().uuid().nullable().default(null),
 unit:z.enum(['pages','questions','topics','reviews','lessons','tasks']),target:z.number().int().min(1).max(100000),
 start_date:date,due_date:date,notes:z.string().max(5000).default(''),
}).refine(v=>v.due_date>=v.start_date,'O prazo deve ser igual ou posterior ao início.');
export const targetProgressSchema=z.object({revision:z.number().int().min(0),operation_id:z.string().uuid(),value:z.number().int().min(0).max(100000),date,notes:z.string().max(1000).default('')});
export function targetStatus(target:StudyTarget,today:string){return target.progress>=target.target?'completed':target.due_date<today?'overdue':target.progress>0?'started':'pending'}
export function selectTargets(state:State,f:Filter={}){return state.studyTargets.filter(t=>(!f.examId||t.exam_id===f.examId)&&(!f.subjectId||t.subject_id===f.subjectId)&&(!f.from||t.due_date>=f.from)&&(!f.to||t.due_date<=f.to));}
export function targetSummary(targets:StudyTarget[],today:string){
 const completed=targets.filter(t=>t.progress>=t.target).length;
 return {total:targets.length,completed,pending:targets.length-completed,overdue:targets.filter(t=>targetStatus(t,today)==='overdue').length,
 progress:targets.length?targets.reduce((n,t)=>n+Math.min(1,t.progress/t.target),0)*100/targets.length:0};
}
export function targetActivity(state:State,targets:StudyTarget[],from:string,to:string){const ids=new Set(targets.map(t=>t.id));return state.targetEntries.filter(e=>ids.has(e.target_id)&&e.date>=from&&e.date<=to);}
export function targetToday(state:State){return dayKey(state.serverTime,state.preferences.timezone)}
