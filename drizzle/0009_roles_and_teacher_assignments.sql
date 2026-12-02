ALTER TABLE `accounts` ADD COLUMN `role` text DEFAULT 'teacher' NOT NULL;
--> statement-breakpoint
UPDATE `accounts` SET `role` = 'admin' WHERE `is_root` = 1;
--> statement-breakpoint
CREATE TABLE `teacher_class_assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`teacher_id` text NOT NULL,
	`class_id` text NOT NULL,
	`semester_id` text NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	FOREIGN KEY (`teacher_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `teacher_class_semester_unique_idx` ON `teacher_class_assignments` (`teacher_id`,`class_id`,`semester_id`);
--> statement-breakpoint
CREATE INDEX `teacher_assignments_teacher_semester_idx` ON `teacher_class_assignments` (`teacher_id`,`semester_id`);
