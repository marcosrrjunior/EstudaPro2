CREATE TABLE `flashcards` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`pdf_id` text,
	`annotation_id` text,
	`origin_pdf_id` text NOT NULL,
	`origin_annotation_id` text NOT NULL,
	`source_revision` integer NOT NULL,
	`source_title` text NOT NULL,
	`source_page` integer NOT NULL,
	`source_kind` text NOT NULL,
	`source_text` text NOT NULL,
	`subject_id` text,
	`front` text NOT NULL,
	`back` text NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`review_count` integer DEFAULT 0 NOT NULL,
	`last_reviewed_at` text,
	`last_result` text,
	`operation_id` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`pdf_id`) REFERENCES `pdf_documents`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`annotation_id`) REFERENCES `pdf_annotations`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "flashcard_counts" CHECK("flashcards"."source_page">=1 AND "flashcards"."revision">=0 AND "flashcards"."review_count">=0),
	CONSTRAINT "flashcard_result" CHECK("flashcards"."last_result" IS NULL OR "flashcards"."last_result" IN ('remembered','forgot'))
);
--> statement-breakpoint
CREATE INDEX `flashcard_owner_source` ON `flashcards` (`user_id`,`pdf_id`);
--> statement-breakpoint
CREATE TRIGGER flashcard_owner_insert BEFORE INSERT ON flashcards
WHEN (NEW.pdf_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM pdf_documents WHERE id=NEW.pdf_id AND user_id=NEW.user_id))
 OR (NEW.annotation_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM pdf_annotations WHERE id=NEW.annotation_id AND user_id=NEW.user_id AND (NEW.pdf_id IS NULL OR pdf_id=NEW.pdf_id)))
 OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id))
BEGIN SELECT RAISE(ABORT, 'flashcard owner mismatch'); END;

--> statement-breakpoint
CREATE TRIGGER flashcard_owner_update BEFORE UPDATE ON flashcards
WHEN (NEW.pdf_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM pdf_documents WHERE id=NEW.pdf_id AND user_id=NEW.user_id))
 OR (NEW.annotation_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM pdf_annotations WHERE id=NEW.annotation_id AND user_id=NEW.user_id AND (NEW.pdf_id IS NULL OR pdf_id=NEW.pdf_id)))
 OR (NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id))
BEGIN SELECT RAISE(ABORT, 'flashcard owner mismatch'); END;
