CREATE TABLE `study_sync` (
	`user_id` text NOT NULL,
	`scope` text NOT NULL,
	`data` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `study_scope` ON `study_sync` (`user_id`,`scope`);