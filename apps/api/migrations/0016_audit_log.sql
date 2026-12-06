CREATE TABLE `audit_log` (
	`id` text PRIMARY KEY NOT NULL,
	`user_ref` text NOT NULL,
	`action` text NOT NULL,
	`meta` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `audit_user_ref_idx` ON `audit_log` (`user_ref`,`created_at`);