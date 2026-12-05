CREATE TABLE `past_plan` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`destination` text NOT NULL,
	`arrival_date` text NOT NULL,
	`summary` text NOT NULL,
	`tasks_json` text NOT NULL,
	`archived_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `past_plan_user_idx` ON `past_plan` (`user_id`,`archived_at`);