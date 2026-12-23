import { sql } from 'drizzle-orm';
import { sqliteTable, text, integer, real, index, uniqueIndex, check } from 'drizzle-orm/sqlite-core';
const id = () => text('id').primaryKey();
const owner = () => text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' });
const created = () => text('created_at').notNull();
export const users = sqliteTable('users', { id: id(), created_at: created() });
export const pdfDocuments = sqliteTable('pdf_documents', {
  id: id(), user_id: owner(), title: text('title').notNull(), original_name: text('original_name').notNull(),
  storage_key: text('storage_key').notNull(), sha256: text('sha256').notNull(), bytes: integer('bytes').notNull(),
  subject_id: text('subject_id').references(() => subjects.id, {onDelete:'set null'}),
  current_page: integer('current_page').notNull().default(1), total_pages: integer('total_pages').notNull().default(0),
  revision: integer('revision').notNull().default(0), created_at: created(), updated_at: text('updated_at').notNull(),
}, t => [index('pdf_owner_updated').on(t.user_id,t.updated_at), uniqueIndex('pdf_storage_key').on(t.storage_key),
  check('pdf_bytes',sql`${t.bytes}>0 AND ${t.bytes}<=20971520`),
  check('pdf_pages',sql`${t.current_page}>=1 AND ${t.total_pages}>=0 AND (${t.total_pages}=0 OR ${t.current_page}<=${t.total_pages})`)]);
export const pdfAnnotations = sqliteTable('pdf_annotations', {
  id:id(),user_id:owner(),pdf_id:text('pdf_id').notNull().references(()=>pdfDocuments.id,{onDelete:'cascade'}),
  page:integer('page').notNull(),kind:text('kind').notNull(),data:text('data').notNull(),
  revision:integer('revision').notNull().default(0),created_at:created(),updated_at:text('updated_at').notNull(),
},t=>[index('pdf_annotation_owner_document').on(t.user_id,t.pdf_id,t.id),check('pdf_annotation_page',sql`${t.page}>=1 AND ${t.page}<=100000`),check('pdf_annotation_kind',sql`${t.kind} IN ('highlight','text','ink')`)]);
export const preferences = sqliteTable('user_preferences', {
  user_id: text('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  study_mode:text('study_mode').notNull().default('hours'),
  weekly_hours: real('weekly_hours').notNull().default(20), monthly_hours: real('monthly_hours').notNull().default(80),
  weekly_questions: integer('weekly_questions').notNull().default(100), daily_hours: real('daily_hours').notNull().default(4),
  study_days: text('study_days').notNull().default('[1,2,3,4,5]'), method: text('method').notNull().default('cycle'),
  review_minutes: integer('review_minutes').notNull().default(30), intervals: text('intervals').notNull().default('[1,7,15,30,60]'),
  priority_weights: text('priority_weights').notNull().default('[30,25,20,15,10]'), timezone: text('timezone').notNull().default('America/Fortaleza'),
  pomodoro_minutes: integer('pomodoro_minutes').notNull().default(25), break_minutes: integer('break_minutes').notNull().default(5),
  onboarding_done: integer('onboarding_done').notNull().default(0), updated_at: text('updated_at').notNull(),
});
export const exams = sqliteTable('exams', { id: id(), user_id: owner(), name: text('name').notNull(), role: text('role').notNull().default(''), area: text('area').notNull().default(''), board: text('board').notNull().default(''), exam_date: text('exam_date'), start_date: text('start_date'), is_primary: integer('is_primary').notNull().default(0), created_at: created() }, t => [index('exams_owner').on(t.user_id),uniqueIndex('one_primary_exam').on(t.user_id).where(sql`${t.is_primary}=1`)]);
export const subjects = sqliteTable('subjects', { id: id(), user_id: owner(), name: text('name').notNull(), color: text('color').notNull().default('#2d65e8'), difficulty: integer('difficulty').notNull().default(3), knowledge: integer('knowledge').notNull().default(0), created_at: created() }, t => [uniqueIndex('subject_name_owner').on(t.user_id,t.name)]);
export const examSubjects = sqliteTable('exam_subjects', { id: id(), user_id: owner(), exam_id: text('exam_id').notNull().references(() => exams.id,{onDelete:'cascade'}), subject_id: text('subject_id').notNull().references(() => subjects.id,{onDelete:'restrict'}), weight: real('weight').notNull().default(1), min_minutes: integer('min_minutes').notNull().default(30), max_minutes: integer('max_minutes').notNull().default(240) }, t => [uniqueIndex('exam_subject_once').on(t.exam_id,t.subject_id)]);
export const topics = sqliteTable('topics', { id: id(), user_id: owner(), subject_id: text('subject_id').notNull().references(() => subjects.id,{onDelete:'restrict'}), parent_id: text('parent_id'), name: text('name').notNull(), description: text('description').notNull().default(''), weight: real('weight').notNull().default(1), difficulty: integer('difficulty').notNull().default(3), notes: text('notes').notNull().default(''), material_url: text('material_url').notNull().default(''), created_at: created() }, t => [index('topic_owner_subject').on(t.user_id,t.subject_id)]);
export const subtopics = sqliteTable('subtopics', { id:id(),user_id:owner(),topic_id:text('topic_id').notNull().references(() => topics.id,{onDelete:'cascade'}),name:text('name').notNull() });
export const examTopics = sqliteTable('exam_topics', { id:id(),user_id:owner(),exam_id:text('exam_id').notNull().references(() => exams.id,{onDelete:'cascade'}),topic_id:text('topic_id').notNull().references(() => topics.id,{onDelete:'restrict'}) },t=>[uniqueIndex('exam_topic_once').on(t.exam_id,t.topic_id)]);
export const plans = sqliteTable('study_plans', { id:id(),user_id:owner(),exam_id:text('exam_id').notNull().references(() => exams.id,{onDelete:'restrict'}),name:text('name').notNull(),method:text('method').notNull(),start_date:text('start_date').notNull(),created_at:created() });
export const planItems = sqliteTable('study_plan_items', { id:id(),user_id:owner(),plan_id:text('plan_id').notNull().references(() => plans.id,{onDelete:'cascade'}),subject_id:text('subject_id').notNull().references(() => subjects.id,{onDelete:'restrict'}),topic_id:text('topic_id').references(() => topics.id,{onDelete:'restrict'}),date:text('date').notNull(),original_date:text('original_date').notNull(),minutes:integer('minutes').notNull(),activity:text('activity').notNull().default('theory'),status:text('status').notNull().default('pending'),position:integer('position').notNull().default(0) },t=>[index('plan_owner_date').on(t.user_id,t.date)]);
export const sessions = sqliteTable('study_sessions', { id:id(),user_id:owner(),exam_id:text('exam_id').notNull().references(() => exams.id,{onDelete:'restrict'}),subject_id:text('subject_id').notNull().references(() => subjects.id,{onDelete:'restrict'}),topic_id:text('topic_id').references(() => topics.id,{onDelete:'restrict'}),plan_item_id:text('plan_item_id').references(() => planItems.id,{onDelete:'set null'}),activity:text('activity').notNull(),status:text('status').notNull(),started_at:text('started_at').notNull(),ended_at:text('ended_at'),active_since:integer('active_since'),elapsed_ms:integer('elapsed_ms').notNull().default(0),revision:integer('revision').notNull().default(0),operation_id:text('operation_id').notNull().default(''),notes:text('notes').notNull().default(''),difficulty:integer('difficulty').notNull().default(3),focus:integer('focus').notNull().default(3),content_completed:integer('content_completed').notNull().default(0),source:text('source').notNull().default('timer'),updated_at:text('updated_at').notNull(),created_at:created() },t=>[index('session_owner_dates').on(t.user_id,t.started_at),uniqueIndex('one_active_session').on(t.user_id).where(sql`${t.status} IN ('running','paused')`),check('valid_elapsed',sql`${t.elapsed_ms}>=0 AND ${t.elapsed_ms}<=43200000`),check('valid_session_status',sql`${t.status} IN ('running','paused','completed','cancelled')`)]);
export const pauses = sqliteTable('study_session_pauses',{id:id(),user_id:owner(),session_id:text('session_id').notNull().references(()=>sessions.id,{onDelete:'cascade'}),started_at:text('started_at').notNull(),ended_at:text('ended_at')});
export const questions = sqliteTable('question_sessions',{id:id(),user_id:owner(),exam_id:text('exam_id').notNull().references(()=>exams.id,{onDelete:'restrict'}),subject_id:text('subject_id').notNull().references(()=>subjects.id,{onDelete:'restrict'}),topic_id:text('topic_id').references(()=>topics.id,{onDelete:'restrict'}),date:text('date').notNull(),board:text('board').notNull().default(''),total:integer('total').notNull(),correct:integer('correct').notNull(),wrong:integer('wrong').notNull(),blank:integer('blank').notNull().default(0),seconds:integer('seconds').notNull().default(0),source:text('source').notNull().default(''),difficulty:integer('difficulty').notNull().default(3),notes:text('notes').notNull().default(''),created_at:created()},t=>[index('question_owner_date').on(t.user_id,t.date),check('question_sum',sql`${t.total}>0 AND ${t.correct}>=0 AND ${t.wrong}>=0 AND ${t.blank}>=0 AND ${t.correct}+${t.wrong}+${t.blank}=${t.total}`)]);
export const attempts=sqliteTable('question_attempts',{id:id(),user_id:owner(),session_id:text('session_id').notNull().references(()=>questions.id,{onDelete:'cascade'}),reference:text('reference').notNull(),result:text('result').notNull(),notes:text('notes').notNull().default('')});
export const mocks=sqliteTable('mock_exams',{id:id(),user_id:owner(),exam_id:text('exam_id').notNull().references(()=>exams.id,{onDelete:'restrict'}),name:text('name').notNull(),date:text('date').notNull(),board:text('board').notNull().default(''),correct_points:real('correct_points').notNull().default(1),wrong_points:real('wrong_points').notNull().default(0),blank_points:real('blank_points').notNull().default(0),seconds:integer('seconds').notNull().default(0),created_at:created()});
export const mockResults=sqliteTable('mock_exam_results',{id:id(),user_id:owner(),mock_id:text('mock_id').notNull().references(()=>mocks.id,{onDelete:'cascade'}),subject_id:text('subject_id').notNull().references(()=>subjects.id,{onDelete:'restrict'}),correct:integer('correct').notNull(),wrong:integer('wrong').notNull(),blank:integer('blank').notNull().default(0)},t=>[check('valid_mock_counts',sql`${t.correct}>=0 AND ${t.wrong}>=0 AND ${t.blank}>=0`)]);
export const reviews=sqliteTable('review_schedules',{id:id(),user_id:owner(),exam_id:text('exam_id').notNull().references(()=>exams.id,{onDelete:'restrict'}),subject_id:text('subject_id').notNull().references(()=>subjects.id,{onDelete:'restrict'}),topic_id:text('topic_id').notNull().references(()=>topics.id,{onDelete:'restrict'}),due_date:text('due_date').notNull(),interval_index:integer('interval_index').notNull().default(0),status:text('status').notNull().default('pending'),method:text('method').notNull().default('active'),created_at:created()},t=>[uniqueIndex('one_pending_review').on(t.user_id,t.topic_id).where(sql`${t.status}='pending'`)]);
export const reviewEvents=sqliteTable('review_events',{id:id(),user_id:owner(),review_id:text('review_id').notNull().references(()=>reviews.id,{onDelete:'cascade'}),topic_id:text('topic_id').notNull().references(()=>topics.id,{onDelete:'restrict'}),date:text('date').notNull(),rating:integer('rating').notNull(),recalled:integer('recalled').notNull(),method:text('method').notNull(),minutes:integer('minutes').notNull().default(0)});
export const goals=sqliteTable('study_goals',{id:id(),user_id:owner(),exam_id:text('exam_id').references(()=>exams.id,{onDelete:'cascade'}),subject_id:text('subject_id').references(()=>subjects.id,{onDelete:'cascade'}),metric:text('metric').notNull(),period:text('period').notNull(),target:real('target').notNull(),created_at:created()});
export const snapshots=sqliteTable('performance_snapshots',{id:id(),user_id:owner(),date:text('date').notNull(),data:text('data').notNull()});
export const recommendations=sqliteTable('recommendations',{id:id(),user_id:owner(),subject_id:text('subject_id').references(()=>subjects.id,{onDelete:'cascade'}),date:text('date').notNull(),explanation:text('explanation').notNull(),score:real('score').notNull()});
export const auditLogs=sqliteTable('audit_logs',{id:id(),user_id:owner(),entity:text('entity').notNull(),entity_id:text('entity_id').notNull(),action:text('action').notNull(),before_data:text('before_data'),after_data:text('after_data'),created_at:created()},t=>[index('audit_owner_date').on(t.user_id,t.created_at)]);

export const studyTargets=sqliteTable('study_targets',{
 id:id(),user_id:owner(),exam_id:text('exam_id').notNull().references(()=>exams.id,{onDelete:'restrict'}),subject_id:text('subject_id').notNull().references(()=>subjects.id,{onDelete:'restrict'}),topic_id:text('topic_id').references(()=>topics.id,{onDelete:'restrict'}),
 title:text('title').notNull(),unit:text('unit').notNull(),target:integer('target').notNull(),progress:integer('progress').notNull().default(0),start_date:text('start_date').notNull(),due_date:text('due_date').notNull(),notes:text('notes').notNull().default(''),revision:integer('revision').notNull().default(0),completed_at:text('completed_at'),created_at:created(),updated_at:text('updated_at').notNull(),
},t=>[index('target_owner_due').on(t.user_id,t.due_date),check('target_counts',sql`${t.target}>=1 AND ${t.target}<=100000 AND ${t.progress}>=0 AND ${t.progress}<=100000`),check('target_dates',sql`${t.due_date}>=${t.start_date}`),check('target_unit',sql`${t.unit} IN ('pages','questions','topics','reviews','lessons','tasks')`)]);
export const targetEntries=sqliteTable('study_target_entries',{
 id:id(),user_id:owner(),target_id:text('target_id').notNull().references(()=>studyTargets.id,{onDelete:'cascade'}),date:text('date').notNull(),previous_value:integer('previous_value').notNull(),value:integer('value').notNull(),notes:text('notes').notNull().default(''),created_at:created(),
},t=>[index('target_entry_owner').on(t.user_id,t.target_id),check('target_entry_counts',sql`${t.previous_value}>=0 AND ${t.previous_value}<=100000 AND ${t.value}>=0 AND ${t.value}<=100000`)]);

export const flashcards=sqliteTable('flashcards',{
 id:id(),user_id:owner(),pdf_id:text('pdf_id').references(()=>pdfDocuments.id,{onDelete:'set null'}),annotation_id:text('annotation_id').references(()=>pdfAnnotations.id,{onDelete:'set null'}),
 origin_pdf_id:text('origin_pdf_id').notNull(),origin_annotation_id:text('origin_annotation_id').notNull(),source_revision:integer('source_revision').notNull(),source_title:text('source_title').notNull(),source_page:integer('source_page').notNull(),source_kind:text('source_kind').notNull(),source_text:text('source_text').notNull(),subject_id:text('subject_id').references(()=>subjects.id,{onDelete:'set null'}),
 memory:text('memory'),front:text('front').notNull(),back:text('back').notNull(),revision:integer('revision').notNull().default(0),review_count:integer('review_count').notNull().default(0),last_reviewed_at:text('last_reviewed_at'),last_result:text('last_result'),grade:text('grade'),operation_id:text('operation_id').notNull().default(''),created_at:created(),updated_at:text('updated_at').notNull(),
},t=>[index('flashcard_owner_source').on(t.user_id,t.pdf_id),check('flashcard_counts',sql`${t.source_page}>=1 AND ${t.revision}>=0 AND ${t.review_count}>=0`),check('flashcard_result',sql`${t.last_result} IS NULL OR ${t.last_result} IN ('remembered','forgot')`)]);

export const notebooks=sqliteTable('notebooks',{id:id(),user_id:owner(),subject_id:text('subject_id').references(()=>subjects.id,{onDelete:'set null'}),name:text('name').notNull(),notes:text('notes').notNull().default(''),revision:integer('revision').notNull().default(0)},t=>[index('notebook_owner').on(t.user_id,t.subject_id)]);
export const notebookItems=sqliteTable('notebook_items',{section:text('section').notNull().default(''),book_id:text('book_id').notNull().references(()=>notebooks.id,{onDelete:'cascade'}),annotation_id:text('annotation_id').notNull().references(()=>pdfAnnotations.id,{onDelete:'cascade'})},t=>[uniqueIndex('notebook_membership').on(t.book_id,t.annotation_id)]);

export const pdfFolders=sqliteTable('pdf_folders',{id:id(),user_id:owner(),name:text('name').notNull(),revision:integer('revision').notNull().default(0)},t=>[uniqueIndex('pdf_folder_name').on(t.user_id,sql`${t.name} COLLATE NOCASE`),check('pdf_folder_name_length',sql`length(trim(${t.name})) BETWEEN 1 AND 100`)]);
export const pdfFolderItems=sqliteTable('pdf_folder_items',{pdf_id:text('pdf_id').primaryKey().references(()=>pdfDocuments.id,{onDelete:'cascade'}),folder_id:text('folder_id').notNull().references(()=>pdfFolders.id,{onDelete:'cascade'})},t=>[index('pdf_folder_contents').on(t.folder_id)]);

export const highlightGrades=sqliteTable('highlight_grades',{
 id:id(),user_id:owner(),annotation_id:text('annotation_id').notNull().references(()=>pdfAnnotations.id,{onDelete:'cascade'}),
 memory:text('memory'),grade:text('grade').notNull(),created_at:created(),undone:integer('undone').notNull().default(0)
},t=>[index('highlight_grade_history').on(t.user_id,t.annotation_id,t.created_at)]);

export const readerPreferences=sqliteTable('reader_preferences',{
 pdf_id:text('pdf_id').primaryKey().references(()=>pdfDocuments.id,{onDelete:'cascade'}),
 user_id:owner(),data:text('data').notNull()
});
export const highlightUndo=sqliteTable('highlight_undo',{
 id:id(),user_id:owner(),pdf_id:text('pdf_id').notNull().references(()=>pdfDocuments.id,{onDelete:'cascade'}),
 links:text('links').notNull(),grades:text('grades').notNull(),created_at:created()
},t=>[index('highlight_undo_owner').on(t.user_id,t.pdf_id,t.created_at)]);

export const studySync=sqliteTable('study_sync',{
 user_id:owner(),scope:text('scope').notNull(),data:text('data').notNull(),revision:integer('revision').notNull().default(1)
},t=>[uniqueIndex('study_scope').on(t.user_id,t.scope)]);
