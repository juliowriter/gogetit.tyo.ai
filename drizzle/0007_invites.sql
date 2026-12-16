CREATE TABLE `invite_codes` (
	`code` varchar(32) NOT NULL,
	`type` enum('personal','partner','system','admin') NOT NULL,
	`owner_user_id` bigint unsigned,
	`partner_code` varchar(32),
	`max_uses` int,
	`uses` int NOT NULL DEFAULT 0,
	`active` tinyint NOT NULL DEFAULT 1,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `invite_codes_code` PRIMARY KEY(`code`)
);
--> statement-breakpoint
CREATE TABLE `invite_requests` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`phone` varchar(20) NOT NULL,
	`name` varchar(120),
	`answer` text,
	`edition` enum('us','br') NOT NULL,
	`locale` enum('en','pt') NOT NULL,
	`status` enum('queued','released','started') NOT NULL DEFAULT 'queued',
	`code` varchar(32),
	`released_at` datetime,
	`started_at` datetime,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `invite_requests_id` PRIMARY KEY(`id`),
	CONSTRAINT `invite_requests_phone_uq` UNIQUE(`phone`)
);
--> statement-breakpoint
CREATE TABLE `invites` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`code` varchar(32) NOT NULL,
	`code_type` enum('personal','partner','system','admin') NOT NULL,
	`inviter_user_id` bigint unsigned,
	`partner_code` varchar(32),
	`invitee_phone` varchar(20),
	`invitee_user_id` bigint unsigned,
	`intake_id` char(32),
	`status` enum('sent','opened','intake_started','plan_finished','paid') NOT NULL DEFAULT 'opened',
	`sent_at` datetime,
	`opened_at` datetime,
	`intake_started_at` datetime,
	`plan_finished_at` datetime,
	`paid_at` datetime,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `invites_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`setting_key` varchar(64) NOT NULL,
	`value` text NOT NULL,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `settings_setting_key` PRIMARY KEY(`setting_key`)
);
--> statement-breakpoint
ALTER TABLE `otp_codes` MODIFY COLUMN `purpose` enum('login','step_up','backer','change_contact','invite_request') NOT NULL;--> statement-breakpoint
ALTER TABLE `intake_sessions` ADD `invite_code` varchar(32);--> statement-breakpoint
ALTER TABLE `intake_sessions` ADD `invite_id` bigint unsigned;--> statement-breakpoint
CREATE INDEX `invite_codes_owner_idx` ON `invite_codes` (`owner_user_id`);--> statement-breakpoint
CREATE INDEX `invite_requests_status_idx` ON `invite_requests` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `invites_code_idx` ON `invites` (`code`);--> statement-breakpoint
CREATE INDEX `invites_inviter_idx` ON `invites` (`inviter_user_id`);--> statement-breakpoint
CREATE INDEX `invites_invitee_idx` ON `invites` (`invitee_user_id`);--> statement-breakpoint
CREATE INDEX `invites_partner_idx` ON `invites` (`partner_code`);