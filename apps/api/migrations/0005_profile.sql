CREATE TABLE `profile` (
	`user_id` text PRIMARY KEY NOT NULL,
	`display_name` text,
	`locale` text NOT NULL,
	`currency` text NOT NULL,
	`units` text NOT NULL,
	`analytics_consent` text NOT NULL,
	`age_confirmed_at` integer,
	`terms_version` text,
	`privacy_version` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
