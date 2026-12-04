CREATE TABLE `usage_counter` (
	`subject` text NOT NULL,
	`period` text NOT NULL,
	`key` text NOT NULL,
	`value` integer NOT NULL,
	PRIMARY KEY(`subject`, `period`, `key`)
);
