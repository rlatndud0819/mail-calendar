CREATE TABLE `messages` (
	`account_id` integer NOT NULL,
	`gmail_id` text NOT NULL,
	`thread_id` text,
	`from` text NOT NULL,
	`subject` text NOT NULL,
	`snippet` text NOT NULL,
	`date` integer,
	`unread` integer NOT NULL,
	`label_ids` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	PRIMARY KEY(`account_id`, `gmail_id`),
	FOREIGN KEY (`account_id`) REFERENCES `connected_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `messages_account_date_idx` ON `messages` (`account_id`,`date`);--> statement-breakpoint
ALTER TABLE `connected_accounts` ADD `gmail_history_id` text;--> statement-breakpoint
ALTER TABLE `connected_accounts` ADD `gmail_synced_at` integer;--> statement-breakpoint
ALTER TABLE `connected_accounts` ADD `gmail_unread_count` integer;