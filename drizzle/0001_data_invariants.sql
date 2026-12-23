CREATE TRIGGER topics_owner_insert BEFORE INSERT ON topics WHEN (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) OR (NEW.parent_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.parent_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER topics_owner_update BEFORE UPDATE ON topics WHEN (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) OR (NEW.parent_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.parent_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER subtopics_owner_insert BEFORE INSERT ON subtopics WHEN (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER subtopics_owner_update BEFORE UPDATE ON subtopics WHEN (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER exam_subjects_owner_insert BEFORE INSERT ON exam_subjects WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER exam_subjects_owner_update BEFORE UPDATE ON exam_subjects WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER exam_topics_owner_insert BEFORE INSERT ON exam_topics WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER exam_topics_owner_update BEFORE UPDATE ON exam_topics WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER study_plans_owner_insert BEFORE INSERT ON study_plans WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER study_plans_owner_update BEFORE UPDATE ON study_plans WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER study_plan_items_owner_insert BEFORE INSERT ON study_plan_items WHEN (NEW.plan_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM study_plans WHERE id=NEW.plan_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER study_plan_items_owner_update BEFORE UPDATE ON study_plan_items WHEN (NEW.plan_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM study_plans WHERE id=NEW.plan_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER study_sessions_owner_insert BEFORE INSERT ON study_sessions WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) OR (NEW.plan_item_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM study_plan_items WHERE id=NEW.plan_item_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER study_sessions_owner_update BEFORE UPDATE ON study_sessions WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) OR (NEW.plan_item_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM study_plan_items WHERE id=NEW.plan_item_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER study_session_pauses_owner_insert BEFORE INSERT ON study_session_pauses WHEN (NEW.session_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM study_sessions WHERE id=NEW.session_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER study_session_pauses_owner_update BEFORE UPDATE ON study_session_pauses WHEN (NEW.session_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM study_sessions WHERE id=NEW.session_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER question_sessions_owner_insert BEFORE INSERT ON question_sessions WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER question_sessions_owner_update BEFORE UPDATE ON question_sessions WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER question_attempts_owner_insert BEFORE INSERT ON question_attempts WHEN (NEW.session_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM question_sessions WHERE id=NEW.session_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER question_attempts_owner_update BEFORE UPDATE ON question_attempts WHEN (NEW.session_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM question_sessions WHERE id=NEW.session_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER mock_exams_owner_insert BEFORE INSERT ON mock_exams WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER mock_exams_owner_update BEFORE UPDATE ON mock_exams WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER mock_exam_results_owner_insert BEFORE INSERT ON mock_exam_results WHEN (NEW.mock_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mock_exams WHERE id=NEW.mock_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER mock_exam_results_owner_update BEFORE UPDATE ON mock_exam_results WHEN (NEW.mock_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mock_exams WHERE id=NEW.mock_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER review_schedules_owner_insert BEFORE INSERT ON review_schedules WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER review_schedules_owner_update BEFORE UPDATE ON review_schedules WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER review_events_owner_insert BEFORE INSERT ON review_events WHEN (NEW.review_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM review_schedules WHERE id=NEW.review_id AND user_id=NEW.user_id)) OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER review_events_owner_update BEFORE UPDATE ON review_events WHEN (NEW.review_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM review_schedules WHERE id=NEW.review_id AND user_id=NEW.user_id)) OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER study_goals_owner_insert BEFORE INSERT ON study_goals WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER study_goals_owner_update BEFORE UPDATE ON study_goals WHEN (NEW.exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM exams WHERE id=NEW.exam_id AND user_id=NEW.user_id)) OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER recommendations_owner_insert BEFORE INSERT ON recommendations WHEN (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER recommendations_owner_update BEFORE UPDATE ON recommendations WHEN (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id)) BEGIN SELECT RAISE(ABORT, 'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER sessions_overlap_insert BEFORE INSERT ON study_sessions
WHEN NEW.status != 'cancelled' AND EXISTS (
 SELECT 1 FROM study_sessions s WHERE s.user_id=NEW.user_id AND s.id!=NEW.id AND s.status!='cancelled'
 AND julianday(s.started_at)<julianday(COALESCE(NEW.ended_at,'9999-12-31T23:59:59Z'))
 AND julianday(NEW.started_at)<julianday(COALESCE(s.ended_at,'9999-12-31T23:59:59Z'))
) BEGIN SELECT RAISE(ABORT,'session_overlap'); END;
--> statement-breakpoint
CREATE TRIGGER sessions_overlap_update BEFORE UPDATE ON study_sessions
WHEN NEW.status != 'cancelled' AND EXISTS (
 SELECT 1 FROM study_sessions s WHERE s.user_id=NEW.user_id AND s.id!=NEW.id AND s.status!='cancelled'
 AND julianday(s.started_at)<julianday(COALESCE(NEW.ended_at,'9999-12-31T23:59:59Z'))
 AND julianday(NEW.started_at)<julianday(COALESCE(s.ended_at,'9999-12-31T23:59:59Z'))
) BEGIN SELECT RAISE(ABORT,'session_overlap'); END;
--> statement-breakpoint
CREATE TRIGGER study_sessions_topic_subject_insert BEFORE INSERT ON study_sessions WHEN NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND subject_id=NEW.subject_id AND user_id=NEW.user_id) BEGIN SELECT RAISE(ABORT,'topic_subject_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER study_sessions_topic_subject_update BEFORE UPDATE ON study_sessions WHEN NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND subject_id=NEW.subject_id AND user_id=NEW.user_id) BEGIN SELECT RAISE(ABORT,'topic_subject_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER question_sessions_topic_subject_insert BEFORE INSERT ON question_sessions WHEN NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND subject_id=NEW.subject_id AND user_id=NEW.user_id) BEGIN SELECT RAISE(ABORT,'topic_subject_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER question_sessions_topic_subject_update BEFORE UPDATE ON question_sessions WHEN NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND subject_id=NEW.subject_id AND user_id=NEW.user_id) BEGIN SELECT RAISE(ABORT,'topic_subject_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER review_schedules_topic_subject_insert BEFORE INSERT ON review_schedules WHEN NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND subject_id=NEW.subject_id AND user_id=NEW.user_id) BEGIN SELECT RAISE(ABORT,'topic_subject_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER review_schedules_topic_subject_update BEFORE UPDATE ON review_schedules WHEN NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND subject_id=NEW.subject_id AND user_id=NEW.user_id) BEGIN SELECT RAISE(ABORT,'topic_subject_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER sessions_time_insert BEFORE INSERT ON study_sessions WHEN julianday(NEW.started_at) IS NULL OR (NEW.ended_at IS NOT NULL AND (julianday(NEW.ended_at) IS NULL OR julianday(NEW.ended_at)<=julianday(NEW.started_at))) OR (NEW.status='completed' AND (NEW.ended_at IS NULL OR NEW.elapsed_ms<1000)) BEGIN SELECT RAISE(ABORT,'session_time_invalid'); END;
--> statement-breakpoint
CREATE TRIGGER sessions_time_update BEFORE UPDATE ON study_sessions WHEN julianday(NEW.started_at) IS NULL OR (NEW.ended_at IS NOT NULL AND (julianday(NEW.ended_at) IS NULL OR julianday(NEW.ended_at)<=julianday(NEW.started_at))) OR (NEW.status='completed' AND (NEW.ended_at IS NULL OR NEW.elapsed_ms<1000)) BEGIN SELECT RAISE(ABORT,'session_time_invalid'); END;
