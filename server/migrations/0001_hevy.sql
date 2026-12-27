CREATE TABLE accounts (
  id TEXT PRIMARY KEY NOT NULL,
  hevy_id TEXT NOT NULL UNIQUE,
  token_box TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE sessions (
  digest TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX sessions_user ON sessions(user_id);
--> statement-breakpoint
CREATE INDEX sessions_expiry ON sessions(expires_at);
--> statement-breakpoint
CREATE TABLE workouts (
  user_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  at INTEGER NOT NULL,
  legs REAL NOT NULL CHECK (legs >= 0),
  other REAL NOT NULL CHECK (other >= 0),
  sets TEXT NOT NULL CHECK (json_valid(sets)),
  PRIMARY KEY (user_id, id)
);
--> statement-breakpoint
CREATE TABLE choices (
  user_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  vehicle TEXT NOT NULL CHECK (vehicle IN ('rail-bike', 'handcar', 'tram', 'freight')),
  km INTEGER NOT NULL,
  choice TEXT NOT NULL CHECK (choice IN ('wait', 'detour')),
  decided_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, vehicle, km)
);
--> statement-breakpoint
CREATE TABLE jobs (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  event_id TEXT,
  workout_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('sync', 'delete')),
  attempts INTEGER NOT NULL DEFAULT 0,
  due INTEGER NOT NULL DEFAULT 0,
  lease TEXT,
  done INTEGER NOT NULL DEFAULT 0,
  UNIQUE (user_id, event_id)
);
--> statement-breakpoint
CREATE INDEX jobs_pending ON jobs(due, user_id) WHERE done = 0;
