ALTER TABLE `session_schedules` ADD `teacher_id` text REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE set null;
--> statement-breakpoint
ALTER TABLE `session_schedules` ADD `teacher_name` text;
--> statement-breakpoint
ALTER TABLE `session_schedules` ADD `evaluation` text;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `attendances` (
	`id` text PRIMARY KEY NOT NULL,
	`schedule_id` text NOT NULL,
	`student_id` text NOT NULL,
	`status` text DEFAULT 'present' NOT NULL,
	`evaluation` text,
	`remarks` text,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	`updated_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	FOREIGN KEY (`schedule_id`) REFERENCES `session_schedules`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `schedule_student_unique_idx` ON `attendances` (`schedule_id`, `student_id`);
