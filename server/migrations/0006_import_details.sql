ALTER TABLE workouts ADD COLUMN set_breakdown TEXT CHECK (set_breakdown IS NULL OR json_valid(set_breakdown));
--> statement-breakpoint
ALTER TABLE import_pages ADD COLUMN catalog_hash TEXT;
