CREATE TABLE `pdf_folder_items` (
	`pdf_id` text PRIMARY KEY NOT NULL,
	`folder_id` text NOT NULL,
	FOREIGN KEY (`pdf_id`) REFERENCES `pdf_documents`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`folder_id`) REFERENCES `pdf_folders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `pdf_folder_contents` ON `pdf_folder_items` (`folder_id`);--> statement-breakpoint
CREATE TABLE `pdf_folders` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "pdf_folder_name_length" CHECK(length(trim("pdf_folders"."name")) BETWEEN 1 AND 100)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pdf_folder_name` ON `pdf_folders` (`user_id`,"name" COLLATE NOCASE);
--> statement-breakpoint
CREATE TRIGGER pdf_folder_owner_insert BEFORE INSERT ON pdf_folder_items
WHEN NOT EXISTS(SELECT 1 FROM pdf_documents d JOIN pdf_folders f ON f.user_id=d.user_id WHERE d.id=NEW.pdf_id AND f.id=NEW.folder_id)
BEGIN SELECT RAISE(ABORT,'Folder owner mismatch'); END;
--> statement-breakpoint
CREATE TRIGGER pdf_folder_owner_update BEFORE UPDATE ON pdf_folder_items
WHEN NOT EXISTS(SELECT 1 FROM pdf_documents d JOIN pdf_folders f ON f.user_id=d.user_id WHERE d.id=NEW.pdf_id AND f.id=NEW.folder_id)
BEGIN SELECT RAISE(ABORT,'Folder owner mismatch'); END;
