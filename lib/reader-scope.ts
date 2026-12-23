import type {Session} from './types';

export type ReaderView='pdf'|'flashcards'|'notebooks'|'settings';
export function readerView(value:string):ReaderView{
  return value==='flashcards'||value==='notebooks'||value==='settings'?value:'pdf';
}

// A presentation boundary, not an authorization mechanism. APIs still authorize
// every record against the authenticated server identity.
export function readerSessions(sessions:Session[],filter:{examId?:string;subjectId?:string}){
  return sessions.filter(session=>session.source.startsWith('pdf:')&&session.status==='completed'
    &&(!filter.examId||session.exam_id===filter.examId)
    &&(!filter.subjectId||session.subject_id===filter.subjectId))
    .sort((a,b)=>b.started_at.localeCompare(a.started_at));
}
