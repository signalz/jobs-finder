ALTER TABLE `jobs` ADD `llm_model` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `llm_scored_at` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `llm_profile_hash` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `llm_error` text;--> statement-breakpoint
CREATE INDEX `jobs_llm_score_idx` ON `jobs` (`llm_score`);