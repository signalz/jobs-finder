ALTER TABLE `fetch_runs` ADD `kept` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `jobs` ADD `tags` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `jobs` ADD `location_fit` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `salary_text` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `matched_skills` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
CREATE INDEX `jobs_keyword_score_idx` ON `jobs` (`keyword_score`);