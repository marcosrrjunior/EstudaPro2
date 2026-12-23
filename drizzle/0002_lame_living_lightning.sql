CREATE TABLE `pdf_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`original_name` text NOT NULL,
	`storage_key` text NOT NULL,
	`sha256` text NOT NULL,
	`bytes` integer NOT NULL,
	`subject_id` text,
	`current_page` integer DEFAULT 1 NOT NULL,
	`total_pages` integer DEFAULT 0 NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "pdf_bytes" CHECK("pdf_documents"."bytes">0 AND "pdf_documents"."bytes"<=20971520),
	CONSTRAINT "pdf_pages" CHECK("pdf_documents"."current_page">=1 AND "pdf_documents"."total_pages">=0 AND ("pdf_documents"."total_pages"=0 OR "pdf_documents"."current_page"<="pdf_documents"."total_pages"))
);
--> statement-breakpoint
CREATE INDEX `pdf_owner_updated` ON `pdf_documents` (`user_id`,`updated_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `pdf_storage_key` ON `pdf_documents` (`storage_key`);
--> statement-breakpoint
CREATE TRIGGER pdf_subject_owner_insert BEFORE INSERT ON pdf_documents WHEN NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id) BEGIN SELECT RAISE(ABORT,'owner_mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER pdf_subject_owner_update BEFORE UPDATE ON pdf_documents WHEN NEW.subject_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM subjects WHERE id=NEW.subject_id AND user_id=NEW.user_id) BEGIN SELECT RAISE(ABORT,'owner_mismatch'); END;
