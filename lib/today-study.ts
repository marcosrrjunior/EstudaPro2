import type {State} from './types';
import type {Filter} from './domain';
import type {PdfDocument} from './pdf-types';

/** Today's actions use the selected exam/subject, independently of report date filters. */
export function todayStudy(state:State,filter:Filter,today:string){
 const matches=(exam:string,subject:string)=>(!filter.examId||filter.examId===exam)&&(!filter.subjectId||filter.subjectId===subject);
 const latestPlans=new Map<string,string>();
 for(const plan of [...state.plans].sort((a,b)=>b.created_at.localeCompare(a.created_at))){if(!latestPlans.has(plan.exam_id))latestPlans.set(plan.exam_id,plan.id);}
 const plan=state.planItems.filter(item=>item.status==='pending'&&state.plans.some(plan=>plan.id===item.plan_id&&latestPlans.get(plan.exam_id)===plan.id&&matches(plan.exam_id,item.subject_id))).sort((a,b)=>a.date.localeCompare(b.date)||a.position-b.position)[0];
 const target=state.studyTargets.filter(item=>!item.completed_at&&item.progress<item.target&&matches(item.exam_id,item.subject_id)).sort((a,b)=>a.due_date.localeCompare(b.due_date))[0];
 const reviews=state.reviews.filter(item=>item.status==='pending'&&item.due_date<=today&&matches(item.exam_id,item.subject_id));
 const session=state.sessions.find(item=>item.status==='running'||item.status==='paused');
 return {plan,target,reviews,session};
}
export function resumablePdf(documents:PdfDocument[],state:Pick<State,'examSubjects'>,filter:Filter){
 return documents.filter(doc=>doc.total_pages>0&&(!filter.subjectId||doc.subject_id===filter.subjectId)&&(!filter.examId||state.examSubjects.some(link=>link.exam_id===filter.examId&&link.subject_id===doc.subject_id))).sort((a,b)=>b.updated_at.localeCompare(a.updated_at))[0];
}
