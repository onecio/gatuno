CREATE TABLE gatuno_rooms (
 code TEXT PRIMARY KEY NOT NULL,
 rev INTEGER NOT NULL,
 expires INTEGER NOT NULL,
 state TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX gatuno_expires ON gatuno_rooms(expires);
--> statement-breakpoint
CREATE TABLE gatuno_favorites (
 voter TEXT PRIMARY KEY NOT NULL,
 edition INTEGER NOT NULL CHECK(edition IN (1,2,3))
);
