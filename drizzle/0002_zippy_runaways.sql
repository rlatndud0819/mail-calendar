CREATE TABLE `event_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`account_id` integer NOT NULL,
	`category` text NOT NULL,
	`title` text NOT NULL,
	`all_day` integer NOT NULL,
	`start` text NOT NULL,
	`end` text NOT NULL,
	`location` text NOT NULL,
	`reason` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`comment` text,
	`decided_at` integer,
	`google_event_id` text NOT NULL,
	`google_event_url` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `connected_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `event_requests_google_event_id_unique` ON `event_requests` (`google_event_id`);--> statement-breakpoint
CREATE INDEX `event_requests_account_status_idx` ON `event_requests` (`account_id`,`status`);