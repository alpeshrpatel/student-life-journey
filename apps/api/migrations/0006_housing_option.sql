-- CHECK constraints on input_source and verdict added by hand (S-R1-024).
CREATE TABLE `housing_option` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`label` text NOT NULL,
	`inputs` text NOT NULL,
	`risk_flags` text NOT NULL,
	`input_source` text NOT NULL CHECK (`input_source` IN ('MANUAL', 'PASTE')),
	`monthly_total_minor` integer NOT NULL,
	`move_in_total_minor` integer NOT NULL,
	`verdict` text NOT NULL CHECK (`verdict` IN ('COMPATIBLE', 'TIGHT', 'OVER', 'UNKNOWN')),
	`archived_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `housing_option_user_idx` ON `housing_option` (`user_id`,`archived_at`);