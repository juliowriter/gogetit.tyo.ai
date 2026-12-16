CREATE TABLE `pagbank_unmatched` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`code` varchar(96) NOT NULL,
	`email` varchar(255),
	`phone` varchar(20),
	`name` varchar(120),
	`amount_cents` int,
	`status` varchar(24),
	`payload` text,
	`resolved_order_id` char(24),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `pagbank_unmatched_id` PRIMARY KEY(`id`),
	CONSTRAINT `pb_unmatched_code_uq` UNIQUE(`code`)
);
