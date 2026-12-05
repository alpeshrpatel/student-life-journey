CREATE TABLE `place_cache` (
	`provider` text NOT NULL,
	`category` text NOT NULL,
	`cell` text NOT NULL,
	`payload` text NOT NULL,
	`fetched_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	PRIMARY KEY(`provider`, `category`, `cell`)
);
