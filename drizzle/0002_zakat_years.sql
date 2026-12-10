CREATE TABLE `payment` (
	`id` text PRIMARY KEY NOT NULL,
	`zakat_year_id` text NOT NULL,
	`user_id` text NOT NULL,
	`paid_on` text NOT NULL,
	`currency` text NOT NULL,
	`payload` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`zakat_year_id`) REFERENCES `zakat_year`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `payment_year_idx` ON `payment` (`zakat_year_id`);--> statement-breakpoint
CREATE TABLE `snapshot_item` (
	`id` text PRIMARY KEY NOT NULL,
	`zakat_year_id` text NOT NULL,
	`user_id` text NOT NULL,
	`record_type` text NOT NULL,
	`record_id` text NOT NULL,
	`change` text NOT NULL,
	`payload` text NOT NULL,
	FOREIGN KEY (`zakat_year_id`) REFERENCES `zakat_year`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `snapshot_item_year_idx` ON `snapshot_item` (`zakat_year_id`);--> statement-breakpoint
CREATE TABLE `zakat_year` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`hawl_date` text NOT NULL,
	`hijri_year` integer NOT NULL,
	`base_currency` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`reviewed_at` integer,
	`calculation` text,
	`calculated_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `zakat_year_user_hijri_year_idx` ON `zakat_year` (`user_id`,`hijri_year`);