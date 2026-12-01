-- CHECK constraint on status added by hand (06 §3, S-R1-014).
CREATE TABLE `outbox_event` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`payload` text NOT NULL,
	`user_id` text,
	`status` text NOT NULL CHECK (`status` IN ('PENDING', 'PROCESSING', 'DONE', 'FAILED')),
	`attempts` integer NOT NULL,
	`available_at` integer NOT NULL,
	`last_error` text,
	`created_at` integer NOT NULL,
	`processed_at` integer
);
--> statement-breakpoint
CREATE INDEX `outbox_status_available_idx` ON `outbox_event` (`status`,`available_at`);