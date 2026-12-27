CREATE TABLE runtime (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  starts INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
INSERT INTO runtime (id) VALUES (1);
