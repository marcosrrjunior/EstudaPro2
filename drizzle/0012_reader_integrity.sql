CREATE TABLE `highlight_undo` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`pdf_id` text NOT NULL,
	`links` text NOT NULL,
	`grades` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`pdf_id`) REFERENCES `pdf_documents`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `highlight_undo_owner` ON `highlight_undo` (`user_id`,`pdf_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `reader_preferences` (
	`pdf_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`data` text NOT NULL,
	FOREIGN KEY (`pdf_id`) REFERENCES `pdf_documents`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
