CREATE TABLE learners (user_id TEXT PRIMARY KEY NOT NULL, created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE attempts (user_id TEXT NOT NULL REFERENCES learners(user_id), attempt_id TEXT NOT NULL, mode TEXT NOT NULL, finished_at INTEGER NOT NULL, score REAL NOT NULL, correct INTEGER NOT NULL, total INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY (user_id, attempt_id));
--> statement-breakpoint
CREATE INDEX attempts_by_user_time ON attempts(user_id, finished_at DESC, attempt_id DESC);
