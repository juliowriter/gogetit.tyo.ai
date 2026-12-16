CREATE TABLE `resumes` (
	`user_id` int NOT NULL,
	`data` json NOT NULL,
	`ai_day` varchar(10),
	`ai_uses` int NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `resumes_user_id` PRIMARY KEY(`user_id`)
);
--> statement-breakpoint
ALTER TABLE `intake_sessions` ADD `sample` json;--> statement-breakpoint
ALTER TABLE `resumes` ADD CONSTRAINT `resumes_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;