export type Activity='theory'|'review'|'questions'|'law'|'cases'|'mock'|'other';
export type Method='cycle'|'weekly'|'sequential'|'hybrid';
export interface Exam {id:string;name:string;role:string;area:string;board:string;exam_date:string|null;start_date:string|null;is_primary:number}
export interface Subject {id:string;name:string;color:string;difficulty:number;knowledge:number}
export interface ExamSubject {id:string;exam_id:string;subject_id:string;weight:number;min_minutes:number;max_minutes:number}
export interface Topic {id:string;subject_id:string;parent_id:string|null;name:string;description:string;weight:number;difficulty:number;notes:string;material_url:string}
export interface ExamTopic {id:string;exam_id:string;topic_id:string}
export interface Session {id:string;exam_id:string;subject_id:string;topic_id:string|null;plan_item_id:string|null;activity:Activity;status:'running'|'paused'|'completed'|'cancelled';started_at:string;ended_at:string|null;active_since:number|null;elapsed_ms:number;revision:number;notes:string;difficulty:number;focus:number;content_completed:number;source:string;updated_at:string}
export interface QuestionSession {id:string;exam_id:string;subject_id:string;topic_id:string|null;date:string;board:string;total:number;correct:number;wrong:number;blank:number;seconds:number;source:string;difficulty:number;notes:string}
export interface Review {id:string;exam_id:string;subject_id:string;topic_id:string;due_date:string;interval_index:number;status:string;method:string}
export interface ReviewEvent {id:string;review_id:string;topic_id:string;date:string;rating:number;recalled:number;method:string;minutes:number}
export interface Plan {id:string;exam_id:string;name:string;method:Method;start_date:string;created_at:string}
export interface PlanItem {id:string;plan_id:string;subject_id:string;topic_id:string|null;date:string;original_date:string;minutes:number;activity:Activity;status:string;position:number}
export interface Mock {id:string;exam_id:string;name:string;date:string;board:string;correct_points:number;wrong_points:number;blank_points:number;seconds:number}
export interface MockResult {id:string;mock_id:string;subject_id:string;correct:number;wrong:number;blank:number}
export interface Goal {id:string;exam_id:string|null;subject_id:string|null;metric:string;period:string;target:number}
export interface AuditLog {id:string;entity:string;entity_id:string;action:string;before_data:string|null;after_data:string|null;created_at:string}
export interface StudyTarget {id:string;exam_id:string;subject_id:string;topic_id:string|null;title:string;unit:import('./study-targets').TargetUnit;target:number;progress:number;start_date:string;due_date:string;notes:string;revision:number;completed_at:string|null;created_at:string;updated_at:string}
export interface TargetEntry {id:string;target_id:string;date:string;previous_value:number;value:number;notes:string;created_at:string}
export interface Preferences {study_mode:'hours'|'targets';weekly_hours:number;monthly_hours:number;weekly_questions:number;daily_hours:number;study_days:number[];method:Method;review_minutes:number;intervals:number[];priority_weights:number[];timezone:string;pomodoro_minutes:number;break_minutes:number;onboarding_done:number}
export interface Flashcard {memory?:import('./fsrs').Memory;retention?:import('./fsrs').Retention;id:string;pdf_id:string|null;annotation_id:string|null;origin_pdf_id:string;origin_annotation_id:string;source_revision:number;source_title:string;source_page:number;source_kind:'highlight'|'text'|'ink'|'import';source_text:string;subject_id:string|null;front:string;back:string;revision:number;review_count:number;last_reviewed_at:string|null;grade?:'again'|'hard'|'good'|'easy'|null;last_result:'remembered'|'forgot'|null;created_at:string;updated_at:string}
export interface State {learning?:{retention:import('./fsrs').Retention;options:Partial<import('./practice').Options>;marks:Record<string,import('./fsrs').Memory>};flashcards:Flashcard[];studyTargets:StudyTarget[];targetEntries:TargetEntry[];exams:Exam[];subjects:Subject[];examSubjects:ExamSubject[];topics:Topic[];examTopics:ExamTopic[];sessions:Session[];questions:QuestionSession[];reviews:Review[];reviewEvents:ReviewEvent[];plans:Plan[];planItems:PlanItem[];mocks:Mock[];mockResults:MockResult[];goals:Goal[];auditLogs:AuditLog[];preferences:Preferences;serverTime:number}
export const activityLabels:Record<Activity,string>={theory:'Teoria',review:'Revisão',questions:'Questões',law:'Lei seca',cases:'Jurisprudência',mock:'Simulado',other:'Outro'};
export const methodLabels:Record<Method,string>={cycle:'Ciclo de estudos',weekly:'Cronograma semanal por blocos',sequential:'Sequencial com revisões',hybrid:'Planejamento híbrido'};
export const colors=['#2d65e8','#8264d7','#16a18d','#e89139','#df6697','#546b85'];

export type ReaderState = Pick<State,'flashcards'|'subjects'|'learning'|'preferences'|'serverTime'>;
