CREATE TABLE `ai_call` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`task` text NOT NULL,
	`intent` text,
	`topic` text,
	`tier` text NOT NULL,
	`provider_id` text NOT NULL,
	`prompt_id` text NOT NULL,
	`prompt_version` integer NOT NULL,
	`input_tokens` integer NOT NULL,
	`output_tokens` integer NOT NULL,
	`cost_micro_usd` integer NOT NULL,
	`latency_ms` integer NOT NULL,
	`outcome` text NOT NULL,
	`fallback_reason` text,
	`guardrails` text NOT NULL,
	`budget_level` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ai_call_created_idx` ON `ai_call` (`created_at`);