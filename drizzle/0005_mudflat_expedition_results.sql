CREATE TABLE `mudflat_expedition_results` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`period` text NOT NULL,
	`participant_id` text NOT NULL,
	`display_name` text NOT NULL,
	`cleared_stages` integer NOT NULL,
	`score` integer NOT NULL,
	`caught` integer NOT NULL,
	`level` integer NOT NULL,
	`skills` text DEFAULT '[]' NOT NULL,
	`rescues` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `mudflat_expedition_results_period_participant_unique` ON `mudflat_expedition_results` (`period`,`participant_id`);--> statement-breakpoint
CREATE INDEX `mudflat_expedition_results_ranking_index` ON `mudflat_expedition_results` (`period`,`cleared_stages`,`score`);