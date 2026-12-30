CREATE TABLE gatuno_runs (
 id TEXT PRIMARY KEY NOT NULL,
 day TEXT NOT NULL,
 player TEXT NOT NULL,
 alias TEXT NOT NULL,
 steps INTEGER NOT NULL CHECK(steps BETWEEN 1 AND 256),
 points INTEGER NOT NULL CHECK(points BETWEEN 10 AND 100),
 created INTEGER NOT NULL,
 UNIQUE(day,player,steps)
);
--> statement-breakpoint
CREATE INDEX gatuno_player_days ON gatuno_runs(player,day);
--> statement-breakpoint
CREATE INDEX gatuno_day_steps ON gatuno_runs(day,steps);
