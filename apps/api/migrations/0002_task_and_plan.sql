-- CHECK constraints on enum columns and day_index added by hand (06 §3, S-R1-012).
CREATE TABLE `plan` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`version` integer NOT NULL,
	`summary` text NOT NULL,
	`generated_by` text NOT NULL,
	`trigger` text NOT NULL CHECK (`trigger` IN ('onboarding', 'manual', 'arrival_date_changed', 'housing_status_changed', 'profile_changed', 'enhancement')),
	`context_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `plan_user_version_uq` ON `plan` (`user_id`,`version`);--> statement-breakpoint
CREATE TABLE `task` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`reason` text,
	`priority` text NOT NULL CHECK (`priority` IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
	`phase` text NOT NULL CHECK (`phase` IN ('BEFORE_ARRIVAL', 'FIRST_24_HOURS', 'FIRST_7_DAYS', 'ONGOING')),
	`day_index` integer CHECK (`day_index` BETWEEN 1 AND 7),
	`category` text NOT NULL CHECK (`category` IN ('TRAVEL', 'HOUSING', 'CONNECTIVITY', 'FOOD', 'TRANSPORT', 'MONEY', 'SAFETY', 'HEALTH', 'DAILY_LIVING')),
	`status` text NOT NULL CHECK (`status` IN ('OPEN', 'DONE', 'DISMISSED')),
	`source` text NOT NULL CHECK (`source` IN ('BASELINE', 'AI', 'USER')),
	`template_key` text,
	`estimate_minutes` integer,
	`due_date` text,
	`sort_order` integer NOT NULL,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `task_user_status_idx` ON `task` (`user_id`,`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `task_user_template_uq` ON `task` (`user_id`,`template_key`);