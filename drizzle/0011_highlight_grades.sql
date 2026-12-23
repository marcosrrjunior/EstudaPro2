CREATE TABLE `highlight_grades` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`annotation_id` text NOT NULL,
	`grade` text NOT NULL,
	`created_at` text NOT NULL,
	`undone` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`annotation_id`) REFERENCES `pdf_annotations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `highlight_grade_history` ON `highlight_grades` (`user_id`,`annotation_id`,`created_at`);