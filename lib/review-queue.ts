import type {Review} from './types';
import type {Filter} from './domain';
export function reviewQueue(reviews:Review[],filter:Filter,today:string){
 const rows=reviews.filter(r=>(!filter.examId||r.exam_id===filter.examId)&&(!filter.subjectId||r.subject_id===filter.subjectId)&&(!filter.from||r.due_date>=filter.from)&&(!filter.to||r.due_date<=filter.to));
 const pending=rows.filter(r=>r.status==='pending').sort((a,b)=>a.due_date.localeCompare(b.due_date)||a.id.localeCompare(b.id));
 return {ready:pending.filter(r=>r.due_date<=today),future:pending.filter(r=>r.due_date>today),completed:rows.filter(r=>r.status!=='pending').sort((a,b)=>b.due_date.localeCompare(a.due_date))};
}
