ALTER TABLE `classes` ADD `curriculum_id` text REFERENCES `curricula`(`id`) ON UPDATE no action ON DELETE set null;--> statement-breakpoint
ALTER TABLE `sessions` ADD `semester_id` text REFERENCES `semesters`(`id`) ON UPDATE no action ON DELETE cascade;--> statement-breakpoint
ALTER TABLE `sessions` ADD `curriculum_id` text REFERENCES `curricula`(`id`) ON UPDATE no action ON DELETE set null;--> statement-breakpoint
ALTER TABLE `sessions` ADD `subject_id` text REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE cascade;
