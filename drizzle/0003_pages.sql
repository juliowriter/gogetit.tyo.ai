CREATE TABLE `pages` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`slug` varchar(16) NOT NULL,
	`display_name` varchar(80),
	`photo` varchar(191),
	`starting_point` varchar(300),
	`scares_me` varchar(300),
	`show_why_clip` tinyint NOT NULL DEFAULT 0,
	`challenge_opt_in` tinyint NOT NULL DEFAULT 0,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `pages_id` PRIMARY KEY(`id`),
	CONSTRAINT `pages_slug_uq` UNIQUE(`slug`),
	CONSTRAINT `pages_user_uq` UNIQUE(`user_id`)
);
