DROP INDEX `mudflat_expedition_results_period_participant_unique`;--> statement-breakpoint
ALTER TABLE `mudflat_expedition_results` ADD `supervised` integer DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `mudflat_expedition_results_period_participant_mode_unique` ON `mudflat_expedition_results` (`period`,`participant_id`,`supervised`);