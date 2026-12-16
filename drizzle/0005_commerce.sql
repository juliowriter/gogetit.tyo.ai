CREATE TABLE `commissions` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`order_id` char(24) NOT NULL,
	`code` varchar(32) NOT NULL,
	`amount_cents` int NOT NULL,
	`currency` char(3) NOT NULL,
	`status` enum('pending','approved','paid','void') NOT NULL DEFAULT 'pending',
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `commissions_id` PRIMARY KEY(`id`),
	CONSTRAINT `comm_order_uq` UNIQUE(`order_id`)
);
--> statement-breakpoint
CREATE TABLE `entitlements` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`kind` varchar(32) NOT NULL,
	`order_id` char(24),
	`starts_at` datetime NOT NULL,
	`ends_at` datetime NOT NULL,
	`revoked_at` datetime,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `entitlements_id` PRIMARY KEY(`id`),
	CONSTRAINT `ent_order_kind_uq` UNIQUE(`order_id`,`kind`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` char(24) NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`edition` enum('us','br') NOT NULL,
	`product` varchar(32) NOT NULL,
	`amount_cents` int NOT NULL,
	`currency` char(3) NOT NULL,
	`provider` enum('stripe','pagbank') NOT NULL,
	`provider_ref` varchar(96),
	`provider_payment_id` varchar(96),
	`status` enum('pending','paid','failed','expired','refunded') NOT NULL DEFAULT 'pending',
	`with_offer` tinyint NOT NULL DEFAULT 0,
	`partner_code` varchar(32),
	`email` varchar(255),
	`installments` tinyint,
	`paid_amount_cents` int,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`paid_at` datetime,
	CONSTRAINT `orders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `partner_codes` (
	`code` varchar(32) NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(255),
	`phone` varchar(20),
	`commission_pct` tinyint NOT NULL DEFAULT 25,
	`active` tinyint NOT NULL DEFAULT 1,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `partner_codes_code` PRIMARY KEY(`code`)
);
--> statement-breakpoint
CREATE TABLE `webhook_events` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`provider` varchar(16) NOT NULL,
	`event_id` varchar(128) NOT NULL,
	`type` varchar(64),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `webhook_events_id` PRIMARY KEY(`id`),
	CONSTRAINT `wh_event_uq` UNIQUE(`provider`,`event_id`)
);
--> statement-breakpoint
ALTER TABLE `tasks` ADD `sent_at` datetime;--> statement-breakpoint
ALTER TABLE `tasks` ADD `checkin_sent_at` datetime;--> statement-breakpoint
CREATE INDEX `ent_user_idx` ON `entitlements` (`user_id`,`kind`);--> statement-breakpoint
CREATE INDEX `orders_user_idx` ON `orders` (`user_id`);--> statement-breakpoint
CREATE INDEX `orders_ref_idx` ON `orders` (`provider_ref`);