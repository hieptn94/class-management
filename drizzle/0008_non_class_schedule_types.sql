PRAGMA foreign_keys=OFF;
--> statement-breakpoint
CREATE TABLE `session_schedules_new` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text DEFAULT 'teaching' NOT NULL,
	`title` text,
	`activity_type` text,
	`location_type` text DEFAULT 'hall',
	`quantity` real DEFAULT 1,
	`standard_hours` real,
	`raw_hours` real,
	`class_id` text REFERENCES `classes`(`id`) ON UPDATE no action ON DELETE cascade,
	`lesson_id` text REFERENCES `lessons`(`id`) ON UPDATE no action ON DELETE cascade,
	`session_index` integer DEFAULT 1,
	`semester_id` text REFERENCES `semesters`(`id`) ON UPDATE no action ON DELETE cascade,
	`subject_id` text REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE cascade,
	`curriculum_id` text REFERENCES `curricula`(`id`) ON UPDATE no action ON DELETE set null,
	`teacher_id` text REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE set null,
	`teacher_name` text,
	`date` text NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`room` text,
	`status` text DEFAULT 'scheduled' NOT NULL,
	`evaluation` text,
	`notes` text,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	`updated_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
--> statement-breakpoint
INSERT INTO `session_schedules_new` (
  `id`, `type`, `class_id`, `lesson_id`, `session_index`, `semester_id`, `subject_id`,
  `curriculum_id`, `teacher_id`, `teacher_name`, `date`, `start_time`, `end_time`, `room`,
  `status`, `evaluation`, `notes`, `created_at`, `updated_at`
)
SELECT
  `id`, 'teaching', `class_id`, `lesson_id`, `session_index`, `semester_id`, `subject_id`,
  `curriculum_id`, `teacher_id`, `teacher_name`, `date`, `start_time`, `end_time`, `room`,
  `status`, `evaluation`, `notes`, `created_at`, `updated_at`
FROM `session_schedules`;
--> statement-breakpoint
DROP TABLE `session_schedules`;
--> statement-breakpoint
ALTER TABLE `session_schedules_new` RENAME TO `session_schedules`;
--> statement-breakpoint
PRAGMA foreign_keys=ON;
