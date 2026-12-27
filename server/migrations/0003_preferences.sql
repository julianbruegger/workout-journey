ALTER TABLE accounts ADD COLUMN vehicle TEXT NOT NULL DEFAULT 'rail-bike'
  CHECK(vehicle IN ('rail-bike','handcar','tram','freight'));
--> statement-breakpoint
ALTER TABLE choices ADD COLUMN route_version INTEGER NOT NULL DEFAULT 1;
