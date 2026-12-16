CREATE TABLE `events` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(64) NOT NULL,
	`user_id` bigint unsigned,
	`intake_id` char(32),
	`edition` enum('us','br'),
	`props` json,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `intake_sessions` (
	`id` char(32) NOT NULL,
	`user_id` bigint unsigned,
	`edition` enum('us','br') NOT NULL,
	`locale` enum('en','pt') NOT NULL,
	`step` varchar(64) NOT NULL DEFAULT 'start',
	`answers` json NOT NULL DEFAULT ('{}'),
	`referrer_slug` varchar(32),
	`partner_code` varchar(32),
	`utm` json,
	`completed_at` datetime,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `intake_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `jobs` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`type` varchar(64) NOT NULL,
	`payload` json NOT NULL,
	`run_at` datetime NOT NULL,
	`status` enum('pending','running','done','failed') NOT NULL DEFAULT 'pending',
	`attempts` int NOT NULL DEFAULT 0,
	`locked_until` datetime,
	`last_error` text,
	`dedupe_key` varchar(191),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `jobs_id` PRIMARY KEY(`id`),
	CONSTRAINT `jobs_dedupe_uq` UNIQUE(`dedupe_key`)
);
--> statement-breakpoint
CREATE TABLE `magic_links` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`token_hash` char(64) NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`purpose` varchar(32) NOT NULL,
	`target` varchar(255),
	`expires_at` datetime NOT NULL,
	`used_at` datetime,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `magic_links_id` PRIMARY KEY(`id`),
	CONSTRAINT `magic_token_uq` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `messages_log` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned,
	`to_addr` varchar(255) NOT NULL,
	`channel` enum('whatsapp','sms','email') NOT NULL,
	`direction` enum('out','in') NOT NULL DEFAULT 'out',
	`template` varchar(64),
	`body` text,
	`provider_id` varchar(64),
	`status` varchar(24) NOT NULL DEFAULT 'queued',
	`cost_micros` int,
	`edition` enum('us','br'),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `messages_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `otp_codes` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`phone` varchar(20),
	`email` varchar(255),
	`purpose` enum('login','step_up','backer','change_contact') NOT NULL,
	`code_hash` char(64) NOT NULL,
	`channel` enum('whatsapp','sms','email') NOT NULL,
	`tries` int NOT NULL DEFAULT 0,
	`expires_at` datetime NOT NULL,
	`consumed_at` datetime,
	`ip` varchar(45),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `otp_codes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `passkeys` (
	`id` varchar(255) NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`public_key` text NOT NULL,
	`counter` bigint NOT NULL DEFAULT 0,
	`transports` varchar(120),
	`device_name` varchar(120),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`last_used_at` datetime,
	CONSTRAINT `passkeys_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`rl_key` varchar(191) NOT NULL,
	`count` int NOT NULL DEFAULT 0,
	`expires_at` datetime NOT NULL,
	CONSTRAINT `rate_limits_rl_key` PRIMARY KEY(`rl_key`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` char(32) NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`level` enum('light','full') NOT NULL,
	`step_up_until` datetime,
	`user_agent` varchar(255),
	`ip` varchar(45),
	`last_seen_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`expires_at` datetime NOT NULL,
	`revoked_at` datetime,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`phone` varchar(20) NOT NULL,
	`email` varchar(255),
	`name` varchar(120),
	`edition` enum('us','br') NOT NULL,
	`locale` enum('en','pt') NOT NULL,
	`timezone` varchar(64) NOT NULL DEFAULT 'America/New_York',
	`daily_time` char(5),
	`wa_opt_in` tinyint NOT NULL DEFAULT 0,
	`sms_consent` tinyint NOT NULL DEFAULT 0,
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`token_version` int NOT NULL DEFAULT 0,
	`deleted_at` datetime,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_phone_uq` UNIQUE(`phone`)
);
--> statement-breakpoint
CREATE INDEX `events_name_idx` ON `events` (`name`,`created_at`);--> statement-breakpoint
CREATE INDEX `events_user_idx` ON `events` (`user_id`);--> statement-breakpoint
CREATE INDEX `intake_user_idx` ON `intake_sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `jobs_due_idx` ON `jobs` (`status`,`run_at`);--> statement-breakpoint
CREATE INDEX `msg_user_idx` ON `messages_log` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `msg_provider_idx` ON `messages_log` (`provider_id`);--> statement-breakpoint
CREATE INDEX `otp_phone_idx` ON `otp_codes` (`phone`,`created_at`);--> statement-breakpoint
CREATE INDEX `otp_email_idx` ON `otp_codes` (`email`,`created_at`);--> statement-breakpoint
CREATE INDEX `passkeys_user_idx` ON `passkeys` (`user_id`);--> statement-breakpoint
CREATE INDEX `sessions_user_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `users_email_idx` ON `users` (`email`);