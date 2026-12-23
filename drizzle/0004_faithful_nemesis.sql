CREATE TABLE `study_targets` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`exam_id` text NOT NULL,
	`subject_id` text NOT NULL,
	`topic_id` text,
	`title` text NOT NULL,
	`unit` text NOT NULL,
	`target` integer NOT NULL,
	`progress` integer DEFAULT 0 NOT NULL,
	`start_date` text NOT NULL,
	`due_date` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`completed_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`exam_id`) REFERENCES `exams`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`topic_id`) REFERENCES `topics`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "target_counts" CHECK("study_targets"."target">=1 AND "study_targets"."target"<=100000 AND "study_targets"."progress">=0 AND "study_targets"."progress"<=100000),
	CONSTRAINT "target_dates" CHECK("study_targets"."due_date">="study_targets"."start_date"),
	CONSTRAINT "target_unit" CHECK("study_targets"."unit" IN ('pages','questions','topics','reviews','lessons','tasks'))
);
--> statement-breakpoint
CREATE INDEX `target_owner_due` ON `study_targets` (`user_id`,`due_date`);--> statement-breakpoint
CREATE TABLE `study_target_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`target_id` text NOT NULL,
	`date` text NOT NULL,
	`previous_value` integer NOT NULL,
	`value` integer NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`target_id`) REFERENCES `study_targets`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "target_entry_counts" CHECK("study_target_entries"."previous_value">=0 AND "study_target_entries"."previous_value"<=100000 AND "study_target_entries"."value">=0 AND "study_target_entries"."value"<=100000)
);
--> statement-breakpoint
CREATE INDEX `target_entry_owner` ON `study_target_entries` (`user_id`,`target_id`);--> statement-breakpoint
ALTER TABLE `user_preferences` ADD `study_mode` text DEFAULT 'hours' NOT NULL;
--> statement-breakpoint
CREATE TRIGGER target_owner_insert BEFORE INSERT ON study_targets
WHEN NOT EXISTS (SELECT 1 FROM exam_subjects WHERE exam_id=NEW.exam_id AND subject_id=NEW.subject_id AND user_id=NEW.user_id)
 OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics t JOIN exam_topics e ON e.topic_id=t.id WHERE t.id=NEW.topic_id AND t.user_id=NEW.user_id AND t.subject_id=NEW.subject_id AND e.exam_id=NEW.exam_id AND e.user_id=NEW.user_id))
BEGIN SELECT RAISE(ABORT, 'target owner mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER target_entry_owner_insert BEFORE INSERT ON study_target_entries
WHEN NOT EXISTS (SELECT 1 FROM study_targets WHERE id=NEW.target_id AND user_id=NEW.user_id)
BEGIN SELECT RAISE(ABORT, 'target entry owner mismatch'); END;

--> statement-breakpoint
CREATE TRIGGER target_owner_update BEFORE UPDATE ON study_targets
WHEN NOT EXISTS (SELECT 1 FROM exam_subjects WHERE exam_id=NEW.exam_id AND subject_id=NEW.subject_id AND user_id=NEW.user_id)
 OR (NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics t JOIN exam_topics e ON e.topic_id=t.id WHERE t.id=NEW.topic_id AND t.user_id=NEW.user_id AND t.subject_id=NEW.subject_id AND e.exam_id=NEW.exam_id AND e.user_id=NEW.user_id))
BEGIN SELECT RAISE(ABORT, 'target owner mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER target_entry_owner_update BEFORE UPDATE ON study_target_entries
WHEN NOT EXISTS (SELECT 1 FROM study_targets WHERE id=NEW.target_id AND user_id=NEW.user_id)
BEGIN SELECT RAISE(ABORT, 'target entry owner mismatch'); END;
