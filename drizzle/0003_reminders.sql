CREATE TABLE `reminder_sent` (
	`user_id` text NOT NULL,
	`hawl_date` text NOT NULL,
	`days_before` integer NOT NULL,
	`sent_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reminder_sent_unique_idx` ON `reminder_sent` (`user_id`,`hawl_date`,`days_before`);