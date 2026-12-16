CREATE TABLE `wa_templates` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`tpl_key` varchar(64) NOT NULL,
	`locale` enum('en','pt') NOT NULL,
	`content_sid` varchar(64) NOT NULL,
	`status` varchar(24) NOT NULL DEFAULT 'pending',
	`category` varchar(24),
	`cost_micros` int,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `wa_templates_id` PRIMARY KEY(`id`),
	CONSTRAINT `wa_tpl_uq` UNIQUE(`tpl_key`,`locale`)
);
