import type {State} from './types';
import type {Filter} from './domain';
/** Keep older generated plans in history without scheduling them twice. */
export function currentPlanItems(state:Pick<State,'plans'|'planItems'>,filter:Filter={}){
 const latest=new Map<string,string>();
 for(const p of [...state.plans].sort((a,b)=>b.created_at.localeCompare(a.created_at)))if(!latest.has(p.exam_id))latest.set(p.exam_id,p.id);
 const selected=new Set(state.plans.filter(p=>latest.get(p.exam_id)===p.id&&(!filter.examId||p.exam_id===filter.examId)).map(p=>p.id));
 return state.planItems.filter(i=>selected.has(i.plan_id)&&(!filter.subjectId||i.subject_id===filter.subjectId)).sort((a,b)=>a.date.localeCompare(b.date)||a.position-b.position);
}
