CREATE TABLE `pdf_annotations` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`pdf_id` text NOT NULL,
	`page` integer NOT NULL,
	`kind` text NOT NULL,
	`data` text NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`pdf_id`) REFERENCES `pdf_documents`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "pdf_annotation_page" CHECK("pdf_annotations"."page">=1 AND "pdf_annotations"."page"<=100000),
	CONSTRAINT "pdf_annotation_kind" CHECK("pdf_annotations"."kind" IN ('highlight','text','ink'))
);
--> statement-breakpoint
CREATE INDEX `pdf_annotation_owner_document` ON `pdf_annotations` (`user_id`,`pdf_id`,`id`);
--> statement-breakpoint
CREATE TRIGGER pdf_annotation_owner_insert BEFORE INSERT ON pdf_annotations
WHEN NOT EXISTS (SELECT 1 FROM pdf_documents WHERE id=NEW.pdf_id AND user_id=NEW.user_id)
BEGIN SELECT RAISE(ABORT, 'pdf annotation owner mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER pdf_annotation_owner_update BEFORE UPDATE OF user_id,pdf_id ON pdf_annotations
WHEN NOT EXISTS (SELECT 1 FROM pdf_documents WHERE id=NEW.pdf_id AND user_id=NEW.user_id)
BEGIN SELECT RAISE(ABORT, 'pdf annotation owner mismatch'); END;
