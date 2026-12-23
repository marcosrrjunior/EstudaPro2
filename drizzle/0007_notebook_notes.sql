ALTER TABLE `notebooks` ADD `notes` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `notebooks` ADD `revision` integer DEFAULT 0 NOT NULL;