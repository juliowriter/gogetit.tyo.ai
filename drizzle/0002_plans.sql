CREATE TABLE `goals` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`plan_id` bigint unsigned NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`track` varchar(24) NOT NULL,
	`anchor` tinyint NOT NULL DEFAULT 0,
	`status` enum('active','later','done','dropped') NOT NULL DEFAULT 'active',
	`start_quarter` tinyint NOT NULL DEFAULT 1,
	`level` enum('floor','target','stretch') NOT NULL DEFAULT 'target',
	`title` varchar(160) NOT NULL,
	`levels` json NOT NULL,
	`hours` json NOT NULL,
	`money` json NOT NULL,
	`realism` enum('green','yellow','red') NOT NULL,
	`reason` varchar(300),
	`facts` json,
	`why` text,
	`why_audio` varchar(191),
	`obstacle` varchar(48),
	`if_then` varchar(300),
	`is_public` tinyint NOT NULL DEFAULT 0,
	`progress` tinyint NOT NULL DEFAULT 0,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `goals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `milestones` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`goal_id` bigint unsigned NOT NULL,
	`quarter` tinyint NOT NULL,
	`title` varchar(200) NOT NULL,
	`done_at` datetime,
	CONSTRAINT `milestones_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `offers` (
	`phone` varchar(20) NOT NULL,
	`user_id` bigint unsigned,
	`starts_at` datetime NOT NULL,
	`expires_at` datetime NOT NULL,
	`reminders_sent` tinyint NOT NULL DEFAULT 0,
	CONSTRAINT `offers_phone` PRIMARY KEY(`phone`)
);
--> statement-breakpoint
CREATE TABLE `plans` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`intake_id` char(32),
	`edition` enum('us','br') NOT NULL,
	`theme` varchar(200),
	`letter` text,
	`capacity` json NOT NULL,
	`options` json,
	`answers` json NOT NULL,
	`signed_at` datetime,
	`signature_audio` varchar(191),
	`first_task_done_at` datetime,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `plans_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`goal_id` bigint unsigned,
	`template_id` varchar(48),
	`day` char(10) NOT NULL,
	`type` enum('do','learn','decide','track','reflect','practice') NOT NULL,
	`title` varchar(240) NOT NULL,
	`minimum` varchar(240) NOT NULL,
	`minutes` tinyint NOT NULL,
	`tool` varchar(24),
	`status` enum('pending','done','partial','skipped') NOT NULL DEFAULT 'pending',
	`note` varchar(500),
	`done_at` datetime,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `tasks_id` PRIMARY KEY(`id`),
	CONSTRAINT `tasks_user_day_uq` UNIQUE(`user_id`,`day`)
);
--> statement-breakpoint
ALTER TABLE `intake_sessions` ADD `draft` json;--> statement-breakpoint
ALTER TABLE `intake_sessions` ADD `draft_status` enum('none','running','ready','failed') DEFAULT 'none' NOT NULL;--> statement-breakpoint
CREATE INDEX `goals_plan_idx` ON `goals` (`plan_id`);--> statement-breakpoint
CREATE INDEX `goals_user_idx` ON `goals` (`user_id`);--> statement-breakpoint
CREATE INDEX `ms_goal_idx` ON `milestones` (`goal_id`);--> statement-breakpoint
CREATE INDEX `plans_user_idx` ON `plans` (`user_id`);--> statement-breakpoint
CREATE INDEX `tasks_goal_idx` ON `tasks` (`goal_id`);